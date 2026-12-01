/**
 * dsh-sidebar-status — حالة المحادثة: حافةٌ يسرى واحدة (زرقاء تعمل · برتقالية تنتظر · خضراء انتهت).
 *
 * dsh-st-status — علامة الحارس (تُفحص نصّيًّا عند الدفع، فلا تُحذف)
 *
 * ═══ الحالات الأربع المقيسة حيًّا (DSH 0.2.2-rc.5، 2026-12-01) ═══
 * التطبيق نفسه يعلن حالة كل جلسة عبر `StateDot` داخل خانة الدور (slot):
 *   • `data-state="ongoing"` ⇒ الوكيل يعمل.                       → حافة زرقاء هادئة
 *   • `data-state="warning"` ⇒ ينتظر المستخدم (سؤال/موافقة/مراجعة). → برتقالية متنفّسة
 *   • `data-state="done"`    ⇒ انتهى ولم يُفتح بعد.               → خضراء ثابتة
 *   • «انتهى منذ أكثر من 24 ساعة» → خضراء باهتة (تمييز القديم عن الجديد).
 *   • لا عنصر حالة ⇒ `idle` (الخانة تُفرَّغ أو تعرض slot الإضافات). → بلا مؤشّر
 *
 * ═══ الطبقة (لا حقن DOM) ═══
 * السكربت لا يضيف أي عنصر إلى الصفّ: يكتفي بصنف الحالة، والورقة ترسم حافة
 * يسرى واحدة بـinset box-shadow في الموضع نفسه لكل حالة. الحافة لا تزيد
 * ارتفاع الصفّ ولا تخرج عن حدوده، والنبض يتوقّف مع prefers-reduced-motion.
 * ⚠ الحافة **فيزيائية** يسارًا لا منطقية: الشريط LTR، وinset box-shadow
 * لا يقرأ direction ⇒ آمن مع نصّ عربي داخله.
 *
 * ═══ حالة المجلد ═══
 * لم تبقَ هنا: صارت في src/count.js لأنها تحتاج `list.byId` + `workspaces`
 * لحساب جلسات المجلد **المطويّ** أيضًا (‏1.6.0 كان يحسب الظاهر وحده فيبقى
 * المجلد المطويّ رماديًّا). هذه الطبقة تنشر حالة كل جلسة ظاهرة عبر
 * `window.__DST_STATUS__.get(id)` ليقرأها العدّاد.
 *
 * ═══ المصدر (بلا شبكة وبلا تعديل لحالة التطبيق) ═══
 *   1. DOM الأصلي: عنصر `[data-state]` داخل خانة الصفّ.
 *   2. إن غاب: React fiber الصفّ (`__reactFiber$` ← `memoizedProps.node`)
 *      بحقول «نايتف»: id · title · blank · running · runningSubagentCount ·
 *      completed · pinned · archived · updatedAt · pendingInteraction.
 *   3. `updatedAt` يُستعمل لعمر «انتهى» (24h) أيضًا.
 *
 * ═══ «انتهى حتى يفتحها المستخدم» ═══
 *   • الأخضر يظهر عند `done` الأصلية، أو عند انتقال live|wait ⇒ idle ولم
 *     تكن الصفّ محدَّدة (بعد جولة تأكيد واحدة ≈ 700ms).
 *   • يُحذف فورًا عند أي نقرة على الصفّ (فتح = قراءة)، أو عند ظهوره محدَّدًا،
 *     أو عند عودة النشاط.
 *   • الثبات عبر إعادة التحميل: `sessionStorage` (تبويب فقط): تبقى بعد
 *     إعادة التحميل، وتزول عند الفتح، ولا تتسرّب إلى تبويب آخر.
 *
 * الدفاعية: حارس window.__DST_STATUS__؛ كل شيء داخل try/catch؛ تحذير واحد
 * فقط إن اختفت الصفوف بعد رؤيتها؛ لا شبكة ولا اعتماديات؛ لا تغيير في
 * ارتفاع الصفّ ولا في الأصناف الأصلية (نضيف أصنافنا فقط).
 */
