/* tools/build-sitemap.js
   Netlify har safar saytni yangilaganda shu skriptni ishga tushiradi
   (netlify.toml dagi "command" qatoriga qarang). Skript content/ papkasidagi
   maʼlumotlardan sitemap.xml faylini yasaydi, shunda qidiruv tizimlari
   yangi maqola va yutuqlarni oʻzi topadi.

   Qoʻlda ishga tushirish: node tools/build-sitemap.js */

const fs = require("fs");
const path = require("path");

const root = path.join(__dirname, "..");

function readJson(relativePath, fallback) {
  try {
    return JSON.parse(fs.readFileSync(path.join(root, relativePath), "utf8"));
  } catch (error) {
    return fallback;
  }
}

const site = readJson("content/site.json", {});
const posts = readJson("content/posts.json", []);
const activity = readJson("content/activity.json", []);
const achievements = readJson("content/achievements.json", []);

// Sayt manzili content/site.json dagi "url" dan olinadi.
const base = String(site.url || "https://jafaribnjurabek.netlify.app").replace(/\/+$/, "");
const today = new Date().toISOString().slice(0, 10);

// /maqolalar kabi boʻlim manzillari.
const sections = ["maqolalar", "sherlar", "xotira", "kitoblar"];

const urls = [
  { loc: "/", priority: "1.0" },
  { loc: "/haqimda", priority: "0.8" },
  { loc: "/faollik", priority: "0.8" },
  { loc: "/yutuqlar", priority: "0.8" },
  { loc: "/qidiruv", priority: "0.3" },
  ...sections.map((section) => ({ loc: "/" + section, priority: "0.7" })),
];

// Yozuvlar: qoralamalar chiqmaydi.
posts
  .filter((post) => post && !post.draft && post.id && post.type)
  .forEach((post) => {
    const typeSections = { maqola: "maqolalar", sher: "sherlar", arxiv: "xotira", kitob: "kitoblar" };
    const section = typeSections[post.type];
    if (!section) return;
    urls.push({ loc: `/${section}/${encodeURIComponent(post.id)}`, lastmod: post.date, priority: "0.6" });
  });

// Faqat eʼlon qilingan ijtimoiy faollik yozuvlari.
activity
  .filter((item) => item && item.status === "published" && item.id)
  .forEach((item) => {
    urls.push({ loc: `/faollik/${encodeURIComponent(item.id)}`, lastmod: item.date, priority: "0.6" });
  });

// Faqat eʼlon qilingan yutuqlar.
achievements
  .filter((item) => item && item.status === "published" && item.id)
  .forEach((item) => {
    urls.push({ loc: `/yutuqlar/${encodeURIComponent(item.id)}`, lastmod: item.date, priority: "0.6" });
  });

const escapeXml = (value) =>
  String(value).replace(/[&<>"']/g, (char) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&apos;" }[char]));

const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls
  .map(
    (item) => `  <url>
    <loc>${escapeXml(base + item.loc)}</loc>
    <lastmod>${escapeXml(item.lastmod || today)}</lastmod>
    <priority>${item.priority}</priority>
  </url>`
  )
  .join("\n")}
</urlset>
`;

fs.writeFileSync(path.join(root, "sitemap.xml"), xml);
console.log(`sitemap.xml yangilandi: ${urls.length} ta manzil.`);
