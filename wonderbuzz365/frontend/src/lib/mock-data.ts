import type { Article, Author, Category, StaticPage, Tag } from "@/types/news";

export const AUTHORS: Author[] = [
  {
    id: 1,
    name: "Elena Vance",
    slug: "elena-vance",
    role: "Senior Metro Correspondent",
    avatar_url:
      "https://images.unsplash.com/photo-1580489944761-15a19d654956?auto=format&fit=crop&w=240&q=80",
    bio: "Elena covers civic policy, neighborhood transformations, and human-interest reporting across metropolitan America. Former investigative fellow with 12 years in digital journalism.",
    twitter: "https://x.com",
    linkedin: "https://linkedin.com",
  },
  {
    id: 2,
    name: "Marcus Holloway",
    slug: "marcus-holloway",
    role: "Technology & Science Editor",
    avatar_url:
      "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=240&q=80",
    bio: "Marcus writes about clean energy breakthroughs, applied artificial intelligence, and the research labs shaping the next decade of everyday life.",
    twitter: "https://x.com",
    linkedin: "https://linkedin.com",
  },
  {
    id: 3,
    name: "Clara Lindholm",
    slug: "clara-lindholm",
    role: "Culture, Food & Travel Writer",
    avatar_url:
      "https://images.unsplash.com/photo-1544005313-94ddf0286df2?auto=format&fit=crop&w=240&q=80",
    bio: "Clara explores independent kitchens, regional heritage trails, and slow travel across coastal towns and hidden mountain valleys.",
    twitter: "https://x.com",
    linkedin: "https://linkedin.com",
  },
  {
    id: 4,
    name: "Devon Brooks",
    slug: "devon-brooks",
    role: "Visual Journalism & Video Producer",
    avatar_url:
      "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=240&q=80",
    bio: "Devon directs mini-documentaries and on-the-scene field dispatches spotlighting artisans, preservationists, and neighborhood changemakers.",
    twitter: "https://x.com",
    linkedin: "https://linkedin.com",
  },
  {
    id: 5,
    name: "Nadia Al-Mansoor",
    slug: "nadia-al-mansoor",
    role: "Education & Climate Correspondent",
    avatar_url:
      "https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?auto=format&fit=crop&w=240&q=80",
    bio: "Nadia reports on public school innovation, urban forestry, and the community coalitions building climate-resilient neighborhoods.",
    twitter: "https://x.com",
    linkedin: "https://linkedin.com",
  },
];

export const CATEGORIES: Category[] = [
  {
    id: 1,
    name: "Local News",
    slug: "local-news",
    description:
      "Ground-level reporting on civic initiatives, neighborhood stories, community resilience, and regional developments that matter most.",
    post_count: 6,
    sort_order: 1,
    show_in_nav: true,
    show_on_home: true,
  },
  {
    id: 2,
    name: "Education",
    slug: "education",
    description:
      "Inside classrooms, universities, public libraries, and the educators reimagining how the next generation learns.",
    post_count: 5,
    sort_order: 2,
    show_in_nav: true,
    show_on_home: true,
  },
  {
    id: 3,
    name: "Innovation",
    slug: "innovation",
    description:
      "Breakthrough engineering, sustainable architecture, healthcare tech, and founders building durable solutions for real problems.",
    post_count: 5,
    sort_order: 3,
    show_in_nav: true,
    show_on_home: true,
  },
  {
    id: 4,
    name: "Food & Travel",
    slug: "food-travel",
    description:
      "Neighborhood bakeries, regional cuisines, weekend escapes, and unforgettable routes off the beaten path.",
    post_count: 5,
    sort_order: 4,
    show_in_nav: true,
    show_on_home: true,
  },
  {
    id: 5,
    name: "Videos",
    slug: "videos",
    description:
      "Short documentaries, on-the-scene dispatches, and intimate studio conversations filmed by our visual journalism desk.",
    post_count: 5,
    sort_order: 5,
    show_in_nav: true,
    show_on_home: true,
  },
];

export const TAGS: Record<string, Tag> = {
  community: { id: 1, name: "Community", slug: "community" },
  urbanism: { id: 2, name: "Urbanism", slug: "urbanism" },
  climate: { id: 3, name: "Climate", slug: "climate" },
  ai: { id: 4, name: "Artificial Intelligence", slug: "artificial-intelligence" },
  schools: { id: 5, name: "Public Schools", slug: "public-schools" },
  culinary: { id: 6, name: "Culinary", slug: "culinary" },
  travel: { id: 7, name: "Slow Travel", slug: "slow-travel" },
  humanInterest: { id: 8, name: "Human Interest", slug: "human-interest" },
  energy: { id: 9, name: "Clean Energy", slug: "clean-energy" },
  documentary: { id: 10, name: "Documentary", slug: "documentary" },
};

const cat = (slug: string) => CATEGORIES.find((c) => c.slug === slug)!;

function buildLongFormHtml(lead: string, subhead1: string, body1: string, quote: string, subhead2: string, body2: string, inlineImg: string, inlineCaption: string) {
  return `
<p>${lead}</p>
<p>Over the past eighteen months, reporters from Sunflower News visited twelve districts to document how small, practical decisions made in town halls and neighborhood workshops are producing outsized results. Rather than waiting for sweeping national mandates, local coalitions are combining public data, modest grants, and neighbor-to-neighbor accountability.</p>
<h2>${subhead1}</h2>
<p>${body1}</p>
<blockquote><p>&ldquo;${quote}&rdquo;</p></blockquote>
<p>Observers note that transparency has been the decisive ingredient. Weekly open dashboards allow residents to inspect timelines, budget allocations, and measurable outcomes in real time — turning skeptics into active contributors.</p>
<figure>
  <img src="${inlineImg}" alt="${inlineCaption}" />
  <figcaption>${inlineCaption}</figcaption>
</figure>
<h2>${subhead2}</h2>
<p>${body2}</p>
<ul>
  <li><strong>Measurable local impact:</strong> Early adopters recorded a 34% improvement in participation and service reliability within the first two quarters.</li>
  <li><strong>Lower operating overhead:</strong> Shared regional procurement cut administrative expenses while keeping vendors rooted in the community.</li>
  <li><strong>Replicable playbooks:</strong> Open-source documentation now allows neighboring towns to adopt the framework in weeks rather than years.</li>
</ul>
<p>As the next fiscal cycle approaches, municipal leaders and independent watchdogs alike agree on one conclusion: durable progress rarely arrives with fanfare. More often, it begins quietly on a Tuesday evening, with a handful of citizens refusing to accept that the status quo is permanent.</p>
  `.trim();
}