(() => {
  'use strict'

  /* dsh-st-status — علامة الحارس (تُفحص نصّيًّا عند الدفع) */
  if (window.__DST_STATUS__) return
  window.__DST_STATUS__ = true

  const VERSION = '1.8.0'
  const POLL_MS = 1200
  const DEBOUNCE_MS = 160
  const STALE_MS = 24 * 60 * 60 * 1000
  const ROW_SEL = '[role="treeitem"][class*="sessionRow"]'
  const FIBER_PREFIX = '__reactFiber$'
  const FIBER_MAX_DEPTH = 12
  const STORE_KEY = 'dsh-st-done-v1'
  const CLS_LIVE = 'dsh-st-live'
  const CLS_WAIT = 'dsh-st-wait'
  const CLS_DONE = 'dsh-st-done'
  const CLS_STALE = 'dsh-st-done-stale'

  /** آخر حالة مرصودة لكل جلسة (المفتاح = معرّف الجلسة أو الصفّ). */
  const last = new Map()
  /** انتقالٌ إلى idle ينتظر جولة تأكيد قبل تعليم «انتهى». */
  const pending = new Set()
  /** فُتحت في هذه الصفحة ⇒ لا أخضر لها حتى تعمل من جديد. */
  const opened = new Set()
  /** «انتهى ولم يُفتح» الباقية عبر إعادة التحميل (sessionStorage). */
  const stored = new Set()
  /** حالة كل جلسة ظاهرة في آخر جولة — يقرأها العدّاد. */
  const stateMap = new Map()

  let warned = false
  let seen = false
  let timer = null
  let changed = false

  function warnOnce() {
    if (warned) return
    warned = true
    try {
      console.warn('[dsh-sidebar-status] لم يُعثر على صفوف sessionRow — الأرجح أن بنية الشريط تغيّرت بعد ترقية DSH.')
    } catch (err) {
      /* حتى التحذير لا يكسر الصفحة */
    }
  }

  function loadStored() {
    try {
      const raw = window.sessionStorage.getItem(STORE_KEY)
      if (!raw) return
      const list = JSON.parse(raw)
      if (Array.isArray(list)) {
        for (let i = 0; i < list.length; i++) {
          if (typeof list[i] === 'string' && list[i]) stored.add(list[i])
        }
      }
    } catch (err) {
      /* بلا تخزين: تبقى العلامة في الذاكرة فقط */
    }
  }

  function saveStored() {
    try {
      window.sessionStorage.setItem(STORE_KEY, JSON.stringify(Array.from(stored)))
    } catch (err) {
      /* قد يمنع المتصفح التخزين؛ الميزة تبقى في الذاكرة */
    }
  }

  function markDone(id) {
    if (!id) return
    if (stored.has(id)) return
    stored.add(id)
    saveStored()
    changed = true
  }

  function clearDone(id) {
    if (!id) return
    const had = stored.delete(id)
    if (had) {
      saveStored()
      changed = true
    }
  }

  function classOf(el) {
    return el && typeof el.className === 'string' ? el.className : ''
  }

  /** حالة الجلسة الأصلية كما يعرضها التطبيق: ongoing/warning/done/idle أو null. */
  function nativeState(row) {
    try {
      const slot = row.querySelector('[class*="slot"]')
      if (!slot) return null
      const dots = slot.querySelectorAll('[data-state]')
      for (let i = 0; i < dots.length; i++) {
        const value = dots[i].getAttribute('data-state')
        if (value === 'ongoing' || value === 'warning' || value === 'done' || value === 'idle') return value
      }
    } catch (err) {
      /* لا مصدر DOM */
    }
    return null
  }

  function fiberNode(row) {
    try {
      const keys = Object.keys(row)
      let key = null
      for (let i = 0; i < keys.length; i++) {
        if (keys[i].indexOf(FIBER_PREFIX) === 0) { key = keys[i]; break }
      }
      if (!key) return null
      let fiber = row[key]
      for (let depth = 0; fiber && depth < FIBER_MAX_DEPTH; depth++) {
        const props = fiber.memoizedProps
        const node = props && props.node
        if (node && typeof node === 'object' && typeof node.id === 'string'
          && ('running' in node || 'completed' in node || 'pendingInteraction' in node)) {
          return node
        }
        fiber = fiber.return
      }
    } catch (err) {
      /* بلا fiber */
    }
    return null
  }

  function idOf(row, node) {
    try {
      const key = row.getAttribute('data-row-key') || ''
      const match = /^session:(.+)$/.exec(key)
      if (match) return match[1]
    } catch (err) {
      /* لا مفتاح */
    }
    return node && typeof node.id === 'string' ? node.id : null
  }

  function isSelected(row) {
    if (row.getAttribute('aria-selected') === 'true') return true
    return classOf(row).indexOf('selected') !== -1
  }

  /** بيانات byId من SessionTree كاملة (مرة واحدة في الجولة) — أدقّ من DOM. */
  function treeSessions() {
    try {
      const tree = document.querySelector('[role="tree"]')
      if (!tree) return null
      const base = tree.querySelector(ROW_SEL) || tree
      let fiber = null
      const keys = Object.keys(base)
      for (let i = 0; i < keys.length; i++) {
        if (keys[i].indexOf(FIBER_PREFIX) === 0) { fiber = base[keys[i]]; break }
      }
      for (let depth = 0; fiber && depth < 24; depth++) {
        const type = fiber.type
        if (type && (type.displayName || type.name) === 'SessionTree') {
          const props = fiber.memoizedProps
          return props && props.list && props.list.byId ? props.list.byId : null
        }
        fiber = fiber.return
      }
    } catch (err) {
      /* بلا byId */
    }
    return null
  }

  /**
   * الحالة المعروضة: DOM أولًا، ثم fiber، ثم byId (‏userQuestions.active
   * تعني انتظارًا حتى لو تأخّر مؤشّر الخانة).
   */
  function stateOf(row, node, appNode) {
    const native = nativeState(row)
    if (native === 'ongoing') return 'live'
    if (native === 'warning') return 'wait'
    if (native === 'done') return 'done'
    if (native === 'idle') return 'idle'
    if (node) {
      if (node.pendingInteraction) return 'wait'
      if (node.running === true) return 'live'
      if (typeof node.runningSubagentCount === 'number' && node.runningSubagentCount > 0) return 'live'
      if (node.completed === true) return 'done'
    }
    if (appNode) {
      const questions = appNode.projectionValues && appNode.projectionValues.userQuestions
      if (questions && Array.isArray(questions.active) && questions.active.length > 0) return 'wait'
      if (appNode.running === true) return 'live'
    }
    return 'idle'
  }

  function toggle(row, cls, on) {
    if (on) {
      if (!row.classList.contains(cls)) row.classList.add(cls)
      return
    }
    if (row.classList.contains(cls)) row.classList.remove(cls)
  }

  /* الأصناف وحدها ترسم الطبقة (الورقة) — لا عنصر يُحقن ولا يُحذف. */
  function paint(row, state, showDone, stale) {
    toggle(row, CLS_LIVE, state === 'live')
    toggle(row, CLS_WAIT, state === 'wait')
    toggle(row, CLS_DONE, showDone && !stale)
    toggle(row, CLS_STALE, showDone && stale)
  }

  function clearRow(row) {
    toggle(row, CLS_LIVE, false)
    toggle(row, CLS_WAIT, false)
    toggle(row, CLS_DONE, false)
    toggle(row, CLS_STALE, false)
  }

  function keyOf(row, id) {
    return id || row
  }

  /** جولة واحدة: اقرأ الحالة الأصلية وحدّث الأصناف وخريطة الحالة. */
  function tick() {
    try {
      const root = document.querySelector('[role="tree"]') || document
      const rows = root.querySelectorAll(ROW_SEL)
      if (!rows.length) {
        if (seen) warnOnce()
        return
      }
      seen = true
      changed = false
      const byId = treeSessions()
      const next = new Map()
      for (let i = 0; i < rows.length; i++) {
        const row = rows[i]
        const node = fiberNode(row)
        const id = idOf(row, node)
        const appNode = id && byId ? byId[id] || null : null
        const cls = classOf(row)
        /* صفوف مؤرشفة أو فارغة/مؤقتة لا تُزيَّن. */
        if (cls.indexOf('archived') !== -1 || (node && node.blank === true)) {
          clearRow(row)
          continue
        }
        const key = keyOf(row, id)
        const state = stateOf(row, node, appNode)
        const selected = isSelected(row)
        const prev = last.get(key)
        let mark = id ? stored.has(id) : false

        if (selected) {
          opened.add(id)
          clearDone(id)
          mark = false
        }

        if (state === 'live' || state === 'wait') {
          if (id) opened.delete(id)
          pending.delete(key)
          if (mark) {
            clearDone(id)
            mark = false
          }
        } else if (state === 'done') {
          pending.delete(key)
          if (!opened.has(id) && !selected) {
            markDone(id)
            mark = true
          }
        } else if (state === 'idle') {
          if (pending.has(key)) {
            pending.delete(key)
            if (!selected && !opened.has(id)) {
              markDone(id)
              mark = true
            }
          } else if ((prev === 'live' || prev === 'wait') && !selected) {
            /* انتقال نشاط ⇒ خمول: جولة تأكيد واحدة قبل الأخضر. */
            pending.add(key)
          }
        }

        const updatedAt = (node && typeof node.updatedAt === 'number' ? node.updatedAt : null)
          || (appNode && typeof appNode.updatedAt === 'number' ? appNode.updatedAt : null)
          || 0
        const stale = mark === true && !selected && updatedAt > 0 && Date.now() - updatedAt > STALE_MS
        paint(row, state, mark === true && !selected, stale)
        last.set(key, state)
        if (id) next.set(id, { state, unread: mark === true && !selected, stale, updatedAt })
      }
      stateMap.clear()
      next.forEach((value, key) => stateMap.set(key, value))
      last.forEach((_value, key) => {
        if (typeof key !== 'string') last.delete(key)
      })
    } catch (err) {
      /* لا تكسر الصفحة أبدًا. */
    }
    if (changed && window.__DST_UI__ && typeof window.__DST_UI__.refresh === 'function') {
      try { window.__DST_UI__.refresh() } catch (err) { /* ترابط اختياري */ }
    }
  }

  function schedule() {
    if (timer) return
    timer = setTimeout(() => {
      timer = null
      tick()
    }, DEBOUNCE_MS)
  }

  /** نقرُ الصفّ = فتحٌ ⇒ يزول الأخضر فورًا (بلا منع سلوك التطبيق). */
  function onPointer(event) {
    try {
      const target = event.target
      const el = target && target.nodeType === 1 ? target : target && target.parentElement
      if (!el || typeof el.closest !== 'function') return
      const row = el.closest(ROW_SEL)
      if (!row) return
      const node = fiberNode(row)
      const id = idOf(row, node)
      if (id) opened.add(id)
      clearDone(id)
      toggle(row, CLS_DONE, false)
      toggle(row, CLS_STALE, false)
    } catch (err) {
      /* لا تعطّل النقر */
    }
  }

  /** واجهة القراءة للعدّاد (src/count.js) — لا تعدّل شيئًا. */
  function getSessionState(id) {
    const entry = stateMap.get(id)
    if (entry) return { state: entry.state, unread: entry.unread, stale: entry.stale }
    return { state: 'idle', unread: id ? stored.has(id) : false, stale: false }
  }

  function start() {
    loadStored()
    tick()
    document.addEventListener('pointerdown', onPointer, true)
    document.addEventListener('click', onPointer, true)
    document.addEventListener('visibilitychange', () => {
      if (!document.hidden) schedule()
    })
    try {
      const observer = new MutationObserver((records) => {
        for (let i = 0; i < records.length; i++) {
          const target = records[i].target
          if (target && target.nodeType === 1 && typeof target.closest === 'function'
            && target.closest('.dsh-st-panel, .dsh-st-pins, .dsh-st-tool, .dsh-st-count')) continue
          schedule()
          return
        }
      })
      observer.observe(document.body, {
        childList: true,
        subtree: true,
        attributes: true,
        attributeFilter: ['class', 'aria-selected', 'data-state']
      })
    } catch (err) {
      /* يبقى الاستطلاع الدوريّ كافيًا */
    }
    setInterval(() => {
      if (!document.hidden) tick()
    }, POLL_MS)

    window.__DST_STATUS__ = { version: VERSION, get: getSessionState, refresh: tick }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', start, { once: true })
  } else {
    start()
  }
})()
