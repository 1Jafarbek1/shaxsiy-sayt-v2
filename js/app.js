/* app.js: ochiq (ommaviy) saytning asosiy kodi.
   Vazifasi: content/ papkasidagi maʼlumotlarni oʻqish va sahifalarni chizish.
   Manzillar: /, /maqolalar, /sherlar, /xotira, /kitoblar, /yutuqlar, /faollik,
   /maqolalar/<yozuv-nomi>, /yutuqlar/<yutuq-nomi>, /faollik/<yozuv-nomi>,
   /haqimda, /qidiruv.

   Eslatma: eski /arxiv havolalari avtomatik /xotira manziliga oʻtkaziladi.

   Kod qismlarga boʻlingan:
   1) umumiy belgilar va kichik funksiyalar;
   2) sahifa qismlari (bosh sahifa, roʻyxat, yozuv, men haqimda, qidiruv);
   3) "Yutuqlar" va "Ijtimoiy faollik" sahifalari;
   4) manzil (routing) va sahifa sarlavhasi (SEO);
   5) hodisalarni ulash (tugmalar, filtrlar, qidiruv). */

/* ---------- 1. Umumiy qiymatlar va kichik funksiyalar ---------- */

let cfg = { ...DEF };        // sayt sozlamalari (content/site.json)
let posts = [];             // barcha yozuvlar (content/posts.json)
let achievements = [];      // yutuqlar (content/achievements.json)
let activity = [];          // ijtimoiy faollik yozuvlari (content/activity.json)
let social = [];            // ijtimoiy tarmoqlar (content/social.json)
let ready = false;          // maʼlumot yuklandimi
let failed = false;         // yuklashda xato boʻldimi
let shown = 9;              // roʻyxatda hozir koʻrsatilgan kartochkalar soni
let cat = "";               // tanlangan kategoriya (filtr)

const ARR = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 17L17 7M9 7h8v8" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
const STAR = '<svg viewBox="-40 -40 80 80" aria-hidden="true"><path fill="currentColor" d="M0-34C4-10 10-4 34 0C10 4 4 10 0 34C-4 10-10 4-34 0C-10-4-4-10 0-34Z"/></svg>';

// Har bir boʻlim uchun katta belgi (boʻlimlar kartochkalarida ishlatiladi).
const IC = {
  maqola: '<svg class="ic" viewBox="0 0 80 72" aria-hidden="true"><rect x="16" y="6" width="48" height="60" rx="7"/><path d="M28 24h24M28 36h24M28 48h14"/></svg>',
  sher: '<svg class="ic" viewBox="0 0 80 72" aria-hidden="true"><path d="M18 46c0-14 6-22 18-26M46 46c0-14 6-22 18-26"/><circle cx="20" cy="50" r="6"/><circle cx="48" cy="50" r="6"/></svg>',
  arxiv: '<svg class="ic" viewBox="0 0 80 72" aria-hidden="true"><rect x="10" y="22" width="60" height="42" rx="7"/><path d="M10 36h60M32 48h16M18 12h44"/></svg>',
  kitob: '<svg class="ic" viewBox="0 0 80 72" aria-hidden="true"><path d="M10 14h24c4 0 6 2 6 6v42c0-4-2-6-6-6H10zM70 14H46c-4 0-6 2-6 6v42c0-4 2-6 6-6h24z"/></svg>',
  yutuq: '<svg class="ic" viewBox="0 0 80 72" aria-hidden="true"><path d="M30 8h20v16a10 10 0 0 1-20 0z"/><path d="M30 12h-9a9 9 0 0 0 9 11M50 12h9a9 9 0 0 1-9 11M40 34v12M31 58h18M36 58c0-7 1-12 4-12s4 5 4 12"/></svg>',
  faollik: '<svg class="ic" viewBox="0 0 80 72" aria-hidden="true"><circle cx="28" cy="22" r="10"/><circle cx="56" cy="27" r="8"/><path d="M8 60c0-12 9-20 20-20s20 8 20 20"/><path d="M50 44c10 0 18 7 18 16"/></svg>',
};

const LOADER = '<div class="ld" role="status" aria-live="polite"><svg class="spin" viewBox="-40 -40 80 80" width="56" height="56" aria-hidden="true"><path fill="currentColor" d="M0-34C4-10 10-4 34 0C10 4 4 10 0 34C-4 10-10 4-34 0C-10-4-4-10 0-34Z"/></svg><p>Yuklanmoqda…</p><p class="ld2" hidden>Internet sekin ishlayapti. Biroz kuting…</p><span class="lbar"><i></i></span></div>';

// Bosh sahifadagi rasm (SVG): gap pufagi, yulduzlar va orbitalar.
const IL = `<svg class="il" viewBox="0 0 520 440" role="img" aria-label="Gap pufagi, yulduzlar va orbitalar tasviri"><ellipse class="o" cx="260" cy="225" rx="235" ry="82" transform="rotate(-20 260 225)"/><ellipse class="o" cx="260" cy="225" rx="215" ry="70" transform="rotate(22 260 225)"/><rect class="l" x="150" y="105" width="230" height="195" rx="46"/><polygon points="196,356 216,296 268,296" fill="var(--acc)"/><path class="o" style="stroke-width:3" d="M216 298L196 356L268 298"/><text class="q" x="206" y="258">“</text>
<g transform="translate(408 86) scale(0.9)"><path class="k tw" d="M0-34C4-10 10-4 34 0C10 4 4 10 0 34C-4 10-10 4-34 0C-10-4-4-10 0-34Z"/></g>
<g transform="translate(100 312) scale(0.8)"><path class="l tw" d="M0-34C4-10 10-4 34 0C10 4 4 10 0 34C-4 10-10 4-34 0C-10-4-4-10 0-34Z"/></g>
<g transform="translate(446 334) scale(0.5)"><path class="k tw" d="M0-34C4-10 10-4 34 0C10 4 4 10 0 34C-4 10-10 4-34 0C-10-4-4-10 0-34Z"/></g>
<circle class="k" cx="118" cy="120" r="12"/><circle class="k" cx="436" cy="226" r="8"/></svg>`;

// Koʻrinadigan yozuvlar: qoralamalar chiqmaydi, eng yangisi birinchi turadi.
const visiblePosts = () =>
  posts.filter((post) => post && !post.draft).sort((a, b) => (b.date || "").localeCompare(a.date || "") || String(b.id).localeCompare(String(a.id)));

// Boʻlimdagi yozuvlar soni.
const countOf = (key) => visiblePosts().filter((post) => post.type === key).length;

// Yozuv manzili va qisqa maʼlumot qatori.
const urlFor = (post) => `/${TYPES[post.type].sec}/${encodeURIComponent(post.id)}`;

