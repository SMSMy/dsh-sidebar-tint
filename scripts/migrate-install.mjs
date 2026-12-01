#!/usr/bin/env node
/**
 * migrate-install.mjs — ترحيل تركيب dsh-sidebar-tint إلى dsh-sidebar-status.
 *
 * يفعل ما يفعله `dsh plugin add` يدويًّا، بلا اعتماديات:
 *   1. يعدّل `<profile>/package.json`: مفتاح التبعية في `dependencies`،
 *      وعنصر الاسم في `dsh.profile.bundles`.
 *   2. ينشئ وصلة `node_modules/dsh-sidebar-status` إلى مجلد الحزمة
 *      (الهدف يُقرأ من قيمة `link:` القديمة، أو `--target`).
 *   3. يعدّل `<profile>/cordis.patch.yml`: `- id: sidebar-tint` ⇒
 *      `- id: sidebar-status` (كتلة التجاوز القائمة).
 *   4. يأخذ نسخة احتياطية مؤرّخة قبل أي كتابة، ويتحقق بعدها من صحة JSON
 *      وعدم تكرار الأسماء، ومن أن الوصلة تُحلّ فعلًا.
 *
 * الاستعمال:
 *   node scripts/migrate-install.mjs --profile desktop --dry-run
 *   node scripts/migrate-install.mjs --profile desktop
 *   node scripts/migrate-install.mjs --profile web --target C:/Code-backup/dsh-sidebar-tint
 *
 * بعد النجاح: أعِد تشغيل التطبيق. لا يلمس هذا السكربت الجلسات ولا الإعدادات.
 */
import { existsSync, lstatSync, readFileSync, realpathSync, renameSync, statSync, symlinkSync, unlinkSync, writeFileSync } from 'node:fs'
import { homedir } from 'node:os'
import { join, resolve } from 'node:path'

const OLD = 'dsh-sidebar-tint'
const NEW = 'dsh-sidebar-status'
const OLD_ID = 'sidebar-tint'
const NEW_ID = 'sidebar-status'

function parseArgs(argv) {
  const out = { profile: null, home: join(homedir(), '.dsh'), target: null, dryRun: false }
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i]
    if (arg === '--profile') out.profile = argv[++i]
    else if (arg === '--home') out.home = argv[++i]
    else if (arg === '--target') out.target = argv[++i]
    else if (arg === '--dry-run') out.dryRun = true
    else if (arg === '--help' || arg === '-h') out.help = true
    else throw new Error('وسيط غير معروف: ' + arg)
  }
  return out
}

function readJson(path) {
  const raw = readFileSync(path, 'utf8').replace(/^\uFEFF/, '')
  try {
    return JSON.parse(raw)
  } catch (err) {
    throw new Error('JSON غير صالح في ' + path + ': ' + err.message)
  }
}

function backup(path, stamp) {
  if (!existsSync(path)) return null
  const dst = path + '.bak-' + stamp
  renameSync(path, dst)
  return dst
}

function restoreBackup(path, backupPath) {
  if (backupPath && existsSync(backupPath)) renameSync(backupPath, path)
}

/** هدف الوصلة: قيمة link: القديمة، وإلا --target، وإلا مسار الحزمة الحالي. */
function resolveTarget(profileDir, deps, explicit) {
  const spec = deps[OLD] || deps[NEW]
  if (explicit) return resolve(explicit)
  if (typeof spec === 'string' && spec.startsWith('link:')) {
    const raw = spec.slice('link:'.length)
    return resolve(profileDir, raw.replace(/\\/g, '/'))
  }
  return null
}

function ensureJunction(profileDir, target, dryRun) {
  const linkPath = join(profileDir, 'node_modules', NEW)
  const report = { linkPath, target, created: false, existing: false, unmade: false }
  if (!existsSync(target)) {
    report.unmade = true
    return report
  }
  if (existsSync(linkPath)) {
    report.existing = true
    try {
      report.existingTarget = realpathSync(linkPath)
    } catch (err) {
      report.existingTarget = null
    }
    return report
  }
  if (!dryRun) {
    symlinkSync(target, linkPath, process.platform === 'win32' ? 'junction' : 'dir')
    report.created = true
  } else {
    report.created = true
  }
  return report
}

/** يستبدل id في patch البروفايل سطرًا بسطر، بلا مسّ أي شيء آخر. */
function patchOverrideId(text) {
  const lines = text.split(/\r?\n/)
  let hits = 0
  for (let i = 0; i < lines.length; i++) {
    const m = /^(\s*-\s*id:\s*)sidebar-tint(\s*)$/.exec(lines[i])
    if (m) {
      lines[i] = m[1] + NEW_ID + m[2]
      hits++
    }
  }
  return { text: lines.join('\n'), hits }
}

