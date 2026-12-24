/* views/posts.js: "Maqolalar" boʻlimi (yozuvlar roʻyxati va tahrirlash).
   Yozuvlar content/posts.json faylida saqlanadi. Rasm yuklash Store.uploadImage()
   orqali amalga oshiriladi: u rasmni kichraytirib, images/ papkasiga yozadi. */

const PostsView = {
  /* ---------- Roʻyxat ---------- */

  list() {
    return `<h1>Maqolalar va boşqa yozuvlar</h1>
      <p class="sb" style="flex-wrap:wrap"><button class="btn" type="button" data-new>Yangi yozuv</button></p>
      ${UI.msgSlot()}
      ${UI.searchBox({ value: AdminApp.state.q.posts, placeholder: "Sarlavha, matn, sana yoki teg…" })}
      <h2 id="posts-count">${PostsView.countText()}</h2>
      <div id="posts-rows">${PostsView.rows()}</div>`;
  },

  // Qidiruv soʻziga mos yozuvlar. Sarlavha, matn, sana, kategoriya va teglar tekshiriladi.
  filtered() {
    const query = AdminApp.state.q.posts;
    const posts = [...AdminApp.posts].sort((a, b) => (b.date || "").localeCompare(a.date || ""));
    return posts.filter((post) =>
      UI.matches(query, [
        post.title, post.excerpt, post.body, post.category, post.author, post.status,
        (post.tags || []).join(" "), post.date, fmt(post.date),
        post.draft ? "qoralama" : "eʼlon qilingan",
      ])
    );
  },

  // Sarlavhadagi son: qidiruv boʻsh boʻlsa umumiy son, boʻlmasa topilganlar soni.
  countText() {
    const all = AdminApp.posts.length;
    return AdminApp.state.q.posts.trim()
      ? `Topilgan yozuvlar: ${PostsView.filtered().length} / ${all}`
      : `Yozuvlar (${all})`;
  },

  // Roʻyxat qatorlari. Qidiruv oʻzgarganda faqat shu qism qayta chiziladi.
  rows() {
    const posts = PostsView.filtered();
    if (!posts.length) {
      return AdminApp.posts.length
        ? UI.noResults(AdminApp.state.q.posts)
        : '<div class="note">Hozirça yozuv yöq. “Yangi yozuv” tugmasi bilan boşlang.</div>';
    }
    return posts
      .map(
        (post) => `<div class="adm">
          <span>
            <strong>${esc(post.title)}</strong><br>
            <span class="d">${esc([TYPES[post.type] && TYPES[post.type].one, post.category, fmt(post.date), post.draft ? "qoralama" : "eʼlon qilingan"].filter(Boolean).join(", "))}</span>
          </span>
          <span class="row-actions">
            ${post.draft ? "" : `<a class="btn g sm" href="../${TYPES[post.type] ? TYPES[post.type].sec : "maqolalar"}/${encodeURIComponent(post.id)}" target="_blank" rel="noopener">Köriş</a>`}
            <button class="btn g sm" type="button" data-edit="${esc(post.id)}">Tahrirlaş</button>
          </span>
        </div>`
      )
      .join("");
  },

  // Roʻyxatdagi “Tahrirlaş” tugmalari (qidiruvdan keyin qayta ulanadi).
  bindRows() {
    $$("[data-edit]").forEach((button) => {
      button.onclick = () => AdminApp.go("post-editor", { id: button.dataset.edit });
    });
  },

  /* ---------- Tahrirlash formasi ---------- */

  editor(id) {
    const post = AdminApp.posts.find((item) => item.id === id);
    const value = post || {
      type: "maqola",
      date: new Date().toISOString().slice(0, 10),
      tags: [],
      body: "",
      draft: false,
      featured: false,
    };

    const typeOptions = Object.entries(TYPES).map(([key, type]) => ({ value: key, label: type.one }));
    // Matn qaysi alifboda ekanini taxmin qilamiz (yozuvda saqlangan boʻlsa, shuni olamiz).
    const script = value.script || Alifbo.guess(`${value.title || ""} ${value.body || ""}`);

    return `<h1>${post ? "Yozuvni tahrirlaş" : "Yangi yozuv"}</h1>
      <!-- novalidate: xato xabarlari oʻzbekcha boʻlishi uchun oʻz tekshiruvimiz ishlaydi. -->
      <form class="form" id="post-form" novalidate>
        <div class="row">
          ${UI.select({ name: "type", label: "Turi", value: value.type, items: typeOptions })}
          ${UI.field({ name: "date", label: "Sana", value: (value.date || "").slice(0, 10), type: "date" })}
        </div>
        ${UI.field({ name: "title", label: "Sarlavha", value: value.title || "", required: true })}
        ${UI.field({ name: "excerpt", label: "Qisqa tavsif (röyxatlarda körinadi)", value: value.excerpt || "" })}
        <div class="row">
          ${UI.field({ name: "category", label: "Kategoriya", value: value.category || "", hint: "Masalan: Fikrlar" })}
          ${UI.field({ name: "tags", label: "Teglar (vergul bilan)", value: (value.tags || []).join(", ") })}
        </div>
        <div class="row">
          ${UI.field({ name: "author", label: "Muallif (kitob uçun)", value: value.author || "" })}
          ${UI.field({ name: "status", label: "Holati (kitob uçun)", value: value.status || "", hint: "Masalan: Öqidim" })}
        </div>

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
          <p class="hint">Tugma matnni yangi harflarga ötkazadi. Saqlaş siz bosgandan keyin böladi, şuning uçun natijani öqib çiqing.</p>
        </fieldset>

        <fieldset>
          <legend>Muqova rasmi</legend>
          ${UI.field({ name: "cover", label: "Rasm manzili", value: value.cover || "", placeholder: "Yuklasangiz özi töladi" })}
          <img class="thumb" id="cover-preview" alt="" ${value.cover ? `src="${esc(Store.imageUrl(value.cover))}"` : "hidden"}>
          <p class="sb"><label class="btn g" style="cursor:pointer">Rasm yuklaş<input type="file" accept="image/jpeg,image/png,image/webp" data-upload="cover" hidden></label></p>
        </fieldset>

        ${UI.textarea({
          name: "body",
          label: "Matn",
          value: value.body || "",
          rows: 16,
          hint: "## sarlavha, **qalin**, *qiya*, [havola](https://...), - röyxat. Şeʼrda har satr yangi qatordan yoziladi.",
        })}
        <p class="sb" style="flex-wrap:wrap">
          <label class="btn g" style="cursor:pointer">Matnga rasm qöşiş<input type="file" accept="image/jpeg,image/png,image/webp" data-upload="body" hidden></label>
          <button class="btn g" type="button" data-preview>Körinişni tekşiriş</button>
        </p>
        <div class="pv prose" id="preview" hidden></div>

        ${UI.checkbox({ name: "featured", label: "Boş sahifada “tanlangan” sifatida körsatiş", checked: !!value.featured })}
        ${UI.checkbox({ name: "draft", label: "Qoralama (saytda körinmaydi)", checked: !!value.draft })}

        ${UI.actions([
          '<button class="btn" type="submit">Saqlaş</button>',
          '<button class="btn g" type="button" data-back>Bekor qiliş</button>',
          post ? '<button class="btn g r" type="button" data-delete>Öçiriş</button>' : "",
        ])}
        ${UI.msgSlot()}
      </form>`;
  },

  /* ---------- Hodisalar ---------- */

  bind() {
    const form = document.getElementById("post-form");

    // Roʻyxatdagi tugmalar.
    PostsView.bindRows();
    const addButton = $("[data-new]");
    if (addButton) addButton.onclick = () => AdminApp.go("post-editor", { id: null });

    // Qidiruv: yozilgan soʻzga qarab roʻyxatni darhol filtrlaydi.
    const search = $("[data-search]");
    if (search) {
      search.oninput = () => {
        AdminApp.state.q.posts = search.value;
        const box = $("#posts-rows");
        if (box) {
          box.innerHTML = PostsView.rows();
          PostsView.bindRows();
        }
        const count = $("#posts-count");
        if (count) count.textContent = PostsView.countText();
      };
    }

    if (!form) return;

    $("[data-back]", form).onclick = () => AdminApp.go("posts");

    // Rasm yuklash (muqova yoki matn ichiga).
    $$("[data-upload]", form).forEach((input) => {
      input.onchange = async () => {
        const file = input.files && input.files[0];
        if (!file) return;
        UI.message("Rasm yuklanmoqda…");
        try {
          const path = await Store.uploadImage(file, (text) => UI.message(text));
          if (input.dataset.upload === "cover") {
            form.cover.value = path;
            const preview = $("#cover-preview");
            preview.src = Store.imageUrl(path);
            preview.hidden = false;
          } else {
            const body = form.body;
            const position = body.selectionStart ?? body.value.length;
            body.value = `${body.value.slice(0, position)}\n\n![](${path})\n\n${body.value.slice(position)}`;
          }
          UI.message("Rasm yuklandi. Saqlaşni unutmang.", "ok");
        } catch (error) {
          UI.message("Rasmni yuklab bölmadi: " + Store.friendlyError(error), "warn");
        }
        input.value = "";
      };
    });

    // Koʻrinishni tekshirish.
    $("[data-preview]", form).onclick = () => {
      const box = $("#preview");
      box.hidden = !box.hidden;
      if (!box.hidden) box.innerHTML = md(form.body.value);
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
        const count = Alifbo.convertFields(form, mode, ["title", "excerpt", "category", "tags", "author", "status", "body"]);
        UI.message(
          count ? `Matn yangi alifboga ötkazildi (${count} maydon). Tekşirib, saqlang.` : "Özgartiriş kerak bölgan harf topilmadi.",
          count ? "ok" : ""
        );
      };
    }

    // Oʻchirish (ikki marta tasdiqlash bilan).
    const deleteButton = $("[data-delete]", form);
    if (deleteButton) {
      deleteButton.onclick = async () => {
        if (!UI.confirm("Bu yozuv butunlay öçirilsinmi? Bu amalni ortga qaytarib bölmaydi.")) return;
        UI.message("Öçirilmoqda…");
        try {
          AdminApp.posts = AdminApp.posts.filter((post) => post.id !== AdminApp.state.editingId);
          await Store.write("content/posts.json", AdminApp.posts, "Yozuv öçirildi");
          AdminApp.go("posts", {}, "Yozuv öçirildi.");
        } catch (error) {
          UI.message("Öçirib bölmadi: " + Store.friendlyError(error), "warn");
          await AdminApp.loadData().catch(() => {});
        }
      };
    }

    // Saqlash.
    form.onsubmit = async (event) => {
      event.preventDefault();
      const data = UI.formValues(form);
      const title = String(data.title || "").trim();
      if (!title) {
        UI.message("Sarlavhani yozing.", "warn");
        form.title.focus();
        return;
      }

      const existing = AdminApp.state.editingId && AdminApp.state.editingId !== "new" ? AdminApp.state.editingId : "";
      const post = {
        id: existing || UI.uniqueId(title, AdminApp.posts.map((item) => item.id)),
        type: data.type,
        title,
        date: data.date || new Date().toISOString().slice(0, 10),
        excerpt: String(data.excerpt || "").trim(),
        category: String(data.category || "").trim(),
        tags: String(data.tags || "").split(",").map((tag) => tag.trim()).filter(Boolean),
        author: String(data.author || "").trim(),
        status: String(data.status || "").trim(),
        cover: String(data.cover || "").trim(),
        body: String(data.body || ""),
        script: ["lotin", "kirill", "rus"].includes(data.script) ? data.script : "lotin",
        featured: !!data.featured,
        draft: !!data.draft,
      };

      UI.setBusy(form, true);
      UI.message("Saqlanmoqda…");
      try {
        const index = AdminApp.posts.findIndex((item) => item.id === post.id);
        if (index < 0) AdminApp.posts.unshift(post);
        else AdminApp.posts[index] = post;
        await Store.write("content/posts.json", AdminApp.posts, "Yozuv: " + post.title);
        AdminApp.go("posts", {}, "Saqlandi. Netlify saytni 1-2 daqiqada yangilaydi.");
      } catch (error) {
        UI.message("Saqlab bölmadi: " + Store.friendlyError(error), "warn");
        await AdminApp.loadData().catch(() => {});
      } finally {
        UI.setBusy(form, false);
      }
    };
  },
};
