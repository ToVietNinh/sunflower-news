package util

import (
	"html"
	"math"
	"regexp"
	"strings"
)

var (
	reNonSlug         = regexp.MustCompile(`[^a-z0-9\s-]+`)
	reSpaces          = regexp.MustCompile(`[\s-]+`)
	reHTMLTags        = regexp.MustCompile(`<[^>]*>`)
	reSpaceBeforePunc = regexp.MustCompile(`\s+([.,!?;:])`)
)

func Slugify(input string) string {
	s := strings.ToLower(strings.TrimSpace(input))
	s = reNonSlug.ReplaceAllString(s, "")
	s = reSpaces.ReplaceAllString(s, "-")
	s = strings.Trim(s, "-")
	if len(s) > 180 {
		s = strings.TrimRight(s[:180], "-")
	}
	if s == "" {
		return "story"
	}
	return s
}

func StripHTML(input string) string {
	noTags := reHTMLTags.ReplaceAllString(input, " ")
	unescaped := html.UnescapeString(noTags)
	fields := strings.Fields(unescaped)
	joined := strings.Join(fields, " ")
	return reSpaceBeforePunc.ReplaceAllString(joined, "$1")
}

func EstimateReadingTime(htmlContent string) int {
	plain := StripHTML(htmlContent)
	words := len(strings.Fields(plain))
	mins := int(math.Ceil(float64(words) / 220.0))
	if mins < 1 {
		return 1
	}
	return mins
}
