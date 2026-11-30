/**
 * dsh-sidebar-tint — حالة المحادثة: حافةٌ يسرى واحدة (زرقاء تعمل · برتقالية تنتظر · خضراء انتهت).
 *
 * dsh-st-status — علامة الحارس (تُفحص نصّيًّا عند الدفع، فلا تُحذف)
 *
 * ═══ الحالات الأربع المقيسة حيًّا (DSH 0.2.0-rc.2، 2026-10-17) ═══
 * التطبيق نفسه يعلن حالة كل جلسة عبر `StateDot` داخل خانة الدور (slot):
 *   • `data-state="ongoing"` ⇒ الوكيل يعمل (svg دوّار).             → حافة زرقاء هادئة
 *   • `data-state="warning"` ⇒ ينتظر المستخدم: سؤال (`ask_user_question`)
 *     أو موافقة صلاحية أو مراجعة خطة. المصدر في حالة الجلسة:
 *     `pendingInteraction.kind ∈ {question, approval, plan-review}`
 *     (ووردت نصوصها في DOM المخفي: «Waiting for answer» …).        → حافة برتقالية متنفّسة
 *   • `data-state="done"` ⇒ انتهى ولم يُفتح بعد. المصدر في حالة الجلسة:
 *     `completionUnread === true` (يُضاف عند انتقال running ⇒ false
 *     **إن لم تكن الجلسة هي المعروضة**، ويُحذف عند إعادة التشغيل/الفتح). → حافة خضراء
 *   • لا عنصر حالة ⇒ `idle` (الخانة تُفرَّغ أو تعرض slot الإضافات).  → بلا مؤشّر
 *
 * ═══ الطبقة (لا حقن DOM) ═══
 * السكربت لا يضيف أي عنصر إلى الصفّ: يكتفي بصنف الحالة، والورقة
 * (src/sheet.css) ترسم **حافة يسرى واحدة** بـinset box-shadow في الموضع نفسه
 * لكل حالة: زرقاء 2px تعمل · برتقالية 3px تتنفّس (2.4s) تنتظر ·
 * خضراء 3px ثابتة انتهت. الموجة والطرفان من تصميم 1.5.2 وقد أُلغيا (قرار 1.6.0).
 * الحافة لا تزيد ارتفاع الصفّ 32px ولا تخرج عن حدوده، والنبض يتوقّف مع
 * prefers-reduced-motion ويبقى اللون.
 * ⚠ الحافة **فيزيائية** يسارًا لا منطقية: الشريط LTR، وinset box-shadow
 * لا يقرأ direction ⇒ آمن مع نصّ عربي داخله.
 * ═══ حالة المجلد (aggregate) ═══
 * بعد رسم الصفوف تُجمع حالات الجلسات **الظاهرة** لكل وعاء `_groupSection`،
 * ويُعلَّم صفّ المجلد `data-dsh-agg="wait"|"live"`، فتُلوَّن شارته في الورقة.
 * «ينتظر» يغلب «يعمل». المجلد المطويّ لا تُعرض جلساته في DOM
 * (`group.sessions = []`) فيبقى رماديًّا بصدق — لا لون من ذاكرة قديمة.
 * الحالة `error` موجودة في مكوّن `StateDot` لكن **لا تظهر في صفوف الجلسات**:
 * حالة الجلسة لا تحمل حقل خطأ إطلاقًا؛ فلا نلوّن وضعًا لا وجود له.
 *
 * ═══ المصدر (بلا شبكة وبلا تعديل لحالة التطبيق) ═══
 *   1. DOM الأصلي: عنصر `[data-state]` داخل خانة الصفّ (`[class*="slot"]`).
 *      هذا هو ما يعرضه التطبيق فعلًا، فلا نجتهد في التفسير.
 *   2. إن غاب (أو تغيّر بنية الخانة في ترقية): React fiber الصفّ
 *      (`__reactFiber$` ← `memoizedProps.node`) بحقول «نايتف»:
 *      id · title · blank · running · runningSubagentCount · completed ·
 *      pinned · archived · updatedAt · pendingInteraction (عند الانتظار).
 *
 * ═══ «انتهى حتى يفتحها المستخدم» ═══
 *   • الأخضر يظهر عند `done` الأصلية، أو عند انتقال live|wait ⇒ idle
 *     ولم تكن الصفّ محدَّدة (وذلك بعد جولة تأكيد واحدة ≈ 700ms).
 *   • يُحذف فورًا عند أي نقرة على الصفّ (فتح = قراءة)، أو عند ظهوره
 *     محدَّدًا (`aria-selected=true` أو صنف selected)، أو عند عودة النشاط.
 *   • الثبات عبر إعادة التحميل: علامة `completionUnread` الأصلية **في الذاكرة
 *     فقط** (تضيع بإعادة تحميل الصفحة)، فنحفظ نحن معلومة «انتهى ولم يُفتح»
 *     في `sessionStorage` لهذا التبويب: تبقى بعد إعادة التحميل، وتزول عند
 *     الفتح، ولا تتسرّب إلى تبويب/جلسة أخرى. اخترنا sessionStorage لا
 *     localStorage لأن العلامة تخصّ مشاهدة هذا التبويب، ولا نريدها أن تعود
 *     خضراء في تبويب آخر بعد أن فُتحت هنا.
 *
 * الدفاعية: حارس window.__DST_STATUS__ ضد الدفع المزدوج؛ كل شيء داخل
 * try/catch فلا تُكسر الصفحة؛ تحذير واحد فقط إن اختفت الصفوف بعد رؤيتها؛
 * لا شبكة ولا اعتماديات؛ لا تغيير في ارتفاع الصفّ 32px ولا في الأصناف
 * الأصلية (نضيف أصنافنا فقط)؛ الحركة تتوقّف مع prefers-reduced-motion
 * ويبقى اللون.
 */
