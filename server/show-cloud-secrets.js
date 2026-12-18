import fs from 'node:fs';
import path from 'node:path';

// Run locally (`node server/show-cloud-secrets.js`) to view the 5 exact secrets to paste into GitHub Repository Secrets.
// NEVER commit the output of this script to Git!
const apPath = path.resolve(process.cwd(), '.toonforge-autopilot.json');
const ytPath = path.resolve(process.cwd(), '.toonforge-youtube-auth.json');

const ap = fs.existsSync(apPath) ? JSON.parse(fs.readFileSync(apPath, 'utf-8')) : {};
const yt = fs.existsSync(ytPath) ? JSON.parse(fs.readFileSync(ytPath, 'utf-8')) : {};

console.log('\n=== 5 GITHUB REPOSITORY SECRETS FOR CLOUD AUTOPILOT ===');
console.log('Add these at: GitHub Repo -> Settings -> Secrets and variables -> Actions -> New repository secret\n');
console.log('1) HF_TOKEN              =', ap.hfToken || '(MISSING)');
console.log('2) GEMINI_API_KEY        =', ap.geminiApiKey || '(MISSING)');
console.log('3) YOUTUBE_CLIENT_ID     =', yt.clientId || '(MISSING)');
console.log('4) YOUTUBE_CLIENT_SECRET =', yt.clientSecret || '(MISSING)');
console.log('5) YOUTUBE_REFRESH_TOKEN =', yt.tokens?.refresh_token || '(MISSING — Reconnect YouTube in Tab 5)');
console.log('\n========================================================\n');
