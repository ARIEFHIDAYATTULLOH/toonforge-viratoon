import fs from 'node:fs';
import path from 'node:path';
import http from 'node:http';
import { spawn } from 'node:child_process';
import express from 'express';
import cors from 'cors';
import { WebSocketServer } from 'ws';
import { generateProceduralMusicAndSfxWav } from './audioSynth.js';
import { generateFullVoiceoverTrack, mixVoiceAndMusic } from './ttsService.js';
import {
  disconnectYouTube,
  getAuthUrl,
  handleOAuthCallback,
  loadYouTubeConfig,
  saveYouTubeConfig,
  uploadVideoToYouTube
} from './youtubeService.js';
import {
  clearHistory,
  getAntiRepeatContext,
  loadHistory,
  recordEpisode
} from './historyStore.js';
import { enhanceProjectWithFreeAI } from './aiScriptService.js';
import {
  getAutopilotState,
  loadAutopilotConfig,
  runAutopilotCycle,
  saveAutopilotConfig,
  startDailyAutopilotScheduler
} from './autopilotService.js';
import { generatePixarAssetsForScene } from './pixarAiService.js';
import { renderPixarCinemaMaster } from './pixarVideoComposer.js';

const PORT = Number(process.env.PORT || 3456);
const HOST = process.env.HOST || '127.0.0.1';
if (!['127.0.0.1', 'localhost', '::1'].includes(HOST)) {
  throw new Error('ToonForge API is local-only. Do not expose it on a public or LAN interface.');
}
const OUTPUTS_DIR = path.resolve(process.cwd(), 'outputs');
fs.mkdirSync(OUTPUTS_DIR, { recursive: true });

const app = express();
const allowedOrigins = new Set([
  'http://localhost:5173',
  'http://127.0.0.1:5173',
  'http://localhost:3456',
  'http://127.0.0.1:3456',
  ...(process.env.CORS_ORIGINS || '').split(',').map((value) => value.trim()).filter(Boolean)
]);
app.use(cors({
  origin(origin, callback) {
    if (!origin || allowedOrigins.has(origin)) return callback(null, true);
    return callback(new Error('Origin is not allowed by ToonForge CORS policy.'));
  },
  credentials: false,
  methods: ['GET', 'POST', 'OPTIONS'],
  allowedHeaders: ['Content-Type']
}));
app.use(express.json({ limit: '25mb' }));
app.use('/outputs', express.static(OUTPUTS_DIR));

// Serve built production frontend if dist exists
const distDir = path.resolve(process.cwd(), 'dist');
if (fs.existsSync(distDir)) {
  app.use(express.static(distDir));
}

app.get('/api/health', (_req, res) => {
  res.json({ ok: true, ffmpeg: true, port: PORT });
});

// List rendered bundles
app.get('/api/renders', (_req, res) => {
  if (!fs.existsSync(OUTPUTS_DIR)) return res.json({ renders: [] });
  const entries = fs
    .readdirSync(OUTPUTS_DIR, { withFileTypes: true })
    .filter((d) => d.isDirectory())
    .map((d) => {
      const dirPath = path.join(OUTPUTS_DIR, d.name);
      const mp4Path = path.join(dirPath, 'video.mp4');
      const metaPath = path.join(dirPath, 'youtube-metadata.json');
      if (!fs.existsSync(mp4Path)) return null;
      const stat = fs.statSync(mp4Path);
      let meta = {};
      if (fs.existsSync(metaPath)) {
        try {
          meta = JSON.parse(fs.readFileSync(metaPath, 'utf-8'));
        } catch {}
      }
      return {
        renderId: d.name,
        title: meta.title || d.name,
        createdAt: stat.mtime.toISOString(),
        sizeMb: +(stat.size / (1024 * 1024)).toFixed(2),
        videoUrl: `/outputs/${d.name}/video.mp4`,
        thumbnailUrl: fs.existsSync(path.join(dirPath, 'thumbnail.png'))
          ? `/outputs/${d.name}/thumbnail.png`
          : null,
        srtUrl: fs.existsSync(path.join(dirPath, 'subtitles.srt'))
          ? `/outputs/${d.name}/subtitles.srt`
          : null,
        metadataTxtUrl: fs.existsSync(path.join(dirPath, 'youtube-metadata.txt'))
          ? `/outputs/${d.name}/youtube-metadata.txt`
          : null
      };
    })
    .filter(Boolean)
    .sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1));

  res.json({ renders: entries });
});