// Qisqa maʼlumot qatori. Boʻlim nomi bilan kategoriya bir xil boʻlsa,
// takrorlanmasligi uchun faqat bittasi yoziladi (masalan "Xotira, Xotira" emas).
function metaOf(post) {
  const typeName = TYPES[post.type] ? TYPES[post.type].one : "";
  const category = post.category && post.category !== typeName ? post.category : "";
  return [typeName, category, post.author, post.status, fmt(post.date)].filter(Boolean).join(", ");
}

// Yozuv kartochkasi (roʻyxatlar va qidiruv natijalari uchun).
function postCard(post) {
  const cover = safeUrl(post.cover, { local: true });
  return `<a class="pc rv" href="${urlFor(post)}" data-c="${esc(post.category || "")}">
    ${cover ? `<img src="${esc(cover)}" alt="${esc(post.title)}" width="640" height="400" loading="lazy" decoding="async">` : ""}
    <span class="pc-in">
      <span class="pm">${esc(metaOf(post))}</span>
      <span class="pt">${esc(post.title)}</span>
      <span class="pe">${esc(snip(post))}</span>
      <span class="go"><i>${ARR}</i>Oʻqish</span>
    </span>
  </a>`;
}

// Boʻlim sarlavhasi.
const sectionHead = (title, description) =>
  `<div class="sh rv"><h2><span class="hl">${esc(title)}</span></h2>${description ? `<p>${esc(description)}</p>` : ""}</div>`;

// Oddiy eslatma qutisi.
const note = (text) => `<div class="note">${esc(text)}</div>`;

/* ---------- 2. Sayt sahifalari ---------- */

// Bosh sahifa.
function homePage() {
  const all = visiblePosts();
  const featured = all.filter((post) => post.featured).slice(0, 3);
  const top = featured.length ? featured : all.slice(0, 3);
  const poem = all.find((post) => post.type === "sher" && post.featured) || all.find((post) => post.type === "sher");
  const cardStyles = ["lime", "", "dark", "lilac"];
  const latestAchievements = publishedAchievements().slice(0, 3);
  const latestActivity = publishedActivity().slice(0, 3);

  const portrait = `<section class="wrap hero"><div>
      <h1>${esc(cfg.author)}</h1>
      <p class="q">${esc(cfg.tagline)}</p>
      <p class="in">${esc(cfg.intro)}</p>
      <p class="acts"><a class="btn" href="/maqolalar">Maqolalarni oʻqish</a><a class="btn ghost" href="/haqimda">Men haqimda</a></p>
    </div><div>${IL}</div></section>`;

  // Yozuvlar soni: toʻrtta yozuv boʻlimi hamda "Ijtimoiy faollik" va "Yutuqlar"
  // bitta qatorda koʻrsatiladi. Har bir son oʻz boʻlimiga havola boʻladi.
  const stats = `<section class="wrap stats rv" aria-label="Yozuvlar va natijalar soni">${Object.entries(TYPES)
    .map(([key, type]) => `<a href="/${type.sec}"><b>${countOf(key)}</b><span>${esc(type.label)}</span></a>`)
    .join("")}<a href="/faollik"><b>${publishedActivity().length}</b><span>Ijtimoiy faollik</span></a><a href="/yutuqlar"><b>${publishedAchievements().length}</b><span>Yutuqlar</span></a></section>`;

  // Boʻlimlar qatori: toʻrtta yozuv boʻlimi, "Ijtimoiy faollik" va "Yutuqlar".
  // Hammasi bir xil oʻlchamdagi qutilar: qatorlar va ustunlar bir tekis turadi.
  const sections = `<section class="wrap s">${sectionHead("Boʻlimlar", "Yozganlarim, faoliyatim va yutuqlarim mavzu boʻyicha shu yerda jamlangan.")}
    <div class="sg">${Object.entries(TYPES)
      .map(([key, type], index) => `<a class="sc ${cardStyles[index] || ""} rv" href="/${type.sec}">
        <span class="lb">${esc(type.label)}</span><span class="sd">${esc(type.hint)}</span>
        <span class="sn">${countOf(key)} ta yozuv</span>
        <span class="sf"><span class="go"><i>${ARR}</i>Koʻrish</span>${IC[key]}</span></a>`)
      .join("")}
      <a class="sc rv" href="/faollik">
        <span class="lb">Ijtimoiy faollik</span>
        <span class="sd">Tadbirlar, uchrashuvlar, suhbatlar va jamoaviy tashabbuslar</span>
        <span class="sn">${publishedActivity().length} ta yozuv</span>
        <span class="sf"><span class="go"><i>${ARR}</i>Koʻrish</span>${IC.faollik}</span></a>
      <a class="sc dark rv" href="/yutuqlar">
        <span class="lb">Yutuqlar</span>
        <span class="sd">Sertifikatlar, mukofotlar va erishilgan natijalar</span>
        <span class="sn">${publishedAchievements().length} ta yutuq</span>
        <span class="sf"><span class="go"><i>${ARR}</i>Koʻrish</span>${IC.yutuq}</span></a>
    </div></section>`;

  const postsBlock = `<section class="wrap s">${sectionHead(featured.length ? "Tanlangan yozuvlar" : "Yangi yozuvlar", featured.length ? "Qalbimga yaqin yozuvlar." : "Yaqinda yozilganlar.")}
    ${top.length
      ? `<div class="dk rv"><div class="dp">${top
          .map((post) => `<a class="dc" href="${urlFor(post)}"><span class="d">${esc(metaOf(post))}</span><b>${esc(post.title)}</b><span class="s">${esc(snip(post))}</span><span class="go"><i>${ARR}</i>Oʻqish</span></a>`)
          .join("")}</div></div>`
      : note("Hozircha yozuv yoʻq.")}</section>`;

  const poemBlock = poem
    ? `<section class="wrap s"><div class="poem rv"><div><span class="lb" style="background:#fff">Tanlangan sheʼr</span>
        <p class="t">${esc(poem.title)}</p><a class="go" href="${urlFor(poem)}"><i>${ARR}</i>Sheʼrni oʻqish</a></div>
        <blockquote>${esc(String(poem.body).split("\n").slice(0, 6).join("\n"))}</blockquote></div></section>`
    : "";

  const aboutBlock = `<section class="wrap s"><div class="ab rv"><h2><span class="hl">Men haqimda</span></h2>
    <div><p>${esc(cfg.bio)}</p><a class="btn" href="/haqimda">Toʻliq oʻqish</a></div></div></section>`;

  // "Ijtimoiy faollik" va "Yutuqlar" dan qisqa koʻrinish (faqat yozuv boʻlsa).
  const activityBlock = latestActivity.length
    ? `<section class="wrap s">${sectionHead("Ijtimoiy faollik", "Tadbirlar, uchrashuvlar va jamoaviy tashabbuslar.")}
        <div class="ach-grid">${latestActivity.map((item) => entryCard(item, actUrl(item))).join("")}</div>
        <p class="mid"><a class="btn ghost" href="/faollik">Barchasini koʻrish</a></p></section>`
    : "";

  const achievementsBlock = latestAchievements.length
    ? `<section class="wrap s">${sectionHead("Yutuqlar", "Soʻnggi sertifikatlar, mukofotlar va natijalar.")}
        <div class="ach-grid">${latestAchievements.map((item) => entryCard(item, achUrl(item))).join("")}</div>
        <p class="mid"><a class="btn ghost" href="/yutuqlar">Barchasini koʻrish</a></p></section>`
    : "";

  // Eski "Telegram kanal" bloki oʻrniga endi ijtimoiy tarmoqlar kartochkalari chiqadi.
  const socialBlock = Social.section(social, {
    title: "Ijtimoiy tarmoqlar",
    subtitle: "Yangi yozuvlar va suhbatlar uchun sahifalarim.",
  });

  return portrait + stats + sections + postsBlock + poemBlock + aboutBlock + activityBlock + achievementsBlock + socialBlock;
}

