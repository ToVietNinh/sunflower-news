// Command create-admin adds an administrator to a new site and prints the password once.
package main

import (
	"context"
	"flag"
	"fmt"
	"os"
	"time"

	"storyweb/backend/internal/config"
	"storyweb/backend/internal/database"
	"storyweb/backend/internal/repository"
	"storyweb/backend/internal/setup"
)

func main() {
	email := flag.String("email", "", "email address used to sign in")
	name := flag.String("name", "", "name shown on the site")
	flag.Parse()
	if err := run(*email, *name); err != nil {
		fmt.Fprintln(os.Stderr, "could not create the administrator:", err)
		os.Exit(1)
	}
}

func run(email, name string) error {
	ctx, cancel := context.WithTimeout(context.Background(), time.Minute)
	defer cancel()
	db, err := database.Connect(ctx, config.Load().DBDSN)
	if err != nil {
		return err
	}
	defer db.Close()
	if err := database.Migrate(ctx, db); err != nil {
		return err
	}
	password, err := setup.CreateAdmin(ctx, repository.NewNewsRepository(db), email, name)
	if err != nil {
		return err
	}
	fmt.Printf("Administrator %s created.\nPassword: %s\nChange it after the first sign-in.\n", email, password)
	return nil
}
