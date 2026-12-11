# Shaxsiy sayt — toʻliq qoʻllanma (oʻzbekcha)

Bu sayt — Ja'far ibn Jurabekning shaxsiy sahifasi: maqolalar, sheʼrlar, xotira, kitoblar,
„Ijtimoiy faollik“ va „Yutuqlar“ boʻlimlari hamda ijtimoiy tarmoq kartochkalari. Sayt
Netlify'da joylashgan, kod esa GitHub'da turadi.

Hammasi oddiy HTML, CSS va JavaScript. Hech qanday freymvork yoʻq, shuning uchun
kodni oʻqish oson. Yagona „server“ qismi — Netlify Function
(`netlify/functions/admin.js`), u admin panelning saqlash ishini bajaradi.

---

## 1. Sayt nima qiladi

| Boʻlim | Manzil | Mazmuni |
|---|---|---|
| Bosh sahifa | `/` | Tanishtiruv, boʻlimlar, tanlangan yozuvlar, sheʼr, faollik, yutuqlar, ijtimoiy tarmoqlar |
| Maqolalar | `/maqolalar` | Fikrlar va esselar |
| Sheʼrlar | `/sherlar` | Original sheʼrlar |
| Xotira | `/xotira` | Esda qolarlik voqealar va muhim lahzalar |
| Kitoblar | `/kitoblar` | Oʻqilgan kitoblar va fikrlar |
| Ijtimoiy faollik | `/faollik` | Tadbirlar, uchrashuvlar, suhbatlar (rasmlar bilan) |
| Yutuqlar | `/yutuqlar` | Sertifikatlar, mukofotlar, diplomlar (rasmlar bilan) |
| Men haqimda | `/haqimda` | Tarjimai hol va ijtimoiy tarmoqlar |
| Qidiruv | `/qidiruv` | Lotin va kirill alifbosida qidirish |
| Admin panel | `/admin` | Yozuv, faollik, yutuq va sozlamalarni boshqarish |

Har bir yozuv va yutuqning oʻz manzili bor: masalan `/maqolalar/namuna-maqola`.
Bu qidiruv tizimlari va havola ulashish uchun qulay.

---

## 2. Papka tuzilishi

```
.
├── index.html                 # Saytning yagona skeleti (sarlavha, menyu, footer)
├── 404.html                   # Manzil topilmaganda koʻrsatiladigan zaxira sahifa
├── robots.txt                 # Qidiruv tizimlari uchun koʻrsatma
├── sitemap.xml                # Saytdagi manzillar roʻyxati (avtomatik yasaladi)
├── netlify.toml               # Netlify sozlamalari: build, redirect, header
│
├── css/
│   ├── site.css               # Ommaviy sayt dizayni
│   └── style.css              # Admin panel dizayni
│
├── js/
│   ├── common.js              # Umumiy yordamchilar: esc, sana, qidiruv, Markdown
│   ├── social.js              # 20 platforma standarti va kartochka chizish
│   ├── social-icons.js        # Platforma belgilari (logotiplar, simple-icons)
│   └── app.js                 # Sayt: manzillar, sahifalar, qidiruv
│
├── admin-s1j2j3/              # Admin panel (manzil: /admin)
│   ├── index.html
│   ├── admin.js               # Kirish, menyu, ekranlarni boshqarish
│   ├── lib/ui.js              # Maydonlar, xabarlar, tasdiqlash
│   ├── lib/store.js           # Oʻqish/yozish: server yoki GitHub tokeni
│   └── views/                 # posts.js, activity.js, achievements.js, social.js, settings.js
│
├── content/                   # Barcha matn va sozlamalar (JSON)
│   ├── site.json              # Ism, shior, tarjimai hol, sayt manzili
│   ├── posts.json             # Maqola, sheʼr, xotira va kitoblar
│   ├── social.json            # 20 ijtimoiy tarmoq sozlamasi
│   ├── activity.json          # Ijtimoiy faollik yozuvlari (tadbirlar, uchrashuvlar)
│   └── achievements.json      # Yutuqlar (sertifikat, mukofot)
│
├── images/                    # Barcha rasmlar (panel oʻzi yuklaydi)
├── netlify/functions/admin.js # Server: parol tekshirish + GitHub'ga yozish
└── tools/build-sitemap.js     # sitemap.xml ni yangilaydi (build paytida)
```

`admin-s1j2j3` nomi ataylab shunday: uni yodlash qiyin, shuning uchun tasodifiy
odam panelni topmaydi. Lekin bu **haqiqiy himoya emas** — asosiy himoya parol
(faqat serverda) va Netlify Function.

---