function main() {
  const args = parseArgs(process.argv.slice(2))
  if (args.help) {
    console.log('node scripts/migrate-install.mjs --profile <name> [--home <dsh-home>] [--target <pkg-dir>] [--dry-run]')
    return
  }
  if (!args.profile) throw new Error('مطلوب: --profile <name>')

  const profileDir = join(resolve(args.home), 'profiles', args.profile)
  const pkgPath = join(profileDir, 'package.json')
  const patchPath = join(profileDir, 'cordis.patch.yml')
  if (!existsSync(pkgPath)) throw new Error('لا يوجد profile package.json في ' + pkgPath)

  const pkg = readJson(pkgPath)
  const deps = pkg.dependencies || {}
  const bundles = (pkg.dsh && pkg.dsh.profile && Array.isArray(pkg.dsh.profile.bundles)) ? pkg.dsh.profile.bundles : null
  if (!bundles) throw new Error('package.json بلا dsh.profile.bundles')

  const target = resolveTarget(profileDir, deps, args.target)
  const plan = {
    profileDir,
    dependency: { from: deps[OLD] || null, to: deps[NEW] || null, target },
    bundles: { hasOld: bundles.indexOf(OLD) !== -1, hasNew: bundles.indexOf(NEW) !== -1 },
    patch: { hasOldId: existsSync(patchPath) && new RegExp('(^|\\n)\\s*-\\s*id:\\s*' + OLD_ID + '\\s*(\\n|$)').test(readFileSync(patchPath, 'utf8')) },
    link: existsSync(join(profileDir, 'node_modules', NEW))
  }

  if (args.dryRun) {
    console.log(JSON.stringify({ dryRun: true, ...plan }, null, 2))
    return
  }

  if (!target) throw new Error('تعذّر تحديد مجلد الحزمة: أضف --target')

  /* ⚠ نقرأ محتوى patch **قبل** النسخ الاحتياطي: backup() يعيد التسمية،
     فقراءة المسار الأصلي بعده تفشل ويبقى الملف مفقودًا (خطأ وقع في 1.7.0
     وأُصلح هنا). */
  const patchText = existsSync(patchPath) ? readFileSync(patchPath, 'utf8') : null
  const stamp = new Date().toISOString().replace(/[:.]/g, '-')
  const pkgBackup = backup(pkgPath, stamp)
  const patchBackup = patchText !== null ? backup(patchPath, stamp) : null

  try {
    if (deps[OLD] !== undefined) {
      deps[NEW] = deps[OLD]
      delete deps[OLD]
    }
    if (bundles.indexOf(NEW) === -1) {
      if (bundles.indexOf(OLD) !== -1) bundles[bundles.indexOf(OLD)] = NEW
      else bundles.push(NEW)
    } else if (bundles.indexOf(OLD) !== -1) {
      bundles.splice(bundles.indexOf(OLD), 1)
    }
    pkg.dependencies = deps
    writeFileSync(pkgPath, JSON.stringify(pkg, null, 2) + '\n')

    let patchResult = { hits: 0 }
    if (patchText !== null) {
      const patched = patchOverrideId(patchText)
      patchResult = patched
      /* يُكتب دائمًا: حتى بلا تبديل يبقى الملف في مكانه. */
      writeFileSync(patchPath, patched.text)
    }

    const link = ensureJunction(profileDir, target, false)

    /* تحقّق نهائي: JSON صالح، لا تكرار، الوصلة تُحلّ، والاسم الجديد مرة واحدة. */
    const check = readJson(pkgPath)
    const checkBundles = check.dsh.profile.bundles
    const dupes = checkBundles.filter((name, i) => checkBundles.indexOf(name) !== i)
    if (dupes.length) throw new Error('أسماء مكرّرة في bundles: ' + dupes.join(', '))
    if (checkBundles.indexOf(NEW) === -1) throw new Error('الاسم الجديد لم يُضف إلى bundles')
    if (!existsSync(join(profileDir, 'node_modules', NEW))) throw new Error('الوصلة لم تُنشأ')
    if (!statSync(join(profileDir, 'node_modules', NEW)).isDirectory()) throw new Error('الوصلة ليست مجلدًا')

    console.log(JSON.stringify({
      ok: true,
      profileDir,
      dependency: plan.dependency,
      bundles: { replaced: plan.bundles.hasOld, length: checkBundles.length },
      patchIdRenamed: patchResult.hits,
      link,
      backups: { packageJson: pkgBackup, patch: patchBackup },
      next: 'أعِد تشغيل التطبيق ليُحمَّل الاسم الجديد'
    }, null, 2))
  } catch (err) {
    restoreBackup(pkgPath, pkgBackup)
    if (patchBackup && existsSync(patchBackup) && !existsSync(patchPath)) restoreBackup(patchPath, patchBackup)
    throw err
  }
}

try {
  main()
} catch (err) {
  console.error('migrate-install: ' + err.message)
  process.exitCode = 1
}
