/** علامة نصّية داخل الورقة تمنع دفعها مرتين. */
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
