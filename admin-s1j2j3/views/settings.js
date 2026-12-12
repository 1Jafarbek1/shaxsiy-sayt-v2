/* views/settings.js: saytning umumiy sozlamalari (content/site.json).
   Bu yerdagi matnlar bosh sahifa, "Men haqimda" sahifasi va footerda chiqadi.
   Ijtimoiy tarmoq havolalari endi bu yerda emas, "Ijtimoiy tarmoqlar" boʻlimida. */

const SettingsView = {
  html() {
    const site = AdminApp.cfg;
    return `<h1>Sayt sozlamalari</h1>
      <form class="form" id="settings-form">
        <div class="row">
          ${UI.field({ name: "name", label: "Sayt nomi (tepada koʻrinadi)", value: site.name })}
          ${UI.field({ name: "author", label: "Ism yoki taxallus", value: site.author })}
        </div>
        ${UI.field({ name: "tagline", label: "Qisqa shior", value: site.tagline })}
        ${UI.field({ name: "url", label: "Sayt manzili (SEO uchun)", value: site.url, placeholder: "https://jafaribnjurabek.netlify.app", hint: "Canonical va sitemap manzillari shu yerdan olinadi." })}
        ${UI.textarea({ name: "intro", label: "Bosh sahifadagi tanishtiruv", value: site.intro, rows: 4 })}
        ${UI.textarea({ name: "bio", label: "Qisqa tarjimai hol (footerda ham chiqadi)", value: site.bio, rows: 5 })}
        ${UI.textarea({ name: "about", label: "“Men haqimda” sahifasi", value: site.about, rows: 16, hint: "## sarlavha, oddiy matn, - roʻyxat, **qalin** ishlatiladi." })}
        ${UI.field({ name: "email", label: "Email (ixtiyoriy)", value: site.email, type: "email" })}
        <fieldset>
          <legend>Til va alifbo</legend>
          ${UI.select({
            name: "script",
            label: "Matn qaysi tilda yozilgan?",
            value: Alifbo.guess(`${site.tagline || ""} ${site.about || ""}`),
            items: Alifbo.options(),
            hint: "Rus yoki ingliz matni tegilinmaydi. Kirill avtomatik lotinga oʻgiriladi.",
          })}
          <p class="sb" style="flex-wrap:wrap"><button class="btn g" type="button" data-alifbo>Aylantirish</button></p>
          <p class="hint">Tugma matnni yangi harflarga oʻtkazadi. Saqlash siz bosgandan keyin boʻladi.</p>
        </fieldset>
        <p class="note">Ijtimoiy tarmoq havolalari va ranglari «Ijtimoiy tarmoqlar» boʻlimida boshqariladi. Telegram havolasi avtomatik shu boʻlimga koʻchirilgan.</p>
        ${UI.actions(['<button class="btn" type="submit">Saqlash</button>', '<button class="btn g" type="button" data-back>Bekor qilish</button>'])}
        ${UI.msgSlot()}
      </form>`;
  },

  bind() {
    const form = document.getElementById("settings-form");
    if (!form) return;
    $("[data-back]", form).onclick = () => AdminApp.go("posts");

    // Alifbo: tanlangan tilga qarab matnni yangi harflarga oʻtkazadi.
    const convertButton = $("[data-alifbo]", form);
    if (convertButton) {
      convertButton.onclick = () => {
        const mode = form.script.value;
        if (mode === "rus") {
          UI.message("Rus yoki ingliz matni tanlangan: matn tegilmadi.", "warn");
          return;
        }
        const count = Alifbo.convertFields(form, mode, ["name", "author", "tagline", "intro", "bio", "about"]);
        UI.message(
          count ? `Matn yangi alifboga oʻtkazildi (${count} maydon). Tekshirib, saqlang.` : "Oʻzgartirish kerak boʻlgan harf topilmadi.",
          count ? "ok" : ""
        );
      };
    }

    form.onsubmit = async (event) => {
      event.preventDefault();
      const data = UI.formValues(form);

      // Faqat maʼlum maydonlar saqlanadi (DEF roʻyxatidagi kalitlar).
      const site = Object.fromEntries(Object.keys(DEF).map((key) => [key, String(data[key] || "")]));

      if (site.url && !safeUrl(site.url)) {
        UI.message("Sayt manzili notoʻgʻri. https:// bilan boshlanishi kerak.", "warn");
        return;
      }

      UI.setBusy(form, true);
      UI.message("Saqlanmoqda…");
      try {
        await Store.write("content/site.json", site, "Sayt sozlamalari");
        AdminApp.cfg = { ...DEF, ...site };
        UI.message("Saqlandi. Netlify saytni 1-2 daqiqada yangilaydi.", "ok");
      } catch (error) {
        UI.message("Saqlab boʻlmadi: " + Store.friendlyError(error), "warn");
      } finally {
        UI.setBusy(form, false);
      }
    };
  },
};