(() => {
  'use strict'

  /* dsh-st-status — علامة الحارس (تُفحص نصّيًّا عند الدفع) */
  if (window.__DST_STATUS__) return
  window.__DST_STATUS__ = true

  const POLL_MS = 700
  const DEBOUNCE_MS = 150
  const ROW_SEL = '[role="treeitem"][class*="sessionRow"]'
  const GROUP_SEL = '[class*="groupSection"]'
  const PROJECT_SEL = '[class*="projectRow"]'
  const AGG_ATTR = 'data-dsh-agg'
  const FIBER_PREFIX = '__reactFiber$'
  const FIBER_MAX_DEPTH = 12
  const STORE_KEY = 'dsh-st-done-v1'
  const CLS_LIVE = 'dsh-st-live'
  const CLS_WAIT = 'dsh-st-wait'
  const CLS_DONE = 'dsh-st-done'

  /** آخر حالة مرصودة لكل جلسة (المفتاح = معرّف الجلسة أو الصفّ). */
  const last = new Map()
  /** انتقالٌ إلى idle ينتظر جولة تأكيد قبل تعليم «انتهى». */
  const pending = new Set()
  /** فُتحت في هذه الصفحة ⇒ لا أخضر لها حتى تعمل من جديد. */
  const opened = new Set()
  /** «انتهى ولم يُفتح» الباقية عبر إعادة التحميل (sessionStorage). */
  const stored = new Set()
  /** أعلى حالة مجموعة لكل وعاء مجلد في الجولة السابقة (‏Map: section → agg). */
  const lastAgg = new Map()

  let warned = false
  let seen = false
  let timer = null

  function warnOnce() {
    if (warned) return
    warned = true
    try {
      console.warn(
        '[dsh-sidebar-tint] لم يُعثر على صفوف sessionRow — الأرجح أن بنية الشريط تغيّرت بعد ترقية DSH.'
      )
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
  }

  function clearDone(id) {
    if (!id) return
    const had = stored.delete(id)
    if (had) saveStored()
  }

  function classOf(el) {
    return el && typeof el.className === 'string' ? el.className : ''
  }

  /** حالة الجلسة الأصلية كما يعرضها التطبيق: ongoing/warning/done أو null. */
  function nativeState(row) {
    try {
      const slot = row.querySelector('[class*="slot"]')
      if (!slot) return null
      const dots = slot.querySelectorAll('[data-state]')
      for (let i = 0; i < dots.length; i++) {
        const value = dots[i].getAttribute('data-state')
        if (value === 'ongoing' || value === 'warning' || value === 'done' || value === 'idle') {
          return value
        }
      }
    } catch (err) {
      /* لا مصدر DOM */
    }
    return null
  }

  /** عقدة الجلسة من fiber الصفّ (قراءة فقط من الذاكرة) — احتياط عند غياب DOM. */
  function fiberNode(row) {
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
        const node = props && props.node
        if (
          node &&
          typeof node === 'object' &&
          typeof node.id === 'string' &&
          ('running' in node || 'completed' in node || 'pendingInteraction' in node)
        ) {
          return node
        }
        fiber = fiber.return
      }
    } catch (err) {
      /* بلا fiber */
    }
    return null
  }

  /** معرّف الجلسة: من `data-row-key="session:<id>"` وإلا من fiber. */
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

  /**
   * الحالة المعروضة: DOM الأصلي أولًا (ongoing/warning/done)، ثم fiber
   * (pendingInteraction/running/completed)، وإلا idle.
   */
  function stateOf(row, node) {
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
  function paint(row, state, showDone) {
    toggle(row, CLS_LIVE, state === 'live')
    toggle(row, CLS_WAIT, state === 'wait')
    toggle(row, CLS_DONE, showDone)
  }

  function clearRow(row) {
    toggle(row, CLS_LIVE, false)
    toggle(row, CLS_WAIT, false)
    toggle(row, CLS_DONE, false)
  }

  function keyOf(row, id) {
    return id || row
  }

  /** جولة واحدة: اقرأ الحالة الأصلية وحدّث الأصناف والوسم. */
  function tick() {
    try {
      const root = document.querySelector('[role="tree"]') || document
      const rows = root.querySelectorAll(ROW_SEL)
      if (!rows.length) {
        if (seen) warnOnce()
        return
      }
      seen = true
      /* أعلى حالة لكل وعاء مجلد في هذه الجولة (‏wait يغلب live). */
      const aggs = new Map()
      for (let i = 0; i < rows.length; i++) {
        const row = rows[i]
        const node = fiberNode(row)
        const cls = classOf(row)
        /* صفوف مؤرشفة أو فارغة/مؤقتة لا تُزيَّن. */
        if (cls.indexOf('archived') !== -1 || (node && node.blank === true)) {
          clearRow(row)
          continue
        }
        const id = idOf(row, node)
        const key = keyOf(row, id)
        const state = stateOf(row, node)
        const selected = isSelected(row)
        const prev = last.get(key)
        let mark = id ? stored.has(id) : false

        if (selected) {
          opened.add(id)
          clearDone(id)
          mark = false
        }

        if (state === 'live' || state === 'wait') {
          /* نشاط جديد: يلغي أي «انتهى» سابق ويسمح بعلامة جديدة لاحقًا. */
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
            /* انتقال نشاط ⇒ خمول: جولة تأكيد واحدة قبل الأخضر (نقرة واحدة تكفي). */
            pending.add(key)
          }
        }

        paint(row, state, mark === true && !selected)
        last.set(key, state)

        /* جمع حالة الوعاء: الجلسات الظاهرة فقط، و«ينتظر» يغلب «يعمل». */
        if (state === 'wait' || state === 'live') {
          const section = typeof row.closest === 'function' ? row.closest(GROUP_SEL) : null
          if (section) {
            const prevAgg = aggs.get(section)
            if (state === 'wait' || prevAgg === undefined) aggs.set(section, state)
          }
        }
      }
      applyAggregates(aggs)
    } catch (err) {
      /* لا تكسر الصفحة أبدًا. */
    }
  }

  /**
   * يعلّم صفّ كل وعاء بحالته المجموعة (‏data-dsh-agg) ويزيلها عن الأوعية
   * التي لم تبقَ فيها حالة نشطة. لا يلمس إلا صفوف المجلدات، والكتابة
   * مقصورة على تغيّر فعلي كي لا يُشعل MutationObserver جولةً جديدة.
   */
  function applyAggregates(aggs) {
    try {
      aggs.forEach((value, section) => {
        const row = section.querySelector(PROJECT_SEL)
        if (!row) return
        if (row.getAttribute(AGG_ATTR) !== value) row.setAttribute(AGG_ATTR, value)
      })
      lastAgg.forEach((_value, section) => {
        if (aggs.has(section)) return
        const row = section.querySelector(PROJECT_SEL)
        if (row && row.hasAttribute(AGG_ATTR)) row.removeAttribute(AGG_ATTR)
      })
      lastAgg.clear()
      aggs.forEach((value, section) => lastAgg.set(section, value))
    } catch (err) {
      /* تعليم المجلد زينة إضافية: فشله لا يُسقط الحالات */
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
    } catch (err) {
      /* لا تعطّل النقر */
    }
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
      const observer = new MutationObserver(() => {
        /* أصناف الحالة تُضاف مرة واحدة (toggle آمن) ⇒ الجولة التالية لا
           تجد ما تغيّره فتتوقّف؛ فلا حلقة، والاستطلاع 700ms شبكة أمان. */
        schedule()
      })
      observer.observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['class', 'aria-selected', 'data-state'] })
    } catch (err) {
      /* يبقى الاستطلاع الدوريّ كافيًا */
    }
    setInterval(tick, POLL_MS)
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', start, { once: true })
  } else {
    start()
  }
})()

