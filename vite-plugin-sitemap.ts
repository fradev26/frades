import { Plugin } from 'vite';
import { writeFileSync } from 'fs';
import { resolve } from 'path';

const DOMAIN = 'https://frades.be';
const LANGUAGES = ['nl', 'en', 'fr', 'de'];

interface SitemapRoute {
  path: string;
  changefreq: 'daily' | 'weekly' | 'monthly' | 'yearly';
  priority: number;
}

const routes: SitemapRoute[] = [
  { path: '/', changefreq: 'weekly', priority: 1.0 },
  { path: '/taxi-gent', changefreq: 'weekly', priority: 0.9 },
  { path: '/luchthavenvervoer-zaventem', changefreq: 'weekly', priority: 0.9 },
  { path: '/taxi-charleroi-airport', changefreq: 'weekly', priority: 0.9 },
  { path: '/taxi-reserveren', changefreq: 'weekly', priority: 0.9 },
  { path: '/services/airport-transfers', changefreq: 'monthly', priority: 0.9 },
  { path: '/services/private-chauffeur', changefreq: 'monthly', priority: 0.9 },
  { path: '/services/horeca-events', changefreq: 'monthly', priority: 0.8 },
  { path: '/services/mobile-app', changefreq: 'monthly', priority: 0.6 },
  { path: '/about', changefreq: 'monthly', priority: 0.7 },
  { path: '/jobs', changefreq: 'weekly', priority: 0.7 },
  { path: '/contact', changefreq: 'monthly', priority: 0.7 },
  { path: '/terms', changefreq: 'yearly', priority: 0.3 },
  { path: '/privacy', changefreq: 'yearly', priority: 0.3 },
  { path: '/cookies', changefreq: 'yearly', priority: 0.3 },
  { path: '/faq', changefreq: 'monthly', priority: 0.7 },
  { path: '/business/landing', changefreq: 'monthly', priority: 0.8 },
];

function generateUrlEntry(route: SitemapRoute, lastmod: string): string {
  const loc = route.path === '/' ? DOMAIN + '/' : DOMAIN + route.path;
  const hreflangs = LANGUAGES.map(
    (lang) =>
      `    <xhtml:link rel="alternate" hreflang="${lang}" href="${DOMAIN}${route.path === '/' ? '/' : route.path}?lang=${lang}"/>`
  ).join('\n');
  const xDefault = `    <xhtml:link rel="alternate" hreflang="x-default" href="${loc}"/>`;

  return `  <url>
    <loc>${loc}</loc>
    <lastmod>${lastmod}</lastmod>
    <changefreq>${route.changefreq}</changefreq>
    <priority>${route.priority.toFixed(1)}</priority>
${hreflangs}
${xDefault}
  </url>`;
}

function generateRobotsTxt(): string {
  const crawlers = [
    { agent: 'Googlebot', rules: 'Allow: /' },
    { agent: 'Bingbot', rules: 'Allow: /' },
    { agent: 'Twitterbot', rules: 'Allow: /' },
    { agent: 'facebookexternalhit', rules: 'Allow: /' },
    { agent: 'ChatGPT-User', rules: 'Allow: /' },
    { agent: 'GPTBot', rules: 'Allow: /' },
    { agent: 'Google-Extended', rules: 'Allow: /' },
    { agent: 'PerplexityBot', rules: 'Allow: /' },
    { agent: 'ClaudeBot', rules: 'Allow: /' },
  ];

  const sections = crawlers.map(
    (c) => `User-agent: ${c.agent}\n${c.rules}`
  );

  const defaultSection = `User-agent: *
Allow: /
Disallow: /auth
Disallow: /portal/
Disallow: /admin/
Disallow: /chauffeur
Disallow: /track-ride
Disallow: /manage-ride
Disallow: /restaurant
Disallow: /self-service
Disallow: /rate/
Allow: /business/landing
Disallow: /business/`;

  return [...sections, defaultSection, `Sitemap: ${DOMAIN}/sitemap.xml`].join('\n\n') + '\n';
}

export function sitemapPlugin(): Plugin {
  return {
    name: 'vite-plugin-sitemap-robots',
    closeBundle() {
      const today = new Date().toISOString().split('T')[0];
      const entries = routes.map((r) => generateUrlEntry(r, today)).join('\n\n');

      const sitemap = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"
        xmlns:xhtml="http://www.w3.org/1999/xhtml">

${entries}
</urlset>
`;

      writeFileSync(resolve('dist', 'sitemap.xml'), sitemap, 'utf-8');
      writeFileSync(resolve('dist', 'robots.txt'), generateRobotsTxt(), 'utf-8');
      console.log(`✅ Sitemap + robots.txt generated (lastmod: ${today})`);
    },
  };
}
