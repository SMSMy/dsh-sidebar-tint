# خطة النشر · dsh-sidebar-tint — 1.6.0

> الحالة: **المستودع رُفع، ونشر npm في انتظار جلسة المالك، وPR القائمة ينتظر شرط عمر المستودع (24 ساعة).**

## أين نحن الآن (2026-11-30)

| البند | الحالة | الدليل |
|---|---|---|
| المستودع `SMSMy/dsh-sidebar-tint` | **منشور** | `gh repo view` ⇒ `visibility: PUBLIC` · الفرع الافتراضي `main` · أول التزام `989fd92` · المواضيع `dsh-plugin` · `deepseek-harness` · `dsh-plugin-ui` |
| الحزمة تُبنى وتُحزَّم | **نعم** | `npm pack` ⇒ **14 ملفًا** · **133.8 kB مضغوط** · **271.5 kB مفكوك** (بالبايت العشري) · هاش كل ملف داخل الحزمة = هاشه على القرص |
| البناء حتميّ | **نعم** | `npm run build` مرّتين متتاليتين ⇒ نفس SHA256 لـ`lib/index.mjs` (`10593A43…`) |
| تعمل في التطبيق | **نعم — على 0.2.2-rc.5** | بعد الترقية ماتت الورقة صامتة (البصمة تغيّرت)، وبعد إصلاح المحدِّدات ظهرت حيًّا: قرص المجلد ووزنه 700 وشارته، وصفّ «أنت هنا» الأزرق، وشريط الجلسات المخمَد، وخطّ التعشيش. المالك أقرّ العودة البصرية بنفسه. |
| حالات الجلسة (1.6.0) | **تعمل** | حافة واحدة: زرقاء 2px + شفرة كل 6s · برتقالية 3px تتنفّس كل 2s · خضراء 3px ثابتة. ولا حركة مع `prefers-reduced-motion`. |
| حزمة الاختبار الذاتي | **19/19** | سكربت `count.js` و`status.js` الحقيقيان على DOM مطابق لبنية 0.2.2-rc.5: الأصناف، الشارة، الحالة المجموعة، انتقال يعمل⇒خمول، الدليل، غياب الموجة القديمة. |
| اسم npm | **متاح** | `npm view dsh-sidebar-tint version` ⇒ 404 |
| جلسة npm | **غير مسجَّلة** | `npm whoami` ⇒ 401 ⇒ يلزم `npm login` من المالك |
| PR إلى `awesome-dsh-plugin` | **لم يُفتح** | شرط `MIN_AGE_DAYS = 1` في `scripts/check-submission.mjs` لا يتحقّق قبل 2026-12-01 |

## الخطوة ١ — npm

```powershell
npm login --auth-type=web      # المالك: يفتح المتصفح ويكتب التوكن في ~/.npmrc
cd C:\Code-backup\dsh-sidebar-tint
npm publish --access public
```

- `scripts.prepack` يبني `lib/` تلقائيًّا ⇒ لا حاجة لبناء يدوي قبله.
- بعد أول نشر يدوي: **فعّل النشر الموثوق** على npmjs (Package → Settings → Trusted Publisher): الناشر `GitHub Actions` · المستودع `SMSMy/dsh-sidebar-tint` · الملف `publish.yml`. بعده تُنشَر الإصدارات القادمة من GitHub Release بلا توكن (‏`.github/workflows/publish.yml` جاهز لهذا، ويشمل بوابة `git diff --exit-code lib/`).

## الخطوة ٢ — التحقق من المنشور

```powershell
npm view dsh-sidebar-tint version dist.tarball
npm pack dsh-sidebar-tint@1.6.0 --pack-destination $env:TEMP
tar -tzf "$env:TEMP\dsh-sidebar-tint-1.6.0.tgz"   # 14 ملفًا، بلا src/ ولا scripts/
```

ثم تركيب حقيقي في ملف تجريبي: `dsh plugin --profile <profile> add dsh-sidebar-tint` والتأكد من ظهور الورقة في `<head>`.

## الخطوة ٣ — `awesome-dsh-plugin`

