const express = require('express');
const { engine } = require('express-handlebars');
const helmet = require('helmet');
const compression = require('compression');
const path = require('path');
const fs = require('fs');

const { SITE_URL } = require('./config/site');
const STATIC_ROUTES = require('./config/routes');
const suits = require('./data/suits');
const failures = require('./data/failures');
const articles = require('./data/articles');
const faqs = require('./data/faqs');

const app = express();
const PORT = process.env.PORT || 3000;

// ── Security & performance ──────────────────────────────────────
app.use(helmet({ contentSecurityPolicy: false }));
app.use(compression());

// ── Static assets ───────────────────────────────────────────────
app.use(express.static(path.join(__dirname, 'public'), {
  maxAge: '7d',
  etag: true
}));

// ── Handlebars engine ────────────────────────────────────────────
app.engine('hbs', engine({
  extname: '.hbs',
  defaultLayout: 'main',
  layoutsDir: path.join(__dirname, 'views/layouts'),
  partialsDir: path.join(__dirname, 'views/partials'),
  helpers: {
    eq: (a, b) => a === b,
    or: (a, b) => a || b,
    formatPressure: (suit) => {
      if (suit.pressurePsi) return `${suit.pressurePsi} psi / ${suit.pressureKpa} kPa`;
      if (suit.pressureHpa) return `${suit.pressureHpa} hPa`;
      return 'TBD';
    },
    formatMass: (suit) => {
      if (suit.systemMassLb) return `${suit.systemMassLb} lb (system)`;
      if (suit.massLb) return `${suit.massLb} lb`;
      return 'TBD';
    },
    // Both unit systems, derived from whichever one the source gives (1 psi = 6.895 kPa, 1 hPa = 0.1 kPa)
    pressureBoth: (suit) => {
      const kpa = suit.pressureKpa || (suit.pressureHpa ? suit.pressureHpa / 10 : null);
      if (!kpa && !suit.pressurePsi) return '—';
      return `${suit.pressurePsi || (kpa / 6.895).toFixed(1)} psi (${Math.round(kpa || suit.pressurePsi * 6.895)} kPa)`;
    },
    massBoth: (suit) => {
      const lb = suit.systemMassLb || suit.massLb;
      return lb ? `${lb} lb (${Math.round(lb * 0.4536)} kg)` : '—';
    },
    formatEVA: (hr) => hr ? `${hr} hours` : 'N/A',
    nationLabel: (n) => ({ us: 'United States', soviet: 'Soviet / Russia', china: 'China / CMSA', esa: 'Europe / ESA' }[n] || n),
    nationColor: (n) => ({ us: 'cyan', soviet: 'gold', china: 'gold', esa: 'purple' }[n] || 'paper'),
    severityColor: (s) => ({ Critical: 'red', High: 'gold', Medium: 'paper3' }[s] || 'paper3'),
    truncate: (str, len) => str && str.length > len ? str.slice(0, len) + '…' : str,
    currentYear: () => new Date().getFullYear(),
    json: (ctx) => JSON.stringify(ctx),
    statusColor: (s) => {
      if (!s) return 'paper3';
      if (s.includes('Active')) return 'green';
      if (s.includes('development')) return 'purple';
      return 'paper3';
    },
    hasPhoto: (slug) => fs.existsSync(path.join(__dirname, 'public/images/suits', slug + '.jpg'))
  }
}));
app.set('view engine', 'hbs');
app.set('views', path.join(__dirname, 'views'));

// ── SEO helpers ─────────────────────────────────────────────────
const siteUrl = SITE_URL;
const defaultMeta = {
  siteName: 'The Spacesuits',
  siteUrl,
  twitterHandle: '@thespacesuits',
  defaultTitle: `Spacesuits: Specs, History & Failures of ${suits.length} Space Suits`,
  defaultDescription: `Compare ${suits.length} space suits from NASA, Russia, China, Europe and SpaceX: pressure, weight, life support and what went wrong. Engineering records from 1956 to Artemis.`,
  defaultImage: `${siteUrl}/images/og-default.jpg`
};

// ── JSON-LD helpers ─────────────────────────────────────────
const firstSuitYear = Math.min(...suits.filter(s => s.firstUse).map(s => s.firstUse));
const jsonLdTag = (obj) => `<script type="application/ld+json">${JSON.stringify(obj)}</script>`;
const orgNode = {
  '@type': 'Organization',
  '@id': `${siteUrl}/#organization`,
  name: 'Metakosmos Group',
  url: siteUrl,
  sameAs: [
    'https://x.com/MetakosmosOrg',
    'https://www.linkedin.com/company/spacesuits-com/',
    'https://www.youtube.com/@metakosmos'
  ]
};
const faqNode = (list) => ({
  '@type': 'FAQPage',
  mainEntity: list.map(f => ({
    '@type': 'Question', name: f.q,
    acceptedAnswer: { '@type': 'Answer', text: f.a.replace(/<[^>]+>/g, '') }
  }))
});
const faqLd = (list) => jsonLdTag({ '@context': 'https://schema.org', ...faqNode(list) });
const bySortYear = (a, b) => (a.sortYear - b.sortYear) || a.variantId.localeCompare(b.variantId);
const breadcrumbLd = (canonical, label) => jsonLdTag({
  '@context': 'https://schema.org',
  '@type': 'BreadcrumbList',
  itemListElement: [
    { '@type': 'ListItem', position: 1, name: 'Home', item: siteUrl },
    { '@type': 'ListItem', position: 2, name: label, item: canonical }
  ]
});

