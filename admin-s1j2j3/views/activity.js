/* views/activity.js: "Ijtimoiy faollik" boʻlimi.
   Bu yozuvlar content/activity.json faylida saqlanadi. Ular maqola va yutuqlardan
   alohida: tadbir, uchrashuv, suhbat yoki jamoaviy ish haqida yoziladi.
   Har bir yozuvda sana, kategoriya, tashkilot, joy va bir nechta rasm boʻladi.

   Rasm yuklash Store.uploadImage() orqali — yutuqlardagi bilan bir xil usul.
   Rasmlar images/ papkasida turadi, yozuv faqat ularning manzilini saqlaydi. */

const ActivityView = {
  // Tahrirlash paytida rasmlar roʻyxati (oʻzgarishlar darhol koʻrinadi).
  images: [],

  /* ---------- Roʻyxat ---------- */

  list() {
    const items = [...AdminApp.activity].sort((a, b) => (b.date || "").localeCompare(a.date || ""));
    const rows = items.length
      ? items
          .map(
            (item) => `<div class="adm">
              <span>
                <strong>${esc(item.title)}</strong><br>
                <span class="d">${esc([fmt(item.date), item.category, item.organization].filter(Boolean).join(" · "))}</span><br>
                <span class="badge ${item.status === "published" ? "on" : "off"}">${esc(UI.statusLabel(item.status))}</span>
                ${item.order ? `<span class="d">Tartib: ${esc(item.order)}</span>` : ""}
              </span>
              <span class="row-actions">
                ${item.status === "published" ? `<a class="btn g sm" href="../faollik/${encodeURIComponent(item.id)}" target="_blank" rel="noopener">Koʻrish</a>` : ""}
                <button class="btn g sm" type="button" data-edit="${esc(item.id)}">Tahrirlash</button>
                <button class="btn g r sm" type="button" data-delete="${esc(item.id)}">Oʻchirish</button>
              </span>
            </div>`
          )
          .join("")
      : '<div class="note">Hozircha yozuv qoʻshilmagan. “Yangi yozuv” tugmasi bilan boshlang.</div>';

    return `<h1>Ijtimoiy faollik</h1>
      <p class="muted">Bu yozuvlar saytning <a href="../faollik" target="_blank" rel="noopener">/faollik</a> sahifasida koʻrinadi.</p>
      <p class="sb" style="flex-wrap:wrap"><button class="btn" type="button" data-new>Yangi yozuv</button></p>
      ${UI.msgSlot()}
      <h2>Yozuvlar (${items.length})</h2>
      ${rows}`;
  },

  /* ---------- Tahrirlash formasi ---------- */

  editor(id) {
    const existing = AdminApp.activity.find((item) => item.id === id);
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

    // Rasmlar roʻyxatini holatga koʻchiramiz (qoʻshish/oʻchirish shu roʻyxatda boʻladi).
    ActivityView.images = Array.isArray(value.images) ? value.images.map((image) => ({ ...image })) : [];

    const categoryHint = ACT_CATS.join(", ");
    // Matn qaysi alifboda ekanini taxmin qilamiz (yozuvda saqlangan boʻlsa, shuni olamiz).
    const script = value.script || Alifbo.guess(`${value.title || ""} ${value.summary || ""} ${value.body || ""}`);

    return `<h1>${existing ? "Yozuvni tahrirlash" : "Yangi ijtimoiy faollik yozuvi"}</h1>
      <!-- novalidate: brauzerning inglizcha xabarlari oʻrniga oʻzimizning oʻzbekcha xabarlar chiqadi. -->
      <form class="form" id="act-form" novalidate>
        <fieldset>
          <legend>Asosiy maʼlumot</legend>
          ${UI.field({ name: "title", label: "Sarlavha", value: value.title, required: true, hint: "Masalan: “Yoshlar forumida ishtirok”" })}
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
                { value: "draft", label: "Qoralama — saytda koʻrinmaydi" },
                { value: "published", label: "Eʼlon qilingan — saytda koʻrinadi" },
                { value: "hidden", label: "Yashirilgan — saytda koʻrinmaydi" },
              ],
            })}
            ${UI.field({ name: "order", label: "Tartib raqami", value: value.order || 0, type: "number", hint: "0 boʻlsa, sana boʻyicha joylashadi." })}
          </div>
        </fieldset>

        <fieldset>
          <legend>Tavsif</legend>
          ${UI.textarea({ name: "summary", label: "Qisqa tavsif", value: value.summary, rows: 3, hint: "Kartochkada koʻrinadi." })}
          ${UI.textarea({ name: "body", label: "Toʻliq tavsif (ixtiyoriy)", value: value.body, rows: 10, hint: "## sarlavha, **qalin**, - roʻyxat ishlaydi." })}
        </fieldset>

        <fieldset>
          <legend>Tashkilot va havola</legend>
          <div class="row">
            ${UI.field({ name: "organization", label: "Tashkilot (ixtiyoriy)", value: value.organization })}
            ${UI.field({ name: "location", label: "Joy (ixtiyoriy)", value: value.location })}
          </div>
          ${UI.field({ name: "url", label: "Tashqi havola (ixtiyoriy)", value: value.url, placeholder: "https://...", hint: "Tadbir sahifasi yoki eʼlon manbasi." })}
        </fieldset>

        <fieldset>
          <legend>Til va alifbo</legend>
          ${UI.select({
            name: "script",
            label: "Matn qaysi tilda yozilgan?",
            value: script,
            items: Alifbo.options(),
            hint: "Rus yoki ingliz matni tegilinmaydi. Kirill avtomatik lotinga oʻgiriladi.",
          })}
          <p class="sb" style="flex-wrap:wrap"><button class="btn g" type="button" data-alifbo>Aylantirish</button></p>
          <p class="hint">Tugma matnni yangi harflarga oʻtkazadi. Saqlash siz bosgandan keyin boʻladi.</p>
        </fieldset>

        <fieldset>
          <legend>Rasmlar</legend>
          <p class="hint">Birinchi rasm muqova sifatida ishlatiladi. Rasm hajmi avtomatik kichraytiriladi.</p>
          <p class="sb" style="flex-wrap:wrap">
            <label class="btn g" style="cursor:pointer">Rasm yuklash<input type="file" accept="image/jpeg,image/png,image/webp" multiple data-upload-images hidden></label>
          </p>
          <div id="act-images">${ActivityView.imagesBlock()}</div>
        </fieldset>

        ${UI.actions([
          '<button class="btn" type="submit">Saqlash</button>',
          '<button class="btn g" type="button" data-back>Bekor qilish</button>',
          existing && existing.status === "published" ? `<a class="btn g" href="../faollik/${encodeURIComponent(existing.id)}" target="_blank" rel="noopener">Saytda koʻrish</a>` : "",
        ])}
        ${UI.msgSlot()}
      </form>`;
  },

  // Rasmlar roʻyxati (preview, izoh, alt matn, tartib, oʻchirish).
  imagesBlock() {
    if (!ActivityView.images.length) {
      return '<div class="note">Hozircha rasm yoʻq. “Rasm yuklash” tugmasi bilan qoʻshing.</div>';
    }
    return ActivityView.images
      .map(
        (image, index) => `<div class="img-row" data-index="${index}">
          <img src="${esc(Store.imageUrl(image.src))}" alt="" class="img-thumb">
          <div class="img-fields">
            <span class="d">${esc(image.src)}${index === 0 ? " · muqova" : ""}</span>
            ${UI.field({ name: `caption-${index}`, label: "Rasm izohi (ixtiyoriy)", value: image.caption || "" })}
            ${UI.field({ name: `alt-${index}`, label: "Alt matn (koʻzi ojizlar uchun)", value: image.alt || "", hint: "Rasmda nima koʻrinishini qisqa yozing." })}
            <span class="row-actions">
              <button class="btn g sm" type="button" data-move="up" data-index="${index}" ${index === 0 ? "disabled" : ""}>↑ Yuqoriga</button>
              <button class="btn g sm" type="button" data-move="down" data-index="${index}" ${index === ActivityView.images.length - 1 ? "disabled" : ""}>↓ Pastga</button>
              <button class="btn g r sm" type="button" data-remove="${index}">Oʻchirish</button>
            </span>
          </div>
        </div>`
      )
      .join("");
  },

  // Rasmlar blokini qayta chizadi (forma maydonlari saqlanib qoladi).
  refreshImages() {
    const box = document.getElementById("act-images");
    if (!box) return;
    ActivityView.collectImageFields();
    box.innerHTML = ActivityView.imagesBlock();
    ActivityView.bindImages();
  },

  // Formadagi izoh va alt matnlarni holatga koʻchiradi.
  collectImageFields() {
    ActivityView.images.forEach((image, index) => {
      const caption = document.querySelector(`[name="caption-${index}"]`);
      const alt = document.querySelector(`[name="alt-${index}"]`);
      if (caption) image.caption = caption.value.trim();
      if (alt) image.alt = alt.value.trim();
    });
  },

  /* ---------- Hodisalar ---------- */

  bind() {
    const form = document.getElementById("act-form");

    // Roʻyxat tugmalari.
    $$("[data-edit]").forEach((button) => {
      button.onclick = () => AdminApp.go("act-editor", { id: button.dataset.edit });
    });
    $$("[data-delete]").forEach((button) => {
      button.onclick = async () => {
        if (!UI.confirm("Bu yozuv butunlay oʻchirilsinmi?")) return;
        UI.message("Oʻchirilmoqda…");
        try {
          AdminApp.activity = AdminApp.activity.filter((item) => item.id !== button.dataset.delete);
          await Store.write("content/activity.json", AdminApp.activity, "Ijtimoiy faollik yozuvi oʻchirildi");
          AdminApp.go("activity", {}, "Yozuv oʻchirildi.", "ok");
        } catch (error) {
          UI.message("Oʻchirib boʻlmadi: " + Store.friendlyError(error), "warn");
        }
      };
    });
    const newButton = document.querySelector("[data-new]");
    if (newButton) newButton.onclick = () => AdminApp.go("act-editor", { id: null });

    if (!form) return;

    $("[data-back]", form).onclick = () => AdminApp.go("activity");
    ActivityView.bindImages();

    // Rasm yuklash (bir nechta fayl birga).
    const uploadInput = $("[data-upload-images]", form);
    uploadInput.onchange = async () => {
      const files = [...(uploadInput.files || [])];
      if (!files.length) return;
      ActivityView.collectImageFields();
      UI.setBusy(form, true);

      for (const file of files) {
        if (file.size > 8 * 1024 * 1024) {
          UI.message(`"${file.name}" juda katta (8 MB dan oshmasin).`, "warn");
          continue;
        }
        UI.message(`"${file.name}" yuklanmoqda…`);
        try {
          const path = await Store.uploadImage(file, (text) => UI.message(text));
          ActivityView.images.push({ src: path, caption: "", alt: "" });
          ActivityView.refreshImages();
        } catch (error) {
          UI.message("Rasmni yuklab boʻlmadi: " + Store.friendlyError(error), "warn");
        }
      }
      UI.setBusy(form, false);
      uploadInput.value = "";
      UI.message("Rasmlar yuklandi. Saqlashni unutmang.", "ok");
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
          count ? `Matn yangi alifboga oʻtkazildi (${count} maydon). Tekshirib, saqlang.` : "Oʻzgartirish kerak boʻlgan harf topilmadi.",
          count ? "ok" : ""
        );
      };
    }

    // Saqlash.
    form.onsubmit = async (event) => {
      event.preventDefault();
      ActivityView.collectImageFields();
      const data = UI.formValues(form);
      const title = String(data.title || "").trim();
      const urlValue = String(data.url || "").trim();

      if (!title) {
        UI.message("Sarlavhani yozing.", "warn");
        form.title.focus();
        return;
      }
      if (urlValue && !safeUrl(urlValue)) {
        UI.message("Tashqi havola notoʻgʻri. https:// bilan boshlanishi kerak.", "warn");
        return;
      }
      if (ActivityView.images.some((image) => !/^images\/[A-Za-z0-9._-]+$/.test(image.src))) {
        UI.message("Rasmlardan birining manzili notoʻgʻri. Rasmni qaytadan yuklang.", "warn");
        return;
      }

      const existing = AdminApp.state.activityId;
      const previous = AdminApp.activity.find((item) => item.id === existing);
      const now = new Date().toISOString();

      const entry = {
        id: existing || UI.uniqueId(title, AdminApp.activity.map((item) => item.id)),
        title,
        summary: String(data.summary || "").trim(),
        body: String(data.body || ""),
        date: String(data.date || "").slice(0, 10),
        category: String(data.category || "").trim(),
        organization: String(data.organization || "").trim(),
        location: String(data.location || "").trim(),
        url: urlValue,
        images: ActivityView.images.map((image) => ({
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
        const index = AdminApp.activity.findIndex((item) => item.id === entry.id);
        if (index < 0) AdminApp.activity.unshift(entry);
        else AdminApp.activity[index] = entry;
        await Store.write("content/activity.json", AdminApp.activity, "Ijtimoiy faollik: " + entry.title);
        AdminApp.go("activity", {}, entry.status === "published"
          ? "Saqlandi. Yozuv saytda koʻrinadi (Netlify 1-2 daqiqada yangilaydi)."
          : "Saqlandi. Holati qoralama/yashirilgan boʻlgani uchun saytda koʻrinmaydi.", "ok");
      } catch (error) {
        UI.message("Saqlab boʻlmadi: " + Store.friendlyError(error), "warn");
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
        if (!UI.confirm("Bu rasm yozuvdan olib tashlansinmi? Rasm fayli images/ papkasida qoladi, shuning uchun boshqa yozuvlar buzilmaydi.")) return;
        ActivityView.collectImageFields();
        ActivityView.images.splice(index, 1);
        ActivityView.refreshImages();
      };
    });

    $$("[data-move]").forEach((button) => {
      button.onclick = () => {
        const index = Number(button.dataset.index);
        const target = button.dataset.move === "up" ? index - 1 : index + 1;
        if (target < 0 || target >= ActivityView.images.length) return;
        ActivityView.collectImageFields();
        const [item] = ActivityView.images.splice(index, 1);
        ActivityView.images.splice(target, 0, item);
        ActivityView.refreshImages();
      };
    });
  },
};
