/* views/achievements.js: "Yutuqlar" boʻlimi.
   Yutuqlar content/achievements.json faylida saqlanadi. Ular maqolalardan alohida:
   yutuqda sana, kategoriya, tashkilot, joy va bir nechta rasm boʻladi.
   Tadbir va uchrashuvlar esa "Ijtimoiy faollik" boʻlimida (views/activity.js).

   Rasm yuklash Store.uploadImage() orqali — maqolalardagi bilan bir xil usul.
   Rasmlar images/ papkasida turadi, yutuq faqat ularning manzilini saqlaydi. */

const AchievementsView = {
  // Tahrirlash paytida rasmlar roʻyxati (oʻzgarishlar darhol koʻrinadi).
  images: [],

  /* ---------- Roʻyxat ---------- */

  list() {
    return `<h1>Yutuqlar</h1>
      <p class="muted">Bu yozuvlar saytning <a href="../yutuqlar" target="_blank" rel="noopener">/yutuqlar</a> sahifasida körinadi.</p>
      <p class="sb" style="flex-wrap:wrap"><button class="btn" type="button" data-new>Yangi yutuq</button></p>
      ${UI.msgSlot()}
      ${UI.searchBox({ value: AdminApp.state.q.achievements, placeholder: "Sarlavha, matn, sana yoki taşkilot…" })}
      <h2 id="ach-count">${AchievementsView.countText()}</h2>
      <div id="ach-rows">${AchievementsView.rows()}</div>`;
  },

  // Qidiruv soʻziga mos yozuvlar. Sarlavha, matn, sana, kategoriya va taşkilot tekshiriladi.
  filtered() {
    const query = AdminApp.state.q.achievements;
    const items = [...AdminApp.achievements].sort((a, b) => (b.date || "").localeCompare(a.date || ""));
    return items.filter((item) =>
      UI.matches(query, [
        item.title, item.summary, item.body, item.category, item.organization, item.location,
        item.date, fmt(item.date), UI.statusLabel(item.status),
      ])
    );
  },

  // Sarlavhadagi son: qidiruv boʻsh boʻlsa umumiy son, boʻlmasa topilganlar soni.
  countText() {
    const all = AdminApp.achievements.length;
    return AdminApp.state.q.achievements.trim()
      ? `Topilgan yozuvlar: ${AchievementsView.filtered().length} / ${all}`
      : `Yozuvlar (${all})`;
  },

  // Roʻyxat qatorlari. Qidiruv oʻzgarganda faqat shu qism qayta chiziladi.
  rows() {
    const items = AchievementsView.filtered();
    if (!items.length) {
      return AdminApp.achievements.length
        ? UI.noResults(AdminApp.state.q.achievements)
        : '<div class="note">Hozirça yutuq qöşilmagan. “Yangi yutuq” tugmasi bilan boşlang.</div>';
    }
    return items
      .map(
        (item) => `<div class="adm">
          <span>
            <strong>${esc(item.title)}</strong><br>
            <span class="d">${esc([fmt(item.date), item.category, item.organization].filter(Boolean).join(" · "))}</span><br>
            <span class="badge ${item.status === "published" ? "on" : "off"}">${esc(UI.statusLabel(item.status))}</span>
            ${item.order ? `<span class="d">Tartib: ${esc(item.order)}</span>` : ""}
          </span>
          <span class="row-actions">
            ${item.status === "published" ? `<a class="btn g sm" href="../yutuqlar/${encodeURIComponent(item.id)}" target="_blank" rel="noopener">Köriş</a>` : ""}
            <button class="btn g sm" type="button" data-edit="${esc(item.id)}">Tahrirlaş</button>
            <button class="btn g r sm" type="button" data-delete="${esc(item.id)}">Öçiriş</button>
          </span>
        </div>`
      )
      .join("");
  },

  // Roʻyxat qatorlaridagi tugmalar (qidiruvdan keyin qayta ulanadi).
  bindRows() {
    $$("[data-edit]").forEach((button) => {
      button.onclick = () => AdminApp.go("ach-editor", { id: button.dataset.edit });
    });
    $$("[data-delete]").forEach((button) => {
      button.onclick = async () => {
        if (!UI.confirm("Bu yutuq butunlay öçirilsinmi?")) return;
        UI.message("Öçirilmoqda…");
        try {
          AdminApp.achievements = AdminApp.achievements.filter((item) => item.id !== button.dataset.delete);
          await Store.write("content/achievements.json", AdminApp.achievements, "Yutuq öçirildi");
          AdminApp.go("achievements", {}, "Yutuq öçirildi.", "ok");
        } catch (error) {
          UI.message("Öçirib bölmadi: " + Store.friendlyError(error), "warn");
        }
      };
    });
  },

  /* ---------- Tahrirlash formasi ---------- */

  editor(id) {
    const existing = AdminApp.achievements.find((item) => item.id === id);
    const value = existing || {
      title: "",
      summary: "",
      body: "",
      date: new Date().toISOString().slice(0, 10),
      category: "",
      organization: "",
      location: "",
      url: "",
      status: "draft",
      order: 0,
      images: [],
    };

    // Rasmlar roʻyxatini holatga koʻchiramiz (yaratish/oʻchirish shu roʻyxatda boʻladi).
    AchievementsView.images = Array.isArray(value.images) ? value.images.map((image) => ({ ...image })) : [];

    const categoryHint = ACH_CATS.join(", ");
    // Matn qaysi alifboda ekanini taxmin qilamiz (yozuvda saqlangan boʻlsa, shuni olamiz).
    const script = value.script || Alifbo.guess(`${value.title || ""} ${value.summary || ""} ${value.body || ""}`);

    return `<h1>${existing ? "Yutuqni tahrirlaş" : "Yangi yutuq"}</h1>
      <!-- novalidate: brauzerning inglizcha xabarlari oʻrniga oʻzimizning oʻzbekcha xabarlar chiqadi. -->
      <form class="form" id="ach-form" novalidate>
        <fieldset>
          <legend>Asosiy maʼlumot</legend>
          ${UI.field({ name: "title", label: "Sarlavha", value: value.title, required: true, hint: "Masalan: “Yoş isteʼdodlar” tanlovi ğolibi" })}
          <div class="row">
            ${UI.field({ name: "date", label: "Sana", value: (value.date || "").slice(0, 10), type: "date" })}
            ${UI.field({ name: "category", label: "Kategoriya", value: value.category, hint: categoryHint })}
          </div>
          <div class="row">
            ${UI.select({
              name: "status",
              label: "Holati",
              value: value.status,
              items: [
                { value: "draft", label: "Qoralama — saytda körinmaydi" },
                { value: "published", label: "Eʼlon qilingan — saytda körinadi" },
                { value: "hidden", label: "Yaşirilgan — saytda körinmaydi" },
              ],
            })}
            ${UI.field({ name: "order", label: "Tartib raqami", value: value.order || 0, type: "number", hint: "0 boʻlsa, sana boʻyicha joylashadi." })}
          </div>
        </fieldset>

        <fieldset>
          <legend>Tavsif</legend>
          ${UI.textarea({ name: "summary", label: "Qisqa tavsif", value: value.summary, rows: 3, hint: "Kartoçkada körinadi." })}
          ${UI.textarea({ name: "body", label: "Töliq tavsif (ixtiyoriy)", value: value.body, rows: 10, hint: "## sarlavha, **qalin**, - roʻyxat ishlaydi." })}
        </fieldset>

        <fieldset>
          <legend>Taşkilot va havola</legend>
          <div class="row">
            ${UI.field({ name: "organization", label: "Taşkilot (ixtiyoriy)", value: value.organization })}
            ${UI.field({ name: "location", label: "Joy (ixtiyoriy)", value: value.location })}
          </div>
          ${UI.field({ name: "url", label: "Taşqi havola (ixtiyoriy)", value: value.url, placeholder: "https://...", hint: "Loyiha, taşkilot yoki manba sahifasi." })}
        </fieldset>

        <fieldset>
          <legend>Til va alifbo</legend>
          ${UI.select({
            name: "script",
            label: "Matn qaysi tilda yozilgan?",
            value: script,
            items: Alifbo.options(),
            hint: "Rus yoki ingliz matni tegilinmaydi. Kirill avtomatik lotinga ögiriladi.",
          })}
          <p class="sb" style="flex-wrap:wrap"><button class="btn g" type="button" data-alifbo>Aylantiriş</button></p>
          <p class="hint">Tugma matnni yangi harflarga ötkazadi. Saqlaş siz bosgandan keyin böladi.</p>
        </fieldset>

        <fieldset>
          <legend>Rasmlar</legend>
          <p class="hint">Birinçi rasm muqova sifatida işlatiladi. Rasm hajmi avtomatik kiçraytiriladi.</p>
          <p class="sb" style="flex-wrap:wrap">
            <label class="btn g" style="cursor:pointer">Rasm yuklaş<input type="file" accept="image/jpeg,image/png,image/webp" multiple data-upload-images hidden></label>
          </p>
          <div id="ach-images">${AchievementsView.imagesBlock()}</div>
        </fieldset>

        ${UI.actions([
          '<button class="btn" type="submit">Saqlaş</button>',
          '<button class="btn g" type="button" data-back>Bekor qiliş</button>',
          existing && existing.status === "published" ? `<a class="btn g" href="../yutuqlar/${encodeURIComponent(existing.id)}" target="_blank" rel="noopener">Saytda köriş</a>` : "",
        ])}
        ${UI.msgSlot()}
      </form>`;
  },

  // Rasmlar roʻyxati (preview, izoh, alt matn, tartib, oʻchirish).
  imagesBlock() {
    if (!AchievementsView.images.length) {
      return '<div class="note">Hozirça rasm yöq. “Rasm yuklaş” tugmasi bilan qöşing.</div>';
    }
    return AchievementsView.images
      .map(
        (image, index) => `<div class="img-row" data-index="${index}">
          <img src="${esc(Store.imageUrl(image.src))}" alt="" class="img-thumb">
          <div class="img-fields">
            <span class="d">${esc(image.src)}${index === 0 ? " · muqova" : ""}</span>
            ${UI.field({ name: `caption-${index}`, label: "Rasm izohi (ixtiyoriy)", value: image.caption || "" })}
            ${UI.field({ name: `alt-${index}`, label: "Alt matn (közi ojizlar uçun)", value: image.alt || "", hint: "Rasmda nima körinişini qisqa yozing." })}
            <span class="row-actions">
              <button class="btn g sm" type="button" data-move="up" data-index="${index}" ${index === 0 ? "disabled" : ""}>↑ Yuqoriga</button>
              <button class="btn g sm" type="button" data-move="down" data-index="${index}" ${index === AchievementsView.images.length - 1 ? "disabled" : ""}>↓ Pastga</button>
              <button class="btn g r sm" type="button" data-remove="${index}">Öçiriş</button>
            </span>
          </div>
        </div>`
      )
      .join("");
  },

  // Rasmlar blokini qayta chizadi (forma maydonlari saqlanib qoladi).
  refreshImages() {
    const box = document.getElementById("ach-images");
    if (!box) return;
    AchievementsView.collectImageFields();
    box.innerHTML = AchievementsView.imagesBlock();
    AchievementsView.bindImages();
  },

  // Formadagi izoh va alt matnlarni holatga koʻchiradi.
  collectImageFields() {
    AchievementsView.images.forEach((image, index) => {
      const caption = document.querySelector(`[name="caption-${index}"]`);
      const alt = document.querySelector(`[name="alt-${index}"]`);
      if (caption) image.caption = caption.value.trim();
      if (alt) image.alt = alt.value.trim();
    });
  },

  /* ---------- Hodisalar ---------- */

  bind() {
    const form = document.getElementById("ach-form");

    // Roʻyxat tugmalari.
    AchievementsView.bindRows();
    const newButton = document.querySelector("[data-new]");
    if (newButton) newButton.onclick = () => AdminApp.go("ach-editor", { id: null });

    // Qidiruv: yozilgan soʻzga qarab roʻyxatni darhol filtrlaydi.
    const search = $("[data-search]");
    if (search) {
      search.oninput = () => {
        AdminApp.state.q.achievements = search.value;
        const box = $("#ach-rows");
        if (box) {
          box.innerHTML = AchievementsView.rows();
          AchievementsView.bindRows();
        }
        const count = $("#ach-count");
        if (count) count.textContent = AchievementsView.countText();
      };
    }

    if (!form) return;

    $("[data-back]", form).onclick = () => AdminApp.go("achievements");
    AchievementsView.bindImages();

    // Rasm yuklash (bir nechta fayl birga).
    const uploadInput = $("[data-upload-images]", form);
    uploadInput.onchange = async () => {
      const files = [...(uploadInput.files || [])];
      if (!files.length) return;
      AchievementsView.collectImageFields();
      UI.setBusy(form, true);

      for (const file of files) {
        if (file.size > 8 * 1024 * 1024) {
          UI.message(`"${file.name}" juda katta (8 MB dan oşmasin).`, "warn");
          continue;
        }
        UI.message(`"${file.name}" yuklanmoqda…`);
        try {
          const path = await Store.uploadImage(file, (text) => UI.message(text));
          AchievementsView.images.push({ src: path, caption: "", alt: "" });
          AchievementsView.refreshImages();
        } catch (error) {
          UI.message("Rasmni yuklab bölmadi: " + Store.friendlyError(error), "warn");
        }
      }
      UI.setBusy(form, false);
      uploadInput.value = "";
      UI.message("Rasmlar yuklandi. Saqlaşni unutmang.", "ok");
    };

    // Alifbo: tanlangan tilga qarab matnni yangi harflarga oʻtkazadi.
    const convertButton = $("[data-alifbo]", form);
    if (convertButton) {
      convertButton.onclick = () => {
        const mode = form.script.value;
        if (mode === "rus") {
          UI.message("Rus yoki ingliz matni tanlangan: matn tegilmadi.", "warn");
          return;
        }
        const count = Alifbo.convertFields(form, mode, ["title", "summary", "category", "organization", "location", "body"]);
        UI.message(
          count ? `Matn yangi alifboga ötkazildi (${count} maydon). Tekşirib, saqlang.` : "Özgartiriş kerak bölgan harf topilmadi.",
          count ? "ok" : ""
        );
      };
    }

    // Saqlash.
    form.onsubmit = async (event) => {
      event.preventDefault();
      AchievementsView.collectImageFields();
      const data = UI.formValues(form);
      const title = String(data.title || "").trim();
      const urlValue = String(data.url || "").trim();

      if (!title) {
        UI.message("Sarlavhani yozing.", "warn");
        form.title.focus();
        return;
      }
      if (urlValue && !safeUrl(urlValue)) {
        UI.message("Taşqi havola notöğri. https:// bilan boşlanişi kerak.", "warn");
        return;
      }
      if (AchievementsView.images.some((image) => !/^images\/[A-Za-z0-9._-]+$/.test(image.src))) {
        UI.message("Rasmlardan birining manzili notöğri. Rasmni qaytadan yuklang.", "warn");
        return;
      }

      const existing = AdminApp.state.achievementId;
      const previous = AdminApp.achievements.find((item) => item.id === existing);
      const now = new Date().toISOString();

      const achievement = {
        id: existing || UI.uniqueId(title, AdminApp.achievements.map((item) => item.id)),
        title,
        summary: String(data.summary || "").trim(),
        body: String(data.body || ""),
        date: String(data.date || "").slice(0, 10),
        category: String(data.category || "").trim(),
        organization: String(data.organization || "").trim(),
        location: String(data.location || "").trim(),
        url: urlValue,
        images: AchievementsView.images.map((image) => ({
          src: image.src,
          caption: String(image.caption || "").trim(),
          alt: String(image.alt || "").trim() || title,
        })),
        status: ["draft", "published", "hidden"].includes(data.status) ? data.status : "draft",
        script: ["lotin", "kirill", "rus"].includes(data.script) ? data.script : "lotin",
        order: Number(data.order) || 0,
        createdAt: (previous && previous.createdAt) || now,
        updatedAt: now,
      };

      UI.setBusy(form, true);
      UI.message("Saqlanmoqda…");
      try {
        const index = AdminApp.achievements.findIndex((item) => item.id === achievement.id);
        if (index < 0) AdminApp.achievements.unshift(achievement);
        else AdminApp.achievements[index] = achievement;
        await Store.write("content/achievements.json", AdminApp.achievements, "Yutuq: " + achievement.title);
        AdminApp.go("achievements", {}, achievement.status === "published"
          ? "Saqlandi. Yutuq saytda körinadi (Netlify 1-2 daqiqada yangilaydi)."
          : "Saqlandi. Holati qoralama/yaşirilgan bölgani uçun saytda körinmaydi.", "ok");
      } catch (error) {
        UI.message("Saqlab bölmadi: " + Store.friendlyError(error), "warn");
        await AdminApp.loadData().catch(() => {});
      } finally {
        UI.setBusy(form, false);
      }
    };
  },

  // Rasmlar blokidagi tugmalar (har qayta chizilganda qayta ulanadi).
  bindImages() {
    $$("[data-remove]").forEach((button) => {
      button.onclick = () => {
        const index = Number(button.dataset.remove);
        if (!UI.confirm("Bu rasm yozuvdan olib taşlansinmi? Rasm fayli images/ papkasida qoladi, şuning uçun boşqa yozuvlar buzilmaydi.")) return;
        AchievementsView.collectImageFields();
        AchievementsView.images.splice(index, 1);
        AchievementsView.refreshImages();
      };
    });

    $$("[data-move]").forEach((button) => {
      button.onclick = () => {
        const index = Number(button.dataset.index);
        const target = button.dataset.move === "up" ? index - 1 : index + 1;
        if (target < 0 || target >= AchievementsView.images.length) return;
        AchievementsView.collectImageFields();
        const [item] = AchievementsView.images.splice(index, 1);
        AchievementsView.images.splice(target, 0, item);
        AchievementsView.refreshImages();
      };
    });
  },
};