// Save thumbnail + metadata bundle separately if desired
app.post('/api/bundle/:renderId/assets', (req, res) => {
  const { renderId } = req.params;
  const safeId = renderId.replace(/[^a-zA-Z0-9_-]/g, '');
  const dir = path.join(OUTPUTS_DIR, safeId);
  fs.mkdirSync(dir, { recursive: true });

  const { thumbnailDataUrl, srtContent, metadata } = req.body || {};
  if (thumbnailDataUrl && thumbnailDataUrl.startsWith('data:image/png;base64,')) {
    const b64 = thumbnailDataUrl.replace(/^data:image\/png;base64,/, '');
    fs.writeFileSync(path.join(dir, 'thumbnail.png'), Buffer.from(b64, 'base64'));
  }
  if (typeof srtContent === 'string') {
    fs.writeFileSync(path.join(dir, 'subtitles.srt'), srtContent, 'utf-8');
  }
  if (metadata) {
    fs.writeFileSync(path.join(dir, 'youtube-metadata.json'), JSON.stringify(metadata, null, 2), 'utf-8');
    const txt = [
      `TITLE:\n${metadata.title || ''}\n`,
      `ALTERNATIVE VIRAL TITLES:\n${(metadata.altTitles || []).map((t) => `- ${t}`).join('\n')}\n`,
      `DESCRIPTION:\n${metadata.description || ''}\n`,
      `HASHTAGS:\n${(metadata.hashtags || []).join(' ')}\n`,
      `TAGS (Comma-separated for YouTube Studio):\n${(metadata.tags || []).join(', ')}\n`,
      `PINNED COMMENT:\n${metadata.pinnedComment || ''}\n`,
      `CATEGORY: ${metadata.categoryLabel || 'Film & Animation'} (ID: ${metadata.categoryId || '1'})`,
      `LANGUAGE: ${metadata.language || 'en'}`,
      `MADE FOR KIDS: ${metadata.madeForKids ? 'Yes' : 'No'}`
    ].join('\n');
    fs.writeFileSync(path.join(dir, 'youtube-metadata.txt'), txt, 'utf-8');
  }

  res.json({
    ok: true,
    thumbnailUrl: `/outputs/${safeId}/thumbnail.png`,
    srtUrl: `/outputs/${safeId}/subtitles.srt`,
    metadataTxtUrl: `/outputs/${safeId}/youtube-metadata.txt`
  });
});

// YouTube OAuth & Upload APIs (100% Free YouTube Data API v3)
app.get('/api/youtube/status', (_req, res) => {
  const cfg = loadYouTubeConfig();
  res.json({
    configured: Boolean(cfg.clientId && cfg.clientSecret),
    connected: Boolean(cfg.tokens),
    channelTitle: cfg.channelTitle || null,
    clientIdPreview: cfg.clientId ? `${cfg.clientId.slice(0, 12)}...` : '',
    redirectUri: 'http://localhost:3456/api/youtube/oauth2callback'
  });
});

app.post('/api/youtube/config', (req, res) => {
  const { clientId, clientSecret } = req.body || {};
  if (!clientId || !clientSecret) {
    return res.status(400).json({ error: 'Client ID and Client Secret are required.' });
  }
  saveYouTubeConfig({ clientId: clientId.trim(), clientSecret: clientSecret.trim() });
  res.json({ ok: true });
});