// ── Subsystem definitions (module-level: used by home + subsystems routes) ──
const SUB_DEFS = [
  { tag:'gloves',       label:'Gloves & Dexterity',      color:'gold',
    description:'Most persistent mission-limiting subsystem across all three programs. 12 development lines documented. Torque vs thermal paradox at finger-joint level remains unsolved.' },
  { tag:'helmet',       label:'Helmets & Visors',         color:'cyan',
    description:'Visibility, thermal load, comms, dust contamination and maintainability. Helmet penetrations in dusty lunar environments proved consistently problematic across Apollo and concept studies.' },
  { tag:'life-support', label:'Life Support / LSS',        color:'red',
    description:'Vehicle-fed IVA vs umbilical EVA vs autonomous backpack. EVA-23 water intrusion (2013) proved contamination sensitivity is life-critical. Water loop management now rated P1 priority.',
    mkLink: { lead: 'Further reading:', label: 'Suit telemetry systems: the data layer behind extreme-environment performance', href: 'https://www.metakosmos.co/blog/suit-telemetry-systems-the-data-layer-behind-extreme-environment-performance' } },
  { tag:'torso-entry',  label:'Torso & Entry Systems',     color:'cyan',
    description:'Front vs rear-entry architecture. Soviets pioneered rear-entry from KRECHET (1967) through Orlan. US adopted modular HUT from Shuttle EMU. Rear-entry enables solo donning — critical for planetary surface ops.' },
  { tag:'mobility',     label:'Mobility Joints',           color:'purple',
    description:'Link-net restraint (IVA ideal, EVA insufficient) to hard-bearing modular joints. Soviet and US programs independently converged on convolute→hard-bearing progression. Partial-gravity mobility remains under-characterised.' },
  { tag:'thermal',      label:'Thermal & Materials',       color:'green',
    description:'LCG became mandatory post-Apollo as EVA duration increased. Dust, cold shadow, and hot-sun regimes simultaneously present at lunar south pole. Modular outer layers and self-cleaning concepts needed.',
    mkLink: { lead: 'The same heat-loss problem under pressure, at the bottom of the sea:', label: 'Saturation diving: how deep, how long, how dangerous', href: 'https://www.metakosmos.co/blog/saturation-diving-explained' } },
];

// ── Contextual links to Metakosmos (publisher) ──────────────────
const MK = 'https://www.metakosmos.co';
const MK_SUIT_LINK = {
  EVA:  { lead: 'How EVA crews are monitored today, and where the gaps are:', label: 'Astronaut EVA monitoring', href: `${MK}/space/astronaut-eva` },
  IEVA: { lead: 'How EVA crews are monitored today, and where the gaps are:', label: 'Astronaut EVA monitoring', href: `${MK}/space/astronaut-eva` },
  IVA:  { lead: 'How launch and re-entry suits are monitored:', label: 'IVA and launch-entry operations', href: `${MK}/space/launch-entry-iva` },
};
// Second contextual link: Metakosmos explainers that share the same physiology.
const MK_GSUIT = { lead: 'Launch and entry load the body the way fighter manoeuvres do:', label: 'G-suit explained: how it works and how many Gs it adds', href: `${MK}/blog/g-suit-anti-g-suit-explained` };
const MK_HALO  = { lead: 'Early pressure suits were built for the same thin air high-altitude jumpers face:', label: 'HALO vs HAHO: meaning, altitudes and key differences', href: `${MK}/blog/halo-vs-haho-military-free-fall-explained` };
const mkSuitLink2 = (suit) =>
  suit.category === 'IVA' ? MK_GSUIT
  : (suit.category === 'Prototype' && /USAF|US Navy/.test(suit.agency || '')) ? MK_HALO
  : undefined;
const MK_FAILURE_LINK = {
  'FAIL-007': { lead: 'What continuous suit telemetry would have shown:', label: 'Kernel360', href: `${MK}/products/kernel360` },
};

// ── Routes ───────────────────────────────────────────────────────