// Boʻlim roʻyxati (/maqolalar, /sherlar, ...).
function listPage(sec) {
  const key = SEC[sec];
  const type = TYPES[key];
  const items = visiblePosts().filter((post) => post.type === key);
  const categories = [...new Set(items.map((post) => post.category).filter(Boolean))];

  const filters = categories.length > 1
    ? `<div class="chips" role="group" aria-label="Kategoriya boʻyicha saralash">
        <button type="button" data-c="" aria-pressed="true">Hammasi</button>
        ${categories.map((category) => `<button type="button" data-c="${esc(category)}" aria-pressed="false">${esc(category)}</button>`).join("")}
      </div>`
    : "";

  const grid = items.length
    ? `<div class="pgrid">${items.map(postCard).join("")}</div><p class="mid"><button class="btn ghost" id="more" type="button" hidden>Koʻproq koʻrsatish</button></p>`
    : note("Bu boʻlimda hozircha yozuv yoʻq.");

  return `<div class="wrap pg"><div class="ph"><h1><span class="hl">${esc(type.label)}</span></h1><p>${esc(type.hint)}</p></div>${filters}${grid}</div>`;
}

// Bitta yozuv sahifasi.
function postPage(sec, id) {
  const all = visiblePosts();
  const post = all.find((item) => item.id === id && TYPES[item.type].sec === sec);
  if (!post) return null;

  const sameType = all.filter((item) => item.type === post.type);
  const index = sameType.indexOf(post);
  const older = sameType[index + 1];
  const newer = sameType[index - 1];
  const type = TYPES[post.type];

  // Oʻxshash yozuvlar: bir xil kategoriya yoki umumiy teglar boʻyicha.
  const score = (item) =>
    (item.category && item.category === post.category ? 1 : 0) +
    (item.tags || []).filter((tag) => (post.tags || []).includes(tag)).length;
  const related = sameType.filter((item) => item !== post && score(item) > 0).sort((a, b) => score(b) - score(a)).slice(0, 3);

  const chips = [
    `<span class="hl">${esc(type.one)}</span>`,
    post.category && post.category !== type.one ? post.category : "",
    post.author,
    post.status,
    fmt(post.date),
    post.type === "maqola" ? rtime(post.body) + " oʻqiladi" : "",
  ]
    .filter(Boolean)
    .map((value) => (String(value).startsWith("<") ? value : `<span>${esc(value)}</span>`))
    .join("");

  const cover = safeUrl(post.cover, { local: true });
  const pager = older || newer
    ? `<nav class="pager" aria-label="Boshqa yozuvlar">
        ${older ? `<a href="${urlFor(older)}"><span>Oldingisi</span><b>${esc(older.title)}</b></a>` : "<span></span>"}
        ${newer ? `<a class="r" href="${urlFor(newer)}"><span>Keyingisi</span><b>${esc(newer.title)}</b></a>` : "<span></span>"}
      </nav>`
    : "";

  const relatedBlock = related.length
    ? `<section class="rel"><h2>Oʻxshash yozuvlar</h2><div class="pgrid">${related.map(postCard).join("")}</div></section>`
    : "";

  return {
    post,
    html: `<div class="wrap pg"><article class="art ${esc(post.type)}">
      <nav class="crumb" aria-label="Joylashuv"><a href="/">Bosh sahifa</a><span>/</span><a href="/${type.sec}">${esc(type.label)}</a></nav>
      <div class="mt">${chips}</div>
      <h1>${esc(post.title)}</h1>
      ${cover ? `<img class="cover" src="${esc(cover)}" alt="${esc(post.title)}" width="1200" height="750">` : ""}
      <div class="prose">${md(post.body)}</div>
      ${(post.tags || []).length ? `<ul class="tags">${post.tags.map((tag) => `<li><a href="/qidiruv?q=${encodeURIComponent(tag)}">#${esc(tag)}</a></li>`).join("")}</ul>` : ""}
      <p style="margin-top:2rem"><button class="btn ghost sm" id="cp" type="button"><span>Havolani nusxalash</span></button></p>
    </article>${pager}${relatedBlock}</div>`,
  };
}

// "Men haqimda" sahifasi.
function aboutPage() {
  return `<div class="wrap pg"><div class="ph"><h1><span class="hl">Men haqimda</span></h1></div>
    <div class="prose ab-body">${md(cfg.about)}</div></div>` +
    // Kartochkalar bosh sahifadagi ijtimoiy tarmoqlar qatoriga olib boradi.
    Social.section(social, { title: "Ijtimoiy tarmoqlar", subtitle: "Tanlagan tarmogʻingiz bosh sahifadagi qatorda ochiladi.", jump: true });
}

// Qidiruv sahifasi (natijalarni js pastdagi wire() chizadi).
const searchPage = () => `<div class="wrap pg"><div class="ph"><h1><span class="hl">Qidirish</span></h1><p>Maqola, sheʼr, kitob, xotira, ijtimoiy faollik va yutuqlar ichidan qidirish.</p></div>
  <div class="sbx"><label class="sr" for="q">Qidiruv soʻzi</label><input id="q" type="search" placeholder="Sarlavha, matn yoki teg boʻyicha" autocomplete="off"><button class="btn ghost" id="qc" type="button" hidden>Tozalash</button></div>
  <p style="color:var(--mu)" id="qs" aria-live="polite">Qidirish uchun soʻz yozing. Lotin va kirill alifbosida yozish mumkin.</p>
  <div class="pgrid" id="qr"></div></div>`;

/* ---------- 3. Yutuqlar va ijtimoiy faollik ---------- */

// Ommaviy sahifada faqat "published" (eʼlon qilingan) yozuvlar koʻrinadi.
// Kategoriyalar roʻyxati (ACH_CATS, ACT_CATS) js/common.js faylida — panel ham shuni ishlatadi.
function publishedEntries(list) {
  const published = (Array.isArray(list) ? list : []).filter((item) => item && item.status === "published");
  return [...published].sort((a, b) => {
    const orderA = Number(a.order) || 0;
    const orderB = Number(b.order) || 0;
    if (orderA && orderB && orderA !== orderB) return orderA - orderB;
    if (orderA && !orderB) return -1;
    if (!orderA && orderB) return 1;
    return (b.date || "").localeCompare(a.date || "") || String(a.title).localeCompare(String(b.title));
  });
}

