import { pathToFileURL } from 'node:url';

/**
 * True when the module whose `import.meta.url` is passed was started
 * directly with `node <file>` rather than imported. Lets a seed script
 * export its logic for reuse (the demo bootstrap and the daily demo reset)
 * while still running on its own from an npm script.
 */
export function isRunAsScript(moduleUrl) {
  return Boolean(process.argv[1]) && moduleUrl === pathToFileURL(process.argv[1]).href;
}
