/* social.js: ijtimoiy tarmoqlar tizimining yagona manbasi.
   Bu fayl 3 joyda ishlatiladi: bosh sahifa, "Men haqimda" sahifasi, sayt pastki qismi (footer).
   Admin panel ham xuddi shu funksiyalarni ishlatadi, shuning uchun platforma roʻyxati
   faqat bitta joyda — content/social.json faylida saqlanadi.

   Qanday ishlaydi:
   1) SOCIAL_DEFAULTS — 20 ta tayyor platforma (nomi, belgisi, standart ranglari).
   2) normalizeSocialConfig() — saqlangan maʼlumotni tekshirib, ishonchli koʻrinishga keltiradi.
   3) Social.section() / Social.footer() — kartochkalarni HTML qilib chizadi.

   Havolasi boʻsh yoki "enabled": false boʻlgan platforma saytda koʻrinmaydi. */

/* ---------- 1. Standart platformalar ---------- */

// Ranglar ataylab och (pastel) tanlangan: qorongʻi matn yaxshi oʻqiladi.
// Admin panelda har bir platformaning rangini oʻzgartirish mumkin.
const SOCIAL_DEFAULTS = [
  { id: "telegram", name: "Telegram", icon: "telegram", action: "Obuna böliş", bg: "#E7F4FB", border: "#B5DDEF", text: "#0B2B3A", iconColor: "#1B93C9" },
  { id: "instagram", name: "Instagram", icon: "instagram", action: "Kuzatiş", bg: "#FDEBF3", border: "#F3C0D9", text: "#3B0A22", iconColor: "#C13584" },
  { id: "youtube", name: "YouTube", icon: "youtube", action: "Obuna böliş", bg: "#FEECEC", border: "#F5C2C2", text: "#3A0A0A", iconColor: "#D62828" },
  { id: "tiktok", name: "TikTok", icon: "tiktok", action: "Kuzatiş", bg: "#EDEDF2", border: "#CFCFDA", text: "#111118", iconColor: "#111118" },
  { id: "facebook", name: "Facebook", icon: "facebook", action: "Kuzatiş", bg: "#EAF1FE", border: "#B7CDF7", text: "#0B2450", iconColor: "#1877F2" },
  { id: "whatsapp", name: "WhatsApp", icon: "whatsapp", action: "Boğlaniş", bg: "#E8F9EE", border: "#B4E7C7", text: "#08301A", iconColor: "#128C4A" },
  { id: "x", name: "X (Twitter)", icon: "x", action: "Kuzatiş", bg: "#111118", border: "#33333F", text: "#FFFFFF", iconColor: "#FFFFFF" },
  { id: "linkedin", name: "LinkedIn", icon: "linkedin", action: "Kuzatiş", bg: "#E9F2FB", border: "#B7D2F0", text: "#06304F", iconColor: "#0A66C2" },
  { id: "snapchat", name: "Snapchat", icon: "snapchat", action: "Kuzatiş", bg: "#FFFBE0", border: "#EFE49A", text: "#2E2A00", iconColor: "#8A8200" },
  { id: "pinterest", name: "Pinterest", icon: "pinterest", action: "Kuzatiş", bg: "#FDECEF", border: "#F3BDC7", text: "#3E0710", iconColor: "#BD081C" },
  { id: "reddit", name: "Reddit", icon: "reddit", action: "Kuzatiş", bg: "#FEEFE8", border: "#F6C6B2", text: "#3A1004", iconColor: "#D93A00" },
  { id: "vk", name: "VKontakte", icon: "vk", action: "Kuzatiş", bg: "#E9F1FE", border: "#B6CDF7", text: "#062A5A", iconColor: "#0077FF" },
  { id: "threads", name: "Threads", icon: "threads", action: "Kuzatiş", bg: "#101014", border: "#33333B", text: "#FFFFFF", iconColor: "#FFFFFF" },
  { id: "substack", name: "Substack", icon: "substack", action: "Obuna böliş", bg: "#FFF0E8", border: "#F7C7AC", text: "#3A1504", iconColor: "#C24A0E" },
  { id: "twitch", name: "Twitch", icon: "twitch", action: "Obuna böliş", bg: "#F3ECFE", border: "#D6C2F8", text: "#24094F", iconColor: "#7A35D6" },
  { id: "wechat", name: "WeChat", icon: "wechat", action: "Boğlaniş", bg: "#E9F9EE", border: "#B6E8C6", text: "#06301A", iconColor: "#0B9E52" },
  { id: "viber", name: "Viber", icon: "viber", action: "Boğlaniş", bg: "#F1EEFE", border: "#CFC6FA", text: "#1E1145", iconColor: "#5A45CF" },
  { id: "discord", name: "Discord", icon: "discord", action: "Qöşiliş", bg: "#EEF0FE", border: "#C4CAFA", text: "#10173D", iconColor: "#4752C4" },
  { id: "medium", name: "Medium", icon: "medium", action: "Obuna böliş", bg: "#111111", border: "#333333", text: "#FFFFFF", iconColor: "#FFFFFF" },
  { id: "tumblr", name: "Tumblr", icon: "tumblr", action: "Kuzatiş", bg: "#EEF1F6", border: "#C6CEDC", text: "#141A26", iconColor: "#36465D" },
  { id: "spotify", name: "Spotify", icon: "spotify", action: "Kuzatiş", bg: "#EEF1F6", border: "#C6CEDC", text: "#141A26", iconColor: "#36465D" },
];