const publishedAchievements = () => publishedEntries(achievements);
const publishedActivity = () => publishedEntries(activity);

const achUrl = (item) => `/yutuqlar/${encodeURIComponent(item.id)}`;
const actUrl = (item) => `/faollik/${encodeURIComponent(item.id)}`;
const achCover = (item) => (Array.isArray(item.images) && item.images.length ? safeUrl(item.images[0].src, { local: true }) : "");

// Yutuq yoki ijtimoiy faollik kartochkasi.
function entryCard(item, href) {
  const cover = achCover(item);
  return `<a class="ach-card rv" href="${href}" data-c="${esc(item.category || "")}">
    ${cover
      ? `<img class="ach-img" src="${esc(cover)}" alt="${esc((item.images[0].alt || item.title))}" width="640" height="400" loading="lazy" decoding="async">`
      : `<span class="ach-img ach-empty" aria-hidden="true">${STAR}</span>`}
    <span class="ach-in">
      <span class="ach-top">${item.category ? `<span class="ach-cat">${esc(item.category)}</span>` : ""}<span class="ach-date">${esc(fmt(item.date))}</span></span>
      <span class="ach-title">${esc(item.title)}</span>
      ${item.organization ? `<span class="ach-org">${esc(item.organization)}</span>` : ""}
      ${item.summary ? `<span class="ach-sum">${esc(item.summary)}</span>` : ""}
      <span class="go"><i>${ARR}</i>Batafsil</span>
    </span>
  </a>`;
}

const achievementCard = (item) => entryCard(item, achUrl(item));
const activityCard = (item) => entryCard(item, actUrl(item));

// Roʻyxat sahifasi (/yutuqlar yoki /faollik).
function entriesPage(items, options) {
  const categories = [...new Set(items.map((item) => item.category).filter(Boolean))];
  const filters = categories.length > 1
    ? `<div class="chips" role="group" aria-label="Kategoriya boʻyicha saralash">
        <button type="button" data-c="" aria-pressed="true">Hammasi</button>
        ${categories.map((category) => `<button type="button" data-c="${esc(category)}" aria-pressed="false">${esc(category)}</button>`).join("")}
      </div>`
    : "";

  return `<div class="wrap pg">
    <div class="ph"><h1><span class="hl">${esc(options.title)}</span></h1><p>${esc(options.lead)}</p></div>
    ${filters}
    ${items.length ? `<div class="ach-grid">${items.map((item) => entryCard(item, options.url(item))).join("")}</div>` : note(options.empty)}
  </div>`;
}

// /yutuqlar — barcha eʼlon qilingan yutuqlar roʻyxati.
const achievementsPage = () => entriesPage(publishedAchievements(), {
  title: "Yutuqlar",
  lead: "Sertifikatlar, mukofotlar, diplomlar va erishilgan natijalar.",
  url: achUrl,
  empty: "Hozircha yutuqlar qoʻshilmagan. Yozish panelidan yangi yutuq qoʻshishingiz mumkin.",
});

// /faollik — ijtimoiy faollik yozuvlari roʻyxati.
const activityPage = () => entriesPage(publishedActivity(), {
  title: "Ijtimoiy faollik",
  lead: "Tadbirlar, uchrashuvlar, suhbatlar va jamoaviy tashabbuslar.",
  url: actUrl,
  empty: "Hozircha yozuv qoʻshilmagan. Yozish panelidan tadbir yoki uchrashuv haqida yozishingiz mumkin.",
});

// /yutuqlar/<id> yoki /faollik/<id> — bitta yozuv sahifasi (rasmlar galereyasi bilan).
function entryPage(id, kind) {
  const config = kind === "faollik"
    ? { items: publishedActivity(), base: "/faollik", label: "Ijtimoiy faollik", list: "Barcha yozuvlar" }
    : { items: publishedAchievements(), base: "/yutuqlar", label: "Yutuqlar", list: "Barcha yutuqlar" };
  const items = config.items;
  const item = items.find((entry) => entry.id === id);
  if (!item) return null;
  const entryUrl = (entry) => `${config.base}/${encodeURIComponent(entry.id)}`;

  const images = (Array.isArray(item.images) ? item.images : [])
    .map((image) => ({ src: safeUrl(image && image.src, { local: true }), caption: (image && image.caption) || "", alt: (image && image.alt) || item.title }))
    .filter((image) => image.src);

  const cover = images[0];
  const gallery = images.slice(1);
  const index = items.indexOf(item);
  const newer = items[index - 1];
  const older = items[index + 1];
  const external = safeUrl(item.url);

  const info = [
    ["Sana", fmt(item.date)],
    ["Kategoriya", item.category],
    ["Tashkilot", item.organization],
    ["Joy", item.location],
  ].filter(([, value]) => value);

  return {
    item,
    html: `<div class="wrap pg"><article class="art ach-detail">
      <nav class="crumb" aria-label="Joylashuv"><a href="/">Bosh sahifa</a><span>/</span><a href="${config.base}">${esc(config.label)}</a></nav>
      <div class="mt">${item.category ? `<span class="hl">${esc(item.category)}</span>` : ""}${fmt(item.date) ? `<span>${esc(fmt(item.date))}</span>` : ""}</div>
      <h1>${esc(item.title)}</h1>
      ${cover ? `<img class="cover" src="${esc(cover.src)}" alt="${esc(cover.alt)}" width="1200" height="750">${cover.caption ? `<p class="fig-cap">${esc(cover.caption)}</p>` : ""}` : ""}
      ${info.length ? `<dl class="ach-info">${info.map(([label, value]) => `<div><dt>${esc(label)}</dt><dd>${esc(value)}</dd></div>`).join("")}</dl>` : ""}
      ${item.summary ? `<p class="ach-lead">${esc(item.summary)}</p>` : ""}
      ${item.body ? `<div class="prose">${md(item.body)}</div>` : ""}
      ${external ? `<p><a class="btn" href="${esc(external)}" rel="noopener noreferrer" target="_blank">Havolani ochish${ARR}</a></p>` : ""}
      ${gallery.length
        ? `<section class="ach-gallery" aria-label="Qoʻshimcha rasmlar"><h2>Rasmlar</h2><div class="ach-gal-grid">${gallery
            .map((image) => `<figure><img src="${esc(image.src)}" alt="${esc(image.alt)}" loading="lazy" decoding="async" width="800" height="600"><figcaption>${esc(image.caption)}</figcaption></figure>`)
            .join("")}</div></section>`
        : ""}
      <p class="mid"><a class="btn ghost" href="${config.base}">${esc(config.list)}</a></p>
    </article>
    ${older || newer
      ? `<nav class="pager" aria-label="Boshqa yozuvlar">${older ? `<a href="${entryUrl(older)}"><span>Oldingisi</span><b>${esc(older.title)}</b></a>` : "<span></span>"}${newer ? `<a class="r" href="${entryUrl(newer)}"><span>Keyingisi</span><b>${esc(newer.title)}</b></a>` : "<span></span>"}</nav>`
      : ""}</div>`,
  };
}

