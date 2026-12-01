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

  const VERSION = '1.8.0'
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
    wave: 100,
    lang: 'auto',
    hideEmpty: false,
    pinStrip: true,
    harmony: true,
    pins: []
  }
  const THEMES = ['classic', 'darker', 'light', 'muted']
  const LANGS = ['auto', 'ar', 'en', 'zh']

  /**
   * واجهة الإضافة ثلاثية اللغة. اللغة التلقائية تُقرأ من `html[lang]`
   * الذي يضبطه DSH من تفضيل اللغة، وإلا من لغة المتصفح؛ ويمكن تثبيتها
   * يدويًّا من اللوحة. النصوص هي واجهتنا وحدها — لا نترجم أسماء الجلسات.
   */
  const DICT = {
    ar: {
      panelTitle: 'الشريط الجانبي · تحكّم سريع',
      language: 'اللغة',
      langAuto: 'تلقائي', langAr: 'عربي', langEn: 'English', langZh: '中文',
      theme: 'السمة',
      themeClassic: 'كلاسيكي', themeDarker: 'داكن جدًا', themeLight: 'فاتح', themeMuted: 'هادئ',
      intensity: 'قوة التلوين', wave: 'توهّج الحركة',
      waveNote: 'الحركة هادئة افتراضيًّا؛ ارفعها حتى 200% لمزيد من السطوع.',
      options: 'خيارات',
      hideEmpty: 'إخفاء المجلدات الفارغة',
      pinStrip: 'شريط المثبّتة',
      harmony: 'التناغم مع الإضافات الأخرى',
      export: 'تصدير', import: 'استيراد', reset: 'إعادة الضبط',
      hint: 'تخصيص كامل عبر متغيّرات CSS؛ لا شبكة ولا صلاحيات.',
      toolbarHide: 'إخفاء الفارغة', toolbarSettings: 'الإعدادات',
      toolbarHideTip: 'إخفاء المجلدات التي لا تحتوي جلسات',
      toolbarSettingsTip: 'سمة · قوة التلوين · اللغة · التثبيت',
      pin: 'تثبيت سريع', unpin: 'إلغاء التثبيت',
      pinned: 'مثبّتة',
      badgeToggle: 'طيّ/فتح جلسات المجلد',
      aggWaitTip: 'ينتظر تفاعلك: {n} من {m} جلسة',
      aggLiveTip: 'يعمل الآن: {n} من {m} جلسة',
      badgeProgress: ' · تقدّم المهمة {p}%',
      pinnedToast: 'ثُبّت «{name}» في الأعلى',
      undo: 'تراجع',
      reload: 'إعادة تحميل الواجهة',
      workspace: 'مساحة عمل', session: 'جلسة',
      chipUnpin: 'إلغاء تثبيت',
      resetDone: 'أُعيد الضبط إلى الافتراضي',
      imported: 'تم استيراد الإعدادات',
      importedOther: 'هذا الملف يخصّ إضافة أخرى',
      invalidFile: 'ملف غير صالح — تأكّد أنه JSON من هذه الإضافة',
      exported: 'تم تنزيل ملف الإعدادات',
      exportFailed: 'تعذّر التنزيل — استخدم window.__DST_UI__.exportSettings()',
      readFailed: 'تعذّرت قراءة الملف',
      close: 'إغلاق'
    },
    en: {
      panelTitle: 'Sidebar · quick control',
      language: 'Language',
      langAuto: 'Auto', langAr: 'عربي', langEn: 'English', langZh: '中文',
      theme: 'Theme',
      themeClassic: 'Classic', themeDarker: 'Darker', themeLight: 'Light', themeMuted: 'Muted',
      intensity: 'Tint strength', wave: 'Motion glow',
      waveNote: 'Motion stays calm by default; raise up to 200% for more brightness.',
      options: 'Options',
      hideEmpty: 'Hide empty folders',
      pinStrip: 'Pinned strip',
      harmony: 'Harmony with other plugins',
      export: 'Export', import: 'Import', reset: 'Reset',
      hint: 'Full control via CSS variables; no network, no permissions.',
      toolbarHide: 'Hide empty', toolbarSettings: 'Settings',
      toolbarHideTip: 'Hide folders with no sessions',
      toolbarSettingsTip: 'Theme · tint · language · pins',
      pin: 'Quick pin', unpin: 'Unpin',
      pinned: 'Pinned',
      badgeToggle: 'Collapse/expand folder sessions',
      aggWaitTip: 'Waiting for you: {n} of {m} sessions',
      aggLiveTip: 'Running: {n} of {m} sessions',
      badgeProgress: ' · task progress {p}%',
      pinnedToast: 'Pinned “{name}” to the top',
      undo: 'Undo',
      reload: 'Reload UI',
      workspace: 'Workspace', session: 'Session',
      chipUnpin: 'Unpin',
      resetDone: 'Reset to defaults',
      imported: 'Settings imported',
      importedOther: 'This file belongs to another plugin',
      invalidFile: 'Invalid file — expected JSON from this plugin',
      exported: 'Settings file downloaded',
      exportFailed: 'Download failed — use window.__DST_UI__.exportSettings()',
      readFailed: 'Could not read the file',
      close: 'Close'
    },
    zh: {
      panelTitle: '侧栏 · 快速控制',
      language: '语言',
      langAuto: '自动', langAr: 'عربي', langEn: 'English', langZh: '中文',
      theme: '主题',
      themeClassic: '经典', themeDarker: '深色', themeLight: '浅色', themeMuted: '柔和',
      intensity: '着色强度', wave: '动画光效',
      waveNote: '动画默认柔和；最高可调到 200% 以提高亮度。',
      options: '选项',
      hideEmpty: '隐藏空文件夹',
      pinStrip: '置顶栏',
      harmony: '与其它插件协调',
      export: '导出', import: '导入', reset: '重置',
      hint: '可通过 CSS 变量完全自定义；无网络、无权限。',
      toolbarHide: '隐藏空', toolbarSettings: '设置',
      toolbarHideTip: '隐藏没有会话的文件夹',
      toolbarSettingsTip: '主题 · 着色 · 语言 · 置顶',
      pin: '快速置顶', unpin: '取消置顶',
      pinned: '置顶',
      badgeToggle: '折叠/展开文件夹会话',
      aggWaitTip: '等待你处理：{n}/{m} 个会话',
      aggLiveTip: '正在运行：{n}/{m} 个会话',
      badgeProgress: ' · 任务进度 {p}%',
      pinnedToast: '已置顶「{name}」',
      undo: '撤销',
      reload: '重新加载界面',
      workspace: '工作区', session: '会话',
      chipUnpin: '取消置顶',
      resetDone: '已恢复默认',
      imported: '设置已导入',
      importedOther: '该文件属于其它插件',
      invalidFile: '文件无效 — 需要本插件导出的 JSON',
      exported: '设置文件已下载',
      exportFailed: '下载失败 — 请使用 window.__DST_UI__.exportSettings()',
      readFailed: '无法读取文件',
      close: '关闭'
    }
  }

  let uiLang = 'ar'

  function detectLang() {
    if (settings.lang !== 'auto') return settings.lang
    const raw = String(document.documentElement.lang || navigator.language || 'en').toLowerCase()
    if (raw.indexOf('ar') === 0) return 'ar'
    if (raw.indexOf('zh') === 0) return 'zh'
    /* احتياط: بعض دورات الإقلاع تضع lang="en" قبل أن يطبّق المكوّن تفضيل
       اللغة؛ نقرأ عنوان قسم «مساحات العمل» نفسه: عربي/صيني/غيره. */
    try {
      const sample = document.querySelector('[data-sidebar-workspace-header] [class*="sectionLabel"]')
      const text = sample ? sample.textContent || '' : ''
      if (/[\u0600-\u06FF]/.test(text)) return 'ar'
      if (/[\u4E00-\u9FFF]/.test(text)) return 'zh'
    } catch (err) {
      /* بلا عيّنة */
    }
    return raw.indexOf('ar') === 0 ? 'ar' : raw.indexOf('zh') === 0 ? 'zh' : 'en'
  }

  function t(key) {
    return (DICT[uiLang] && DICT[uiLang][key]) || DICT.en[key] || key
  }

  let settings = loadSettings()
  let warned = false
  let seen = false
  let timer = null
  let panel = null
  let lastPinsSig = ''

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
      if (typeof data.wave === 'number' && isFinite(data.wave)) {
        out.wave = Math.min(200, Math.max(0, Math.round(data.wave)))
      }
      if (LANGS.indexOf(data.lang) !== -1) out.lang = data.lang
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
      if (typeof patch.wave === 'number' && isFinite(patch.wave)) {
        settings.wave = Math.min(200, Math.max(0, Math.round(patch.wave)))
      }
      if (LANGS.indexOf(patch.lang) !== -1) settings.lang = patch.lang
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
    html.style.setProperty('--dsh-st-wave', String(settings.wave / 100))
    html.dataset.dshHideEmpty = settings.hideEmpty ? '1' : '0'
    html.dataset.dshPinStrip = settings.pinStrip ? '1' : '0'
    const nextLang = detectLang()
    if (nextLang !== uiLang) {
      uiLang = nextLang
      refreshLanguage()
    }
    html.dataset.dshStLang = uiLang
    html.dataset.dshStVersion = VERSION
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
      wave: settings.wave,
      lang: settings.lang,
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
      flashPanel(t('invalidFile'))
      return false
    }
    if (!data || typeof data !== 'object') return false
    if (data.name && data.name !== 'dsh-sidebar-status') {
      flashPanel(t('importedOther') + ': ' + String(data.name).slice(0, 40))
      return false
    }
    const patch = {}
    if (THEMES.indexOf(data.theme) !== -1) patch.theme = data.theme
    if (typeof data.intensity === 'number') patch.intensity = data.intensity
    if (typeof data.wave === 'number') patch.wave = data.wave
    if (LANGS.indexOf(data.lang) !== -1) patch.lang = data.lang
    if (typeof data.hideEmpty === 'boolean') patch.hideEmpty = data.hideEmpty
    if (typeof data.pinStrip === 'boolean') patch.pinStrip = data.pinStrip
    if (typeof data.harmony === 'boolean') patch.harmony = data.harmony
    if (Array.isArray(data.pins)) {
      patch.pins = data.pins
        .filter((p) => p && (p.kind === 'workspace' || p.kind === 'session') && typeof p.id === 'string' && p.id)
        .map((p) => ({ kind: p.kind, id: p.id, name: typeof p.name === 'string' ? p.name : '', at: typeof p.at === 'number' ? p.at : 0 }))
    }
    setSettings(patch)
    flashPanel(t('imported'))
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
      badge.title = t('badgeToggle')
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
      const complete = progress >= 100 ? '1' : null
      if (complete) { if (badge.getAttribute('data-complete') !== '1') badge.setAttribute('data-complete', '1') }
      else if (badge.hasAttribute('data-complete')) badge.removeAttribute('data-complete')
      if (badge.style.getPropertyValue('--dsh-st-p') !== String(progress)) badge.style.setProperty('--dsh-st-p', String(progress))
      if (row.getAttribute('data-dsh-progress') !== String(progress)) row.setAttribute('data-dsh-progress', String(progress))
    } else {
      if (badge.hasAttribute('data-progress')) badge.removeAttribute('data-progress')
      if (badge.hasAttribute('data-complete')) badge.removeAttribute('data-complete')
      if (row.hasAttribute('data-dsh-progress')) row.removeAttribute('data-dsh-progress')
    }
    if (row.getAttribute('data-dsh-wait') !== String(wait)) row.setAttribute('data-dsh-wait', String(wait))
    const tip = t('badgeToggle') + (progress >= 0 ? t('badgeProgress').replace('{p}', String(progress)) : '')
    if (badge.title !== tip) badge.title = tip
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
      showPinToast(kind, id, name)
    } else {
      settings.pins.splice(at, 1)
      hidePinToast()
    }
    saveSettings()
    renderPins(true)
    updatePinButtons()
  }

  let pinToast = null
  let pinToastTimer = null

  function hidePinToast() {
    clearTimeout(pinToastTimer)
    pinToastTimer = null
    if (pinToast) pinToast.hidden = true
  }

  /** تراجع فوري: بطاقة صغيرة بعد التثبيت لأن النقر قد يقع بالخطأ أثناء فتح المجلد. */
  function showPinToast(kind, id, name) {
    if (!pinToast || !pinToast.isConnected) {
      pinToast = document.createElement('div')
      pinToast.className = 'dsh-st-toast'
      pinToast.hidden = true
      document.body.appendChild(pinToast)
    }
    pinToast.setAttribute('dir', uiLang === 'ar' ? 'rtl' : 'ltr')
    pinToast.innerHTML = '<span class="dsh-st-toast-text"></span>' +
      '<button type="button" class="dsh-st-toast-undo" data-toast-undo="1"></button>'
    const label = name || t(kind === 'workspace' ? 'workspace' : 'session')
    pinToast.querySelector('.dsh-st-toast-text').textContent = t('pinnedToast').replace('{name}', label)
    const btn = pinToast.querySelector('.dsh-st-toast-undo')
    btn.textContent = t('undo')
    btn.setAttribute('data-toast-kind', kind)
    btn.setAttribute('data-toast-id', id)
    pinToast.hidden = false
    clearTimeout(pinToastTimer)
    pinToastTimer = setTimeout(hidePinToast, 6000)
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
      btn.setAttribute('aria-label', t('pin'))
      btn.title = t('pin')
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
      btn.title = pinned ? t('unpin') : t('pin')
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
        '<span class="dsh-st-pins-title">' + t('pinned') + '</span><span class="dsh-st-pins-count"></span></div>' +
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
      open.title = (it.kind === 'workspace' ? t('workspace') : t('session')) + ': ' + it.name
      open.innerHTML =
        '<span class="dsh-st-chip-mark"></span>' +
        '<span class="dsh-st-chip-name"></span>'
      open.querySelector('.dsh-st-chip-name').textContent = it.name
      const close = document.createElement('button')
      close.type = 'button'
      close.className = 'dsh-st-chip-close'
      close.setAttribute('data-pin-close', it.kind + ':' + it.id)
      close.setAttribute('aria-label', t('chipUnpin') + ' ' + it.name)
      close.title = t('unpin')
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

  function ensureTools(force) {
    const header = document.querySelector('[data-sidebar-workspace-header]')
    if (!header) return
    const root = header.parentElement
    let bar = root ? root.querySelector(':scope > .dsh-st-toolbar') : null
    if (bar && force) {
      bar.remove()
      bar = null
    }
    if (!bar) {
      bar = document.createElement('div')
      bar.className = 'dsh-st-toolbar'
      bar.setAttribute('dir', 'ltr')
      bar.innerHTML =
        '<span class="dsh-st-toolbar-actions">' +
        '<button type="button" class="dsh-st-tool" data-tool="hide-empty" aria-label="' + t('toolbarHideTip') + '" title="' + t('toolbarHideTip') + '" aria-pressed="false">' +
        ICON_HIDE + '<span class="dsh-st-tool-label">' + t('toolbarHide') + '</span></button>' +
        '<button type="button" class="dsh-st-tool" data-tool="settings" aria-label="' + t('toolbarSettingsTip') + '" title="' + t('toolbarSettingsTip') + '" aria-haspopup="dialog" aria-expanded="false">' +
        ICON_GEAR + '<span class="dsh-st-tool-label">' + t('toolbarSettings') + '</span></button>' +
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

  function langButton(code) {
    const labels = { auto: t('langAuto'), ar: t('langAr'), en: t('langEn'), zh: t('langZh') }
    return '<button type="button" class="dsh-st-lang" data-lang="' + code + '" aria-pressed="false">' + labels[code] + '</button>'
  }

  function panelHtml() {
    return '<div class="dsh-st-panel-title"><span>' + t('panelTitle') + ' <b class="dsh-st-ver">v' + VERSION + '</b></span>' +
      '<button type="button" class="dsh-st-panel-close" aria-label="' + t('close') + '" title="' + t('close') + '">×</button></div>' +
      '<div class="dsh-st-label">' + t('language') + '</div>' +
      '<div class="dsh-st-langs">' + LANGS.map(langButton).join('') + '</div>' +
      '<div class="dsh-st-label" data-divider="1">' + t('theme') + '</div>' +
      '<div class="dsh-st-themes">' +
      '<button type="button" class="dsh-st-theme" data-theme="classic">' + t('themeClassic') + '</button>' +
      '<button type="button" class="dsh-st-theme" data-theme="darker">' + t('themeDarker') + '</button>' +
      '<button type="button" class="dsh-st-theme" data-theme="light">' + t('themeLight') + '</button>' +
      '<button type="button" class="dsh-st-theme" data-theme="muted">' + t('themeMuted') + '</button>' +
      '</div>' +
      '<div class="dsh-st-label">' + t('intensity') + '</div>' +
      '<div class="dsh-st-range-row"><input class="dsh-st-range" data-range="intensity" type="range" min="0" max="100" step="1" aria-label="' + t('intensity') + '"><span class="dsh-st-range-value" data-value="intensity"></span></div>' +
      '<div class="dsh-st-label">' + t('wave') + '</div>' +
      '<div class="dsh-st-range-row"><input class="dsh-st-range" data-range="wave" type="range" min="0" max="200" step="5" aria-label="' + t('wave') + '"><span class="dsh-st-range-value" data-value="wave"></span></div>' +
      '<div class="dsh-st-note">' + t('waveNote') + '</div>' +
      '<div class="dsh-st-label" data-divider="1">' + t('options') + '</div>' +
      '<button type="button" class="dsh-st-toggle" data-toggle="hideEmpty"><span>' + t('hideEmpty') + '</span><span class="dsh-st-switch"></span></button>' +
      '<button type="button" class="dsh-st-toggle" data-toggle="pinStrip"><span>' + t('pinStrip') + '</span><span class="dsh-st-switch"></span></button>' +
      '<button type="button" class="dsh-st-toggle" data-toggle="harmony"><span>' + t('harmony') + '</span><span class="dsh-st-switch"></span></button>' +
      '<div class="dsh-st-buttons">' +
      '<button type="button" class="dsh-st-button" data-action="export">' + t('export') + '</button>' +
      '<button type="button" class="dsh-st-button" data-action="import">' + t('import') + '</button>' +
      '<button type="button" class="dsh-st-button" data-action="reset">' + t('reset') + '</button>' +
      '</div>' +
      '<div class="dsh-st-buttons"><button type="button" class="dsh-st-button" data-action="reload">' + t('reload') + '</button></div>' +
      '<div class="dsh-st-hint" data-role="hint">' + t('hint') + '</div>'
  }

  function renderPanel() {
    if (!panel) return
    panel.setAttribute('dir', uiLang === 'ar' ? 'rtl' : 'ltr')
    panel.setAttribute('aria-label', t('toolbarSettingsTip'))
    panel.innerHTML = panelHtml()
  }

  function ensurePanel() {
    if (panel && panel.isConnected) return panel
    panel = document.createElement('div')
    panel.className = 'dsh-st-panel'
    panel.setAttribute('role', 'dialog')
    panel.hidden = true
    renderPanel()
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
    const langs = panel.querySelectorAll('.dsh-st-lang')
    for (let i = 0; i < langs.length; i++) {
      langs[i].setAttribute('aria-pressed', langs[i].getAttribute('data-lang') === settings.lang ? 'true' : 'false')
    }
    const ranges = panel.querySelectorAll('.dsh-st-range')
    for (let i = 0; i < ranges.length; i++) {
      const key = ranges[i].getAttribute('data-range')
      const max = key === 'wave' ? 200 : 100
      const value = Math.min(max, Math.max(0, Math.round(settings[key])))
      if (ranges[i].value !== String(value)) ranges[i].value = String(value)
      ranges[i].style.setProperty('--dsh-st-pct', (value / max * 100) + '%')
    }
    const values = panel.querySelectorAll('.dsh-st-range-value')
    for (let i = 0; i < values.length; i++) {
      const key = values[i].getAttribute('data-value')
      if (key) values[i].textContent = Math.round(settings[key]) + '%'
    }
    const toggles = panel.querySelectorAll('[data-toggle]')
    for (let i = 0; i < toggles.length; i++) {
      const key = toggles[i].getAttribute('data-toggle')
      toggles[i].setAttribute('aria-pressed', settings[key] ? 'true' : 'false')
    }
  }

  /** يُعاد بناء نصوص الواجهة عند تغيّر اللغة (نقرات اللغة · عناوين · شرائط). */
  function refreshLanguage() {
    ensureTools(true)
    if (panel && panel.isConnected) renderPanel()
    const stripTitle = document.querySelector('.dsh-st-pins-title')
    if (stripTitle) stripTitle.textContent = t('pinned')
    const badges = document.querySelectorAll('.' + BADGE)
    for (let i = 0; i < badges.length; i++) {
      const row = badges[i].closest(ROW_SEL)
      const p = row ? row.getAttribute('data-dsh-progress') : null
      badges[i].title = t('badgeToggle') + (p ? t('badgeProgress').replace('{p}', p) : '')
    }
    const pins = document.querySelectorAll('.' + PIN_CLS)
    for (let i = 0; i < pins.length; i++) {
      const pinned = pins[i].getAttribute('data-pinned') === '1'
      pins[i].setAttribute('aria-label', pinned ? t('unpin') : t('pin'))
      pins[i].title = pinned ? t('unpin') : t('pin')
    }
    renderPins(true)
    syncPanel()
  }

  /** في وضع «تلقائي»: يتبع تغيّر لغة التطبيق حتى بعد الإقلاع. */
  function syncAutoLang() {
    if (settings.lang !== 'auto') return
    const next = detectLang()
    if (next !== uiLang) {
      uiLang = next
      document.documentElement.dataset.dshStLang = uiLang
      refreshLanguage()
    }
  }

  function flashPanel(message) {
    const hint = panel && panel.querySelector('[data-role="hint"]')
    if (!hint) return
    hint.textContent = message
    clearTimeout(flashPanel.timer)
    flashPanel.timer = setTimeout(() => {
      hint.textContent = t('hint')
    }, 2600)
  }

  function openPanel(anchor) {
    const p = ensurePanel()
    const rect = anchor.getBoundingClientRect()
    const width = 268
    let left = Math.min(rect.right - width, window.innerWidth - width - 8)
    left = Math.max(8, left)
    p.hidden = false
    syncPanel()
    const height = p.getBoundingClientRect().height || 470
    let top = rect.bottom + 6
    if (top + height > window.innerHeight - 8) top = Math.max(8, rect.top - height - 6)
    p.style.left = Math.round(left) + 'px'
    p.style.top = Math.round(top) + 'px'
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
        flashPanel(t('readFailed'))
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

    const toastUndo = el.closest('[data-toast-undo]')
    if (toastUndo) {
      event.preventDefault()
      event.stopPropagation()
      togglePin(toastUndo.getAttribute('data-toast-kind'), toastUndo.getAttribute('data-toast-id'))
      hidePinToast()
      return
    }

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
      const langBtn = el.closest('.dsh-st-lang')
      if (langBtn) {
        setSettings({ lang: langBtn.getAttribute('data-lang') })
        return
      }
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
          flashPanel(ok ? t('exported') : t('exportFailed'))
        } else if (which === 'import') {
          importFromFile()
        } else if (which === 'reload') {
          try {
            const u = new URL(window.location.href)
            u.searchParams.set('_r', String(Date.now()))
            window.location.replace(u.href)
          } catch (err) { /* المتصفح منع */ }
        } else if (which === 'reset') {
          settings = Object.assign({}, DEFAULTS, { pins: [] })
          applySettings()
          saveSettings()
          tick()
          flashPanel(t('resetDone'))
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
    const key = el.getAttribute('data-range') || 'intensity'
    const value = Number(el.value)
    if (!isFinite(value)) return
    const patch = {}
    patch[key] = value
    setSettings(patch, { tick: false })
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
      syncAutoLang()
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
          /* تلميح يشرح أن اللون حالة لا نوع مشروع: أمبر = جلسته تنتظرك، أزرق = تعمل. */
          const group = rowGroup(row)
          const total = group && typeof group.sessionCount === 'number' ? group.sessionCount : (info ? info.total : 0)
          const n = value === 'wait' ? info.wait : info.live
          const tip = t(value === 'wait' ? 'aggWaitTip' : 'aggLiveTip')
            .replace('{n}', String(n))
            .replace('{m}', String(total))
          if (row.getAttribute('data-dsh-tip') !== '1' || row.title !== tip) {
            row.title = tip
            row.setAttribute('data-dsh-tip', '1')
          }
        } else {
          if (row.hasAttribute('data-dsh-agg')) row.removeAttribute('data-dsh-agg')
          if (row.getAttribute('data-dsh-tip') === '1') {
            row.removeAttribute('title')
            row.removeAttribute('data-dsh-tip')
          }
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
    /* لغة DSH تُضبط على `<html lang>` بعد إقلاع الواجهة أحيانًا ⇒ نراقبها
       كي يتبع وضع «تلقائي» واجهةَ التطبيق بلا إعادة تحميل. */
    try {
      const langObserver = new MutationObserver(() => {
        if (settings.lang === 'auto') applySettings()
      })
      langObserver.observe(document.documentElement, { attributes: true, attributeFilter: ['lang'] })
    } catch (err) {
      /* يبقى الاحتياط: إعادة التحميل */
    }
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
