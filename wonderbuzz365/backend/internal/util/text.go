package util

import (
	"html"
	"math"
	"regexp"
	"strings"
	"unicode"
	"unicode/utf8"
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

// FullTextQuery turns reader input into a safe MySQL BOOLEAN MODE expression.
// Punctuation is removed because MySQL parses it as operators and can reject the
// query. It returns "" when no searchable word remains.
func FullTextQuery(input string) string {
	isSeparator := func(r rune) bool {
		return !unicode.IsLetter(r) && !unicode.IsMark(r) && !unicode.IsDigit(r) && r != '_'
	}
	input = strings.TrimSpace(input)
	var words []string
	for _, field := range strings.Fields(input) {
		parts := strings.FieldsFunc(field, isSeparator)
		if len(parts) == 1 && parts[0] == field {
			words = append(words, field)
			continue
		}
		// Fragments such as the "c" in "c++" are too short to be useful on their own.
		for _, part := range parts {
			if utf8.RuneCountInString(part) >= 3 {
				words = append(words, part)
			}
		}
	}
	if len(words) == 0 {
		return ""
	}
	query := strings.Join(words, " ")
	// Match the start of the last word while the reader is still typing it.
	if strings.HasSuffix(input, words[len(words)-1]) {
		query += "*"
	}
	return query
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