## 3. Muhim fayllar nima qiladi

- **`js/common.js`** — hamma joyda ishlatiladigan kichik funksiyalar. Eng muhimi
  `esc()`: foydalanuvchi kiritgan matnni xavfsiz HTML ga aylantiradi. `norm()` esa
  qidiruv uchun matnni bir xil koʻrinishga keltiradi (kirillni lotinga oʻgiradi,
  apostroflarni olib tashlaydi).
- **`js/social.js`** — 20 platformaning standart sozlamalari va kartochka
  chizadigan funksiyalar. Bosh sahifa, „Men haqimda“ va footer faqat shu fayldagi
  funksiyalarni chaqiradi, shuning uchun koʻrinish hamma joyda bir xil.
- **`js/app.js`** — manzilni (URL) oʻqib, kerakli sahifani chizadi. Ichki
  havolalar bosilganda sahifa toʻliq qayta yuklanmaydi (tez ishlaydi), lekin
  manzil baribir oʻzgaradi: `/maqolalar/abc`.
- **`admin-s1j2j3/lib/store.js`** — panelning „qoʻli“. Ikki rejimda ishlaydi:
  server (parol) yoki GitHub tokeni. Qolgan fayllar farqni sezmaydi.
- **`netlify/functions/admin.js`** — parolni tekshiradi, maʼlumotni tekshiradi va
  GitHub'ga yozadi. GitHub tokeni faqat shu yerda, Netlify sozlamalarida turadi.

---

## 4. Kompyuterda ochish

Muhim: faylni ikki marta bosib ochib boʻlmaydi (`file://` manzildan maʼlumot
yuklanmaydi). Kichik server kerak.

**Eng oson usul (Netlify buyruqlari bilan):**

```bash
npx netlify-cli dev
```

Bu usul `/maqolalar/abc` kabi manzillarni ham, admin panelning server qismini ham
ishga tushiradi (parol va GitHub tokeni boʻlmasa, panel GitHub token usulida
ishlaydi).

**Oddiy usul (faqat saytni koʻrish):**

```bash
python3 -m http.server 3000
```

Soʻng brauzerda `http://localhost:3000` ni oching. Kamchiligi: ichki sahifada
(F5) yangilasangiz 404 chiqadi, chunki oddiy server bunday manzillarni bilmaydi.

---

## 5. Build va tekshirish

Sayt uchun alohida build kerak emas. Netlify har safar quyidagini bajaradi:

```bash
node tools/build-sitemap.js
```

Bu buyruq `sitemap.xml` ni `content/` dagi maʼlumotdan qayta yasaydi. Qoʻlda ham
ishga tushirsangiz boʻladi.

Foydali tekshiruvlar:

```bash
node --check js/app.js                      # sintaksis xatosi bormi
node --check netlify/functions/admin.js
node tools/build-sitemap.js                 # sitemap yangilanadi
```

---

## 6. Admin panel qanday ishlaydi

Manzil: `https://sayt-manzilingiz/admin` (yoki `/admin-s1j2j3/`).
Panelga kirishning ikki usuli bor.

### 6.1. Server usuli (tavsiya etiladi)

1. GitHub'da **fine-grained token** yarating: <https://github.com/settings/personal-access-tokens/new>
   - „Repository access“ — faqat shu sayt repo'si;
   - „Permissions“ → **Contents: Read and write**.
2. Netlify'da **Site configuration → Environment variables** boʻlimiga quyidagini kiriting:

   | Nomi | Qiymati |
   |---|---|
   | `ADMIN_PASSWORD` | Panel paroli (kamida 10 belgi) |
   | `ADMIN_SESSION_SECRET` | Uzun tasodifiy matn (masalan 40 ta belgi) |
   | `GITHUB_TOKEN` | GitHub tokeni |
   | `GITHUB_REPO` | `foydalanuvchi/repo-nomi` |
   | `GITHUB_BRANCH` | `main` |

3. **Deploys → Trigger deploy → Clear cache and deploy site** ni bosing
   (environment variables faqat yangi deployda kuchga kiradi).
4. `/admin` ni oching, parolni kiriting. Tizim 3 soatlik vaqtinchalik kalit beradi.

Token va parol hech qachon brauzerga yuborilmaydi. Parolni oʻzgartirsangiz,
eski sessiyalar oʻzi kuchdan qoladi.

### 6.2. GitHub token usuli (zaxira)

Agar Netlify Function sozlanmagan boʻlsa, panelda „2-usul“ boʻlimi chiqadi: repo,
branch va tokenni kiritasiz. Token shu brauzerda (`localStorage`) saqlanadi va
**brauzerda koʻrinadi**. Shuning uchun bu usul faqat vaqtincha ishlatilsin.
Umumiy kompyuterda bu usuldan foydalanmang.

