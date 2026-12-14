-- Update only untouched starter pages. Keep any changes made in the CMS.

SET @contact_details = '<p><strong>Operator:</strong> Sunflower Media<br><strong>Email:</strong> <a href="mailto:wonderbuzz365@gmail.com">wonderbuzz365@gmail.com</a><br><strong>Address:</strong> 144 Tran Vy Street, Cau Giay, Hanoi, Vietnam.</p>';

SET @page_subtitle = 'Get in touch with WonderBuzz365.';
SET @page_content = CONCAT(
  '<p>WonderBuzz365 is operated by Sunflower Media. Need assistance or want to reach us? Email us or send a message using the contact form below.</p>',
  '<h2>How to Contact Us</h2>',
  @contact_details,
  '<p>Use the form for news tips, general questions, corrections, content removal requests or permission to reuse material. Include the article URL and relevant details when your message concerns a published story.</p>',
  '<p>We will review your message and may use the email address you provide to follow up.</p>',
  '<p>For details about the information submitted through this form, read our <a href="/p/privacy-policy">Privacy Policy</a>.</p>'
);

UPDATE static_pages
SET subtitle = @page_subtitle, content_html = @page_content
WHERE slug = 'contact-us'
  AND BINARY title = 'Contact Us'
  AND BINARY subtitle = 'Send a news tip, correction, or inquiry to our editorial desk.'
  AND BINARY content_html = '<p>Reach our editors at <strong>editors@sunflowernews.com</strong> or submit a message using the form below.</p>';

INSERT INTO static_pages (slug, title, subtitle, content_html)
VALUES ('contact-us', 'Contact Us', @page_subtitle, @page_content)
ON DUPLICATE KEY UPDATE slug = static_pages.slug;

SET @page_subtitle = 'How WonderBuzz365 uses cookies and browser storage.';
SET @page_content = CONCAT(
  '<p>WonderBuzz365 uses cookies and browser storage to operate site features and understand how readers use the website.</p>',
  '<h2>What Are Cookies?</h2>',
  '<p>Cookies are small files saved by your browser. This site also uses local browser storage for features such as articles saved while you are signed out.</p>',
  '<h2>How We Use Cookies</h2>',
  '<ul><li>Keep signed-in sessions working.</li><li>Measure visits to public pages with Google Analytics.</li><li>Support advertising or embedded content when those services are enabled.</li></ul>',
  '<p>Google Analytics may receive your page URL, browser details and IP address. Learn <a href="https://policies.google.com/technologies/partner-sites">how Google uses data from sites that use its services</a>.</p>',
  '<h2>Managing Cookies</h2>',
  '<p>You can block or clear cookies and site storage in your browser. Doing so may sign you out or remove articles saved as a guest. If Google ads are enabled, you can manage personalized ads in <a href="https://myadcenter.google.com/">My Ad Center</a>.</p>',
  '<h2>Contact Information</h2>',
  @contact_details,
  '<p>For questions about this policy, use our <a href="/p/contact-us">contact form</a>. See the <a href="/p/privacy-policy">Privacy Policy</a> for more about your information.</p>'
);

UPDATE static_pages
SET subtitle = @page_subtitle, content_html = @page_content
WHERE slug = 'cookie-policy'
  AND BINARY title = 'Cookie Policy'
  AND BINARY subtitle = 'Transparent details on essential cookies and local storage.'
  AND BINARY content_html = '<p>Essential cookies keep login sessions secure and preserve your Favorite Articles reading list.</p>';

INSERT INTO static_pages (slug, title, subtitle, content_html)
VALUES ('cookie-policy', 'Cookie Policy', @page_subtitle, @page_content)
ON DUPLICATE KEY UPDATE slug = static_pages.slug;

