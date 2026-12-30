-- Link the animal articles to each other on words they already contain, and point links to the
-- old site at the same articles here. An edit applies only where the exact passage is
-- unchanged, and updated_at is kept because the wording stays the same.

UPDATE posts
SET content_html = REPLACE(REPLACE(content_html,
      'href="http://postapp.ap.vn/explore-the-animal-kingdom"', 'href="/explore-the-animal-kingdom"'),
      'href="http://postapp.ap.vn/immortal-tardigrade"', 'href="/immortal-tardigrade"'),
    updated_at = updated_at
WHERE content_html LIKE '%href="http://postapp.ap.vn/%';

UPDATE posts
SET content_html = REPLACE(REPLACE(REPLACE(REPLACE(content_html,
      '<a href="/animal-world/"><a href="/explore-the-animal-kingdom">Animal World</a> </a>',
      '<a href="/explore-the-animal-kingdom">Animal World</a> '),
      '<p>Tardigrades (Tardigrada) are',
      '<p><a href="/immortal-tardigrade">Tardigrades</a> (Tardigrada) are'),
      'The North American wood frog (<em>',
      'The North American <a href="/the-wood-frogs-freezing-mechanism">wood frog</a> (<em>'),
      'or enter hibernation to conserve energy',
      'or enter <a href="/hibernating-animals">hibernation</a> to conserve energy'),
    updated_at = updated_at
WHERE slug = 'top-8-animals-that-survive-below-freezing-temperatures-and-challenge-the-limits-of-life';

UPDATE posts
SET content_html = REPLACE(REPLACE(content_html,
      'Come Back to Life After 30 Years of Freezing!</p>',
      'Come Back to Life After 30 Years of Freezing!</a></p>'),
      'images of deep-sea animals, but',
      'images of <a href="/strange-deep-sea-creature">deep-sea animals</a>, but'),
    updated_at = updated_at
WHERE slug = 'i-saw-a-strange-light-at-the-bottom-of-the-ocean';

UPDATE posts
SET content_html = REPLACE(REPLACE(content_html,
      'an adult male Siberian tiger. Judging',
      'an adult male <a href="/the-hunting-behavior-of-the-siberian-tiger">Siberian tiger</a>. Judging'),
      'The brown bear let out',
      'The <a href="/the-strength-of-the-brown-bear">brown bear</a> let out'),
    updated_at = updated_at
WHERE slug = 'siberian-tiger-vs-brown-bear';

UPDATE posts
SET content_html = REPLACE(content_html,
      'such as Bengal and Siberian tigers, can',
      'such as Bengal and <a href="/siberian-tiger-vs-brown-bear">Siberian tigers</a>, can'),
    updated_at = updated_at
WHERE slug = 'tiger-vs-lion-who-would-win';

UPDATE posts
SET content_html = REPLACE(REPLACE(content_html,
      'Brown bears and Siberian tigers possess',
      'Brown bears and <a href="/the-hunting-behavior-of-the-siberian-tiger">Siberian tigers</a> possess'),
      'examined interactions between Amur tigers and bear',
      'examined interactions between <a href="/siberian-tiger-vs-brown-bear">Amur tigers</a> and bear'),
    updated_at = updated_at
WHERE slug = 'the-strength-of-the-brown-bear';

UPDATE posts
SET content_html = REPLACE(content_html,
      '<strong>The Siberian tiger, also known as',
      '<strong>The <a href="/siberian-tiger-vs-brown-bear">Siberian tiger</a>, also known as'),
    updated_at = updated_at
WHERE slug = 'the-hunting-behavior-of-the-siberian-tiger';

UPDATE posts
SET content_html = REPLACE(content_html,
      'That night, a giant brown bear was trying',
      'That night, a giant <a href="/the-strength-of-the-brown-bear">brown bear</a> was trying'),
    updated_at = updated_at
WHERE slug = 'the-meteorologist-trapped-in-a-remote-siberian-station-a-terrifying-encounter-with-a-giant';

UPDATE posts
SET content_html = REPLACE(REPLACE(content_html,
      'When people think of deserts, the camel is',
      'When people think of deserts, the <a href="/how-long-can-a-camel-survive-without-water">camel</a> is'),
      'Unlike many brown bears that inhabit',
      'Unlike many <a href="/the-strength-of-the-brown-bear">brown bears</a> that inhabit'),
    updated_at = updated_at
