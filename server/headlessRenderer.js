import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { createCanvas, loadImage } from '@napi-rs/canvas';
import { generateProceduralMusicAndSfxWav } from './audioSynth.js';
import { generateFullVoiceoverTrack, mixVoiceAndMusic } from './ttsService.js';

const OUTPUTS_DIR = path.resolve(process.cwd(), 'outputs');

async function loadSharedEngine() {
  const enginePath = path.resolve(process.cwd(), 'server', 'dist-engine.mjs');
  if (!fs.existsSync(enginePath)) {
    throw new Error('Headless engine bundle missing. Run `npm run build` first.');
  }
  const url = `file:///${enginePath.replace(/\\/g, '/')}?v=${fs.statSync(enginePath).mtimeMs}`;
  return import(url);
}

export async function renderProjectHeadless({
  project,
  width = 1280,
  height = 720,
  fps = 24,
  durationSeconds,
  onProgress
}) {
  const engine = await loadSharedEngine();
  const renderId = `auto_${Date.now()}`;
  const renderDir = path.join(OUTPUTS_DIR, renderId);
  fs.mkdirSync(renderDir, { recursive: true });

  const scenes = project.scenes || [];
  const fullDur = scenes.reduce((acc, s) => acc + s.duration, 0);
  const totalDuration = durationSeconds ? Math.min(durationSeconds, fullDur) : fullDur;
  const totalFrames = Math.ceil(totalDuration * fps);

  // Load custom uploaded top-left logo image if provided
  let logoImg = null;
  if (project.brand?.logoDataUrl && project.brand.logoDataUrl.startsWith('data:image/')) {
    try {
      const b64 = project.brand.logoDataUrl.split(',')[1];
      logoImg = await loadImage(Buffer.from(b64, 'base64'));
      // Normalize properties expected by shared browser/node renderer
      logoImg.complete = true;
      logoImg.naturalWidth = logoImg.width;
    } catch {
      logoImg = null;
    }
  }

  // 1. Render High-CTR 1280x720 YouTube Thumbnail PNG
  onProgress?.({ stage: 'thumbnail', percent: 5, message: 'Rendering 1280x720 YouTube thumbnail...' });
  const thumbCanvas = createCanvas(1280, 720);
  const thumbCtx = thumbCanvas.getContext('2d');
  engine.renderYouTubeThumbnail(thumbCtx, project, 1280, 720, logoImg);
  const thumbPath = path.join(renderDir, 'thumbnail.png');
  fs.writeFileSync(thumbPath, thumbCanvas.toBuffer('image/png'));

  // 2. Write English .SRT Subtitles & Full YouTube SEO Pack
  const srtPath = path.join(renderDir, 'subtitles.srt');
  const srtContent = engine.generateSrtSubtitles(project);
  fs.writeFileSync(srtPath, srtContent, 'utf-8');

  const seo = project.seo || engine.generateYouTubeSEO(project);
  fs.writeFileSync(path.join(renderDir, 'youtube-metadata.json'), JSON.stringify(seo, null, 2), 'utf-8');
  const txt = [
    `TITLE:\n${seo.title}\n`,
    `ALTERNATIVE TITLES:\n${(seo.altTitles || []).map((t) => `- ${t}`).join('\n')}\n`,
    `DESCRIPTION:\n${seo.description}\n`,
    `HASHTAGS:\n${(seo.hashtags || []).join(' ')}\n`,
    `TAGS:\n${(seo.tags || []).join(', ')}\n`,
    `PINNED COMMENT:\n${seo.pinnedComment}\n`
  ].join('\n');
  fs.writeFileSync(path.join(renderDir, 'youtube-metadata.txt'), txt, 'utf-8');

  // Slice active scenes for durationSeconds (supports both Full 5:00 and 20s test)
  let cursor = 0;
  const activeScenes = [];
  for (const s of scenes) {
    if (cursor >= totalDuration) break;
    const dur = Math.min(s.duration, totalDuration - cursor);
    activeScenes.push({ ...s, duration: dur });
    cursor += dur;
  }

  // 3. Compose Unique Seeded Royalty-Free Music + SFX
  onProgress?.({ stage: 'music', percent: 12, message: 'Synthesizing unique episode score & cartoon SFX...' });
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
    mood: project.musicMood || 'cosmic-wonder',
    musicSeed: project.musicSeed || Date.now(),
    sceneCues
  });

  // 4. Synthesize Free International English Voiceover
  onProgress?.({ stage: 'tts', percent: 22, message: 'Generating free English voiceovers...' });
  const { masterVoicePath, usedEngine } = await generateFullVoiceoverTrack({
    scenes: activeScenes,
    workDir: renderDir,
    voicePreset: project.voicePreset || 'duet-dynamic',
    onProgress: (p) => {
      onProgress?.({
        stage: 'tts',
        percent: 22 + Math.round(p.percent * 0.25),
        message: p.message
      });
    }
  });

  // 5. Mix Voice + Sidechain-Ducked Music
  onProgress?.({ stage: 'mix', percent: 50, message: 'Mastering stereo YouTube audio mix...' });
  const mixedAudioPath = path.join(renderDir, 'audio_master.wav');
  await mixVoiceAndMusic({
    voiceWavPath: masterVoicePath,
    musicWavPath,
    outputWavPath: mixedAudioPath,
    totalDurationSec: totalDuration
  });

  // 6. Stream Headless Skia Canvas Frames directly into FFmpeg H.264 MP4 Encoder
  const outMp4 = path.join(renderDir, 'video.mp4');
  const frameCanvas = createCanvas(width, height);
  const frameCtx = frameCanvas.getContext('2d');

  let ffStderr = '';
  const ffmpegProc = spawn(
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

  const ffDone = new Promise((resolve, reject) => {
    ffmpegProc.on('error', reject);
    ffmpegProc.on('close', (code) => {
      if (code === 0 && fs.existsSync(outMp4)) resolve();
      else reject(new Error(`FFmpeg headless failed (${code}): ${ffStderr.slice(-300)}`));
    });
  });

  for (let f = 0; f < totalFrames; f++) {
    const t = f / fps;
    engine.renderFrameAtTime(frameCtx, project, t, width, height, logoImg);
    const jpegBuf = frameCanvas.toBuffer('image/jpeg', 86);
    const ok = ffmpegProc.stdin.write(jpegBuf);
    if (!ok) {
      await new Promise((r) => ffmpegProc.stdin.once('drain', r));
    }
    if (f % 24 === 0 || f === totalFrames - 1) {
      const pct = 52 + Math.round(((f + 1) / totalFrames) * 46);
      onProgress?.({
        stage: 'encoding',
        percent: Math.min(98, pct),
        message: `Headless rendering frame ${f + 1}/${totalFrames} (${width}x${height})`
      });
      // Yield event loop so HTTP API stays responsive while rendering
      await new Promise((r) => setImmediate(r));
    }
  }

  ffmpegProc.stdin.end();
  await ffDone;

  const sizeMb = +(fs.statSync(outMp4).size / (1024 * 1024)).toFixed(2);
  onProgress?.({ stage: 'done', percent: 100, message: `Headless MP4 mastered (${sizeMb} MB)` });

  return {
    renderId,
    renderDir,
    videoPath: outMp4,
    thumbnailPath: thumbPath,
    srtPath,
    sizeMb,
    usedEngine,
    videoUrl: `/outputs/${renderId}/video.mp4`,
    thumbnailUrl: `/outputs/${renderId}/thumbnail.png`,
    srtUrl: `/outputs/${renderId}/subtitles.srt`,
    metadataTxtUrl: `/outputs/${renderId}/youtube-metadata.txt`
  };
}