// HOME
app.get('/', (req, res) => {
  const featured = suits.filter(s => ['apollo-a7l','berkut','enhanced-emu','orlan-m'].includes(s.id));
  const criticalFailures = failures.filter(f => f.severity === 'Critical').slice(0, 4);
  const nations = [...new Set(suits.map(s => s.nation))];
  res.render('pages/home', {
    title: defaultMeta.defaultTitle,
    meta: { ...defaultMeta, canonical: siteUrl },
    suits: suits.slice(0, 6),
    featured,
    criticalFailures,
    totalSuits: suits.length,
    totalFailures: failures.length,
    totalNations: nations.length,
    subsystemCount: SUB_DEFS.length,
    usSuitCount: suits.filter(s => s.nation === 'us').length,
    sovietSuitCount: suits.filter(s => s.nation === 'soviet').length,
    chinaSuitCount: suits.filter(s => s.nation === 'china').length,
    esaSuitCount: suits.filter(s => s.nation === 'esa').length,
    chinaEsaSuitCount: suits.filter(s => s.nation === 'china' || s.nation === 'esa').length,
    tickerGroups: ['us','soviet','china','esa'].map(n => ({
      label: { us: 'US', soviet: 'SOVIET/RU', china: 'CHINA', esa: 'EUROPE/ESA' }[n],
      names: suits.filter(s => !s.isPrototype && s.nation === n).map(s => s.name).join(' · ')
    })).filter(g => g.names),
    jsonLd: jsonLdTag({
      '@context': 'https://schema.org',
      '@graph': [orgNode, {
        '@type': 'WebSite',
        '@id': `${siteUrl}/#website`,
        name: 'The Spacesuits',
        url: siteUrl,
        description: defaultMeta.defaultDescription,
        publisher: { '@id': `${siteUrl}/#organization` }
      }]
    })
  });
});

// DATABASE — all suits
app.get('/database', (req, res) => {
  const filtered = suits.slice().sort((a, b) => (a.sortYear - b.sortYear) || a.variantId.localeCompare(b.variantId));
  res.render('pages/database', {
    title: `Spacesuit Database: ${suits.length} Suits With Specs & Photos | The Spacesuits`,
    meta: {
      ...defaultMeta,
      pageTitle: 'Suit Database',
      pageDescription: `Every space suit in one place: ${suits.length} US, Soviet, Russian, Chinese and European designs. Filter by nation or type and compare pressure, mass and life support.`,
      canonical: `${siteUrl}/database`
    },
    suits: filtered,
    totalCount: filtered.length,
    prototypeCount: suits.filter(s => s.isPrototype).length,
    jsonLd: jsonLdTag({
      '@context': 'https://schema.org',
      '@type': 'Dataset',
      '@id': `${siteUrl}/database`,
      name: 'Spacesuit Variant Database',
      description: `Complete spacesuit variant database. ${suits.length} suits documented across US, Soviet, Russian, Chinese and European programs.`,
      url: `${siteUrl}/database`,
      creator: { '@id': `${siteUrl}/#organization` },
      numberOfItems: suits.length,
      temporalCoverage: `${firstSuitYear}/${new Date().getFullYear()}`
    })
  });
});

// DATABASE — IVA suits
app.get('/database/iva', (req, res) => {
  const ivaSuits = suits.filter(s => s.category === 'IVA')
    .sort((a, b) => (a.sortYear - b.sortYear) || a.variantId.localeCompare(b.variantId));
  res.render('pages/database-category', {
    title: 'IVA Suits: What They Are & Every One Compared | The Spacesuits',
    meta: {
      ...defaultMeta,
      pageTitle: 'IVA Suits: What They Are & Every One Compared',
      pageDescription: `IVA suits are worn inside the spacecraft for launch and re-entry. Compare ${ivaSuits.length}, from Gagarin’s SK-1 to SpaceX and Orion, and see how they differ from EVA suits.`,
      canonical: `${siteUrl}/database/iva`
    },
    categoryLabel: 'IVA',
    heading: 'IVA Spacesuits',
    tableCaption: 'IVA spacesuits by first use',
    faqs: faqs.iva,
    categoryDesc: 'An IVA (intravehicular activity) suit is the pressure suit astronauts wear inside a spacecraft for launch, docking and re-entry. It is a safety system: if the cabin loses pressure, the suit keeps the crew alive. IVA suits are lighter than EVA suits, draw life support from the vehicle and are not built for spacewalks.',
    suits: ivaSuits,
    totalCount: ivaSuits.length,
    jsonLd: jsonLdTag({
      '@context': 'https://schema.org',
      '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'Home', item: siteUrl },
        { '@type': 'ListItem', position: 2, name: 'Suit Database', item: `${siteUrl}/database` },
        { '@type': 'ListItem', position: 3, name: 'IVA Suits', item: `${siteUrl}/database/iva` }
      ]
    }) + faqLd(faqs.iva)
  });
});