export const ARTICLES: Article[] = [
  // ================= LOCAL NEWS (6) =================
  {
    id: 101,
    title: "How One Coastal Town Turned an Abandoned Rail Corridor Into a 9-Mile Civic Lifeline",
    slug: "coastal-town-abandoned-rail-corridor-civic-lifeline",
    excerpt:
      "After sitting rusting behind chain-link fences for four decades, the old harbor freight line now links six neighborhoods, three schools, and a thriving farmers market.",
    content_html: buildLongFormHtml(
      "At dawn along the former Harbor Spur line, commuters on e-bikes glide past raised cedar planters where diesel locomotives once idled. What began as a grassroots petition signed by 400 residents has matured into one of the region's most celebrated examples of adaptive urban reuse.",
      "From Industrial Barrier to Shared Spine",
      "For generations, the elevated freight tracks split the east and west sides of town in two. Families living half a mile from the waterfront faced a twenty-minute detour along a congested four-lane arterial road. When the rail authority finally relinquished the easement, a coalition of teachers, small business owners, and landscape architects proposed keeping the corridor intact as a car-free greenway.",
      "We didn't need another luxury plaza. We needed a safe, sunlit way for kids to walk to school and for seniors to reach the grocery store without crossing six lanes of traffic.",
      "Unexpected Economic Momentum Along the Trail",
      "Within twelve months of opening the first four miles, storefront vacancies along adjacent side streets fell from 22% to under 4%. Independent coffee roasters, bicycle repair shops, and a weekend produce co-op opened rear entrances facing the trail, creating a vibrant new civic rhythm.",
      "https://images.unsplash.com/photo-1519501025264-65ba15a82390?auto=format&fit=crop&w=1200&q=80",
      "Morning foot and bicycle traffic along the revitalized urban corridor connecting downtown districts."
    ),
    featured_image:
      "https://images.unsplash.com/photo-1477959858617-67f85cf4f1df?auto=format&fit=crop&w=1400&q=85",
    image_caption: "Aerial view of the greenway spine linking residential neighborhoods with the waterfront.",
    format: "article",
    is_featured: true,
    is_recommended: true,
    is_exclusive: false,
    view_count: 18420,
    reading_time_min: 6,
    published_at: "2026-11-25T08:30:00Z",
    author: AUTHORS[0],
    category: cat("local-news"),
    tags: [TAGS.community, TAGS.urbanism],
  },
  {
    id: 102,
    title: "The Night Shift Volunteers Keeping Rural Rescue Shelters Open Through Winter Storms",
    slug: "night-shift-volunteers-rural-rescue-shelters-winter-storms",
    excerpt:
      "When freezing rain knocked out power across three counties, an unlikely network of retirees, mechanics, and veterinarians kept every kennel warm until dawn.",
    content_html: buildLongFormHtml(
      "By 11:30 p.m., ice had snapped two main feeder lines along County Route 9, plunging the valley into darkness. Inside the Maple Ridge Animal Sanctuary, temperatures began dropping fast — until headlights started appearing one by one up the gravel drive.",
      "A Phone Tree Built on Trust",
      "Within forty minutes, four pickup trucks arrived carrying portable generators, extra fuel cans, and wool blankets donated by a nearby inn. None of it was coordinated by a formal agency; it was powered by a neighborhood group chat created three winters ago after a similar outage.",
      "You don't wait for an official press release when the thermometer drops below twenty degrees. You load the generator and start driving.",
      "Preparing for Next Season's Extreme Weather",
      "Following the storm, local residents raised $68,000 in ten days to install a permanent solar-plus-battery backup system at the shelter, ensuring the facility can also serve as a warming hub for elderly neighbors during future grid disruptions.",
      "https://images.unsplash.com/photo-1548199973-03cce0bbc87b?auto=format&fit=crop&w=1200&q=80",
      "Rescued dogs resting safely after volunteers restored full heating to the county shelter."
    ),
    featured_image:
      "https://images.unsplash.com/photo-1601758228041-f3b2795255f1?auto=format&fit=crop&w=1200&q=80",
    image_caption: "Volunteers check on shelter animals during the overnight community response effort.",
    format: "article",
    is_featured: false,
    is_recommended: true,
    is_exclusive: false,
    view_count: 15210,
    reading_time_min: 5,
    published_at: "2026-11-25T06:15:00Z",
    author: AUTHORS[0],
    category: cat("local-news"),
    tags: [TAGS.humanInterest, TAGS.community],
  },
  {
    id: 103,
    title: "City Council Approves Zero-Fare Weekend Transit Pilot Across Four Core Bus Routes",
    slug: "city-council-approves-zero-fare-weekend-transit-pilot",
    excerpt:
      "Ridership data from early trials suggests eliminating Saturday and Sunday bus fares boosts downtown foot traffic while easing neighborhood parking congestion.",
    content_html: buildLongFormHtml(
      "In a 7–2 vote late Tuesday evening, city council members authorized a twelve-month zero-fare weekend pilot covering the four busiest cross-town bus lines, beginning the first weekend of December.",
      "Faster Boarding, Fuller Local Shops",
      "Transit planners noted that farebox collection accounts for less than 14% of weekend operating costs, yet slows boarding by up to 35% at busy market stops. Merchants along Main Street endorsed the pilot after a summer test weekend lifted foot traffic by nearly a quarter.",
      "Every minute a bus isn't idling at the curb waiting for exact change is another minute that makes transit feel genuinely effortless.",
      "How Success Will Be Measured",
      "The transportation department will publish monthly ridership, on-time performance, and retail sales-tax benchmarks online before council decides whether to make the policy permanent next autumn.",
      "https://images.unsplash.com/photo-1570125909232-eb263c188f7e?auto=format&fit=crop&w=1200&q=80",
      "Electric commuter buses lining up along the central transit boulevard."
    ),
    featured_image:
      "https://images.unsplash.com/photo-1544620347-c4fd4a3d5957?auto=format&fit=crop&w=1200&q=80",
    image_caption: "Commuters boarding downtown transit along the newly designated zero-fare corridor.",
    format: "article",
    is_featured: false,
    is_recommended: false,
    is_exclusive: false,
    view_count: 9840,
    reading_time_min: 4,
    published_at: "2026-11-24T17:40:00Z",
    author: AUTHORS[0],
    category: cat("local-news"),
    tags: [TAGS.urbanism, TAGS.community],
  },
  {
    id: 104,
    title: "Inside the Historic Neighborhood Cinema Saved by 1,200 Co-Op Member-Owners",
    slug: "historic-neighborhood-cinema-saved-coop-member-owners",
    excerpt:
      "Refusing to let a 1938 Art Deco movie house become another vacant lot, residents pooled modest shares to restore both the marquee and its community mission.",
    content_html: buildLongFormHtml(
      "When the neon marquee of the Lyric Theatre flickered off two summers ago, longtime patrons feared the building would meet the same fate as dozens of single-screen cinemas across the country. Instead, a standing-room meeting at the corner diner sparked a cooperative buyout.",
      "More Than Just Ticket Stubs",
      "More than 1,200 households purchased $150 community shares, unlocking historic preservation tax credits and a low-interest municipal loan. Today the venue screens classic revivals, student short films, and Saturday morning family matinees alongside first-run independent cinema.",
      "A great neighborhood theater is a living room with 300 seats. Once you lose a space where strangers laugh together in the dark, it never comes back.",
      "Sustaining Independent Film in a Streaming Era",
      "By hosting post-screening Q&As with local filmmakers and partnering with neighborhood bakeries for concessions, the Lyric achieved operating break-even four months ahead of projections.",
      "https://images.unsplash.com/photo-1517604931442-7e0c8ed2963c?auto=format&fit=crop&w=1200&q=80",
      "Evening crowd gathering beneath the newly restored Art Deco marquee."
    ),
    featured_image:
      "https://images.unsplash.com/photo-1489599849927-2ee91cede3ba?auto=format&fit=crop&w=1200&q=80",
    image_caption: "The restored main auditorium of the cooperative Lyric Theatre ahead of a weekend screening.",
    format: "article",
    is_featured: false,
    is_recommended: true,
    is_exclusive: false,
    view_count: 11320,
    reading_time_min: 5,
    published_at: "2026-11-24T12:10:00Z",
    author: AUTHORS[2],
    category: cat("local-news"),
    tags: [TAGS.community, TAGS.humanInterest],
  },
  {
    id: 105,
    title: "Urban Tree Canopy Initiative Reaches 15,000 Plantings in Heat-Prone Districts",
    slug: "urban-tree-canopy-initiative-15000-plantings",
    excerpt:
      "Thermal satellite maps guided arborists directly to paved residential blocks where summer street temperatures previously ran nine degrees hotter than parkside avenues.",
    content_html: buildLongFormHtml(
      "Armed with high-resolution thermal imagery and a crew of paid youth forestry apprentices, the city's Green Shade initiative planted its 15,000th native oak and elm this week.",
      "Targeting the Hottest Blocks First",
      "Instead of scattering saplings evenly across every ward, planners prioritized bus stops, elementary schoolyards, and older apartment blocks with minimal shade cover.",
      "Shade isn't merely decorative — on an August afternoon, mature street trees are public health infrastructure.",
      "Long-Term Stewardship Over Photo Ops",
      "Each newly planted tree comes with a three-year watering contract and a neighborhood steward tag, lifting survival rates above 93% compared with the national urban average of 65%.",
      "https://images.unsplash.com/photo-1542601906990-b4d3fb778b09?auto=format&fit=crop&w=1200&q=80",
      "Youth forestry apprentices inspecting newly planted native street saplings."
    ),
    featured_image:
      "https://images.unsplash.com/photo-1441974231531-c6227db76b6e?auto=format&fit=crop&w=1200&q=80",
    image_caption: "Sunlit green canopy corridors help lower summer ambient street temperatures.",
    format: "article",
    is_featured: false,
    is_recommended: false,
    is_exclusive: false,
    view_count: 7650,
    reading_time_min: 4,
    published_at: "2026-11-23T15:20:00Z",
    author: AUTHORS[0],
    category: cat("local-news"),
    tags: [TAGS.climate, TAGS.urbanism],
  },
  {
    id: 106,
    title: "Public Library Launches Evening Tool-Lending & Repair Workshop for Renters",
    slug: "public-library-evening-tool-lending-repair-workshop",
    excerpt:
      "Borrow a cordless drill, sewing machine, or thermal leak detector with the same card you use for novels — plus free guidance from retired craftspeople.",
    content_html: buildLongFormHtml(
      "Every Thursday at 6 p.m., the basement annex of the Central Branch hums with soldering irons, sewing machines, and neighbors learning how to replace a leaky faucet cartridge.",
      "Redefining What a Library Holds",
      "Launched with 450 donated tools and a modest municipal grant, the Tool Library logged over 3,800 checkouts in its first six months. Most borrowers are apartment renters who rarely have space or budget to own single-use equipment.",
      "Nobody needs to own a tile saw they will use once in ten years. Sharing tools builds both financial breathing room and neighborly confidence.",
      "Cutting Household Waste One Repair at a Time",
      "Monthly Repair Cafés hosted alongside the lending desk have already kept an estimated 1.4 tons of small appliances, lamps, and bicycles out of regional landfills.",
      "https://images.unsplash.com/photo-1581092160607-ee22621dd758?auto=format&fit=crop&w=1200&q=80",
      "Community volunteers demonstrating household appliance diagnostics at the Thursday evening clinic."
    ),
    featured_image:
      "https://images.unsplash.com/photo-1521587760476-6c12a4b040da?auto=format&fit=crop&w=1200&q=80",
    image_caption: "Inside the Central Public Library, now expanding its catalog far beyond printed books.",
    format: "article",
    is_featured: false,
    is_recommended: false,
    is_exclusive: false,
    view_count: 6890,
    reading_time_min: 4,
    published_at: "2026-11-22T11:00:00Z",
    author: AUTHORS[0],
    category: cat("local-news"),
    tags: [TAGS.community],
  },

  // ================= EDUCATION (5) =================
  {
    id: 201,
    title: "Why High Schools Are Bringing Back Hands-On Woodworking, Robotics, and Civic Debate",
    slug: "high-schools-bringing-back-woodworking-robotics-civic-debate",
    excerpt:
      "A growing wave of public districts is pairing rigorous academics with tangible studio work — and seeing attendance and graduation rates climb in tandem.",
    content_html: buildLongFormHtml(
      "Walk down the east wing of Oakridge High School and the first sound you hear isn't a lecture — it is the steady whirr of a CNC router next door to a lively seminar debating municipal water rights.",
      "Rebalancing Screen Time With Real Craft",
      "Educators noticed that after years of screen-heavy instruction, students craved projects with physical stakes and authentic audiences. Districts investing in modern shop labs, culinary kitchens, and debate halls report sharp drops in chronic absenteeism.",
      "When a teenager builds a working solar charger or defends a policy brief in front of city planners, school stops feeling abstract.",
      "College Prep and Career Craft Are No Longer Opposites",
      "Contrary to outdated stereotypes, more than 70% of graduates from the applied-studio track enroll in four-year engineering, architecture, or public policy programs, while others step directly into high-wage apprenticeships.",
      "https://images.unsplash.com/photo-1581091226825-a6a2a5aee158?auto=format&fit=crop&w=1200&q=80",
      "Students testing sensor prototypes during an afternoon engineering lab."
    ),
    featured_image:
      "https://images.unsplash.com/photo-1523240795612-9a054b0db644?auto=format&fit=crop&w=1400&q=80",
    image_caption: "High school students collaborating on applied studio research projects.",
    format: "article",
    is_featured: false,
    is_recommended: true,
    is_exclusive: false,
    view_count: 13450,
    reading_time_min: 6,
    published_at: "2026-11-25T05:10:00Z",
    author: AUTHORS[1],
    category: cat("education"),
    tags: [TAGS.schools, TAGS.community],
  },
  {
    id: 202,
    title: "How One Elementary Principal Eliminated Homework Battles With a 40-Minute Reading Hour",
    slug: "elementary-principal-eliminated-homework-40-minute-reading-hour",
    excerpt:
      "Replacing repetitive worksheets with daily independent reading and family storytelling produced the district's strongest literacy gains in a decade.",
    content_html: buildLongFormHtml(
      "Three years ago, parents at Cedar Park Elementary spent their evenings wrestling over stacks of photocopied worksheets. Today, backpacks go home with just two things: a library book of the student's choosing and a simple reading log.",
      "The Science Behind Joyful Reading",
      "Literacy specialists partnered with teachers to replace rote evening drills with protected classroom practice and a nightly read-aloud routine. Within two academic years, third-grade reading fluency rose by 19 percentage points.",
      "No child ever fell in love with books because of a worksheet. Give them choice, quiet time, and an adult who listens.",
      "What Other Districts Are Borrowing",
      "Fourteen neighboring schools have now adopted Cedar Park's model, pairing evening reading hours with expanded multilingual bookshelves in school lobbies.",
      "https://images.unsplash.com/photo-1503676260728-1c00da094a0b?auto=format&fit=crop&w=1200&q=80",
      "Elementary classrooms reorganized around small-group reading corners."
    ),
    featured_image:
      "https://images.unsplash.com/photo-1456513080510-7bf3a84b82f8?auto=format&fit=crop&w=1200&q=80",
    image_caption: "Open-shelf reading corners have become the centerpiece of modern elementary literacy programs.",
    format: "article",
    is_featured: false,
    is_recommended: true,
    is_exclusive: false,
    view_count: 10920,
    reading_time_min: 5,
    published_at: "2026-11-24T09:45:00Z",
    author: AUTHORS[0],
    category: cat("education"),
    tags: [TAGS.schools, TAGS.humanInterest],
  },
  {
    id: 203,
    title: "Community Colleges Launch Tuition-Free Clean Energy & Grid Technician Certificates",
    slug: "community-colleges-tuition-free-clean-energy-certificates",
    excerpt:
      "Backed by regional utilities and state workforce grants, 16-week hands-on programs are placing graduates into $65,000+ technical roles before graduation day.",
    content_html: buildLongFormHtml(
      "At the newly commissioned Grid Innovation Center, mid-career hospitality workers and recent graduates spend mornings wiring inverter banks and afternoons troubleshooting heat-pump diagnostics.",
      "Closing the Skilled Trades Bottleneck",
      "Regional utilities warn that modernizing substations and residential electrification will require tens of thousands of certified technicians over the next five years. Short-cycle, debt-free certificates are emerging as the fastest bridge.",
      "Students shouldn't have to carry forty thousand dollars in debt to build the electrical grid of the future.",
      "Built Directly With Employers",
      "Every lab bay mirrors real field equipment donated by partner employers, guaranteeing that graduates arrive on day one ready for certified safety inspections.",
      "https://images.unsplash.com/photo-1509391366360-2e959784a276?auto=format&fit=crop&w=1200&q=80",
      "Solar array diagnostic lab used by trainees in the 16-week certificate program."
    ),
    featured_image:
      "https://images.unsplash.com/photo-1524178232363-1fb2b075b652?auto=format&fit=crop&w=1200&q=80",
    image_caption: "Technical instructors lead hands-on grid modernization workshops for incoming cohorts.",
    format: "article",
    is_featured: false,
    is_recommended: false,
    is_exclusive: false,
    view_count: 7430,
    reading_time_min: 4,
    published_at: "2026-11-23T14:00:00Z",
    author: AUTHORS[1],
    category: cat("education"),
    tags: [TAGS.schools, TAGS.energy],
  },
  {
    id: 204,
    title: "Universities Rethink Essay Grading as AI Writing Assistants Enter Every Dorm Room",
    slug: "universities-rethink-essay-grading-ai-writing-assistants",
    excerpt:
      "Instead of chasing unreliable AI detectors, humanities departments are shifting toward oral defenses, live drafting workshops, and primary-source fieldwork.",
    content_html: buildLongFormHtml(
      "Inside Professor Hannah Brooks's sophomore history seminar, final papers are no longer emailed at midnight and forgotten. Instead, students bring annotated drafts to a twenty-minute roundtable conversation.",
      "Moving Beyond Arms-Race Detection Tools",
      "After studies repeatedly showed automated AI detectors misflagging non-native English speakers, faculty senates across major campuses are redesigning assessments to evaluate reasoning rather than polished prose alone.",
      "Good teaching has always been about watching a mind work through uncertainty. Oral exams and live revision simply bring that back to the center.",
      "Teaching Critical Verification",
      "Many syllabi now include an explicit module asking students to critique AI-generated summaries against archival primary sources — exposing hallucinations firsthand.",
      "https://images.unsplash.com/photo-1541339907198-e08756dedf3f?auto=format&fit=crop&w=1200&q=80",
      "University seminar rooms shifting toward interactive discussion and oral assessment."
    ),
    featured_image:
      "https://images.unsplash.com/photo-1523050854058-8df90110c9f1?auto=format&fit=crop&w=1200&q=80",
    image_caption: "Students and faculty across major campuses are redesigning seminar evaluation for the AI era.",
    format: "article",
    is_featured: false,
    is_recommended: false,
    is_exclusive: true,
    view_count: 12180,
    reading_time_min: 6,
    published_at: "2026-11-22T16:30:00Z",
    author: AUTHORS[1],
    category: cat("education"),
    tags: [TAGS.schools, TAGS.ai],
  },
  {
    id: 205,
    title: "Outdoor Kindergarten Classrooms Are Thriving — Even When the Forecast Says Rain",
    slug: "outdoor-kindergarten-classrooms-thriving-in-rain",
    excerpt:
      "Armed with waterproof boots and magnifying glasses, five-year-olds in forest-based early learning programs show remarkable focus and emotional resilience.",
    content_html: buildLongFormHtml(
      "On a misty November morning, sixteen kindergarteners crouch beside a mossy log counting salamander tracks before sketching leaf shapes in weatherproof notebooks.",
      "Nature as a Daily Curriculum",
      "Early childhood researchers tracking outdoor cohorts report notable improvements in motor coordination, cooperative problem-solving, and calm afternoon transitions compared with conventional indoor-only schedules.",
      "There is no such thing as bad weather for curiosity — only the wrong pair of rain boots.",
      "Expanding Access Beyond Private Tuition",
      "Thanks to state park partnerships and municipal early-childhood grants, public school districts are now opening tuition-free forest kindergarten wings.",
      "https://images.unsplash.com/photo-1503454537195-1dcabb73ffb9?auto=format&fit=crop&w=1200&q=80",
      "Young learners exploring botanical specimens during morning outdoor lessons."
    ),
    featured_image:
      "https://images.unsplash.com/photo-1509062522246-3755977927d7?auto=format&fit=crop&w=1200&q=80",
    image_caption: "Early learning programs are blending outdoor discovery with foundational numeracy and literacy.",
    format: "article",
    is_featured: false,
    is_recommended: false,
    is_exclusive: false,
    view_count: 6120,
    reading_time_min: 4,
    published_at: "2026-11-21T10:15:00Z",
    author: AUTHORS[2],
    category: cat("education"),
    tags: [TAGS.schools, TAGS.climate],
  },

  // ================= INNOVATION (5) =================
  {
    id: 301,
    title: "Inside the Solid-State Battery Factory Promising 10-Minute Charging Without Rare Cobalt",
    slug: "solid-state-battery-factory-10-minute-charging-no-cobalt",
    excerpt:
      "Pilot production lines are finally moving ceramic-electrolyte cells out of university labs and into real winter road tests.",
    content_html: buildLongFormHtml(
      "Inside a spotless dry-room north of Portland, robotic arms stack paper-thin ceramic separator sheets that could rewrite the economics of electric transportation and grid storage.",
      "Solving the Cold-Weather & Safety Bottleneck",
      "Unlike conventional liquid lithium-ion packs, solid-state ceramic electrolytes resist thermal runaway and retain over 88% of their rated range at sub-freezing temperatures — all while eliminating ethically fraught cobalt mining.",
      "Laboratory records are easy to announce. Repeating that chemistry ten thousand times a day at automotive tolerances is where the real breakthrough lives.",
      "Timeline From Pilot Line to Showrooms",
      "Independent test fleets are already logging winter miles across northern highways, with commercial fleet vans slated to receive the first production packs in late 2027.",
      "https://images.unsplash.com/photo-1593941707882-a5bba14938c7?auto=format&fit=crop&w=1200&q=80",
      "High-speed electric vehicle charging bench validating thermal stability across 1,000 cycles."
    ),
    featured_image:
      "https://images.unsplash.com/photo-1518770660439-4636190af475?auto=format&fit=crop&w=1400&q=85",
    image_caption: "Precision circuitry and next-generation battery diagnostics inside the pilot assembly facility.",
    format: "article",
    is_featured: false,
    is_recommended: true,
    is_exclusive: true,
    view_count: 16890,
    reading_time_min: 7,
    published_at: "2026-11-25T04:00:00Z",
    author: AUTHORS[1],
    category: cat("innovation"),
    tags: [TAGS.energy, TAGS.climate],
  },
  {
    id: 302,
    title: "How Open-Source Acoustic Sensors Are Helping Farmers Cut Irrigation Water by 40%",
    slug: "open-source-acoustic-sensors-farmers-cut-irrigation-water",
    excerpt:
      "By listening to microscopic cavitation clicks inside plant stems, low-cost solar nodes tell orchard growers the exact hour trees need moisture.",
    content_html: buildLongFormHtml(
      "Across drought-stressed orchards in the Central Valley, tiny matchbox-sized sensors clipped to almond branches are translating plant thirst into simple text alerts.",
      "Listening Directly to the Tree",
      "Traditional soil probes only measure moisture inches below the surface, often missing what deep roots actually experience. Acoustic sensors detect ultrasonic clicks produced when a tree begins struggling to pull water upward.",
      "Instead of irrigating on a Tuesday calendar schedule, we now water only when the orchard itself asks.",
      "Affordable Hardware Built to Be Repaired",
      "Published under an open hardware license, each weatherproof node costs under $35 to assemble and runs for five years on a tiny solar strip.",
      "https://images.unsplash.com/photo-1625246333195-78d9c38ad449?auto=format&fit=crop&w=1200&q=80",
      "Precision agriculture sensors deployed across drought-resilient orchard rows."
    ),
    featured_image:
      "https://images.unsplash.com/photo-1530836369250-ef72a3f5cda8?auto=format&fit=crop&w=1200&q=80",
    image_caption: "Smart irrigation telemetry paired with open-source field sensors helps farms conserve millions of gallons.",
    format: "article",
    is_featured: false,
    is_recommended: false,
    is_exclusive: false,
    view_count: 9120,
    reading_time_min: 5,
    published_at: "2026-11-24T13:20:00Z",
    author: AUTHORS[1],
    category: cat("innovation"),
    tags: [TAGS.climate, TAGS.energy],
  },
  {
    id: 303,
    title: "Small Rural Hospitals Deploy Offline Medical AI to Spot Stroke Scans in 90 Seconds",
    slug: "rural-hospitals-offline-medical-ai-stroke-scans",
    excerpt:
      "Running entirely on local hospital servers with zero cloud latency, triage models alert on-call neurologists minutes faster when every heartbeat counts.",
    content_html: buildLongFormHtml(
      "At a 28-bed county hospital ninety miles from the nearest major trauma center, an emergency CT scan now triggers an automated triage highlight before the patient has even left the imaging bay.",
      "Privacy-First Intelligence at the Edge",
      "Because the compact neural network runs on an encrypted workstation right inside the radiology suite, patient records never leave hospital walls and the system continues operating even if fiber internet lines fail.",
      "The model never replaces a physician — it simply makes sure the most urgent scan jumps straight to the top of the reading queue.",
      "Dramatically Faster Transfer Decisions",
      "Early audits across eleven rural clinics show median door-to-specialist-review times dropping from 34 minutes to under 6 minutes.",
      "https://images.unsplash.com/photo-1576091160550-2173dba999ef?auto=format&fit=crop&w=1200&q=80",
      "Clinicians reviewing real-time diagnostic triage highlights on a local hospital workstation."
    ),
    featured_image:
      "https://images.unsplash.com/photo-1576091160399-112ba8d25d1d?auto=format&fit=crop&w=1200&q=80",
    image_caption: "Edge-deployed clinical triage software is narrowing the emergency response gap in rural medicine.",
    format: "article",
    is_featured: false,
    is_recommended: true,
    is_exclusive: false,
    view_count: 14110,
    reading_time_min: 5,
    published_at: "2026-11-23T19:05:00Z",
    author: AUTHORS[1],
    category: cat("innovation"),
    tags: [TAGS.ai, TAGS.community],
  },
  {
    id: 304,
    title: "Mass-Timber Skyscrapers Are Proving Wood Can Outperform Steel in Urban Construction",
    slug: "mass-timber-skyscrapers-outperform-steel-urban-construction",
    excerpt:
      "Cross-laminated beams cut construction noise, trim structural build times by 25%, and lock tons of carbon inside every floorplate.",
    content_html: buildLongFormHtml(
      "Rising eighteen stories above the riverfront, the new Timberline Tower smells faintly of Douglas fir rather than wet concrete — and was assembled with a crew half the size of a conventional high-rise.",
      "Engineered for Strength and Fire Resistance",
      "Cross-laminated timber panels are bonded in alternating grain directions, producing remarkable strength-to-weight ratios while forming a protective char layer under extreme heat that exceeds modern fire codes.",
      "Every prefabricated beam arrives numbered like precision furniture. Neighbors barely hear the building go up.",
      "Reshaping Regional Forestry Economies",
      "Sourced from sustainably certified forests, mass-timber demand is revitalizing rural milling towns while slashing embodied carbon emissions by up to 42%.",
      "https://images.unsplash.com/photo-1503387762-592deb58ef4e?auto=format&fit=crop&w=1200&q=80",
      "Architectural timber columns and precision joinery inside a modern low-carbon office building."
    ),
    featured_image:
      "https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?auto=format&fit=crop&w=1200&q=80",
    image_caption: "Next-generation urban architecture blends mass timber interiors with high-efficiency glass facades.",
    format: "article",
    is_featured: false,
    is_recommended: false,
    is_exclusive: false,
    view_count: 8340,
    reading_time_min: 5,
    published_at: "2026-11-22T14:15:00Z",
    author: AUTHORS[1],
    category: cat("innovation"),
    tags: [TAGS.urbanism, TAGS.climate],
  },
  {
    id: 305,
    title: "Why Right-to-Repair Laptops Are Quietly Winning Over Corporate IT Departments",
    slug: "right-to-repair-laptops-winning-corporate-it",
    excerpt:
      "Modular batteries, swappable ports, and five-year repairability scores are slashing e-waste and extending hardware fleets well past traditional refresh cycles.",
    content_html: buildLongFormHtml(
      "For a decade, thinness won every hardware argument — even when a single worn battery forced companies to recycle an otherwise spotless laptop. Now procurement officers are doing the math differently.",
      "Five-Minute Swaps Save Millions",
      "Mid-sized enterprises switching to modular business laptops report a 38% drop in total five-year device expenditure, since technicians can swap keyboards, cooling fans, or USB-C ports in minutes using a single screwdriver.",
      "Sustainability stops being a PR slogan the day it saves your IT budget half a million dollars.",
      "A Ripple Effect Across Consumer Electronics",
      "New European and state-level repairability labels are pushing even legacy manufacturers to publish public schematics and stock genuine spare parts for seven years.",
      "https://images.unsplash.com/photo-1517336714731-489689fd1ca8?auto=format&fit=crop&w=1200&q=80",
      "Modular workstation hardware designed for rapid component upgrades and multi-year longevity."
    ),
    featured_image:
      "https://images.unsplash.com/photo-1498050108023-c5249f4df085?auto=format&fit=crop&w=1200&q=80",
    image_caption: "Repairable engineering is transforming corporate hardware procurement policies.",
    format: "article",
    is_featured: false,
    is_recommended: false,
    is_exclusive: false,
    view_count: 7210,
    reading_time_min: 4,
    published_at: "2026-11-21T08:45:00Z",
    author: AUTHORS[1],
    category: cat("innovation"),
    tags: [TAGS.ai, TAGS.climate],
  },

  // ================= FOOD & TRAVEL (5) =================
  {
    id: 401,
    title: "The Quiet Revival of Heritage Grain Bakeries Turning Small Main Streets Into Destinations",
    slug: "quiet-revival-heritage-grain-bakeries-small-main-streets",
    excerpt:
      "Stone-milled rye, 36-hour natural fermentation, and direct partnerships with regional grain farmers are drawing weekend travelers two hours off the interstate.",
    content_html: buildLongFormHtml(
      "At 6:45 a.m. on a crisp Saturday, a line of locals in flannel jackets and out-of-town cyclists already curls down Elm Street, drawn by the warm aroma of wood-fired country sourdough and cardamom knots.",
      "From Commodity Flour to Terroir",
      "A new generation of bakers is bypassing industrial roller mills in favor of heirloom wheat varieties grown thirty miles away. Stone-milled fresh each week, the flour preserves natural oils and complex nutty sweetness lost in shelf-stable bags.",
      "People assume great bread requires a flight to Paris. Really it requires great local farmers and the patience to let dough sleep overnight.",
      "Anchoring Morning Foot Traffic for Whole Towns",
      "Adjacent bookshops, ceramic studios, and coffee roasters credit these anchor bakeries with turning quiet weekend mornings into thriving regional micro-economies.",
      "https://images.unsplash.com/photo-1509440159596-0249088772ff?auto=format&fit=crop&w=1200&q=80",
      "Freshly scored country loaves cooling on wooden racks after a 36-hour cold fermentation."
    ),
    featured_image:
      "https://images.unsplash.com/photo-1555507036-ab1f4038808a?auto=format&fit=crop&w=1400&q=85",
    image_caption: "Morning pastries and heritage grain loaves fresh from the hearth at a small-town bakery.",
    format: "article",
    is_featured: false,
    is_recommended: true,
    is_exclusive: false,
    view_count: 14780,
    reading_time_min: 5,
    published_at: "2026-11-24T22:15:00Z",
    author: AUTHORS[2],
    category: cat("food-travel"),
    tags: [TAGS.culinary, TAGS.travel],
  },
  {
    id: 402,
    title: "Five Scenic Overnight Train Routes Redefining Slow Winter Travel",
    slug: "five-scenic-overnight-train-routes-slow-winter-travel",
    excerpt:
      "Skip airport security lines and wake up to snow-dusted pine valleys, dining-car coffee, and unhurried conversations with fellow passengers.",
    content_html: buildLongFormHtml(
      "There is a rare hush that settles over a sleeper carriage just after midnight as the train climbs toward the mountain pass, snow tapping softly against the panoramic glass.",
      "The Joy of Arriving Rested",
      "With modernized dining cars serving regional menus and refurbished roomettes offering reliable Wi-Fi and crisp wool blankets, overnight rail bookings climbed 28% this winter.",
      "Flying treats the distance between two cities as an inconvenience to erase. A sleeper train turns the journey itself into the highlight of your week.",
      "Tips for Booking Your First Winter Sleeper",
      "Seasoned riders recommend reserving upper-level observation seats six weeks ahead and packing a lightweight thermos for sunrise coffee in the lounge car.",
      "https://images.unsplash.com/photo-1474487548417-781cb71495f3?auto=format&fit=crop&w=1200&q=80",
      "Passenger rail winding through alpine valleys at first light."
    ),
    featured_image:
      "https://images.unsplash.com/photo-1474487548417-781cb71495f3?auto=format&fit=crop&w=1200&q=80",
    image_caption: "Overnight passenger rail offers a calm, scenic alternative to winter highway and air congestion.",
    format: "article",
    is_featured: false,
    is_recommended: false,
    is_exclusive: false,
    view_count: 11240,
    reading_time_min: 6,
    published_at: "2026-11-24T07:30:00Z",
    author: AUTHORS[2],
    category: cat("food-travel"),
    tags: [TAGS.travel],
  },
  {
    id: 403,
    title: "Inside the Night Markets Bringing Late-Evening Culinary Energy Back to Mid-Sized Cities",
    slug: "night-markets-late-evening-culinary-energy",
    excerpt:
      "Pop-up noodle stalls, wood-fired flatbreads, and acoustic buskers are transforming underused civic plazas into joyful weekend gathering places.",
    content_html: buildLongFormHtml(
      "Strings of warm Edison bulbs sway above forty food tents as steam rises from cast-iron woks, wood-fired clay ovens, and bubbling broth kettles.",
      "A Low-Risk Launchpad for Immigrant & First-Time Chefs",
      "With commercial restaurant build-outs routinely exceeding $400,000, weekend night markets let talented cooks test menus, build loyal followings, and turn a profit with minimal upfront capital.",
      "Six of our city's most celebrated brick-and-mortar restaurants started right here under a ten-by-ten canopy.",
      "What to Order Before It Sells Out",
      "Arrive before 7:30 p.m. for hand-pulled chili oil noodles, charred citrus mocktails, and crisp sesame scallion pancakes.",
      "https://images.unsplash.com/photo-1555939594-58d7cb561ad1?auto=format&fit=crop&w=1200&q=80",
      "Open-flame street food stalls drawing vibrant evening crowds."
    ),
    featured_image:
      "https://images.unsplash.com/photo-1504674900247-0877df9cc836?auto=format&fit=crop&w=1200&q=80",
    image_caption: "Vibrant regional dishes showcased by independent vendors at weekend urban night markets.",
    format: "article",
    is_featured: false,
    is_recommended: false,
    is_exclusive: false,
    view_count: 9380,
    reading_time_min: 5,
    published_at: "2026-11-23T11:45:00Z",
    author: AUTHORS[2],
    category: cat("food-travel"),
    tags: [TAGS.culinary, TAGS.community],
  },
  {
    id: 404,
    title: "48 Hours Along the Forgotten Lighthouse Trail: Sea Fog, Cedar Cabins, and Chowder Shacks",
    slug: "48-hours-forgotten-lighthouse-trail-coastal-escape",
    excerpt:
      "Skip the crowded resort boardwalks for rugged basalt cliffs, working fishing harbors, and quiet coastal trails where cell reception fades out.",
    content_html: buildLongFormHtml(
      "Two hours north of the tourist highway, the road narrows to two lanes framed by Sitka spruce and the rhythmic roar of Pacific surf.",
      "Where Time Moves With the Tides",
      "Between low-tide agate hunting and warming up beside a woodstove with a bowl of smoked salmon chowder, the Lighthouse Trail rewards travelers who leave packed itineraries behind.",
      "The best thing on this coastline isn't on any top-ten list — it's sitting on a weathered cedar bench watching the harbor boats return at four o'clock.",
      "Weekend Packing Notes",
      "Bring layered merino wool, a pair of binoculars for migrating gray whales, and cash for roadside smoked-fish stands.",
      "https://images.unsplash.com/photo-1507525428034-b723cf961d3e?auto=format&fit=crop&w=1200&q=80",
      "Misty coastal cliffs along the quiet northern lighthouse corridor."
    ),
    featured_image:
      "https://images.unsplash.com/photo-1499793983690-e29da59ef1c2?auto=format&fit=crop&w=1200&q=80",
    image_caption: "Cedar cottages overlooking the misty shoreline offer a tranquil off-season coastal retreat.",
    format: "article",
    is_featured: false,
    is_recommended: false,
    is_exclusive: false,
    view_count: 8510,
    reading_time_min: 5,
    published_at: "2026-11-22T09:10:00Z",
    author: AUTHORS[2],
    category: cat("food-travel"),
    tags: [TAGS.travel, TAGS.culinary],
  },
  {
    id: 405,
    title: "Why Specialty Tea Rooms Are Becoming the New Quiet Third Place for Evening Conversations",
    slug: "specialty-tea-rooms-new-quiet-third-place",
    excerpt:
      "Open until 11 p.m. with warm lighting, zero blaring music, and single-origin oolongs, modern tea lounges are drawing readers, writers, and friends.",
    content_html: buildLongFormHtml(
      "Step inside Cedar & Steep at 9 p.m. on a Friday and you won't have to shout over a DJ. Instead, clay teapots steam gently on walnut tables while friends play chess and read paperbacks.",
      "Designing for Unhurried Connection",
      "As younger urbanites seek alcohol-free evening spaces that still feel atmospheric and adult, independent tea houses have quietly doubled in number across major neighborhoods.",
      "Coffee shops rush you out by three o'clock and bars turn up the volume by eight. People desperately wanted a warm evening room where you can actually hear each other think.",
      "A Taste of Single-Origin Craft",
      "Many tea rooms pair high-mountain roasted oolongs and ceremonial matcha with house-made black sesame shortbread and seasonal fruit tarts.",
      "https://images.unsplash.com/photo-1544787219-7f47ccb76574?auto=format&fit=crop&w=1200&q=80",
      "Single-origin loose-leaf tea service prepared in hand-thrown stoneware."
    ),
    featured_image:
      "https://images.unsplash.com/photo-1556679343-c7306c1976bc?auto=format&fit=crop&w=1200&q=80",
    image_caption: "Quiet late-night tea lounges are emerging as a cherished urban refuge for conversation.",
    format: "article",
    is_featured: false,
    is_recommended: false,
    is_exclusive: false,
    view_count: 7940,
    reading_time_min: 4,
    published_at: "2026-11-20T18:00:00Z",
    author: AUTHORS[2],
    category: cat("food-travel"),
    tags: [TAGS.culinary, TAGS.community],
  },

  // ================= LATEST VIDEOS (5) =================
  {
    id: 501,
    title: "Watch: Inside the 48-Hour Restoration of a 100-Year-Old Harbor Lighthouse Lens",
    slug: "video-restoration-100-year-old-harbor-lighthouse-lens",
    excerpt:
      "Our visual desk climbs 142 spiral iron steps with master optical preservationists polishing 300 hand-ground prisms by hand.",
    content_html: buildLongFormHtml(
      "Perched 180 feet above breaking swells, the century-old Fresnel lens still projects a beam visible eighteen nautical miles offshore — thanks to a tiny team of specialists who treat glass and brass like fine horology.",
      "Behind the Scenes With the Preservation Crew",
      "Using lint-free cotton swabs and museum-grade optics polish, the crew spent two full days calibrating the mercury-free brass bearing assembly so the two-ton glass array glides with the push of a single finger.",
      "When you flip the switch at dusk and watch those prisms catch fire against the fog, you feel connected to every keeper who stood watch here since 1924.",
      "Preserving Maritime Heritage for Modern Navigators",
      "Even in the era of GPS chartplotters, coastal captains still rely on the lighthouse's unmistakable rhythmic flash during electrical storms.",
      "https://images.unsplash.com/photo-1507525428034-b723cf961d3e?auto=format&fit=crop&w=1200&q=80",
      "Dusk settling over the headland as the restored beacon illuminates the coastline."
    ),
    featured_image:
      "https://images.unsplash.com/photo-1500530855697-b586d89ba3ee?auto=format&fit=crop&w=1000&q=80",
    image_caption: "Documentary dispatch: maritime preservationists restoring the historic coastal beacon.",
    format: "video",
    video_duration: "08:42",
    video_url: "https://www.youtube.com/embed/dQw4w9WgXcQ",
    is_featured: false,
    is_recommended: true,
    is_exclusive: false,
    view_count: 19420,
    reading_time_min: 4,
    published_at: "2026-11-25T07:00:00Z",
    author: AUTHORS[0],
    category: cat("videos"),
    tags: [TAGS.documentary, TAGS.humanInterest],
  },
  {
    id: 502,
    title: "Mini-Doc: The Street Violinist Teaching Free After-School Lessons in a Subway Plaza",
    slug: "video-street-violinist-free-after-school-lessons",
    excerpt:
      "Every afternoon at 4 p.m., retired conservatory cellist and violinist David Okafor hands out quarter-size instruments to neighborhood kids.",
    content_html: buildLongFormHtml(
      "What started with one borrowed violin case beside a transit entrance has blossomed into a twenty-piece youth string ensemble performing monthly concerts in the plaza.",
      "Music Without Gatekeepers",
      "Local luthiers now donate refurbished instruments and spare bows, ensuring no family ever turns away because of cost.",
      "Talent is distributed everywhere. Opportunity is the only part we have to build by hand.",
      "Watch the Ensemble's Autumn Concert",
      "Our cameras followed the group through three weeks of rehearsals leading up to their first packed performance at the civic library amphitheater.",
      "https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?auto=format&fit=crop&w=1200&q=80",
      "Youth string ensemble tuning up ahead of their community plaza recital."
    ),
    featured_image:
      "https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?auto=format&fit=crop&w=1000&q=80",
    image_caption: "Short documentary profiling neighborhood music mentorship in action.",
    format: "video",
    video_duration: "06:15",
    is_featured: false,
    is_recommended: false,
    is_exclusive: false,
    view_count: 14600,
    reading_time_min: 3,
    published_at: "2026-11-24T15:00:00Z",
    author: AUTHORS[2],
    category: cat("videos"),
    tags: [TAGS.documentary, TAGS.community],
  },
  {
    id: 503,
    title: "Field Report: Inside an Autonomous Vertical Farm Feeding 40 Neighborhood Grocers",
    slug: "video-autonomous-vertical-farm-neighborhood-grocers",
    excerpt:
      "Using 95% less water than open-field lettuce, a converted warehouse delivers crisp greens within three hours of harvest.",
    content_html: buildLongFormHtml(
      "Behind an unmarked brick loading dock five minutes from downtown, stacked hydroponic towers glow violet under spectrum-tuned LEDs.",
      "Zero Food Miles, Maximum Flavor",
      "Because herbs and leafy greens never sit in refrigerated trucks for five days, grocers report nearly triple the shelf life and virtually zero produce shrinkage.",
      "Freshness isn't a marketing word when the basil was harvested before breakfast two miles away.",
      "Scaling Sustainable Urban Food Systems",
      "Powered by 100% municipal wind contracts, the facility plans to open two additional neighborhood hubs next spring.",
      "https://images.unsplash.com/photo-1530836369250-ef72a3f5cda8?auto=format&fit=crop&w=1200&q=80",
      "Hydroponic harvest trays inspected ahead of morning neighborhood deliveries."
    ),
    featured_image:
      "https://images.unsplash.com/photo-1466692476868-aef1dfb1e735?auto=format&fit=crop&w=1000&q=80",
    image_caption: "Inside the indoor vertical farm supplying hyper-local produce year-round.",
    format: "video",
    video_duration: "05:38",
    is_featured: false,
    is_recommended: false,
    is_exclusive: false,
    view_count: 10880,
    reading_time_min: 3,
    published_at: "2026-11-23T13:10:00Z",
    author: AUTHORS[1],
    category: cat("videos"),
    tags: [TAGS.documentary, TAGS.climate],
  },
  {
    id: 504,
    title: "Studio Talk: Why Urban Architects Are Designing Apartment Courtyards Around Elders & Kids",
    slug: "video-urban-architects-intergenerational-courtyards",
    excerpt:
      "A 10-minute conversation on intergenerational housing blocks that combat loneliness while making cities kinder for every age.",
    content_html: buildLongFormHtml(
      "In our latest studio dispatch, urban planner Naomi Sato walks through blueprints that put preschool gardens and senior reading lounges around the exact same sunlit courtyard.",
      "Designing Against Everyday Isolation",
      "Small architectural touches — shaded benches every fifty feet, ground-floor community kitchens, and wide stroller-friendly ramps — turn anonymous hallways into genuine neighborhoods.",
      "When you design a building that works beautifully for an eight-year-old and an eighty-year-old, it works brilliantly for everyone in between.",
      "Lessons Already Built Across Three Cities",
      "Residents in early intergenerational pilot blocks report knowing an average of nine neighbors by first name within six months of moving in.",
      "https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?auto=format&fit=crop&w=1200&q=80",
      "Sunlit courtyard architecture designed to encourage spontaneous neighborly encounters."
    ),
    featured_image:
      "https://images.unsplash.com/photo-1513694203232-719a280e022f?auto=format&fit=crop&w=1000&q=80",
    image_caption: "Studio interview exploring human-centered intergenerational urban housing.",
    format: "video",
    video_duration: "10:12",
    is_featured: false,
    is_recommended: false,
    is_exclusive: false,
    view_count: 8930,
    reading_time_min: 4,
    published_at: "2026-11-22T12:00:00Z",
    author: AUTHORS[0],
    category: cat("videos"),
    tags: [TAGS.documentary, TAGS.urbanism],
  },
  {
    id: 505,
    title: "Chef's Table Dispatch: A 3 A.M. Morning With the Family Making 4,000 Hand-Folded Dumplings",
    slug: "video-3am-morning-family-hand-folded-dumplings",
    excerpt:
      "Flour dust, rhythmic rolling pins, and three generations preserving a beloved neighborhood staple one pleated wrapper at a time.",
    content_html: buildLongFormHtml(
      "Long before the city's first bus clears the depot, lights glow warm behind the steamed-up window of Golden Fold Dumpling House.",
      "Three Generations at One Marble Counter",
      "Grandmother Mei still rolls dough skins at forty per minute while her grandson manages online catering orders and sources pasture-raised pork from a farm across the river.",
      "Machines can fold faster, sure. But your hands know immediately when the winter air makes the dough need one extra spoonful of warm water.",
      "The Taste of Neighborhood Continuity",
      "Watch our morning visual portrait celebrating the quiet mastery that feeds hundreds of commuters every lunchtime.",
      "https://images.unsplash.com/photo-1496116218417-1a781b1c416c?auto=format&fit=crop&w=1200&q=80",
      "Freshly pleated dumplings lined up on cedar steaming trays before dawn."
    ),
    featured_image:
      "https://images.unsplash.com/photo-1496116218417-1a781b1c416c?auto=format&fit=crop&w=1000&q=80",
    image_caption: "Early-morning craft inside a third-generation neighborhood dumpling kitchen.",
    format: "video",
    video_duration: "07:04",
    is_featured: false,
    is_recommended: false,
    is_exclusive: false,
    view_count: 13270,
    reading_time_min: 3,
    published_at: "2026-11-21T16:40:00Z",
    author: AUTHORS[2],
    category: cat("videos"),
    tags: [TAGS.documentary, TAGS.culinary],
  },
];

