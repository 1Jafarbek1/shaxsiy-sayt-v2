/* netlify/functions/admin.js
   Bu — saytning "server" qismi (Netlify Function). Vazifasi:
   admin panel parolni tekshirish va GitHub'dagi content/ hamda images/ fayllariga
   xavfsiz yozish. GitHub tokeni faqat Netlify sozlamalarida (environment variables)
   saqlanadi, brauzerga hech qachon yuborilmaydi.

   Sozlamalar (Netlify > Site configuration > Environment variables):
     ADMIN_PASSWORD        — admin panelga kirish paroli (kamida 10 belgi)
     ADMIN_SESSION_SECRET  — sessiyani imzolash uchun uzun tasodifiy matn
     GITHUB_TOKEN          — GitHub "fine-grained" token (Contents: Read and write)
     GITHUB_REPO           — masalan: foydalanuvchi/shaxsiy-sayt
     GITHUB_BRANCH         — masalan: main

   Amallar (POST, JSON):
     ping   — funksiya ishlayaptimi va sozlanganmi
     auth   — parolni tekshirib, vaqtinchalik sessiya kalitini beradi
     read   — content/ faylini oʻqiydi
     commit — content/ faylini GitHub'ga yozadi (Netlify saytni qayta quradi)
     upload — rasmni images/ papkasiga yozadi */

const crypto = require("crypto");

const API_BASE = "https://api.github.com";
const SESSION_HOURS = 3;
const MAX_JSON_BYTES = 2 * 1024 * 1024;      // 2 MB: JSON fayllar uchun yetarli
const MAX_IMAGE_BYTES = 5.5 * 1024 * 1024;   // 5.5 MB: Netlify soʻrov chegarasidan kichik

// Faqat shu JSON fayllarga yozish mumkin. Roʻyxatda yoʻq fayl rad etiladi.
const ALLOWED_CONTENT = new Set([
  "content/site.json",
  "content/posts.json",
  "content/social.json",
  "content/activity.json",
  "content/achievements.json",
]);

// Rasm turlari va ularning fayl kengaytmalari.
const IMAGE_TYPES = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" };

/* ---------- Yordamchi funksiyalar ---------- */

// Javobni bir xil koʻrinishda qaytaradi.
function reply(status, body) {
  return {
    statusCode: status,
    headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" },
    body: JSON.stringify(body),
  };
}

const fail = (status, message) => reply(status, { ok: false, error: message });

// Ikki matnni vaqt boʻyicha bir tekis solishtiradi (parolni "sinab koʻrish"ni qiyinlashtiradi).
function safeEqual(first, second) {
  const a = Buffer.from(String(first));
  const b = Buffer.from(String(second));
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

// Parolni xeshga aylantiradi. Xesh bilan solishtirish oddiy matnga qaraganda xavfsizroq.
const sha256 = (value) => crypto.createHash("sha256").update(String(value)).digest("hex");

// Sessiya kaliti: amal qilish vaqti + imzo. Imzo maxfiy kalit bilan hisoblanadi,
// shuning uchun kalitni brauzerda oʻzgartirib boʻlmaydi.
function createSession(secret) {
  const expires = Date.now() + SESSION_HOURS * 60 * 60 * 1000;
  const signature = crypto.createHmac("sha256", secret).update(String(expires)).digest("hex");
  return { token: `${expires}.${signature}`, expires };
}

function verifySession(token, secret) {
  const [expires, signature] = String(token || "").split(".");
  if (!expires || !signature) return false;
  if (Number(expires) < Date.now()) return false;
  const expected = crypto.createHmac("sha256", secret).update(String(expires)).digest("hex");
  return safeEqual(expected, signature);
}

// Barcha kerakli sozlamalar mavjudligini tekshiradi.
function readConfig() {
  const config = {
    password: process.env.ADMIN_PASSWORD || "",
    secret: process.env.ADMIN_SESSION_SECRET || "",
    token: process.env.GITHUB_TOKEN || "",
    repo: process.env.GITHUB_REPO || "",
    branch: process.env.GITHUB_BRANCH || "main",
  };
  // Agar maxfiy kalit yozilmagan boʻlsa, parol asosida barqaror kalit yasaymiz.
  // Bu tavsiya etilmaydi, lekin tizim butunlay ishlamay qolishidan saqlaydi.
  if (!config.secret && config.password) config.secret = sha256("session:" + config.password);
  config.configured = Boolean(config.password && config.token && config.repo);
  return config;
}

/* ---------- GitHub bilan ishlash ---------- */

async function githubRequest(path, options = {}) {
  const response = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers: {
      Authorization: `Bearer ${process.env.GITHUB_TOKEN}`,
      Accept: "application/vnd.github+json",
      "Content-Type": "application/json",
      "User-Agent": "shaxsiy-sayt-admin",
      ...(options.headers || {}),
    },
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    const error = new Error(data.message || `GitHub xatosi (${response.status})`);
    error.status = response.status;
    throw error;
  }
  return data;
}

