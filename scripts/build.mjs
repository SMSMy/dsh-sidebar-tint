/**
 * بناء بلا اعتماديات: يولّد `lib/index.mjs` من القالب `src/index.mjs`
 * بتضمين `src/sheet.css` (نسخة احتياطية) و`src/count.js` (سكربت العدّ)
 * عبر JSON.stringify — لا قوالب يدوية، فكل محارف النص تمرّ سالمة.
 * وينسخ الورقة إلى `lib/sheet.css` والسكربت إلى `lib/count.js` (المصدران
 * الحيّان اللذان يقرؤهما المدخل عند كل دفع)، ويكتب `lib/index.d.ts`.
 */
import { copyFileSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const read = (name) => readFileSync(join(root, 'src', name), 'utf8')

const sheet = read('sheet.css')
const count = read('count.js')
const status = read('status.js')
let template = read('index.mjs')

if (!sheet.includes('dsh-sidebar-status')) {
  throw new Error('build: src/sheet.css لا يحمل العلامة dsh-sidebar-status')
}
if (!sheet.includes('dsh-sidebar-tint')) {
  throw new Error('build: src/sheet.css فقد سطر التوافق dsh-sidebar-tint (يلزم لـfiber قديم محمّل قبل إعادة التشغيل)')
}
if (!count.includes('dsh-st-count')) {
  throw new Error('build: src/count.js لا يحمل العلامة dsh-st-count')
}
if (!status.includes('dsh-st-status')) {
  throw new Error('build: src/status.js لا يحمل العلامة dsh-st-status')
}
if (
  !template.includes("'__FALLBACK_CSS__'") ||
  !template.includes("'__COUNT_SCRIPT__'") ||
  !template.includes("'__STATUS_SCRIPT__'")
) {
  throw new Error('build: src/index.mjs ينقصه رمز تضمين FALLBACK_CSS أو COUNT_SCRIPT أو STATUS_SCRIPT')
}

/* ⚠ درس مقيس: الاستبدال بدالة لا بنصّ. لو مُرِّر النصّ مباشرةً لتفسّرت
   أنماط `$` داخل الكود المضمَّن (مثل `$'` في '__reactFiber$') كمراجع
   استبدال ⇒ يتمزّق القالب ويصير ملفًّا غير صالح نحويًّا. */
template = template.replace("'__FALLBACK_CSS__'", () => JSON.stringify(sheet))
template = template.replace("'__COUNT_SCRIPT__'", () => JSON.stringify(count))
template = template.replace("'__STATUS_SCRIPT__'", () => JSON.stringify(status))

mkdirSync(join(root, 'lib'), { recursive: true })
writeFileSync(join(root, 'lib', 'index.mjs'), template)
copyFileSync(join(root, 'src', 'sheet.css'), join(root, 'lib', 'sheet.css'))
copyFileSync(join(root, 'src', 'count.js'), join(root, 'lib', 'count.js'))
copyFileSync(join(root, 'src', 'status.js'), join(root, 'lib', 'status.js'))

writeFileSync(join(root, 'lib', 'index.d.ts'), `/** علامة نصّية داخل الورقة تمنع دفعها مرتين. */
export declare const STYLE_MARK: string
/** علامة نصّية داخل سكربت العدّ تمنع دفعه مرتين. */
export declare const COUNT_MARK: string
/** علامة نصّية داخل سكربت الحالة تمنع دفعه مرتين. */
export declare const STATUS_MARK: string
/** نسخة الورقة المضمّنة (احتياط عند فشل قراءة lib/sheet.css). */
export declare const FALLBACK_CSS: string
/** سكربت عدّ الجلسات المضمّن (احتياط عند فشل قراءة lib/count.js). */
export declare const COUNT_SCRIPT: string
/** سكربت حالة الجلسات المضمّن (احتياط عند فشل قراءة lib/status.js). */
export declare const STATUS_SCRIPT: string
declare const plugin: { name: string; apply(root: unknown): void }
export default plugin
`)

console.log('built lib/index.mjs + lib/sheet.css + lib/count.js + lib/status.js + lib/index.d.ts')
