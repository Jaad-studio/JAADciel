import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();
const BASE_URL = 'https://jaad.studio';
const TODAY = new Date().toISOString().split('T')[0];

function decodeHtmlEntities(str) {
  return str
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'");
}

function readHtmlMeta(filePath, fallbackTitle) {
  const html = fs.readFileSync(filePath, 'utf8');
  const titleMatch = html.match(/<title>([\s\S]*?)<\/title>/i);
  const descMatch = html.match(/<meta\s+name=["']description["']\s+content=["']([\s\S]*?)["']\s*\/?>/i);
  const title = decodeHtmlEntities((titleMatch?.[1] || fallbackTitle).replace(/\s+/g, ' ').trim());
  const description = decodeHtmlEntities((descMatch?.[1] || '').replace(/\s+/g, ' ').trim());
  const stat = fs.statSync(filePath);
  const lastmod = stat.mtime.toISOString().split('T')[0];

  const jsonLdBlocks = [...html.matchAll(/<script\s+type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi)];
  for (const m of jsonLdBlocks) {
    try {
      JSON.parse(m[1]);
    } catch (err) {
      throw new Error(`JSON-LD invalide dans ${path.relative(ROOT, filePath)} : ${err.message}`);
    }
  }

  return { title, description, lastmod };
}

function escapeHtml(str) {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function validateIndexJsonLd() {
  const indexPath = path.join(ROOT, 'index.html');
  const html = fs.readFileSync(indexPath, 'utf8');
  const matches = [...html.matchAll(/<script\s+type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi)];
  if (matches.length === 0) {
    throw new Error('Aucun bloc JSON-LD trouvé dans index.html');
  }
  for (const m of matches) {
    JSON.parse(m[1]);
  }
  console.log(`✅ JSON-LD de index.html validé (${matches.length} bloc(s)).`);
}

function listHtmlDir(relDir) {
  const fullDir = path.join(ROOT, relDir);
  if (!fs.existsSync(fullDir)) return [];
  return fs
    .readdirSync(fullDir)
    .filter((f) => f.endsWith('.html') && f !== 'index.html')
    .sort()
    .map((file) => {
      const fullPath = path.join(fullDir, file);
      const slug = file.replace(/\.html$/, '');
      const meta = readHtmlMeta(fullPath, slug);
      return {
        file,
        slug,
        url: `${BASE_URL}/${relDir}/${file}`,
        href: `/${relDir}/${file}`,
        ...meta,
      };
    });
}

function writeGuidesHub(guides, cities) {
  const guidesDir = path.join(ROOT, 'guides');
  fs.mkdirSync(guidesDir, { recursive: true });

  const guideCards = guides
    .map(
      (g) => `        <a class="card" href="${g.href}">
          <span class="tag">Guide SEO &amp; IA</span>
          <h2>${escapeHtml(g.title.replace(/\s*[—|-]\s*JAAD Studio$/i, ''))}</h2>
          <p>${escapeHtml(g.description)}</p>
          <span class="more">Lire le guide →</span>
        </a>`
    )
    .join('\n');

  const cityLinks = cities
    .map(
      (c) =>
        `        <a class="pill" href="${c.href}">${escapeHtml(c.title.replace(/\s*[—|-]\s*JAAD Studio$/i, ''))}</a>`
    )
    .join('\n');

  const hubHtml = `<!DOCTYPE html>
<html lang="fr">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Guides &amp; Ressources Web, Applications &amp; IA — JAAD Studio</title>
  <meta name="description" content="Tous les guides pratiques JAAD Studio sur la création de sites web sans abonnement, applications métier, outils IA 24h/24, SEO et GEO en France." />
  <link rel="canonical" href="${BASE_URL}/guides/" />
  <link rel="icon" href="/logo2.png" type="image/png" />
  <meta property="og:title" content="Guides &amp; Ressources Web et IA — JAAD Studio" />
  <meta property="og:description" content="Guides pratiques, comparatifs et pages locales JAAD Studio : sites web 100 % propriétaires, applications et solutions IA." />
  <meta property="og:type" content="website" />
  <meta property="og:url" content="${BASE_URL}/guides/" />
  <meta property="og:image" content="${BASE_URL}/logo2.png" />
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Plus+Jakarta+Sans:wght@700;800&display=swap" rel="stylesheet" />
  <style>
    :root { --cobalt:#2563eb; --sky:#1d5ce6; --porcelain:#f8f9fc; --ink:#0f172a; --muted:#475569; --line:rgba(15,23,42,.08); }
    * { box-sizing:border-box; }
    body { margin:0; font-family:'Inter',system-ui,sans-serif; background:var(--porcelain); color:var(--ink); line-height:1.6; }
    header { background:linear-gradient(135deg,#0b1120 0%,#1d5ce6 100%); color:#fff; padding:3.5rem 1.25rem; }
    .wrap { max-width:1040px; margin:0 auto; }
    .nav { display:flex; align-items:center; justify-content:space-between; gap:1rem; margin-bottom:2rem; }
    .brand { font-family:'Plus Jakarta Sans',sans-serif; font-weight:800; font-size:1.3rem; color:#fff; text-decoration:none; letter-spacing:-.03em; }
    .cta { display:inline-block; background:#fff; color:#0f172a; padding:.65rem 1.15rem; border-radius:999px; font-weight:700; font-size:.85rem; text-decoration:none; }
    h1 { font-family:'Plus Jakarta Sans',sans-serif; font-size:clamp(1.9rem,4vw,2.9rem); letter-spacing:-.03em; margin:0 0 .75rem; line-height:1.1; }
    .lead { max-width:62ch; color:rgba(255,255,255,.86); margin:0; }
    main { padding:3rem 1.25rem 4rem; }
    .grid { display:grid; grid-template-columns:repeat(auto-fill,minmax(290px,1fr)); gap:1.25rem; }
    .card { background:#fff; border:1px solid var(--line); border-radius:20px; padding:1.5rem; text-decoration:none; color:inherit; display:flex; flex-direction:column; gap:.65rem; transition:transform .2s,border-color .2s; }
    .card:hover { transform:translateY(-3px); border-color:rgba(37,99,235,.4); }
    .tag { font-size:.72rem; font-weight:700; text-transform:uppercase; letter-spacing:.08em; color:var(--cobalt); }
    .card h2 { font-family:'Plus Jakarta Sans',sans-serif; font-size:1.15rem; line-height:1.3; margin:0; }
    .card p { color:var(--muted); font-size:.9rem; margin:0; flex:1; }
    .more { font-weight:700; font-size:.85rem; color:var(--cobalt); margin-top:.35rem; }
    .section-title { font-family:'Plus Jakarta Sans',sans-serif; font-size:1.45rem; margin:3rem 0 1rem; }
    .pills { display:flex; flex-wrap:wrap; gap:.65rem; }
    .pill { background:#fff; border:1px solid var(--line); border-radius:999px; padding:.55rem 1rem; font-size:.85rem; font-weight:600; color:var(--ink); text-decoration:none; }
    .pill:hover { border-color:var(--cobalt); color:var(--cobalt); }
    footer { border-top:1px solid var(--line); padding:2rem 1.25rem; text-align:center; font-size:.85rem; color:var(--muted); }
    footer a { color:var(--cobalt); text-decoration:none; font-weight:600; }
  </style>
</head>
<body>
  <header>
    <div class="wrap">
      <div class="nav">
        <a class="brand" href="/">JAAD<span style="color:#93c5fd">.</span></a>
        <a class="cta" href="https://devis.jaad.studio" target="_blank" rel="noopener noreferrer">Simulateur de devis →</a>
      </div>
      <h1>Guides Web, Applications &amp; IA</h1>
      <p class="lead">Ressources pratiques conçues par JAAD Studio (Romans-sur-Isère · Interventions France &amp; International) : sites 100 % propriétaires, applications métier, outils IA 24h/24 et visibilité Google / ChatGPT.</p>
    </div>
  </header>
  <main>
    <div class="wrap">
      <div class="grid">
${guideCards}
      </div>
      <h2 class="section-title">Zones d’intervention &amp; Agence Web Locale</h2>
      <div class="pills">
${cityLinks}
      </div>
    </div>
  </main>
  <footer>
    <a href="/">Retour sur jaad.studio</a> · <a href="https://devis.jaad.studio" target="_blank" rel="noopener noreferrer">Estimer mon projet</a> · 06 26 78 98 39 · hello@jaad.studio
  </footer>
</body>
</html>
`;

  fs.writeFileSync(path.join(guidesDir, 'index.html'), hubHtml, 'utf8');
  console.log(`✅ Hub guides/index.html mis à jour (${guides.length} guide(s), ${cities.length} ville(s)).`);
}

function writeSitemap(guides, cities) {
  const urls = [
    { loc: `${BASE_URL}/`, lastmod: TODAY, changefreq: 'weekly', priority: '1.0' },
    { loc: `${BASE_URL}/guides/`, lastmod: TODAY, changefreq: 'daily', priority: '0.85' },
    ...guides.map((g) => ({
      loc: g.url,
      lastmod: g.lastmod,
      changefreq: 'monthly',
      priority: '0.8',
    })),
    ...cities.map((c) => ({
      loc: c.url,
      lastmod: c.lastmod,
      changefreq: 'monthly',
      priority: '0.8',
    })),
  ];

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls
  .map(
    (u) => `  <url>
    <loc>${u.loc}</loc>
    <lastmod>${u.lastmod}</lastmod>
    <changefreq>${u.changefreq}</changefreq>
    <priority>${u.priority}</priority>
  </url>`
  )
  .join('\n')}
</urlset>
`;

  fs.writeFileSync(path.join(ROOT, 'sitemap.xml'), xml, 'utf8');
  console.log(`✅ sitemap.xml généré (${urls.length} URLs).`);
  return urls.length;
}

function writeRobotsTxt() {
  const robots = `User-agent: *
Allow: /

User-agent: GPTBot
Allow: /

User-agent: ChatGPT-User
Allow: /

User-agent: PerplexityBot
Allow: /

User-agent: ClaudeBot
Allow: /

User-agent: Google-Extended
Allow: /

Sitemap: ${BASE_URL}/sitemap.xml
`;
  fs.writeFileSync(path.join(ROOT, 'robots.txt'), robots, 'utf8');
  console.log('✅ robots.txt mis à jour.');
}

function writeLlmsTxt(guides, cities) {
  const content = `# JAAD Studio — Sites Web, Applications Métier & Solutions IA

> Studio créatif et technique fondé par Jâd Zorgui, basé à Romans-sur-Isère (26100, Drôme) avec interventions dans toute la France et à l'international. Livraison rapide en 4 à 18 jours, 100 % propriétaire (aucune location bloquée sur 48 mois), tarifs transparents TTC et paiement en 2 fois (30 % au lancement, 70 % à la livraison).

## Coordonnées officielles
- Site principal : https://jaad.studio/
- Simulateur de devis interactif : https://devis.jaad.studio
- Téléphone & WhatsApp : +33 6 26 78 98 39 (06 26 78 98 39)
- Email : hello@jaad.studio
- Localisation : Romans-sur-Isère (26100), Auvergne-Rhône-Alpes, France

## Offres principales (tarifs TTC)
- Site Essentiel (1 page pro & mobile, fiche Google Maps offerte) : 790 € (~7 jours)
- Site Complet Multi-pages (services, galerie, avis Google, fiche Google Maps offerte) : 1 190 € (~12 jours)
- Site Haut de gamme + Animations & 3D : 1 790 € (~18 jours)
- Boutique E-Commerce (CB / Apple Pay 24h/24) : 1 890 € (~16 jours)
- Plateforme de Formation ou Espace Client Sur-mesure : dès 1 890 € à 2 490 €+
- Mini-application interne (suivi clients, fiches chantier, RDV, calculateur) : 490 € (~4 jours)
- Application complète de gestion interne : 1 190 € (~12 jours)
- Application externe clients : 1 690 € (~15 jours)
- Assistant IA Client 24h/24 (site & WhatsApp entraîné sur vos tarifs) : 490 € (~6 jours)
- Automatisation Devis PDF, Factures & Relances Auto : 690 € (~8 jours)
- Visibilité mensuelle facultative sans engagement : SEO Google 149 €/mois · GEO IA (ChatGPT / Perplexity) 149 €/mois

## Guides SEO & GEO publiés
${guides.map((g) => `- [${g.title}](${g.url}): ${g.description}`).join('\n')}

## Pages locales d'intervention
${cities.map((c) => `- [${c.title}](${c.url}): ${c.description}`).join('\n')}
`;

  fs.writeFileSync(path.join(ROOT, 'llms.txt'), content, 'utf8');
  console.log(`✅ llms.txt (GEO IA) mis à jour (${guides.length} guides, ${cities.length} villes).`);
}

validateIndexJsonLd();
const guides = listHtmlDir('guides');
const cities = listHtmlDir('agence-web');
writeGuidesHub(guides, cities);
writeSitemap(guides, cities);
writeRobotsTxt();
writeLlmsTxt(guides, cities);
