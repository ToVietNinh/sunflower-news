-- Military Story is fiction too. Pages reworded in the CMS are left alone.
UPDATE static_pages
SET content_html = REPLACE(content_html,
      'The stories in our Drama Story section are fiction.',
      'The stories in our Drama Story and Military Story sections are fiction.')
WHERE slug = 'about-us';

UPDATE static_pages
SET content_html = REPLACE(content_html,
      'Stories in the Drama Story section are works of fiction',
      'Stories in the Drama Story and Military Story sections are works of fiction')
WHERE slug = 'terms-of-service';