// DATABASE — EVA suits
app.get('/database/eva', (req, res) => {
  // IEVA suits (Gemini, Apollo) were worn outside the vehicle, so they belong here too
  const evaSuits = suits.filter(s => ['EVA', 'IEVA'].includes(s.category))
    .sort((a, b) => (a.sortYear - b.sortYear) || a.variantId.localeCompare(b.variantId));
  res.render('pages/database-category', {
    title: 'EVA Suits: Every Spacewalk Suit Compared | The Spacesuits',
    meta: {
      ...defaultMeta,
      pageTitle: 'EVA Suits: Every Spacewalk Suit Compared',
      pageDescription: `What an EVA suit is, and how ${evaSuits.length} of them compare on pressure, weight and spacewalk time: Berkut, Apollo, the NASA EMU, Orlan, Feitian, SpaceX and AxEMU.`,
      canonical: `${siteUrl}/database/eva`
    },
    categoryLabel: 'EVA',
    heading: 'EVA Spacesuits',
    tableCaption: 'EVA and dual-role (IEVA) spacesuits by year of development',
    faqs: faqs.eva,
    categoryDesc: 'An EVA (extravehicular activity) suit is the spacesuit astronauts wear outside the spacecraft, on spacewalks and on the Moon. It is close to a one-person spacecraft: it holds pressure, supplies oxygen, removes heat and carbon dioxide, and protects against temperature extremes and micrometeoroids.',
    suits: evaSuits,
    totalCount: evaSuits.length,
    jsonLd: jsonLdTag({
      '@context': 'https://schema.org',
      '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'Home', item: siteUrl },
        { '@type': 'ListItem', position: 2, name: 'Suit Database', item: `${siteUrl}/database` },
        { '@type': 'ListItem', position: 3, name: 'EVA Suits', item: `${siteUrl}/database/eva` }
      ]
    }) + faqLd(faqs.eva)
  });
});

// INDIVIDUAL SUIT
app.get('/suits/:slug', (req, res) => {
  const suit = suits.find(s => s.slug === req.params.slug);
  if (!suit) return res.status(404).render('pages/404', { title: '404 — The Spacesuits', meta: defaultMeta });
  // Nearest suits first: same nation and same flown/prototype group, then closest in time.
  // (Taking the first three of each nation sent every US page's links to the same prototypes.)
  const distance = (s) => Math.abs(s.sortYear - suit.sortYear)
    + (s.nation === suit.nation ? 0 : 40)
    + (Boolean(s.isPrototype) === Boolean(suit.isPrototype) ? 0 : 40)
    + (s.category === suit.category ? 0 : 5);
  const related = suits.filter(s => s.id !== suit.id)
    .sort((a, b) => distance(a) - distance(b) || bySortYear(a, b)).slice(0, 3);
  const suitFailures = failures.filter(f => {
    // Program name substring match (existing)
    if (f.program.toLowerCase().includes(suit.program.toLowerCase())) return true;
    if (f.program.toLowerCase().includes(suit.name.split(' ')[0].toLowerCase())) return true;
    // Nation-scoped failures for China and ESA (program-level entries)
    if (['china', 'esa'].includes(suit.nation) && f.nation === suit.nation) return true;
    // Subsystem tag overlap
    if (suit.subsystemTags && suit.subsystemTags.some(tag =>
      f.subsystem && f.subsystem.toLowerCase().includes(tag.replace('-', ' ')))) return true;
    return false;
  });
  res.render('suits/detail', {
    title: suit.meta.title,
    ...suit,
    meta: {
      ...defaultMeta,
      pageTitle: suit.meta.title.replace(' | The Spacesuits', ''),
      pageDescription: suit.meta.description,
      canonical: `${siteUrl}/suits/${suit.slug}`,
      ogImage: fs.existsSync(path.join(__dirname, 'public/images/og/suits', suit.slug + '.jpg'))
        ? `${siteUrl}/images/og/suits/${suit.slug}.jpg`
        : undefined,
      ogImageAlt: `${suit.name} spacesuit — ${suit.program}`
    },
    related,
    suitFailures,
    referencedIn: articles.filter(a => a.relatedSuits.includes(suit.slug)),
    mkLink: MK_SUIT_LINK[suit.category],
    mkLink2: mkSuitLink2(suit),
    jsonLd: jsonLdTag({
      '@context': 'https://schema.org',
      '@graph': [
        {
          '@type': 'TechArticle',
          '@id': `${siteUrl}/suits/${suit.slug}#article`,
          headline: suit.meta.title.replace(' | The Spacesuits', ''),
          description: suit.meta.description,
          url: `${siteUrl}/suits/${suit.slug}`,
          image: `${siteUrl}/images/og/suits/${suit.slug}.jpg`,
          inLanguage: 'en',
          isPartOf: { '@id': `${siteUrl}/#website` },
          about: { '@type': 'Thing', name: suit.name },
          publisher: { '@id': `${siteUrl}/#organization` }
        },
        {
          '@type': 'BreadcrumbList',
          itemListElement: [
            { '@type': 'ListItem', position: 1, name: 'Home', item: siteUrl },
            { '@type': 'ListItem', position: 2, name: 'Suit Database', item: `${siteUrl}/database` },
            { '@type': 'ListItem', position: 3, name: suit.name, item: `${siteUrl}/suits/${suit.slug}` }
          ]
        }
      ]
    })
  });
});

