-- Describe WonderBuzz365 as everyday life stories and knowledge articles, and disclose AdSense cookies.
-- Exact content hashes protect edits made in the CMS.

SET @contact_details = '<p><strong>Operator:</strong> Sunflower Media<br><strong>Email:</strong> <a href="mailto:wonderbuzz365@gmail.com">wonderbuzz365@gmail.com</a><br><strong>Address:</strong> 144 Tran Vy Street, Cau Giay, Hanoi, Vietnam.</p>';

SET @page_content = CONCAT(
  '<p>WonderBuzz365 is an online magazine operated by Sunflower Media. We publish stories about everyday life, alongside articles that share useful knowledge.</p>',
  '<h2>Stories About Everyday Life</h2>',
  '<p>Most of what you will read here is about ordinary people: families, marriages, friendships, work, and the choices made at home. Some stories are warm and some are painful. Many turn on a single moment that changes how people see each other.</p>',
  '<p>The stories in our Drama Story section are fiction. Their characters and events are invented, and any resemblance to real people or events is a coincidence.</p>',
  '<h2>Knowledge Worth Sharing</h2>',
  '<p>We also publish easy-to-read articles about animals and the natural world, money and finance, and technology. They are written for curious readers, and you do not need to be an expert to enjoy them.</p>',
  '<h2>Get in Touch</h2>',
  '<p>Have a story idea, a topic you would like us to explain, or a correction? Visit <a href="/p/contact-us">Contact Us</a>, and include a link to the article if your message is about one.</p>',
  '<h2>Contact Information</h2>',
  @contact_details
);
UPDATE static_pages
SET subtitle = 'Stories about everyday life, and knowledge worth sharing.', content_html = @page_content
WHERE slug = 'about-us'
  AND SHA2(content_html, 256) = 'b7db9c2359cfaa19c50567d59fe2eced65f241ff3c28aa81a54c03bc3a63cd42';

SET @page_content = CONCAT(
  '<p>We would like to hear from readers of our everyday life stories and knowledge articles. Email us or use the contact form below.</p>',
  '<h2>What You Can Write to Us About</h2>',
  '<ul><li>An idea for a story about family, relationships or daily life.</li><li>A topic you would like us to explain, such as animals, finance or technology.</li><li>A mistake in an article, or a request to remove content.</li><li>Permission to reuse our stories, articles or images.</li><li>Help with your account or the newsletter.</li></ul>',
  '<p>If your message is about a published article, please include its link and the details we need to check.</p>',
  '<h2>How to Contact Us</h2>',
  @contact_details,
  '<p>We review messages and may reply to the email address you provide. To learn how we handle the information you send, read our <a href="/p/privacy-policy">Privacy Policy</a>.</p>'
);
UPDATE static_pages
SET subtitle = 'Share a story idea, ask a question or send a correction.', content_html = @page_content
WHERE slug = 'contact-us'
  AND SHA2(content_html, 256) = '6670877fec1a2492ff2880b631bfed4f58f5625142875ad3c4a8789a6cebed9c';

SET @page_content = CONCAT(
  '<p>WonderBuzz365 publishes stories about everyday life and articles that share knowledge. This policy explains the cookies and browser storage used when you read them.</p>',
  '<h2>What Are Cookies?</h2>',
  '<p>Cookies are small files saved by your browser. This site also uses local browser storage, for example to remember the stories you save while signed out.</p>',
  '<h2>How We Use Cookies</h2>',
  '<ul><li>To keep you signed in to your account.</li><li>To see which stories and articles are read, using Google Analytics.</li><li>To show and measure ads through Google AdSense when ads are enabled.</li></ul>',
  '<p>Google may receive the page address, your browser details and your IP address. Learn <a href="https://policies.google.com/technologies/partner-sites">how Google uses data from sites that use its services</a>.</p>',
  '<h2>Advertising Cookies</h2>',
  '<p>Third-party vendors, including Google, use cookies to serve ads based on your earlier visits to this website or other websites. You can turn off personalized ads from Google in <a href="https://myadcenter.google.com/">My Ad Center</a>, or opt out of personalized ads from participating vendors at <a href="https://www.aboutads.info/choices/">aboutads.info</a>.</p>',
  '<h2>Managing Cookies</h2>',
  '<p>You can block or clear cookies and site storage in your browser. This may sign you out or remove stories you saved as a guest.</p>',
  '<h2>Contact Information</h2>',
  @contact_details,
  '<p>For questions about this policy, use our <a href="/p/contact-us">contact form</a>. See the <a href="/p/privacy-policy">Privacy Policy</a> for more about your information.</p>'
);
UPDATE static_pages
SET subtitle = 'How WonderBuzz365 uses cookies and browser storage.', content_html = @page_content
WHERE slug = 'cookie-policy'
  AND SHA2(content_html, 256) = '6cc41ca1171bd14c34b9886605cef719914aa7f95e7620db4c96ea3dec9780cd';

