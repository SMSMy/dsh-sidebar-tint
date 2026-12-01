/**
 * dsh-sidebar-status — طبقة الشريط الجانبي: عدّ الجلسات، شارات الحالة،
 * أدوات التحكّم (السمات · شدّة التلوين · إخفاء الفارغ · التثبيت السريع).
 *
 * dsh-st-count — علامة الحارس (تُفحص نصّيًّا عند الدفع، فلا تُحذف)
 *
 * ═══ ما تفعله هذه الطبقة ═══
 *   1. شارة عدّ على كل مجلد (آخرَ عنصر في صفّ المجلد) تحمل: العدد الكلي،
 *      عدد المنتظِرين، وحلقة تقدّم المهمة إن وُجد goal.
 *   2. مفتاحان في ترويسة «مساحات العمل»: إخفاء المجلدات الفارغة، ولوحة
 *      الإعدادات (سمة · شدّة · تصدير/استيراد).
 *   3. شريط «مثبّتة» أعلى الشجرة: تثبيت سريع لأي مجلد أو جلسة (زرّ يظهر
 *      عند التحويم) دون تغيير ترتيب الشجرة الأصلي أو حالته.
 *
 * ═══ مصدر البيانات (بلا شبكة، قراءة فقط من الذاكرة) ═══
 *   • `SessionTree` في React fiber: `list.byId` (كل الجلسات: running ·
 *     updatedAt · projectionValues.userQuestions/goal/cwd) و`workspaces`
 *     (‏sessionIds لكل مجلد) ⇒ الحساب صحيح **حتى للمجلد المطويّ**، وهذا ما
 *     كان متعذّرًا في 1.6.0 (كان يعتمد على الصفوف الظاهرة فقط).
 *   • `group.sessionCount` من fiber صفّ المجلد = العدد الكلي الذي يعرضه
 *     التطبيق نفسه (بعد تصفية المؤرشف)، ويبقى المرجع الأول للشارة.
 *   • حالة الجلسة الظاهرة (ينتظر/يعمل/انتهى) تأتي من src/status.js عبر
 *     `window.__DST_STATUS__.get(id)`، واحتياطًا من `data-state` في DOM.
 *   • المجلد المؤرشف لا يُحتسب في المنتظِرين (نفس ما يفعله التطبيق).
 *
 * ═══ الدفاعية ═══
 *   حارس window.__DST_COUNT__ ضد الدفع المزدوج؛ كل شيء داخل try/catch؛
 *   مراقب طفرات مخمَّد يستمع لشجرة الجلسات وحدها؛ فحص دوريّ خفيف (1.5s)
 *   يتوقّف حين تكون الصفحة مخفيّة؛ لا مسّ بالأصناف الأصلية ولا بالترتيب.
 *
 * ملاحظة للترقية: المحددات تُطابَق باحتواء النصّ (projectRow/sessionRow…)
 * لا بالبادئة المجزأة، فتنجو من تغيّر البادئة وحدها.
 */
