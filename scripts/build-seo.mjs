// Référencement (SEO) : génère, à partir des données du site, tout ce que
// Google, Bing et les réseaux sociaux lisent sans exécuter de JavaScript.
//
//   node scripts/build-seo.mjs
//
// - titres/<id>.html : une page par morceau (titre, pochette, liens d'écoute,
//   données structurées MusicRecording, image de partage = pochette) ;
// - music.html : liste « Tous les titres » en HTML simple (entre les repères
//   <!-- seo:liste -->), lisible par les robots ;
// - index.html : données structurées MusicGroup + WebSite (entre les repères
//   <!-- seo:jsonld -->) ;
// - sitemap.xml : toutes les pages, avec les pochettes.
//
// Rien n'est inventé : tout vient de assets/data/tracks.json et site.json.
// Une valeur vide n'apparaît nulle part. Le script est lancé automatiquement
// par l'action GitHub « Référencement » à chaque modification des données.

import { readFileSync, writeFileSync, mkdirSync, readdirSync, unlinkSync, existsSync } from "node:fs";

const ORIGIN = "https://dptmusic.fr";
const ARTIST = "DPT";
const TODAY = new Date().toISOString().slice(0, 10);

const PLATFORMS = {
  spotify: "Spotify",
  appleMusic: "Apple Music",
  youtube: "YouTube",
  youtubeMusic: "YouTube Music",
  deezer: "Deezer",
  soundcloud: "SoundCloud",
  tidal: "Tidal",
  amazonMusic: "Amazon Music",
  anghami: "Anghami",
  iheart: "iHeartRadio"
};
const TYPES = { single: "Single", ep: "EP", album: "Album", featuring: "Featuring" };
const MONTHS = ["janvier", "février", "mars", "avril", "mai", "juin", "juillet", "août",
  "septembre", "octobre", "novembre", "décembre"];

const filled = (v) => typeof v === "string" && v.trim() !== "";
const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const httpUrl = (u) => filled(u) && /^https:\/\//i.test(u.trim()) ? u.trim() : "";
const jsonld = (obj) => JSON.stringify(obj, null, 2).replace(/</g, "\\u003c");
const abs = (path) => ORIGIN + "/" + String(path).replace(/^\/+/, "");
const noVersion = (path) => String(path).replace(/\?.*$/, "");

const read = (f) => readFileSync(f, "utf8");
const tracks = JSON.parse(read("assets/data/tracks.json"));
const site = JSON.parse(read("assets/data/site.json"));
if (!Array.isArray(tracks)) throw new Error("tracks.json doit contenir une liste");

/* Même règle que le site : date AAAA-MM-JJ future ou case « Pas encore sortie » = à venir. */
function release(track) {
  const m = String(track.releaseDate || "").trim().match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (m) {
    const d = new Date(Date.UTC(+m[1], +m[2] - 1, +m[3]));
    if (!isNaN(d)) {
      return { soon: d.getTime() > Date.now(), iso: m[0], text: `${+m[3]} ${MONTHS[+m[2] - 1]} ${m[1]}` };
    }
  }
  return { soon: track.upcoming === true, iso: "", text: "" };
}

const valid = tracks.filter((t) => t && /^[a-z0-9][a-z0-9-]*$/.test(String(t.id || "")) && filled(t.title));
const pageOf = (t) => `titres/${t.id}.html`;
const platformsOf = (t) => Object.keys(PLATFORMS)
  .map((k) => ({ key: k, label: PLATFORMS[k], url: httpUrl(t.platforms && t.platforms[k]) }))
  .filter((p) => p.url);

/* En-tête et pied de page repris de music.html, pour rester identiques au reste du site. */
const music = read("music.html");
const header = music.match(/<header class="site-header">[\s\S]*?<\/header>/)[0];
const footer = music.match(/<footer class="site-footer">[\s\S]*?<\/footer>/)[0];
const assetsVersion = (music.match(/style\.css\?v=(\d+)/) || [, "1"])[1];