SET @page_content = CONCAT(
  '<p>These terms describe how to use WonderBuzz365, its stories about everyday life and its knowledge articles.</p>',
  '<h2>1. Our Content</h2>',
  '<p>Stories in the Drama Story section are works of fiction, published for entertainment. Their characters and events are invented, and any resemblance to real people or events is a coincidence. Our articles about animals, finance, technology and other topics are published for general information. We may correct, update or remove content when needed.</p>',
  '<h2>2. General Information Only</h2>',
  '<p>Nothing on this site is financial, legal, medical or other professional advice. Articles about money or cryptocurrency are not a recommendation to buy or sell anything. Please speak to a qualified professional before making an important decision.</p>',
  '<h2>3. Copyright</h2>',
  '<ul><li>You may share links to our stories and articles.</li><li>Ask the relevant rights holder for permission before copying or republishing a story, article, image or video where permission is required.</li><li>Some material is supplied by contributors or third parties and may carry separate rights.</li></ul>',
  '<h2>4. Your Responsibilities</h2>',
  '<p>Keep your account details secure. Do not use the site or its forms for spam, impersonation, unlawful content or activity that disrupts the website.</p>',
  '<h2>5. Changes</h2>',
  '<p>We may update these terms as the site changes. The current version is available on this page.</p>',
  '<h2>6. Contact Information</h2>',
  @contact_details,
  '<p>For permissions, corrections or questions about these terms, use our <a href="/p/contact-us">contact form</a>.</p>'
);
UPDATE static_pages
SET subtitle = 'Guidelines for reading and sharing WonderBuzz365 stories and articles.', content_html = @page_content
WHERE slug = 'terms-of-service'
  AND SHA2(content_html, 256) = '0d312b3d4cb76d7da4a11ba7b514841f8c08c20ba174ad1be1a804f066d2655e';

SET @page_content = CONCAT(
  '<p>WonderBuzz365 is operated by Sunflower Media and publishes stories about everyday life and articles that share knowledge. This policy explains the information we handle when you read them, use an account or contact us.</p>',
  '<h2>1. Information We Collect</h2>',
  '<ul><li>Account name, email address, password hash and saved stories when you register and use those features.</li><li>Email address when you subscribe to the newsletter.</li><li>Name, email address and message when you use the contact form.</li><li>Page visits, browser details, IP address and cookie data collected by Google Analytics and Google AdSense when their code loads.</li></ul>',
  '<h2>2. How We Use Information</h2>',
  '<p>We use this information to provide accounts and saved stories, handle newsletter subscriptions and messages, protect the site, understand which stories and articles are read, and support advertising.</p>',
  '<h2>3. Cookies</h2>',
  '<p>Session cookies keep accounts signed in. Google Analytics can use cookies to measure visits, and Google AdSense can use them for advertising. Stories saved as a guest are kept in local browser storage. Read our <a href="/p/cookie-policy">Cookie Policy</a> for more detail and browser controls.</p>',
  '<h2>4. Third-Party Services and Advertising</h2>',
  '<p>Hosting and email services help us operate the website. Google Analytics and Google AdSense may receive information from your browser when you visit a public page. Learn <a href="https://policies.google.com/technologies/partner-sites">how Google uses information from sites that use its services</a>.</p>',
  '<p>Third-party vendors, including Google, use cookies to serve ads based on your earlier visits to this website or other websites. Google and its partners can use advertising cookies to serve ads based on your visits to this site and other sites on the internet. You can turn off personalized ads from Google in <a href="https://myadcenter.google.com/">My Ad Center</a>, or opt out of personalized ads from participating vendors at <a href="https://www.aboutads.info/choices/">aboutads.info</a>.</p>',
  '<h2>5. Data Protection and Retention</h2>',
  '<p>Passwords are stored as hashes. We keep account, subscription and contact information as needed to provide the related features and handle requests.</p>',
  '<h2>6. Contact Information</h2>',
  @contact_details,
  '<p>Use our <a href="/p/contact-us">contact form</a> to ask about your information, request a correction or deletion, or stop newsletter emails.</p>',
  '<h2>7. Policy Updates</h2>',
  '<p>We may update this policy as the website changes. The current version is available on this page.</p>'
);
UPDATE static_pages
SET subtitle = 'How WonderBuzz365 handles reader information.', content_html = @page_content
WHERE slug = 'privacy-policy'
  AND SHA2(content_html, 256) = 'd0041f86b16a3dbdf68b785a2faf734f4c674e92b79c63e3009fbeb457321f45';