SET @page_subtitle = 'Guidelines for using WonderBuzz365 and sharing its articles.';
SET @page_content = CONCAT(
  '<p>These terms describe how to use WonderBuzz365 and its content.</p>',
  '<h2>1. Content</h2>',
  '<p>Articles are provided for reading and reference. We may correct, update or remove content when needed.</p>',
  '<h2>2. Copyright</h2>',
  '<ul><li>You may share links to our articles.</li><li>Ask the relevant rights holder for permission before reproducing or redistributing an article, image or video where permission is required.</li><li>Some material is supplied by contributors or third parties and may carry separate rights.</li></ul>',
  '<h2>3. User Responsibilities</h2>',
  '<p>Keep your account details secure. Do not use the site or its forms for spam, impersonation, unlawful content or activity that disrupts the website.</p>',
  '<h2>4. Changes</h2>',
  '<p>We may update these terms as the site changes. The current version is available on this page.</p>',
  '<h2>5. Contact Information</h2>',
  @contact_details,
  '<p>For permissions, corrections or questions about these terms, use our <a href="/p/contact-us">contact form</a>.</p>'
);

UPDATE static_pages
SET subtitle = @page_subtitle, content_html = @page_content
WHERE slug = 'terms-of-service'
  AND BINARY title = 'Terms of Service'
  AND BINARY subtitle = 'Guidelines for reading and sharing Sunflower News.'
  AND BINARY content_html = '<p>All original reporting and photography belong to Sunflower News and credited contributors.</p>';

INSERT INTO static_pages (slug, title, subtitle, content_html)
VALUES ('terms-of-service', 'Terms of Service', @page_subtitle, @page_content)
ON DUPLICATE KEY UPDATE slug = static_pages.slug;

SET @page_subtitle = 'How WonderBuzz365 handles reader information.';
SET @page_content = CONCAT(
  '<p>WonderBuzz365 is operated by Sunflower Media. This policy explains the information we handle when you read articles, use an account or contact us.</p>',
  '<h2>1. Information We Collect</h2>',
  '<ul><li>Account name, email address, password hash and saved articles when you register and use those features.</li><li>Email address when you subscribe to the newsletter.</li><li>Name, email address and message when you use the contact form.</li><li>Page visits, browser details, IP address and cookie data collected by Google Analytics when its tag loads.</li></ul>',
  '<h2>2. How We Use Information</h2>',
  '<p>We use this information to provide accounts and saved articles, handle newsletter subscriptions and messages, protect the site and understand traffic to public pages.</p>',
  '<h2>3. Cookies</h2>',
  '<p>Session cookies keep accounts signed in. Google Analytics can use cookies to measure visits. Guest bookmarks are kept in local browser storage. Read our <a href="/p/cookie-policy">Cookie Policy</a> for more detail and browser controls.</p>',
  '<h2>4. Third-Party Services and Advertising</h2>',
  '<p>Hosting and email services help us operate the website. Google Analytics may receive information from your browser when you visit a public page. Learn <a href="https://policies.google.com/technologies/partner-sites">how Google uses information from sites that use its services</a>. If Google advertising is enabled, Google and its partners may use cookies to select ads. Manage personalized Google ads in <a href="https://myadcenter.google.com/">My Ad Center</a>.</p>',
  '<h2>5. Data Protection and Retention</h2>',
  '<p>Passwords are stored as hashes. We keep account, subscription and contact information as needed to provide the related features and handle requests.</p>',
  '<h2>6. Contact Information</h2>',
  @contact_details,
  '<p>Use our <a href="/p/contact-us">contact form</a> to ask about your information, request a correction or deletion, or stop newsletter emails.</p>',
  '<h2>7. Policy Updates</h2>',
  '<p>We may update this policy as the website changes. The current version is available on this page.</p>'
);

UPDATE static_pages
SET subtitle = @page_subtitle, content_html = @page_content
WHERE slug = 'privacy-policy'
  AND BINARY title = 'Privacy Policy'
  AND BINARY subtitle = 'How we protect your personal information and respect your inbox.'
  AND BINARY content_html = '<p>We collect only the minimum data needed to run your account and newsletter preferences. We never sell reader data.</p>';

INSERT INTO static_pages (slug, title, subtitle, content_html)
VALUES ('privacy-policy', 'Privacy Policy', @page_subtitle, @page_content)
ON DUPLICATE KEY UPDATE slug = static_pages.slug;