const repoPath = (config, path) => `/repos/${config.repo}/contents/${path}`;

// Faylni GitHub'dan oʻqiydi: matn va sha (versiya belgisi) qaytaradi.
async function readGithubFile(config, path) {
  const data = await githubRequest(`${repoPath(config, path)}?ref=${encodeURIComponent(config.branch)}`);
  return { text: Buffer.from(data.content || "", "base64").toString("utf8"), sha: data.sha };
}

// Faylni GitHub'ga yozadi. sha berilsa, GitHub eski versiyani almashtiradi.
async function writeGithubFile(config, path, text, message, sha) {
  const body = {
    message,
    content: Buffer.from(text, "utf8").toString("base64"),
    branch: config.branch,
  };
  if (sha) body.sha = sha;
  const data = await githubRequest(repoPath(config, path), { method: "PUT", body: JSON.stringify(body) });
  return data.content.sha;
}

/* ---------- Maʼlumotni tekshirish ---------- */

// Sayt ichidagi havolalar xavfsizligini tekshiradi (javascript: kabi manzillar taqiqlanadi).
function isSafeUrl(value) {
  const url = String(value || "").trim();
  if (!url) return true; // boʻsh havola ruxsat etiladi
  try {
    const parsed = new URL(url);
    return parsed.protocol === "https:" || parsed.protocol === "http:";
  } catch (error) {
    return false;
  }
}

// Ijtimoiy tarmoq sozlamalarini tekshiradi.
function validateSocial(data) {
  const list = Array.isArray(data) ? data : data && Array.isArray(data.platforms) ? data.platforms : null;
  if (!list) return "Ijtimoiy tarmoq maʼlumoti massiv boʻlishi kerak.";
  for (const item of list) {
    if (!item || typeof item !== "object") return "Har bir platforma obyekt boʻlishi kerak.";
    if (!String(item.id || "").trim()) return "Platforma identifikatori (id) boʻsh boʻlmasin.";
    if (!isSafeUrl(item.url)) return `"${item.name || item.id}" uchun havola xavfli yoki notoʻgʻri. Faqat http va https manzillar mumkin.`;
  }
  return "";
}

// Yutuq yozuvlarini tekshiradi.
function validateAchievements(data) {
  return validateEntries(data, "Yutuqlar");
}

// Ijtimoiy faollik yozuvlarini tekshiradi (yutuqlar bilan bir xil tuzilish).
function validateActivity(data) {
  return validateEntries(data, "Ijtimoiy faollik");
}

