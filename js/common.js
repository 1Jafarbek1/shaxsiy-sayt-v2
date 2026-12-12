/* common.js: sayt ham, yozish paneli ham ishlatadigan umumiy yordamchi kodlar.
   Bu faylda: xavfsiz matn chiqarish, boʻlim turlari, sana, qidiruv uchun matn
   tayyorlash, havola tekshirish, rang kontrasti va oddiy Markdown -> HTML bor.
   Muhim: bu fayl "index.html" va admin panelda bir xil ishlaydi, shuning uchun
   undagi funksiyalarni oʻzgartirsangiz, ikkala joyda ham tekshirib koʻring. */

/* ---------- 1. Qisqa yordamchi funksiyalar ---------- */

// Sahifadan bitta element yoki barcha mos elementlarni topadi.
const $ = (selector, root = document) => root.querySelector(selector);
const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];

// Matnni HTML ichiga xavfsiz qoʻyadi: <, >, & kabi belgilar kodga aylanmaydi.
// Bu funksiya himoyaning asosiy qismi: foydalanuvchi kiritgan matn doim shu yerdan oʻtadi.
const esc = (value) =>
  String(value ?? "").replace(/[&<>"']/g, (char) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;",
  }[char]));

/* ---------- 2. Boʻlimlar va sayt sozlamalari ---------- */

// Boʻlim turlari. Yangi boʻlim qoʻshmoqchi boʻlsangiz shu yerga bitta qator qoʻshing.
// "sec" — manzildagi nomi (/maqolalar), "label" — menyudagi nomi.
const TYPES = {
  maqola: { sec: "maqolalar", label: "Maqolalar", one: "Maqola", hint: "Fikrlar, esselar va mulohazalar" },
  sher: { sec: "sherlar", label: "Sheʼrlar", one: "Sheʼr", hint: "Original sheʼrlar va ijodiy yozuvlar" },
  arxiv: { sec: "xotira", label: "Xotira", one: "Xotira", hint: "Esda qolarlik voqealar va hayotimdagi muhim lahzalar" },
  kitob: { sec: "kitoblar", label: "Kitoblar", one: "Kitob", hint: "Oʻqigan kitoblarim va fikrlarim" },
};

// Manzil nomidan turni topish uchun teskari jadval: maqolalar -> maqola.
const SEC = Object.fromEntries(Object.entries(TYPES).map(([key, value]) => [value.sec, key]));

// Sayt sozlamalari uchun boshlangʻich (zaxira) qiymatlar.
// Agar content/site.json ichida biror maydon boʻlmasa, shu yerdagi qiymat ishlatiladi.
const DEF = {
  name: "Sayt nomi",
  author: "Ism Familiya",
  tagline: "Qisqa shior yoki tavsifni shu yerga yozing.",
  intro: "Oʻzingiz haqingizda bir-ikki gap yozing.",
  bio: "Qisqa tarjimai holingiz.",
  about: "## Kirish\n\nOʻzingiz haqingizda yozing.",
  email: "",
  url: "",
};

// "Yutuqlar" uchun kategoriyalar. Admin panelda tanlov sifatida,
// saytda esa filtr sifatida ishlatiladi.
const ACH_CATS = ["Sertifikat", "Mukofot", "Diplom", "Tanlov", "Taʼlim", "Loyiha", "Ish tajribasi", "Boshqa"];

// "Ijtimoiy faollik" uchun kategoriyalar: tadbirlar, uchrashuvlar va shunga oʻxshash.
const ACT_CATS = ["Tadbir", "Uchrashuv", "Suhbat", "Seminar", "Konferensiya", "Koʻngillilik", "Sayohat", "Boshqa"];

/* ---------- 3. Sana ---------- */

const MON = ["yanvar", "fevral", "mart", "aprel", "may", "iyun", "iyul", "avgust", "sentyabr", "oktyabr", "noyabr", "dekabr"];

// "2026-11-28" koʻrinishidagi sanani "28-noyabr, 2026" ga aylantiradi.
// Notoʻgʻri yoki boʻsh sana uchun boʻsh matn qaytaradi (xato chiqmaydi).
function fmt(value) {
  if (!value) return "";
  const date = new Date(String(value).slice(0, 10) + "T00:00:00Z");
  if (isNaN(date)) return "";
  return `${date.getUTCDate()}-${MON[date.getUTCMonth()]}, ${date.getUTCFullYear()}`;
}

