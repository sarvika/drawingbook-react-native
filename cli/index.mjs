#!/usr/bin/env node
// @ts-check
import { parseArgs } from './lib/args.mjs'
import { HELP, VERSION, add, compatTable, doctor, init, isInteractive } from './lib/commands.mjs'
import { mark, stdout } from './lib/ui.mjs'

const [major] = process.versions.node.split('.').map(Number)
if ((major ?? 0) < 18) {
  process.stderr.write(`Drawing Book's CLI needs Node 18 or later; this is ${process.versions.node}.\n`)
  process.exit(1)
}

const args = parseArgs(process.argv.slice(2))
const deps = { out: stdout, interactive: isInteractive() }

/** @returns {Promise<number>} */
async function main() {
  if (args.version) {
    stdout.log(VERSION)
    return 0
  }
  if (args.help || !args.command) {
    stdout.log(HELP)
    return args.command || args.help ? 0 : 1
  }
  if (args.unknown.length) {
    stdout.error(`${mark.error} Unknown option: ${args.unknown.join(', ')}. See --help.`)
    return 2
  }
  switch (args.command) {
    case 'init':
      return init(args, deps)
    case 'add':
      return add(args, deps)
    case 'doctor':
      return doctor(args, deps)
    case 'compat':
      return compatTable(args, deps)
    default:
      stdout.error(`${mark.error} Unknown command: ${args.command}. See --help.`)
      return 2
  }
}

main().then(
  (code) => {
    process.exitCode = code
  },
  (e) => {
    stdout.error(`${mark.error} ${e instanceof Error ? e.message : String(e)}`)
    process.exitCode = 1
  },
)
