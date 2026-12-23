// @ts-check
import { createInterface } from 'node:readline/promises'

const color = process.stdout.isTTY && !process.env.NO_COLOR && process.env.TERM !== 'dumb'

/** @param {string} code */
const paint = (code) => (/** @type {string} */ s) => (color ? `\x1b[${code}m${s}\x1b[0m` : s)

export const c = {
  bold: paint('1'),
  dim: paint('2'),
  red: paint('31'),
  green: paint('32'),
  yellow: paint('33'),
  cyan: paint('36'),
}

/**
 * Where the CLI writes. Tests pass their own to read what was printed.
 * @typedef {{ log: (line?: string) => void, error: (line?: string) => void }} Out
 */

/** @type {Out} */
export const stdout = {
  log: (line = '') => process.stdout.write(line + '\n'),
  error: (line = '') => process.stderr.write(line + '\n'),
}

/** The marks for a check's result. */
export const mark = {
  ok: c.green('✓'),
  warn: c.yellow('!'),
  error: c.red('✗'),
  info: c.dim('·'),
}

/**
 * Asks a yes/no question. Enter takes the default.
 * @param {string} question
 * @param {boolean} fallback
 */
export async function confirm(question, fallback) {
  const rl = createInterface({ input: process.stdin, output: process.stdout })
  try {
    const answer = (await rl.question(`${question} ${c.dim(fallback ? '(Y/n)' : '(y/N)')} `)).trim().toLowerCase()
    if (answer === '') return fallback
    return answer === 'y' || answer === 'yes'
  } finally {
    rl.close()
  }
}

/** Whether the CLI can ask questions: a terminal on both ends and not CI. */
export function interactive() {
  return Boolean(process.stdin.isTTY && process.stdout.isTTY && !process.env.CI)
}
