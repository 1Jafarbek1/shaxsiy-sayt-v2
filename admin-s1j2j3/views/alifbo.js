/* views/alifbo.js: "Alifbo" boʻlimi.
   Bu yerda matnni qoʻlda sinab koʻrish mumkin: kirill yoki eski lotin matn
   kiritib, natijani darhol koʻrish. Saqlangan yozuvlar ham shu yerda koʻrinadi:
   qaysi yozuvda qaysi alifbo ishlatilgani va nima qilish kerakligi. */

const AlifboView = {
  html() {
    const stats = AlifboView.stats();

    return `<h1>Alifbo</h1>
      <p class="muted">Yangi harflar: <strong>oʻ → ö</strong>, <strong>gʻ → ğ</strong>,
        <strong>sh → ş</strong>, <strong>ch → ç</strong>.
        Kirill matni avval lotinga, keyin yangi harflarga oʻtkaziladi.
        Rus va ingliz matni tegilinmaydi.</p>

      <form class="form" id="af-form">
        ${UI.select({
          name: "mode",
          label: "Matn qaysi tilda?",
          value: "lotin",
          items: Alifbo.options(),
          hint: "Kirillni tanlasangiz, matn avtomatik lotinga oʻgiriladi.",
        })}
        ${UI.textarea({
          name: "matn",
          label: "Tekshirish uchun matn",
          value: "",
          rows: 8,
          hint: "Masalan: Тошкент шаҳрида ўқувчилар учун танлов бўлиб ўтди.",
        })}
        <p class="sb" style="flex-wrap:wrap">
          <button class="btn" type="submit">Aylantirish</button>
          <button class="btn g" type="button" data-copy>Natijani nusxalash</button>
          <button class="btn g" type="button" data-clear>Tozalash</button>
        </p>
        <label>Natija
          <output id="af-out" class="pv" style="display:block;min-height:2em"></output>
        </label>
        ${UI.msgSlot()}
      </form>

      <h2>Saqlangan yozuvlar</h2>
      <p class="muted">Roʻyxat yozuv matniga qarab tuzilgan. Har bir yozuvni ochib,
        “Aylantirish” tugmasini bossangiz, matn yangi alifboga oʻtadi.</p>
      ${stats}`;
  },

  // Yozuvlarni alifbo boʻyicha sanaydi va roʻyxat qiladi.
  stats() {
    const rows = [];

    AdminApp.posts.forEach((post) => {
      const entry = Alifbo.detect(`${post.title || ""} ${post.body || ""}`);
      rows.push({ view: "post-editor", id: post.id, title: post.title, type: post.type, entry });
    });
    AdminApp.activity.forEach((item) => {
      const entry = Alifbo.detect(`${item.title || ""} ${item.summary || ""} ${item.body || ""}`);
      rows.push({ view: "act-editor", id: item.id, title: item.title, type: "faollik", entry });
    });
    AdminApp.achievements.forEach((item) => {
      const entry = Alifbo.detect(`${item.title || ""} ${item.summary || ""} ${item.body || ""}`);
      rows.push({ view: "ach-editor", id: item.id, title: item.title, type: "yutuq", entry });
    });

    if (!rows.length) return '<div class="note">Hozircha yozuv yoʻq.</div>';

    const label = (found) => {
      if (found.cyrillic) return "kirill";
      if (found.oldLatin) return "eski lotin";
      if (found.newLatin) return "yangi harflar";
      return "belgi yoʻq";
    };

    const list = rows
      .map(
        (row) => `<div class="adm">
          <span>
            <strong>${esc(row.title || "(sarlavha yoʻq)")}</strong><br>
            <span class="d">${esc([TYPES[row.type] ? TYPES[row.type].one : "Yozuv", label(row.entry)].filter(Boolean).join(", "))}</span>
          </span>
          <span class="row-actions">
            <button class="btn g sm" type="button" data-open="${esc(row.view)}" data-id="${esc(row.id)}">Ochish</button>
          </span>
        </div>`
      )
      .join("");

    const oldCount = rows.filter((row) => row.entry.oldLatin).length;
    const cyrCount = rows.filter((row) => row.entry.cyrillic).length;

    return `<p class="muted">Jami: <strong>${rows.length}</strong>. Eski harfli: <strong>${oldCount}</strong>.
      Kirill harfli: <strong>${cyrCount}</strong>.</p>${list}`;
  },

  bind() {
    const form = document.getElementById("af-form");
    if (!form) return;

    const output = $("#af-out");
    const run = () => {
      const mode = form.mode.value;
      if (mode === "rus") {
        output.textContent = form.matn.value;
        UI.message("Rus yoki ingliz matni tanlangan: matn oʻzgarmadi.", "warn");
        return;
      }
      output.textContent = Alifbo.convert(form.matn.value, mode);
      UI.message("Tayyor. Natijani nusxalab, yozuvga qoʻyishingiz mumkin.", "ok");
    };

    form.onsubmit = (event) => {
      event.preventDefault();
      run();
    };

    $("[data-copy]", form).onclick = async () => {
      const text = output.textContent || "";
      if (!text) {
        UI.message("Avval matnni aylantiring.", "warn");
        return;
      }
      try {
        await navigator.clipboard.writeText(text);
        UI.message("Natija nusxalandi.", "ok");
      } catch (error) {
        UI.message("Nusxalab boʻlmadi. Matnni qoʻlda tanlab oling.", "warn");
      }
    };

    $("[data-clear]", form).onclick = () => {
      form.matn.value = "";
      output.textContent = "";
      UI.clearMessage();
    };

    // Roʻyxatdagi "Ochish" tugmalari tegishli yozuvni ochadi.
    $$("[data-open]").forEach((button) => {
      button.onclick = () => AdminApp.go(button.dataset.open, { id: button.dataset.id });
    });
  },
};
