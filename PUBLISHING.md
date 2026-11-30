# خطة النشر · dsh-sidebar-tint

> حالة الملف: **خطة جاهزة للتنفيذ، لم يُنشر منها شيء.** القرار المؤجَّل بطلب المالك: «لا نشر حتى أجرّبها أنا لفترة وأختبرها».

## أين نحن الآن (2026-10-17 — جولة 1.5.2: قياس حيّ 1.5.0 + تحقّق ساكن 1.5.2)

| البند | الحالة | الدليل |
|---|---|---|
| فحص الإضافة الرسمي | **يمرّ بتحذير واحد مقصود** | `plugin_check` ⇒ `verdict: warn` · **20 فحصًا** · `19 passed / 0 failed / 1 warned` — التحذير الوحيد `incomplete-files` لأن `files` قائمة صريحة بأسماء الملفات لا أسماء المجلدات (`lib`/`src`)، بقرار المالك: الحزمة بلا `src/` ولا `scripts/` (متحقَّق في الـtgz: صفر مدخل) |
| الحزمة تُبنى وتُحزَّم | **نعم** | `npm pack` ⇒ **13 ملفًا** · **108.77 kB مضغوط** · **239.81 kB مفكوك** (منها `assets/preview.png` **48,425 بايت** بعد تحسين لوحة الألوان) — وهاش الملفات الـ13 داخل الحزمة مطابق لهاش النسخة على القرص. **صور المقارنة `assets/radius-comparison.png` و`assets/radius-final.png` لا تدخلان الحزمة** (خارج `files`): أداتا قرار للمالك، لا أصل يُشحن. تُكتب الأحجام هنا بالـkB بوحدة واحدة ثابتة (لا بالبايت الخام): كتابة البايت الخام للحزمة داخل الوثيقة التي تُضغَّط معها تقيس نفسها فتتغيّر، والقياس الخام بالبايت في `.dsh/STATE.md`. |
| تعمل في التطبيق | **نعم** | خلفية المجلد `rgba(255,255,255,.09→.05)` · وزنه 700 · أيقونته `rgb(111,183,255)` · المحادثة `.68` و`13.5px` · **والمحادثة المفتوحة**: خلفية `rgba(111,183,255,.2)` بحدّ `3px` أزرق — مقيسة حيًّا في `getComputedStyle` بعد إصلاح النوعية |
| حالة المحادثة (1.5.2: موجة ضوء ناعمة، توهج `.20/.22`، استدارة 12px) | **تعمل: أزرق · برتقالي · أخضر** (الحيّ من 1.5.0، وقيم التوهج الجديدة واستدارة 12px ساكنتان) | **يعمل**: صفّ حقيقي `data-state="ongoing"` ⇒ صنف `dsh-st-live` · `::before` بـ`content:""` و`position:absolute` و`top/bottom:-6.39062px` (‏−20% من 32px) و`left:0` و`width:140.797px` = **55.0%** من صفّ عرضه 256px · `z-index:0` · `pointer-events:none` · `backgroundImage` بتدرّج شفاف→لون→شفاف · `animation: dsh-st-wave-pass 5s linear infinite` · `transform` تقدّم **86.26px في 900ms** (المتوقّع 86.17px) · الصفّ 32px · `backgroundColor: rgba(0,0,0,0)` (بلا أي مسحة منّا) · `overflow:hidden` والاستدارة من التطبيق **12px** (‏`.hIlkoa_sessionRow` ⇒ `border-radius: var(--dsw-radius-md)`؛ لا تصريح استدارة عندنا منذ 1.5.2) · **ينتظر**: محاكاة `data-state="warning"` ⇒ `dsh-st-wait` و`--dsh-st-wave-color` برتقالي و`backgroundImage` بتدرّج برتقالي ونفس الحركة `dsh-st-wave-pass 5s` · **انتهى**: `dsh-st-done` ⇒ `boxShadow = rgb(74,222,128) 3px 0 0 0 inset, rgb(74,222,128) -3px 0 0 0 inset` **بلا موجة** (`::before content: none` و`animationName: none`) · `prefers-reduced-motion: reduce` ⇒ `animation-name: none` والمدة `0s` والموجة ساكنة عند `transform e=35.1992px` (‏25% من 140.797px) · ارتفاع صفّ الجلسة 32px وصفّ المجلد 34px في كل القياسات · **تحديث 1.5.1/1.5.2 (ساكن، لم يُعَد القياس الحيّ):** الشفافيتان `rgba(111,183,255,.20)` و`rgba(255,180,84,.22)` في `lib/sheet.css` وفي `FALLBACK_CSS` المضمّن (محاكاة `index-inject` ⇒ 3 صفوف، الأول **13,213 محرفًا** يحمل القيمتين)، وأُزيل تصريح الاستدارة المحلي في 1.5.2 فصار صفّ النشاط يتبع استدارة التطبيق 12px؛ حاجز 401 على 13270 بقي حاجزًا ولم يُستخرج سرّ/كوكي. |
| عدّاد الجلسات | **يعمل حيًّا على كل مجلد** | **27 شارة من 27 صفًّا** (كل مساحة عمل ظاهرة فيها جلسة واحدة على الأقل) · الشارة دائرة `22px` بمركز مطابق لمركز الصفّ وبفجوة `8px` عن حدّ الصفّ، وتبقى `22px` للأعداد من رقم إلى رقمين وتصير كبسولة `~26.3px` عند ثلاثة أرقام · ولقطة الشريط الحيّة: 27 مساحة عمل · **91 جلسة إجمالًا** (95 في لقطة 1.4.0؛ تغيّرت بيانات التطبيق نفسها ومجموع الشارات = مجموع `group.sessionCount` = 91) |
| العدّ للمجلد المطويّ | **يعمل من حالة التطبيق (بلا شبكة)** | `dsh-arabic` مطويًّا: شارة `8` مقابل صفر صفّ ظاهر ⇒ وبفتحه: 6 ظاهرة + «Show 2 more sessions» = 8 (مطابقة تامّة) ثم أُعيد طيّه |
| تعديل الورقة/السكربتات بلا إعادة تشغيل | **نعم** | المدخل يقرأ `lib/sheet.css` و`lib/count.js` **و`lib/status.js`** من القرص عند كل طلب HTML — مُتحقَّق حيًّا بعد إنشاء تبويب اختبار جديد فقط: محاكاة 1.5.2 لمعالج `webserver/index-inject` على `lib/index.mjs` بجدول فارغ ⇒ **3 صفوف** بالأطوال (بالأحرف): style **13,213** · count **9,112** · status **12,573**، ولكلٍّ علامته. (حيًّا في 1.5.0: `<style>` واحد 12,875 · `<script>` عدّ 9,112 · `<script>` حالة 12,186.) |
| اسم npm | **متاح** | `npm view dsh-sidebar-tint version` ⇒ 404 |
| حساب GitHub | **جاهز** | `gh api user` ⇒ `SMSMy` |
| مستودع GitHub `SMSMy/dsh-sidebar-tint` | **غير موجود بعد** | `gh repo view SMSMy/dsh-sidebar-tint` ⇒ «Could not resolve to a Repository» ⇒ **لا حقول repository/homepage/bugs في package.json حتى يُنشأ المستودع** |
| جلسة npm | **غير مسجَّلة** | `npm whoami` ⇒ 401 ⇒ يلزم `npm login` من المالك |
| إقلاع واحد يثبت التجميع | **لم يُختبر** | يقتل جلسة الوكيل ⇒ يُجرَّب عند إغلاق التطبيق |