function trackPage(t) {
  const r = release(t);
  const artist = filled(t.artist) ? t.artist.trim() : ARTIST;
  const type = TYPES[String(t.type || "").toLowerCase()] || (filled(t.type) ? t.type : "");
  const cover = filled(t.cover) ? noVersion(t.cover) : "assets/img/covers/placeholder.jpg";
  const listen = r.soon ? [] : platformsOf(t);
  const main = httpUrl(t.mainLink);
  const url = abs(pageOf(t));
  const names = listen.map((p) => p.label);
  const where = names.length > 3 ? names.slice(0, 3).join(", ") + " et d’autres plateformes" : names.join(", ");

  const title = `${t.title} — ${artist}` + (r.soon ? " (à venir)" : names.length ? ` | Écouter sur ${names.slice(0, 2).join(", ")}` : "");
  const what = (type ? type.toLowerCase() : "titre") + " de " + artist;
  const description = r.soon
    ? `« ${t.title} », ${what}, arrive bientôt` + (r.text ? ` : sortie le ${r.text}.` : ".") + " Toutes les infos sur le site officiel de DPT."
    : `Écoutez « ${t.title} », ${what}` + (where ? `, sur ${where}` : "") + ". Tous les liens d’écoute officiels sur le site de DPT.";

  const data = {
    "@context": "https://schema.org",
    "@type": "MusicRecording",
    "@id": url + "#titre",
    name: t.title,
    url,
    image: abs(cover),
    byArtist: { "@type": "MusicGroup", "@id": ORIGIN + "/#artiste", name: ARTIST, url: ORIGIN + "/" },
    inLanguage: "fr"
  };
  if (r.iso) data.datePublished = r.iso;
  if (listen.length) data.sameAs = listen.map((p) => p.url);
  const crumbs = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Accueil", item: ORIGIN + "/" },
      { "@type": "ListItem", position: 2, name: "Musique", item: ORIGIN + "/music.html" },
      { "@type": "ListItem", position: 3, name: t.title, item: url }
    ]
  };

  const meta = [artist, type, r.soon ? (r.text ? "Sortie le " + r.text : "Date de sortie bientôt annoncée") : (r.iso ? r.iso.slice(0, 4) : "")]
    .filter(Boolean).join(" · ");
  const others = valid.filter((o) => o.id !== t.id).slice(0, 6);

  const buttons = [];
  if (main) buttons.push(`<a class="btn ${r.soon ? "btn-ghost" : "btn-primary"}" href="${esc(main)}" target="_blank" rel="noopener">${r.soon ? "Voir la page" : "Écouter"}</a>`);
  buttons.push(`<a class="btn btn-ghost" href="music.html">Toute la discographie</a>`);

  return `<!DOCTYPE html>
<html lang="fr">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <base href="/">
  <!-- Page générée automatiquement par scripts/build-seo.mjs depuis assets/data/tracks.json : ne pas modifier à la main. -->
  <title>${esc(title)}</title>
  <meta name="description" content="${esc(description)}">
  <link rel="canonical" href="${esc(url)}">
  <meta name="theme-color" content="#0b0b0d">

  <meta property="og:type" content="music.song">
  <meta property="og:site_name" content="DPT">
  <meta property="og:locale" content="fr_FR">
  <meta property="og:title" content="${esc(t.title + " — " + artist)}">
  <meta property="og:description" content="${esc(description)}">
  <meta property="og:image" content="${esc(abs(cover))}">
  <meta property="og:image:alt" content="${esc("Pochette de « " + t.title + " » — " + artist)}">
  <meta property="og:url" content="${esc(url)}">
  <meta property="music:musician" content="${ORIGIN}/">${r.iso ? `\n  <meta property="music:release_date" content="${r.iso}">` : ""}
  <meta name="twitter:card" content="summary_large_image">
  <meta name="twitter:title" content="${esc(t.title + " — " + artist)}">
  <meta name="twitter:description" content="${esc(description)}">
  <meta name="twitter:image" content="${esc(abs(cover))}">

  <link rel="icon" href="assets/img/favicon.svg" type="image/svg+xml">
  <link rel="icon" href="assets/img/favicon-32.png" sizes="32x32" type="image/png">
  <link rel="apple-touch-icon" href="assets/img/apple-touch-icon.png">
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Archivo:wdth,wght@100..125,800..900&amp;family=Inter:wght@400;500;600;700&amp;display=swap">
  <link rel="stylesheet" href="assets/css/style.css?v=${assetsVersion}">
  <script src="assets/js/main.js?v=${assetsVersion}" defer></script>
  <link rel="stylesheet" href="assets/css/radio.css?v=1">
  <link rel="stylesheet" href="assets/css/effets.css?v=1">
  <script src="assets/js/effets.js?v=1" defer></script>
  <script src="assets/js/radio.js?v=4" defer></script>

  <script type="application/ld+json">
${jsonld(data)}
  </script>
  <script type="application/ld+json">
${jsonld(crumbs)}
  </script>
</head>
<body>
  <a class="skip-link" href="${esc(pageOf(t))}#contenu">Aller au contenu</a>

  ${header}

  <main id="contenu">
    <section class="page-hero">
      <div class="container track-page">
        <div class="track-page-cover">
          <img src="${esc(filled(t.cover) ? t.cover : cover)}" alt="${esc("Pochette de « " + t.title + " » — " + artist)}" width="800" height="800" fetchpriority="high">
        </div>
        <div class="track-page-body">
          <nav class="breadcrumb" aria-label="Fil d’Ariane"><a href="index.html">Accueil</a> › <a href="music.html">Musique</a></nav>
          <span class="eyebrow">${r.soon ? "À venir" : "En écoute"}</span>
          <h1 class="page-title">${esc(t.title)}</h1>
          <p class="lead">${esc(meta)}</p>
          <div class="hero-actions">
            ${buttons.join("\n            ")}
          </div>${listen.length ? `
          <h2 class="track-page-h2">Écouter « ${esc(t.title)} »</h2>
          <ul class="platforms" aria-label="Plateformes d'écoute">