// FAILURES
app.get('/failures', (req, res) => {
  const severity = req.query.severity || 'all';
  let filtered = failures;
  if (severity !== 'all') filtered = filtered.filter(f => f.severity === severity);
  const enrichedFailures = filtered.map(f => ({
    ...f,
    referencedIn: articles.filter(a => (a.relatedFailures || []).includes(f.id)),
    mkLink: MK_FAILURE_LINK[f.id]
  }));
  res.render('pages/failures', {
    title: 'Spacesuit Failures: What Went Wrong & Why | The Spacesuits',
    meta: {
      ...defaultMeta,
      pageTitle: 'Spacesuit Failures: What Went Wrong & Why',
      pageDescription: `${failures.length} documented spacesuit failures and near-misses: water in Luca Parmitano’s helmet, Leonov’s ballooning suit, glove injuries. Cause, severity and lesson for each.`,
      canonical: `${siteUrl}/failures`
    },
    failures: enrichedFailures,
    severity,
    totalCount: filtered.length,
    jsonLd: breadcrumbLd(`${siteUrl}/failures`, 'Failure Cases')
  });
});

// TIMELINE
app.get('/timeline', (req, res) => {
  const nonProto = suits.filter(s => !s.isPrototype);
  const byNation = (n) => nonProto.filter(s => s.nation === n)
    .sort((a, b) => (a.sortYear - b.sortYear) || a.variantId.localeCompare(b.variantId));
  res.render('pages/timeline', {
    title: 'Spacesuit Timeline: Evolution From 1961 to Artemis | The Spacesuits',
    meta: {
      ...defaultMeta,
      pageTitle: 'Spacesuit Timeline: Evolution From 1961 to Artemis',
      pageDescription: 'How space suits evolved, from Mercury and Vostok in 1961 to SpaceX and the Artemis AxEMU. US, Russian, Chinese and European suits side by side in date order.',
      canonical: `${siteUrl}/timeline`
    },
    usTimeline:     byNation('us'),
    sovietTimeline: byNation('soviet'),
    chinaTimeline:  byNation('china'),
    esaTimeline:    byNation('esa'),
    jsonLd: breadcrumbLd(`${siteUrl}/timeline`, 'Development Timeline')
  });
});

// SUBSYSTEMS
app.get('/subsystems', (req, res) => {
  const subsystems = SUB_DEFS.map(def => {
    const tagged = suits.filter(s => s.subsystemTags && s.subsystemTags.includes(def.tag));
    return {
      ...def,
      count: tagged.length,
      examples: tagged.slice(0, 3).map(s => ({ name: s.name, slug: s.slug }))
    };
  });
  res.render('pages/subsystems', {
    title: 'Parts of a Spacesuit: Gloves, Helmet, Life Support | The Spacesuits',
    meta: {
      ...defaultMeta,
      pageTitle: 'Parts of a Spacesuit: Gloves, Helmet, Life Support',
      pageDescription: `${SUB_DEFS.length} spacesuit subsystems traced across 70 years: gloves, helmets, life support, mobility joints, thermal, torso entry and more.`,
      canonical: `${siteUrl}/subsystems`
    },
    subsystemCount: SUB_DEFS.length,
    subsystems,
    jsonLd: breadcrumbLd(`${siteUrl}/subsystems`, 'Subsystem Analysis')
  });
});

// ROADMAP
app.get('/roadmap', (req, res) => {
  const PRIORITIES = [
    { tag:'gloves',          priority:'P1', priorityLabel:'Critical', color:'red',
      label:'Gloves & Dexterity',
      description:'Hand fatigue, contact injury, cold-object handling and sizing remain the most persistent mission limiter across every program on record.',
      h1:'Digital fit library; instrumented torque testing; TMG swap simplification',
      h2:'Active assistance / smart restraint concepts; improved maintainability' },
    { tag:'life-support',    priority:'P1', priorityLabel:'Critical', color:'red',
      label:'Life Support / Water Loop',
      description:'EVA-23 (2013) demonstrated contamination sensitivity is life-critical, not a nuisance. Separator blockage allowed free water into Parmitano\'s helmet.',
      h1:'Redesign separator; add free-water detection; emergency helmet management',
      h2:'Modular contamination-tolerant water processing; easier on-orbit maintenance' },
    { tag:'mass-integration', priority:'P1', priorityLabel:'Critical', color:'red',
      label:'Mass / Vehicle Integration',
      description:'xEMU failure demonstrated exploration suit feasibility can collapse on mass allocation alone, not hardware performance.',
      h1:'Lock mass budgets at subsystem level before elaboration; live allocation model',
      h2:null },
    { tag:'supply-chain',    priority:'P2', priorityLabel:'High',     color:'gold',
      label:'Supply Chain / Digital Thread',
      description:'Aging Enhanced EMU fleet showed industrial-base fragility can become mission risk independent of hardware condition. OIG 2025 critical flag.',
      h1:'Map critical parts, alternate suppliers, refurbishment bottlenecks',
      h2:'Digital lifecycle traceability with predictive maintenance metrics' },
  ];
  const roadmapPriorities = PRIORITIES.map(p => ({
    ...p,
    cases: failures.filter(f => f.roadmapTag === p.tag),
    suitCount: suits.filter(s => s.subsystemTags && s.subsystemTags.includes(p.tag)).length
  }));
  res.render('pages/roadmap', {
    title: 'Development Roadmap — The Spacesuits',
    meta: {
      ...defaultMeta,
      pageTitle: 'Development Roadmap',
      pageDescription: 'Priority spacesuit subsystem improvements for 0–3yr, 3–7yr and 7yr+ horizons. Synthesized from 70 years of US and Soviet operational data.',
      canonical: `${siteUrl}/roadmap`
    },
    roadmapPriorities,
    jsonLd: breadcrumbLd(`${siteUrl}/roadmap`, 'Development Roadmap')
  });
});

