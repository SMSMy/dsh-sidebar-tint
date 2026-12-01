# خطة النشر · dsh-sidebar-tint — 1.8.1

> الحالة (2026-12-01): **نُشر `dsh-sidebar-tint@1.8.1` بنجاح عبر GitHub Actions/OIDC** (Trusted Publisher، بلا توكن). الاسم أُعيد إلى `dsh-sidebar-tint` بعد التأكد أن `dsh-sidebar-status` **مملوك لصاحب آخر** على npm (`sunzphy18`). لا تُعِد الاسم إلى `dsh-sidebar-status` — النشر تحته سيفشل (403) والتثبيت تحته يجلب إضافة غير إضافتنا.

## أين نحن الآن

| البند | الحالة | الدليل |
|---|---|---|
| `package.json` | **1.8.1** باسم `dsh-sidebar-tint` | `npm run build` ⇒ `built lib/index.mjs + lib/sheet.css + lib/count.js + lib/status.js + lib/index.d.ts` |
| الحزمة | **منشورة 1.8.1** | 19 ملفًا · **422.8 kB مضغوط** · **639.9 kB مفكوك** · shasum المنشور `389aae03…` (المحلي `a77e2224…` — فرق ترميز gzip فقط، والملفات الـ19 متطابقة بايتًا) |
| اسم npm | **`dsh-sidebar-tint@1.8.1` = `latest`** | `npm view dsh-sidebar-tint version` ⇒ `1.8.1` · `_npmUser` = `GitHub Actions <npm-oidc-no-reply@github.com>` |
| الاسم المرفوض | `dsh-sidebar-status` مملوك لـ`sunzphy18` | `npm view dsh-sidebar-status maintainers` ⇒ `sunzphy18 <sunzphy18@gmail.com>` |
| مستودع GitHub | `SMSMy/dsh-sidebar-tint` — **يبقى كما هو** | لا Rename: مدخل القائمة والـPR مبنيّان على هذا الاسم |
| التركيب الحي | **مُرحَّل إلى `dsh-sidebar-tint`** | بروفايل `desktop`: التبعية وbundles وjunction بالاسم الصحيح |
| Trusted Publisher | **مضبوط** (GitHub Actions · `SMSMy/dsh-sidebar-tint` · `publish.yml` · Allow publish) | `.github/workflows/publish.yml` · نشر OIDC بلا توكن |

### تم النشر (2026-12-01)

- تشغيل النشر: `https://github.com/SMSMy/dsh-sidebar-tint/actions/runs/46717515079` — خطوة `Publish with provenance` نجحت، و`npm notice + dsh-sidebar-tint@1.8.1`.
- تشغيل التحقق الأخضر: `https://github.com/SMSMy/dsh-sidebar-tint/actions/runs/46718341356` — `Is this version already on npm?` ⇒ skip، و`Verify the published version` ⇒ pass.
- `dist.attestations.provenance` موجودة (SLSA provenance) · `dist.integrity` `sha512-oZw57z…` · الصفحة: `https://www.npmjs.com/package/dsh-sidebar-tint/v/1.8.1`.
- تحقق المحتوى: فكّ الحزمة المنشورة ومقارنة SHA256 لـ**19/19 ملفًا** مع المستودع ⇒ **صفر اختلاف**.

## الخطوة ٠ — تحقّق الاسمين (لا تتجاوزه)

```powershell
npm view dsh-sidebar-tint version maintainers      # 1.6.0 · smsmy
npm view dsh-sidebar-status maintainers            # sunzphy18 — ليس لنا، لا تنشر تحته
```

## الخطوة ١ — البناء والتحزيم

```powershell
cd C:\Code-backup\dsh-sidebar-tint
npm run build
npm pack                                            # prepack يبني lib/ تلقائيًّا
tar -tzf dsh-sidebar-tint-1.8.1.tgz                 # 19 ملفًا، بلا src/ ولا scripts/
```

## الخطوة ٢ — النشر

```powershell
npm login --auth-type=web
npm publish --access public
```

أو ادفع وسمًا/شغّل `publish.yml` عبر OIDC إن كان Trusted Publisher مهيّأً.

## الخطوة ٣ — التحقق من المنشور

```powershell
npm view dsh-sidebar-tint version dist.tarball
npm pack dsh-sidebar-tint@1.8.1 --pack-destination $env:TEMP
tar -tzf "$env:TEMP\dsh-sidebar-tint-1.8.1.tgz"     # 19 ملفًا
```

