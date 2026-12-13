// Builds the static site into _site/: index.html, Google verification file,
// robots.txt and sitemap.xml. No dependencies; needs Node 18+.
const fs = require("fs");
const path = require("path");
const { execSync } = require("child_process");

const SITE = (process.env.SITE_URL || "https://puneetsaini-me.github.io/ai-agent-inspector/").replace(/\/?$/, "/");
const OUT = "_site";

// Pages that should appear in the sitemap (path relative to SITE).
// Hash routes such as #contact are not separate pages for Google, so they are not listed.
const PAGES = [""];

fs.rmSync(OUT, { recursive: true, force: true });
fs.mkdirSync(OUT, { recursive: true });

// 1. index.html (required)
if (!fs.existsSync("index.html")) {
  console.error("index.html not found in the repo root.");
  process.exit(1);
}
fs.copyFileSync("index.html", path.join(OUT, "index.html"));

// 2. Google Search Console verification file(s): google<token>.html
const verification = fs.readdirSync(".").filter((f) => /^google[0-9a-z]+\.html$/i.test(f));
verification.forEach((f) => fs.copyFileSync(f, path.join(OUT, f)));
if (!verification.length) {
  console.warn("Warning: no google*.html verification file found in the repo root.");
}

// 3. Last modified date for the sitemap (last git commit touching index.html)
let lastmod;
try {
  lastmod = execSync("git log -1 --format=%cI -- index.html", { encoding: "utf8" }).trim();
} catch (e) {}
lastmod = (lastmod ? new Date(lastmod) : new Date()).toISOString().slice(0, 10);

// 4. sitemap.xml
const urls = PAGES.map(
  (p) => `  <url>\n    <loc>${SITE}${p}</loc>\n    <lastmod>${lastmod}</lastmod>\n  </url>`
).join("\n");
fs.writeFileSync(
  path.join(OUT, "sitemap.xml"),
  `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`
);

// 5. robots.txt
fs.writeFileSync(path.join(OUT, "robots.txt"), `User-agent: *\nAllow: /\n\nSitemap: ${SITE}sitemap.xml\n`);

// 6. Tell GitHub Pages not to run Jekyll over the output
fs.writeFileSync(path.join(OUT, ".nojekyll"), "");

console.log(`Built ${OUT}/ for ${SITE}`);
console.log(fs.readdirSync(OUT).map((f) => "  " + f).join("\n"));
