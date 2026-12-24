/* lib/ui.js: panelning kichik koʻrinish (UI) yordamchilari.
   Maydonlar, xabarlar, tasdiqlash oynasi va forma bilan ishlash shu yerda.
   Shu tufayli har bir boʻlim (yozuv, yutuq, sozlama) bir xil koʻrinishda boʻladi. */

const UI = {
  /* ---------- Xabarlar ---------- */

  // Xabar joyi. Har bir sahifada <p id="msg"> shu funksiya orqali qoʻyiladi.
  msgSlot() {
    return '<p class="muted" id="msg" role="status" aria-live="polite"></p>';
  },

  // Xabarni koʻrsatadi. type: "" (oddiy), "ok" (muvaffaqiyat), "warn" (xato).
  message(text, type = "") {
    const slot = document.getElementById("msg");
    if (!slot) return;
    slot.textContent = text;
    slot.className = "muted " + (type === "ok" ? "ok" : type === "warn" ? "warn" : "");
  },

  /* ---------- Forma maydonlari ---------- */

  // Oddiy matn maydoni.
  field(options) {
    const { name, label, value = "", type = "text", placeholder = "", hint = "", required = false, autocomplete = "" } = options;
    return `<label${hint ? ` title="${esc(hint)}"` : ""}>${esc(label)}
      <input name="${esc(name)}" type="${esc(type)}" value="${esc(value)}"
        ${placeholder ? `placeholder="${esc(placeholder)}"` : ""}
        ${required ? "required" : ""}
        ${autocomplete ? `autocomplete="${esc(autocomplete)}"` : ""}>
      ${hint ? `<span class="hint">${esc(hint)}</span>` : ""}
    </label>`;
  },

  // Koʻp qatorli matn maydoni.
  textarea(options) {
    const { name, label, value = "", hint = "", rows = 8, placeholder = "" } = options;
    return `<label>${esc(label)}
      <textarea name="${esc(name)}" rows="${Number(rows)}" ${placeholder ? `placeholder="${esc(placeholder)}"` : ""}>${esc(value)}</textarea>
      ${hint ? `<span class="hint">${esc(hint)}</span>` : ""}
    </label>`;
  },

  // Tanlash roʻyxati. options: [{value, label}]
  select(options) {
    const { name, label, value = "", items = [], hint = "" } = options;
    return `<label>${esc(label)}
      <select name="${esc(name)}">
        ${items.map((item) => `<option value="${esc(item.value)}"${String(item.value) === String(value) ? " selected" : ""}>${esc(item.label)}</option>`).join("")}
      </select>
      ${hint ? `<span class="hint">${esc(hint)}</span>` : ""}
    </label>`;
  },

  // Belgilash katakchasi.
  checkbox(options) {
    const { name, label, checked = false, hint = "" } = options;
    return `<label class="chk"><input type="checkbox" name="${esc(name)}"${checked ? " checked" : ""}> <span>${esc(label)}${hint ? `<span class="hint">${esc(hint)}</span>` : ""}</span></label>`;
  },

  // Forma tugmalari qatori.
  actions(buttons) {
    return `<p class="sb" style="flex-wrap:wrap">${buttons.join("")}</p>`;
  },

  /* ---------- Forma bilan ishlash ---------- */

  // Formadagi barcha maydonlarni obyektga aylantiradi.
  formValues(form) {
    return Object.fromEntries(new FormData(form).entries());
  },

  // Formadagi tugmalarni vaqtincha oʻchirib qoʻyadi (ikki marta bosilmasin).
  setBusy(form, busy) {
    if (!form) return;
    form.querySelectorAll('button[type="submit"], button[data-save]').forEach((button) => {
      button.disabled = busy;
      button.setAttribute("aria-busy", String(busy));
    });
  },

  /* ---------- Roʻyxat qidiruvi ---------- */

  // Qidiruv maydoni. Yozilgan soʻz roʻyxatni darhol filtrlaydi.
  searchBox(options = {}) {
    const { value = "", placeholder = "Qidiruv…" } = options;
    return `<label class="adm-search">Qidiruv
      <input type="search" data-search value="${esc(value)}" placeholder="${esc(placeholder)}" autocomplete="off">
    </label>`;
  },

  // Yozuv qidiruv soʻziga mos keladimi? Maydonlarning istalganida soʻz uchrasa — ha.
  // norm() eski va yangi harflarni, kirillni bir xil koʻrinishga keltiradi.
  matches(query, fields) {
    const terms = searchTerms(query);
    if (!terms.length) return true;
    const haystack = norm(fields.filter(Boolean).join(" "));
    return terms.every((term) => haystack.includes(term));
  },

  // Qidiruv heç narsa topmasa chiqadigan xabar.
  noResults(query) {
    return `<div class="note">“${esc(String(query).trim())}” boʻyicha heç narsa topilmadi. Boshqa soʻz bilan urinib köring.</div>`;
  },

  /* ---------- Yordamchi funksiyalar ---------- */

  // Sarlavhadan xavfsiz manzil nomi yasaydi: "Yangi yutuq!" -> "yangi-yutuq".
  slugify(text) {
    const latin = norm(text).replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
    return latin.slice(0, 40) || "yozuv";
  },

  // Takrorlanmaydigan id yasaydi: slug + qisqa tasodifiy qism.
  uniqueId(title, usedIds = []) {
    const base = UI.slugify(title);
    let id = base + "-" + Date.now().toString(36).slice(-4);
    if (!usedIds.includes(id)) return id;
    id = base + "-" + Math.random().toString(36).slice(2, 6);
    return id;
  },

  // Muhim amal oldidan tasdiqlash soʻraydi (oʻzbekcha matn).
  confirm(text) {
    return window.confirm(text);
  },

  // Yozuv holatini oʻzbekcha nom bilan qaytaradi.
  statusLabel(status) {
    if (status === "published") return "Eʼlon qilingan";
    if (status === "hidden") return "Yaşirilgan";
    return "Qoralama";
  },

  // Xabar qatoridagi xato rangini tozalash uchun.
  clearMessage() {
    UI.message("");
  },
};