// Oʻqish vaqtini taxmin qiladi: 200 soʻz ≈ 1 daqiqa.
function rtime(body) {
  const words = String(body || "").split(/\s+/).filter(Boolean).length;
  return Math.max(1, Math.round(words / 200)) + " daqiqa";
}

/* ---------- 4. Qidiruv uchun matnni bir xil koʻrinishga keltirish ---------- */

// Oʻzbek kirill harflarini lotin harflariga aylantiradigan jadval.
// Shu tufayli "ўқувчи" (kirill) va "oquvchi" (lotin) bir xil topiladi.
const CYRILLIC_MAP = {
  а: "a", б: "b", в: "v", г: "g", д: "d", е: "e", ё: "yo", ж: "j", з: "z", и: "i",
  й: "y", к: "k", л: "l", м: "m", н: "n", о: "o", п: "p", р: "r", с: "s", т: "t",
  у: "u", ф: "f", х: "x", ц: "ts", ч: "ch", ш: "sh", щ: "sh", ъ: "", ы: "i", ь: "",
  э: "e", ю: "yu", я: "ya", ў: "o", қ: "q", ғ: "g", ҳ: "h", і: "i", ї: "i",
};

// Katta harflar uchun ham ishlashi kerak, shuning uchun kichik nusxasi ham bor.
const UPPER_CYRILLIC_MAP = Object.fromEntries(
  Object.entries(CYRILLIC_MAP).map(([from, to]) => [from.toUpperCase(), to.toUpperCase()])
);