## الخطوة ١ — تحقّق المالك (قبل أي نشر)

أغلق التطبيق وافتحه، ثم:

1. **هل الشريط الجانبي ما زال ملوَّنًا؟** إن نعم ⇒ الإضافة تُجمَّع تلقائيًّا من `bundles` عند الإقلاع (وهذا هو الدليل الوحيد الذي لم يُتحقَّق منه بعد).
2. **إن رجع الشريط إلى لونه الواحد** ⇒ التجميع لم يقع. التشخيص بالترتيب:
   - افتح الصفحة واطلب مصدرها وابحث عن `dsh-sidebar-tint` في `<head>`: إن وُجد فالورقة مدفوعة والمشكلة في المُحدِّدات (تغيّرت أصناف الواجهة)؛ وإن لم يوجد فالمدخل لم يُجمَّع.
   - افحص `~/.dsh/profiles/desktop/package.json`: يجب أن يحمل `dsh-sidebar-tint` في `dependencies` **و** في `bundles`.
   - أعد التركيب: `dsh plugin --profile desktop add dsh-sidebar-tint` (أو مسار المشروع المحلّي).

## الخطوة ٢ — GitHub (الموصى به أولًا)

الترتيب: المستودع أولًا لأن الفهرس يجلب الوصف والنجوم منه، ولأن المراجعة تسبق النشر العام.

