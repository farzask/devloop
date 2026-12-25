#!/usr/bin/env node
// devloop secret guard (PreToolUse, Bash). Blocks `git commit` when a secret-looking file is
// tracked, staged, or untracked-but-not-ignored (so `git add .` would pick it up).
// Exit 2 blocks the tool call and shows stderr to Claude. Any other problem exits 0 so a bug
// here never blocks normal work; the build step's pre-push check is the second line of defense.
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { basename } from 'node:path';

const SECRET = [
  /^\.env(\..+)?$/,                        // .env, .env.local, .env.production ...
  /\.(pem|key|p12|pfx|jks|keystore)$/i,    // keys and certificates
  /^id_(rsa|dsa|ecdsa|ed25519)$/,          // SSH private keys
  /^credentials\.json$/i,
  /^service-account.*\.json$/i,
];
const ALLOWED = /^\.env\.(example|sample|template)$/;

let input;
try {
  input = JSON.parse(readFileSync(0, 'utf8'));
} catch {
  process.exit(0);
}
const command = input?.tool_input?.command ?? '';
if (!/\bgit\b[^\n;&|]*\bcommit\b/.test(command)) process.exit(0);

const run = (args, cwd) => execFileSync('git', args, { cwd, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] });
let files;
try {
  const root = run(['rev-parse', '--show-toplevel'], input.cwd || process.cwd()).trim();
  const tracked = run(['ls-files', '-z'], root);
  const untracked = run(['ls-files', '-z', '--others', '--exclude-standard'], root);
  files = (tracked + untracked).split('\0').filter(Boolean);
} catch {
  process.exit(0); // not a git repo, or git unavailable
}

const hits = files.filter((f) => {
  const name = basename(f);
  return !ALLOWED.test(name) && SECRET.some((re) => re.test(name));
});
if (hits.length === 0) process.exit(0);

process.stderr.write(
  `devloop secret guard: commit blocked. These files look like secrets and are tracked or not ignored:\n` +
    hits.map((f) => `  - ${f}`).join('\n') +
    `\nAdd them to .gitignore; if already tracked, run \`git rm --cached <file>\`. ` +
    `If a real secret was ever committed or pushed, tell the user to rotate it.\n`
);
process.exit(2);
