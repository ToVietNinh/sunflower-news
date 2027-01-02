package util

import (
	"strings"
	"testing"
)

func TestEditorialHeadingsReserveH1ForPageTitle(t *testing.T) {
	input := `<article><H1 style="text-align:center"><em>Part 1</em></H1><h2>Details</h2></article>`
	want := `<article><h2 style="text-align: center"><em>Part 1</em></h2><h2>Details</h2></article>`
	if got := SanitizeEditorialHTML(input); got != want || SanitizeEditorialHTML(got) != want {
		t.Fatalf("got %q, want %q", got, want)
	}
}

func TestSanitizeEditorialHTMLPreservesOnlySafeAlignment(t *testing.T) {
	input := `<p style="color:red; TEXT-ALIGN: CENTER; background:url(https://example.test/a)">Centered</p>` +
		`<h2 style="text-align:url(https://example.test/b)">Heading</h2><img src="/uploads/test.png" style="text-align:right">`
	want := `<p style="text-align: center">Centered</p><h2>Heading</h2><img src="/uploads/test.png"/>`
	if got := SanitizeEditorialHTML(input); got != want {
		t.Fatalf("got %q, want %q", got, want)
	}
}

func TestSanitizeEditorialHTML(t *testing.T) {
	input := `<h2>Report &amp; analysis</h2><figure><img src="/uploads/report.jpg" alt="Report"><figcaption>Field visit</figcaption></figure>
<a href="https://example.org/report">Source</a><a href="data:text/plain,notes">Notes</a>
<p style="color: red" id="toolbar">Paragraph <em>detail</em></p><style>p { color: red; }</style>`
	output := SanitizeEditorialHTML(input)
	for _, visible := range []string{"<h2>Report &amp; analysis</h2>", `src="/uploads/report.jpg"`, "<figcaption>Field visit</figcaption>", `href="https://example.org/report"`, "<p>Paragraph <em>detail</em></p>"} {
		if !strings.Contains(output, visible) {
			t.Errorf("sanitized HTML lost %q: %s", visible, output)
		}
	}
	for _, removed := range []string{"style", "toolbar", "data:text", "color: red"} {
		if strings.Contains(output, removed) {
			t.Errorf("sanitized HTML retained %q: %s", removed, output)
		}
	}
	if again := SanitizeEditorialHTML(output); again != output {
		t.Fatalf("sanitizing twice changed the result: %s", again)
	}
}