```powershell
cd C:\Code-backup\dsh-sidebar-tint
git init -b main
git add -A
git commit -m "feat: sidebar tint for DeepSeek Harness — distinguish workspace rows from session rows"
gh repo create SMSMy/dsh-sidebar-tint --public --source . --push
```

ثم أضف إلى `package.json` (بعد إنشاء المستودع):

```json
"repository": { "type": "git", "url": "git+https://github.com/SMSMy/dsh-sidebar-tint.git" },
"homepage": "https://github.com/SMSMy/dsh-sidebar-tint#readme",
"bugs": { "url": "https://github.com/SMSMy/dsh-sidebar-tint/issues" }
```

> **لماذا مؤجَّلة:** فحص `gh repo view SMSMy/dsh-sidebar-tint` (2026-10-16) أعاد «Could not resolve to a Repository» — لا يُدَّعى مستودع غير موجود في package.json.

## الخطوة ٣ — npm

```powershell
npm login          # يتولّاه المالك (متصفح/OTP)
cd C:\Code-backup\dsh-sidebar-tint
npm publish --access public
```

- الاسم `dsh-sidebar-tint` غير محجوز (‏404)، فإن رُفض الاسم لاحقًا فالبديل نطاق: `@smsmy/dsh-sidebar-tint` مع `--access public`.
- `scripts.prepack` يبني `lib/` تلقائيًّا عند النشر ⇒ لا حاجة لبناء يدوي قبله.
- **بعد النشر:** بدّل مسار التركيب المحلّي في ملف المالك إلى النسخة المنشورة:
  `dsh plugin --profile desktop add dsh-sidebar-tint` ثم أزل وصلة `link:` المحلّية.

## الخطوة ٤ — فهرس سوق DSH

بنية المدخل مقروءة من الفهرس الحيّ (`/dsh-market/registry` ⇒ `registry.plugins[]`، ‏4782 مدخلًا)، وحقولها:

```
name · owner · url · page · category · description{en,zh} · npm · version
stars · downloads · downloadsStart · downloadsEnd · downloadsCheckedAt
capabilities · capabilityRedLines · capabilityCheckedAt · install · added
```

مثال حقيقي (‏`dsh-j-space`):

```json
{ "name": "dsh-j-space", "owner": "AnonyJcy",
  "url": "https://github.com/AnonyJcy/dsh-j-space",
  "page": "https://awesome-dsh-plugin.com/p/AnonyJcy/dsh-j-space/",
  "npm": "@anonyjcy/dsh-j-space", "version": "1.2.4",
  "install": "dsh plugin --profile web add @anonyjcy/dsh-j-space" }
```