// Yutuq va ijtimoiy faollik yozuvlari bir xil tuzilishga ega, shuning uchun
// tekshiruv bitta joyda turadi.
function validateEntries(data, label) {
  if (!Array.isArray(data)) return `${label}: maʼlumot massiv boʻlishi kerak.`;
  for (const item of data) {
    if (!item || typeof item !== "object") return `Har bir yozuv obyekt boʻlishi kerak (${label}).`;
    if (!String(item.id || "").trim()) return `${label}: identifikator (id) boʻsh boʻlmasin.`;
    if (!String(item.title || "").trim()) return `${label}: sarlavha boʻsh boʻlmasin.`;
    if (!["draft", "published", "hidden"].includes(item.status)) return `${label}: holati notoʻgʻri.`;
    if (!isSafeUrl(item.url)) return `"${item.title}" uchun tashqi havola xavfli yoki notoʻgʻri.`;
    const images = Array.isArray(item.images) ? item.images : [];
    for (const image of images) {
      if (!image || typeof image.src !== "string" || !/^images\/[A-Za-z0-9._-]+$/.test(image.src)) {
        return `"${item.title}" rasmidagi manzil notoʻgʻri. Rasm "images/" papkasida boʻlishi kerak.`;
      }
    }
  }
  return "";
}

function validateSite(data) {
  if (!data || typeof data !== "object" || Array.isArray(data)) return "Sayt sozlamalari obyekt boʻlishi kerak.";
  if (data.url && !isSafeUrl(data.url)) return "Sayt manzili notoʻgʻri.";
  return "";
}

// Rasm fayli haqiqiy rasm ekanini birinchi baytlaridan tekshiradi.
function looksLikeImage(buffer, mime) {
  if (mime === "image/jpeg") return buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff;
  if (mime === "image/png") return buffer.slice(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]));
  if (mime === "image/webp") return buffer.slice(0, 4).toString() === "RIFF" && buffer.slice(8, 12).toString() === "WEBP";
  return false;
}

// Fayl nomini xavfsiz koʻrinishga keltiradi: faqat kichik lotin harflari, raqam va chiziqcha.
function safeFileName(name) {
  const base = String(name || "rasm")
    .replace(/\.[^.]+$/, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 32);
  return base || "rasm";
}

/* ---------- Asosiy ishlovchi (handler) ---------- */