WHERE slug = '6-animals-living-in-harsh-deserts-the-ultimate-survivors-of-the-sea-of-sand';

UPDATE posts
SET content_html = REPLACE(content_html,
      'countless trading journeys across the desert. I',
      'countless trading journeys across the <a href="/6-animals-living-in-harsh-deserts-the-ultimate-survivors-of-the-sea-of-sand">desert</a>. I'),
    updated_at = updated_at
WHERE slug = 'how-long-can-a-camel-survive-without-water';

UPDATE posts
SET content_html = REPLACE(content_html,
      'not only faced freezing temperatures on Earth',
      'not only faced <a href="/top-8-animals-that-survive-below-freezing-temperatures-and-challenge-the-limits-of-life">freezing temperatures</a> on Earth'),
    updated_at = updated_at
WHERE slug = 'immortal-tardigrade';

UPDATE posts
SET content_html = REPLACE(REPLACE(content_html,
      'The North American wood frog (<em>',
      'The North American <a href="/wood-frog-freezes-for-months-and-comes-back-to-life">wood frog</a> (<em>'),
      'possess a type of antifreeze that can',
      'possess a type of <a href="/top-8-animals-that-survive-below-freezing-temperatures-and-challenge-the-limits-of-life">antifreeze</a> that can'),
    updated_at = updated_at
WHERE slug = 'the-wood-frogs-freezing-mechanism';

UPDATE posts
SET content_html = REPLACE(REPLACE(content_html,
      'This is the North American wood frog (<em>',
      'This is the North American <a href="/wood-frog-freezes-for-months-and-comes-back-to-life">wood frog</a> (<em>'),
      'learn more about hibernating animals and the',
      'learn more about <a href="/hibernating-animals">hibernating animals</a> and the'),
    updated_at = updated_at
WHERE slug = 'small-bare-skinned-and-facing-subzero-winters-why-doesnt-the-north-american-wood-frog-free';

UPDATE posts
SET content_html = REPLACE(REPLACE(content_html,
      'in wild wood frogs living in Alaska',
      'in wild <a href="/the-wood-frogs-freezing-mechanism">wood frogs</a> living in Alaska'),
      'animals surviving extreme cold, they',
      'animals surviving <a href="/top-8-animals-that-survive-below-freezing-temperatures-and-challenge-the-limits-of-life">extreme cold</a>, they'),
    updated_at = updated_at
WHERE slug = 'wood-frog-freezes-for-months-and-comes-back-to-life';

UPDATE posts
SET content_html = REPLACE(content_html,
      'A study of wild brown bears, published',
      'A study of wild <a href="/the-strength-of-the-brown-bear">brown bears</a>, published'),
    updated_at = updated_at
WHERE slug = 'hibernating-animals';

UPDATE posts
SET content_html = REPLACE(REPLACE(REPLACE(content_html,
      'from tropical forests and deserts to high',
      'from tropical forests and <a href="/6-animals-living-in-harsh-deserts-the-ultimate-survivors-of-the-sea-of-sand">deserts</a> to high'),
      'behaviors, such as hibernation, seasonal',
      'behaviors, such as <a href="/hibernating-animals">hibernation</a>, seasonal'),
      '</strong> Tigers, lions, eagles',
      '</strong> Tigers, <a href="/tiger-vs-lion-who-would-win">lions</a>, eagles'),
    updated_at = updated_at
WHERE slug = 'explore-the-animal-kingdom';

UPDATE posts
SET content_html = REPLACE(content_html,
      'Then a blue light appeared',
      'Then a <a href="/i-saw-a-strange-light-at-the-bottom-of-the-ocean">blue light</a> appeared'),
    updated_at = updated_at
WHERE slug = 'strange-deep-sea-creature';

UPDATE posts
SET content_html = REPLACE(content_html,
      'discovered beneath the ocean floor turn',
      'discovered beneath the <a href="/strange-deep-sea-creature">ocean floor</a> turn'),
    updated_at = updated_at
WHERE slug = 'the-longest-living-animal-in-the-world-the-507-year-old-creature-that-astonished-scientist';
