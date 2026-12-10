package util

import (
	"strings"
	"testing"
)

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
