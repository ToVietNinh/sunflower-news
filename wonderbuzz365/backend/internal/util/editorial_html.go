package util

import (
	"net/url"
	"strings"

	"golang.org/x/net/html"
	"golang.org/x/net/html/atom"
)

func SanitizeEditorialHTML(input string) string {
	body := &html.Node{Type: html.ElementNode, DataAtom: atom.Body, Data: "body"}
	nodes, err := html.ParseFragment(strings.NewReader(input), body)
	if err != nil {
		return ""
	}
	for _, node := range nodes {
		appendEditorialNode(body, node)
	}
	var output strings.Builder
	for child := body.FirstChild; child != nil; child = child.NextSibling {
		if err := html.Render(&output, child); err != nil {
			return ""
		}
	}
	return output.String()
}

func appendEditorialNode(parent, node *html.Node) {
	if node.Type == html.TextNode {
		parent.AppendChild(&html.Node{Type: html.TextNode, Data: node.Data})
		return
	}
	if node.Type != html.ElementNode || node.Namespace != "" {
		return
	}

	switch node.Data {
	case "script", "style", "template", "iframe", "object", "embed", "noscript":
		return
	case "a", "abbr", "article", "aside", "b", "blockquote", "br", "caption", "cite", "code",
		"dd", "del", "details", "div", "dl", "dt", "em", "figcaption", "figure",
		"h1", "h2", "h3", "h4", "h5", "h6", "hr", "i", "img", "li", "mark", "ol", "p",
		"pre", "q", "s", "section", "small", "span", "strong", "sub", "summary", "sup",
		"table", "tbody", "td", "th", "thead", "tfoot", "tr", "u", "ul":
		clean := &html.Node{Type: html.ElementNode, DataAtom: node.DataAtom, Data: node.Data}
		// The article and static page templates already render the page title as h1.
		if clean.DataAtom == atom.H1 {
			clean.Data, clean.DataAtom = "h2", atom.H2
		}
		for _, attr := range node.Attr {
			if attr.Namespace != "" {
				continue
			}
			if attr.Key == "style" {
				if style := editorialAlignment(node.Data, attr.Val); style != "" {
					clean.Attr = append(clean.Attr, html.Attribute{Key: "style", Val: style})
				}
			} else if editorialAttributeAllowed(node.Data, attr) {
				clean.Attr = append(clean.Attr, attr)
			}
		}
		parent.AppendChild(clean)
		parent = clean
	}
	for child := node.FirstChild; child != nil; child = child.NextSibling {
		appendEditorialNode(parent, child)
	}
}

func editorialAlignment(tag, style string) string {
	switch tag {
	case "p", "h1", "h2", "h3", "h4", "h5", "h6":
	default:
		return ""
	}
	for _, declaration := range strings.Split(style, ";") {
		property, value, ok := strings.Cut(declaration, ":")
		if !ok || !strings.EqualFold(strings.TrimSpace(property), "text-align") {
			continue
		}
		switch alignment := strings.ToLower(strings.TrimSpace(value)); alignment {
		case "left", "center", "right", "justify":
			return "text-align: " + alignment
		}
	}
	return ""
}

func editorialAttributeAllowed(tag string, attr html.Attribute) bool {
	switch attr.Key {
	case "title", "lang", "dir":
		return true
	case "alt", "width", "height", "loading":
		return tag == "img"
	case "colspan", "rowspan", "scope":
		return tag == "td" || tag == "th"
	case "start", "reversed":
		return tag == "ol"
	case "open":
		return tag == "details"
	case "href":
		return tag == "a" && safeEditorialURL(attr.Val, true)
	case "src":
		return tag == "img" && safeEditorialURL(attr.Val, false)
	}
	return false
}

func safeEditorialURL(raw string, allowMail bool) bool {
	raw = strings.TrimSpace(raw)
	if strings.ContainsAny(raw, "\\\r\n\t") {
		return false
	}
	parsed, err := url.Parse(raw)
	if err != nil {
		return false
	}
	switch parsed.Scheme {
	case "":
		return parsed.Host == "" && !strings.HasPrefix(raw, "//")
	case "http", "https":
		return parsed.Hostname() != ""
	case "mailto":
		return allowMail
	}
	return false
}
