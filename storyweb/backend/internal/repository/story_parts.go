package repository

import (
	"context"
	"database/sql"
	"errors"
	"fmt"

	"github.com/jmoiron/sqlx"
	"storyweb/backend/internal/domain"
)

// ErrInvalidPart wraps the reasons a story cannot continue another one.
var ErrInvalidPart = errors.New("this story cannot continue the selected part")

const maxStoryParts = 100

func invalidPart(reason string) error { return fmt.Errorf("%w: %s", ErrInvalidPart, reason) }

// checkPreviousPart keeps each series a single line of stories in one language. It locks the
// rows it reads, so two edits made at the same time cannot form a loop.
func checkPreviousPart(ctx context.Context, tx *sqlx.Tx, post *domain.Article) error {
	var language string
	err := tx.GetContext(ctx, &language, `SELECT language FROM categories WHERE id = ?`, post.CategoryID)
	if errors.Is(err, sql.ErrNoRows) {
		return errors.New("the selected category does not exist")
	}
	if err != nil {
		return err
	}
	sameLanguage := func(id uint64) error {
		var other string
		err := tx.GetContext(ctx, &other, `
			SELECT c.language FROM posts p JOIN categories c ON c.id = p.category_id WHERE p.id = ?
		`, id)
		if errors.Is(err, sql.ErrNoRows) {
			return invalidPart("that story no longer exists")
		}
		if err == nil && other != language {
			return invalidPart("all parts must be in the same language")
		}
		return err
	}

	var next uint64
	err = tx.GetContext(ctx, &next, `SELECT id FROM posts WHERE previous_part_id = ? AND id <> ?`, post.ID, post.ID)
	if err == nil {
		err = sameLanguage(next)
	}
	if err != nil && !errors.Is(err, sql.ErrNoRows) {
		return err
	}
	if post.PreviousPartID == nil {
		return nil
	}
	if err := sameLanguage(*post.PreviousPartID); err != nil {
		return err
	}
	var taken bool
	if err := tx.GetContext(ctx, &taken, `
		SELECT EXISTS(SELECT 1 FROM posts WHERE previous_part_id = ? AND id <> ?)
	`, *post.PreviousPartID, post.ID); err != nil {
		return err
	}
	if taken {
		return invalidPart("another story already continues it")
	}
	earlier := post.PreviousPartID
	for depth := 1; earlier != nil; depth++ {
		if *earlier == post.ID {
			return invalidPart("the parts would form a loop")
		}
		if depth >= maxStoryParts {
			return invalidPart(fmt.Sprintf("a series can have up to %d parts", maxStoryParts))
		}
		id := *earlier
		earlier = nil
		if err := tx.GetContext(ctx, &earlier, `SELECT previous_part_id FROM posts WHERE id = ? FOR UPDATE`, id); err != nil {
			return err
		}
	}
	return nil
}

// freePostSlug adds a number when another story already uses the address.
func freePostSlug(ctx context.Context, tx *sqlx.Tx, slug string) (string, error) {
	for attempt := 1; attempt <= 50; attempt++ {
		candidate := slug
		if attempt > 1 {
			candidate = fmt.Sprintf("%s-%d", slug, attempt)
		}
		var used bool
		if err := tx.GetContext(ctx, &used, `SELECT EXISTS(SELECT 1 FROM posts WHERE slug = ?)`, candidate); err != nil {
			return "", err
		}
		if !used {
			return candidate, nil
		}
	}
	return "", ErrConflict
}

// StoryParts returns the neighbours of a story in its series, or nil if it has none to show.
func (r *NewsRepository) StoryParts(ctx context.Context, post *domain.Article) (*domain.StoryParts, error) {
	var nextIDs []uint64
	if err := r.db.SelectContext(ctx, &nextIDs, `SELECT id FROM posts WHERE previous_part_id = ?`, post.ID); err != nil {
		return nil, err
	}
	if post.PreviousPartID == nil && len(nextIDs) == 0 {
		return nil, nil
	}
	parts := &domain.StoryParts{Number: 1}
	ids := nextIDs
	if post.PreviousPartID != nil {
		ids = append(ids, *post.PreviousPartID)
		if err := r.db.GetContext(ctx, &parts.Number, `
			WITH RECURSIVE series (id, previous_part_id, part) AS (
				SELECT id, previous_part_id, 1 FROM posts WHERE id = ?
				UNION ALL
				SELECT p.id, p.previous_part_id, s.part + 1
				FROM posts p JOIN series s ON p.id = s.previous_part_id
				WHERE s.part < ?
			)
			SELECT MAX(part) FROM series
		`, post.ID, maxStoryParts); err != nil {
			return nil, err
		}
	}
	neighbours, err := r.PublishedPostsByIDs(ctx, ids)
	if err != nil {
		return nil, err
	}
	for i := range neighbours {
		if post.PreviousPartID != nil && neighbours[i].ID == *post.PreviousPartID {
			parts.Previous = &neighbours[i]
		} else {
			parts.Next = &neighbours[i]
		}
	}
	if parts.Number == 1 && parts.Next == nil {
		return nil, nil // The next part is not published yet.
	}
	return parts, nil
}