// Manzil topilmadi.
const notFoundPage = () => `<div class="wrap pg"><div class="ph"><h1><span class="hl">Sahifa topilmadi</span></h1><p>Bunday manzil yoʻq yoki yozuv oʻchirilgan.</p></div><p><a class="btn" href="/">Bosh sahifaga qaytish</a></p></div>`;

/* ---------- 4. Manzil (routing) va sahifa maʼlumotlari ---------- */

const ROUTES = new Set([...Object.values(TYPES).map((type) => type.sec), "haqimda", "qidiruv", "yutuqlar", "faollik", "arxiv"]);

// Eski manzil nomlari. "Arxiv" boʻlimi endi "Xotira" deb ataladi, lekin eski
// havolalar (/arxiv/...) buzilmasligi uchun ular yangi manzilga oʻtkaziladi.
const ALIAS = { arxiv: "xotira" };

// Hozirgi manzil boʻlaklari: "/maqolalar/abc" -> ["maqolalar", "abc"].
function segments() {
  const parts = location.pathname.split("/").filter(Boolean).map((part) => decodeURIComponent(part));
  const alias = parts[0] && ALIAS[parts[0]];
  if (alias) {
    const rest = parts.slice(1).map((part) => "/" + encodeURIComponent(part)).join("");
    history.replaceState(null, "", "/" + alias + rest + location.search);
    parts[0] = alias;
  }
  return parts;
}

// Eski "#/maqolalar" havolalarini yangi "/maqolalar" manziliga oʻtkazadi.
// Bu sayt avvalgi havolalari va qidiruv natijalari buzilmasligi uchun kerak.
function migrateHashLinks() {
  if (!location.hash.startsWith("#/")) return;
  const target = location.hash.slice(1);
  history.replaceState(null, "", target || "/");
}

// Sayt nomi va manzil (canonical) uchun asos.
function siteBase() {
  const configured = safeUrl(cfg.url);
  const base = configured || location.origin;
  return base.replace(/\/+$/, "");
}

// <head> ichidagi meta teglarni sahifaga mos yangilaydi.
function updateHead(info) {
  const base = siteBase();
  const url = base + (info.path || "/");
  const image = base + (info.image || "/images/og-cover.jpg");
  const title = info.title;
  const description = info.description || cfg.tagline || "";

  document.title = title;

  const setMeta = (selector, attribute, value) => {
    const element = document.querySelector(selector);
    if (element) element.setAttribute(attribute, value);
  };
  setMeta('meta[name="description"]', "content", description);
  setMeta('link[rel="canonical"]', "href", url);
  setMeta('meta[property="og:title"]', "content", title);
  setMeta('meta[property="og:description"]', "content", description);
  setMeta('meta[property="og:url"]', "content", url);
  setMeta('meta[property="og:type"]', "content", info.type || "website");
  setMeta('meta[property="og:image"]', "content", image);
  setMeta('meta[name="twitter:title"]', "content", title);
  setMeta('meta[name="twitter:description"]', "content", description);
  setMeta('meta[name="twitter:image"]', "content", image);

  // Tuzilgan maʼlumot (JSON-LD). Faqat haqiqiy maʼlumotdan foydalanadi.
  const socialUrls = Social.visible(social).map((platform) => platform.url);
  let data;
  if (info.article) {
    data = {
      "@context": "https://schema.org",
      "@type": "Article",
      headline: info.article.title,
      datePublished: info.article.date || undefined,
      inLanguage: "uz",
      author: { "@type": "Person", name: cfg.author || cfg.name },
      image: image,
      mainEntityOfPage: url,
    };
  } else {
    data = {
      "@context": "https://schema.org",
      "@type": "WebSite",
      name: cfg.name,
      url: base + "/",
      inLanguage: "uz",
      author: { "@type": "Person", name: cfg.author || cfg.name, url: base + "/haqimda", sameAs: socialUrls },
    };
  }
  const script = $("#ld-json");
  if (script) script.textContent = JSON.stringify(data);
}

// Sahifani chizadi.
function render(first) {
  if (!ready) return;
  const parts = segments();
  let html;
  let head = { title: cfg.name, path: "/", image: "/images/og-cover.jpg" };

  if (failed) {
    html = `<div class="wrap pg">${note("Maʼlumotni yuklab boʻlmadi. Internetni tekshirib, qayta urinib koʻring. Agar faylni kompyuterdan ikki marta bosib ochgan boʻlsangiz, VS Codeʼdagi “Go Live” orqali oching.")}<p style="margin-top:1.4rem"><button class="btn" id="retry" type="button">Qayta urinish</button></p></div>`;
    head.title = "Xato | " + cfg.name;
  } else if (!parts.length) {
    html = homePage();
  } else if (parts.length === 1 && SEC[parts[0]]) {
    const type = TYPES[SEC[parts[0]]];
    html = listPage(parts[0]);
    head = { title: `${type.label} | ${cfg.name}`, description: type.hint, path: "/" + type.sec };
  } else if (parts.length === 1 && parts[0] === "yutuqlar") {
    html = achievementsPage();
    head = { title: `Yutuqlar | ${cfg.name}`, description: "Sertifikatlar, mukofotlar, diplomlar va erishilgan natijalar.", path: "/yutuqlar" };
  } else if (parts.length === 1 && parts[0] === "faollik") {
    html = activityPage();
    head = { title: `Ijtimoiy faollik | ${cfg.name}`, description: "Tadbirlar, uchrashuvlar, suhbatlar va jamoaviy tashabbuslar.", path: "/faollik" };
  } else if (parts.length === 1 && parts[0] === "haqimda") {
    html = aboutPage();
    head = { title: `Men haqimda | ${cfg.name}`, description: cfg.bio, path: "/haqimda" };
  } else if (parts.length === 1 && parts[0] === "qidiruv") {
    html = searchPage();
    head = { title: `Qidirish | ${cfg.name}`, description: "Sayt ichidan maqola, sheʼr, kitob, faollik va yutuqlarni qidirish.", path: "/qidiruv" };
  } else if (parts.length === 2 && SEC[parts[0]]) {
    const result = postPage(parts[0], parts[1]);
    if (result) {
      html = result.html;
      const cover = safeUrl(result.post.cover, { local: true });
      head = {
        title: `${result.post.title} | ${cfg.name}`,
        description: snip(result.post),
        path: urlFor(result.post),
        type: "article",
        image: cover ? "/" + cover.replace(/^\/+/, "") : undefined,
        article: result.post,
      };
    } else {
      html = notFoundPage();
      head.title = "Sahifa topilmadi | " + cfg.name;
    }
  } else if (parts.length === 2 && (parts[0] === "yutuqlar" || parts[0] === "faollik")) {
    const kind = parts[0] === "faollik" ? "faollik" : "yutuq";
    const result = entryPage(parts[1], kind);
    if (result) {
      html = result.html;
      const cover = achCover(result.item);
      head = {
        title: `${result.item.title} | ${cfg.name}`,
        description: result.item.summary || cfg.tagline,
        path: (kind === "faollik" ? actUrl(result.item) : achUrl(result.item)),
        image: cover ? "/" + cover.replace(/^\/+/, "") : undefined,
      };
    } else {
      html = notFoundPage();
      head.title = "Sahifa topilmadi | " + cfg.name;
    }
  } else {
    html = notFoundPage();
    head.title = "Sahifa topilmadi | " + cfg.name;
  }

  $("#app").innerHTML = html;
  $("#brand").textContent = cfg.name;
  $("#nv").innerHTML = navHtml(parts);
  $("#ft").innerHTML = footerHtml();
  updateHead(head);
  wire(parts);
  fx();
  fitFooterName();
  if (!first) {
    scrollTo({ top: 0, behavior: "instant" });
    $("#app").focus({ preventScroll: true });
    requestAnimationFrame(() => scrollToHash());
  } else if (location.hash && !location.hash.startsWith("#/")) {
    // Manzildagi #belgi boʻyicha ochiladi (masalan /#ijtimoiy).
    requestAnimationFrame(() => scrollToHash(false));
  } else {
    // Yangi kirishda sahifa doim eng tepadan ochiladi: sarlavha menyu ostida qolmaydi.
    scrollTo({ top: 0, behavior: "instant" });
  }
}