(() => {
  'use strict'

  /* dsh-st-count — علامة الحارس (تُفحص نصّيًّا عند الدفع) */
  if (window.__DST_COUNT__) return
  window.__DST_COUNT__ = true

  const VERSION = '1.7.0'
  const BADGE = 'dsh-st-count'
  const PIN_CLS = 'dsh-st-pin'
  const DELAY_MS = 150
  const POLL_MS = 1500
  const ROW_SEL = '[class*="projectRow"]'
  const SESSION_SEL = '[class*="sessionRow"]'
  const GROUP_SEL = '[class*="groupSection"]'
  const OVERFLOW_SEL = '[class*="sessionOverflowButton"]'
  const TEXT_SEL = '[class*="projectText"]'
  const FIBER_PREFIX = '__reactFiber$'
  const FIBER_MAX_DEPTH = 16
  const STALE_MS = 24 * 60 * 60 * 1000
  const SETTINGS_KEY = 'dsh-sidebar-status.settings.v1'

  const DEFAULTS = {
    theme: 'classic',
    intensity: 100,
    hideEmpty: false,
    pinStrip: true,
    harmony: true,
    pins: []
  }
  const THEMES = ['classic', 'darker', 'light', 'muted']

  let settings = loadSettings()
  let warned = false
  let seen = false
  let timer = null
  let panel = null
  let lastPinsSig = ''
  let lastChrome = { strip: null }

  /* ══════════════════════ الإعدادات ══════════════════════ */

  function loadSettings() {
    const out = Object.assign({}, DEFAULTS, { pins: [] })
    try {
      const raw = window.localStorage.getItem(SETTINGS_KEY)
      if (!raw) return out
      const data = JSON.parse(raw)
      if (!data || typeof data !== 'object') return out
      if (THEMES.indexOf(data.theme) !== -1) out.theme = data.theme
      if (typeof data.intensity === 'number' && isFinite(data.intensity)) {
        out.intensity = Math.min(100, Math.max(0, Math.round(data.intensity)))
      }
      out.hideEmpty = data.hideEmpty === true
      out.pinStrip = data.pinStrip !== false
      out.harmony = data.harmony !== false
      if (Array.isArray(data.pins)) {
        out.pins = data.pins
          .filter((p) => p && (p.kind === 'workspace' || p.kind === 'session') && typeof p.id === 'string' && p.id)
          .map((p) => ({ kind: p.kind, id: p.id, name: typeof p.name === 'string' ? p.name : '', at: typeof p.at === 'number' ? p.at : 0 }))
      }
    } catch (err) {
      /* إعدادات تالفة ⇒ الافتراضي */
    }
    return out
  }

  function saveSettings() {
    try {
      window.localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings))
    } catch (err) {
      /* قد يمنع المتصفح التخزين؛ تبقى القيم في الجلسة */
    }
  }

  function setSettings(patch, opts) {
    if (patch && typeof patch === 'object') {
      if (THEMES.indexOf(patch.theme) !== -1) settings.theme = patch.theme
      if (typeof patch.intensity === 'number' && isFinite(patch.intensity)) {
        settings.intensity = Math.min(100, Math.max(0, Math.round(patch.intensity)))
      }
      if (typeof patch.hideEmpty === 'boolean') settings.hideEmpty = patch.hideEmpty
      if (typeof patch.pinStrip === 'boolean') settings.pinStrip = patch.pinStrip
      if (typeof patch.harmony === 'boolean') settings.harmony = patch.harmony
      if (Array.isArray(patch.pins)) settings.pins = patch.pins
    }
    applySettings()
    if (!opts || opts.save !== false) saveSettings()
    if (!opts || opts.tick !== false) tick()
    return settings
  }

  function applySettings() {
    const html = document.documentElement
    html.dataset.dshStTheme = settings.theme
    html.style.setProperty('--dsh-st-i', String(settings.intensity / 100))
    html.dataset.dshHideEmpty = settings.hideEmpty ? '1' : '0'
    html.dataset.dshPinStrip = settings.pinStrip ? '1' : '0'
    syncPanel()
    syncTools()
  }

  function exportSettings() {
    return JSON.stringify({
      name: 'dsh-sidebar-status',
      version: VERSION,
      exportedAt: new Date().toISOString(),
      theme: settings.theme,
      intensity: settings.intensity,
      hideEmpty: settings.hideEmpty,
      pinStrip: settings.pinStrip,
      harmony: settings.harmony,
      pins: settings.pins
    }, null, 2)
  }

  function importSettings(text) {
    let data
    try {
      data = typeof text === 'string' ? JSON.parse(text) : text
    } catch (err) {
      flashPanel('ملف غير صالح — تأكّد أنه JSON من هذا الإضافة')
      return false
    }
    if (!data || typeof data !== 'object') return false
    if (data.name && data.name !== 'dsh-sidebar-status') {
      flashPanel('هذا الملف يخصّ إضافة أخرى: ' + String(data.name).slice(0, 40))
      return false
    }
    const patch = {}
    if (THEMES.indexOf(data.theme) !== -1) patch.theme = data.theme
    if (typeof data.intensity === 'number') patch.intensity = data.intensity
    if (typeof data.hideEmpty === 'boolean') patch.hideEmpty = data.hideEmpty
    if (typeof data.pinStrip === 'boolean') patch.pinStrip = data.pinStrip
    if (typeof data.harmony === 'boolean') patch.harmony = data.harmony
    if (Array.isArray(data.pins)) {
      patch.pins = data.pins
        .filter((p) => p && (p.kind === 'workspace' || p.kind === 'session') && typeof p.id === 'string' && p.id)
        .map((p) => ({ kind: p.kind, id: p.id, name: typeof p.name === 'string' ? p.name : '', at: typeof p.at === 'number' ? p.at : 0 }))
    }
    setSettings(patch)
    flashPanel('تم استيراد الإعدادات')
    return true
  }

  /* ══════════════════════ قراءة الشجرة من fiber ══════════════════════ */

  function fiberOf(el) {
    if (!el) return null
    try {
      const keys = Object.keys(el)
      for (let i = 0; i < keys.length; i++) {
        if (keys[i].indexOf(FIBER_PREFIX) === 0) return el[keys[i]]
      }
    } catch (err) {
      /* لا fiber */
    }
    return null
  }

  /** props مكوّن SessionTree: list.byId + workspaces + rowState. */
  function treeProps() {
    try {
      const tree = document.querySelector('[role="tree"]')
      if (!tree) return null
      const base = tree.querySelector(ROW_SEL) || tree.querySelector(SESSION_SEL) || tree
      let fiber = fiberOf(base)
      for (let depth = 0; fiber && depth < 24; depth++) {
        const type = fiber.type
        const name = type && (type.displayName || type.name)
        if (name === 'SessionTree') return fiber.memoizedProps || null
        fiber = fiber.return
      }
    } catch (err) {
      /* لا props */
    }
    return null
  }

  /** مجموعة props صفّ المجلد (‏group.sessionCount / workspaceId). */
  function rowGroup(row) {
    try {
      let fiber = fiberOf(row)
      for (let depth = 0; fiber && depth < 10; depth++) {
        const props = fiber.memoizedProps
        const group = props && props.group
        if (group && typeof group === 'object' && typeof group.sessionCount === 'number' && isFinite(group.sessionCount)) {
          return group
        }
        fiber = fiber.return
      }
    } catch (err) {
      /* لا group */
    }
    return null
  }

  function classOf(el) {
    return el && typeof el.className === 'string' ? el.className : ''
  }

  function idFromRow(row, kind) {
    const key = row.getAttribute('data-row-key') || ''
    const prefix = kind + ':'
    if (key.indexOf(prefix) === 0) return key.slice(prefix.length)
    return null
  }

  /* ══════════════════════ حساب حالات المجلدات ══════════════════════ */

  /**
   * يجمع لكل مجلد: المنتظِرين، العاملين، غير المقروءين، وتقدّم goal.
   * المصدر byId + sessionIds (يشمل الجلسات غير المعروضة في DOM).
   * المؤرشف مستبعَد لأن التطبيق يستبعده من العدّ.
   */
  function folderStats(props) {
    const out = new Map()
    if (!props || !props.list || !Array.isArray(props.workspaces)) return out
    const byId = props.list.byId || {}
    const workspaces = props.workspaces
    const archived = new Set((props.rowState && props.rowState.archivedSessionIds) || [])
    const statusApi = window.__DST_STATUS__

    for (let i = 0; i < workspaces.length; i++) {
      const ws = workspaces[i]
      const id = ws && ws.workspaceId
      if (!id) continue
      const ids = Array.isArray(ws.sessionIds) ? ws.sessionIds : []
      const info = { wait: 0, live: 0, unread: 0, total: 0, progress: -1 }
      for (let j = 0; j < ids.length; j++) {
        const sid = ids[j]
        if (archived.has(sid)) continue
        const node = byId[sid]
        if (!node) continue
        info.total++
        const st = statusApi && typeof statusApi.get === 'function' ? statusApi.get(sid) : null
        const projections = node.projectionValues || {}
        const questions = projections.userQuestions
        const waiting = (st && st.state === 'wait') || (questions && Array.isArray(questions.active) && questions.active.length > 0)
        if (waiting) info.wait++
        if ((st && st.state === 'live') || node.running === true) info.live++
        if (st && st.unread === true) info.unread++
        const goal = projections.goal
        if (goal && goal.goal) {
          let pct = -1
          if (goal.goal.phase === 'complete') pct = 100
          else if (typeof goal.goal.maxGoalRounds === 'number' && goal.goal.maxGoalRounds > 0 && typeof goal.roundsStarted === 'number') {
            pct = Math.min(99, Math.round((goal.roundsStarted / goal.goal.maxGoalRounds) * 100))
          }
          if (pct > info.progress) info.progress = pct
        }
      }
      out.set(id, info)
    }
    return out
  }

  /* ══════════════════════ الشارة ══════════════════════ */

  function findBadge(row) {
    const kids = row.children
    for (let i = 0; i < kids.length; i++) {
      if (kids[i].classList && kids[i].classList.contains(BADGE)) return kids[i]
    }
    return null
  }

  function dropStray(row, keep) {
    const text = row.querySelector(TEXT_SEL)
    if (!text) return
    const stray = text.querySelector('.' + BADGE)
    if (stray && stray !== keep) stray.remove()
  }

  /** هل هناك إضافة أخرى تعرض عدًّا داخل الصفّ؟ (وضع التناغم) */
  function otherCount(row) {
    if (!settings.harmony) return false
    const kids = row.children
    for (let i = 0; i < kids.length; i++) {
      const el = kids[i]
      if (el.classList && el.classList.contains(BADGE)) continue
      const cls = classOf(el)
      if (!/(badge|count|counter|pill)/i.test(cls)) continue
      const text = (el.textContent || '').trim()
      if (/^\d{1,3}$/.test(text)) return true
    }
    return false
  }

  /**
   * يكتب الشارة: العدد الكلي + المنتظِرون + حلقة التقدّم.
   * لا يكتب شيئًا إن لم يتغيّر (فلا يوقظ المراقب بلا داعٍ).
   */
  function applyBadge(row, count, info) {
    let badge = findBadge(row)
    if (count === null || count === 0 || otherCount(row)) {
      if (badge) badge.remove()
      dropStray(row, null)
      row.removeAttribute('data-dsh-wait')
      row.removeAttribute('data-dsh-progress')
      return
    }
    const wait = info ? info.wait : 0
    const progress = info ? info.progress : -1
    if (!badge) {
      badge = document.createElement('span')
      badge.className = BADGE
      badge.title = 'طيّ/فتح جلسات المجلد'
      const num = document.createElement('b')
      num.className = 'dsh-st-count-n'
      const waitNum = document.createElement('b')
      waitNum.className = 'dsh-st-count-w'
      badge.appendChild(num)
      badge.appendChild(waitNum)
    }
    const num = badge.querySelector('.dsh-st-count-n')
    const waitNum = badge.querySelector('.dsh-st-count-w')
    const text = String(count)
    if (num && num.textContent !== text) num.textContent = text
    if (!num && badge.textContent !== text) badge.textContent = text
    if (waitNum && waitNum.textContent !== String(wait)) waitNum.textContent = String(wait)
    if (badge.getAttribute('data-wait') !== String(wait)) badge.setAttribute('data-wait', String(wait))
    if (progress >= 0) {
      if (badge.getAttribute('data-progress') !== '1') badge.setAttribute('data-progress', '1')
      if (badge.style.getPropertyValue('--dsh-st-p') !== String(progress)) badge.style.setProperty('--dsh-st-p', String(progress))
      if (row.getAttribute('data-dsh-progress') !== String(progress)) row.setAttribute('data-dsh-progress', String(progress))
    } else {
      if (badge.hasAttribute('data-progress')) badge.removeAttribute('data-progress')
      if (row.hasAttribute('data-dsh-progress')) row.removeAttribute('data-dsh-progress')
    }
    if (row.getAttribute('data-dsh-wait') !== String(wait)) row.setAttribute('data-dsh-wait', String(wait))
    if (badge.parentElement !== row || row.lastElementChild !== badge) row.appendChild(badge)
    dropStray(row, badge)
  }

  /** احتياطي حين يغيب fiber: صفوف الوعاء الظاهرة + فيض «Show N more». */
  function domCount(row) {
    const section = row.closest(GROUP_SEL)
    if (!section) return null
    let n = 0
    const rows = section.querySelectorAll(SESSION_SEL)
    for (let i = 0; i < rows.length; i++) {
      const owner = rows[i].closest(GROUP_SEL)
      if (!owner || owner === section) n++
    }
    const btn = section.querySelector(OVERFLOW_SEL)
    if (btn) {
      const m = /(\d+)/.exec(btn.textContent || '')
      if (m) n += Number(m[1])
    }
    if (n === 0 && row.getAttribute('aria-expanded') !== 'true') return null
    return n
  }

  /* ══════════════════════ المثبّتة ══════════════════════ */

  function pinKey(kind, id) { return kind + ':' + id }

  function isPinned(kind, id) {
    const key = pinKey(kind, id)
    return settings.pins.some((p) => pinKey(p.kind, p.id) === key)
  }

  function togglePin(kind, id, name) {
    const key = pinKey(kind, id)
    const at = settings.pins.findIndex((p) => pinKey(p.kind, p.id) === key)
    if (at === -1) {
      settings.pins.unshift({ kind, id, name: name || '', at: Date.now() })
      if (settings.pins.length > 40) settings.pins.length = 40
    } else {
      settings.pins.splice(at, 1)
    }
    saveSettings()
    renderPins(true)
    updatePinButtons()
  }

  function titleOfRow(row) {
    const title = row.querySelector('[class*="_title"]') || row.querySelector('[class*="title"]')
    return title ? (title.textContent || '').trim() : ''
  }

  /** زرّ تثبيت داخل الصفّ: في rowActions للمجلد، ومطلقًا للجلسة. */
  function ensurePinButton(row, kind, id) {
    let btn = row.querySelector('.' + PIN_CLS)
    if (!btn) {
      btn = document.createElement('button')
      btn.type = 'button'
      btn.className = PIN_CLS
      btn.setAttribute('data-pin-kind', kind)
      btn.setAttribute('data-pin-id', id)
      btn.setAttribute('aria-label', 'تثبيت سريع')
      btn.title = 'تثبيت سريع في الأعلى'
      btn.innerHTML = '<svg width="13" height="13" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9.5 1.5l5 5-2 1-2.5 2.5L8 14 2 8l4-4 2.5-2.5z"/><path d="M2.5 13.5l3-3"/></svg>'
      if (kind === 'workspace') {
        const actions = row.querySelector('[class*="_rowActions"]')
        if (actions) actions.insertBefore(btn, actions.firstChild)
        else row.appendChild(btn)
      } else {
        row.appendChild(btn)
      }
    }
    const pinned = isPinned(kind, id)
    const value = pinned ? '1' : '0'
    if (btn.getAttribute('data-pinned') !== value) {
      btn.setAttribute('data-pinned', value)
      btn.setAttribute('aria-pressed', value === '1' ? 'true' : 'false')
      btn.title = pinned ? 'إلغاء التثبيت' : 'تثبيت سريع في الأعلى'
    }
  }

  function updatePinButtons() {
    const tree = document.querySelector('[role="tree"]')
    if (!tree) return
    const buttons = tree.querySelectorAll('.' + PIN_CLS)
    for (let i = 0; i < buttons.length; i++) {
      const btn = buttons[i]
      const kind = btn.getAttribute('data-pin-kind')
      const id = btn.getAttribute('data-pin-id')
      const pinned = isPinned(kind, id) ? '1' : '0'
      if (btn.getAttribute('data-pinned') !== pinned) btn.setAttribute('data-pinned', pinned)
    }
  }

  function ensureStrip(tree) {
    const area = document.querySelector('[data-sidebar-list-area]')
    if (!area) return null
    let strip = area.querySelector(':scope > .dsh-st-pins')
    if (!strip) {
      strip = document.createElement('div')
      strip.className = 'dsh-st-pins'
      strip.setAttribute('data-empty', '1')
      strip.innerHTML =
        '<div class="dsh-st-pins-head">' +
        '<svg width="11" height="11" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9.5 1.5l5 5-2 1-2.5 2.5L8 14 2 8l4-4 2.5-2.5z"/><path d="M2.5 13.5l3-3"/></svg>' +
        '<span>مثبّتة</span><span class="dsh-st-pins-count"></span></div>' +
        '<div class="dsh-st-pins-list"></div>'
      area.insertBefore(strip, area.firstChild)
    }
    if (strip.parentElement !== area) area.insertBefore(strip, area.firstChild)
    return strip
  }

  function workspaceName(props, id, fallbackRow) {
    if (props && Array.isArray(props.workspaces)) {
      for (let i = 0; i < props.workspaces.length; i++) {
        const ws = props.workspaces[i]
        if (ws && ws.workspaceId === id) return ws.title || ws.path || id
      }
    }
    if (fallbackRow) return titleOfRow(fallbackRow)
    return id.slice(0, 8)
  }

  function sessionName(props, id, fallbackRow) {
    const node = props && props.list && props.list.byId ? props.list.byId[id] : null
    if (node) return node.displayTitle || node.title || id.slice(0, 12)
    if (fallbackRow) return titleOfRow(fallbackRow)
    return id.slice(0, 12)
  }

  function folderStateOf(props, info) {
    if (!info) return ''
    if (info.wait > 0) return 'wait'
    if (info.live > 0) return 'live'
    if (info.unread > 0) return 'done'
    return ''
  }

  /** يبني/يحدّث شريط المثبّتة. `force=false` يعني: أعد البناء فقط عند تغيّر. */
  function renderPins(force) {
    const props = treeProps()
    const strip = ensureStrip()
    if (!strip) return
    const listEl = strip.querySelector('.dsh-st-pins-list')
    const countEl = strip.querySelector('.dsh-st-pins-count')
    if (!listEl) return

    if (!settings.pinStrip || !settings.pins.length) {
      strip.setAttribute('data-empty', '1')
      strip.setAttribute('aria-hidden', 'true')
      lastPinsSig = ''
      return
    }
    strip.setAttribute('data-empty', '0')
    strip.removeAttribute('aria-hidden')

    const stats = props ? folderStats(props) : new Map()
    const rows = document.querySelectorAll(ROW_SEL + ', ' + SESSION_SEL)
    const rowOf = new Map()
    for (let i = 0; i < rows.length; i++) {
      const key = rows[i].getAttribute('data-row-key')
      if (key) rowOf.set(key, rows[i])
    }

    const items = []
    for (let i = 0; i < settings.pins.length; i++) {
      const pin = settings.pins[i]
      const row = rowOf.get(pin.kind + ':' + pin.id) || null
      let name = ''
      let state = ''
      if (pin.kind === 'workspace') {
        name = workspaceName(props, pin.id, row)
        state = folderStateOf(props, stats.get(pin.id))
      } else {
        name = sessionName(props, pin.id, row)
        const st = window.__DST_STATUS__ && typeof window.__DST_STATUS__.get === 'function' ? window.__DST_STATUS__.get(pin.id) : null
        state = (st && st.state) || ''
      }
      if (!name) name = pin.name || pin.id.slice(0, 10)
      items.push({ kind: pin.kind, id: pin.id, name, state })
    }

    const sig = items.map((it) => it.kind + ':' + it.id + ':' + it.state + ':' + it.name).join('|')
    if (!force && sig === lastPinsSig) return
    lastPinsSig = sig
    if (countEl) countEl.textContent = String(items.length)

    listEl.textContent = ''
    for (let i = 0; i < items.length; i++) {
      const it = items[i]
      const chip = document.createElement('span')
      chip.className = 'dsh-st-chip'
      chip.setAttribute('data-kind', it.kind)
      chip.setAttribute('data-id', it.id)
      chip.setAttribute('data-state', it.state || 'idle')
      const open = document.createElement('button')
      open.type = 'button'
      open.className = 'dsh-st-chip-open'
      open.title = (it.kind === 'workspace' ? 'مساحة عمل: ' : 'جلسة: ') + it.name
      open.innerHTML =
        '<span class="dsh-st-chip-mark"></span>' +
        '<span class="dsh-st-chip-name"></span>'
      open.querySelector('.dsh-st-chip-name').textContent = it.name
      const close = document.createElement('button')
      close.type = 'button'
      close.className = 'dsh-st-chip-close'
      close.setAttribute('data-pin-close', it.kind + ':' + it.id)
      close.setAttribute('aria-label', 'إلغاء تثبيت ' + it.name)
      close.title = 'إلغاء التثبيت'
      close.textContent = '×'
      chip.appendChild(open)
      chip.appendChild(close)
      listEl.appendChild(chip)
    }
  }

  function flashRow(row) {
    if (!row) return
    try {
      row.scrollIntoView({ block: 'center', behavior: 'smooth' })
    } catch (err) {
      row.scrollIntoView()
    }
    row.classList.remove('dsh-st-flash')
    /* إعادة تشغيل الحركة */
    void row.offsetWidth
    row.classList.add('dsh-st-flash')
    setTimeout(() => row.classList.remove('dsh-st-flash'), 1900)
  }

  function navigateTo(kind, id) {
    const key = kind + ':' + id
    let row = document.querySelector('[data-row-key="' + key.replace(/"/g, '') + '"]')
    if (row) {
      if (kind === 'session') {
        /* فتح الجلسة مباشرة (وصول سريع) — ثم الوميض بعد إعادة الرسم. */
        row.click()
        setTimeout(() => flashRow(row), 120)
      } else {
        if (row.getAttribute('aria-expanded') !== 'true') row.click()
        flashRow(row)
      }
      return true
    }
    if (kind === 'session') {
      const props = treeProps()
      const node = props && props.list && props.list.byId ? props.list.byId[id] : null
      const cwd = node && node.cwd
      if (cwd && props && Array.isArray(props.workspaces)) {
        for (let i = 0; i < props.workspaces.length; i++) {
          const ws = props.workspaces[i]
          if (!ws || ws.path !== cwd) continue
          const wsRow = document.querySelector('[data-row-key="workspace:' + String(ws.workspaceId).replace(/"/g, '') + '"]')
          if (wsRow) {
            if (wsRow.getAttribute('aria-expanded') !== 'true') wsRow.click()
            setTimeout(() => {
              const again = document.querySelector('[data-row-key="' + key + '"]')
              if (again) { again.click(); flashRow(again) }
            }, 90)
            return true
          }
        }
      }
    }
    return false
  }

  /* ══════════════════════ أدوات الرأس واللوحة ══════════════════════ */

  const ICON_HIDE = '<svg width="15" height="15" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M1.5 6.5h9.5a2.5 2.5 0 0 1 0 5H4M1.5 6.5V4M1.5 6.5v2.5"/><path d="M8 4.5l2-2M12 6.5l2-2"/></svg>'
  const ICON_GEAR = '<svg width="15" height="15" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" aria-hidden="true"><path d="M2 4.5h12M2 11.5h12"/><circle cx="6" cy="4.5" r="1.8"/><circle cx="10.5" cy="11.5" r="1.8"/></svg>'

  function ensureTools() {
    const header = document.querySelector('[data-sidebar-workspace-header]')
    if (!header) return
    const root = header.parentElement
    let bar = root ? root.querySelector(':scope > .dsh-st-toolbar') : null
    if (!bar) {
      bar = document.createElement('div')
      bar.className = 'dsh-st-toolbar'
      bar.setAttribute('dir', 'ltr')
      bar.innerHTML =
        '<span class="dsh-st-toolbar-label">الشريط الجانبي</span>' +
        '<span class="dsh-st-toolbar-actions">' +
        '<button type="button" class="dsh-st-tool" data-tool="hide-empty" aria-label="إخفاء المجلدات الفارغة" title="إخفاء المجلدات الفارغة" aria-pressed="false">' + ICON_HIDE + '</button>' +
        '<button type="button" class="dsh-st-tool" data-tool="settings" aria-label="إعدادات الشريط الجانبي" title="إعدادات الشريط الجانبي" aria-haspopup="dialog" aria-expanded="false">' + ICON_GEAR + '</button>' +
        '</span>'
      header.parentElement.insertBefore(bar, header)
    }
    syncTools()
  }

  function syncTools() {
    const btn = document.querySelector('.dsh-st-tool[data-tool="hide-empty"]')
    if (btn) {
      btn.setAttribute('aria-pressed', settings.hideEmpty ? 'true' : 'false')
      btn.setAttribute('data-dsh-st-active', settings.hideEmpty ? '1' : '0')
    }
    const gear = document.querySelector('.dsh-st-tool[data-tool="settings"]')
    if (gear) gear.setAttribute('aria-expanded', panel && !panel.hidden ? 'true' : 'false')
  }

  function ensurePanel() {
    if (panel && panel.isConnected) return panel
    panel = document.createElement('div')
    panel.className = 'dsh-st-panel'
    panel.setAttribute('dir', 'rtl')
    panel.setAttribute('role', 'dialog')
    panel.setAttribute('aria-label', 'إعدادات الشريط الجانبي')
    panel.hidden = true
    panel.innerHTML =
      '<div class="dsh-st-panel-title"><span>الشريط الجانبي · تحكّم سريع</span>' +
      '<button type="button" class="dsh-st-panel-close" aria-label="إغلاق">×</button></div>' +
      '<div class="dsh-st-label">السمة</div>' +
      '<div class="dsh-st-themes">' +
      '<button type="button" class="dsh-st-theme" data-theme="classic">كلاسيكي</button>' +
      '<button type="button" class="dsh-st-theme" data-theme="darker">داكن جدًا</button>' +
      '<button type="button" class="dsh-st-theme" data-theme="light">فاتح</button>' +
      '<button type="button" class="dsh-st-theme" data-theme="muted">هادئ</button>' +
      '</div>' +
      '<div class="dsh-st-label">قوة التلوين</div>' +
      '<div class="dsh-st-range-row"><input class="dsh-st-range" type="range" min="0" max="100" step="1" aria-label="قوة التلوين"><span class="dsh-st-range-value">100%</span></div>' +
      '<div class="dsh-st-label">خيارات</div>' +
      '<button type="button" class="dsh-st-toggle" data-toggle="hideEmpty"><span>إخفاء المجلدات الفارغة</span><span class="dsh-st-switch"></span></button>' +
      '<button type="button" class="dsh-st-toggle" data-toggle="pinStrip"><span>شريط المثبّتة</span><span class="dsh-st-switch"></span></button>' +
      '<button type="button" class="dsh-st-toggle" data-toggle="harmony"><span>التناغم مع الإضافات الأخرى</span><span class="dsh-st-switch"></span></button>' +
      '<div class="dsh-st-buttons">' +
      '<button type="button" class="dsh-st-button" data-action="export">تصدير</button>' +
      '<button type="button" class="dsh-st-button" data-action="import">استيراد</button>' +
      '<button type="button" class="dsh-st-button" data-action="reset">إعادة الضبط</button>' +
      '</div>' +
      '<div class="dsh-st-hint" data-role="hint">التخصيص الكامل عبر متغيّرات <code>--dsh-st-*</code> في أي ورقة مستخدم. لا شبكة ولا صلاحيات.</div>'
    document.body.appendChild(panel)
    syncPanel()
    return panel
  }

  function syncPanel() {
    if (!panel || !panel.isConnected) return
    const themes = panel.querySelectorAll('.dsh-st-theme')
    for (let i = 0; i < themes.length; i++) {
      themes[i].setAttribute('aria-pressed', themes[i].getAttribute('data-theme') === settings.theme ? 'true' : 'false')
    }
    const range = panel.querySelector('.dsh-st-range')
    if (range && range.value !== String(settings.intensity)) range.value = String(settings.intensity)
    if (range) range.style.setProperty('--dsh-st-pct', settings.intensity + '%')
    const value = panel.querySelector('.dsh-st-range-value')
    if (value) value.textContent = settings.intensity + '%'
    const toggles = panel.querySelectorAll('[data-toggle]')
    for (let i = 0; i < toggles.length; i++) {
      const key = toggles[i].getAttribute('data-toggle')
      toggles[i].setAttribute('aria-pressed', settings[key] ? 'true' : 'false')
    }
  }

  function flashPanel(message) {
    const hint = panel && panel.querySelector('[data-role="hint"]')
    if (!hint) return
    hint.textContent = message
    clearTimeout(flashPanel.timer)
    flashPanel.timer = setTimeout(() => {
      hint.innerHTML = 'التخصيص الكامل عبر متغيّرات <code>--dsh-st-*</code> في أي ورقة مستخدم. لا شبكة ولا صلاحيات.'
    }, 2600)
  }

  function openPanel(anchor) {
    const p = ensurePanel()
    const rect = anchor.getBoundingClientRect()
    const width = 252
    let left = Math.min(rect.right - width, window.innerWidth - width - 8)
    left = Math.max(8, left)
    let top = rect.bottom + 6
    if (top + 350 > window.innerHeight - 8) top = Math.max(8, rect.top - 356)
    p.style.left = Math.round(left) + 'px'
    p.style.top = Math.round(top) + 'px'
    p.hidden = false
    syncPanel()
    syncTools()
  }

  function closePanel() {
    if (panel) panel.hidden = true
    syncTools()
  }

  function download(text, filename) {
    try {
      const blob = new Blob([text], { type: 'application/json' })
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = filename
      a.style.display = 'none'
      document.body.appendChild(a)
      a.click()
      setTimeout(() => {
        a.remove()
        URL.revokeObjectURL(url)
      }, 1000)
      return true
    } catch (err) {
      return false
    }
  }

  function importFromFile() {
    const input = document.createElement('input')
    input.type = 'file'
    input.accept = 'application/json,.json'
    input.style.display = 'none'
    document.body.appendChild(input)
    input.addEventListener('change', () => {
      const file = input.files && input.files[0]
      if (!file) { input.remove(); return }
      const reader = new FileReader()
      reader.onload = () => {
        importSettings(String(reader.result || ''))
        input.remove()
      }
      reader.onerror = () => {
        flashPanel('تعذّرت قراءة الملف')
        input.remove()
      }
      reader.readAsText(file)
    }, { once: true })
    input.click()
  }

  /* ══════════════════════ الأحداث ══════════════════════ */

  function onClick(event) {
    const target = event.target
    const el = target && target.nodeType === 1 ? target : target && target.parentElement
    if (!el || typeof el.closest !== 'function') return

    const pinClose = el.closest('[data-pin-close]')
    if (pinClose) {
      event.preventDefault()
      event.stopPropagation()
      const key = pinClose.getAttribute('data-pin-close') || ''
      const parts = key.split(':')
      if (parts.length === 2) togglePin(parts[0], parts[1])
      return
    }

    const chip = el.closest('.dsh-st-chip')
    if (chip) {
      const open = el.closest('.dsh-st-chip-open')
      if (!open) return
      event.preventDefault()
      event.stopPropagation()
      navigateTo(chip.getAttribute('data-kind'), chip.getAttribute('data-id'))
      return
    }

    const pin = el.closest('.' + PIN_CLS)
    if (pin) {
      event.preventDefault()
      event.stopPropagation()
      const row = pin.closest(ROW_SEL + ', ' + SESSION_SEL)
      if (row) {
        const kind = pin.getAttribute('data-pin-kind')
        const id = pin.getAttribute('data-pin-id')
        togglePin(kind, id, titleOfRow(row))
      }
      return
    }

    const tool = el.closest('.dsh-st-tool')
    if (tool) {
      event.preventDefault()
      event.stopPropagation()
      const which = tool.getAttribute('data-tool')
      if (which === 'hide-empty') {
        setSettings({ hideEmpty: !settings.hideEmpty })
      } else if (which === 'settings') {
        if (panel && !panel.hidden) closePanel()
        else openPanel(tool)
      }
      return
    }

    if (!panel || panel.hidden) return
    if (panel.contains(el)) {
      const themeBtn = el.closest('.dsh-st-theme')
      if (themeBtn) {
        setSettings({ theme: themeBtn.getAttribute('data-theme') })
        return
      }
      const toggle = el.closest('[data-toggle]')
      if (toggle) {
        const key = toggle.getAttribute('data-toggle')
        const patch = {}
        patch[key] = !settings[key]
        setSettings(patch)
        return
      }
      const action = el.closest('[data-action]')
      if (action) {
        const which = action.getAttribute('data-action')
        if (which === 'export') {
          const ok = download(exportSettings(), 'dsh-sidebar-status-settings.json')
          flashPanel(ok ? 'تم تنزيل ملف الإعدادات' : 'تعذّر التنزيل — استخدم window.__DST_UI__.exportSettings()')
        } else if (which === 'import') {
          importFromFile()
        } else if (which === 'reset') {
          settings = Object.assign({}, DEFAULTS, { pins: [] })
          applySettings()
          saveSettings()
          tick()
          flashPanel('أُعيد الضبط إلى الافتراضي')
        }
        return
      }
      if (el.closest('.dsh-st-panel-close')) { closePanel(); return }
      return
    }
    closePanel()
  }

  function onInput(event) {
    const el = event.target
    if (!el || !el.classList || !el.classList.contains('dsh-st-range')) return
    const value = Number(el.value)
    setSettings({ intensity: value }, { tick: false })
    renderPins(true)
  }

  function onKey(event) {
    if (event.key === 'Escape' && panel && !panel.hidden) closePanel()
  }

  /* ══════════════════════ الجولة ══════════════════════ */

  function tick() {
    try {
      const tree = document.querySelector('[role="tree"]')
      if (!tree) {
        if (seen) warnOnce()
        return
      }
      seen = true
      ensureTools()
      const props = treeProps()
      const stats = folderStats(props)
      const rows = tree.querySelectorAll(ROW_SEL)
      for (let i = 0; i < rows.length; i++) {
        const row = rows[i]
        const id = idFromRow(row, 'workspace')
        const group = rowGroup(row)
        let count = null
        if (group) count = group.sessionCount
        else count = domCount(row)
        const info = id && stats.has(id) ? stats.get(id) : null
        applyBadge(row, count, info)
        if (id) ensurePinButton(row, 'workspace', id)
        const section = row.closest(GROUP_SEL)
        if (section) {
          const empty = count === 0
          if (empty && section.getAttribute('data-dsh-empty') !== '1') section.setAttribute('data-dsh-empty', '1')
          else if (!empty && section.hasAttribute('data-dsh-empty')) section.removeAttribute('data-dsh-empty')
        }
      }
      const sessions = tree.querySelectorAll(SESSION_SEL)
      for (let i = 0; i < sessions.length; i++) {
        const row = sessions[i]
        const id = idFromRow(row, 'session')
        if (id) ensurePinButton(row, 'session', id)
      }
      renderPins(false)
      updatePinButtons()
      applyAggregates(stats)
    } catch (err) {
      /* لا تكسر الصفحة أبدًا. */
    }
  }

  /**
   * لون شارة المجلد وأيقونته من أعلى حالة في **كل** جلساته (بما فيها المطويّ).
   * المنتظِر يغلب العامل، والعامل يغلب «انتهى» لأن التطبيق لا يعرض أثرًا
   * للانتهاء على المجلد — نكتفي بالحالات النشطة كما في 1.6.0.
   */
  function applyAggregates(stats) {
    try {
      if (!stats || !stats.size) return
      const rows = document.querySelectorAll(ROW_SEL)
      for (let i = 0; i < rows.length; i++) {
        const row = rows[i]
        const id = idFromRow(row, 'workspace')
        if (!id) continue
        const info = stats.get(id)
        let value = ''
        if (info) {
          if (info.wait > 0) value = 'wait'
          else if (info.live > 0) value = 'live'
        }
        if (value) {
          if (row.getAttribute('data-dsh-agg') !== value) row.setAttribute('data-dsh-agg', value)
        } else if (row.hasAttribute('data-dsh-agg')) {
          row.removeAttribute('data-dsh-agg')
        }
      }
    } catch (err) {
      /* تعليم المجلد زينة إضافية */
    }
  }

  function warnOnce() {
    if (warned) return
    warned = true
    try {
      console.warn('[dsh-sidebar-status] لم يُعثر على شجرة الجلسات — الأرجح أن بنية الشريط تغيّرت بعد ترقية DSH.')
    } catch (err) {
      /* حتى التحذير لا يكسر الصفحة */
    }
  }

  function schedule() {
    if (timer) return
    timer = setTimeout(() => {
      timer = null
      tick()
    }, DELAY_MS)
  }

  /** هل الطفرة من صنعنا؟ (قطع حلقة المراقب) */
  function isOwnMutation(record) {
    const t = record.target
    const el = t && t.nodeType === 1 ? t : t && t.parentElement
    if (!el || typeof el.closest !== 'function') return false
    if (el.closest('.' + BADGE + ', .' + PIN_CLS + ', .dsh-st-tool, .dsh-st-pins, .dsh-st-panel')) return true
    if (record.attributeName && record.attributeName.indexOf('data-dsh') === 0) return true
    return false
  }

  function start() {
    applySettings()
    tick()
    document.addEventListener('click', onClick, true)
    document.addEventListener('input', onInput, true)
    document.addEventListener('keydown', onKey, true)
    window.addEventListener('resize', () => { if (panel && !panel.hidden) closePanel() })
    document.addEventListener('visibilitychange', () => { if (!document.hidden) schedule() })
    try {
      const observer = new MutationObserver((records) => {
        for (let i = 0; i < records.length; i++) {
          if (!isOwnMutation(records[i])) { schedule(); return }
        }
      })
      observer.observe(document.body, {
        childList: true,
        subtree: true,
        attributes: true,
        attributeFilter: ['class', 'data-row-key', 'aria-expanded']
      })
    } catch (err) {
      /* يبقى الفحص الدوريّ شبكة أمان */
    }
    setInterval(() => {
      if (!document.hidden) tick()
    }, POLL_MS)

    /* واجهة فحص/تحكّم برمجية (تشخيص حيّ فقط؛ لا تستخدمها الإضافة نفسها). */
    window.__DST_UI__ = {
      version: VERSION,
      settings: () => JSON.parse(JSON.stringify(settings)),
      setSettings: (patch) => setSettings(patch),
      apply: applySettings,
      refresh: tick,
      exportSettings,
      importSettings,
      pins: () => settings.pins.slice(),
      navigateTo
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', start, { once: true })
  } else {
    start()
  }
})()