// PROGRAMS
app.get('/programs/:nation', (req, res) => {
  const nations = { us: 'United States', soviet: 'Soviet / Russian', china: 'China / CMSA', esa: 'Europe / ESA' };
  const nation = req.params.nation;
  if (!nations[nation]) return res.status(404).render('pages/404', { title: '404', meta: defaultMeta });
  const programSuits = suits.filter(s => s.nation === nation).sort(bySortYear);
  const copy = {
    us: { title: 'US Space Suits: Every Suit From Mercury to Artemis', heading: 'US Space Suits',
      desc: 'Every American space suit compared: Mercury, Gemini, Apollo A7L, the Shuttle and ISS EMU, SpaceX, Starliner, Orion and AxEMU. Specs, photos and lessons.',
      intro: 'American space suits began as adapted Navy and Air Force pressure suits. Mercury used one for emergencies only; Gemini took it outside; Apollo put a life-support backpack on it and walked on the Moon. The EMU has carried US spacewalks since the Shuttle era, and NASA is now buying its replacement as a commercial service.' },
    soviet: { title: 'Soviet & Russian Space Suits: SK-1 to Orlan-MKS', heading: 'Soviet & Russian Space Suits',
      desc: 'Every Soviet and Russian space suit compared, from Gagarin’s SK-1 and Leonov’s Berkut to the Krechet Moon suit, Sokol and Orlan. Specs, history and failures.',
      intro: 'One company, Zvezda, has built the Soviet and Russian space suits recorded here. Its line runs from the SK-1 worn by Yuri Gagarin, through the Berkut used for the first spacewalk and the Krechet Moon suit that never flew, to the Sokol and Orlan suits cosmonauts still wear today.' },
    china: { title: 'Chinese Space Suits: Feitian, Shenzhou & Wangyu', heading: 'Chinese Space Suits',
      desc: 'China’s space suits compared: the Shenzhou launch suit, both Feitian spacewalk suits and the Wangyu lunar suit planned for a crewed landing before 2030.',
      intro: 'China has fielded its own suits for launch and re-entry since 2003 and for spacewalks since 2008. The Feitian used outside the Tiangong station is now in its second generation, and the Wangyu suit is in development for a crewed Moon landing before 2030.' },
    esa: { title: 'European Space Suits: EuroSuit & EVA Suit 2000', heading: 'European Space Suits',
      desc: 'Europe’s two space suit projects: EVA Suit 2000, a 1990s spacewalk suit that never flew, and EuroSuit, the IVA prototype tested aboard the ISS in 2026.',
      intro: 'Europe has never flown an operational space suit of its own. EVA Suit 2000, a joint project with Russia, ended at the prototype stage in the 1990s. EuroSuit, an intravehicular suit led by French partners, was tested aboard the ISS in 2026.' }
  }[nation];
  const programFaqs = faqs[nation] || [];
  res.render('pages/program', {
    title: `${copy.title} | The Spacesuits`,
    meta: {
      ...defaultMeta,
      pageTitle: copy.title,
      pageDescription: copy.desc,
      canonical: `${siteUrl}/programs/${nation}`
    },
    nation,
    nationLabel: nations[nation],
    heading: copy.heading,
    intro: copy.intro,
    tableCaption: `${copy.heading}, excluding research prototypes`,
    programSuits,
    programCompare: programSuits.filter(s => !s.isPrototype),
    faqs: programFaqs,
    jsonLd: breadcrumbLd(`${siteUrl}/programs/${nation}`, copy.heading) + (programFaqs.length ? faqLd(programFaqs) : '')
  });
});

// PROTOTYPES
app.get('/prototypes', (req, res) => {
  const prototypeSuits = suits.filter(s => s.isPrototype === true).sort((a, b) => (a.sortYear - b.sortYear) || a.variantId.localeCompare(b.variantId));
  res.render('pages/prototypes', {
    title: 'Prototype Space Suits: Designs That Never Flew | The Spacesuits',
    meta: {
      ...defaultMeta,
      pageTitle: 'Prototype Space Suits: Designs That Never Flew',
      pageDescription: `${suits.filter(s => s.isPrototype).length} experimental space suits from 1956 to 1974, with photos: Navy Mark IV, Litton hard suits, Apollo competition entries and the NASA Ames AX-3.`,
      canonical: `${siteUrl}/prototypes`
    },
    suits: prototypeSuits,
    totalCount: prototypeSuits.length,
    jsonLd: breadcrumbLd(`${siteUrl}/prototypes`, 'Prototype & Experimental Suits')
  });
});

