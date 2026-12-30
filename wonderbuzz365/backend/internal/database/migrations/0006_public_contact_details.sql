-- Refresh pages created by the first WonderBuzz365 migrations before public contact details were supplied.
-- Exact content hashes protect edits made in the CMS.

SET @contact_details = '<p><strong>Operator:</strong> Sunflower Media<br><strong>Email:</strong> <a href="mailto:wonderbuzz365@gmail.com">wonderbuzz365@gmail.com</a><br><strong>Address:</strong> 144 Tran Vy Street, Cau Giay, Hanoi, Vietnam.</p>';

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

UPDATE static_pages
SET title = @about_title, subtitle = @about_subtitle, content_html = @about_content
WHERE slug = 'about-us'
  AND SHA2(content_html, 256) = 'fcfc3f1346920ab64963756198f9fa8e475e5bb202fc9f257e99adca40ec2e05';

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
  AND SHA2(content_html, 256) = 'bdfb949840bb770304df6f7a2434ca7fccd6472165c23b26c352516d60bba85f';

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
  AND SHA2(content_html, 256) = '5868f78b03aaac22725680809378b7c4927797a911ae50f3461cf977b71f26fb';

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
  AND SHA2(content_html, 256) = '25ca60a8133e4acedf4a3d4f522b8bc2a3160f15f8beda4fd18dfe51d048f392';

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
  AND SHA2(content_html, 256) = '9751ad1f03a9dd57456074d5e67cefdff86c8477f8a251ffebedee9f0dcd5c68';

-- Keep any CMS-edited content, while adding the public contact details it lacks.
UPDATE static_pages
SET content_html = CONCAT(content_html, '<h2>Contact Information</h2>', @contact_details)
WHERE slug IN ('about-us', 'contact-us', 'cookie-policy', 'terms-of-service', 'privacy-policy')
  AND INSTR(content_html, 'wonderbuzz365@gmail.com') = 0;
