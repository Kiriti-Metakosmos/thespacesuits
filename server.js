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
  defaultTitle: 'The Spacesuits — Engineering Archive',
  defaultDescription: `Definitive engineering archive of US, Soviet, Russian, Chinese and European spacesuit programs. ${suits.length} variants, 70 years of history, real failure cases and technical analysis.`,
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
    description:'LCG became mandatory post-Apollo as EVA duration increased. Dust, cold shadow, and hot-sun regimes simultaneously present at lunar south pole. Modular outer layers and self-cleaning concepts needed.' },
];

// ── Contextual links to Metakosmos (publisher) ──────────────────
const MK = 'https://www.metakosmos.co';
const MK_SUIT_LINK = {
  EVA:  { lead: 'How EVA crews are monitored today, and where the gaps are:', label: 'Astronaut EVA monitoring', href: `${MK}/space/astronaut-eva` },
  IEVA: { lead: 'How EVA crews are monitored today, and where the gaps are:', label: 'Astronaut EVA monitoring', href: `${MK}/space/astronaut-eva` },
  IVA:  { lead: 'How launch and re-entry suits are monitored:', label: 'IVA and launch-entry operations', href: `${MK}/space/launch-entry-iva` },
};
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
    title: 'Suit Database — The Spacesuits',
    meta: {
      ...defaultMeta,
      pageTitle: 'Suit Database',
      pageDescription: `Complete spacesuit variant database. ${suits.length} suits across US, Soviet, Russian, Chinese and European programs. Filter by nation, category and era.`,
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
    title: 'IVA Spacesuit Database — The Spacesuits',
    meta: {
      ...defaultMeta,
      pageTitle: 'IVA Suits',
      pageDescription: `Intravehicular activity spacesuit database. ${ivaSuits.length} IVA pressure garments from Mercury through Sokol-KV-2 — suits worn inside spacecraft for launch, re-entry and emergency protection.`,
      canonical: `${siteUrl}/database/iva`
    },
    categoryLabel: 'IVA',
    categoryDesc: 'Intravehicular activity suits — worn inside spacecraft for launch, re-entry and emergency pressure protection. Not rated for open-space EVA.',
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
    })
  });
});

// DATABASE — EVA suits
app.get('/database/eva', (req, res) => {
  const evaSuits = suits.filter(s => s.category === 'EVA')
    .sort((a, b) => (a.sortYear - b.sortYear) || a.variantId.localeCompare(b.variantId));
  res.render('pages/database-category', {
    title: 'EVA Spacesuit Database — The Spacesuits',
    meta: {
      ...defaultMeta,
      pageTitle: 'EVA Suits',
      pageDescription: `Extravehicular activity spacesuit database. ${evaSuits.length} EVA suits from BERKUT through AxEMU — pressure garments designed for open-space operations and planetary surface work.`,
      canonical: `${siteUrl}/database/eva`
    },
    categoryLabel: 'EVA',
    categoryDesc: 'Extravehicular activity suits — pressure garments rated for open-space operations and planetary surface work. Higher performance, life support and mobility requirements than IVA.',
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
    })
  });
});

// INDIVIDUAL SUIT
app.get('/suits/:slug', (req, res) => {
  const suit = suits.find(s => s.slug === req.params.slug);
  if (!suit) return res.status(404).render('pages/404', { title: '404 — The Spacesuits', meta: defaultMeta });
  const related = suits.filter(s => s.id !== suit.id && s.nation === suit.nation).slice(0, 3);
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
    title: 'Failure Cases — The Spacesuits',
    meta: {
      ...defaultMeta,
      pageTitle: 'Failure Cases',
      pageDescription: `Documented spacesuit failures, near-misses and engineering lessons. EVA-23, xEMU mass overrun, pure oxygen fire. ${failures.length} cases on record.`,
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
    title: 'Development Timeline — The Spacesuits',
    meta: {
      ...defaultMeta,
      pageTitle: 'Development Timeline',
      pageDescription: '70 years of spacesuit development from 1931 Soviet pre-space era to Artemis AxEMU. US and Soviet programs in parallel chronology.',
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
    title: 'Subsystem Analysis — The Spacesuits',
    meta: {
      ...defaultMeta,
      pageTitle: 'Subsystem Analysis',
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
  const programSuits = suits.filter(s => s.nation === nation).sort((a, b) => (a.sortYear - b.sortYear) || a.variantId.localeCompare(b.variantId));
  res.render('pages/program', {
    title: `${nations[nation]} Spacesuit Program — The Spacesuits`,
    meta: {
      ...defaultMeta,
      pageTitle: `${nations[nation]} Spacesuit Program`,
      pageDescription: `Complete archive of ${nations[nation]} spacesuit development. ${programSuits.length} variants documented.`,
      canonical: `${siteUrl}/programs/${nation}`
    },
    nation,
    nationLabel: nations[nation],
    programSuits,
    jsonLd: breadcrumbLd(`${siteUrl}/programs/${nation}`, `${nations[nation]} Spacesuit Program`)
  });
});

// PROTOTYPES
app.get('/prototypes', (req, res) => {
  const prototypeSuits = suits.filter(s => s.isPrototype === true).sort((a, b) => (a.sortYear - b.sortYear) || a.variantId.localeCompare(b.variantId));
  res.render('pages/prototypes', {
    title: 'Prototype & Experimental Suits — The Spacesuits',
    meta: {
      ...defaultMeta,
      pageTitle: 'Prototype & Experimental Suits',
      pageDescription: `Pre-spaceflight research prototypes and experimental pressure suit programs. ${suits.filter(s => s.isPrototype).length} experimental variants from 1956–1974 documented.`,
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
    title: 'Spacesuit Market — Commercial & Government Programs 2024–2030 | The Spacesuits',
    meta: {
      ...defaultMeta,
      pageTitle: 'Spacesuit Market',
      pageDescription: 'Global spacesuit market landscape 2024–2030. Active programs from NASA, Axiom Space, SpaceX, Boeing, Roscosmos and CMSA. Procurement timelines, costs and commercial entrants.',
      canonical: `${siteUrl}/market`
    },
    subsystemCount: SUB_DEFS.length,
    jsonLd: breadcrumbLd(`${siteUrl}/market`, 'Spacesuit Market')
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
    totalFailures: failures.length
  });
});

// ARTICLES INDEX
app.get('/articles', (req, res) => {
  res.render('pages/articles', {
    title: 'Articles — The Spacesuits',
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
  const today = new Date().toISOString().slice(0, 10);
  const staticUrls = STATIC_ROUTES.map(r =>
    `\n  <url><loc>${siteUrl}${r.url}</loc><lastmod>${today}</lastmod></url>`
  ).join('');
  const suitUrls = suits.map(s =>
    `\n  <url><loc>${siteUrl}/suits/${s.slug}</loc><lastmod>${today}</lastmod></url>`
  ).join('');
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
