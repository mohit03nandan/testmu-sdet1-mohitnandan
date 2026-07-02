// Tiny logger — keeps AI-related output visually distinct in test logs.
// Deliberately zero dependencies to avoid pulling in another package.

const c = {
  reset: '\x1b[0m',
  dim: '\x1b[2m',
  cyan: '\x1b[36m',
  yellow: '\x1b[33m',
  red: '\x1b[31m',
  green: '\x1b[32m',
};

export const log = {
  ai: (msg: string) => console.log(`${c.cyan}[AI]${c.reset} ${msg}`),
  warn: (msg: string) => console.log(`${c.yellow}[WARN]${c.reset} ${msg}`),
  err: (msg: string) => console.log(`${c.red}[ERR]${c.reset} ${msg}`),
  ok: (msg: string) => console.log(`${c.green}[OK]${c.reset} ${msg}`),
  dim: (msg: string) => console.log(`${c.dim}${msg}${c.reset}`),
};
