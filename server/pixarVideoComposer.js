import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { createCanvas, loadImage, GlobalFonts } from '@napi-rs/canvas';
import { generatePixarAssetsForScene, generatePixarThumbnailImage } from './pixarAiService.js';

// Register crisp bold fonts on Linux Cloud (Ubuntu GitHub Actions) so 3D titles & overlays look razor-sharp!
const LINUX_FONT_CANDIDATES = [
  '/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf',
  '/usr/share/fonts/truetype/liberation/LiberationSans-Bold.ttf',
  '/usr/share/fonts/truetype/noto/NotoSans-Bold.ttf'
];
for (const fp of LINUX_FONT_CANDIDATES) {
  if (fs.existsSync(fp)) {
    try {
      GlobalFonts.registerFromPath(fp, 'Fredoka');
      GlobalFonts.registerFromPath(fp, 'Plus Jakarta Sans');
      break;
    } catch {}
  }
}
import { generateProceduralMusicAndSfxWav } from './audioSynth.js';
import { generateFullVoiceoverTrack, mixVoiceAndMusic } from './ttsService.js';

const OUTPUTS_DIR = path.resolve(process.cwd(), 'outputs');

function runFfmpeg(args, timeoutMs = 180000) {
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
      else reject(new Error(`FFmpeg exited ${code}: ${stderr.slice(-400)}`));
    });
  });
}

async function loadSharedEngine() {
  const enginePath = path.resolve(process.cwd(), 'server', 'dist-engine.mjs');
  const url = `file:///${enginePath.replace(/\\/g, '/')}?v=${fs.statSync(enginePath).mtimeMs}`;
  return import(url);
}

function resolveLocalAssetPath(urlOrPath) {
  if (!urlOrPath) return null;
  if (urlOrPath.startsWith('/outputs/')) {
    const p = path.resolve(process.cwd(), urlOrPath.slice(1));
    return fs.existsSync(p) ? p : null;
  }
  return fs.existsSync(urlOrPath) ? urlOrPath : null;
}

