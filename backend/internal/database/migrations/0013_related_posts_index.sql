-- Finds stories with a similar headline and summary for the links under each article.
ALTER TABLE posts ADD FULLTEXT KEY ft_posts_headline (title, excerpt);
