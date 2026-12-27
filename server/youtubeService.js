import fs from 'node:fs';
import path from 'node:path';
import { randomBytes, timingSafeEqual } from 'node:crypto';
import { google } from 'googleapis';

const CONFIG_PATH = path.resolve(process.cwd(), '.toonforge-youtube-auth.json');
const REDIRECT_URI = 'http://localhost:3456/api/youtube/oauth2callback';

const SCOPES = [
  'https://www.googleapis.com/auth/youtube.upload',
  'https://www.googleapis.com/auth/youtube.force-ssl',
  'https://www.googleapis.com/auth/youtube.readonly'
];

export function loadYouTubeConfig() {
  // Support 100% stateless Cloud / GitHub Actions execution via encrypted environment secrets!
  if (
    process.env.YOUTUBE_CLIENT_ID &&
    process.env.YOUTUBE_CLIENT_SECRET &&
    process.env.YOUTUBE_REFRESH_TOKEN
  ) {
    return {
      clientId: process.env.YOUTUBE_CLIENT_ID.trim(),
      clientSecret: process.env.YOUTUBE_CLIENT_SECRET.trim(),
      tokens: { refresh_token: process.env.YOUTUBE_REFRESH_TOKEN.trim() },
      channelTitle: process.env.CHANNEL_NAME || 'ViraToon'
    };
  }

  if (!fs.existsSync(CONFIG_PATH)) {
    return { clientId: '', clientSecret: '', tokens: null, channelTitle: null };
  }
  try {
    return JSON.parse(fs.readFileSync(CONFIG_PATH, 'utf-8'));
  } catch {
    return { clientId: '', clientSecret: '', tokens: null, channelTitle: null };
  }
}

export function saveYouTubeConfig(data) {
  // Skip writing secret files when running inside ephemeral Cloud CI
  if (process.env.CI === 'true' || process.env.GITHUB_ACTIONS === 'true') {
    return data;
  }
  const current = loadYouTubeConfig();
  const next = { ...current, ...data };
  fs.writeFileSync(CONFIG_PATH, JSON.stringify(next, null, 2));
  return next;
}

export function createOAuthClient(config) {
  if (!config.clientId || !config.clientSecret) {
    throw new Error('YouTube OAuth Client ID and Client Secret are not configured yet.');
  }
  const client = new google.auth.OAuth2(config.clientId, config.clientSecret, REDIRECT_URI);
  if (config.tokens) {
    client.setCredentials(config.tokens);
  }
  client.on('tokens', (newTokens) => {
    const existing = loadYouTubeConfig();
    saveYouTubeConfig({ tokens: { ...(existing.tokens || {}), ...newTokens } });
  });
  return client;
}

export function getAuthUrl() {
  const cfg = loadYouTubeConfig();
  const client = createOAuthClient(cfg);
  const state = randomBytes(32).toString('hex');
  saveYouTubeConfig({ oauthState: state });
  return client.generateAuthUrl({
    access_type: 'offline',
    prompt: 'consent',
    scope: SCOPES,
    state
  });
}

export async function handleOAuthCallback(code, returnedState) {
  const cfg = loadYouTubeConfig();
  const expectedState = String(cfg.oauthState || '');
  const actualState = String(returnedState || '');
  const validState = expectedState.length === actualState.length &&
    expectedState.length > 0 &&
    timingSafeEqual(Buffer.from(expectedState), Buffer.from(actualState));
  if (!validState) {
    throw new Error('OAuth state validation failed. Restart the YouTube connection flow.');
  }
  const client = createOAuthClient(cfg);
  const { tokens } = await client.getToken(code);
  client.setCredentials(tokens);

  let channelTitle = 'Connected YouTube Channel';
  try {
    const youtube = google.youtube({ version: 'v3', auth: client });
    const res = await youtube.channels.list({ part: ['snippet'], mine: true });
    if (res.data.items && res.data.items[0]?.snippet?.title) {
      channelTitle = res.data.items[0].snippet.title;
    }
  } catch {
    // Non-fatal if readonly channel info fails
  }

  saveYouTubeConfig({ tokens, channelTitle, oauthState: null });
  return { channelTitle };
}