// MARKET
app.get('/market', (req, res) => {
  res.render('pages/market', {
    title: 'Spacesuit Market Size 2026: Forecasts, Contracts & Makers',
    meta: {
      ...defaultMeta,
      pageTitle: 'Spacesuit Market Size 2026: Forecasts, Contracts & Makers',
      pageDescription: 'Spacesuit market estimates for 2026 run from $0.49B to $3.5B. Six forecasts compared for free, plus NASA’s $3.1B contracts and every active US and global supplier.',
      canonical: `${siteUrl}/market`
    },
    subsystemCount: SUB_DEFS.length,
    faqs: faqs.market,
    jsonLd: breadcrumbLd(`${siteUrl}/market`, 'Spacesuit Market') + faqLd(faqs.market)
  });
});

// ABOUT
app.get('/about', (req, res) => {
  res.render('pages/about', {
    title: 'About the Archive — The Spacesuits',
    meta: {
      ...defaultMeta,
      pageTitle: 'About the Archive',
      pageDescription: 'The Spacesuits is a structured engineering archive created by Metakosmos Group. Primary sources, technical analysis, real failure cases.',
      canonical: `${siteUrl}/about`
    },
    totalSuits: suits.length,
    totalFailures: failures.length,
    totalNations: new Set(suits.map(s => s.nation)).size
  });
});

// ARTICLES INDEX
app.get('/articles', (req, res) => {
  res.render('pages/articles', {
    title: 'Spacesuit Engineering Articles | The Spacesuits',
    meta: {
      ...defaultMeta,
      pageTitle: 'Articles',
      pageDescription: `Engineering analysis and deep-dives from the spacesuit archive. ${articles.length} article${articles.length !== 1 ? 's' : ''}.`,
      canonical: `${siteUrl}/articles`
    },
    articles,
    jsonLd: breadcrumbLd(`${siteUrl}/articles`, 'Articles')
  });
});

// ARTICLE DETAIL
app.get('/articles/:slug', (req, res) => {
  const article = articles.find(a => a.slug === req.params.slug);
  if (!article) return res.status(404).render('pages/404', { title: '404 — The Spacesuits', meta: defaultMeta });
  const relatedSuitObjects = suits.filter(s => article.relatedSuits.includes(s.slug));
  const relatedFailureObjects = failures.filter(f => (article.relatedFailures || []).includes(f.id));
  res.render('articles/detail', {
    title: `${article.title} | The Spacesuits`,
    ...article,
    meta: {
      ...defaultMeta,
      pageTitle: article.title,
      pageDescription: article.dek,
      canonical: `${siteUrl}/articles/${article.slug}`
    },
    relatedSuitObjects,
    relatedFailureObjects,
    weightRows: article.showWeightTable
      ? suits.filter(s => s.systemMassLb || s.massLb).sort(bySortYear)
      : null,
    jsonLd: jsonLdTag({
      '@context': 'https://schema.org',
      '@graph': [
        {
          '@type': 'Article',
          headline: article.title,
          description: article.dek,
          datePublished: article.publishDate,
          dateModified: article.lastModified,
          author: { '@type': 'Organization', name: article.author },
          publisher: { '@id': `${siteUrl}/#organization` },
          url: `${siteUrl}/articles/${article.slug}`
        },
        {
          '@type': 'BreadcrumbList',
          itemListElement: [
            { '@type': 'ListItem', position: 1, name: 'Home', item: siteUrl },
            { '@type': 'ListItem', position: 2, name: 'Articles', item: `${siteUrl}/articles` },
            { '@type': 'ListItem', position: 3, name: article.title, item: `${siteUrl}/articles/${article.slug}` }
          ]
        }
      ]
    })
  });
});

// SITEMAP
app.get('/sitemap.xml', (req, res) => {
  res.header('Content-Type', 'application/xml');
  // lastmod only where a real content date is recorded. Stamping the build date on every
  // URL teaches Google to ignore the field.
  const entry = (loc, date) => `\n  <url><loc>${siteUrl}${loc}</loc>${date ? `<lastmod>${date}</lastmod>` : ''}</url>`;
  const staticUrls = STATIC_ROUTES.map(r => entry(r.url, r.updated)).join('');
  const suitUrls = suits.map(s => entry(`/suits/${s.slug}`, s.updated)).join('');
  res.send(`<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${staticUrls}${suitUrls}
</urlset>`);
});

