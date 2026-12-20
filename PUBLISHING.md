# خطة النشر · dsh-sidebar-tint — 1.8.2

> الحالة (2026-12-20): **خطة نشر `1.8.2` — أُعدّت قبل النشر.** الإصلاح المُختبَر حيًّا: دبّوس الجلسة صار عضوًا في شريط إجراءات DSH الأصلية (`rowActions`) على `0.3.0+` فلا يغطّي الأرشفة ولا التثبيت الأصلي. النشر عبر `publish.yml` (OIDC) بإذن المالك، والمنشور السابق `1.8.1` يبقى مرجع المقارنة.
>
> الاسم: `dsh-sidebar-tint` (نُشر به `1.8.1` عبر OIDC). لا تُعِد الاسم إلى `dsh-sidebar-status` — حزمة `sunzphy18` على npm ليست إضافتنا، والنشر تحتها سيفشل (403).

## أين نحن الآن

| البند | الحالة | الدليل |
|---|---|---|
| `package.json` | **1.8.2** باسم `dsh-sidebar-tint` | `npm run build` ⇒ `built lib/index.mjs + lib/sheet.css + lib/count.js + lib/status.js + lib/index.d.ts` · `lib/count.js` و`lib/status.js` يعلنان `VERSION = '1.8.2'` |
| الحزمة | **1.8.2 — 19 ملفًا** | تُقاس الأحجام والبصمة بـ`npm pack --json` قبل الوسم، ثم تُقارن النسخة المنشورة بالوسم بايتًا ببايت |
| المنشور على npm وقت إعداد الخطة | **`dsh-sidebar-tint@1.8.1` = `latest`** | `_npmUser` = `GitHub Actions <npm-oidc-no-reply@github.com>`؛ يُتحقق بعد النشر أن `latest = 1.8.2` مع provenance |
| الاسم المرفوض | `dsh-sidebar-status` مملوك لـ`sunzphy18` | `npm view dsh-sidebar-status maintainers` ⇒ `sunzphy18 <sunzphy18@gmail.com>` |
| مستودع GitHub | `SMSMy/dsh-sidebar-tint` — **يبقى كما هو** | لا Rename: مدخل القائمة والـPR مبنيّان على هذا الاسم |
| التركيب الحي | **مُرحَّل إلى `dsh-sidebar-tint`** | بروفايل `desktop`: التبعية وbundles وjunction بالاسم الصحيح |
| Trusted Publisher | **مضبوط** (GitHub Actions · `SMSMy/dsh-sidebar-tint` · `publish.yml` · Allow publish) | `.github/workflows/publish.yml` · نشر OIDC بلا توكن |

### جاهز محليًّا (1.8.2 — 2026-12-20)

- **الإصلاح:** `src/count.js` يضمّ دبّوس الجلسة إلى `[class*="_rowActions"]` (آخر عنصر بعد الإجراءات الأصلية)، و`src/sheet.css` يضبطه عضوًا 24×24 بهوامش `-4px` وفجوة الشريط الأصلية `12px` (بدل `position:absolute; right:26px`). مسار احتياطي للأجهزة/الإصدارات التي بلا شريط: الدبّوس كما كان.
- **مقيس حيًّا على DSH `0.3.0-rc.4`** (Chromium مستقل بكوكي جلسة موقّع قصير الأجل، لم يُلمس تبويب المالك): `window.__DST_UI__.version = 1.8.2` · `__DST_STATUS__.version = 1.8.2` · في صفحة موسوم `style` واحد بطول 29,730 محرفًا وبها قاعدة `rowActions` الجديدة.
- **الهندسة بعد الإصلاح** (صفّ جلسة `x 8..272`): أرشفة `185..209` · تثبيت أصلي `213..237` · **دبّوسنا `241..265`** (24×24) — صفر تقاطع، و`overlaps: []`. قبل الإصلاح كان دبّوسنا `225..243` يغطّي طرف الأرشفة وجزءًا من التثبيت الأصلي.
- **الشجرة كاملة** (فتح 32 مجلدًا في صفحة الاختبار): 68 صفّ جلسة · 68 دبّوسًا · **67 داخل `rowActions`** · 1 احتياطي مباشر لصفّ فارغ (`blank`) بلا شريط إجراءات · صفر تقاطع · بعد إعادة التركيب (طيّ المجلد وفتحه) عاد الدبّوس داخل الشريط و`dsh-st-live` باقٍ.
- **الوظيفة:** نقر دبّوس جلسة حيّة أضاف شريحة `session/live` إلى الشريط ولم يفتح الصفّ ولم يغيّر الرابط؛ نقر دبّوس مجلد أضاف شريحة `workspace`؛ زرّا × أزالا المثبّتتين وأخفيا الشريط (`data-empty=1`). أُعيد ضبط إعدادات الاختبار في ملف المتصفح المؤقت.

