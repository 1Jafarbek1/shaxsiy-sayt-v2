/* views/social.js: "Ijtimoiy tarmoqlar" boʻlimi (20 platforma).
   Hammasi content/social.json faylida saqlanadi. Bosh sahifa, "Men haqimda"
   sahifasi va footer shu faylni oʻqiydi — yaʼni bitta manba, uch joy.

   Muhim qoidalar:
   - Havolasi boʻsh platforma saytda koʻrinmaydi (oʻchirish shart emas).
   - "Oʻchirilgan" belgisi qoʻyilgan platforma ham saytda koʻrinmaydi.
   - Standart 20 platformani oʻchirib boʻlmaydi, faqat oʻchirib (disabled) qoʻyiladi.
   - Qoʻshilgan (custom) platformani butunlay oʻchirish mumkin. */

const SocialView = {
  /* ---------- Koʻrinish ---------- */

  html() {
    const platforms = [...AdminApp.social].sort((a, b) => a.order - b.order);
    // Faqat bitta qator ochiq turadi: havosi toʻldirilmagan birinchi platforma.
    // Busiz 20 qator birdan ochilib, sahifa juda uzun boʻlib ketadi.
    const firstIncomplete = platforms.find((platform) => !(platform.enabled && platform.url));
    return `<h1>Ijtimoiy tarmoqlar</h1>
      <p class="note">Bu yerdagi har bir oʻzgarish bosh sahifa, “Men haqimda” sahifasi va footerda bir xil koʻrinadi.
      Havolasi boʻsh yoki oʻchirilgan platforma saytda chiqmaydi.</p>
      <p class="sb" style="flex-wrap:wrap">
        <button class="btn g" type="button" data-add-platform>Yangi platforma qoʻshish</button>
        <button class="btn g r" type="button" data-reset>Standart holatga qaytarish</button>
      </p>
      <form class="form wide" id="social-form">
        <div class="soc-rows">${platforms.map((platform) => SocialView.row(platform, platform === firstIncomplete)).join("")}</div>
        ${UI.actions(['<button class="btn" type="submit">Barcha oʻzgarishlarni saqlash</button>'])}
        ${UI.msgSlot()}
      </form>`;
  },

  // Bitta platforma qatori (yigʻiladigan <details>).
  row(platform, open = false) {
    const iconOptions = ["link", ...SOCIAL_ICON_KEYS].map((key) => ({ value: key, label: key === "link" ? "Umumiy havola belgisi" : key }));
    const colors = [
      { key: "bg", label: "Fon rangi" },
      { key: "border", label: "Chegara rangi" },
      { key: "text", label: "Matn rangi" },
      { key: "iconColor", label: "Belgi rangi" },
    ];

    return `<details class="soc-row" data-platform="${esc(platform.id)}"${open ? " open" : ""}>
      <summary>
        <span class="soc-sum-icon" style="color:${esc(platform.iconColor)}">${Social.icon(platform)}</span>
        <span class="soc-sum-name">${esc(platform.name)}</span>
        <span class="badge ${platform.enabled && platform.url ? "on" : "off"}">${platform.enabled ? (platform.url ? "Saytda koʻrinadi" : "Havola yoʻq") : "Oʻchirilgan"}</span>
        ${platform.custom ? '<span class="badge custom">Qoʻshilgan</span>' : ""}
      </summary>
      <div class="soc-row-body">
        <div class="soc-toggle">${UI.checkbox({
          name: "enabled",
          label: "Saytda koʻrsatish",
          checked: !!platform.enabled,
          hint: platform.enabled && !platform.url ? "Havola kiritilmaguncha saytda koʻrinmaydi." : "",
        })}</div>
        <div class="row three">
          ${UI.field({ name: "name", label: "Nomi", value: platform.name })}
          ${UI.field({ name: "action", label: "Tugma yozuvi", value: platform.action, hint: "Masalan: Kuzatish" })}
          ${UI.field({ name: "order", label: "Tartib raqami", value: platform.order, type: "number", hint: "Kichik raqam yuqorida turadi." })}
        </div>
        ${UI.field({ name: "url", label: "Havola (profil yoki kanal)", value: platform.url, placeholder: "https://...", hint: "Faqat http yoki https manzil qabul qilinadi." })}
        ${UI.field({ name: "description", label: "Qisqa izoh (ixtiyoriy)", value: platform.description })}
        ${UI.select({ name: "icon", label: "Belgi (ikonka)", value: platform.icon, items: iconOptions })}

        <fieldset class="color-set">
          <legend>Ranglar</legend>
          <div class="colors">
            ${colors
              .map(
                (color) => `<div class="color-field">
                  <span class="color-label">${esc(color.label)}</span>
                  <input type="color" data-color-for="${color.key}" value="${esc(platform[color.key])}" aria-label="${esc(color.label)} — rang tanlash">
                  <input type="text" data-hex-for="${color.key}" value="${esc(platform[color.key])}" maxlength="7" spellcheck="false" aria-label="${esc(color.label)} — hex qiymati" class="hex">
                </div>`
              )
              .join("")}
          </div>
        </fieldset>

        <div class="soc-preview-wrap">
          <span class="color-label">Kartochka koʻrinishi</span>
          <div class="soc-preview" data-preview></div>
          <p class="contrast" data-contrast></p>
        </div>

        ${platform.custom
          ? `<p class="sb"><button class="btn g r sm" type="button" data-delete-platform>Platformani oʻchirish</button></p>`
          : '<p class="hint">Standart platforma. Uni oʻchirish uchun «Saytda koʻrsatish» belgisini olib tashlang.</p>'}
      </div>
    </details>`;
  },

  /* ---------- Hodisalar ---------- */

  bind() {
    const form = document.getElementById("social-form");
    if (!form) return;

    $$("details.soc-row", form).forEach((row) => SocialView.refreshPreview(row));

    // Rang va boshqa maydonlar oʻzgarganda koʻrinishni darhol yangilaymiz.
    form.addEventListener("input", (event) => {
      const target = event.target;
      const row = target.closest("details.soc-row");
      if (!row) return;

      // Rang tanlagich -> hex maydoni.
      if (target.dataset.colorFor) {
        const hex = $(`[data-hex-for="${target.dataset.colorFor}"]`, row);
        if (hex) hex.value = target.value;
      }
      // Hex maydoni -> rang tanlagich.
      if (target.dataset.hexFor) {
        const valid = normalizeHex(target.value);
        target.classList.toggle("bad", !valid && target.value.trim() !== "");
        if (valid) {
          const picker = $(`[data-color-for="${target.dataset.hexFor}"]`, row);
          if (picker) picker.value = valid;
        }
      }
      SocialView.refreshPreview(row);
    });

    // Qoʻshimcha platformani oʻchirish.
    form.addEventListener("click", (event) => {
      const button = event.target.closest("[data-delete-platform]");
      if (!button) return;
      const row = button.closest("details.soc-row");
      const id = row.dataset.platform;
      if (!UI.confirm("Bu qoʻshilgan platforma butunlay oʻchirilsinmi?")) return;
      AdminApp.social = AdminApp.social.filter((platform) => platform.id !== id);
      AdminApp.render("Platforma olib tashlandi. Saqlash tugmasini bosishni unutmang.", "ok");
    });

    // Formadan platforma qiymatlarini yigʻish.
    form.onsubmit = async (event) => {
      event.preventDefault();
      const rows = $$("details.soc-row", form);
      const seen = new Set();
      const platforms = [];
      let error = "";

      rows.forEach((row) => {
        const id = row.dataset.platform;
        const name = row.querySelector('[name="name"]').value.trim();
        const urlValue = row.querySelector('[name="url"]').value.trim();
        const order = Number(row.querySelector('[name="order"]').value) || 1;

        if (!name) error = error || "Platforma nomi boʻsh boʻlmasin.";
        if (seen.has(id)) error = error || "Bir xil identifikatorli platforma bor.";
        seen.add(id);

        // Havolasi boʻsh platforma xato emas: u shunchaki saytda koʻrinmaydi.
        const url = safeUrl(urlValue);
        if (urlValue && !url) error = error || `"${name}" uchun havola notoʻgʻri. https:// yoki http:// bilan boshlanishi kerak.`;

        const color = (key) => {
          const value = normalizeHex(row.querySelector(`[data-hex-for="${key}"]`).value);
          if (!value) error = error || `"${name}" uchun ${key} rangi notoʻgʻri (#rrggbb kerak).`;
          return value;
        };

        platforms.push({
          id,
          name,
          url,
          description: row.querySelector('[name="description"]').value.trim(),
          action: row.querySelector('[name="action"]').value.trim(),
          icon: row.querySelector('[name="icon"]').value,
          bg: color("bg"),
          border: color("border"),
          text: color("text"),
          iconColor: color("iconColor"),
          enabled: row.querySelector('[name="enabled"]').checked,
          order,
          custom: !SOCIAL_DEFAULTS.some((item) => item.id === id),
        });
      });

      if (error) {
        UI.message(error, "warn");
        return;
      }

      // Tartib boʻyicha saralab saqlaymiz.
      platforms.sort((a, b) => a.order - b.order);

      UI.setBusy(form, true);
      UI.message("Saqlanmoqda…");
      try {
        await Store.write("content/social.json", { platforms }, "Ijtimoiy tarmoqlar: yangilandi");
        AdminApp.social = normalizeSocialConfig({ platforms });
        UI.message("Saqlandi. Netlify saytni 1-2 daqiqada yangilaydi.", "ok");
      } catch (saveError) {
        UI.message("Saqlab boʻlmadi: " + Store.friendlyError(saveError), "warn");
      } finally {
        UI.setBusy(form, false);
      }
    };

    // Yangi (qoʻshimcha) platforma.
    const addButton = document.querySelector("[data-add-platform]");
    if (addButton) {
      addButton.onclick = () => {
        const name = window.prompt("Yangi platforma nomi (masalan: LinkedIn):", "");
        if (name === null) return;
        const clean = String(name).trim();
        if (!clean) {
          UI.message("Nom boʻsh boʻlmasin.", "warn");
          return;
        }
        const id = UI.slugify(clean) + "-custom";
        if (AdminApp.social.some((platform) => platform.id === id)) {
          UI.message("Bunday nomli platforma allaqachon bor.", "warn");
          return;
        }
        const maxOrder = Math.max(0, ...AdminApp.social.map((platform) => Number(platform.order) || 0));
        AdminApp.social = normalizeSocialConfig({
          platforms: [
            ...AdminApp.social,
            {
              id,
              name: clean,
              url: "",
              description: "",
              action: "Kuzatish",
              icon: "link",
              bg: SOCIAL_DEFAULTS[0].bg,
              border: SOCIAL_DEFAULTS[0].border,
              text: SOCIAL_DEFAULTS[0].text,
              iconColor: SOCIAL_DEFAULTS[0].iconColor,
              enabled: false,
              order: maxOrder + 1,
              custom: true,
            },
          ],
        });
        AdminApp.render("Platforma qoʻshildi. Havolani kiriting va saqlang.", "ok");
      };
    }

    // Standart holatga qaytarish.
    const resetButton = document.querySelector("[data-reset]");
    if (resetButton) {
      resetButton.onclick = () => {
        if (!UI.confirm("Barcha platformalar standart rang va sozlamalarga qaytarilsinmi? Qoʻshilgan platformalar oʻchadi. Bu amalni faqat saqlashdan oldin bekor qilish mumkin.")) return;
        // Mavjud havolalarni saqlab qolamiz: ularni qayta yozish foydalanuvchiga ogʻir.
        const previous = new Map(AdminApp.social.map((platform) => [platform.id, platform]));
        AdminApp.social = Social.defaults().map((platform) => {
          const saved = previous.get(platform.id);
          return saved ? { ...platform, url: saved.url, enabled: saved.enabled } : platform;
        });
        AdminApp.render("Standart holat tiklandi. Saqlash tugmasini bosing.", "ok");
      };
    }
  },

  /* ---------- Koʻrinishni yangilash ---------- */

  // Bitta qatordagi kartochka koʻrinishini forma qiymatlaridan yasaydi.
  refreshPreview(row) {
    const box = $("[data-preview]", row);
    if (!box) return;

    const value = (name) => {
      const field = row.querySelector(`[name="${name}"]`);
      return field ? field.value.trim() : "";
    };
    const color = (key) => normalizeHex(row.querySelector(`[data-hex-for="${key}"]`).value) || "#ffffff";

    const platform = {
      id: row.dataset.platform,
      name: value("name") || "Nomi kiritilmagan",
      url: safeUrl(value("url")),
      description: value("description"),
      action: value("action"),
      icon: row.querySelector('[name="icon"]').value,
      bg: color("bg"),
      border: color("border"),
      text: color("text"),
      iconColor: color("iconColor"),
    };

    // Havola boʻsh boʻlsa ham kartochka koʻrinishi koʻrsatiladi (faqat namuna uchun).
    const hasUrl = Boolean(platform.url);
    const preview = Social.card(hasUrl ? platform : { ...platform, url: "https://example.com" });
    box.innerHTML = preview + (hasUrl ? "" : '<p class="hint">Havola kiritilmagan — bu faqat namuna. Saytda bu karta koʻrinmaydi.</p>');

    // Oʻqish qiyin boʻladigan ranglar haqida ogohlantiramiz.
    const warning = $("[data-contrast]", row);
    if (warning) {
      const ratio = contrastRatio(color("text"), color("bg"));
      if (ratio < 3) {
        warning.textContent = `⚠ Kontrast juda past (${ratio.toFixed(1)}:1). Matn deyarli oʻqilmaydi — matn yoki fon rangini oʻzgartiring.`;
        warning.className = "contrast warn";
      } else if (ratio < 4.5) {
        warning.textContent = `⚠ Kontrast yetarli emas (${ratio.toFixed(1)}:1). Yaxshi natija uchun 4.5:1 dan yuqori boʻlsin.`;
        warning.className = "contrast soft";
      } else {
        warning.textContent = `Kontrast yaxshi (${ratio.toFixed(1)}:1).`;
        warning.className = "contrast ok";
      }
    }
  },
};