// Manzildagi #belgi boʻyicha sahifa ichidagi qismga oʻtadi (masalan /#ijtimoiy).
// Qisqa vaqt yorugʻ ramka koʻrsatiladi: foydalanuvchi qayerga kelganini biladi.
function scrollToHash(smooth = true) {
  const hash = decodeURIComponent(location.hash.replace(/^#\/?/, ""));
  if (!hash || hash.includes("/")) return false;
  const target = document.getElementById(hash);
  if (!target) return false;
  target.scrollIntoView({ behavior: smooth ? "smooth" : "instant", block: "start" });
  target.classList.remove("hit");
  void target.offsetWidth;
  target.classList.add("hit");
  setTimeout(() => target.classList.remove("hit"), 1600);
  return true;
}

// Footer sarlavhasidagi katta ismni mavjud kenglikka moslaydi. Telefonda matn
// oʻng tomonga chiqib ketmasligi uchun shrift kerak boʻlsa kichraytiriladi.
function fitFooterName() {
  const element = $("#ft .fw");
  if (!element) return;
  element.style.fontSize = "";
  const width = element.clientWidth;
  if (!width) return;
  let size = parseFloat(getComputedStyle(element).fontSize);
  if (!size) return;
  let guard = 0;
  while (element.scrollWidth > width + 1 && size > 14 && guard++ < 120) {
    size -= 1;
    element.style.fontSize = size + "px";
  }
}

// Asosiy menyu havolalari.
function navHtml(parts) {
  const current = (name) => (parts[0] === name ? ' aria-current="page"' : "");
  const links = Object.values(TYPES).map((type) => `<a href="/${type.sec}"${current(type.sec)}>${esc(type.label)}</a>`);
  links.push(`<a href="/faollik"${current("faollik")}>Ijtimoiy faollik</a>`);
  links.push(`<a href="/yutuqlar"${current("yutuqlar")}>Yutuqlar</a>`);
  links.push(`<a href="/haqimda"${current("haqimda")}>Men haqimda</a>`);
  // Tor ekranda qidiruv belgisi sarlavhaga sigʻmaydi, shuning uchun u menyu
  // ichida alohida havola boʻlib chiqadi (keng ekranda koʻrinmaydi).
  links.push(`<a class="mq" href="/qidiruv"${current("qidiruv")}><svg class="i" viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="M16.5 16.5L21 21"/></svg>Qidirish</a>`);
  return links.join("");
}

// Pastki qism (footer).
function footerHtml() {
  const latest = visiblePosts().slice(0, 3);
  const socialMini = Social.footer(social);
  // Ijtimoiy tarmoqlar footerda ixcham (faqat belgilar) koʻrinishida chiqadi.
  const contacts = socialMini + (cfg.email ? `<a class="ft-link" href="mailto:${esc(cfg.email)}" aria-label="Email orqali yozish"><svg class="i" viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="3"/><path d="M3.5 7.5L12 13l8.5-5.5"/></svg></a>` : "")
    + `<a class="ft-link" href="/qidiruv" aria-label="Qidirish"><svg class="i" viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="M16.5 16.5L21 21"/></svg></a>`;

  return `<div class="ft"><div class="fg">
    <div class="fa"><a class="brand" href="/">${STAR.replace("<svg", '<svg width="26" height="26"')}<span>${esc(cfg.name)}</span></a>
      <p>${esc(cfg.bio)}</p><div class="soc-links">${contacts}</div></div>
    <nav class="fb" aria-label="Pastki menyu"><h3>Boʻlimlar</h3><ul>
      ${Object.entries(TYPES).map(([key, type]) => `<li><a href="/${type.sec}">${esc(type.label)}<small>${countOf(key)}</small></a></li>`).join("")}
      <li><a href="/faollik">Ijtimoiy faollik<small>${publishedActivity().length}</small></a></li>
      <li><a href="/yutuqlar">Yutuqlar<small>${publishedAchievements().length}</small></a></li>
      <li><a href="/haqimda">Men haqimda</a></li>
    </ul></nav>
    <div class="fc"><h3>Yangi yozuvlar</h3>${latest.length ? `<ul>${latest.map((post) => `<li><a href="${urlFor(post)}">${esc(post.title)}</a></li>`).join("")}</ul>` : "<p>Hozircha yozuv yoʻq.</p>"}</div>
  </div>
  <div class="fw" aria-hidden="true">${esc(cfg.author)}</div>
  <div class="fl"><span>© ${new Date().getFullYear()} ${esc(cfg.author)}</span><span>Barcha huquqlar himoyalangan</span></div></div>`;
}

/* ---------- 5. Sahifa ichidagi tugmalar va effektlar ---------- */

// Ichki havolani JavaScript orqali ochadi (sahifa toʻliq qayta yuklanmaydi).
function navigate(path, replace = false) {
  // Ochiq sahifaga yana bosilsa, qayta chizmaymiz: faqat tepaga chiqamiz.
  const current = location.pathname + location.search;
  // Manzildagi #belgi (masalan /#ijtimoiy) sahifa ichidagi qismga olib boradi.
  const clean = path.split("#")[0];
  if (!replace && current === clean) {
    closeMenu();
    const hash = path.includes("#") ? path.slice(path.indexOf("#")) : "";
    if (hash) {
      history.replaceState(null, "", clean + hash);
      scrollToHash();
    } else {
      scrollTo({ top: 0, behavior: "smooth" });
    }
    return;
  }
  if (replace) history.replaceState(null, "", path);
  else history.pushState(null, "", path);
  closeMenu();
  swap();
}

// Sahifa almashinuvida yumshoq oʻtish effekti.
function swap() {
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return render();
  if (document.startViewTransition) {
    document.startViewTransition(() => render());
    return;
  }
  const app = $("#app");
  app.classList.add("out");
  setTimeout(() => {
    render();
    app.classList.remove("out");
    app.classList.add("in2");
    setTimeout(() => app.classList.remove("in2"), 600);
  }, 180);
}

// Tugmalar va filtrlar.
function wire(parts) {
  // Filtrlash va "koʻproq koʻrsatish" (hamma roʻyxat sahifalari uchun).
  // Diqqat: yutuqlar sahifasida "Koʻproq koʻrsatish" tugmasi yoʻq, lekin
  // kategoriya filtrlari bor. Shuning uchun filtr tugmalari alohida ulanadi.
  const items = $$(".pgrid .pc, .ach-grid .ach-card");
  const more = $("#more");
  const chips = $$(".chips button");
  if (chips.length) {
    const apply = () => {
      let count = 0;
      items.forEach((item) => {
        const matches = !cat || item.dataset.c === cat;
        if (matches) count++;
        item.hidden = !matches || Boolean(more) && count > shown;
      });
      if (more) more.hidden = items.filter((item) => !cat || item.dataset.c === cat).length <= shown;
    };
    chips.forEach((button) => {
      button.onclick = () => {
        cat = button.dataset.c;
        shown = 9;
        chips.forEach((other) => other.setAttribute("aria-pressed", String(other === button)));
        apply();
      };
    });
    if (more) {
      more.onclick = () => {
        shown += 9;
        apply();
      };
    }
    apply();
  }

  // Qidiruv: yozuvlar va yutuqlar ichidan barcha soʻzlarni qamrab qidiradi.
  if (parts[0] === "qidiruv") {
    const input = $("#q");
    const clear = $("#qc");
    const results = $("#qr");
    const status = $("#qs");

    const index = [
      ...visiblePosts().map((post) => ({
        kind: "post",
        item: post,
        hay: norm([post.title, post.excerpt, post.category, post.author, (post.tags || []).join(" "), post.body].join(" ")),
      })),
      ...publishedActivity().map((item) => ({
        kind: "activity",
        item,
        hay: norm([item.title, item.summary, item.category, item.organization, item.location, item.body].join(" ")),
      })),
      ...publishedAchievements().map((item) => ({
        kind: "achievement",
        item,
        hay: norm([item.title, item.summary, item.category, item.organization, item.location, item.body].join(" ")),
      })),
    ];

    const run = () => {
      const terms = searchTerms(input.value);
      clear.hidden = !input.value;
      const query = input.value.trim();
      history.replaceState(null, "", terms.length ? `/qidiruv?q=${encodeURIComponent(query)}` : "/qidiruv");
      if (!terms.length) {
        results.innerHTML = "";
        status.textContent = "Qidirish uchun soʻz yozing. Lotin va kirill alifbosida yozish mumkin.";
        return;
      }
      const found = index.filter((entry) => terms.every((term) => entry.hay.includes(term)));
      status.textContent = found.length
        ? `${found.length} ta natija topildi.`
        : "Hech narsa topilmadi. Boshqa soʻz bilan urinib koʻring.";
      results.innerHTML = found
        .slice(0, 30)
        .map((entry) => (entry.kind === "post" ? postCard(entry.item) : entry.kind === "activity" ? activityCard(entry.item) : achievementCard(entry.item)))
        .join("");
      $$(".rv", results).forEach((element) => element.classList.add("in"));
      fx(results);
    };

    input.oninput = run;
    clear.onclick = () => {
      input.value = "";
      run();
      input.focus();
    };
    input.value = new URLSearchParams(location.search).get("q") || "";
    run();
    input.focus({ preventScroll: true });
  }

  const retry = $("#retry");
  if (retry) retry.onclick = load;

  // Havolani nusxalash tugmasi (yozuv sahifasida).
  const copy = $("#cp");
  if (copy) {
    copy.onclick = async () => {
      const label = $("span", copy);
      try {
        await navigator.clipboard.writeText(location.href);
        label.textContent = "Nusxalandi";
      } catch (error) {
        label.textContent = "Manzil satridan nusxalang";
      }
      setTimeout(() => {
        label.textContent = "Havolani nusxalash";
      }, 2200);
    };
  }

  // Rasm topilmasa (fayl yuklanmagan yoki manzil xato boʻlsa), buzilgan rasm
  // belgisi koʻrinmasin: rasm yashiriladi.
  $$("img", $("#app")).forEach((image) => {
    const hide = () => {
      const figure = image.closest("figure");
      if (figure) figure.remove();
      else image.classList.add("img-x");
    };
    image.addEventListener("error", hide, { once: true });
    if (image.complete && image.naturalWidth === 0) hide();
  });

  // Koʻrinib turgan boʻlimlar sekin paydo boʻladi.
  reveal();
}

// Kartochkalarni "koʻrinishda paydo boʻlish" effekti bilan koʻrsatadi.
function reveal() {
  const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const elements = $$(".rv");
  if (calm || !("IntersectionObserver" in window)) {
    elements.forEach((element) => element.classList.add("in"));
  } else {
    const observer = new IntersectionObserver(
      (entries) =>
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          const target = entry.target;
          target.classList.add("in");
          observer.unobserve(target);
        }),
      { rootMargin: "0px 0px -6% 0px" }
    );
    elements.forEach((element) => observer.observe(element));
  }
  elements.forEach((element) => {
    const index = [...element.parentElement.children].indexOf(element);
    // Kartochkalar bir tekis, bir xil tezlikda ochiladi (oxirgi karta kechikmaydi).
    element.style.transitionDelay = Math.min(index, 4) * 70 + "ms";
  });
}

