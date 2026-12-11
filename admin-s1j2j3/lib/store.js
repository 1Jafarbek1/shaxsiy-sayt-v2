/* lib/store.js: yozish panelining "ombor" qismi.
   Panel ikki usulda ishlashi mumkin:

   1) server (tavsiya etiladi) — Netlify Function orqali. Parol va GitHub tokeni
      serverda turadi, brauzerga koʻrinmaydi. Manzil: /api/admin
   2) github — eski usul: GitHub tokeni toʻgʻridan-toʻgʻri brauzerdan yuboriladi.
      Token faqat shu qurilmada saqlanadi, lekin u brauzerda koʻrinadi,
      shuning uchun bu usul zaxira (sinov) usuli hisoblanadi.

   Ikkala usul ham bir xil vazifani bajaradi: content/*.json fayllarini oʻqish,
   yozish va rasm yuklash. Shuning uchun qolgan kodlar usulni bilmaydi. */

const Store = (() => {
  const SERVER_URL = "/api/admin";
  const GITHUB_KEY = "gh-cfg";      // eski usul sozlamalari (repo, branch, token)
  const SESSION_KEY = "admin-session"; // server usulidan olingan vaqtinchalik kalit

  const state = {
    mode: null,        // "server" yoki "github"
    repo: "",
    branch: "main",
    token: "",
    session: "",
    sessionExpires: 0,
    shas: {},          // fayl -> GitHub versiyasi (sha)
    localImages: {},   // yangi yuklangan rasmlarning vaqtinchalik manzillari
  };

  /* ---------- Kichik yordamchilar ---------- */

  // Matnni base64 ga aylantiradi (GitHub API shu koʻrinishni talab qiladi).
  function encodeBase64(text) {
    const bytes = new TextEncoder().encode(text);
    let binary = "";
    bytes.forEach((byte) => (binary += String.fromCharCode(byte)));
    return btoa(binary);
  }

  // base64 dan matnni tiklaydi.
  function decodeBase64(text) {
    const binary = atob(String(text || "").replace(/\n/g, ""));
    const bytes = Uint8Array.from(binary, (char) => char.charCodeAt(0));
    return new TextDecoder().decode(bytes);
  }

  // Xatoni tushunarli oʻzbekcha matnga aylantiradi.
  function friendlyError(error) {
    if (error && error.offline) return "Serverga ulanib boʻlmadi. Internetni tekshiring.";
    const status = error && error.status;
    // Server oʻz xabarini yuborgan boʻlsa, shuni koʻrsatamiz (masalan "Parol notoʻgʻri").
    if (status === 401 && error.fromServer) return error.message;
    if (status === 401) return "Sessiya yoki parol eskirgan. Iltimos, qaytadan kiring.";
    if (status === 403) return "Ruxsat yetarli emas. GitHub tokenida “Contents: Read and write” boʻlishi kerak.";
    if (status === 404) return "Fayl yoki repo topilmadi. Repo nomi va branch toʻgʻriligini tekshiring.";
    if (status === 409 || status === 422) return "Maʼlumot boshqa joyda oʻzgargan. Sahifani yangilab, qaytadan urinib koʻring.";
    if (status === 413) return "Fayl hajmi juda katta.";
    if (status === 415) return "Fayl turi qabul qilinmadi. JPEG, PNG yoki WEBP yuklang.";
    if (status === 503) return "Server hali sozlanmagan. Netlify'dagi environment variables boʻlimini toʻldiring.";
    return (error && error.message) || "Nomaʼlum xato yuz berdi.";
  }

  // JSON javobni oʻqiydi; xato boʻlsa, xabar bilan xato tashlaydi.
  async function readResponse(response) {
    let body = {};
    try {
      body = await response.json();
    } catch (error) {
      body = {};
    }
    if (!response.ok || body.ok === false) {
      const error = new Error(body.error || `Server xatosi (${response.status})`);
      error.status = response.status;
      error.fromServer = true; // Server allaqachon oʻzbekcha xabar yuborgan.
      throw error;
    }
    return body;
  }

  // Serverga soʻrov yuboradi (parol va yozish amallari uchun).
  async function serverRequest(action, payload = {}) {
    let response;
    try {
      response = await fetch(SERVER_URL, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(state.session ? { Authorization: "Bearer " + state.session } : {}),
        },
        body: JSON.stringify({ action, ...payload }),
      });
    } catch (error) {
      const offline = new Error("Serverga ulanib boʻlmadi.");
      offline.offline = true;
      throw offline;
    }
    return readResponse(response);
  }

  /* ---------- GitHub usuli ---------- */

  // GitHub API ga soʻrov. Faqat "github" usulida ishlatiladi.
  async function githubRequest(path, options = {}) {
    const isRead = !options.method || options.method === "GET";
    const url =
      `https://api.github.com/repos/${state.repo}/contents/${path}` +
      (isRead ? `?ref=${encodeURIComponent(state.branch)}` : "");
    let response;
    try {
      response = await fetch(url, {
        ...options,
        headers: {
          Authorization: "Bearer " + state.token,
          Accept: "application/vnd.github+json",
          "Content-Type": "application/json",
        },
      });
    } catch (error) {
      const offline = new Error("GitHub'ga ulanib boʻlmadi.");
      offline.offline = true;
      throw offline;
    }
    const body = await response.json().catch(() => ({}));
    if (!response.ok) {
      const error = new Error(body.message || "GitHub xatosi (" + response.status + ")");
      error.status = response.status;
      throw error;
    }
    return body;
  }

  /* ---------- Ommaviy (tashqi) funksiyalar ---------- */

  return {
    get mode() {
      return state.mode;
    },
    get localImages() {
      return state.localImages;
    },
    get repoName() {
      return state.repo;
    },
    get branchName() {
      return state.branch;
    },

    // Server mavjudmi va sozlanganmi — kirish ekranida koʻrsatiladi.
    async ping() {
      try {
        return await serverRequest("ping");
      } catch (error) {
        return { ok: false, configured: false, offline: true };
      }
    },

    // Server usulida parol bilan kirish.
    async loginServer(password) {
      const result = await serverRequest("auth", { password });
      state.mode = "server";
      state.session = result.token;
      state.sessionExpires = result.expires;
      try {
        localStorage.setItem(SESSION_KEY, JSON.stringify({ token: result.token, expires: result.expires }));
      } catch (error) {
        /* Saqlash imkoni boʻlmasa ham sessiya ishlaydi. */
      }
    },

    // Oldin olingan sessiyani tiklaydi (sahifa yangilanganda qayta kirish kerak boʻlmasin).
    restoreServerSession() {
      try {
        const saved = JSON.parse(localStorage.getItem(SESSION_KEY) || "null");
        if (saved && saved.token && saved.expires > Date.now()) {
          state.mode = "server";
          state.session = saved.token;
          state.sessionExpires = saved.expires;
          return true;
        }
      } catch (error) {
        /* Bufer toza boʻlmasa, eʼtiborsiz qoldiramiz. */
      }
      return false;
    },

    // GitHub tokeni bilan kirish (eski usul).
    async loginGithub({ repo, branch, token }) {
      state.mode = "github";
      state.repo = String(repo || "").trim().replace(/^https:\/\/github\.com\//, "").replace(/\/$/, "");
      state.branch = String(branch || "").trim() || "main";
      state.token = String(token || "").trim();
      await this.read("content/posts.json"); // Ulanishni darhol tekshiramiz.
      try {
        localStorage.setItem(GITHUB_KEY, JSON.stringify({ repo: state.repo, branch: state.branch, token: state.token }));
      } catch (error) {
        /* Saqlash imkoni boʻlmasa ham ishlaydi. */
      }
    },

    // Saqlangan GitHub sozlamalarini oʻqiydi.
    savedGithubConfig() {
      try {
        return JSON.parse(localStorage.getItem(GITHUB_KEY) || "null");
      } catch (error) {
        return null;
      }
    },

    // Chiqish: sessiya va tokenni brauzerdan oʻchiradi.
    logout() {
      state.mode = null;
      state.session = "";
      state.token = "";
      state.repo = "";
      state.shas = {};
      try {
        localStorage.removeItem(SESSION_KEY);
        localStorage.removeItem(GITHUB_KEY);
      } catch (error) {
        /* Eʼtiborsiz. */
      }
    },

    // Agar sessiya tugagan boʻlsa, uni tozalaydi.
    sessionExpired() {
      return state.mode === "server" && state.sessionExpires && state.sessionExpires < Date.now();
    },

    // content/ faylini oʻqiydi: { data, sha }.
    async read(path) {
      if (state.mode === "server") {
        const result = await serverRequest("read", { path });
        state.shas[path] = result.sha;
        return { data: result.data, sha: result.sha };
      }
      const file = await githubRequest(path);
      const data = JSON.parse(decodeBase64(file.content));
      state.shas[path] = file.sha;
      return { data, sha: file.sha };
    },

    // content/ faylini saqlaydi (GitHub'ga yozadi, Netlify keyin saytni yangilaydi).
    async write(path, data, message) {
      if (state.mode === "server") {
        const result = await serverRequest("commit", { path, data, message });
        state.shas[path] = result.sha;
        return result;
      }
      let sha = state.shas[path];
      if (!sha) {
        try {
          sha = (await githubRequest(path)).sha;
        } catch (error) {
          if (error.status !== 404) throw error;
        }
      }
      const result = await githubRequest(path, {
        method: "PUT",
        body: JSON.stringify({
          message: message || "Admin panel: yangilanish",
          content: encodeBase64(JSON.stringify(data, null, 2) + "\n"),
          sha,
          branch: state.branch,
        }),
      });
      state.shas[path] = result.content.sha;
      return { ok: true, sha: result.content.sha };
    },

    // Rasmni kichraytiradi: eni yoki boʻyi 1600 pikseldan oshmasin.
    async shrinkImage(file) {
      try {
        const bitmap = await createImageBitmap(file);
        const scale = Math.min(1, 1600 / Math.max(bitmap.width, bitmap.height));
        if (scale === 1 && file.size < 700 * 1024) return file;
        const canvas = document.createElement("canvas");
        canvas.width = Math.round(bitmap.width * scale);
        canvas.height = Math.round(bitmap.height * scale);
        canvas.getContext("2d").drawImage(bitmap, 0, 0, canvas.width, canvas.height);
        const blob = await new Promise((resolve) => canvas.toBlob(resolve, "image/jpeg", 0.85));
        return blob || file;
      } catch (error) {
        return file; // Kichraytirish imkoni boʻlmasa, asl fayl yuboriladi.
      }
    },

    // Rasmni images/ papkasiga yuklaydi va manzilini qaytaradi: "images/abc-rasm.jpg".
    async uploadImage(file, onProgress = () => {}) {
      onProgress("Rasm tayyorlanmoqda…");
      const blob = await this.shrinkImage(file);
      const mime = ["image/jpeg", "image/png", "image/webp"].includes(blob.type) ? blob.type : "image/jpeg";
      const extension = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" }[mime];

      // Vaqtinchalik koʻrinish (rasm darhol koʻrinishi uchun).
      const previewUrl = URL.createObjectURL(blob);

      if (state.mode === "server") {
        onProgress("Serverga yuklanmoqda…");
        const base64 = await new Promise((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = () => resolve(String(reader.result).split(",")[1]);
          reader.onerror = () => reject(new Error("Rasmni oʻqib boʻlmadi."));
          reader.readAsDataURL(blob);
        });
        const result = await serverRequest("upload", { filename: file.name, mime, base64 });
        state.localImages[result.path] = previewUrl;
        return result.path;
      }

      // GitHub usuli: fayl nomi takrorlanmasligi uchun vaqt qoʻshiladi.
      onProgress("GitHub'ga yuklanmoqda…");
      const base = String(file.name)
        .replace(/\.[^.]+$/, "")
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-+|-+$/g, "")
        .slice(0, 24) || "rasm";
      const path = `images/${Date.now().toString(36)}-${base}.${extension}`;
      const content = await new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result).split(",")[1]);
        reader.onerror = () => reject(new Error("Rasmni oʻqib boʻlmadi."));
        reader.readAsDataURL(blob);
      });
      await githubRequest(path, {
        method: "PUT",
        body: JSON.stringify({ message: "Rasm: " + path, content, branch: state.branch }),
      });
      state.localImages[path] = previewUrl;
      return path;
    },

    // Rasmga havola: yangi yuklangan boʻlsa vaqtinchalik, aks holda oddiy manzil.
    imageUrl(path, prefix = "../") {
      const value = String(path || "");
      if (!value) return "";
      if (state.localImages[value]) return state.localImages[value];
      if (/^https?:\/\//.test(value)) return value;
      return prefix + value.replace(/^\.?\//, "");
    },

    friendlyError,
  };
})();
