// @ts-check
import { spawnSync } from 'node:child_process'
import { copyFileSync, existsSync, mkdirSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'

/** @typedef {import('./plan.mjs').Plan} Plan */

/**
 * Runs a command in a folder, its output going straight to the terminal. Returns the exit code.
 * @typedef {(cmd: string[], cwd: string) => number} Runner
 */

/** @type {Runner} */
export const run = (cmd, cwd) => {
  const [bin, ...rest] = cmd
  const win = process.platform === 'win32'
  const r = spawnSync(/** @type {string} */ (bin), rest, { cwd, stdio: 'inherit', shell: win })
  if (r.error) return 1
  return r.status ?? 1
}

/**
 * A free name next to a file for its backup: App.tsx.drawingbook-backup, then -2, -3…
 * @param {string} abs
 */
function backupName(abs) {
  let name = `${abs}.drawingbook-backup`
  for (let i = 2; existsSync(name); i++) name = `${abs}.drawingbook-backup-${i}`
  return name
}

/**
 * Applies a plan: installs first, so a failed install leaves the app's files untouched; then the files, each changed
 * one backed up next to itself.
 * @param {Plan} plan
 * @param {string} dir
 * @param {{ skipInstall?: boolean, runner?: Runner }} [options]
 * @returns {{ written: string[], backups: string[] }}
 */
export function applyPlan(plan, dir, options = {}) {
  const runner = options.runner ?? run
  if (!options.skipInstall) {
    for (const cmd of plan.commands) {
      const code = runner(cmd, dir)
      if (code !== 0) throw new Error(`\`${cmd.join(' ')}\` failed (exit code ${code}). No files were changed.`)
    }
  }
  /** @type {string[]} */
  const written = []
  /** @type {string[]} */
  const backups = []
  for (const f of plan.files) {
    if (f.action === 'keep' || f.action === 'same') continue
    const abs = join(dir, f.path)
    if (f.action === 'replace' || f.action === 'patch') {
      const backup = backupName(abs)
      copyFileSync(abs, backup)
      backups.push(backup.slice(dir.length + 1))
    }
    mkdirSync(dirname(abs), { recursive: true })
    writeFileSync(abs, f.content)
    written.push(f.path)
  }
  return { written, backups }
}