### تم النشر (1.8.1 — 2026-12-01)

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
tar -tzf dsh-sidebar-tint-1.8.2.tgz                 # 19 ملفًا، بلا src/ ولا scripts/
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
npm pack dsh-sidebar-tint@1.8.2 --pack-destination $env:TEMP
tar -tzf "$env:TEMP\dsh-sidebar-tint-1.8.2.tgz"     # 19 ملفًا
```

ثم تركيب حقيقي في بروفايل تجريبي:

```powershell
dsh plugin --profile <profile> add dsh-sidebar-tint
```

والتأكد من: `window.__DST_UI__.version === "1.8.2"` و`window.__DST_STATUS__.version === "1.8.2"` · وسم `style` واحد يحوي `dsh-sidebar-tint` · شارة عدد · شريط مثبّتة يظهر بعد تثبيت مجلد · دبّوس الجلسة يظهر داخل شريط الإجراءات الأصلي عند التحويم بلا تقاطع (DSH 0.3.0+) · تبديل اللغة من اللوحة يعمل.

## الخطوة ٤ — `awesome-dsh-plugin`

ملف واحد: `data/plugins/SMSMy__dsh-sidebar-tint.yml` — **دُمج في PR #20013 بتاريخ 2026-12-01** وفحوصه ناجحة.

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

## بنية 1.8.2 (ما يُشحن)

- **19 ملفًا:** المدخل والورقة والسكربتان + `cordis.patch.yml` + الوثائق الثلاث + PUBLISHING + LICENSE + سبع صور (`hero` · `themes` · `languages` · `states` · `panel-ar/en/zh`).
- المدخل يقرأ `lib/sheet.css` و`lib/count.js` و`lib/status.js` من القرص عند **كل** طلب HTML بحارس splice-then-push (ثلاث علامات: `dsh-sidebar-tint` · `dsh-st-count` · `dsh-st-status`).
- المحدِّدات بلا بصمة (الجزء الثابت من اسم CSS Modules) + `SessionTree` fiber لحساب المجلد المطوي.
- واجهة ثلاثية اللغة (عربي/إنجليزي/صيني) تتبع `html[lang]`، وشريطان مستقلان: قوة التلوين 0–100% وتوهّج الحركة 0–200%.
- الإعدادات تحت `dsh-sidebar-tint.settings.v1`، مع قراءة احتياطية لمفتاح `dsh-sidebar-status.settings.v1` (ترحيل نسخ 1.7/1.8 التجريبية).
- الحالة والشارة أصناف/سمات؛ العناصر المحقونة: الشارة، زرّا التثبيت (دبّوس الجلسة داخل `rowActions` على 0.3.0+، واحتياط مباشر للأقدم)، شريط المثبّتة، صفّ الأدوات، واللوحة.
- بلا شبكة، بلا صلاحيات، بلا اعتماديات.

## ما لا ننشره

- `src/` (مصدر التحرير) لا يدخل الحزمة؛ البناء يضمّنه احتياطيًّا في `lib/index.mjs`.
- `scripts/` (البناء فقط) لا يدخل الحزمة؛ سكربت الترحيل القديم `migrate-install.mjs` حُذف.
- أداة تركيب الصور `.tmp-compose.ps1` محلية ولا تُشحن.
- `.dsh/` (الحالة والسرد) و`assets/radius-*.png` و`preview.png` خارج الحزمة.
- لا أسرار ولا مفاتيح ولا `.npmrc` في المستودع.
