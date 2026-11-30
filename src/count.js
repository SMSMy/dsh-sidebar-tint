/**
 * dsh-sidebar-tint — سكربت عدّ جلسات المجلدات (Vanilla، بلا اعتماديات).
 *
 * ═══ بنية الصفّ المقيسة حيًّا (DSH 0.2.0-rc.2، 2026-10-16) ═══
 *   [role="tree"]
 *     └─ _9lTDKa_groupSection        ← وعاء المجلد الواحد: صفُّه + جلساته
 *          ├─ _root_38jqx_3          ← غلاف صفّ المجلد (34px)
 *          │    └─ hIlkoa_projectRow ← display:flex; flex-direction:ROW;
 *          │         │                 align-items:center; gap:6px; padding:0 8px
 *          │         ├─ slot.folder      (أيقونة 16px)
 *          │         ├─ slot.chevron     (display:none حتى التحويم)
 *          │         ├─ hIlkoa_projectText ← **flex-direction:COLUMN**; flex:1 1 0%
 *          │         │     └─ hIlkoa_title  (overflow:hidden + ellipsis جاهزان)
 *          │         └─ hIlkoa_rowActions (display:none)
 *          ├─ _root_38jqx_3 …        ← أغلفة صفوف الجلسات (32px لكلٍّ)
 *          └─ _9lTDKa_sessionOverflowButton («Show N more sessions»)
 *
 * ⇒ درس مقيس: `projectText` **عمود** لا صفّ. فإلحاق الشارة به كان يُنزلها
 *   سطرًا ثانيًا وسط الصفّ (العيب المُبلَّغ). الصحيح: تُلحق بـ`projectRow`
 *   نفسه (الصفّ الأفقي) آخرَ عنصر ⇒ تقع في نهاية الصفّ ومتمركزة رأسيًّا.
 *
 * ═══ مصدر العدّ (بترتيب الأولوية، بلا شبكة إطلاقًا) ═══
 *   1. حالة التطبيق نفسها: `group.sessionCount` في React fiber الخاص بصفّ
 *      المجلد — قراءة فقط من الذاكرة، لا شبكة ولا تعديل. قياس 2026-10-16:
 *      تساوي تمامًا (صفوف الجلسات الظاهرة + رقم زرّ «Show N more sessions»)
 *      في 10/10 مجلدات مفتوحة، وهي **المصدر الوحيد** المتاح للمجلد المطويّ
 *      (جلساته لا تُعرض في DOM إطلاقًا: 17 مطويًّا، منها 16 بعدد > 0).
 *   2. احتياطيًّا إن غاب الـfiber: (جلسات الوعاء الظاهرة + رقم زرّ الفيض).
 *   3. احتياطيًّا أخيرًا إن غابت أوعية `groupSection`: العدّ بالترتيب المسطّح
 *      (جلساتُ المجلد تلي صفَّه).
 *   4. وإن غاب كل ذلك والمجلد مطويّ ⇒ **لا شارة** (لا نخترع رقمًا ولا نعرض
 *      عددًا ناقصًا كأنه كامل).
 *
 * الدفاعية: حارس window.__DST_COUNT__ ضد الدفع المزدوج؛ كل شيء داخل try/catch
 * فلا تُكسر الصفحة؛ تحذير واحد فقط عند اختفاء البنية بعد أن رُئيت؛ لا مسّ
 * للاتجاه ولا للأصناف الأصلية (dsh-arabic آمنة)؛ MutationObserver مخمَّد 150ms.
 *
 * ملاحظة للترقية: المحددات تُطابَق باحتواء النصّ (projectRow/sessionRow/…)
 * لا بالبادئة المجزأة، فتنجو من تغيّر البادئة وحدها.
 */