### 6.3. Saqlash qanday ishlaydi

```
Admin panel → /api/admin (Netlify Function) → GitHub'dagi content/*.json
            → Netlify avtomatik qayta deploy qiladi → sayt yangilanadi
```

- Netlify har bir commit'dan keyin saytni qayta quradi. Bu odatda **1–2 daqiqa**.
- Panel „Saqlandi“ desa — bu GitHub'ga yozildi degani. Saytda koʻrinishi uchun
  deploy tugashini kuting.
- Ikki kishi bir vaqtda saqlasa, ikkinchi saqlash „Maʼlumot boshqa joyda
  oʻzgargan“ xatosini beradi. Sahifani yangilab, qaytadan saqlang.

---

## 7. Ijtimoiy tarmoqlar (20 platforma)

Roʻyxat: Telegram, Instagram, YouTube, TikTok, Facebook, WhatsApp, X (Twitter),
LinkedIn, Snapchat, Pinterest, Reddit, VKontakte, Threads, Substack, Twitch,
WeChat, Viber, Discord, Medium, Tumblr.

**Bitta manba:** barcha sozlamalar `content/social.json` faylida. Bosh sahifa,
„Men haqimda“ sahifasi va footer shu faylni oʻqiydi. Bir joyda oʻzgartirsangiz,
uch joyda ham oʻzgaradi.

### Panelda tahrirlash

1. `/admin` → **Ijtimoiy tarmoqlar**.
2. Platformani bosing (roʻyxat ochiladi).
3. Oʻzgartiring: nom, havola, izoh, tugma yozuvi, belgi, ranglar, tartib raqami.
4. „Kartochka koʻrinishi“ darhol yangilanadi. Kontrast past boʻlsa ogohlantirish chiqadi.
5. Oxirida **Barcha oʻzgarishlarni saqlash** ni bosing.

Qoidalar:

- **Havola boʻsh boʻlsa**, karta saytda koʻrinmaydi. Havolani bilmasangiz, uni
  oʻylab topmang — shunchaki boʻsh qoldiring.
- **„Saytda koʻrsatish“ belgisi olib tashlansa**, karta yashiriladi.
- Standart 20 platformani oʻchirib boʻlmaydi, lekin yashirish mumkin.
- **Yangi platforma qoʻshish**: „Yangi platforma qoʻshish“ tugmasi. Uni keyin
  butunlay oʻchirish mumkin.
- **Standart holatga qaytarish** ranglarni tiklaydi; kiritilgan havolalar saqlanadi.
- Faqat `http://` va `https://` havolalar qabul qilinadi. `javascript:` kabi
  xavfli manzillar rad etiladi.

Ranglar: har bir rang uchun rang tanlagich va olti xonali `#rrggbb` maydoni bor.
Ikkisi bir-biriga bogʻlangan.

---

## 8. Yutuqlar

Bu alohida turdagi maʼlumot (`content/achievements.json`), chunki yutuqda
maqoladan farqli maydonlar bor: sana, kategoriya, tashkilot, joy, bir nechta rasm.
Bu yerga faqat erishilgan natijalar yoziladi: sertifikat, mukofot, diplom, tanlov
gʻalabasi. Tadbir va uchrashuvlar uchun alohida „Ijtimoiy faollik“ boʻlimi bor (8.1).

### Yangi yutuq qoʻshish

1. `/admin` → **Yutuqlar** → **Yangi yutuq**.
2. Sarlavha yozing (majburiy). Sana, kategoriya, tashkilot, joyni toʻldiring.
3. **Holati**:
   - `Qoralama` — faqat siz koʻrasiz;
   - `Eʼlon qilingan` — saytda koʻrinadi;
   - `Yashirilgan` — saytda koʻrinmaydi (keyin qaytarish uchun).
4. Rasmlarni yuklang (pastda batafsil).
5. **Saqlash**.

Roʻyxatda yozuvni tahrirlash, oʻchirish va (eʼlon qilingan boʻlsa) saytda
koʻrish mumkin. Oʻchirishdan oldin tasdiqlash soʻraladi.

Saytda: `/yutuqlar` — barcha eʼlon qilingan yutuqlar, kategoriya boʻyicha filtr
bilan. Har bir yutuqning oʻz sahifasi bor: `/yutuqlar/<nomi>` — u yerda toʻliq
tavsif, qoʻshimcha maʼlumotlar va rasmlar galereyasi chiqadi.

### 8.1. Ijtimoiy faollik

