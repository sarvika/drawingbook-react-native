// @ts-check

/** The optional parts `add` and `init` can set up. The library and safe areas always come. */
export const FEATURES = /** @type {const} */ (['nav', 'gestures', 'keyboard', 'fonts'])

/** @typedef {typeof FEATURES[number]} Feature */

/**
 * @typedef {object} Args
 * @property {string | undefined} command
 * @property {string[]} positionals
 * @property {Partial<Record<Feature, boolean>>} features  Features set by flags: true with `--nav`, false with `--no-nav`. They change the defaults.
 * @property {Feature[]} only  Features named as words (`add nav gestures`): exactly these are set up.
 * @property {boolean} yes
 * @property {boolean} dryRun
 * @property {boolean} json
 * @property {boolean} help
 * @property {boolean} version
 * @property {boolean} skipInstall
 * @property {boolean} latest
 * @property {'expo' | 'bare' | undefined} template
 * @property {string | undefined} cwd
 * @property {string | undefined} from
 * @property {string[]} unknown
 */

const VALUE_FLAGS = new Set(['--cwd', '--from'])

/**
 * Reads the command line. Flags (`--nav`, `--no-nav`) turn a feature on or off from the defaults; words after `add`
 * (`add nav gestures`) pick exactly the features to set up.
 * @param {string[]} argv  The arguments after the script name.
 * @returns {Args}
 */
export function parseArgs(argv) {
  /** @type {Args} */
  const args = {
    command: undefined,
    positionals: [],
    features: {},
    only: [],
    yes: false,
    dryRun: false,
    json: false,
    help: false,
    version: false,
    skipInstall: false,
    latest: false,
    template: undefined,
    cwd: undefined,
    from: undefined,
    unknown: [],
  }
  for (let i = 0; i < argv.length; i++) {
    let a = /** @type {string} */ (argv[i])
    /** @type {string | undefined} */
    let value
    if (a.startsWith('--') && a.includes('=')) {
      value = a.slice(a.indexOf('=') + 1)
      a = a.slice(0, a.indexOf('='))
    }
    if (VALUE_FLAGS.has(a)) {
      value ??= argv[++i]
      if (value === undefined) args.unknown.push(`${a} needs a value`)
      else if (a === '--cwd') args.cwd = value
      else args.from = value
      continue
    }
    if (a === '-y' || a === '--yes') args.yes = true
    else if (a === '--dry-run') args.dryRun = true
    else if (a === '--json') args.json = true
    else if (a === '-h' || a === '--help') args.help = true
    else if (a === '-v' || a === '--version') args.version = true
    else if (a === '--skip-install') args.skipInstall = true
    else if (a === '--latest') args.latest = true
    else if (a === '--expo') args.template = 'expo'
    else if (a === '--bare') args.template = 'bare'
    else if (a.startsWith('--no-') && isFeature(a.slice(5))) args.features[/** @type {Feature} */ (a.slice(5))] = false
    else if (a.startsWith('--') && isFeature(a.slice(2))) args.features[/** @type {Feature} */ (a.slice(2))] = true
    else if (a.startsWith('-')) args.unknown.push(a)
    else if (args.command === undefined) args.command = a
    else if (args.command === 'add' && isFeature(a)) args.only.push(a)
    else args.positionals.push(a)
  }
  return args
}

/**
 * @param {string} name
 * @returns {name is Feature}
 */
export function isFeature(name) {
  return /** @type {readonly string[]} */ (FEATURES).includes(name)
}