⇒ **شروط الدخول الفعلية:** مستودع GitHub عامّ + حزمة منشورة على npm (لأن `npm` و`version` حقول إلزامية) + أمر تركيب صحيح.

مدخلنا المقترح (‏`surfaces: ["host"]` ⇒ التركيب على ملف الديسكتوب لا web):

```json
{ "name": "dsh-sidebar-tint", "owner": "SMSMy",
  "url": "https://github.com/SMSMy/dsh-sidebar-tint",
  "npm": "dsh-sidebar-tint", "version": "1.5.2",
  "category": ["ui"],
  "description": { "en": "Distinguish workspace (folder) rows from session rows in the DSH sidebar: light pill, bold title, colored folder icon, a circular per-folder session-count badge pinned to the end of every folder row (collapsed folders included), and a soft light wave (pure-CSS card shimmer) passing across each session row (blue while running, amber while waiting for you, static green finish edges with no wave once finished until opened); sessions sit quieter and smaller.", "zh": "在 DSH 侧栏中区分工作区（文件夹）与会话：工作区为浅色胶囊、加粗标题、彩色文件夹图标，并在每个文件夹行行尾固定一枚圆形会话数量徽标（折叠的文件夹同样显示）；每个会话行带一道柔和光波（纯 CSS 卡片微光）：运行时蓝色、等待你时琥珀色、结束后无波且两侧静态绿边直到打开；会话更安静更小。" },
  "install": "dsh plugin --profile desktop add dsh-sidebar-tint" }
```

**ما لم يُتحقَّق منه بعد (يُسأل عند التنفيذ):** آلية إضافة مدخل إلى الفهرس (استمارة/مراجعة/توليد آلي من GitHub) ⇒ يُقرأ من `awesome-dsh-plugin.com` وقتها، ولا يُخمَّن الآن.

## ما لا ننشره

- `lib/` **لا يُرفع إلى Git** (مُستثنى في `.gitignore`) لأنه يُبنى في `prepack`؛ لكنه **يُرفع إلى npm** عبر `files` — القائمة الصريحة (13 ملفًا): `lib/index.mjs` · `lib/index.d.ts` · `lib/sheet.css` · **`lib/count.js`** · **`lib/status.js`** · `cordis.patch.yml` · `README.md` · `README.zh-CN.md` · `README.ar.md` · `PUBLISHING.md` · `LICENSE` · `assets/preview.png` (+ `package.json` ذاتيًّا). لا `src/` ولا `scripts/` في الحزمة (متحقَّق: صفر مدخل).
- لا صلاحيات شبكة ولا قراءة ملفات خارجية ولا استدعاء واجهة في الإضافة (`dshhub.permissions.network = []`) ⇒ لا `capabilityRedLines` متوقّعة في مراجعة الفهرس. **مصدر العدّ**: حالة التطبيق داخل الصفحة (React fiber `group.sessionCount`) ثم DOM، واحتياطيًّا الترتيب المسطّح. **مصدر الحالة**: مؤشّر التطبيق الأصلي `[data-state]` داخل صفّ الجلسة (‏`ongoing` / `warning` / `done`) ثم React fiber (`node.running` / `node.completed` / `node.pendingInteraction`) — كلّه في الذاكرة وبلا أي طلب شبكي، حتى same-origin.
- **بنية 1.5.2:** المدخل يقرأ `lib/sheet.css` **و**`lib/count.js` **و**`lib/status.js` من القرص عند كل طلب HTML (فالتعديل يظهر بإعادة تحميل الصفحة بلا بناء ولا إعادة تشغيل — مُتحقَّق حيًّا)، ويدفعها بحارس splice-then-push (ثلاث علامات: `dsh-sidebar-tint` و`dsh-st-count` و`dsh-st-status`). والشارة تُلحق بـ`projectRow` (صفّ أفقي) لا بـ`projectText` (عمود) ⇒ تقع في نهاية الصفّ متمركزة رأسيًّا. وموجة الحالة **عنصر زائف واحد على `sessionRow` نفسه** (‏`::before` بعرض 55% وتدرّج شفاف→لون→شفاف وميل `-12deg`، `z-index:0`، `pointer-events:none`، وأبناء الصفّ `z-index:1`، و`overflow:hidden` على صفّ النشاط فقط؛ والاستدارة من التطبيق **12px**: `.hIlkoa_sessionRow` ⇒ `border-radius: var(--dsw-radius-md)`، بلا تصريح محلي منذ 1.5.2) ⇒ لا عقدة DOM إضافية ولا ارتفاع إضافي، والنصّ فوق الضوء. لا موجة عند `dsh-st-done`.
- **إصلاح 1.2.1 — نوعية قاعدة «المحادثة المفتوحة»:** قاعدة التطبيق `.hIlkoa_sessionRow.hIlkoa_selected { background: var(--dsw-alias-interactive-bg-hover) }` بنوعية (0,2,0) تقع في ورقة لاحقة (فهرس 30) مقابل ورقتنا (فهرس 1)، فكانت تفوز بالنوعية المتعادلة + الترتيب ⇒ القيمة المحسوبة `rgba(255,255,255,.08)` لا معطفنا الأزرق (وحدّنا `3px` كان يظهر لأن التطبيق لا يعلن `box-shadow`). الحلّ: تكرار محدِّد السمة مرتين ⇒ نوعية (0,4,0)، بلا `!important` وبلا تغيير أي قيمة لونية. **الدليل الحيّ**: الصفّ المحدَّد الحقيقي ⇒ `rgba(111,183,255,.2)` + `rgb(111,183,255) 3px 0 0 0 inset`؛ وبإعادة القاعدة القديمة في CSSOM داخل تبويب الاختبار عادت `rgba(255,255,255,.08)` مع بقاء الحدّ (إعادة إنتاج العيب)، ثم أُعيد التحميل فعادت `.2`.

