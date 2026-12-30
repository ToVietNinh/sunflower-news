SET @about_title = 'About Us';
SET @about_subtitle = 'Get to know WonderBuzz365.';
SET @about_content = CONCAT(
  '<p>WonderBuzz365 is operated by Sunflower Media. We bring readers closer to their communities through stories about local life, education, practical innovation, food and travel.</p>',
  '<h2>Our Stories</h2>',
  '<p>We share stories about people, places and ideas that shape everyday life. Explore the latest articles and follow the topics that interest you.</p>',
  '<h2>Get in Touch</h2>',
  '<p>Have a story idea, spotted an error or want to raise a concern about an article? Visit <a href="/p/contact-us">Contact Us</a> and include a link to the story when relevant.</p>',
  '<h2>Contact Information</h2>',
  '<p><strong>Operator:</strong> Sunflower Media<br><strong>Email:</strong> <a href="mailto:wonderbuzz365@gmail.com">wonderbuzz365@gmail.com</a><br><strong>Address:</strong> 144 Tran Vy Street, Cau Giay, Hanoi, Vietnam.</p>'
);

-- Refresh the original starter page while preserving content edited in the CMS.
UPDATE static_pages
SET title = @about_title, subtitle = @about_subtitle, content_html = @about_content
WHERE slug = 'about-us'
  AND BINARY title = 'About Sunflower News'
  AND BINARY subtitle = 'Where voices unite, stories flourish, and community thrives through independent journalism.'
  AND BINARY content_html = '<p>Sunflower News is an independent digital newspaper covering civic life, education, practical innovation, and regional culture.</p>';

INSERT INTO static_pages (slug, title, subtitle, content_html)
VALUES ('about-us', @about_title, @about_subtitle, @about_content)
ON DUPLICATE KEY UPDATE slug = static_pages.slug;