ثم تركيب حقيقي في بروفايل تجريبي:

```powershell
dsh plugin --profile <profile> add dsh-sidebar-tint
```

والتأكد من: `window.__DST_UI__.version === "1.8.1"` · وسم `style` واحد يحوي `dsh-sidebar-tint` · شارة عدد · شريط مثبّتة يظهر بعد تثبيت مجلد · تبديل اللغة من اللوحة يعمل.

## الخطوة ٤ — `awesome-dsh-plugin`

ملف واحد: `data/plugins/SMSMy__dsh-sidebar-tint.yml` (مفتوح في PR #20013).

```yaml
url: https://github.com/SMSMy/dsh-sidebar-tint
name: SMSMy/dsh-sidebar-tint
category: ui
description:
  en: 'Sidebar status for DeepSeek Harness: workspace rows with an aggregate state colour (idle/running/waiting), one left edge per session state, a count badge with waiting count and goal progress, four themes with tint and motion sliders, hide-empty folder toggle, quick pinning at the row edge, and an Arabic/English/Chinese UI. CSS/JS only, no network, no permissions, no dependencies.'
  zh: 'DeepSeek Harness 侧栏状态：工作区行显示聚合状态色（空闲/运行/等待），每个会话用一条左侧色边表示状态，徽标显示等待数和目标进度，四套主题与着色/光效滑杆，可隐藏空文件夹、在行边缘快速置顶，并提供阿拉伯语/英语/中文界面。纯 CSS/JS，无网络、无权限、无依赖。'
icon: https://raw.githubusercontent.com/SMSMy/dsh-sidebar-tint/main/assets/icon-180.png
```

| الشرط | حالتنا |
|---|---|
| ملف واحد في `data/plugins/` | ✔ |
| `dsh.bundle.patch` معلن | ✔ `./cordis.patch.yml` |
| عمر المستودع ≥ يوم | ✔ (المستودع قائم منذ 2026-11-30) |
| `category: ui` | ✔ |
| موضوع `dsh-plugin` | ✔ |
| `screenshots.json` | `assets/hero.png` · `assets/themes.png` · `assets/languages.png` |
| `peerDependencies` | ✔ `@deepseek-ai/cordis` اختياري |

## بنية 1.8.1 (ما يُشحن)

- **19 ملفًا:** المدخل والورقة والسكربتان + `cordis.patch.yml` + الوثائق الثلاث + PUBLISHING + LICENSE + سبع صور (`hero` · `themes` · `languages` · `states` · `panel-ar/en/zh`).
- المدخل يقرأ `lib/sheet.css` و`lib/count.js` و`lib/status.js` من القرص عند **كل** طلب HTML بحارس splice-then-push (ثلاث علامات: `dsh-sidebar-tint` · `dsh-st-count` · `dsh-st-status`).
- المحدِّدات بلا بصمة (الجزء الثابت من اسم CSS Modules) + `SessionTree` fiber لحساب المجلد المطوي.
- واجهة ثلاثية اللغة (عربي/إنجليزي/صيني) تتبع `html[lang]`، وشريطان مستقلان: قوة التلوين 0–100% وتوهّج الحركة 0–200%.
- الإعدادات تحت `dsh-sidebar-tint.settings.v1`، مع قراءة احتياطية لمفتاح `dsh-sidebar-status.settings.v1` (ترحيل نسخ 1.7/1.8 التجريبية).
- الحالة والشارة أصناف/سمات؛ العناصر المحقونة: الشارة، زرّا التثبيت، شريط المثبّتة، صفّ الأدوات، واللوحة.
- بلا شبكة، بلا صلاحيات، بلا اعتماديات.

## ما لا ننشره

- `src/` (مصدر التحرير) لا يدخل الحزمة؛ البناء يضمّنه احتياطيًّا في `lib/index.mjs`.
- `scripts/` (البناء فقط) لا يدخل الحزمة؛ سكربت الترحيل القديم `migrate-install.mjs` حُذف.
- أداة تركيب الصور `.tmp-compose.ps1` محلية ولا تُشحن.
- `.dsh/` (الحالة والسرد) و`assets/radius-*.png` و`preview.png` خارج الحزمة.
- لا أسرار ولا مفاتيح ولا `.npmrc` في المستودع.