## دليل موجة الحالة (قياس حيّ 1.5.0 — 2026-10-17، وتحديث ساكن 1.5.1/1.5.2)

- **تحديث 1.5.1 (بطلب المالك «زد توهجها قليلًا»):** الشفافيتان صارتا `rgba(111,183,255,.20)` (يعمل) و`rgba(255,180,84,.22)` (ينتظر) بدل `.16/.18`. **وتحديث 1.5.2 (قرار المالك «12px مع زيادة التوهج»):** أُزيل تصريح الاستدارة المحلي من صفّ النشاط فصار يتبع استدارة التطبيق **12px** (‏`.hIlkoa_sessionRow` ⇒ `border-radius: var(--dsw-radius-md)`، و`:root --dsw-radius-md:12px` — متحقَّق ساكنًا في عميل workspace والثيم)، وبقي `overflow:hidden` للقصّ. التحقّق **ساكن**: `src/sheet.css` = `lib/sheet.css` (هاش واحد `4251EC89…`)، والقيمتان `.20/.22` موجودتان في `FALLBACK_CSS` المضمّن داخل `lib/index.mjs` (محاكاة `index-inject` ⇒ 3 صفوف، الأول 13,213 محرفًا) وفي صورة المقارنة `assets/radius-final.png` (قياس بكسيّ). **لم يُعَد القياس الحيّ** لأن فتح الواجهة بلا مصادقة يعيد 401، ولم يُستخرج أي سرّ أو كوكي التزامًا بقاعدة المالك. الأرقام التفصيلية أدناه (ومنها التدرّج بـ`0.16/0.18`) هي **سجلّ قياس جولة 1.5.0** نفسه، لا وصف الحالة الحالية.