${listen.map((p) => `            <li><a href="${esc(p.url)}" target="_blank" rel="noopener" aria-label="${esc("Écouter « " + t.title + " » sur " + p.label)}"><span class="platform-name">${esc(p.label)}</span></a></li>`).join("\n")}
          </ul>` : ""}
        </div>
      </div>
    </section>${others.length ? `

    <section class="section" aria-labelledby="autres-titres">
      <div class="container">
        <h2 id="autres-titres">Autres titres de DPT</h2>
        <ul class="seo-tracklist">
${others.map((o) => `          <li><a href="${esc(pageOf(o))}">${esc(o.title)}</a></li>`).join("\n")}
        </ul>
      </div>
    </section>` : ""}
  </main>

  ${footer}
</body>
</html>
`;
}

/* Écrit un fichier seulement s'il change ; renvoie true s'il a changé. */
function write(file, content) {
  if (existsSync(file) && read(file) === content) return false;
  writeFileSync(file, content);
  return true;
}

function replaceBetween(file, marker, inner) {
  const src = read(file);
  const re = new RegExp(`(<!-- ${marker} -->)[\\s\\S]*?(<!-- /${marker} -->)`);
  if (!re.test(src)) throw new Error(`Repère <!-- ${marker} --> absent de ${file}`);
  return write(file, src.replace(re, `$1\n${inner}\n    $2`));
}

const changed = new Set();

// 1. Une page par morceau (et suppression des pages des morceaux retirés).
mkdirSync("titres", { recursive: true });
const keep = new Set(valid.map((t) => `${t.id}.html`));
for (const f of readdirSync("titres")) {
  if (f.endsWith(".html") && !keep.has(f)) { unlinkSync(`titres/${f}`); changed.add(`titres/${f}`); }
}
valid.forEach((t) => { if (write(pageOf(t), trackPage(t))) changed.add(pageOf(t)); });

