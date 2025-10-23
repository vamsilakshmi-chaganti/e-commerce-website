const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

function generateKey(len = 32) {
  return crypto.randomBytes(len).toString('base64');
}

const key = generateKey(24); // 24 bytes -> base64 length ~32
console.log('Generated API_KEY:', key);

// If run with --save, write to backend/.env (replace existing API_KEY if present)
if (process.argv.includes('--save')) {
  const envPath = path.join(__dirname, '..', '.env');
  let content = '';
  try {
    content = fs.existsSync(envPath) ? fs.readFileSync(envPath, 'utf8') : '';
  } catch (err) {
    console.error('Failed to read existing .env:', err.message);
  }

  const apiLine = `API_KEY=${key}`;
  const lines = content.split(/\r?\n/).filter(Boolean);
  const filtered = lines.filter((l) => !l.trim().toUpperCase().startsWith('API_KEY='));
  filtered.push(apiLine);
  const newContent = filtered.join('\n') + '\n';
  try {
    fs.writeFileSync(envPath, newContent, { encoding: 'utf8', mode: 0o600 });
    console.log(`Saved/updated API_KEY in ${envPath}`);
  } catch (err) {
    console.error('Failed to write .env:', err.message);
  }
}