// Matnni qidiruvga tayyorlaydi:
// 1) kichik harflarga aylantiradi, 2) kirillni lotinga oʻgiradi,
// 3) oʻzbekcha apostroflarni (o‘, o', g‘, g') olib tashlaydi,
// 4) yangi harflarni (ö, ğ, ş, ç) oddiy lotin koʻrinishiga keltiradi,
// 5) harf va raqamlardan boshqa belgilarni boʻsh joyga almashtiradi.
// Natijada "O‘zbekiston", "ozbekiston" va "Özbekiston" bir xil koʻrinishga keladi.
// Shu tufayli kim eski harf bilan yozsa ham, yangi harf bilan yozsa ham topadi.
function norm(value) {
  return String(value || "")
    .replace(/[‘’ʻʼ`´]/g, "'")
    .replace(/[А-яЁёЎўҚқҒғҲҳ]/g, (char) => UPPER_CYRILLIC_MAP[char] || CYRILLIC_MAP[char] || char)
    .toLowerCase()
    .replace(/'/g, "")
    .replace(/[óö]/g, "o")
    .replace(/[ğ]/g, "g")
    .replace(/[ş]/g, "sh")
    .replace(/[ç]/g, "ch")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

// Qidiruv soʻzini boʻlaklarga ajratadi: "  Yangi   yozuv " -> ["yangi", "yozuv"].
function searchTerms(query) {
  const prepared = norm(query);
  return prepared ? prepared.split(" ").filter(Boolean) : [];
}

/* ---------- 5. Havola va rang xavfsizligi ---------- */

// Havolani tekshiradi. Faqat ruxsat etilgan manzillarni qaytaradi,
// "javascript:" kabi xavfli manzillar uchun boʻsh matn qaytaradi.
// options.mailto — email havolasiga ruxsat; options.local — "images/..." ga ruxsat.
function safeUrl(value, options = {}) {
  const url = String(value || "").trim();
  if (!url) return "";
  // Mahalliy rasm manzili doim "/images/..." koʻrinishida (boshida "/" bilan) qaytadi.
  // Busiz ichki sahifalarda (masalan /kitoblar/kitob-nomi) rasm manzili
  // "/kitoblar/images/..." boʻlib qolib, rasm ochilmaydi (404).
  if (options.local && /^(images\/|\.\/images\/|\/images\/)/.test(url)) {
    const clean = url.replace(/^\.?\/+/, "");
    return /^[a-z]+:/i.test(clean) ? "" : "/" + clean;
  }
  if (options.mailto && /^mailto:/i.test(url)) return url;
  try {
    const parsed = new URL(url);
    if (parsed.protocol !== "https:" && parsed.protocol !== "http:") return "";
    return parsed.href;
  } catch (error) {
    return "";
  }
}

// "#rrggbb" koʻrinishidagi rangni tekshiradi, toʻgʻri boʻlsa kichik harflar bilan qaytaradi.
function normalizeHex(value) {
  const hex = String(value || "").trim().toLowerCase();
  return /^#[0-9a-f]{6}$/.test(hex) ? hex : "";
}

// Ikkita rang orasidagi farqni (kontrast) hisoblaydi. 4.5 dan kichik qiymat
// kichik matn uchun yetarli emas, 3 dan kichik qiymat esa juda yomon.
function contrastRatio(foreground, background) {
  const toLum = (hex) => {
    const clean = normalizeHex(hex);
    if (!clean) return 0;
    const parts = [1, 3, 5].map((start) => parseInt(clean.slice(start, start + 2), 16) / 255);
    const [r, g, b] = parts.map((channel) =>
      channel <= 0.03928 ? channel / 12.92 : Math.pow((channel + 0.055) / 1.055, 2.4)
    );
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
  };
  const first = toLum(foreground);
  const second = toLum(background);
  const light = Math.max(first, second);
  const dark = Math.min(first, second);
  return (light + 0.05) / (dark + 0.05);
}

/* ---------- 6. Oddiy Markdown -> HTML ---------- */

// Yozuv matnini HTML ga aylantiradi. Qoʻllab-quvvatlanadi:
// ## sarlavha, ### sarlavha, **qalin**, *qiya*, [matn](havola), ![izoh](rasm),
// - roʻyxat va > iqtibos. Avval matn xavfsiz qilinadi, keyin belgilar almashtiriladi.
function md(source) {
  const renderImage = (match, alt, url) => {
    const source = safeUrl(url, { local: true });
    return source ? `<img src="${esc(source)}" alt="${esc(alt)}" loading="lazy" decoding="async">` : match;
  };
  // Tashqi havola yangi oynada ochiladi: oʻquvchi yozuvdan chiqib qolmaydi.
  const renderLink = (match, text, url) =>
    safeUrl(url) ? `<a href="${esc(safeUrl(url))}" target="_blank" rel="noopener noreferrer">${text}</a>` : match;

  // Bitta matn boʻlagi ichidagi belgilar.
  const inline = (text) =>
    text
      .replace(/!\[([^\]]*)\]\(([^)\s]+)\)/g, renderImage)
      .replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, renderLink)
      .replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>")
      .replace(/\*([^*\n]+)\*/g, "<em>$1</em>");

  return esc(source)
    .split(/\n{2,}/)
    .map((block) => {
      const text = block.trim();
      if (!text) return "";
      if (/^#{2,3} /.test(text)) {
        const level = text.startsWith("### ") ? 3 : 2;
        return `<h${level}>${inline(text.slice(level + 1))}</h${level}>`;
      }
      if (/^!\[[^\]]*\]\([^)\s]+\)$/.test(text)) return `<figure>${inline(text)}</figure>`;
      const lines = text.split("\n");
      if (lines.every((line) => /^[-*] /.test(line))) {
        return `<ul>${lines.map((line) => `<li>${inline(line.slice(2))}</li>`).join("")}</ul>`;
      }
      // "&gt;" — bu xavfsiz qilingandan keyingi ">" belgisi.
      if (lines.every((line) => /^&gt; ?/.test(line))) {
        return `<blockquote>${inline(lines.map((line) => line.replace(/^&gt; ?/, "")).join("\n"))}</blockquote>`;
      }
      return `<p>${inline(text)}</p>`;
    })
    .join("");
}

// Matn boshidan qisqa tavsif oladi (roʻyxat kartalari uchun).
function snip(post) {
  const fromExcerpt = String(post.excerpt || "").trim();
  if (fromExcerpt) return fromExcerpt;
  return String(post.body || "")
    .replace(/[#*>[\]!()`_]/g, "")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 150);
}

/* ---------- 7. Kun/tun rejimi ---------- */

// Kun va tun rejimini almashtiruvchi tugma. Tanlov brauzerda saqlanadi.
function initTheme() {
  const button = $("#th");
  if (!button) return;
  button.onclick = () => {
    const root = document.documentElement;
    const isDark = root.dataset.theme
      ? root.dataset.theme === "dark"
      : matchMedia("(prefers-color-scheme: dark)").matches;
    const next = isDark ? "light" : "dark";
    root.dataset.theme = next;
    try {
      localStorage.setItem("th", next);
    } catch (error) {
      /* Saqlash imkoni boʻlmasa ham rejim almashtiriladi. */
    }
  };
}
