package util

import "testing"

func TestSlugify(t *testing.T) {
	cases := map[string]string{
		"How One Coastal Town Turned an Abandoned Rail Corridor!": "how-one-coastal-town-turned-an-abandoned-rail-corridor",
		"  Food & Travel 2026  ":                                  "food-travel-2026",
		"!!!":                                                     "story",
	}
	for in, want := range cases {
		if got := Slugify(in); got != want {
			t.Errorf("Slugify(%q) = %q, want %q", in, got, want)
		}
	}
}

func TestStripHTMLAndReadingTime(t *testing.T) {
	html := "<h2>Headline</h2><p>Hello &amp; welcome to <strong>Sunflower News</strong>.</p>"
	if got := StripHTML(html); got != "Headline Hello & welcome to Sunflower News." {
		t.Errorf("StripHTML got %q", got)
	}
	if mins := EstimateReadingTime(html); mins != 1 {
		t.Errorf("EstimateReadingTime = %d, want 1", mins)
	}
}