export function disconnectYouTube() {
  saveYouTubeConfig({ tokens: null, channelTitle: null });
}

function sanitizeYouTubeTags(rawTags) {
  if (!Array.isArray(rawTags)) return [];
  const seen = new Set();
  const clean = [];
  let weightedLen = 0;

  for (const t of rawTags) {
    // YouTube forbids <, >, parentheses, emojis, punctuation symbols in video tags
    const cleaned = String(t || '')
      .replace(/[^a-zA-Z0-9\s-]/g, ' ')
      .replace(/\s+/g, ' ')
      .trim()
      .slice(0, 32);
    if (cleaned.length < 2) continue;
    const key = cleaned.toLowerCase();
    if (seen.has(key)) continue;

    // YouTube counts quotes around multi-word tags (+2) plus comma separator (+1) against the 500-char limit!
    const cost = cleaned.length + (cleaned.includes(' ') ? 3 : 1);
    if (weightedLen + cost > 420) break;

    seen.add(key);
    clean.push(cleaned);
    weightedLen += cost;
  }
  return clean;
}

export async function uploadVideoToYouTube({
  videoPath,
  thumbnailPath,
  srtPath,
  metadata
}) {
  const cfg = loadYouTubeConfig();
  if (!cfg.tokens) {
    throw new Error('Please connect your YouTube account via OAuth before uploading.');
  }
  if (!fs.existsSync(videoPath)) {
    throw new Error('Rendered video file not found. Please render the MP4 first.');
  }

  const auth = createOAuthClient(cfg);
  const youtube = google.youtube({ version: 'v3', auth });

  const safeTags = sanitizeYouTubeTags(metadata.tags);
  const safeTitle = String(metadata.title || 'Original 5-Minute Cartoon')
    .replace(/[<>]/g, '')
    .trim()
    .slice(0, 98);

  const uploadRes = await youtube.videos.insert({
    part: ['snippet', 'status'],
    notifySubscribers: metadata.privacyStatus === 'public',
    requestBody: {
      snippet: {
        title: safeTitle,
        description: String(metadata.description || '').replace(/[<>]/g, '').slice(0, 4900),
        tags: safeTags,
        categoryId: metadata.categoryId || '1',
        defaultLanguage: metadata.language || 'en',
        defaultAudioLanguage: metadata.language || 'en'
      },
      status: {
        privacyStatus: metadata.privacyStatus || 'private',
        selfDeclaredMadeForKids: Boolean(metadata.madeForKids)
      }
    },
    media: {
      body: fs.createReadStream(videoPath)
    }
  });

  const videoId = uploadRes.data.id;
  const warnings = [];

  // Upload custom high-CTR thumbnail if generated
  if (videoId && thumbnailPath && fs.existsSync(thumbnailPath)) {
    try {
      await youtube.thumbnails.set({
        videoId,
        media: {
          mimeType: 'image/png',
          body: fs.createReadStream(thumbnailPath)
        }
      });
    } catch (err) {
      warnings.push(
        `Thumbnail upload skipped (YouTube requires phone-verified channel for custom thumbnails): ${err.message}`
      );
    }
  }

  // Upload English SRT subtitles if present
  if (videoId && srtPath && fs.existsSync(srtPath)) {
    try {
      await youtube.captions.insert({
        part: ['snippet'],
        requestBody: {
          snippet: {
            videoId,
            language: metadata.language || 'en',
            name: 'English (Original)'
          }
        },
        media: {
          mimeType: 'application/octet-stream',
          body: fs.createReadStream(srtPath)
        }
      });
    } catch (err) {
      warnings.push(`Captions upload skipped: ${err.message}`);
    }
  }

  return {
    videoId,
    youtubeUrl: `https://www.youtube.com/watch?v=${videoId}`,
    studioUrl: `https://studio.youtube.com/video/${videoId}/edit`,
    warnings
  };
}
