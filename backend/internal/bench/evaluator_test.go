package bench

import (
	"encoding/json"
	"errors"
	"testing"
)

func TestEditorialScores(t *testing.T) {
	type score struct {
		Name  string  `json:"name"`
		Score float64 `json:"score"`
	}
	var items []score
	for _, criterion := range editorialCriteria {
		items = append(items, score{criterion.Name, 18})
	}
	encode := func(items []score) string {
		t.Helper()
		response, err := json.Marshal(map[string]any{"analysis": "Confirm the quoted figures.", "scores": items})
		if err != nil {
			t.Fatal(err)
		}
		return string(response)
	}
	analysis, scores, err := ParseJudgeResponse(encode(items))
	if err != nil || analysis == "" {
		t.Fatalf("ParseJudgeResponse() = %q, %v", analysis, err)
	}
	if result := ScoreMetrics(scores, 90); !result.Passed || result.OverallPercent != 90 {
		t.Fatalf("unexpected result: %+v", result)
	}

	items[0].Score = 12
	_, scores, err = ParseJudgeResponse(encode(items))
	if err != nil {
		t.Fatal(err)
	}
	if result := ScoreMetrics(scores, 90); result.Passed || result.OverallPercent != 85 {
		t.Fatalf("unexpected result: %+v", result)
	}

	unknown := append([]score(nil), items...)
	unknown[0].Name = "Unscored criterion"
	duplicates := append([]score(nil), items...)
	duplicates[0] = duplicates[1]
	outOfRange := append([]score(nil), items...)
	outOfRange[0].Score = 22
	for name, invalid := range map[string][]score{
		"missing": items[1:], "unknown": unknown, "duplicates": duplicates, "out of range": outOfRange,
	} {
		t.Run(name, func(t *testing.T) {
			_, _, err := ParseJudgeResponse(encode(invalid))
			if !errors.Is(err, ErrInvalidJudgeResponse) {
				t.Fatalf("expected invalid evaluation, got %v", err)
			}
		})
	}
}
