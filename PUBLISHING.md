# خطة النشر · dsh-sidebar-status — 1.8.1

> الحالة (2026-12-01): **الاسم الجديد مطبَّق محلّيًّا في بروفايل `desktop`**، والحزمة تُبنى وتُحزَّم (1.8.0)، ولم يُنشر شيء بعد. يبقى **إعادة تشغيل واحدة** لإثبات الإقلاع، ثم إعادة تسمية المستودع والنشر.

## أين نحن الآن

| البند | الحالة | الدليل |
|---|---|---|
| `package.json` | **1.8.1** باسم `dsh-sidebar-status` | البناء: `built lib/index.mjs + lib/sheet.css + lib/count.js + lib/status.js + lib/index.d.ts` |
| الحزمة تُبنى وتُحزَّم | **نعم** | `npm pack` ⇒ **20 ملفًا** · **395.0 kB مضغوط** · **631.0 kB مفكوك** · shasum `d88a06e7…` |
| التركيب الحي | **مُرحَّل، بانتظار إعادة تشغيل واحدة** | المحمّل: `sidebar-status (dsh-sidebar-status)` نشط · خوادم MCP الخمسة نشطة · فرق `cordis.patch.yml` سطران فقط (‏id) |
| الوظائف | **مقيسة حيًّا** | أربع سمات، شدّة 0/40/100، توهّج 50/100/200، عربي/English/中文 + تلقائي، إخفاء الفارغ، نقرة الشارة، الانتظار والقديم، المثبّتة، تصدير/استيراد (تفاصيل `.dsh/STATE.md`) |
| مستودع GitHub | **باسم قديم** `SMSMy/dsh-sidebar-tint` | يلزم Rename إلى `dsh-sidebar-status` (تحويلات GitHub تحفظ الروابط) |
| اسم npm الجديد | **غير منشور** | `npm view dsh-sidebar-status version` ⇒ 404 (يُتحقَّق قبل `publish`) |
| اسم npm القديم | منشور حتى 1.6.0 | يُوسم deprecated لاحقًا |
| Trusted Publisher | **يلزم تحديثه** | من `SMSMy/dsh-sidebar-tint` إلى `SMSMy/dsh-sidebar-status` بعد إعادة التسمية |

## الخطوة ٠ — الإقلاع (إثبات الترحيل)

أعِد تشغيل التطبيق مرة واحدة، ثم:

```js
// في الواجهة
window.__DST_UI__.version           // "1.8.0"
location.reload()                   // بعدها القيم الثلاث تحمل 1.8.1
```

وفي المحمّل يجب أن يظهر `sidebar-status` فقط، ولا أثر لـ`sidebar-tint`. وإن فشل الإقلاع: لقطة `undo` اليدوية `20261201-040805-bfdb` ونسخة `~/.dsh/profiles/desktop/cordis.patch.yml.bak-2026-12-01T01-08-17-061Z` تعيدان الحالة.

> ⚠ درس 2026-12-01: إعدادات DSH في الواجهة قد تعيد كتابة `cordis.patch.yml` كاملًا من حالتها المُدارة. لا تفتح إعدادات الحساب/الواجهة أثناء الترحيل، وخُذ لقطة قبل أي لمس للبروفايل.

## الخطوة ١ — إعادة تسمية المستودع

```powershell
gh repo rename dsh-sidebar-status --repo SMSMy/dsh-sidebar-tint
# ثم تحقّق من التحويل
git remote set-url origin https://github.com/SMSMy/dsh-sidebar-status.git
```

`package.json` يحمل بالفعل `repository/homepage/bugs` بالاسم الجديد.

## الخطوة ٢ — npm

```powershell
npm login --auth-type=web
cd C:\Code-backup\dsh-sidebar-tint
npm publish --access public
npm deprecate dsh-sidebar-tint@1.6.0 "Renamed to dsh-sidebar-status. Install that instead."
```

- `prepack` يبني `lib/` تلقائيًّا.
- بعد أول نشر: فعّل Trusted Publisher للحزمة الجديدة (‏GitHub Actions · `SMSMy/dsh-sidebar-status` · `publish.yml`). وسحب تفويض الحزمة القديمة إن لم تعد تُنشر.

## الخطوة ٣ — التحقق من المنشور

```powershell
npm view dsh-sidebar-status version dist.tarball
npm pack dsh-sidebar-status@1.8.1 --pack-destination $env:TEMP
tar -tzf "$env:TEMP\dsh-sidebar-status-1.8.1.tgz"   # 20 ملفًا، بلا src/
```

ثم تركيب حقيقي في بروفايل تجريبي:

```powershell
dsh plugin --profile <profile> add dsh-sidebar-status
```

والتأكد من: `window.__DST_UI__.version === "1.8.1"` · وسم `style` واحد يحوي `dsh-sidebar-status` · شارة عدد · شريط مثبّتة يظهر بعد تثبيت مجلد · تبديل اللغة من اللوحة يعمل.

## الخطوة ٤ — `awesome-dsh-plugin`

ملف واحد: `data/plugins/SMSMy__dsh-sidebar-status.yml`

```yaml
url: https://github.com/SMSMy/dsh-sidebar-status
name: SMSMy/dsh-sidebar-status
category: ui
description:
  en: 'Sidebar status for DeepSeek Harness: tinted workspace rows, one left edge per session state, a badge with waiting count and task-progress ring, four themes with an intensity slider, hide-empty folders and quick pinning.'
  zh: 'DeepSeek Harness 侧栏状态：工作区着色胶囊、每个会话一条左侧状态边、显示等待数与进度环的徽标、四套主题与强度滑杆、隐藏空文件夹与快速置顶。'
icon: https://raw.githubusercontent.com/SMSMy/dsh-sidebar-status/main/assets/icon-180.png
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

- **20 ملفًا:** المدخل والورقة والسكربتان + `cordis.patch.yml` + الوثائق الثلاث + PUBLISHING + LICENSE + سبع صور (`hero` · `themes` · `languages` · `states` · `panel-ar/en/zh`) + `scripts/migrate-install.mjs`.
- المدخل يقرأ `lib/sheet.css` و`lib/count.js` و`lib/status.js` من القرص عند **كل** طلب HTML بحارس splice-then-push (ثلاث علامات: `dsh-sidebar-status` · `dsh-st-count` · `dsh-st-status`).
- المحدِّدات بلا بصمة (الجزء الثابت من اسم CSS Modules) + `SessionTree` fiber لحساب المجلد المطوي.\n- واجهة ثلاثية اللغة (عربي/إنجليزي/صيني) تتبع `html[lang]`، وشريطان مستقلان: قوة التلوين 0–100% وتوهّج الحركة 0–200%.
- الحالة والشارة أصناف/سمات؛ العناصر المحقونة: الشارة، زرّا التثبيت، شريط المثبّتة، صفّ الأدوات، واللوحة.
- بلا شبكة، بلا صلاحيات، بلا اعتماديات.

## ما لا ننشره

- `src/` (مصدر التحرير) لا يدخل الحزمة؛ البناء يضمّنه احتياطيًّا في `lib/index.mjs`.\n- أداة تركيب الصور `.tmp-compose.ps1` محلية ولا تُشحن.
- `.dsh/` (الحالة والسرد) و`assets/radius-*.png` و`preview.png` خارج الحزمة.
- لا أسرار ولا مفاتيح ولا `.npmrc` في المستودع.
