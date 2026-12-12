/* alifbo.js: alifbo bilan ishlash (faqat yozish paneli ishlatadi).
   Vazifasi: kirill matnni lotinga oʻgirish va lotin matndagi toʻrt harfni
   yangi koʻrinishga almashtirish.

   Yangi harflar:
     oʻ -> ö    (Oʻ -> Ö)
     gʻ -> ğ    (Gʻ -> Ğ)
     sh -> ş    (Sh -> Ş)
     ch -> ç    (Ch -> Ç)

   Muhim: rus va ingliz matni tegmasligi kerak. Shuning uchun har bir yozuvda
   "Til va alifbo" tanlanadi va matn faqat "Aylantirish" tugmasi bosilganda
   oʻzgaradi. Havolalar (https://...) va rasm manzillari (](images/...))
   hech qachon oʻzgartirilmaydi. */

const Alifbo = {
  // Panelda koʻrinadigan tanlovlar.
  options() {
    return [
      { value: "lotin", label: "Oʻzbek (lotin) — yangi harflarga oʻtkaziladi" },
      { value: "kirill", label: "Oʻzbek (kirill) — avval lotinga, keyin yangi harflarga" },
      { value: "rus", label: "Rus yoki ingliz — matnga tegilinmaydi" },
    ];
  },

  /* ---------- 1. Havolalarni himoya qilish ---------- */

  // Matn boʻlaklarga ajratiladi: havolalar va `kod` tegilmaydi, qolgan qism ishlanadi.
  // 1, 3, 5... indeksdagi boʻlaklar — himoyalangan qismlar.
  eachTextPart(text, handler) {
    return String(text ?? "")
      .split(/(\]\([^)]*\)|https?:\/\/[^\s<>"'`]+|mailto:[^\s<>"'`]+|`[^`]*`)/g)
      .map((part, index) => (index % 2 === 1 ? part : handler(part)))
      .join("");
  },

  /* ---------- 2. Lotin: eski koʻrinish -> yangi koʻrinish ---------- */

  // Apostrofning barcha koʻrinishlari: ' ‘ ’ ʻ ʼ ` ´
  APOSTROPHES: "['\u2018\u2019\u02bb\u02bc`\u00b4]",

  latToNew(text) {
    const apostrophe = Alifbo.APOSTROPHES;
    const oGlottal = new RegExp(`[oO]${apostrophe}`, "g");
    const gGlottal = new RegExp(`[gG]${apostrophe}`, "g");

    return Alifbo.eachTextPart(text, (part) =>
      part
        // oʻ / o' / o‘ -> ö
        .replace(oGlottal, (match) => (match[0] === "O" ? "Ö" : "ö"))
        // gʻ / g' / g‘ -> ğ
        .replace(gGlottal, (match) => (match[0] === "G" ? "Ğ" : "ğ"))
        // sh / Sh / SH -> ş
        .replace(/[sS][hH]/g, (match) => (match[0] === "s" ? "ş" : "Ş"))
        // ch / Ch / CH -> ç
        .replace(/[cC][hH]/g, (match) => (match[0] === "c" ? "ç" : "Ç"))
    );
  },

  // Yangi harflardan eski koʻrinishga qaytarish (kerak boʻlsa).
  latToOld(text) {
    return String(text ?? "")
      .replace(/ö/g, "oʻ").replace(/Ö/g, "Oʻ")
      .replace(/ğ/g, "gʻ").replace(/Ğ/g, "Gʻ")
      .replace(/ş/g, "sh").replace(/Ş/g, "Sh")
      .replace(/ç/g, "ch").replace(/Ç/g, "Ch");
  },

  /* ---------- 3. Kirill -> lotin ---------- */

  // Oʻzbek kirill alifbosi. Harf bir nechta lotin harfiga aylanishi mumkin (ч -> ch).
  CYRILLIC: {
    а: "a", б: "b", в: "v", г: "g", д: "d", е: "e", ё: "yo", ж: "j", з: "z",
    и: "i", й: "y", к: "k", л: "l", м: "m", н: "n", о: "o", п: "p", р: "r",
    с: "s", т: "t", у: "u", ф: "f", х: "x", ц: "ts", ч: "ch", ш: "sh", щ: "sh",
    ъ: "ʼ", ы: "i", ь: "", э: "e", ю: "yu", я: "ya",
    ў: "oʻ", қ: "q", ғ: "gʻ", ҳ: "h", і: "i", ї: "i", є: "e", ґ: "g",
  },

  // Bitta kirill harfini lotinga oʻgiradi. Katta harf boʻlsa, natijaning
  // birinchi harfi ham katta boʻladi: Ч -> Ch, Ў -> Oʻ.
  cyrChar(char) {
    const lower = char.toLowerCase();
    if (!Object.prototype.hasOwnProperty.call(Alifbo.CYRILLIC, lower)) return char;
    const latin = Alifbo.CYRILLIC[lower];
    if (!latin) return "";
    // Kirill "ь" va "ъ" dan keyin hech narsa qolmasligi mumkin.
    if (char === lower) return latin;
    return latin.charAt(0).toUpperCase() + latin.slice(1);
  },

  cyrToLat(text) {
    return Alifbo.eachTextPart(text, (part) =>
      part.replace(/[А-Яа-яЁёЎўҚқҒғҲҳІіЇїЄєҐґ]/g, (char) => Alifbo.cyrChar(char))
    );
  },

  /* ---------- 4. Asosiy amal ---------- */

  // Tanlangan tilga qarab matnni oʻgiradi. "rus" boʻlsa matn oʻzgarmaydi.
  convert(text, mode) {
    if (!text) return "";
    if (mode === "rus") return String(text);
    const latin = mode === "kirill" ? Alifbo.cyrToLat(text) : String(text);
    return Alifbo.latToNew(latin);
  },

  // Matnda nima borligini aytadi: kirill harflari, eski lotin harflari, yangi harflar.
  detect(text) {
    const value = String(text ?? "");
    return {
      cyrillic: (value.match(/[А-Яа-яЁёЎўҚқҒғҲҳ]/g) || []).length,
      oldLatin: (value.match(/[oOgG]['\u2018\u2019\u02bb\u02bc`\u00b4]|[sScC][hH]/g) || []).length,
      newLatin: (value.match(/[öğşçÖĞŞÇ]/g) || []).length,
    };
  },

  // Matn qaysi tilda yozilganini taxmin qiladi.
  // Oʻzbek kirill harflari (ў, қ, ғ, ҳ) boʻlsa — kirill. Boshqa kirill boʻlsa — rus.
  guess(text) {
    const value = String(text ?? "");
    if (/[ўқғҳЎҚҒҲ]/.test(value)) return "kirill";
    if (/[А-Яа-яЁё]/.test(value)) return "rus";
    return "lotin";
  },

  // Formadagi matn maydonlarini oʻgiradi. Nechta maydon oʻzgarganini qaytaradi.
  // Faqat roʻyxatdagi maydonlar ishlanadi: havola, rasm va sana tegilmaydi.
  convertFields(form, mode, names) {
    if (!form || mode === "rus") return 0;
    let changed = 0;
    names.forEach((name) => {
      const field = form.elements[name];
      if (!field || typeof field.value !== "string" || !field.value) return;
      const next = Alifbo.convert(field.value, mode);
      if (next !== field.value) {
        field.value = next;
        changed += 1;
      }
    });
    return changed;
  },
};

// Test uchun (brauzerda ishlatilmaydi).
if (typeof module !== "undefined" && module.exports) module.exports = { Alifbo };
