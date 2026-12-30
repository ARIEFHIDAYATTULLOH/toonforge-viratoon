import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { chromium } from 'playwright-core';
import { createCanvas, loadImage, GlobalFonts } from '@napi-rs/canvas';
import { generateProceduralMusicAndSfxWav } from './audioSynth.js';
import { generateFullVoiceoverTrack, mixVoiceAndMusic } from './ttsService.js';
import { generatePixarThumbnailImage } from './pixarAiService.js';
import { renderShortsOverlayPng, sliceSubtitlesForShort } from './shortsGenerator.js';

const OUTPUTS_DIR = path.resolve(process.cwd(), 'outputs');

// Register crisp bold fonts on Linux Cloud (Ubuntu GitHub Actions) for thumbnails & overlays
const LINUX_FONTS = [
  '/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf',
  '/usr/share/fonts/truetype/liberation/LiberationSans-Bold.ttf',
  '/usr/share/fonts/truetype/noto/NotoSans-Bold.ttf'
];
for (const fp of LINUX_FONTS) {
  if (fs.existsSync(fp)) {
    try {
      GlobalFonts.registerFromPath(fp, 'Fredoka');
      GlobalFonts.registerFromPath(fp, 'Plus Jakarta Sans');
      break;
    } catch {}
  }
}

function findBrowserExecutable() {
  const candidates =
    process.platform === 'win32'
      ? [
          process.env.CHROME_PATH,
          'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
          'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
          'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
          'C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe'
        ]
      : [
          process.env.CHROME_PATH,
          '/usr/bin/google-chrome',
          '/usr/bin/google-chrome-stable',
          '/usr/bin/chromium',
          '/usr/bin/chromium-browser'
        ];
  for (const p of candidates) {
    if (p && fs.existsSync(p)) return p;
  }
  return undefined;
}

// Extract real per-frame 0..1 vocal loudness envelope directly from 44.1kHz stereo 16-bit PCM WAV!
export function extractLipSyncEnvelopeFromWav(wavPath, fps = 24, totalDurationSec = 300) {
  const totalFrames = Math.ceil(totalDurationSec * fps);
  if (!wavPath || !fs.existsSync(wavPath)) {
    return new Array(totalFrames).fill(0.3);
  }
  const buf = fs.readFileSync(wavPath);
  // Locate 'data' chunk in WAV header
  let dataOffset = 44;
  let sampleRate = 44100;
  let channels = 2;
  if (buf.length > 44) {
    channels = buf.readUInt16LE(22) || 2;
    sampleRate = buf.readUInt32LE(24) || 44100;
    for (let off = 12; off < Math.min(buf.length - 8, 512); off++) {
      if (buf.toString('ascii', off, off + 4) === 'data') {
        dataOffset = off + 8;
        break;
      }
    }
  }

  const bytesPerSampleFrame = channels * 2; // 16-bit PCM
  const samplesPerVideoFrame = Math.max(1, Math.floor(sampleRate / fps));
  const envelope = new Array(totalFrames).fill(0);

  for (let f = 0; f < totalFrames; f++) {
    const startByte = dataOffset + f * samplesPerVideoFrame * bytesPerSampleFrame;
    if (startByte + bytesPerSampleFrame >= buf.length) break;
    // Sample every 8th audio sample for blazing speed (<50ms for full 5 min!)
    const step = 8 * bytesPerSampleFrame;
    const endByte = Math.min(buf.length - 2, startByte + samplesPerVideoFrame * bytesPerSampleFrame);
    let sumSq = 0;
    let count = 0;
    for (let pos = startByte; pos < endByte; pos += step) {
      const s = buf.readInt16LE(pos) / 32768;
      sumSq += s * s;
      count++;
    }
    const rms = count > 0 ? Math.sqrt(sumSq / count) : 0;
    // Map conversational speech RMS (0.015 .. 0.22) cleanly into 0..1 mouth opening!
    envelope[f] = +Math.max(0, Math.min(1, (rms - 0.012) * 5.8)).toFixed(3);
  }

  // Smooth gently across 3 frames so 3D mouth movement looks fluid and organic (never jittery!)
  const smoothed = new Array(totalFrames).fill(0);
  for (let f = 0; f < totalFrames; f++) {
    const prev = f > 0 ? envelope[f - 1] : envelope[f];
    const next = f + 1 < totalFrames ? envelope[f + 1] : envelope[f];
    smoothed[f] = +(prev * 0.25 + envelope[f] * 0.5 + next * 0.25).toFixed(3);
  }
  return smoothed;
}

