'use strict';
// Static content routes — single source of truth for build manifest and sitemap.
// Suit routes are generated separately from data/suits.js.
// /sitemap.xml, /robots.txt, /404 are build targets only — not sitemap entries.
const articles = require('../data/articles');

// updated: date the page content last changed. Feeds sitemap lastmod; omit if unknown.
module.exports = [
  { url: '/',                out: 'index.html', updated: '2027-01-01' },
  { url: '/database',        out: 'database/index.html' },
  { url: '/database/iva',    out: 'database/iva/index.html', updated: '2027-01-01' },
  { url: '/database/eva',    out: 'database/eva/index.html', updated: '2027-01-01' },
  { url: '/failures',        out: 'failures/index.html', updated: '2027-01-01' },
  { url: '/timeline',        out: 'timeline/index.html' },
  { url: '/subsystems',      out: 'subsystems/index.html' },
  { url: '/roadmap',         out: 'roadmap/index.html' },
  { url: '/about',           out: 'about/index.html' },
  { url: '/market',          out: 'market/index.html', updated: '2027-01-01' },
  { url: '/programs/us',     out: 'programs/us/index.html', updated: '2027-01-01' },
  { url: '/programs/soviet', out: 'programs/soviet/index.html', updated: '2027-01-01' },
  { url: '/programs/china',  out: 'programs/china/index.html', updated: '2027-01-01' },
  { url: '/programs/esa',    out: 'programs/esa/index.html', updated: '2027-01-01' },
  { url: '/prototypes',            out: 'prototypes/index.html' },
  { url: '/articles',              out: 'articles/index.html', updated: '2027-01-01' },
  ...articles.map(a => ({ url: `/articles/${a.slug}`, out: `articles/${a.slug}/index.html`, updated: a.lastModified })),
];