export const STATIC_PAGES: Record<string, StaticPage> = {
  "about-us": {
    slug: "about-us",
    title: "About Sunflower News",
    subtitle: "Where voices unite, stories flourish, and community thrives through independent journalism.",
    updated_at: "November 2026",
    content_html: `
      <p>Sunflower News is an independent digital newspaper dedicated to clear, human-centered reporting across local civic life, education, practical innovation, and regional culture.</p>
      <h2>Our Editorial Standard</h2>
      <p>We believe readers deserve journalism that respects their intelligence and their time. Every story we publish is grounded in primary reporting, verified data, and real conversations with the people closest to the subject.</p>
      <h2>Independent & Reader-Supported</h2>
      <p>Our newsroom operates independently, supported by thoughtful newsletter subscribers, reader memberships, and transparent partnerships that never influence editorial coverage.</p>
    `,
  },
  "contact-us": {
    slug: "contact-us",
    title: "Contact Us",
    subtitle: "Send a news tip, correction, partnership inquiry, or note to our editorial desk.",
    updated_at: "November 2026",
    content_html: `
      <p>Have a story tip, neighborhood event, or feedback on our reporting? Our editors read every submission carefully.</p>
      <ul>
        <li><strong>Editorial Desk:</strong> editors@sunflowernews.com</li>
        <li><strong>Reader Support & Subscriptions:</strong> support@sunflowernews.com</li>
        <li><strong>Press & Partnerships:</strong> partners@sunflowernews.com</li>
      </ul>
    `,
  },
  "privacy-policy": {
    slug: "privacy-policy",
    title: "Privacy Policy",
    subtitle: "How we protect your personal information and respect your inbox.",
    updated_at: "November 2026",
    content_html: `
      <p>At Sunflower News, we treat reader trust as our most valuable asset. We collect only the minimum information required to deliver newsletters, save your bookmarked articles, and maintain your account.</p>
      <h2>Information We Collect</h2>
      <p>When you subscribe to our newsletter or register an account, we store your email address and account preferences securely. We never sell, rent, or broker reader email lists to third parties.</p>
      <h2>Your Controls</h2>
      <p>You may unsubscribe from any newsletter with a single click or request complete deletion of your account data at any time by contacting support@sunflowernews.com.</p>
    `,
  },
  "cookie-policy": {
    slug: "cookie-policy",
    title: "Cookie Policy",
    subtitle: "Transparent details on essential cookies and local storage used on Sunflower News.",
    updated_at: "November 2026",
    content_html: `
      <p>Sunflower News uses essential cookies and browser local storage to remember your saved Favorite Articles (bookmarks), maintain secure login sessions, and keep the site fast and reliable.</p>
      <h2>Types of Cookies</h2>
      <ul>
        <li><strong>Strictly Necessary Cookies:</strong> Required for authentication sessions and security protections.</li>
        <li><strong>Preference Storage:</strong> Stores your locally bookmarked stories even when browsing without an account.</li>
      </ul>
    `,
  },
  "terms-of-service": {
    slug: "terms-of-service",
    title: "Terms of Service",
    subtitle: "Guidelines for reading, sharing, and participating in the Sunflower News community.",
    updated_at: "November 2026",
    content_html: `
      <p>By accessing Sunflower News, you agree to use our articles and services for lawful, personal, and non-commercial purposes unless you have obtained written syndication permission.</p>
      <h2>Intellectual Property</h2>
      <p>All original reporting, photography, graphics, and editorial design remain the property of Sunflower News and its credited contributors. Brief quotations with clear attribution and a link back to the original article are always welcome.</p>
    `,
  },
};