function runFfmpeg(args, timeoutMs = 240000) {
  return new Promise((resolve, reject) => {
    const child = spawn('ffmpeg', args, { windowsHide: true });
    let stderr = '';
    const timer = setTimeout(() => {
      child.kill();
      reject(new Error('FFmpeg timed out'));
    }, timeoutMs);
    child.stderr.on('data', (d) => {
      stderr += d.toString();
    });
    child.on('error', (err) => {
      clearTimeout(timer);
      reject(err);
    });
    child.on('close', (code) => {
      clearTimeout(timer);
      if (code === 0) resolve();
      else reject(new Error(`FFmpeg exited ${code}: ${stderr.slice(-450)}`));
    });
  });
}

async function loadSharedEngine() {
  const enginePath = path.resolve(process.cwd(), 'server', 'dist-engine.mjs');
  const url = `file:///${enginePath.replace(/\\/g, '/')}?v=${fs.statSync(enginePath).mtimeMs}`;
  return import(url);
}

async function launchWebGlBrowser(forceSwiftShader = false) {
  const executablePath = findBrowserExecutable();
  const isLinux = process.platform !== 'win32' || forceSwiftShader;
  const args = [
    '--no-sandbox',
    '--disable-setuid-sandbox',
    '--disable-dev-shm-usage',
    '--enable-webgl',
    '--ignore-gpu-blocklist'
  ];
  if (isLinux) {
    args.push('--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader');
  }
  return chromium.launch({
    headless: true,
    executablePath,
    args
  });
}

async function pipe3DFramesToMp4({
  browser,
  bundleCode,
  width,
  height,
  fps,
  fastCpuMode = false,
  startTime,
  durationSec,
  project,
  lipSyncFrames,
  draw2dOverlay,
  outVideoOnlyPath,
  onFrameProgress
}) {
  const page = await browser.newPage({ viewport: { width, height } });
  await page.setContent(`<!doctype html><html><body style="margin:0;overflow:hidden;background:#000"></body></html>`);
  await page.addScriptTag({ content: bundleCode });

  await page.evaluate(
    async (initCfg) => {
      await window.ToonForge3D.init(initCfg);
    },
    {
      width,
      height,
      fps,
      fastCpuMode,
      project: {
        title: project.title,
        subtitle: project.subtitle,
        scenes: project.scenes
      },
      fullProject: draw2dOverlay ? project : null,
      logoDataUrl: draw2dOverlay ? project.brand?.logoDataUrl || null : null,
      draw2dOverlay,
      lipSyncFrames
    }
  );

  const totalFrames = Math.max(15, Math.ceil(durationSec * fps));
  let ffErr = '';
  const ffProc = spawn(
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
      '-c:v',
      'libx264',
      '-preset',
      'ultrafast',
      '-crf',
      '21',
      '-pix_fmt',
      'yuv420p',
      '-t',
      durationSec.toFixed(3),
      outVideoOnlyPath
    ],
    { windowsHide: true }
  );
  ffProc.stderr.on('data', (d) => {
    ffErr += d.toString();
  });
  const ffDone = new Promise((resolve, reject) => {
    ffProc.on('error', reject);
    ffProc.on('close', (code) => {
      if (code === 0) resolve();
      else reject(new Error(`FFmpeg 3D pipe exited ${code}: ${ffErr.slice(-400)}`));
    });
  });

  // Render in smooth batches of 15 frames (minimizes Playwright IPC overhead!)
  const batchSize = 15;
  for (let f = 0; f < totalFrames; f += batchSize) {
    const times = [];
    const endF = Math.min(totalFrames, f + batchSize);
    for (let k = f; k < endF; k++) {
      times.push(+(startTime + k / fps).toFixed(4));
    }
    const b64List = await page.evaluate((ts) => window.ToonForge3D.renderBatchBase64(ts, 0.80), times);
    for (const b64 of b64List) {
      const buf = Buffer.from(b64, 'base64');
      const ok = ffProc.stdin.write(buf);
      if (!ok) {
        await new Promise((r) => ffProc.stdin.once('drain', r));
      }
    }
    if (f % 90 === 0 || endF === totalFrames) {
      onFrameProgress?.(endF, totalFrames);
    }
  }

  ffProc.stdin.end();
  await ffDone;
  await page.close();
}