// Standart platformalarning boʻsh nusxasi (sayt birinchi marta ochilganda ishlatiladi).
// Havolalar ataylab boʻsh: admin panelda havola kiritilmaguncha karta koʻrinmaydi.
function defaultSocialConfig() {
  return SOCIAL_DEFAULTS.map((platform, index) => ({
    id: platform.id,
    name: platform.name,
    url: "",
    description: "",
    action: platform.action,
    icon: platform.icon,
    bg: platform.bg,
    border: platform.border,
    text: platform.text,
    iconColor: platform.iconColor,
    enabled: false,
    order: index + 1,
    custom: false,
  }));
}

const SOCIAL_ICON_KEYS = Object.keys(SOCIAL_ICONS);

/* ---------- 2. Maʼlumotni tekshirish ---------- */

// Saqlangan maʼlumotni xavfsiz koʻrinishga keltiradi.
// Bu funksiya notoʻgʻri rang, nomaʼlum belgi yoki notoʻgʻri havolani tuzatadi;
// shu sababli sayt eski yoki buzilgan sozlama bilan ham ishlaydi.
function normalizeSocialConfig(raw) {
  const source = Array.isArray(raw) ? raw : raw && Array.isArray(raw.platforms) ? raw.platforms : [];
  const seen = new Set();
  const result = [];

  source.forEach((item, index) => {
    if (!item || typeof item !== "object") return;
    const id = String(item.id || "").trim().toLowerCase().replace(/[^a-z0-9-]+/g, "-");
    if (!id || seen.has(id)) return; // Bir xil nomli ikki platforma boʻlmasin.
    seen.add(id);

    const base = SOCIAL_DEFAULTS.find((platform) => platform.id === id);
    const fallback = base || SOCIAL_DEFAULTS[0];
    const order = Number(item.order);

    result.push({
      id,
      name: String(item.name || (base ? base.name : id)).trim(),
      url: safeUrl(item.url),
      description: String(item.description || "").trim(),
      action: String(item.action || fallback.action || "").trim(),
      icon: SOCIAL_ICONS[item.icon] ? String(item.icon) : base ? base.icon : "link",
      bg: normalizeHex(item.bg) || fallback.bg,
      border: normalizeHex(item.border) || fallback.border,
      text: normalizeHex(item.text) || fallback.text,
      iconColor: normalizeHex(item.iconColor) || fallback.iconColor,
      enabled: item.enabled === true,
      order: Number.isFinite(order) && order > 0 ? order : index + 1,
      custom: !base,
    });
  });

  // Standart platformalardan biri fayldan tushib qolgan boʻlsa, uni qaytaramiz.
  // Bu admin panelda "yoʻqolgan" platformani tiklash imkonini beradi.
  SOCIAL_DEFAULTS.forEach((platform, index) => {
    if (seen.has(platform.id)) return;
    const restored = defaultSocialConfig()[index];
    result.push(restored);
  });

  return result.sort((a, b) => a.order - b.order || a.name.localeCompare(b.name));
}

/* ---------- 3. Kartochka chizish ---------- */

// Platforma belgisini (logotipini) SVG koʻrinishida qaytaradi.
function socialIconMarkup(platform) {
  const path = SOCIAL_ICONS[platform.icon] || SOCIAL_ICON_FALLBACK;
  return `<svg viewBox="0 0 24 24" width="26" height="26" aria-hidden="true" focusable="false"><path fill="currentColor" d="${path}"/></svg>`;
}

