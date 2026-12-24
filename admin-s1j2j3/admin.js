/* admin.js: yozish panelining kirish nuqtasi.
   Vazifasi: ulanish (parol yoki GitHub token), maʼlumotlarni yuklash,
   boʻlimlar orasida oʻtish va ekranni chizish.

   Boʻlimlar alohida fayllarda:
     views/posts.js         — maqola, sheʼr, xotira, kitob yozuvlari
     views/activity.js      — ijtimoiy faollik yozuvlari (rasmlar bilan)
     views/achievements.js  — yutuqlar (sertifikat, mukofot)
     views/social.js        — 20 ijtimoiy tarmoq kartochkasi
     views/settings.js      — saytning umumiy sozlamalari
   Maʼlumot bilan ishlash: lib/store.js. Kichik yordamchilar: lib/ui.js. */

const AdminApp = {
  // Hozirgi holat: qaysi boʻlim ochilgan va nima tahrirlanmoqda.
  state: {
    view: "posts",
    editingId: null,     // tahrirlanayotgan yozuv id si
    activityId: null,    // tahrirlanayotgan ijtimoiy faollik yozuvi id si
    achievementId: null, // tahrirlanayotgan yutuq id si
    q: { posts: "", activity: "", achievements: "" }, // roʻyxatlardagi qidiruv soʻzlari
    serverInfo: { ok: false, configured: false }, // /api/admin holati
  },

  cfg: { ...DEF },
  posts: [],
  social: [],
  activity: [],
  achievements: [],

  /* ---------- Ishga tushirish ---------- */

  async start() {
    initTheme();
    this.state.serverInfo = await Store.ping();

    // Oldin serverga kirilgan boʻlsa, sessiya tiklanadi.
    if (Store.restoreServerSession()) {
      try {
        await this.loadData();
        this.render();
        return;
      } catch (error) {
        Store.logout();
      }
    }

    // Eski usul sozlamalari saqlangan boʻlsa, avtomatik ulanishga urinamiz.
    const saved = Store.savedGithubConfig();
    if (saved && saved.token) {
      try {
        await Store.loginGithub(saved);
        await this.loadData();
        this.render();
        return;
      } catch (error) {
        Store.logout();
      }
    }

    this.loginScreen();
  },

  /* ---------- Kirish ekrani ---------- */

  loginScreen(message = "", type = "") {
    const info = this.state.serverInfo;
    const savedRepo = (Store.savedGithubConfig() || {}).repo || "";

    const serverBlock = info.configured
      ? `<form class="form" id="login-server">
          <label>Panel paroli
            <input name="password" type="password" autocomplete="current-password" required>
          </label>
          ${UI.actions(['<button class="btn" type="submit">Kiriş</button>'])}
        </form>`
      : `<div class="note">
          Server hali sozlanmagan yoki sayt Netlify'da emas.
          Netlify'da <strong>ADMIN_PASSWORD</strong>, <strong>GITHUB_TOKEN</strong> va <strong>GITHUB_REPO</strong>
          qiymatlarini kiriting (README'da batafsil yozilgan). Şundan keyin bu yerda parol maydoni çiqadi.
        </div>`;

    $("#app").innerHTML = `<h1>Yoziş paneliga kiriş</h1>
      <p class="muted">Bu sahifa faqat siz uçun. Kirgandan keyin yozuv, yutuq va ijtimoiy tarmoq sozlamalarini boşqarasiz.</p>
      <h2>1-usul: server orqali (tavsiya etiladi)</h2>
      <p class="muted">Parol va GitHub tokeni serverda saqlanadi, brauzerga körinmaydi.</p>
      ${serverBlock}
      <h2>2-usul: GitHub token bilan (zaxira)</h2>
      <details class="note">
        <summary>Bu usulni faqat server işlamasa işlating</summary>
        <p>Token brauzerda saqlanadi. Boşqa kompyuterda işlatib bölmaydi va uni heç kimga bermang.</p>
        <form class="form" id="login-github">
          ${UI.field({ name: "repo", label: "Repo (foydalanuvçi/repo-nomi)", value: savedRepo, placeholder: "foydalanuvchi/shaxsiy-sayt" })}
          ${UI.field({ name: "branch", label: "Branch", value: "main" })}
          <label>Token<input name="token" type="password" autocomplete="off"></label>
          ${UI.actions(['<button class="btn g" type="submit">GitHub bilan ulaniş</button>'])}
        </form>
      </details>
      ${UI.msgSlot()}`;

    if (message) UI.message(message, type);

    const serverForm = $("#login-server");
    if (serverForm) {
      serverForm.onsubmit = async (event) => {
        event.preventDefault();
        UI.setBusy(serverForm, true);
        UI.message("Tekşirilmoqda…");
        try {
          await Store.loginServer(serverForm.password.value);
          await this.loadData();
          this.render();
        } catch (error) {
          UI.message(Store.friendlyError(error), "warn");
          UI.setBusy(serverForm, false);
        }
      };
    }

    const githubForm = $("#login-github");
    if (githubForm) {
      githubForm.onsubmit = async (event) => {
        event.preventDefault();
        UI.setBusy(githubForm, true);
        UI.message("Ulanmoqda…");
        try {
          await Store.loginGithub({
            repo: githubForm.repo.value,
            branch: githubForm.branch.value,
            token: githubForm.token.value,
          });
          await this.loadData();
          this.render();
        } catch (error) {
          UI.message(Store.friendlyError(error), "warn");
          UI.setBusy(githubForm, false);
        }
      };
    }
  },

  /* ---------- Maʼlumotlarni yuklash ---------- */

  async loadData() {
    const site = await Store.read("content/site.json");
    const posts = await Store.read("content/posts.json");
    const social = await Store.read("content/social.json").catch((error) => (error.status === 404 ? { data: [] } : Promise.reject(error)));
    const activity = await Store.read("content/activity.json").catch((error) => (error.status === 404 ? { data: [] } : Promise.reject(error)));
    const achievements = await Store.read("content/achievements.json").catch((error) => (error.status === 404 ? { data: [] } : Promise.reject(error)));

    this.cfg = { ...DEF, ...(site.data || {}) };
    this.posts = Array.isArray(posts.data) ? posts.data : [];
    this.social = normalizeSocialConfig(social.data);
    this.activity = Array.isArray(activity.data) ? activity.data : [];
    this.achievements = Array.isArray(achievements.data) ? achievements.data : [];
  },

  /* ---------- Boʻlimlar orasida oʻtish ---------- */

  go(view, params = {}, message = "", type = "") {
    this.state.view = view;
    if (view === "post-editor") this.state.editingId = params.id || null;
    if (view === "act-editor") this.state.activityId = params.id || null;
    if (view === "ach-editor") this.state.achievementId = params.id || null;
    this.render(message, type);
    scrollTo(0, 0);
  },

  /* ---------- Ekranni chizish ---------- */

  render(message = "", type = "") {
    // Sessiya tugagan boʻlsa, qaytadan kirishni soʻraymiz.
    if (Store.sessionExpired()) {
      Store.logout();
      this.loginScreen("Sessiya muddati tugagan. Qaytadan kiring.", "warn");
      return;
    }

    const views = {
      posts: () => PostsView.list(),
      "post-editor": () => PostsView.editor(this.state.editingId),
      activity: () => ActivityView.list(),
      "act-editor": () => ActivityView.editor(this.state.activityId),
      achievements: () => AchievementsView.list(),
      "ach-editor": () => AchievementsView.editor(this.state.achievementId),
      social: () => SocialView.html(),
      alifbo: () => AlifboView.html(),
      settings: () => SettingsView.html(),
    };
    const view = views[this.state.view] || views.posts;

    $("#app").innerHTML = this.nav() + view();

    // Menyu tugmalari. Tahrirlash oynasi ham oʻz boʻlimiga tegishli deb belgilanadi.
    const activeSection = { "post-editor": "posts", "act-editor": "activity", "ach-editor": "achievements" }[this.state.view] || this.state.view;
    $$("[data-nav]").forEach((button) => {
      button.onclick = () => this.go(button.dataset.nav);
      if (button.dataset.nav === activeSection) button.setAttribute("aria-current", "page");
    });
    $$("[data-logout]").forEach((button) => {
      button.onclick = () => {
        if (!UI.confirm("Paneldan çiqilsinmi? Sozlamalar va yozuvlar saqlanib qoladi.")) return;
        Store.logout();
        this.loginScreen("Çiqdingiz.");
      };
    });

    // Tanlangan boʻlimning hodisalarini ulaymiz.
    if (this.state.view === "posts" || this.state.view === "post-editor") PostsView.bind();
    if (this.state.view === "activity" || this.state.view === "act-editor") ActivityView.bind();
    if (this.state.view === "achievements" || this.state.view === "ach-editor") AchievementsView.bind();
    if (this.state.view === "social") SocialView.bind();
    if (this.state.view === "alifbo") AlifboView.bind();
    if (this.state.view === "settings") SettingsView.bind();

    if (message) UI.message(message, type);
  },

  // Panel tepasidagi menyu.
  nav() {
    const items = [
      { view: "posts", label: "Yozuvlar" },
      { view: "activity", label: "Ijtimoiy faollik" },
      { view: "achievements", label: "Yutuqlar" },
      { view: "social", label: "Ijtimoiy tarmoqlar" },
      { view: "alifbo", label: "Alifbo" },
      { view: "settings", label: "Sayt sozlamalari" },
    ];
    return `<nav class="anav" aria-label="Panel bölimlari">
      ${items.map((item) => `<button type="button" data-nav="${item.view}">${esc(item.label)}</button>`).join("")}
      <a href="../" target="_blank" rel="noopener">Saytni oçiş</a>
      <button type="button" class="danger" data-logout>Çiqiş</button>
    </nav>`;
  },
};

/* Sahifa ochilganda ishga tushadi. */
AdminApp.start();