// Render long 5-minute video across N parallel browser instances so ALL 4 Cloud CPU cores work simultaneously (~4x faster!)
async function renderParallel3DChunks({
  workers = 4,
  bundleCode,
  width,
  height,
  fps,
  fastCpuMode,
  forceSwiftShader = false,
  totalDuration,
  project,
  lipSyncFrames,
  renderDir,
  outVideoOnlyPath,
  onProgress
}) {
  const actualWorkers = totalDuration >= 40 ? Math.min(workers, 4) : 1;
  const chunkDur = totalDuration / actualWorkers;
  const chunkPaths = [];
  const progressPerWorker = new Array(actualWorkers).fill(0);
  const totalFramesAll = Math.ceil(totalDuration * fps);

  const workerJobs = [];
  for (let w = 0; w < actualWorkers; w++) {
    const startSec = +(w * chunkDur).toFixed(3);
    const durSec = +(w === actualWorkers - 1 ? totalDuration - startSec : chunkDur).toFixed(3);
    const chunkPath = path.join(renderDir, `chunk_3d_${w}.mp4`);
    chunkPaths.push(chunkPath);

    workerJobs.push(
      (async () => {
        const br = await launchWebGlBrowser(forceSwiftShader);
        try {
          await pipe3DFramesToMp4({
            browser: br,
            bundleCode,
            width,
            height,
            fps,
            fastCpuMode,
            startTime: startSec,
            durationSec: durSec,
            project,
            lipSyncFrames,
            draw2dOverlay: true,
            outVideoOnlyPath: chunkPath,
            onFrameProgress: (done) => {
              progressPerWorker[w] = done;
              const sumDone = progressPerWorker.reduce((a, b) => a + b, 0);
              onProgress?.(Math.min(totalFramesAll, sumDone), totalFramesAll);
            }
          });
        } finally {
          await br.close();
        }
      })()
    );
  }

  await Promise.all(workerJobs);

  if (chunkPaths.length === 1) {
    fs.renameSync(chunkPaths[0], outVideoOnlyPath);
    return;
  }

  const concatTxt = path.join(renderDir, 'chunks_3d.txt');
  fs.writeFileSync(concatTxt, chunkPaths.map((p) => `file '${path.basename(p)}'`).join('\n'));
  await runFfmpeg([
    '-y',
    '-f',
    'concat',
    '-safe',
    '0',
    '-i',
    concatTxt,
    '-c',
    'copy',
    outVideoOnlyPath
  ]);
}