// Sonlarni sanab koʻrsatish (statistika blokida).
function animateStats() {
  $$(".stats b").forEach((number) => {
    const target = Number(number.textContent);
    if (!target || matchMedia("(prefers-reduced-motion: reduce)").matches || !("IntersectionObserver" in window)) return;
    // Raqam darhol koʻrinadi (qidiruv tizimlari uchun ham toʻgʻri),
    // faqat ekranga kelganda noldan sanab chiqadi.
    const observer = new IntersectionObserver((entries) => {
      if (!entries[0].isIntersecting) return;
      observer.disconnect();
      const start = performance.now();
      const step = (now) => {
        const progress = Math.min(1, (now - start) / 1000);
        number.textContent = Math.round(target * (1 - Math.pow(1 - progress, 3)));
        if (progress < 1) requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
    });
    observer.observe(number);
  });
}

// Sichqoncha ustiga kelganda kartochkaning yengil qiyshayishi (faqat kompyuterda).
function fx(root = document) {
  if (!matchMedia("(pointer:fine)").matches || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  $$(".sc,.pc,.ach-card,.dk,.poem,.ab,.cta,.ac,.pager a", root).forEach((element) => {
    if (element._fx) return;
    element._fx = true;
    element.classList.add("tilt");
    const rotates = element.matches(".sc,.pc,.ach-card");
    element.addEventListener("pointermove", (event) => {
      const rect = element.getBoundingClientRect();
      const x = (event.clientX - rect.left) / rect.width;
      const y = (event.clientY - rect.top) / rect.height;
      element.style.setProperty("--mx", (x * 100).toFixed(1) + "%");
      element.style.setProperty("--my", (y * 100).toFixed(1) + "%");
      if (rotates) {
        element.style.setProperty("--ry", ((x - 0.5) * 5).toFixed(2) + "deg");
        element.style.setProperty("--rx", ((0.5 - y) * 4).toFixed(2) + "deg");
      }
      element.classList.add("mv");
    });
    element.addEventListener("pointerleave", () => {
      element.classList.remove("mv");
      element.style.setProperty("--rx", "0deg");
      element.style.setProperty("--ry", "0deg");
    });
  });
}

const closeMenu = () => {
  $("#hd").removeAttribute("data-open");
  $("#mb").setAttribute("aria-expanded", "false");
  $("#mb").setAttribute("aria-label", "Menyuni ochish");
};

/* ---------- 6. Ishga tushirish ---------- */

// Maʼlumotlarni yuklash. Har bir fayl alohida yuklanadi: biri topilmasa,
// saytning qolgan qismi baribir ishlaydi.
async function load() {
  ready = false;
  failed = false;
  $("#app").innerHTML = LOADER;
  const slow = setTimeout(() => {
    const text = $(".ld2");
    if (text) text.hidden = false;
  }, 5000);

  // 25 soniya ichida javob kelmasa, xato koʻrsatiladi.
  const timeout = new Promise((_, reject) => setTimeout(reject, 25000));
  const readJson = async (path) => {
    const response = await fetch(path, { cache: "no-cache" });
    if (!response.ok) throw new Error("HTTP " + response.status);
    return response.json();
  };

  try {
    const [site, postList, socialConfig, achievementList, activityList] = await Promise.race([
      Promise.all([
        readJson("/content/site.json").catch(() => ({})),
        readJson("/content/posts.json"),
        readJson("/content/social.json").catch(() => []),
        readJson("/content/achievements.json").catch(() => []),
        readJson("/content/activity.json").catch(() => []),
      ]),
      timeout,
    ]);
    cfg = { ...DEF, ...site };
    posts = Array.isArray(postList) ? postList : [];
    social = normalizeSocialConfig(socialConfig);
    achievements = Array.isArray(achievementList) ? achievementList : [];
    activity = Array.isArray(activityList) ? activityList : [];
  } catch (error) {
    failed = true;
  }

  clearTimeout(slow);
  ready = true;
  render(true);
  animateStats();
}

// Ichki havolalarni ushlab qolish: sahifa toʻliq qayta yuklanmaydi.
document.addEventListener("click", (event) => {
  if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
  const link = event.target.closest && event.target.closest("a[href]");
  if (!link) return;
  if (link.target && link.target !== "_self") return;
  if (link.hasAttribute("download")) return;
  const href = link.getAttribute("href");
  if (!href || !href.startsWith("/") || href.startsWith("//")) return;
  // Faqat haqiqiy sahifa manzillari uchun; fayl havolalari (masalan /images/a.jpg) odatdagidek ochiladi.
  const path = href.split("#")[0].split("?")[0];
  const isRoute = path === "/" || ROUTES.has(path.split("/")[1]);
  if (!isRoute) return;
  event.preventDefault();
  navigate(href);
});

addEventListener("popstate", () => {
  cat = "";
  shown = 9;
  swap();
});

$(".skip").onclick = (event) => {
  event.preventDefault();
  $("#app").focus();
};

$("#mb").onclick = () => {
  const open = $("#hd").toggleAttribute("data-open");
  $("#mb").setAttribute("aria-expanded", String(open));
  $("#mb").setAttribute("aria-label", open ? "Menyuni yopish" : "Menyuni ochish");
};

addEventListener("keydown", (event) => {
  if (event.key === "Escape" && $("#hd").hasAttribute("data-open")) {
    closeMenu();
    $("#mb").focus();
  }
  // "/" tugmasi qidiruv sahifasini ochadi.
  if (event.key === "/" && !event.ctrlKey && !event.metaKey && !/INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName)) {
    event.preventDefault();
    navigate("/qidiruv");
  }
});

// Ekran oʻlchami yoki shrift oʻzgarsa, footer ismi qayta moslanadi.
let fitTimer;
addEventListener("resize", () => {
  clearTimeout(fitTimer);
  fitTimer = setTimeout(fitFooterName, 150);
}, { passive: true });
if (document.fonts && document.fonts.ready) document.fonts.ready.then(fitFooterName);

addEventListener("scroll", () => {
  const root = document.documentElement;
  const max = root.scrollHeight - root.clientHeight;
  const progress = $(".art") && max > 0 ? root.scrollTop / max : 0;
  $("#bar").style.transform = `scaleX(${progress})`;
  const header = $("#hd");
  header.classList.toggle("scrolled", scrollY > 8);
  $("#tt").hidden = scrollY < 700;
}, { passive: true });

$("#tt").onclick = () => scrollTo({ top: 0, behavior: "smooth" });

// Brauzer eski aylantirish joyini tiklamasin: sahifa har doim eng tepadan ochiladi.
if ("scrollRestoration" in history) history.scrollRestoration = "manual";

initTheme();
migrateHashLinks();
load();

/* Kursor nuqtasi (faqat sichqonchali qurilmalarda). */
(function cursor() {
  const dot = $("#cur");
  if (!dot || !matchMedia("(pointer:fine)").matches || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  let x = 0;
  let y = 0;
  let smoothX = 0;
  let smoothY = 0;
  let visible = false;
  addEventListener("pointermove", (event) => {
    x = event.clientX;
    y = event.clientY;
    if (!visible) {
      visible = true;
      smoothX = x;
      smoothY = y;
      dot.classList.add("on");
    }
  }, { passive: true });
  document.addEventListener("pointerover", (event) => {
    const target = event.target;
    dot.classList.toggle("h", !!(target.closest && target.closest("a,button,input,textarea,.sc,.pc,.ach-card")));
  });
  document.documentElement.addEventListener("pointerleave", () => {
    visible = false;
    dot.classList.remove("on");
  });
  (function move() {
    smoothX += (x - smoothX) * 0.18;
    smoothY += (y - smoothY) * 0.18;
    dot.style.transform = `translate3d(${smoothX}px,${smoothY}px,0)`;
    requestAnimationFrame(move);
  })();
})();
