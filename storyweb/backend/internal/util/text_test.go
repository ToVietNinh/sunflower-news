package util

import (
	"strings"
	"testing"
)

func TestSlugify(t *testing.T) {
	cases := map[string]string{
		"How One Coastal Town Turned an Abandoned Rail Corridor!": "how-one-coastal-town-turned-an-abandoned-rail-corridor",
		"  Food & Travel 2026  ":                                  "food-travel-2026",
		"!!!":                                                     "story",
		"She Didn't Know — Until Now":                             "she-didnt-know-until-now",
		"Als ich über die Straße ging: Größe, Ärger & Öl": "als-ich-ueber-die-strasse-ging-groesse-aerger-oel",
		"Élan déjà vu, El Niño, Đỗ Văn Ánh":               "elan-deja-vu-el-nino-do-van-anh",
		"第二部－那張被藏起來的文件，揭開了真相":                             "第二部-那張被藏起來的文件-揭開了真相",
		"信じられない「物語」ガラス":                                   "信じられない-物語-ガラス",
		strings.Repeat("故事", 40):                          strings.Repeat("故事", 16) + "故",
		strings.Repeat("a", 300):                          strings.Repeat("a", 179),
	}
	for in, want := range cases {
		if got := Slugify(in); got != want {
			t.Errorf("Slugify(%q) = %q, want %q", in, got, want)
		}
	}
}

func TestStripHTMLAndReadingTime(t *testing.T) {
	html := "<h2>Headline</h2><p>Hello &amp; welcome to <strong>Story Magazine</strong>.</p>"
	if got := StripHTML(html); got != "Headline Hello & welcome to Story Magazine." {
		t.Errorf("StripHTML got %q", got)
	}
	if mins := EstimateReadingTime(html); mins != 1 {
		t.Errorf("EstimateReadingTime = %d, want 1", mins)
	}
}

func TestReadingTimeCountsChineseCharacters(t *testing.T) {
	for text, want := range map[string]int{
		strings.Repeat("故", 1200):                               3,
		strings.Repeat("她說：「不。」", 400):                          3,
		strings.Repeat("wort ", 441):                            3,
		strings.Repeat("故", 400) + strings.Repeat(" word", 220): 2,
	} {
		if got := EstimateReadingTime("<p>" + text + "</p>"); got != want {
			t.Errorf("EstimateReadingTime(%.12s…) = %d, want %d", text, got, want)
		}
	}
}

func TestFullTextQuery(t *testing.T) {
	cases := map[string]string{
		"harbor":          "harbor*",
		"harbor tr":       "harbor tr*",
		"  tin tức mới  ": "tin tức mới*",
		`"harbor trail"`:  "harbor trail",
		"+harbor -trail*": "harbor trail",
		"(harbor":         "harbor*",
		"harbor @5":       "harbor",
		"covid-19":        "covid",
		"c++ tools":       "tools*",
		"c++":             "",
		`"()<>~*@`:        "",
		"":                "",
	}
	for in, want := range cases {
		if got := FullTextQuery(in); got != want {
			t.Errorf("FullTextQuery(%q) = %q, want %q", in, got, want)
		}
	}
}