// 2. Liste « Tous les titres » lisible sans JavaScript sur la page Musique.
const list = valid.map((t) => `          <li><a href="${esc(pageOf(t))}">${esc(t.title)}</a></li>`).join("\n");
if (replaceBetween("music.html", "seo:liste", `        <ul class="seo-tracklist">\n${list}\n        </ul>`)) changed.add("music.html");

// 3. Données structurées de l'artiste sur l'accueil.
const socials = Object.values(site.socials || {}).map(httpUrl).filter(Boolean);
const artistImage = abs(noVersion(site.images && filled(site.images.artist) ? site.images.artist : "assets/img/artist.jpg"));
const group = {
  "@context": "https://schema.org",
  "@type": "MusicGroup",
  "@id": ORIGIN + "/#artiste",
  name: ARTIST,
  url: ORIGIN + "/",
  image: artistImage,
  logo: abs(noVersion(site.images && filled(site.images.logo) ? site.images.logo : "assets/img/logo.png")),
  track: valid.filter((t) => !release(t).soon).map((t) => ({
    "@type": "MusicRecording", "@id": abs(pageOf(t)) + "#titre", name: t.title, url: abs(pageOf(t))
  }))
};
if (filled(site.tagline)) group.slogan = site.tagline.trim();
if (filled(site.about && site.about.intro)) group.description = site.about.intro.trim();
if (socials.length) group.sameAs = socials;
const website = {
  "@context": "https://schema.org",
  "@type": "WebSite",
  "@id": ORIGIN + "/#site",
  name: "DPT",
  url: ORIGIN + "/",
  inLanguage: "fr",
  publisher: { "@id": ORIGIN + "/#artiste" }
};
const ld = `  <script type="application/ld+json">\n${jsonld(group)}\n  </script>\n  <script type="application/ld+json">\n${jsonld(website)}\n  </script>`;
if (replaceBetween("index.html", "seo:jsonld", ld)) changed.add("index.html");

// 4. Plan du site. La date d'une page ne change que si la page a changé.
const old = existsSync("sitemap.xml") ? read("sitemap.xml") : "";
const lastmodOf = (loc, file) => {
  const m = old.match(new RegExp(`<loc>${loc.replace(/[.?*+^$()[\]{}|\\]/g, "\\$&")}</loc>\\s*<lastmod>([^<]+)</lastmod>`));
  return changed.has(file) || !m ? TODAY : m[1];
};
const pages = [
  ["", "index.html", "weekly", "1.0"],
  ["music.html", "music.html", "weekly", "0.9"],
  ["vote.html", "vote.html", "daily", "0.7"],
  ["about.html", "about.html", "monthly", "0.7"],
  ["contact.html", "contact.html", "monthly", "0.6"],
  ["mentions-legales.html", "mentions-legales.html", "yearly", "0.2"]
];
const entry = (loc, file, freq, prio, img) =>
  `  <url><loc>${esc(loc)}</loc><lastmod>${lastmodOf(loc, file)}</lastmod><changefreq>${freq}</changefreq><priority>${prio}</priority>` +
  (img ? `<image:image><image:loc>${esc(img)}</image:loc></image:image>` : "") + `</url>`;
const urls = pages.map(([p, f, c, pr]) => entry(abs(p), f, c, pr, p === "" ? artistImage : ""))
  .concat(valid.map((t) => entry(abs(pageOf(t)), pageOf(t), "monthly", "0.8",
    abs(filled(t.cover) ? noVersion(t.cover) : "assets/img/covers/placeholder.jpg"))));
const sitemap = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">
${urls.join("\n")}
</urlset>
`;
write("sitemap.xml", sitemap);

console.log(`Référencement : ${valid.length} pages de titres, ${changed.size} fichier(s) mis à jour.`);