// ROBOTS
app.get('/robots.txt', (req, res) => {
  res.type('text/plain');
  res.send(`User-agent: *\nAllow: /\nSitemap: ${siteUrl}/sitemap.xml`);
});

// llms.txt — generated from data so counts and entries never go stale
app.get('/llms.txt', (req, res) => {
  const nationName = { us: 'US', soviet: 'Soviet / Russian', china: 'China', esa: 'Europe' };
  const line = (url, title, desc) => `- [${title}](${siteUrl}${url})${desc ? ': ' + desc : ''}`;
  const suitLines = [...suits]
    .sort((a, b) => (a.sortYear || 0) - (b.sortYear || 0))
    .map(s => line(`/suits/${s.slug}`, s.name, `${nationName[s.nation] || s.nation} ${s.category}${s.firstUse ? ', ' + s.firstUse : ''}. ${s.meta.description}`));
  const body = [
    '# The Spacesuits — Engineering Archive',
    '',
    `> Structured engineering archive covering US, Soviet, Russian, Chinese and European spacesuit programs. ${suits.length} variants, ${failures.length} failure cases, ${articles.length} engineering articles. Built by Metakosmos Group.`,
    '',
    'This archive is built from primary engineering documents — NASA technical reports, OIG audit findings, and the authoritative published references for Soviet programs. Content is structured and normalised against a consistent schema, not aggregated from secondary sources or AI-generated.',
    '',
    '## Archive Pages',
    '',
    line('/', 'Home', 'Overview and key metrics'),
    line('/database', 'Suit Database', `Complete index of ${suits.length} documented spacesuit variants, filterable by nation, category and era`),
    line('/database/eva', 'EVA Suits', 'Every spacewalk and surface suit in the archive'),
    line('/database/iva', 'IVA Suits', 'Launch, entry and rescue suits'),
    line('/prototypes', 'Prototype Suits', 'Pre-spaceflight research suits and experimental pressure garment programs'),
    line('/failures', 'Failure Cases', `${failures.length} documented failures, near-misses and engineering lessons`),
    line('/timeline', 'Development Timeline', 'Parallel chronology of spacesuit development'),
    line('/subsystems', 'Subsystem Analysis', 'Gloves, helmets, life support, mobility joints, thermal, torso entry'),
    line('/roadmap', 'Development Roadmap', 'Priority improvement areas synthesised from operational data'),
    line('/market', 'Spacesuit Market', 'Programs, contractors and procurement'),
    '',
    '## Program Pages',
    '',
    line('/programs/us', 'US / NASA Program'),
    line('/programs/soviet', 'Soviet / Russian Program'),
    line('/programs/china', 'China / CMSA Program'),
    line('/programs/esa', 'Europe / ESA Program'),
    '',
    '## Articles',
    '',
    ...articles.map(a => line(`/articles/${a.slug}`, a.title, a.dek)),
    '',
    '## Suit Entries',
    '',
    ...suitLines,
    '',
    '## Data Model',
    '',
    'Each suit variant is documented against a normalised schema covering: operating pressure (psi/kPa), system mass (lb/kg), life support architecture (vehicle-fed / umbilical / autonomous backpack), mission role (IVA / IEVA / EVA), entry and donning method, key subsystem signatures, associated failure modes, and first operational use year. Values not published in primary sources are marked TBD rather than estimated.',
    '',
    'Failure records include: severity rating (Critical / High / Medium), root cause analysis, corrective action taken, and forward engineering lesson.',
    '',
    '## Citation Conventions',
    '',
    `Cite individual pages by canonical URL, e.g. ${siteUrl}/suits/berkut for the BERKUT entry. This archive is not peer-reviewed. Always cite the primary source where available; treat archive data as a structured secondary reference.`,
    '',
    '## Primary Sources',
    '',
    '- Abramov, I.P. & Skoog, A.I. — Russian Spacesuits, Springer Praxis, 2003',
    '- Thomas, K.S. & McMann, H.J. — U.S. Spacesuits, 2nd ed., Springer Praxis, 2012',
    '- NASA Office of Inspector General — EVA Suit Reports 2017, 2021, 2025',
    '- NASA Safety Message — EVA-23 Water Intrusion Investigation',
    '- NASA Technical Reports Server — Apollo, Gemini, Shuttle program documentation',
    '',
    '## Contact',
    '',
    'Creator: Metakosmos Group — https://www.metakosmos.co',
    'Enquiries: hello@thespacesuits.com',
    ''
  ].join('\n');
  res.type('text/plain; charset=utf-8').send(body);
});

// Pre-rendered 404 page (200 so build.js can capture it; Azure serves with 404 via responseOverrides)
app.get('/404', (req, res) => {
  res.render('pages/404', { title: '404 — Page Not Found | The Spacesuits', meta: defaultMeta });
});

// 404
app.use((req, res) => {
  res.status(404).render('pages/404', { title: '404 — The Spacesuits', meta: defaultMeta });
});

app.listen(PORT, () => console.log(`The Spacesuits running on http://localhost:${PORT}`));

module.exports = app;
