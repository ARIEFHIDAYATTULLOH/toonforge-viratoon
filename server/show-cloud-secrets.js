import fs from 'node:fs';
import path from 'node:path';

// This helper intentionally reports presence only. Never print API keys or OAuth tokens
// into a terminal transcript, screenshot, support ticket, or CI log.
const apPath = path.resolve(process.cwd(), '.toonforge-autopilot.json');
const ytPath = path.resolve(process.cwd(), '.toonforge-youtube-auth.json');
const ap = fs.existsSync(apPath) ? JSON.parse(fs.readFileSync(apPath, 'utf-8')) : {};
const yt = fs.existsSync(ytPath) ? JSON.parse(fs.readFileSync(ytPath, 'utf-8')) : {};

const checks = [
  ['HF_TOKEN', Boolean(ap.hfToken)],
  ['GEMINI_API_KEY', Boolean(ap.geminiApiKey)],
  ['YOUTUBE_CLIENT_ID', Boolean(yt.clientId)],
  ['YOUTUBE_CLIENT_SECRET', Boolean(yt.clientSecret)],
  ['YOUTUBE_REFRESH_TOKEN', Boolean(yt.tokens?.refresh_token)]
];

console.log('ViraToon cloud secret readiness (values are never displayed):');
for (const [name, present] of checks) {
  console.log(`${present ? '[FOUND]' : '[MISSING]'} ${name}`);
}
console.log('\nAdd the required values directly in GitHub → Settings → Secrets and variables → Actions.');
console.log('Optional integrations: CF_ACCOUNT_ID, CF_API_TOKEN, GROQ_API_KEY.');