exports.handler = async (event) => {
  if (event.httpMethod !== "POST") return fail(405, "Faqat POST soʻrovi qabul qilinadi.");

  let payload;
  try {
    payload = JSON.parse(event.body || "{}");
  } catch (error) {
    return fail(400, "Soʻrov maʼlumoti notoʻgʻri (JSON xato).");
  }

  const config = readConfig();
  const action = String(payload.action || "");

  // "ping" — parol talab qilmaydi, faqat tizim holatini aytadi.
  if (action === "ping") {
    return reply(200, {
      ok: true,
      configured: config.configured,
      passwordSet: Boolean(config.password),
      githubSet: Boolean(config.token && config.repo),
      branch: config.branch,
    });
  }

  if (!config.configured) {
    return fail(503, "Server sozlanmagan. Netlify'da ADMIN_PASSWORD, GITHUB_TOKEN va GITHUB_REPO qiymatlarini kiriting.");
  }

  // Parolni tekshirish va sessiya kalitini berish.
  if (action === "auth") {
    const given = String(payload.password || "");
    const correct = safeEqual(sha256(given), sha256(config.password));
    if (!correct) {
      await new Promise((resolve) => setTimeout(resolve, 400)); // urinishlarni sekinlashtiradi
      return fail(401, "Parol notoʻgʻri.");
    }
    const session = createSession(config.secret);
    return reply(200, { ok: true, token: session.token, expires: session.expires });
  }

  // Qolgan barcha amallar sessiya talab qiladi.
  const token = String(event.headers.authorization || event.headers.Authorization || "").replace(/^Bearer\s+/i, "");
  if (!verifySession(token, config.secret)) {
    return fail(401, "Sessiya muddati tugagan. Iltimos, qaytadan kiring.");
  }

  try {
    /* --- 1. content/ faylini oʻqish --- */
    if (action === "read") {
      const path = String(payload.path || "");
      if (!ALLOWED_CONTENT.has(path)) return fail(400, "Bu faylni oʻqishga ruxsat yoʻq.");
      const file = await readGithubFile(config, path);
      const data = JSON.parse(file.text);
      return reply(200, { ok: true, data, sha: file.sha });
    }

    /* --- 2. content/ faylini yozish --- */
    if (action === "commit") {
      const path = String(payload.path || "");
      if (!ALLOWED_CONTENT.has(path)) return fail(400, "Bu faylga yozishga ruxsat yoʻq.");

      const data = payload.data;
      let validationError = "";
      if (path === "content/social.json") validationError = validateSocial(data);
      if (path === "content/achievements.json") validationError = validateAchievements(data);
      if (path === "content/activity.json") validationError = validateActivity(data);
      if (path === "content/site.json") validationError = validateSite(data);
      if (path === "content/posts.json" && !Array.isArray(data)) validationError = "Yozuvlar maʼlumoti massiv boʻlishi kerak.";
      if (validationError) return fail(422, validationError);

      const text = JSON.stringify(data, null, 2) + "\n";
      if (Buffer.byteLength(text, "utf8") > MAX_JSON_BYTES) return fail(413, "Maʼlumot hajmi juda katta.");

      // Har doim eng yangi versiyani olamiz: shunda bir vaqtda tahrirlash xavfi kamayadi.
      let sha;
      try {
        sha = (await readGithubFile(config, path)).sha;
      } catch (error) {
        if (error.status !== 404) throw error;
      }

      const newSha = await writeGithubFile(config, path, text, String(payload.message || "Admin panel: yangilanish"), sha);
      return reply(200, { ok: true, sha: newSha, note: "Saqlandi. Netlify saytni 1-2 daqiqada yangilaydi." });
    }

    /* --- 3. Rasm yuklash --- */
    if (action === "upload") {
      const mime = String(payload.mime || "");
      const extension = IMAGE_TYPES[mime];
      if (!extension) return fail(415, "Faqat JPEG, PNG yoki WEBP rasm yuklash mumkin.");

      const base64 = String(payload.base64 || "").replace(/^data:[^;]+;base64,/, "");
      if (!base64) return fail(400, "Rasm maʼlumoti boʻsh.");
      const buffer = Buffer.from(base64, "base64");
      if (!buffer.length) return fail(400, "Rasmni oʻqib boʻlmadi.");
      if (buffer.length > MAX_IMAGE_BYTES) return fail(413, "Rasm hajmi juda katta (5 MB dan oshmasin).");
      if (!looksLikeImage(buffer, mime)) return fail(415, "Fayl mazmuni rasm ekanini tasdiqlamadi.");

      const unique = Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
      const path = `images/${unique}-${safeFileName(payload.filename)}.${extension}`;

      const message = `Rasm yuklandi: ${path}`;
      await githubRequest(repoPath(config, path), {
        method: "PUT",
        body: JSON.stringify({ message, content: buffer.toString("base64"), branch: config.branch }),
      });
      return reply(200, { ok: true, path });
    }

    return fail(400, "Nomaʼlum amal.");
  } catch (error) {
    if (error.status === 401 || error.status === 403) {
      return fail(502, "GitHub ruxsati yetarli emas. GITHUB_TOKEN va uning huquqlarini tekshiring.");
    }
    if (error.status === 404) return fail(404, "GitHub'da fayl yoki repo topilmadi. GITHUB_REPO va GITHUB_BRANCH ni tekshiring.");
    if (error.status === 409 || error.status === 422) return fail(409, "Maʼlumot boshqa joyda oʻzgargan. Sahifani yangilab, qaytadan urinib koʻring.");
    return fail(500, "Kutilmagan xato: " + (error.message || "nomaʼlum"));
  }
};

// Testlar uchun yordamchi funksiyalar.
module.exports._internal = { safeEqual, sha256, createSession, verifySession, validateSocial, validateAchievements, validateActivity, isSafeUrl, safeFileName, looksLikeImage };