// Bitta katta kartochkani chizadi. Havolasi yoʻq platforma uchun boʻsh matn qaytadi.
function socialCardMarkup(platform) {
  const href = safeUrl(platform.url);
  if (!href) return "";
  const label = `${platform.name}${platform.action ? " — " + platform.action : ""}`;
  return `<a class="soc-card" href="${esc(href)}" target="_blank" rel="noopener noreferrer"
    aria-label="${esc(label + " (yangi oynada oçiladi)")}"
    style="--s-bg:${esc(platform.bg)};--s-bd:${esc(platform.border)};--s-tx:${esc(platform.text)};--s-ic:${esc(platform.iconColor)}">
    <span class="soc-ic" aria-hidden="true">${socialIconMarkup(platform)}</span>
    <span class="soc-body">
      <span class="soc-name">${esc(platform.name)}</span>
      ${platform.description ? `<span class="soc-desc">${esc(platform.description)}</span>` : ""}
    </span>
    ${platform.action ? `<span class="soc-act">${esc(platform.action)}<svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><path d="M7 17L17 7M9 7h8v8" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg></span>` : ""}
  </a>`;
}

// "Men haqimda" sahifasi uchun kartochka. Bu kartochka tashqi saytga emas,
// bosh sahifadagi ijtimoiy tarmoqlar qatoriga olib boradi.
function socialJumpMarkup(platform) {
  return `<a class="soc-card" href="/#ijtimoiy"
    aria-label="${esc(platform.name + " — boş sahifadagi ijtimoiy tarmoqlar qatoriga ötiş")}"
    style="--s-bg:${esc(platform.bg)};--s-bd:${esc(platform.border)};--s-tx:${esc(platform.text)};--s-ic:${esc(platform.iconColor)}">
    <span class="soc-ic" aria-hidden="true">${socialIconMarkup(platform)}</span>
    <span class="soc-body">
      <span class="soc-name">${esc(platform.name)}</span>
      ${platform.description ? `<span class="soc-desc">${esc(platform.description)}</span>` : ""}
    </span>
    <span class="soc-act">Boş sahifa<svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><path d="M7 17L17 7M9 7h8v8" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg></span>
  </a>`;
}

// Faqat koʻrinadigan platformalar: yoqilgan va havolasi toʻgʻri boʻlganlar.
function visiblePlatforms(config) {
  return normalizeSocialConfig(config).filter((platform) => platform.enabled && safeUrl(platform.url));
}

const Social = {
  // Saytning asosiy qismlarida koʻrsatiladigan katta kartochkalar boʻlimi.
  section(config, options = {}) {
    const platforms = visiblePlatforms(config);
    if (!platforms.length) return ""; // Havola kiritilmagan boʻlsa, boʻlim umuman chiqmaydi.
    const title = options.title || "Ijtimoiy tarmoqlar";
    const subtitle = options.subtitle || "Yangi yozuvlar va suhbatlar uçun sahifalarim.";
    // options.jump — kartochkalar bosh sahifadagi qatorga olib boradi.
    const draw = options.jump ? socialJumpMarkup : socialCardMarkup;
    return `<section class="wrap s" id="ijtimoiy">
      <div class="sh rv"><h2><span class="hl">${esc(title)}</span></h2><p>${esc(subtitle)}</p></div>
      <div class="soc-grid rv">${platforms.map(draw).join("")}</div>
    </section>`;
  },

  // Footer uchun ixcham koʻrinish: faqat belgilar.
  footer(config) {
    const platforms = visiblePlatforms(config);
    if (!platforms.length) return "";
    return `<div class="soc-mini">${platforms
      .map(
        (platform) => `<a href="${esc(safeUrl(platform.url))}" target="_blank" rel="noopener noreferrer"
          aria-label="${esc(platform.name + " (yangi oynada oçiladi)")}"
          style="--s-ic:${esc(platform.iconColor)};--s-bd:${esc(platform.border)};--s-bg:${esc(platform.bg)}">${socialIconMarkup(platform)}</a>`
      )
      .join("")}</div>`;
  },

  visible: visiblePlatforms,
  card: socialCardMarkup,
  jumpCard: socialJumpMarkup,
  icon: socialIconMarkup,
  defaults: defaultSocialConfig,
  normalize: normalizeSocialConfig,
};
