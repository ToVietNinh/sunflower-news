package util

import (
	"net/url"
	"strings"
	"unicode"

	"golang.org/x/text/unicode/norm"
)

const (
	maxSlugRunes = 180
	// Chinese and Japanese characters take nine characters each in a shared link.
	maxSlugEncoded = 300
)

// Letters that do not decompose into a base letter and an accent, or that German spells out.
var slugLetters = strings.NewReplacer(
	"ä", "ae", "ö", "oe", "ü", "ue", "ß", "ss", "æ", "ae", "œ", "oe", "ø", "o", "å", "a", "đ", "d", "ł", "l",
	"'", "", "’", "", "‘", "",
)

// Slugify turns a title into a web address. Latin letters lose their accents. Letters of
// other scripts, such as Chinese, are kept.
func Slugify(input string) string {
	text := slugLetters.Replace(strings.ToLower(norm.NFC.String(input)))
	var decomposed strings.Builder
	for _, r := range norm.NFD.String(text) {
		if r < 0x300 || r > 0x36f { // Accents on Latin letters.
			decomposed.WriteRune(r)
		}
	}
	var slug strings.Builder
	runes, encoded, gap := 0, 0, false
	for _, r := range norm.NFC.String(decomposed.String()) {
		if !unicode.IsLetter(r) && !unicode.IsDigit(r) && !unicode.IsMark(r) {
			gap = runes > 0
			continue
		}
		size := len(url.PathEscape(string(r)))
		if gap {
			size++
		}
		if runes+1 >= maxSlugRunes || encoded+size > maxSlugEncoded {
			break
		}
		if gap {
			slug.WriteByte('-')
			runes++
			gap = false
		}
		slug.WriteRune(r)
		runes++
		encoded += size
	}
	if slug.Len() == 0 {
		return "story"
	}
	return slug.String()
}