Bu boʻlim kundalik faoliyat uchun: tadbirlar, uchrashuvlar, suhbatlar, seminarlar,
konferensiyalar, koʻngillilik va shunga oʻxshash jarayonlar. Maʼlumot
`content/activity.json` faylida saqlanadi.

1. `/admin` → **Ijtimoiy faollik** → **Yangi yozuv**.
2. Sarlavha, sana va kategoriyani yozing (masalan „Uchrashuv“ yoki „Tadbir“).
3. Qisqa tavsif kartochkada, toʻliq tavsif yozuv sahifasida koʻrinadi.
4. Rasmlarni yuklang — yutuqlardagi bilan bir xil usul.
5. **Saqlash**, soʻngra holatni `Eʼlon qilingan` qiling.

Saytda: `/faollik` — barcha eʼlon qilingan yozuvlar; har birining sahifasi
`/faollik/<nomi>`. Bosh sahifadagi „Boʻlimlar“ qatorida ham shu boʻlim turadi.

### Rasmlar

- „Rasm yuklash“ bilan bir vaqtda bir nechta rasm tanlash mumkin.
- Birinchi rasm — muqova (roʻyxatda shu koʻrinadi).
- Har bir rasm uchun izoh va alt matn yozish mumkin (alt — koʻzi ojiz
  foydalanuvchilar uchun tavsif; sifatli sayt uchun muhim).
- Rasmlarni yuqoriga/pastga surish va yozuvdan olib tashlash mumkin.
- Rasm yozuvdan olib tashlansa, **fayl `images/` papkasida qoladi** — boshqa
  yozuvlar buzilmaydi. Keraksiz fayllarni keyin qoʻlda oʻchirsangiz boʻladi.
- Yuklashdan oldin rasm brauzerda kichraytiriladi (eng katta tomon 1600 piksel),
  shuning uchun telefon suratlari ham tez yuklanadi.
- Qabul qilinadi: JPEG, PNG, WEBP. Har biri 8 MB gacha (server chegarasi ~5 MB).

---

## 9. Maʼlumot va rasmlar qayerda saqlanadi

| Narsa | Joyi |
|---|---|
| Yozuvlar | `content/posts.json` |
| Ijtimoiy faollik | `content/activity.json` |
| Yutuqlar | `content/achievements.json` |
| Ijtimoiy tarmoqlar | `content/social.json` |
| Sayt sozlamalari | `content/site.json` |
| Rasmlar | `images/` papkasi (GitHub repo ichida) |

Rasmlar binar fayl sifatida saqlanadi, JSON ichiga solinmaydi. JSON fayllarda
faqat manzil turadi: `"images/mx0pxb2g-photo.jpg"`.

Nega `localStorage` ishlatilmaydi? Chunki u faqat bitta brauzerda saqlanadi:
boshqa qurilmada koʻrinmaydi va deploydan keyin yoʻqoladi. Shuning uchun barcha
maʼlumot GitHub'da, yaʼni „haqiqiy“ joyda saqlanadi.

---

## 10. GitHub va Netlify birgalikda qanday ishlaydi

1. Netlify repo'ga ulangan (Site configuration → Build & deploy → Repository).
2. Panel GitHub'ga commit yozadi.
3. Netlify commit'ni koʻradi va saytni qayta quradi (`node tools/build-sitemap.js`).
4. Yangi sayt 1–2 daqiqada internetga chiqadi.

Qoʻlda ham ishlash mumkin: GitHub saytida `content/*.json` faylini tahrirlash.
Lekin JSON juda ehtiyotkorlikni talab qiladi (vergul, qoʻshtirnoq), shuning
uchun panel ishlatilgani yaxshi.

Fayl manzillari (routing): `netlify.toml` dagi `/* → /index.html` qatori tufayli
`/yutuqlar/abc` kabi manzillar toʻgʻri ochiladi. `robots.txt` admin panelni
qidiruvdan yashiradi, `sitemap.xml` esa barcha ommaviy sahifalarni sanaydi.

---

## 11. SEO nima qilingan

- Har bir sahifada alohida `title` va `description`.
- `canonical` havola (asosiy manzil) va `og:`/`twitter:` meta teglar — Telegram
  yoki boshqa tarmoqlarda havola chiroyli koʻrinadi (`images/og-cover.jpg`).
- `sitemap.xml` har deployda yangilanadi, `robots.txt` ham bor.
- Tuzilgan maʼlumot (JSON-LD): bosh sahifada `WebSite` + `Person`, yozuvlarda
  `Article`. Faqat haqiqiy maʼlumot ishlatiladi.
