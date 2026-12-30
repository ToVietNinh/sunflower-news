package mailer

import (
	"context"
	"crypto/tls"
	"errors"
	"fmt"
	"net"
	"net/mail"
	"net/smtp"
	"strconv"
	"strings"
	"time"
)

type AccountEmailSender interface {
	Configured() bool
	SendPasswordReset(context.Context, string, string) error
	SendEmailVerification(context.Context, string, string) error
}

type SMTP struct {
	Host                              string
	Port                              int
	Username, Password, From, TLSMode string
	SiteName                          string
}

func (s *SMTP) Configured() bool {
	from, err := mail.ParseAddress(s.From)
	return s.Host != "" && s.Port > 0 && s.Port <= 65535 && err == nil && from.Address != "" && !strings.ContainsAny(s.From, "\r\n") &&
		(s.Username == "" || s.Password != "") &&
		(s.TLSMode == "starttls" || s.TLSMode == "tls" || s.TLSMode == "none")
}

func (s *SMTP) SendPasswordReset(ctx context.Context, recipient, resetURL string) error {
	body := "A password reset was requested for your " + s.SiteName + " account.\r\n\r\nSet a new password using this link:\r\n" + resetURL +
		"\r\n\r\nThis link expires in 30 minutes and can be used once.\r\nIf you did not request this, you can ignore this email.\r\n"
	return s.send(ctx, recipient, "Reset your "+s.SiteName+" password", body)
}

func (s *SMTP) SendEmailVerification(ctx context.Context, recipient, verificationURL string) error {
	body := "Verify your email to finish creating your " + s.SiteName + " account.\r\n\r\n" + verificationURL +
		"\r\n\r\nThis link expires in 30 minutes and can be used once.\r\nIf you did not request this, you can ignore this email.\r\n"
	return s.send(ctx, recipient, "Verify your "+s.SiteName+" email address", body)
}

func (s *SMTP) send(ctx context.Context, recipient, subject, body string) error {
	if !s.Configured() || strings.ContainsAny(recipient, "\r\n") {
		return errors.New("invalid mail configuration")
	}
	address := net.JoinHostPort(s.Host, strconv.Itoa(s.Port))
	conn, err := (&net.Dialer{Timeout: 10 * time.Second}).DialContext(ctx, "tcp", address)
	if err != nil {
		return err
	}
	defer conn.Close()
	deadline := time.Now().Add(15 * time.Second)
	if d, ok := ctx.Deadline(); ok && d.Before(deadline) {
		deadline = d
	}
	if err := conn.SetDeadline(deadline); err != nil {
		return err
	}
	tlsConfig := &tls.Config{ServerName: s.Host, MinVersion: tls.VersionTLS12}
	if s.TLSMode == "tls" {
		secured := tls.Client(conn, tlsConfig)
		if err := secured.HandshakeContext(ctx); err != nil {
			return err
		}
		conn = secured
	}
	client, err := smtp.NewClient(conn, s.Host)
	if err != nil {
		return err
	}
	defer client.Close()
	if s.TLSMode == "starttls" {
		if ok, _ := client.Extension("STARTTLS"); !ok {
			return errors.New("SMTP server must support STARTTLS")
		}
		if err := client.StartTLS(tlsConfig); err != nil {
			return err
		}
	}
	if s.Username != "" {
		if err := client.Auth(smtp.PlainAuth("", s.Username, s.Password, s.Host)); err != nil {
			return err
		}
	}
	from, _ := mail.ParseAddress(s.From)
	if err := client.Mail(from.Address); err != nil {
		return err
	}
	if err := client.Rcpt(recipient); err != nil {
		return err
	}
	writer, err := client.Data()
	if err != nil {
		return err
	}
	message := fmt.Sprintf("From: %s\r\nTo: %s\r\nSubject: %s\r\nMIME-Version: 1.0\r\nContent-Type: text/plain; charset=UTF-8\r\n\r\n%s", from.String(), recipient, subject, body)
	if _, err := writer.Write([]byte(message)); err != nil {
		_ = writer.Close()
		return err
	}
	if err := writer.Close(); err != nil {
		return err
	}
	// DATA acknowledgement confirms delivery to the SMTP server, even if QUIT fails.
	_ = client.Quit()
	return nil
}