export async function renderPixarCinemaMaster({
  project,
  width = 1280,
  height = 720,
  fps = 24,
  durationSeconds,
  enableAiVideo = true,
  require3dAi = false,
  hfToken = '',
  cfAccountId = '',
  cfApiToken = '',
  geminiApiKey = '',
  onProgress
}) {
  const engine = await loadSharedEngine();
  const renderId = `pixar_${Date.now()}`;
  const renderDir = path.join(OUTPUTS_DIR, renderId);
  const segDir = path.join(renderDir, 'segments');
  fs.mkdirSync(segDir, { recursive: true });

  const scenes = project.scenes || [];
  const fullDur = scenes.reduce((acc, s) => acc + s.duration, 0);
  const totalDuration = durationSeconds ? Math.min(durationSeconds, fullDur) : fullDur;

  // Slice active scenes for durationSeconds (Full 5:00 = 300s, or 20s test)
  let cursor = 0;
  const activeScenes = [];
  for (const s of scenes) {
    if (cursor >= totalDuration) break;
    const dur = Math.min(s.duration, totalDuration - cursor);
    activeScenes.push({ ...s, duration: dur, startTime: cursor });
    cursor += dur;
  }

  // Load optional custom uploaded Top-Left Logo image
  let logoImg = null;
  if (project.brand?.logoDataUrl && project.brand.logoDataUrl.startsWith('data:image/')) {
    try {
      const b64 = project.brand.logoDataUrl.split(',')[1];
      logoImg = await loadImage(Buffer.from(b64, 'base64'));
    } catch {
      logoImg = null;
    }
  }

  // 1. Expand long story scenes into 2 distinct camera shots (Shot A: Action + Shot B: Close-Up Reaction)
  // so viewers get ~16-18 dynamic 3D Pixar visual cuts across 5 minutes (never staring at 1 image for 35s!)
  const visualShotsPlan = [];
  for (let i = 0; i < activeScenes.length; i++) {
    const sc = activeScenes[i];
    if (sc.type === 'story' && sc.duration >= 18) {
      const halfA = +(sc.duration * 0.52).toFixed(3);
      const halfB = +(sc.duration - halfA).toFixed(3);
      visualShotsPlan.push({
        sceneIndex: i,
        subShotIndex: 0,
        scene: sc,
        startTime: sc.startTime,
        duration: halfA
      });
      visualShotsPlan.push({
        sceneIndex: i,
        subShotIndex: 1,
        scene: sc,
        startTime: +(sc.startTime + halfA).toFixed(3),
        duration: halfB
      });
    } else {
      visualShotsPlan.push({
        sceneIndex: i,
        subShotIndex: 0,
        scene: sc,
        startTime: sc.startTime,
        duration: sc.duration
      });
    }
  }

  // Generate or reuse REAL 3D Pixar CGI visuals across our free pool (NEVER breaks consistency with 2D!)
  const resolvedAssets = [];
  let aiVideoClipsCount = 0;
  let aiImageClipsCount = 0;
  let poolConsecutiveFailures = 0;

  for (let sIdx = 0; sIdx < visualShotsPlan.length; sIdx++) {
    const shot = visualShotsPlan[sIdx];
    const sc = shot.scene;
    onProgress?.({
      stage: 'ai-visuals',
      percent: 5 + Math.round((sIdx / visualShotsPlan.length) * 45),
      message: `Generating 3D Pixar CGI shot (${sIdx + 1}/${visualShotsPlan.length}): ${sc.chapterTitle}${shot.subShotIndex ? ' (Reaction Cut)' : ''}`
    });

    let imgPath = shot.subShotIndex === 0 ? resolveLocalAssetPath(sc.aiImageUrl) : null;
    let vidPath = shot.subShotIndex === 0 ? resolveLocalAssetPath(sc.aiVideoUrl) : null;

    // Only attempt slow AI video on primary shot A when enabled; shot B uses blazing-fast 3D Pixar FLUX + 2.5D camera cut
    const wantVideoForShot = enableAiVideo && shot.subShotIndex === 0;

    if ((!imgPath || (wantVideoForShot && !vidPath)) && poolConsecutiveFailures < 6) {
      if (sIdx > 0 && cfAccountId && cfApiToken) {
        await new Promise((r) => setTimeout(r, 650));
      }
      try {
        const gen = await generatePixarAssetsForScene({
          scene: sc,
          project,
          sceneIndex: shot.sceneIndex,
          subShotIndex: shot.subShotIndex,
          seed: project.musicSeed || 100,
          enableAiVideo: wantVideoForShot,
          hfToken,
          cfAccountId,
          cfApiToken,
          geminiApiKey
        });
        imgPath = gen.imagePath;
        vidPath = gen.videoPath;
        poolConsecutiveFailures = 0;
      } catch (err) {
        poolConsecutiveFailures++;
        console.warn(`[PixarComposer] Shot ${sIdx + 1} AI pool note: ${err.message}`);
      }
    }

    if (vidPath) aiVideoClipsCount++;
    if (imgPath) aiImageClipsCount++;
    resolvedAssets.push({
      imgPath,
      vidPath,
      sceneIndex: shot.sceneIndex,
      subShotIndex: shot.subShotIndex,
      startTime: shot.startTime,
      duration: shot.duration,
      chapterTitle: sc.chapterTitle,
      sceneType: sc.type
    });
  }

  // CONSISTENCY GUARANTEE: If any shot hit free public quota, reuse an existing real 3D Pixar shot from THIS episode
  // with fresh camera framing (NEVER drop abruptly into flat 2D vector drawings mid-video!).
  const goodAssets = resolvedAssets.filter((a) => a.vidPath || a.imgPath);
  if (require3dAi && goodAssets.length === 0) {
    throw new Error(
      'Fail-fast: 0 real 3D Pixar images generated (check CF_ACCOUNT_ID / CF_API_TOKEN formatting in GitHub Secrets). Refusing to waste time rendering 2D fallback as 3D.'
    );
  }
  if (goodAssets.length > 0) {
    for (let i = 0; i < resolvedAssets.length; i++) {
      if (!resolvedAssets[i].imgPath && !resolvedAssets[i].vidPath) {
        const donor = goodAssets[i % goodAssets.length];
        resolvedAssets[i] = { ...resolvedAssets[i], imgPath: donor.imgPath, vidPath: donor.vidPath, reused: true };
      }
    }
  }

  // 2. Render 1280x720 High-CTR Thumbnail using DEDICATED Dramatic 3D Pixar Close-Up Hero Artwork!
  onProgress?.({ stage: 'thumbnail', percent: 52, message: 'Mastering high-CTR 3D Pixar YouTube thumbnail & SEO pack...' });
  let dedicatedThumbPath = null;
  if (project.thumbnailVisual && (cfAccountId || hfToken)) {
    try {
      const thumbPrompt = `Extreme dramatic YouTube thumbnail 3D Pixar Disney movie poster frame: ${project.thumbnailVisual}, ultra-vibrant colors, giant expressive wide-eyed face, dramatic cinematic rim lighting, shallow depth of field, NO TEXT, NO WORDS, NO WATERMARK`;
      dedicatedThumbPath = await generatePixarThumbnailImage({
        prompt: thumbPrompt,
        seed: (project.musicSeed || 777) + 99,
        hfToken,
        cfAccountId,
        cfApiToken
      });
    } catch {}
  }
  const heroAsset = resolvedAssets[2] || resolvedAssets[1] || resolvedAssets[0];
  const thumbSourcePath = dedicatedThumbPath || heroAsset?.imgPath;
  let heroImg = null;
  if (thumbSourcePath && fs.existsSync(thumbSourcePath)) {
    try {
      heroImg = await loadImage(thumbSourcePath);
    } catch {}
  }
  const thumbCanvas = createCanvas(1280, 720);
  const thumbCtx = thumbCanvas.getContext('2d');
  engine.renderYouTubeThumbnail(thumbCtx, project, 1280, 720, logoImg, heroImg);
  const thumbPath = path.join(renderDir, 'thumbnail.png');
  fs.writeFileSync(thumbPath, thumbCanvas.toBuffer('image/png'));

  // Write English .SRT Subtitles (full track for YouTube CC + story-only burn track so Intro/Outro UI is never overlapped!)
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

  // 3. Compose Unique Kids Music + Funny Cartoon SFX + Expressive Kids Neural Voices
  onProgress?.({ stage: 'music', percent: 56, message: 'Composing upbeat kids music & funny cartoon SFX...' });
  const sceneCues = activeScenes.map((s) => ({ startSec: s.startTime, sfxCue: s.sfxCue || 'boing' }));
  const musicWavPath = path.join(renderDir, 'music_sfx.wav');
  generateProceduralMusicAndSfxWav({
    outputPath: musicWavPath,
    durationSeconds: totalDuration,
    mood: project.musicMood || 'whimsical-marimba',
    musicSeed: project.musicSeed || Date.now(),
    sceneCues
  });

  onProgress?.({ stage: 'tts', percent: 62, message: 'Generating funny kids neural cartoon voices...' });
  const { masterVoicePath, usedEngine } = await generateFullVoiceoverTrack({
    scenes: activeScenes,
    workDir: renderDir,
    voicePreset: project.voicePreset || 'duet-dynamic',
    onProgress: (p) => {
      onProgress?.({
        stage: 'tts',
        percent: 62 + Math.round(p.percent * 0.14),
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

  // 4. Composite Each 3D Pixar Shot + Crisp Transparent Overlay (Logo, Title, Outro!)
  const segmentPaths = [];
  const overlayCanvas = createCanvas(width, height);
  const overlayCtx = overlayCanvas.getContext('2d');

  for (let i = 0; i < visualShotsPlan.length; i++) {
    const shot = visualShotsPlan[i];
    const sc = shot.scene;
    const asset = resolvedAssets[i];
    const segOut = path.join(segDir, `seg_${String(i).padStart(3, '0')}.mp4`);
    const overlayPng = path.join(segDir, `ov_${String(i).padStart(3, '0')}.png`);

    onProgress?.({
      stage: 'compositing',
      percent: 78 + Math.round((i / visualShotsPlan.length) * 18),
      message: `Compositing Pixar 3D shot ${i + 1}/${visualShotsPlan.length}: ${sc.chapterTitle}${shot.subShotIndex ? ' (Cut 2)' : ''}`
    });

    // Render crisp transparent PNG overlay (Top-Left Logo + Intro Title / Pop-up Word / Outro CTA!)
    // On Shot B (subShotIndex === 1), sample later in the scene so chapter pill has exited cleanly!
    const sampleTime =
      shot.subShotIndex === 1
        ? shot.startTime + Math.min(4.0, shot.duration * 0.5)
        : shot.startTime + Math.min(2.0, shot.duration * 0.45);
    engine.renderTransparentOverlayAtTime(overlayCtx, project, sampleTime, width, height, logoImg, {
      skipSubtitles: true
    });
    fs.writeFileSync(overlayPng, overlayCanvas.toBuffer('image/png'));

    const durStr = shot.duration.toFixed(3);

    if (asset?.vidPath && fs.existsSync(asset.vidPath)) {
      // REAL FLUID WAN 2.2 / LTX-VIDEO 3D PIXAR CLIP!
      const pingPongPath = path.join(segDir, `pp_${String(i).padStart(3, '0')}.mp4`);
      await runFfmpeg([
        '-y',
        '-i',
        asset.vidPath,
        '-filter_complex',
        `[0:v]scale=${width}:${height}:flags=lanczos:force_original_aspect_ratio=increase,crop=${width}:${height},fps=${fps},setsar=1,split[fwd][rev];[rev]reverse[rv];[fwd][rv]concat=n=2:v=1:a=0[v]`,
        '-map',
        '[v]',
        '-c:v',
        'libx264',
        '-preset',
        'veryfast',
        '-crf',
        '19',
        '-pix_fmt',
        'yuv420p',
        pingPongPath
      ]);

      await runFfmpeg([
        '-y',
        '-stream_loop',
        '-1',
        '-i',
        pingPongPath,
        '-i',
        overlayPng,
        '-filter_complex',
        `[0:v][1:v]overlay=0:0:shortest=0,fade=t=in:st=0:d=0.3,fade=t=out:st=${Math.max(0, shot.duration - 0.3).toFixed(2)}:d=0.3[out]`,
        '-map',
        '[out]',
        '-t',
        durStr,
        '-r',
        String(fps),
        '-c:v',
        'libx264',
        '-preset',
        'veryfast',
        '-crf',
        '20',
        '-pix_fmt',
        'yuv420p',
        segOut
      ]);
    } else if (asset?.imgPath && fs.existsSync(asset.imgPath)) {
      // REAL FLUX / SDXL 3D PIXAR CGI STILL with lively 2.5D Ken Burns cinema motion!
      const frames = Math.max(24, Math.ceil(shot.duration * fps));
      const zoomExpr =
        i % 2 === 0
          ? `min(zoom+0.0009,1.24)`
          : `if(eq(on,1),1.24,max(1.0,zoom-0.0009))`;
      const xExpr =
        i % 3 === 0
          ? `iw/2-(iw/zoom/2)+sin(on/28)*56`
          : i % 3 === 1
            ? `iw/2-(iw/zoom/2)-sin(on/26)*56`
            : `iw/2-(iw/zoom/2)+cos(on/32)*44`;
      const yExpr = `ih/2-(ih/zoom/2)+sin(on/38)*22`;

      await runFfmpeg([
        '-y',
        '-i',
        asset.imgPath,
        '-i',
        overlayPng,
        '-filter_complex',
        `[0:v]scale=${width * 2}:${height * 2}:flags=lanczos:force_original_aspect_ratio=increase,crop=${width * 2}:${height * 2},zoompan=z='${zoomExpr}':x='${xExpr}':y='${yExpr}':d=${frames}:s=${width}x${height}:fps=${fps},setsar=1[bg];[bg][1:v]overlay=0:0,fade=t=in:st=0:d=0.3,fade=t=out:st=${Math.max(0, shot.duration - 0.3).toFixed(2)}:d=0.3[out]`,
        '-map',
        '[out]',
        '-t',
        durStr,
        '-c:v',
        'libx264',
        '-preset',
        'veryfast',
        '-crf',
        '20',
        '-pix_fmt',
        'yuv420p',
        segOut
      ]);
    } else {
      // NEVER render a frozen 1-frame PNG! Render FULL 24fps living animated cartoon frames directly into FFmpeg!
      const segFrames = Math.max(24, Math.ceil(shot.duration * fps));
      const animCanvas = createCanvas(width, height);
      const animCtx = animCanvas.getContext('2d');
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
          'veryfast',
          '-crf',
          '21',
          '-pix_fmt',
          'yuv420p',
          '-t',
          durStr,
          segOut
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
          else reject(new Error(`FFmpeg 24fps fallback failed (${code}): ${ffErr.slice(-260)}`));
        });
      });

      const subDisabledProject = { ...project, brand: { ...project.brand, showSubtitles: false } };
      for (let f = 0; f < segFrames; f++) {
        const gt = shot.startTime + f / fps;
        engine.renderFrameAtTime(animCtx, subDisabledProject, gt, width, height, logoImg);
        const buf = animCanvas.toBuffer('image/jpeg', 84);
        const ok = ffProc.stdin.write(buf);
        if (!ok) {
          await new Promise((r) => ffProc.stdin.once('drain', r));
        }
        if (f % 24 === 0) {
          await new Promise((r) => setImmediate(r));
        }
      }
      ffProc.stdin.end();
      await ffDone;
    }

    segmentPaths.push(segOut);
  }

  // 5. Concat all Pixar 3D Segments + Burn Live Time-Synced Subtitles + Mastered Natural Audio into Final YouTube MP4!
  onProgress?.({ stage: 'finalizing', percent: 95, message: 'Burning synced subtitles & mastering final 3D Pixar YouTube MP4...' });
  const concatFile = path.join(segDir, 'concat.txt');
  fs.writeFileSync(
    concatFile,
    segmentPaths.map((p) => `file '${path.basename(p)}'`).join('\n')
  );

  const outMp4 = path.join(renderDir, 'video.mp4');
  const activeBurnSrt = fs.existsSync(burnSrtPath) && fs.statSync(burnSrtPath).size > 20 ? burnSrtPath : srtPath;
  const showSubs = project.brand?.showSubtitles !== false && fs.existsSync(activeBurnSrt);

  if (showSubs) {
    // Escape Windows path cleanly for FFmpeg libass subtitles filter (C\:/path/to/subtitles_burn.srt)
    const escapedSrt = activeBurnSrt.replace(/\\/g, '/').replace(/:/g, '\\:').replace(/'/g, "\\'");
    const subStyle =
      'FontName=Arial,FontSize=21,Bold=1,PrimaryColour=&H00FFFFFF,OutlineColour=&H0012101A,BackColour=&HB4101628,BorderStyle=4,Outline=2,Shadow=0,MarginV=24,Alignment=2';
    await runFfmpeg([
      '-y',
      '-f',
      'concat',
      '-safe',
      '0',
      '-i',
      concatFile,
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
      '-f',
      'concat',
      '-safe',
      '0',
      '-i',
      concatFile,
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
  onProgress?.({ stage: 'done', percent: 100, message: `Real 3D Pixar Cinema MP4 ready (${sizeMb} MB)!` });

  return {
    renderId,
    renderDir,
    videoPath: outMp4,
    thumbnailPath: thumbPath,
    srtPath,
    mixedAudioPath,
    cleanShots: resolvedAssets,
    aiImageClipsCount,
    sizeMb,
    usedEngine: `${usedEngine} • ${aiImageClipsCount}/${visualShotsPlan.length} Pixar 3D AI Shots (${aiVideoClipsCount} Motion Video)`,
    videoUrl: `/outputs/${renderId}/video.mp4`,
    thumbnailUrl: `/outputs/${renderId}/thumbnail.png`,
    srtUrl: `/outputs/${renderId}/subtitles.srt`,
    metadataTxtUrl: `/outputs/${renderId}/youtube-metadata.txt`
  };
}