- Manzillar `#/maqolalar` emas, `/maqolalar` koʻrinishida. Eski `#/...`
  havolalar avtomatik yangi manzilga oʻtkaziladi.

Cheklov: sahifalar JavaScript bilan chiziladi. Google buni oʻqiydi, lekin
ijtimoiy tarmoqlarning baʼzi botlari faqat `og:` teglarni koʻradi (ular toʻgʻri
toʻldirilgan). Toʻliq statik HTML kerak boʻlsa, keyinchalik alohida build
qadamini qoʻshish mumkin.

---

## 12. Qidiruv

Qidiruv `norm()` funksiyasi orqali ishlaydi:

- katta/kichik harf farqi yoʻq;
- ortiqcha boʻsh joylar hisobga olinmaydi;
- kirill va lotin bir xil topiladi: `Ўқувчи` va `oquvchi` — bir xil natija;
- apostrof turlari tenglashtiriladi: `o‘`, `o'`, `oʻ`, `g‘`, `g'`;
- maqola, sheʼr, xotira, kitob, **ijtimoiy faollik** va **yutuqlar** ichidan qidiradi.

---

## 13. Tez-tez uchraydigan xatolar

| Belgi | Sababi va yechimi |
|---|---|
| „Maʼlumotni yuklab boʻlmadi“ | `content/*.json` topilmadi yoki JSON buzilgan. Brauzerda F12 → Console ni ochib koʻring. Faylni JSON tekshiruvchidan oʻtkazing. |
| Panel „Server sozlanmagan“ deydi | Netlify'da environment variables kiritilmagan yoki deploy qilinmagan. 6.1 boʻlimga qarang. |
| „Parol notoʻgʻri“ | `ADMIN_PASSWORD` boshqacha. Parolni oʻzgartirgan boʻlsangiz, qayta deploy qiling. |
| „Sessiya muddati tugagan“ | 3 soat oʻtgan. Qaytadan kiring. |
| „Ruxsat yetarli emas“ | GitHub tokenida „Contents: Read and write“ yoʻq yoki repo notoʻgʻri. |
| „Maʼlumot boshqa joyda oʻzgargan“ | Boshqa qurilmada saqlangan. Sahifani yangilang. |
| Rasm yuklanmadi | Fayl 5 MB dan katta yoki turi boshqa (GIF emas, JPEG/PNG/WEBP kerak). |
| Saqladim, saytda koʻrinmaydi | Deploy 1–2 daqiqa oladi. Netlify → Deploys boʻlimini tekshiring. Yozuv yoki yutuq holati „Eʼlon qilingan“ mi? |
| Ichki sahifada F5 bosganda 404 | Lokal serverda shunday boʻladi. Netlify'da `netlify.toml` buni toʻgʻrilaydi. |
| Saytda eski matn | Brauzer keshini tozalang (Ctrl+Shift+R) yoki deploy tugaganini tekshiring. |

---

## 14. Kodni oʻzgartirish boʻyicha maslahatlar

- Yangi boʻlim kerak boʻlsa: `js/common.js` dagi `TYPES` ga qator qoʻshing va
  `js/app.js` dagi sahifa funksiyalarini koʻring.
- Ranglarni oʻzgartirish: `css/site.css` boshidagi `:root`. Ijtimoiy tarmoq
  kartochkalari rangi esa panelda (har bir platforma uchun alohida).
- Yangi platforma belgisi kerak boʻlsa: `js/social-icons.js` ga `path` qoʻshing
  (simple-icons toʻplamidan) va `SOCIAL_ICONS` roʻyxatiga yozing.
- Kodda har bir muhim funksiya ustida oʻzbekcha izoh bor. Izohlarni oʻqib
  chiqsangiz, mantiq tushunarli boʻladi.
- Katta oʻzgarishdan oldin GitHub'da alohida branch oching: xato boʻlsa, asosiy
  sayt buzilmaydi.

---

## 15. Xavfsizlik eslatmalari

- `ADMIN_PASSWORD`, `ADMIN_SESSION_SECRET`, `GITHUB_TOKEN` — faqat Netlify'da.
  Hech qachon kodga, JSON faylga yoki chatga yozmang.
- Token muddatini qisqa qilib qoʻying (masalan 90 kun) va faqat shu repo'ga ruxsat bering.
- Parolni oʻzgartirsangiz, `ADMIN_PASSWORD` ni yangilang va qayta deploy qiling.
- Panel manzili (`/admin-s1j2j3/`) maxfiy emas — himoya parolda.
- Barcha kiritilgan matn HTML ga chiqarishdan oldin `esc()` dan oʻtadi, havolalar
  esa `safeUrl()` bilan tekshiriladi.
