-- Content a new site starts with. Everything here can be edited in the CMS.

INSERT INTO categories (name, slug, description, sort_order, show_in_nav, show_on_home, language, is_fiction) VALUES
  ('English Stories', 'english-stories', 'Short stories about family, love and second chances.', 1, 1, 1, 'en', 1),
  ('Deutsche Geschichten', 'deutsche-geschichten', 'Kurzgeschichten über Familie, Liebe und zweite Chancen.', 2, 1, 1, 'de', 1),
  ('中文故事', 'chinese-stories', '關於家庭、愛情與重新開始的短篇故事。', 3, 1, 1, 'zh-Hant', 1);

-- Ad positions stay off until an ad code is added.
INSERT INTO ad_slots (slot_id, name, page, dimensions, provider, enabled, code) VALUES
  ('home-top-leaderboard', 'Homepage Top Banner', 'Homepage', '970×90 / 320×100', 'Google AdSense', 0, ''),
  ('home-mid-billboard', 'Homepage Middle Banner', 'Homepage', '970×250 / 300×250', 'Google AdSense', 0, ''),
  ('home-bottom-billboard', 'Homepage Bottom Banner', 'Homepage', '970×250 / 300×250', 'Google AdSense', 0, ''),
  ('article-top-leaderboard', 'Story Top Banner', 'Article', '970×90 / 320×100', 'Google AdSense', 0, ''),
  ('article-in-content-mid', 'Story Middle', 'Article', 'Fluid / 336×280', 'Google AdSense', 0, ''),
  ('article-after-content', 'Story End', 'Article', 'Fluid / 728×90', 'Google AdSense', 0, ''),
  ('article-sidebar-top', 'Story Sidebar Top', 'Article', '300×250', 'Google AdSense', 0, ''),
  ('article-sidebar-sticky', 'Story Sidebar Sticky', 'Article', '300×600 Sticky', 'Google AdSense', 0, ''),
  ('category-top-leaderboard', 'Section Top Banner', 'Category', '970×90 / 320×100', 'Google AdSense', 0, ''),
  ('category-sidebar-sticky', 'Section Sidebar Sticky', 'Category', '300×600 Sticky', 'Google AdSense', 0, ''),
  ('global-sticky-bottom', 'Sticky Bottom Banner', 'Global', '728×90 / 320×50', 'Google AdSense', 0, '');