(() => {
  'use strict'

  /* dsh-st-count — علامة الحارس (تُفحص نصّيًّا عند الدفع) */
  if (window.__DST_COUNT__) return
  window.__DST_COUNT__ = true

  const BADGE = 'dsh-st-count'
  const DELAY_MS = 150
  const ROW_SEL = '[class*="projectRow"]'
  const SESSION_SEL = '[class*="sessionRow"]'
  const GROUP_SEL = '[class*="groupSection"]'
  const OVERFLOW_SEL = '[class*="sessionOverflowButton"]'
  const TEXT_SEL = '[class*="projectText"]'
  const FLAT_SEL = ROW_SEL + ', ' + SESSION_SEL
  const FIBER_PREFIX = '__reactFiber$'
  const FIBER_MAX_DEPTH = 12

  let warned = false
  let seen = false
  let timer = null

  /** تحذير واحد فقط، وبعد أن رأينا البنية مرة ⇒ اختفت لاحقًا (ترقية غالبًا). */
  function warnOnce() {
    if (warned) return
    warned = true
    console.warn(
      '[dsh-sidebar-tint] لم يُعثر على صفوف projectRow/sessionRow — الأرجح أن بنية الشريط تغيّرت بعد ترقية DSH.'
    )
  }

  function classOf(el) {
    return el && typeof el.className === 'string' ? el.className : ''
  }

  /**
   * عدد التطبيق نفسه: `group.sessionCount` من React fiber الخاص بالصفّ.
   * قراءة فقط وبلا شبكة؛ أي فشل ⇒ null (فيسقط السكربت إلى DOM).
   */
  function appCount(row) {
    try {
      const keys = Object.keys(row)
      let key = null
      for (let i = 0; i < keys.length; i++) {
        if (keys[i].indexOf(FIBER_PREFIX) === 0) {
          key = keys[i]
          break
        }
      }
      if (!key) return null
      let fiber = row[key]
      for (let depth = 0; fiber && depth < FIBER_MAX_DEPTH; depth++) {
        const props = fiber.memoizedProps
        const group = props && props.group
        if (
          group &&
          typeof group === 'object' &&
          typeof group.sessionCount === 'number' &&
          isFinite(group.sessionCount)
        ) {
          return group.sessionCount
        }
        fiber = fiber.return
      }
    } catch (err) {
      /* لا fiber ⇒ null */
    }
    return null
  }

  /** وعاء المجلد الذي يخصّ هذا الصفّ (صفُّه وجلساته في groupSection واحدة). */
  function sectionOf(row) {
    const found = typeof row.closest === 'function' ? row.closest(GROUP_SEL) : null
    return found || row.parentElement || null
  }

  /** صفوف الجلسات الظاهرة داخل هذا الوعاء وحده. */
  function visibleSessions(section) {
    if (!section) return 0
    let n = 0
    const rows = section.querySelectorAll(SESSION_SEL)
    for (let i = 0; i < rows.length; i++) {
      const owner = typeof rows[i].closest === 'function' ? rows[i].closest(GROUP_SEL) : null
      if (!owner || owner === section) n++
    }
    return n
  }

  /** رقم زرّ «Show N more sessions» (فيض المجلد المفتوح) — أو 0. */
  function overflowCount(section) {
    if (!section) return 0
    const btn = section.querySelector(OVERFLOW_SEL)
    if (!btn) return 0
    const m = /(\d+)/.exec(btn.textContent || '')
    return m ? Number(m[1]) : 0
  }

  /** احتياطي مسطّح: جلساتُ كل مجلد تلي صفَّه حتى المجلد التالي. */
  function flatCounts(rows) {
    const map = new Map()
    let current = null
    for (let i = 0; i < rows.length; i++) {
      const cls = classOf(rows[i])
      if (cls.indexOf('projectRow') !== -1) {
        current = rows[i]
        map.set(current, 0)
      } else if (current && cls.indexOf('sessionRow') !== -1) {
        map.set(current, map.get(current) + 1)
      }
    }
    return map
  }

  /** العدد المعروض لمجلد: حالة التطبيق ← DOM الوعاء ← المسطّح ← null. */
  function countFor(row, flat) {
    const fromApp = appCount(row)
    if (fromApp !== null) return fromApp

    const section = sectionOf(row)
    const n = visibleSessions(section) + overflowCount(section)
    if (n > 0) return n
    if (row.getAttribute('aria-expanded') === 'true') return flat.get(row) || 0
    return null
  }

  /** نظافة: شارة قديمة عالقة داخل حاوية النصّ العمودية (من نسخة سابقة). */
  function dropStray(row, keep) {
    const text = row.querySelector(TEXT_SEL)
    if (!text) return
    const stray = text.querySelector('.' + BADGE)
    if (stray && stray !== keep) stray.remove()
  }

  /** إنشاء/تحديث/حذف شارة الصفّ، ووضعها آخرَ عنصر في صفّ المجلد. */
  function applyBadge(row, n) {
    let badge = null
    const kids = row.children
    for (let i = 0; i < kids.length; i++) {
      if (kids[i].classList && kids[i].classList.contains(BADGE)) {
        badge = kids[i]
        break
      }
    }

    if (n === null || n === 0) {
      if (badge) badge.remove()
      dropStray(row, null)
      return
    }

    const text = String(n)
    if (!badge) {
      badge = document.createElement('span')
      badge.className = BADGE
      badge.textContent = text
    } else if (badge.textContent !== text) {
      badge.textContent = text
    }
    /* آخر عنصر في الصفّ = أقصى اليمين في الهيكل LTR. بلا طفرة إن كانت في مكانها. */
    if (badge.parentElement !== row || row.lastElementChild !== badge) row.appendChild(badge)
    dropStray(row, badge)
  }

  /** جولة واحدة: احسب لكل مجلد عدد جلساته وحدّث الشارات. */
  function tick() {
    try {
      const root = document.querySelector('[role="tree"]') || document
      const rows = root.querySelectorAll(ROW_SEL)
      if (!rows.length) {
        if (seen) warnOnce()
        return
      }
      seen = true
      const flat = flatCounts(root.querySelectorAll(FLAT_SEL))
      for (let i = 0; i < rows.length; i++) applyBadge(rows[i], countFor(rows[i], flat))
    } catch (err) {
      /* لا تكسر الصفحة أبدًا. */
    }
  }

  /** مخمَّد: تجميع الطفرات المتلاحقة في جولة واحدة. */
  function schedule() {
    if (timer) return
    timer = setTimeout(() => {
      timer = null
      tick()
    }, DELAY_MS)
  }

  /** هل الطفرة من صنع الشارات نفسها؟ (قطع حلقة المراقب) */
  function isOwnMutation(record) {
    const t = record.target
    const el = t && t.nodeType === 1 ? t : t && t.parentElement
    if (el && typeof el.closest === 'function' && el.closest('.' + BADGE)) return true
    const lists = [record.addedNodes, record.removedNodes]
    for (let i = 0; i < lists.length; i++) {
      const nodes = lists[i]
      if (!nodes) continue
      for (let j = 0; j < nodes.length; j++) {
        const n = nodes[j]
        if (n && n.nodeType === 1 && n.classList && n.classList.contains(BADGE)) return true
      }
    }
    return false
  }

  function start() {
    tick()
    const observer = new MutationObserver((records) => {
      for (let i = 0; i < records.length; i++) {
        if (!isOwnMutation(records[i])) {
          schedule()
          return
        }
      }
    })
    try {
      observer.observe(document.body, { childList: true, subtree: true })
    } catch (err) {
      /* حتى لو مُنع المراقب، تبقى الجولة الأولى مطبَّقة. */
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', start, { once: true })
  } else {
    start()
  }
})()