- **الحالات الأربع مرصودة في التطبيق نفسه:** data-state="ongoing" (ويعمل معه وسم «Running» المخفي) · data-state="warning" (نصوصه المخفية: «Waiting for answer» / «Waiting for approval» / «Plan awaiting review») · data-state="done" (وسم «Completed») · ولا عنصر حالة للجلسة الخاملة. نموذج الجلسة في fiber يحمل: id · title · blank · running · runningSubagentCount · completed · pinned · archived · updatedAt ويُضاف pendingInteraction عند الانتظار.
- **التنفيذ (من الحزمة المرجعية stitch "CSS Card Shimmer"):** عنصر زائف واحد `::before` على صفّ الجلسة نفسه، بلا أي عقدة DOM محقونة: `content:""` · `position:absolute` · `top:-20%` · `bottom:-20%` · `left:0` · `width:55%` · `z-index:0` · `pointer-events:none` · `background: linear-gradient(90deg, transparent 0%, var(--dsh-st-wave-color) 50%, transparent 100%)` · `transform: translateX(-120%) skewX(-12deg)` · `animation: dsh-st-wave-pass 5s linear infinite`. وصفّ النشاط وحده (`dsh-st-live`/`dsh-st-wait`) يأخذ `position:relative; overflow:hidden` — والقصّ عند الحواف المنحنية هو ما يُخفي أطراف الموجة بسلاسة، والاستدارة نفسها **متروكة للتطبيق** (‏`.hIlkoa_sessionRow` ⇒ `border-radius: var(--dsw-radius-md)` = **12px**؛ لا تصريح محلي). **لا مسحة ولا `color-mix` على خلفية البطاقة**؛ الموجة وحدها هي اللون.
- **أزرق (يعمل) — صفّ حقيقي `data-state="ongoing"`:** `dsh-st-live` · `::before content:""` · `position:absolute` · `top/bottom:-6.39062px` (‏−20% من 32px) · `left:0` · `width:140.797px` = **55.0%** من صفّ عرضه 256px · `z-index:0` · `pointer-events:none` · `backgroundImage: linear-gradient(90deg, rgba(0,0,0,0) 0%, rgba(111,183,255,0.16) 50%, rgba(0,0,0,0) 100%)` · `animationName:dsh-st-wave-pass` · `5s` · `linear` · `infinite` · `transform` بمصفوفة `matrix(1, 0, -0.212557, 1, E, 0)` وتقدّمت `E` من **185.239px إلى 271.503px في 900ms** (‏86.264px؛ المتوقّع 478.7px/5s×0.9s = 86.17px) · الصفّ **32px** · `backgroundColor: rgba(0, 0, 0, 0)` (لا لون منّا) · `overflow:hidden` · النصّ فوق الموجة (أبناء الصفّ `z-index:1`).
- **برتقالي (ينتظر) — محاكاة مقيسة:** عُدِّل `data-state` للعنصر الأصلي مؤقتًا إلى `warning` في تبويب الاختبار ثم أُعيد ⇒ صنف `dsh-st-wait` · `--dsh-st-wave-color: rgba(255, 180, 84, .18)` · `backgroundImage: linear-gradient(90deg, rgba(0,0,0,0) 0%, rgba(255,180,84,0.18) 50%, rgba(0,0,0,0) 100%)` · `animationName:dsh-st-wave-pass` · `5s` · الصفّ 32px · عرض العنوان **189.828125px** قبل وأثناء (لا زحزحة) · وبعد إعادة `ongoing` عاد `--dsh-st-wave-color: rgba(111,183,255,.16)` والتدرّج الأزرق وزال أثر المحاكاة (`dotState: ongoing` · العنصر باقٍ).
- **أخضر (انتهى) — محاكاة الصنف:** أُزيل `dsh-st-live` وأُضيف `dsh-st-done` مؤقتًا على الصفّ في تبويب الاختبار ⇒ `boxShadow = rgb(74, 222, 128) 3px 0 0 0 inset, rgb(74, 222, 128) -3px 0 0 0 inset` · `::before content: none` (لا موجة) · `animationName: none` · الصفّ 32px · ثم أُعيد `dsh-st-live` فعاد `content:""` و`animationName:dsh-st-wave-pass`. (لا صفّ `data-state="done"` حقيقي في الشريط أثناء القياس، فاستُخدمت محاكاة الصنف نفسها.)
- **الحركة المخفّضة (`emulate prefersReducedMotion: reduce`):** `animationName: none` · `animationDuration: 0s` · `transform` مصفوفة `e=35.1992px` = **25.0%** من عرض الموجة 140.797px (أي `translateX(25%)` الساكنة) · اللون باقٍ (التدرّج الأزرق) · ثم أُعيد `no-preference` وعادت الحركة `dsh-st-wave-pass 5s` حالًا.
- **لا زحزحة ولا انحدار:** عرض صندوق العنوان **189.828125px** في لحظتين من الحركة (‏E=185.239 وE=271.503) وعنوانه الأيسر 40px · عنوان عربي مؤقّت طويل (115 محرفًا) ⇒ `scrollWidth 635` مقابل `clientWidth 190` مع `overflow:hidden` و`text-overflow:ellipsis` و`white-space:nowrap` والصفّ 32px، ثم أُعيد النصّ (`restored:true` و`scrollWidth` عاد 190) · 27 صفّ مجلد بارتفاع **34px** · **27 شارة** من 27 ومجموع `group.sessionCount` = **91** (22×22 للأعداد من رقمين، وأوسعها 22.17px) · صفوف الجلسات الظاهرة 2 بارتفاع **32px** (بقية المجلدات مطويّة) · الصفحة تحوي **صفر** عنصر `.dsh-st-wave` · وسم `<style>` واحد بطول **12,875 محرفًا** · سكربت عدّ واحد **9,112** · سكربت حالة واحد **12,186** · لا رسالة من `dsh-sidebar-tint` في الكونسول (رسالة التطبيق الوحيدة: حقل نموذج بلا id/name).
- **البيئة:** الواجهة الحيّة على **127.0.0.1:13270** هي التي تخدم التطبيق (‏19387 غير مستمع: `TcpTestSucceeded=False`)؛ فُتح تبويب اختبار جديد بـ`?v=…` وتبويب المالك لم يُنقر ولم يُعاد تحميله ولم يُقيَّم.
- **لا وضع خطأ للجلسات:** مكوّن StateDot في نظام التصميم يدعم data-state="error"، لكن دالة حالة الجلسة في الشريط **لا تصدره** (لا حقل خطأ في نموذج الجلسة) ⇒ لم يُضَف أحمر. ولا يوجد وضع «في الطابور» أو «متوقّف» في هذا الإصدار. idle وحده بلا مؤشّر.
- **الأولوية:** الصفّ المحدَّد (معطف + حدّ أزرق) > انتهى-قبل-الفتح (أخضر؛ لا يُرسم على صفّ محدَّد) > ينتظر (موجة برتقالية) > يعمل (موجة زرقاء) > خامل (لا شيء).
- **حدود مقصودة:** الحركة تتوقّف مع prefers-reduced-motion (`animation-name:none` · `animation-duration:0s` · الموجة ساكنة عند `translateX(25%)`) ويبقى اللون · علامة الانتهاء في sessionStorage لهذا التبويب فقط ولا تُشارك تبويب آخر · إن تغيّرت أصناف/مفاتيح React بعد ترقية فالسكربت يسقط بصمت إلى DOM ثم لا يرسم شيئًا بدل أن يكسر الصفحة · **لا أصول SVG بعد اليوم:** لون الموجة متغيّر CSS لكل حالة (`--dsh-st-wave-color: rgba(111,183,255,.20)` يعمل · `rgba(255,180,84,.22)` ينتظر)، وتغيير لون الشيمر يتطلّب تعديل التعريفين في `src/sheet.css` — لا تبديل أصول (موثَّق في README الثلاثة).