INSERT INTO static_pages (slug, title, subtitle, content_html) VALUES
  ('about-us', 'About Us', 'Short stories about family, love and second chances.', '<p>We publish short stories about everyday life: families, marriages, friendships, money, and the choices people make when nobody is watching. Each story is written to be read in one sitting, or in a few connected parts.</p>
<h2>Our Stories Are Fiction</h2><p>Stories in sections marked as fiction are invented. Their characters and events are not real, and any resemblance to real people or events is a coincidence.</p>
<h2>Stories in Several Languages</h2><p>Every section is written in one language. Choose a section in the menu to read stories in the language you prefer.</p>
<h2>Get in Touch</h2><p>Have an idea for a story, or found a mistake? Visit <a href="/p/contact-us">Contact Us</a>, and include a link if your message is about a story.</p>'),
  ('contact-us', 'Contact Us', 'Share a story idea, ask a question or send a correction.', '<p>We would like to hear from our readers. Use the contact form on this page.</p>
<h2>What You Can Write to Us About</h2><ul><li>An idea for a story.</li><li>A mistake in a story or its translation.</li><li>A request to remove content.</li><li>Permission to reuse a story or image.</li><li>Help with your account or the newsletter.</li></ul><p>If your message is about a published story, please include its link. We may reply to the email address you provide. To learn how we handle the information you send, read our <a href="/p/privacy-policy">Privacy Policy</a>.</p>'),
  ('cookie-policy', 'Cookie Policy', 'How this website uses cookies and browser storage.', '<p>This website publishes short stories in several languages. This policy explains the cookies and browser storage used when you read them.</p>
<h2>What Are Cookies?</h2><p>Cookies are small files saved by your browser. This site also uses local browser storage, for example to remember the stories you save while signed out.</p>
<h2>How We Use Cookies</h2><ul><li>To keep you signed in to your account.</li><li>To see which stories are read, using Google Analytics.</li><li>To show and measure ads through Google AdSense when ads are enabled.</li></ul><p>Google may receive the page address, your browser details and your IP address. Learn <a href="https://policies.google.com/technologies/partner-sites">how Google uses data from sites that use its services</a>.</p>
<h2>Advertising Cookies</h2><p>Third-party vendors, including Google, use cookies to serve ads based on your earlier visits to this website or other websites. You can turn off personalized ads from Google in <a href="https://myadcenter.google.com/">My Ad Center</a>, or opt out of personalized ads from participating vendors at <a href="https://www.aboutads.info/choices/">aboutads.info</a>.</p>
<h2>Managing Cookies</h2><p>You can block or clear cookies and site storage in your browser. This may sign you out or remove stories you saved as a guest.</p>
<h2>Contact</h2><p>For questions about this policy, use our <a href="/p/contact-us">contact form</a>. See the <a href="/p/privacy-policy">Privacy Policy</a> for more about your information.</p>'),
  ('terms-of-service', 'Terms of Service', 'Guidelines for reading and sharing our stories.', '<p>These terms describe how to use this website and its stories.</p>
<h2>1. Our Content</h2><p>Stories in sections marked as fiction are works of fiction, published for entertainment. Their characters and events are invented, and any resemblance to real people or events is a coincidence. We may correct, update or remove content when needed.</p>
<h2>2. General Information Only</h2><p>Nothing in our stories is financial, legal, medical or other professional advice. Please speak to a qualified professional before making an important decision.</p>
<h2>3. Copyright</h2><ul><li>You may share links to our stories.</li><li>Ask the relevant rights holder for permission before copying or republishing a story, image or video where permission is required.</li><li>Some material is supplied by contributors or third parties and may carry separate rights.</li></ul>
<h2>4. Your Responsibilities</h2><p>Keep your account details secure. Do not use the site or its forms for spam, impersonation, unlawful content or activity that disrupts the website.</p>
<h2>5. Changes</h2><p>We may update these terms as the site changes. The current version is available on this page.</p>
<h2>6. Contact</h2><p>For permissions, corrections or questions about these terms, use our <a href="/p/contact-us">contact form</a>.</p>'),
  ('privacy-policy', 'Privacy Policy', 'How this website handles reader information.', '<p>This website publishes short stories in several languages. This policy explains the information we handle when you read them, use an account or contact us.</p>
<h2>1. Information We Collect</h2><ul><li>Account name, email address, password hash and saved stories when you register and use those features.</li><li>Email address when you subscribe to the newsletter.</li><li>Name, email address and message when you use the contact form.</li><li>Page visits, browser details, IP address and cookie data collected by Google Analytics and Google AdSense when their code loads.</li></ul>
<h2>2. How We Use Information</h2><p>We use this information to provide accounts and saved stories, handle newsletter subscriptions and messages, protect the site, understand which stories are read, and support advertising.</p>
<h2>3. Cookies</h2><p>Session cookies keep accounts signed in. Google Analytics can use cookies to measure visits, and Google AdSense can use them for advertising. Stories saved as a guest are kept in local browser storage. Read our <a href="/p/cookie-policy">Cookie Policy</a> for more detail and browser controls.</p>
<h2>4. Third-Party Services and Advertising</h2><p>Hosting and email services help us operate the website. Google Analytics and Google AdSense may receive information from your browser when you visit a public page. Learn <a href="https://policies.google.com/technologies/partner-sites">how Google uses information from sites that use its services</a>.</p><p>Third-party vendors, including Google, use cookies to serve ads based on your earlier visits to this website or other websites. Google and its partners can use advertising cookies to serve ads based on your visits to this site and other sites on the internet. You can turn off personalized ads from Google in <a href="https://myadcenter.google.com/">My Ad Center</a>, or opt out of personalized ads from participating vendors at <a href="https://www.aboutads.info/choices/">aboutads.info</a>.</p>
<h2>5. Data Protection and Retention</h2><p>Passwords are stored as hashes. We keep account, subscription and contact information as needed to provide the related features and handle requests.</p>
<h2>6. Contact</h2><p>Use our <a href="/p/contact-us">contact form</a> to ask about your information, request a correction or deletion, or stop newsletter emails.</p>
<h2>7. Policy Updates</h2><p>We may update this policy as the website changes. The current version is available on this page.</p>');
