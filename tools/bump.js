// Bump version.json before each push, so the in-game "Check for update" button can tell a new version is out.
// Usage: node tools/bump.js "what changed"
const fs = require('fs'), path = require('path');
const file = path.join(__dirname, '..', 'version.json');
const old = fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, 'utf8')) : { build: 0 };
const v = { build: (old.build || 0) + 1, date: new Date().toISOString().slice(0, 16).replace('T', ' '), note: process.argv[2] || '' };
fs.writeFileSync(file, JSON.stringify(v, null, 2) + '\n');
console.log('version.json ->', v);
