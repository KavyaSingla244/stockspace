// Fails the build if a secret would be shipped to browsers.
//
// Every REACT_APP_* variable is public: Vite (envPrefix) embeds any of them
// the code reads into the JavaScript bundle. A secret must not have the
// prefix, and the old Gemini key must not come back.
// Gemini calls go through Firebase AI Logic now and need no key in the app.

const fs = require('fs');
const path = require('path');

const FORBIDDEN = ['REACT_APP_GEMINI_API_KEY'];
const files = ['.env', '.env.local', '.env.production', '.env.production.local'];

const found = [];
for (const name of FORBIDDEN) {
  if (process.env[name]) found.push(`${name} (environment variable)`);
}
for (const file of files) {
  const p = path.join(__dirname, '..', file);
  if (!fs.existsSync(p)) continue;
  const lines = fs.readFileSync(p, 'utf8').split(/\r?\n/);
  for (const name of FORBIDDEN) {
    if (lines.some(l => new RegExp(`^\\s*(export\\s+)?${name}\\s*=\\s*\\S`).test(l))) found.push(`${name} (in ${file})`);
  }
}

if (found.length) {
  console.error(`\n✖ Refusing to build: these would be embedded in the public JavaScript bundle:\n  - ${found.join('\n  - ')}\n\n` +
    'Remove them. Gemini is called through Firebase AI Logic, which keeps the key server-side.\n');
  process.exit(1);
}