ملف واحد فقط: `data/plugins/SMSMy__dsh-sidebar-tint.yml`

```yaml
url: https://github.com/SMSMy/dsh-sidebar-tint
name: SMSMy/dsh-sidebar-tint
category: ui
description:
  en: 'Distinguishes workspace rows from session rows in the DSH sidebar: a tinted pill for folders with a circular session-count badge, one left edge per session state, and a hairline guide that ties sessions to their folder.'
  zh: '在 DSH 侧栏中区分工作区行与会话行：工作区为浅色胶囊并带圆形会话数徽标，每个会话状态用同一条左侧色边表示，另有一条细线把会话连到所属文件夹。'
icon: https://raw.githubusercontent.com/SMSMy/dsh-sidebar-tint/main/assets/icon-180.png
```

شروط البوابة ومطابقتها:

| الشرط | حالتنا |
|---|---|
| ملف واحد فقط في `data/plugins/` | ✔ ملف واحد |
| `package.json` يعلن `dsh.bundle` | ✔ `dsh.bundle.patch: ./cordis.patch.yml` |
| عمر المستودع ≥ يوم | ✖ يُنشأ 2026-11-30 ⇒ يتحقّق 2026-12-01 |
| `category: ui` | ✔ |
| الوصف بلا مبالغات وينتهي بنقطة | ✔ |
| موضوع `dsh-plugin` على المستودع | ✔ |
| `screenshots.json` (مُوصى به) | ✔ صورتان: `assets/state-board-en.png` · `assets/state-board-ar.png` |
| `@deepseek-ai/*` في `peerDependencies` (مُوصى به) | ✔ `@deepseek-ai/cordis` اختياري |

في متن PR يُذكر صراحةً أن شرط العمر هو الوحيد المنتظر (‏CI يعيد نفسه تلقائيًّا)، ولا تُلمس الـREADMEs المولَّدة.

## بنية 1.6.0 (ما يُشحن)

- المدخل يقرأ `lib/sheet.css` و`lib/count.js` و`lib/status.js` من القرص عند **كل** طلب HTML، ويدفعها بحارس **splice-then-push** بثلاث علامات (`dsh-sidebar-tint` · `dsh-st-count` · `dsh-st-status`) ⇒ التعديل يظهر بإعادة تحميل الصفحة بلا بناء ولا إعادة تشغيل.
- المحدِّدات **بلا بصمة**: `[class*="_projectRow"]` … ومثلها `groupSection` / `sessionOverflowButton` في السكربتات. سببه مقيس: البصمة تغيّرت من `hIlkoa_`/`_9lTDKa_` (0.2.0-rc.2) إلى `wnFoaW_`/`GAkraW_` (0.2.2-rc.5) فأصابت الورقة صفر عناصر وماتت صامتة.
- الشارة تُلحق بصفّ المجلد نفسه (صفّ أفقي) لا بحاوية النصّ (عمود).
- حالة الجلسة **حافة يسرى واحدة** بـ`inset box-shadow` وبلا أي وسم DOM: زرقاء 2px + شفرة `::before` كل 6s · برتقالية 3px تتنفّس `dsh-st-breathe 2s` · خضراء 3px ثابتة.
- حالة المجلد مجموعة من الجلسات **الظاهرة** (`data-dsh-agg`)؛ والمجلد المطويّ يبقى محايدًا لأن التطبيق لا يُصدر صفوف أبنائه.
- دليل التعشيش خطّ 1px عند `left: 9px` عبر `::after`.
- بلا شبكة، بلا صلاحيات، بلا اعتماديات.

## ما لا ننشره

- `src/` و`scripts/` لا يدخلان الحزمة (قائمة `files` صريحة — متحقَّق: صفر مدخل في الـtgz).
- `.dsh/` (ملف الحالة والسرد الداخلي) مستثنى في `.gitignore` ولا يُرفع.
- لا أسرار ولا مفاتيح ولا `.npmrc` في المستودع.
- صور القرار القديمة (`radius-comparison.png` · `radius-final.png` · `preview.png`) خارج الحزمة؛ `preview.png` حُذف لأنه كان يصف التصميم السابق.

