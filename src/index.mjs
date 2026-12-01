/**
 * dsh-sidebar-status — طبقة حالة الشريط الجانبي لـ DeepSeek Harness.
 * (الاسم السابق: dsh-sidebar-tint — توافقية 1.7.0.)
 *
 * القناة: `webserver/index-inject` (نصف الديسكتوب). عند كل طلب HTML:
 *   1. تُقرأ الورقة **وسكربتا العدّ والحالة** من القرص (lib/sheet.css
 *      وlib/count.js وlib/status.js — أشقّاء هذا الملف) — فالتعديل على أيٍّ
 *      منها يظهر بإعادة تحميل الصفحة
 *      **بلا إعادة بناء ولا إعادة تشغيل** (درس مقيس: كائن الوحدة في مضيف DSH
 *      يُخزَّن عند أول تحميل).
 *   2. إن فشلت القراءة (أو غابت العلامة) سقطنا إلى نسخة مضمّنة في هذا الملف
 *      (يولّدها build.mjs عبر JSON.stringify).
 *   3. حارس splice-then-push: نحذف من الجدول كل صفّ يحمل علامتنا ثم ندفع
 *      نسختنا ⇒ أحدث fiber يفوز دائمًا حتى مع بقاء fiber قديم مخزَّن.
 *   4. ثم ندفع سكربت العدّ (الشارات + الأدوات + المثبّتة) بعلامته الخاصة.
 *   5. ثم سكربت حالة الجلسات (الحواف + الأخضر) بعلامته الخاصة.
 *
 * ⚠ التوافقية: علامة الورقة صارت `dsh-sidebar-status`، لكن lib/sheet.css
 * يحمل أيضًا الاسم القديم `dsh-sidebar-tint` في تعليق توافق. سبب ذلك عملي:
 * fiber محمّل من نسخة سابقة (كما في الجلسة التي كُتب فيها 1.7.0) يفحص
 * العلامة القديمة نصّيًّا، فلو حُذفت لسقط ذلك fiber إلى النسخة المضمّنة
 * القديمة وتوقّف التحديث الحيّ للورقة. لا تحذف سطر التوافق قبل إعادة تشغيل.
 *
 * الأصناف المستهدفة مُجزَّأة (hashed) في البناء، فتُطابَق باحتواء النصّ
 * (`[class*="_projectRow"]`) لا بالاسم الحرفي.
 *
 * التغيير لوني/طباعي فقط: لا اتجاه (الهيكل يبقى LTR كما تقتضي سياسة المالك)،
 * ولا تغيير عرض/ارتفاع للصفوف نفسها — والهامش العلوي 8px فوق كل مجلد استثناء
 * مقصود يُفصح عنه في التوثيق.
 */
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

/** علامة الورقة: تبقى في أول الورقة (حارس الدفع). */
export const STYLE_MARK = 'dsh-sidebar-status'
/** علامة سكربت العدّ: موجودة نصّيًّا داخل السكربت نفسه. */
export const COUNT_MARK = 'dsh-st-count'
/** علامة سكربت الحالة: موجودة نصّيًّا داخل السكربت نفسه. */
export const STATUS_MARK = 'dsh-st-status'

/** نسخة الورقة المضمّنة (يستبدلها build.mjs عبر JSON.stringify). */
export const FALLBACK_CSS = '__FALLBACK_CSS__'
/** سكربت العدّ المضمّن (يستبدله build.mjs عبر JSON.stringify). */
export const COUNT_SCRIPT = '__COUNT_SCRIPT__'
/** سكربت الحالة المضمّن (يستبدله build.mjs عبر JSON.stringify). */
export const STATUS_SCRIPT = '__STATUS_SCRIPT__'

/** مسار الورقة الحيّة: lib/sheet.css شقيق هذا الملف. */
const SHEET_PATH = join(dirname(fileURLToPath(import.meta.url)), 'sheet.css')
/** مسار سكربت العدّ الحيّ: lib/count.js شقيق هذا الملف. */
const COUNT_PATH = join(dirname(fileURLToPath(import.meta.url)), 'count.js')
/** مسار سكربت الحالة الحيّ: lib/status.js شقيق هذا الملف. */
const STATUS_PATH = join(dirname(fileURLToPath(import.meta.url)), 'status.js')

/**
 * نصّ حيّ من القرص بشرط أن يحمل العلامة (فالجدول يُمحى بها لاحقًا).
 * أي فشل قراءة أو غياب علامة ⇒ النسخة المضمّنة.
 */
function liveText(path, mark, fallback) {
  try {
    const raw = readFileSync(path, 'utf8')
    if (typeof raw === 'string' && raw.includes(mark)) return raw
  } catch (err) {
    /* يسقط إلى المضمّنة */
  }
  return fallback
}

/** حذف كل صفّ من الجدول يحمل العلامة (بجنسه) — ثم يُدفع البديل بعده. */
function spliceMarked(table, kind, mark) {
  for (let i = table.length - 1; i >= 0; i--) {
    const row = table[i]
    if (row && row.kind === kind && typeof row.text === 'string' && row.text.includes(mark)) {
      table.splice(i, 1)
    }
  }
}

export default {
  name: 'dsh-sidebar-status',

  apply(root) {
    root.on('webserver/index-inject', (table) => {
      try {
        if (!Array.isArray(table)) return
        const css = liveText(SHEET_PATH, STYLE_MARK, FALLBACK_CSS)
        spliceMarked(table, 'style', STYLE_MARK)
        table.push({ kind: 'style', text: css })
        const script = liveText(COUNT_PATH, COUNT_MARK, COUNT_SCRIPT)
        if (script) {
          spliceMarked(table, 'script', COUNT_MARK)
          table.push({ kind: 'script', placement: 'body', text: script })
        }
        const status = liveText(STATUS_PATH, STATUS_MARK, STATUS_SCRIPT)
        if (status) {
          spliceMarked(table, 'script', STATUS_MARK)
          table.push({ kind: 'script', placement: 'body', text: status })
        }
      } catch (err) {
        // لا تُسقِ رسم الصفحة بسبب ورقة أنماط أو سكربت عدّ أو حالة.
      }
    })
  }
}