export async function renderRigged3DCartoonMaster({
  project,
  width = 1280,
  height = 720,
  fps,
  durationSeconds,
  generateShort = true,
  forceSwiftShader = false,
  hfToken = '',
  cfAccountId = '',
  cfApiToken = '',
  onProgress
}) {
  // Automatically engage fast 4-core CPU SwiftShader optimization on GitHub Actions Linux (~10x faster!)
  const isCloudCpu = process.platform !== 'win32' || forceSwiftShader || Boolean(process.env.GITHUB_ACTIONS);
  const renderFps = fps || (isCloudCpu ? 15 : 24);
  const fastCpuMode = isCloudCpu;
  const engine = await loadSharedEngine();
  const bundlePath = path.resolve(process.cwd(), 'server', 'dist-3d-bundle.js');
  if (!fs.existsSync(bundlePath)) {
    throw new Error('Missing server/dist-3d-bundle.js. Run `npm run build:engine` first.');
  }
  const bundleCode = fs.readFileSync(bundlePath, 'utf-8');

  const renderId = `rig3d_${Date.now()}`;
  const renderDir = path.join(OUTPUTS_DIR, renderId);
  fs.mkdirSync(renderDir, { recursive: true });

  const scenes = project.scenes || [];
  const fullDur = scenes.reduce((acc, s) => acc + s.duration, 0);
  const totalDuration = durationSeconds ? Math.min(durationSeconds, fullDur) : fullDur;

  let cursor = 0;
  const activeScenes = [];
  for (const s of scenes) {
    if (cursor >= totalDuration) break;
    const dur = Math.min(s.duration, totalDuration - cursor);
    activeScenes.push({ ...s, duration: dur, startTime: cursor });
    cursor += dur;
  }

  // Load optional custom top-left logo for Thumbnail fallback
  let logoImg = null;
  if (project.brand?.logoDataUrl && project.brand.logoDataUrl.startsWith('data:image/')) {
    try {
      const b64 = project.brand.logoDataUrl.split(',')[1];
      logoImg = await loadImage(Buffer.from(b64, 'base64'));
    } catch {
      logoImg = null;
    }
  }

  // 1. Compose Music + SFX + Multi-Voice Neural Acting FIRST so we can drive REAL 3D Audio Lip-Sync!
  onProgress?.({ stage: 'music', percent: 6, message: 'Composing upbeat cartoon music & comedy SFX...' });
  const sceneCues = activeScenes.map((s) => ({ startSec: s.startTime, sfxCue: s.sfxCue || 'boing' }));
  const musicWavPath = path.join(renderDir, 'music_sfx.wav');
  generateProceduralMusicAndSfxWav({
    outputPath: musicWavPath,
    durationSeconds: totalDuration,
    mood: project.musicMood || 'whimsical-marimba',
    musicSeed: project.musicSeed || Date.now(),
    sceneCues
  });

  onProgress?.({ stage: 'tts', percent: 12, message: 'Generating multi-character English voice acting...' });
  const { masterVoicePath, usedEngine } = await generateFullVoiceoverTrack({
    scenes: activeScenes,
    workDir: renderDir,
    voicePreset: project.voicePreset || 'duet-dynamic',
    onProgress: (p) => {
      onProgress?.({
        stage: 'tts',
        percent: 12 + Math.round(p.percent * 0.14),
        message: p.message
      });
    }
  });

  const mixedAudioPath = path.join(renderDir, 'audio_master.wav');
  await mixVoiceAndMusic({
    voiceWavPath: masterVoicePath,
    musicWavPath,
    outputWavPath: mixedAudioPath,
    totalDurationSec: totalDuration
  });

  // Extract REAL per-frame 0..1 audio lip-sync curve from masterVoicePath!
  onProgress?.({ stage: 'lipsync', percent: 28, message: 'Analyzing vocal waveform for real 3D lip-sync...' });
  const lipSyncFrames = extractLipSyncEnvelopeFromWav(masterVoicePath, renderFps, totalDuration);

  // Write English .SRT Subtitles (full for YouTube CC + story-only for clean visual burn)
  const srtPath = path.join(renderDir, 'subtitles.srt');
  const burnSrtPath = path.join(renderDir, 'subtitles_burn.srt');
  fs.writeFileSync(srtPath, engine.generateSrtSubtitles(project), 'utf-8');
  fs.writeFileSync(burnSrtPath, engine.generateSrtSubtitles(project, { skipIntroOutro: true }), 'utf-8');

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

  // 2. Hybrid Bright High-CTR Thumbnail via Cloudflare FLUX 3D Pixar AI (or 100%-consistent 3D frame when THUMBNAIL_MODE=3d-frame)
  const thumbnailMode = (process.env.THUMBNAIL_MODE || 'ai-hybrid').toLowerCase();
  onProgress?.({
    stage: 'thumbnail',
    percent: 31,
    message:
      thumbnailMode === '3d-frame'
        ? 'Using real 3D episode frame as thumbnail for 100% visual consistency...'
        : 'Generating bright text-free 3D animated thumbnail...'
  });
  let aiThumbImgPath = null;
  if (thumbnailMode !== '3d-frame' && (cfAccountId || hfToken)) {
    try {
      const leadId = project.scenes?.[1]?.leadCharacter || 'kiki-bunny';
      const sideId = project.scenes?.[1]?.sideCharacter || '';
      const bgId = project.scenes?.[1]?.background || 'sunny-meadow-park';
      const charLabels = {
        'kiki-bunny': 'cute fluffy white bunny wearing blue overalls and round glasses',
        'ollie-octopus': 'cute glossy purple baby octopus with big sparkling eyes',
        'milo-fox': 'cute fluffy orange baby fox in a teal vest',
        'pip-robot': 'cute round teal baby robot with glowing cyan eyes',
        'bram-bear': 'cute fluffy brown teddy bear in a tiny blue cap',
        'zuzu-cat': 'cute sleek navy cartoon kitten with bright orange collar',
        'luna-owl': 'cute round lavender baby owl with huge golden eyes',
        'sprout-prof': 'cute cartoon kid with leafy green hair and round glasses'
      };
      const castDesc = [charLabels[leadId], sideId && sideId !== leadId ? charLabels[sideId] : '']
        .filter(Boolean)
        .join(' and ');
      const worldDesc = bgId.replace(/-/g, ' ');
      const thumbVisual =
        project.thumbnailVisual ||
        `close-up of ${castDesc} with huge expressive laughing and surprised eyes in a bright ${worldDesc} reacting to ${project.title}`;
      // Avoid words like "YouTube thumbnail" or "movie poster" because FLUX/SDXL often bake garbled text when prompted with them.
      const thumbPrompt = `Bright sunlit colorful 3D animated children's cartoon still frame: ${thumbVisual}, featuring ${castDesc}, joyful vibrant daylight palette, crisp soft lighting, clean uncluttered background, smooth charming stylized 3D characters, completely blank clean image with zero text, zero letters, zero words, zero logos, zero watermarks, zero captions`;
      aiThumbImgPath = await generatePixarThumbnailImage({
        prompt: thumbPrompt,
        seed: (project.musicSeed || 777) + 99,
        hfToken,
        cfAccountId,
        cfApiToken
      });
    } catch (e) {
      console.warn('[Rig3D] AI Thumbnail note:', e.message);
    }
  }

  // 3. Render FULL 5-Minute 3D Rigged Animated Video across 4 Parallel CPU Workers (~10x faster on Cloud!)
  const raw3dVideoPath = path.join(renderDir, 'video_3d_raw.mp4');
  let fallbackThumbFramePath = null;
  let nativeShortResult = null;

  onProgress?.({
    stage: 'render-3d',
    percent: 35,
    message: `Rendering real-time 3D rigged animation (${renderFps}fps, ${isCloudCpu ? '4-core fast cloud' : 'GPU'} mode)...`
  });
  await renderParallel3DChunks({
    workers: isCloudCpu ? 4 : 2,
    bundleCode,
    width,
    height,
    fps: renderFps,
    fastCpuMode,
    forceSwiftShader,
    totalDuration,
    project: { ...project, scenes: activeScenes },
    lipSyncFrames,
    renderDir,
    outVideoOnlyPath: raw3dVideoPath,
    onProgress: (done, total) => {
      const pct = 35 + Math.round((done / total) * 46);
      onProgress?.({
        stage: 'render-3d',
        percent: pct,
        message: `Animating 3D rigged cartoon frame ${done}/${total} (running, playing, lip-sync)...`
      });
    }
  });

  // If AI thumbnail was unavailable, capture a clean crisp 3D frame from our Three.js scene!
  if (!aiThumbImgPath) {
    fallbackThumbFramePath = path.join(renderDir, 'thumb_3d_frame.jpg');
    await runFfmpeg([
      '-y',
      '-ss',
      String(Math.min(18, totalDuration * 0.25)),
      '-i',
      raw3dVideoPath,
      '-frames:v',
      '1',
      fallbackThumbFramePath
    ]);
  }

  // 4. Render NATIVE 9:16 VERTICAL 3D RIGGED YOUTUBE SHORT (100% synced 1-to-1 with Scene #2, ZERO cropped 16:9!)
  if (generateShort && totalDuration >= 20) {
    const shortBrowser = await launchWebGlBrowser(forceSwiftShader);
    try {
      onProgress?.({ stage: 'short-3d', percent: 84, message: 'Rendering native 9:16 vertical 3D rigged YouTube Short...' });
      const storyScenes = activeScenes.filter((s) => s.type === 'story' && s.duration >= 14);
      const chosenScene =
        storyScenes.length >= 2
          ? storyScenes[1]
          : storyScenes[0] || { startTime: 0, duration: Math.min(26, totalDuration) };

      const shortStart = +chosenScene.startTime.toFixed(3);
      const shortDur = +Math.min(28, Math.max(15, chosenScene.duration * 0.88)).toFixed(3);
      const shortDir = path.join(renderDir, 'short_teaser');
      fs.mkdirSync(shortDir, { recursive: true });

      const rawShort3dPath = path.join(shortDir, 'short_3d_raw.mp4');
      await pipe3DFramesToMp4({
        browser: shortBrowser,
        bundleCode,
        width: 720,
        height: 1280,
        fps: renderFps,
        fastCpuMode,
        startTime: shortStart,
        durationSec: shortDur,
        project: { ...project, scenes: activeScenes },
        lipSyncFrames,
        draw2dOverlay: false,
        outVideoOnlyPath: rawShort3dPath
      });

      const overlayPng = path.join(shortDir, 'shorts_overlay.png');
      const shortSrtRaw = path.join(shortDir, 'short_subtitles.srt');
      const shortAssRaw = path.join(shortDir, 'short_subtitles.ass');
      const shortFinalMp4 = path.join(shortDir, 'viral_short_9x16.mp4');

      const hookText = project.shortsHook || project.seo?.thumbnailHeadline || 'WAIT FOR THE ENDING!!';
      renderShortsOverlayPng({
        outPath: overlayPng,
        hookText,
        channelName: project.brand?.channelName || 'ViraToon',
        episodeTitle: project.title
      });

      const { shortSrtPath, shortAssPath } = sliceSubtitlesForShort(
        srtPath,
        shortSrtRaw,
        shortAssRaw,
        shortStart,
        shortDur
      );
      const assFilter = shortAssPath
        ? `,ass='${shortAssPath.replace(/\\/g, '/').replace(/:/g, '\\:').replace(/'/g, "\\'")}'`
        : '';
      const fadeOutStart = Math.max(0.5, shortDur - 0.55).toFixed(3);
      const audioFilter = `loudnorm=I=-14:TP=-1.0:LRA=11,afade=t=in:st=0:d=0.15,afade=t=out:st=${fadeOutStart}:d=0.55`;

      await runFfmpeg([
        '-y',
        '-i',
        rawShort3dPath,
        '-loop',
        '1',
        '-t',
        String(shortDur),
        '-i',
        overlayPng,
        '-ss',
        String(shortStart),
        '-t',
        String(shortDur),
        '-i',
        mixedAudioPath,
        '-filter_complex',
        `[0:v]scale=1080:1920:flags=lanczos[bg];[bg][1:v]overlay=0:0${assFilter},format=yuv420p[vout];[2:a]${audioFilter}[aout]`,
        '-map',
        '[vout]',
        '-map',
        '[aout]',
        '-t',
        String(shortDur),
        '-c:v',
        'libx264',
        '-preset',
        'veryfast',
        '-crf',
        '20',
        '-r',
        '24',
        '-c:a',
        'aac',
        '-b:a',
        '192k',
        '-ar',
        '44100',
        '-ac',
        '2',
        '-movflags',
        '+faststart',
        '-shortest',
        shortFinalMp4
      ]);

      nativeShortResult = {
        shortVideoPath: shortFinalMp4,
        shortSrtPath,
        clipDuration: shortDur,
        sizeMb: +(fs.statSync(shortFinalMp4).size / (1024 * 1024)).toFixed(2)
      };
    } finally {
      await shortBrowser.close();
    }
  }

  // Finalize 1280x720 High-CTR Thumbnail PNG
  let heroImg = null;
  const thumbSrc = aiThumbImgPath || fallbackThumbFramePath;
  if (thumbSrc && fs.existsSync(thumbSrc)) {
    try {
      heroImg = await loadImage(thumbSrc);
    } catch {}
  }
  const thumbCanvas = createCanvas(1280, 720);
  engine.renderYouTubeThumbnail(thumbCanvas.getContext('2d'), project, 1280, 720, logoImg, heroImg);
  const thumbPath = path.join(renderDir, 'thumbnail.png');
  fs.writeFileSync(thumbPath, thumbCanvas.toBuffer('image/png'));

  // 5. Mux Mastered Audio + Burn Clean Synced Subtitles into Final Full 5-Minute MP4!
  onProgress?.({ stage: 'finalizing', percent: 94, message: 'Mastering final 3D rigged cartoon MP4 with synced audio & subtitles...' });
  const outMp4 = path.join(renderDir, 'video.mp4');
  const activeBurnSrt = fs.existsSync(burnSrtPath) && fs.statSync(burnSrtPath).size > 20 ? burnSrtPath : srtPath;
  const showSubs = project.brand?.showSubtitles !== false && fs.existsSync(activeBurnSrt);

  if (showSubs) {
    const escapedSrt = activeBurnSrt.replace(/\\/g, '/').replace(/:/g, '\\:').replace(/'/g, "\\'");
    const subStyle =
      'FontName=Arial,FontSize=21,Bold=1,PrimaryColour=&H00FFFFFF,OutlineColour=&H0012101A,BackColour=&HB4101628,BorderStyle=4,Outline=2,Shadow=0,MarginV=24,Alignment=2';
    await runFfmpeg([
      '-y',
      '-i',
      raw3dVideoPath,
      '-i',
      mixedAudioPath,
      '-vf',
      `subtitles='${escapedSrt}':force_style='${subStyle}'`,
      '-c:v',
      'libx264',
      '-preset',
      'veryfast',
      '-crf',
      '20',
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
    ]);
  } else {
    await runFfmpeg([
      '-y',
      '-i',
      raw3dVideoPath,
      '-i',
      mixedAudioPath,
      '-c:v',
      'copy',
      '-c:a',
      'aac',
      '-b:a',
      '192k',
      '-shortest',
      '-movflags',
      '+faststart',
      outMp4
    ]);
  }

  const sizeMb = +(fs.statSync(outMp4).size / (1024 * 1024)).toFixed(2);
  onProgress?.({ stage: 'done', percent: 100, message: `Real-Time 3D Rigged Cartoon MP4 ready (${sizeMb} MB)!` });

  return {
    renderId,
    renderDir,
    videoPath: outMp4,
    thumbnailPath: thumbPath,
    srtPath,
    mixedAudioPath,
    nativeShortResult,
    aiThumbnailUsed: Boolean(aiThumbImgPath),
    sizeMb,
    usedEngine: `${usedEngine} • Real-Time 3D Rigged Three.js (${aiThumbImgPath ? 'FLUX AI 3D Thumbnail' : '3D Hero Thumbnail'})`,
    videoUrl: `/outputs/${renderId}/video.mp4`,
    thumbnailUrl: `/outputs/${renderId}/thumbnail.png`,
    srtUrl: `/outputs/${renderId}/subtitles.srt`,
    metadataTxtUrl: `/outputs/${renderId}/youtube-metadata.txt`
  };
}