app.get('/api/youtube/auth-url', (_req, res) => {
  try {
    const url = getAuthUrl();
    res.json({ url });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

app.get('/api/youtube/oauth2callback', async (req, res) => {
  const code = req.query.code;
  if (!code) {
    return res.status(400).send('Missing OAuth code. Please try connecting again.');
  }
  try {
    const { channelTitle } = await handleOAuthCallback(String(code), String(req.query.state || ''));
    const safeChannelTitle = String(channelTitle || 'YouTube channel')
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
    const channelTitleJson = JSON.stringify(channelTitle || 'YouTube channel')
      .replace(/</g, '\\u003c').replace(/>/g, '\\u003e')
      .replace(/&/g, '\\u0026').replace(/\u2028/g, '\\u2028').replace(/\u2029/g, '\\u2029');
    res.send(`
      <html>
        <body style="font-family:sans-serif;background:#090B12;color:#fff;display:flex;align-items:center;justify-content:center;height:100vh;text-align:center;">
          <div style="background:#141827;padding:32px 44px;border-radius:18px;border:1px solid #2e3454;">
            <h2 style="color:#4ECDC4;margin-top:0;">YouTube Connected!</h2>
            <p>Signed in to channel: <strong>${safeChannelTitle}</strong></p>
            <p style="color:#94a3b8;font-size:14px;">You can close this window and return to ToonForge Studio.</p>
            <script>
              if (window.opener) {
                window.opener.postMessage({ type: 'TOONFORGE_YT_CONNECTED', channelTitle: ${channelTitleJson} }, window.location.origin);
              }
              setTimeout(() => window.close(), 1800);
            </script>
          </div>
        </body>
      </html>
    `);
  } catch (err) {
    res.status(500).send(`OAuth error: ${err.message}`);
  }
});

app.post('/api/youtube/disconnect', (_req, res) => {
  disconnectYouTube();
  res.json({ ok: true });
});

app.post('/api/youtube/upload', async (req, res) => {
  const { renderId, metadata } = req.body || {};
  if (!renderId) {
    return res.status(400).json({ error: 'renderId is required.' });
  }
  const safeId = String(renderId).replace(/[^a-zA-Z0-9_-]/g, '');
  const dir = path.join(OUTPUTS_DIR, safeId);
  const videoPath = path.join(dir, 'video.mp4');
  const thumbnailPath = path.join(dir, 'thumbnail.png');
  const srtPath = path.join(dir, 'subtitles.srt');

  try {
    const result = await uploadVideoToYouTube({
      videoPath,
      thumbnailPath,
      srtPath,
      metadata: metadata || {}
    });
    res.json({ ok: true, ...result });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ==================== ANTI-REPEAT HISTORY & FREE AI SCRIPT WRITER ====================
app.get('/api/history', (_req, res) => {
  res.json({
    entries: loadHistory().entries,
    antiRepeat: getAntiRepeatContext()
  });
});

app.post('/api/history/clear', (_req, res) => {
  clearHistory();
  res.json({ ok: true });
});

app.post('/api/ai/generate-unique', async (req, res) => {
  try {
    const enginePath = path.resolve(process.cwd(), 'server', 'dist-engine.mjs');
    const engine = await import(`file:///${enginePath.replace(/\\/g, '/')}?v=${fs.statSync(enginePath).mtimeMs}`);
    const cfg = loadAutopilotConfig();
    const antiRepeat = getAntiRepeatContext();
    const body = req.body || {};

    const baseProject = engine.generateUniqueDailyProject({
      usedTopicIds: antiRepeat.usedTopicIds,
      lastArtStyle: antiRepeat.lastArtStyle,
      lastPlotArchetype: antiRepeat.lastPlotArchetype,
      lastLeadCharacter: antiRepeat.lastLeadCharacter,
      lastMusicMood: antiRepeat.lastMusicMood,
      customTopicTitle: body.customTopicTitle || '',
      preferredNiche: body.preferredNiche || 'any',
      brand: body.brand || cfg.brand,
      episodeNumber: antiRepeat.episodeCount + 1
    });

    const { project, scriptSource } = await enhanceProjectWithFreeAI({
      project: baseProject,
      aiProvider: body.aiProvider || cfg.aiProvider || 'offline',
      geminiApiKey: body.geminiApiKey || cfg.geminiApiKey || '',
      geminiModel: body.geminiModel || cfg.geminiModel || 'gemini-3.5-flash-lite',
      ollamaUrl: body.ollamaUrl || cfg.ollamaUrl || 'http://localhost:11434',
      ollamaModel: body.ollamaModel || cfg.ollamaModel || 'llama3.2',
      generateYouTubeSEO: engine.generateYouTubeSEO
    });

    res.json({ ok: true, project, scriptSource });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ==================== REAL 3D PIXAR AI CINEMA ENGINE (FLUX + WAN 2.2 / LTX-VIDEO — 100% FREE!) ====================
let pixarRenderRuntime = {
  running: false,
  stage: 'idle',
  percent: 0,
  message: '',
  error: null,
  result: null
};

app.post('/api/pixar/generate-scene', async (req, res) => {
  try {
    const { scene, project, enableAiVideo = true, forceRefresh = false, hfToken } = req.body || {};
    if (!scene) return res.status(400).json({ error: 'scene is required' });
    const cfg = loadAutopilotConfig();
    const result = await generatePixarAssetsForScene({
      scene,
      project: project || {},
      seed: ((project?.musicSeed || Date.now()) + Math.floor(Math.random() * 9999)) >>> 0,
      enableAiVideo: Boolean(enableAiVideo),
      hfToken: hfToken || cfg.hfToken || '',
      geminiApiKey: cfg.geminiApiKey || '',
      forceRefresh: Boolean(forceRefresh)
    });
    res.json({ ok: true, ...result });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/pixar/render-status', (_req, res) => {
  res.json(pixarRenderRuntime);
});

app.post('/api/pixar/render-master', (req, res) => {
  if (pixarRenderRuntime.running) {
    return res.status(409).json({ error: 'A Pixar 3D AI render is already in progress.' });
  }
  const { project, resolution = '720p', durationMode = 'full', enableAiVideo = true, hfToken } = req.body || {};
  if (!project) return res.status(400).json({ error: 'project is required' });

  const cfg = loadAutopilotConfig();
  const width = resolution === '1080p' ? 1920 : 1280;
  const height = resolution === '1080p' ? 1080 : 720;
  const totalDur = (project.scenes || []).reduce((acc, s) => acc + s.duration, 0);
  const durationSeconds = durationMode === 'sample' ? Math.min(20, totalDur) : totalDur;

  pixarRenderRuntime = {
    running: true,
    stage: 'starting',
    percent: 2,
    message: 'Starting Real 3D Pixar AI Cinema renderer (FLUX + Wan 2.2)...',
    error: null,
    result: null
  };

  renderPixarCinemaMaster({
    project,
    width,
    height,
    fps: 24,
    durationSeconds,
    enableAiVideo: Boolean(enableAiVideo),
    hfToken: hfToken || cfg.hfToken || '',
    geminiApiKey: cfg.geminiApiKey || '',
    onProgress: (p) => {
      pixarRenderRuntime = {
        ...pixarRenderRuntime,
        stage: p.stage,
        percent: p.percent,
        message: p.message
      };
    }
  })
    .then((result) => {
      try {
        recordEpisode({
          topicId: project.topicId,
          title: project.title,
          niche: project.niche,
          artStyle: 'pixar-3d-ai-cinema',
          plotArchetype: project.plotArchetype || 'pixar-cinema',
          leadCharacter: project.scenes?.[1]?.leadCharacter || 'kiki-bunny',
          sideCharacter: project.scenes?.[1]?.sideCharacter || 'milo-fox',
          musicMood: project.musicMood,
          musicSeed: project.musicSeed || 1,
          scriptSource: enableAiVideo ? 'Real 3D Pixar AI Video (FLUX + Wan 2.2)' : 'Real 3D Pixar AI CGI (FLUX)',
          renderId: result.renderId,
          videoUrl: result.videoUrl,
          thumbnailUrl: result.thumbnailUrl,
          trigger: 'manual-pixar-ai'
        });
      } catch {}
      pixarRenderRuntime = {
        running: false,
        stage: 'complete',
        percent: 100,
        message: `Master Real 3D Pixar Video Ready (${result.sizeMb} MB)!`,
        error: null,
        result
      };
    })
    .catch((err) => {
      pixarRenderRuntime = {
        running: false,
        stage: 'error',
        percent: 0,
        message: 'Pixar 3D AI render failed',
        error: err.message,
        result: null
      };
    });

  res.json({ ok: true, started: true });
});

// ==================== DAILY YOUTUBE AUTOPILOT SCHEDULER ====================
app.get('/api/autopilot/status', (_req, res) => {
  res.json(getAutopilotState());
});

app.post('/api/autopilot/config', (req, res) => {
  const next = saveAutopilotConfig(req.body || {});
  res.json({ ok: true, config: next });
});

app.post('/api/autopilot/run-now', (req, res) => {
  const { durationMode } = req.body || {};
  const state = getAutopilotState();
  if (state.runtime.running) {
    return res.status(409).json({ error: 'Autopilot is already rendering an episode.' });
  }
  // Run asynchronously so UI can poll live progress cleanly
  runAutopilotCycle({ trigger: 'manual-autopilot', overrideDurationMode: durationMode }).catch((err) => {
    console.error('[ToonForge Autopilot] Manual run error:', err.message);
  });
  res.json({ ok: true, started: true });
});

const server = http.createServer(app);
const wss = new WebSocketServer({ server, path: '/ws/render' });

wss.on('connection', (ws) => {
  let ffmpegProc = null;
  let renderDir = null;
  let renderId = null;
  let framesReceived = 0;
  let expectedFrames = 0;
  let finishing = false;

  const sendJson = (payload) => {
    if (ws.readyState === ws.OPEN) {
      ws.send(JSON.stringify(payload));
    }
  };

  ws.on('message', async (data, isBinary) => {
    // Binary message = JPEG video frame piped straight to FFmpeg!
    if (isBinary) {
      if (!ffmpegProc || !ffmpegProc.stdin.writable) return;
      framesReceived++;
      const ok = ffmpegProc.stdin.write(data);
      if (!ok) {
        await new Promise((r) => ffmpegProc.stdin.once('drain', r));
      }
      // Send lightweight ACK so client streams at optimal speed without overflowing RAM
      if (framesReceived % 12 === 0 || framesReceived === expectedFrames) {
        sendJson({
          type: 'frame-ack',
          framesReceived,
          expectedFrames,
          percent: Math.min(99, Math.round((framesReceived / Math.max(1, expectedFrames)) * 100))
        });
      }
      return;
    }

    // Text JSON control messages
    let msg;
    try {
      msg = JSON.parse(data.toString());
    } catch {
      return;
    }

    if (msg.type === 'start') {
      try {
        const { project, fps = 24, durationSeconds, thumbnailDataUrl, srtContent } = msg;
        renderId = `toon_${Date.now()}`;
        renderDir = path.join(OUTPUTS_DIR, renderId);
        fs.mkdirSync(renderDir, { recursive: true });

        const scenes = project.scenes || [];
        const totalDuration = durationSeconds || scenes.reduce((acc, s) => acc + s.duration, 0);
        expectedFrames = Math.ceil(totalDuration * fps);

        // Save thumbnail, SRT, and YouTube metadata right away
        if (thumbnailDataUrl && thumbnailDataUrl.startsWith('data:image/png;base64,')) {
          fs.writeFileSync(
            path.join(renderDir, 'thumbnail.png'),
            Buffer.from(thumbnailDataUrl.replace(/^data:image\/png;base64,/, ''), 'base64')
          );
        }
        if (srtContent) {
          fs.writeFileSync(path.join(renderDir, 'subtitles.srt'), srtContent, 'utf-8');
        }
        if (project.seo) {
          fs.writeFileSync(
            path.join(renderDir, 'youtube-metadata.json'),
            JSON.stringify(project.seo, null, 2),
            'utf-8'
          );
          const txt = [
            `TITLE:\n${project.seo.title}\n`,
            `ALTERNATIVE TITLES:\n${(project.seo.altTitles || []).map((t) => `- ${t}`).join('\n')}\n`,
            `DESCRIPTION:\n${project.seo.description}\n`,
            `HASHTAGS:\n${(project.seo.hashtags || []).join(' ')}\n`,
            `TAGS:\n${(project.seo.tags || []).join(', ')}\n`,
            `PINNED COMMENT:\n${project.seo.pinnedComment}\n`
          ].join('\n');
          fs.writeFileSync(path.join(renderDir, 'youtube-metadata.txt'), txt, 'utf-8');
        }

        // Trim scenes list if rendering a quick preview duration
        let cursor = 0;
        const activeScenes = [];
        for (const s of scenes) {
          if (cursor >= totalDuration) break;
          const dur = Math.min(s.duration, totalDuration - cursor);
          activeScenes.push({ ...s, duration: dur });
          cursor += dur;
        }

        // 1. Synthesize 100% Free Royalty-Free Background Music + Cartoon SFX
        sendJson({
          type: 'status',
          stage: 'music',
          percent: 10,
          message: 'Composing 100% copyright-free cartoon score & SFX...'
        });

        let cueCursor = 0;
        const sceneCues = activeScenes.map((s) => {
          const item = { startSec: cueCursor, sfxCue: s.sfxCue || 'none' };
          cueCursor += s.duration;
          return item;
        });

        const musicWavPath = path.join(renderDir, 'music_sfx.wav');
        generateProceduralMusicAndSfxWav({
          outputPath: musicWavPath,
          durationSeconds: totalDuration,
          mood: project.musicMood || 'whimsical-marimba',
          musicSeed: project.musicSeed || Date.now(),
          sceneCues
        });

        // 2. Generate 100% Free International English Voiceover Track
        sendJson({
          type: 'status',
          stage: 'tts',
          percent: 20,
          message: 'Generating natural English cartoon voiceovers...'
        });

        const { masterVoicePath, usedEngine } = await generateFullVoiceoverTrack({
          scenes: activeScenes,
          workDir: renderDir,
          voicePreset: project.voicePreset || 'duet-dynamic',
          onProgress: (p) => {
            sendJson({
              type: 'status',
              stage: 'tts',
              percent: 20 + Math.round(p.percent * 0.5),
              message: p.message
            });
          }
        });

        // 3. Mix Voiceover + Sidechain-Ducked Music + SFX
        sendJson({
          type: 'status',
          stage: 'mix',
          percent: 75,
          message: `Mastering stereo YouTube audio (${usedEngine})...`
        });

        const mixedAudioPath = path.join(renderDir, 'audio_master.wav');
        await mixVoiceAndMusic({
          voiceWavPath: masterVoicePath,
          musicWavPath,
          outputWavPath: mixedAudioPath,
          totalDurationSec: totalDuration
        });

        // 4. Spawn FFmpeg YouTube Master H.264 MP4 Encoder waiting for JPEG stream
        const outMp4 = path.join(renderDir, 'video.mp4');
        let ffStderr = '';
        ffmpegProc = spawn(
          'ffmpeg',
          [
            '-y',
            '-f',
            'image2pipe',
            '-vcodec',
            'mjpeg',
            '-framerate',
            String(fps),
            '-i',
            'pipe:0',
            '-i',
            mixedAudioPath,
            '-c:v',
            'libx264',
            '-preset',
            'veryfast',
            '-crf',
            '21',
            '-pix_fmt',
            'yuv420p',
            '-c:a',
            'aac',
            '-b:a',
            '192k',
            '-shortest',
            '-movflags',
            '+faststart',
            outMp4
          ],
          { windowsHide: true }
        );

        ffmpegProc.stderr.on('data', (d) => {
          ffStderr += d.toString();
        });

        ffmpegProc.on('close', (code) => {
          if (code === 0 && fs.existsSync(outMp4)) {
            const sizeMb = +(fs.statSync(outMp4).size / (1024 * 1024)).toFixed(2);
            try {
              recordEpisode({
                topicId: project.topicId,
                title: project.title,
                niche: project.niche,
                artStyle: project.artStyle,
                plotArchetype: project.plotArchetype,
                leadCharacter: project.scenes?.[1]?.leadCharacter || 'milo-fox',
                sideCharacter: project.scenes?.[1]?.sideCharacter || 'pip-robot',
                musicMood: project.musicMood,
                musicSeed: project.musicSeed || 1,
                scriptSource: 'Manual Studio Render',
                renderId,
                videoUrl: `/outputs/${renderId}/video.mp4`,
                thumbnailUrl: `/outputs/${renderId}/thumbnail.png`,
                trigger: 'manual'
              });
            } catch {}
            sendJson({
              type: 'complete',
              renderId,
              sizeMb,
              usedEngine,
              videoUrl: `/outputs/${renderId}/video.mp4`,
              thumbnailUrl: `/outputs/${renderId}/thumbnail.png`,
              srtUrl: `/outputs/${renderId}/subtitles.srt`,
              metadataTxtUrl: `/outputs/${renderId}/youtube-metadata.txt`
            });
          } else if (!finishing) {
            sendJson({
              type: 'error',
              message: `FFmpeg failed (code ${code}): ${ffStderr.slice(-300)}`
            });
          }
        });

        sendJson({
          type: 'ready-for-frames',
          renderId,
          expectedFrames,
          usedEngine
        });
      } catch (err) {
        sendJson({ type: 'error', message: err.message || 'Render preparation failed.' });
      }
    } else if (msg.type === 'finish') {
      if (ffmpegProc && ffmpegProc.stdin.writable) {
        sendJson({
          type: 'status',
          stage: 'finalizing',
          percent: 99,
          message: 'Finalizing YouTube-ready H.264 MP4 container...'
        });
        ffmpegProc.stdin.end();
      }
    } else if (msg.type === 'cancel') {
      finishing = true;
      if (ffmpegProc) {
        ffmpegProc.kill('SIGKILL');
      }
    }
  });

  ws.on('close', () => {
    if (ffmpegProc && !ffmpegProc.killed && framesReceived < expectedFrames) {
      finishing = true;
      ffmpegProc.kill('SIGKILL');
    }
  });
});

startDailyAutopilotScheduler();

server.listen(PORT, HOST, () => {
  console.log(`ToonForge Studio Server running at http://${HOST}:${PORT}`);
  if (HOST !== '127.0.0.1' && HOST !== 'localhost' && HOST !== '::1') {
    console.warn('[Security] Remote binding enabled. Put this service behind an authenticated HTTPS reverse proxy before exposing it to the internet.');
  }
});
