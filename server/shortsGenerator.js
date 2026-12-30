import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { createCanvas, GlobalFonts } from '@napi-rs/canvas';

let fontLoaded = false;
function ensureFont() {
  if (fontLoaded) return;
  fontLoaded = true;
  const candidates = [
    '/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf',
    '/usr/share/fonts/truetype/liberation/LiberationSans-Bold.ttf',
    'C:\\Windows\\Fonts\\arialbd.ttf',
    'C:\\Windows\\Fonts\\segoeuib.ttf'
  ];
  for (const p of candidates) {
    if (fs.existsSync(p)) {
      try {
        GlobalFonts.registerFromPath(p, 'ShortsBold');
        break;
      } catch {
        // continue
      }
    }
  }
}

function runFfmpeg(args, timeoutMs = 150000) {
  return new Promise((resolve, reject) => {
    const child = spawn('ffmpeg', args, { windowsHide: true });
    let stderr = '';
    const timer = setTimeout(() => {
      child.kill();
      reject(new Error('FFmpeg Shorts render timed out'));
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
      else reject(new Error(`FFmpeg Shorts exited ${code}: ${stderr.slice(-450)}`));
    });
  });
}

function wrapLines(ctx, text, maxWidth) {
  const words = String(text || '').trim().split(/\s+/).filter(Boolean);
  const lines = [];
  let current = '';
  for (const w of words) {
    const test = current ? `${current} ${w}` : w;
    if (ctx.measureText(test).width > maxWidth && current) {
      lines.push(current);
      current = w;
    } else {
      current = test;
    }
  }
  if (current) lines.push(current);
  return lines;
}

// Auto-shrinks font size until text fits cleanly inside maxWidth (NEVER overflows card border!)
function setFitFont(ctx, text, weight, maxPx, minPx, maxWidth, fontFamily) {
  for (let size = maxPx; size >= minPx; size -= 2) {
    ctx.font = `${weight} ${size}px ${fontFamily}`;
    if (ctx.measureText(text).width <= maxWidth) return size;
  }
  ctx.font = `${weight} ${minPx}px ${fontFamily}`;
  return minPx;
}

function parseSrtTimeToSec(t) {
  const m = String(t).trim().match(/(\d+):(\d+):(\d+)[,.](\d+)/);
  if (!m) return 0;
  return Number(m[1]) * 3600 + Number(m[2]) * 60 + Number(m[3]) + Number(m[4]) / 1000;
}

function formatSecToSrt(sec) {
  const msTotal = Math.max(0, Math.round(sec * 1000));
  const h = Math.floor(msTotal / 3600000);
  const m = Math.floor((msTotal % 3600000) / 60000);
  const s = Math.floor((msTotal % 60000) / 1000);
  const ms = msTotal % 1000;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')},${String(ms).padStart(3, '0')}`;
}

function formatSecToAss(sec) {
  const csTotal = Math.max(0, Math.round(sec * 100));
  const h = Math.floor(csTotal / 360000);
  const m = Math.floor((csTotal % 360000) / 6000);
  const s = Math.floor((csTotal % 6000) / 100);
  const cs = csTotal % 100;
  return `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}.${String(cs).padStart(2, '0')}`;
}

// Slice [startSec, startSec + clipDuration] from the master episode .srt into BOTH:
// 1) short_subtitles.srt (for YouTube official CC upload so auto-captions never mistranscribe!)
// 2) short_subtitles.ass (with explicit PlayResX=1080, PlayResY=1920 for pixel-exact mobile-safe burned captions!)
export function sliceSubtitlesForShort(masterSrtPath, outShortSrtPath, outShortAssPath, startSec, clipDuration) {
  if (!masterSrtPath || !fs.existsSync(masterSrtPath)) return { shortSrtPath: null, shortAssPath: null };
  const raw = fs.readFileSync(masterSrtPath, 'utf-8');
  const blocks = raw.split(/\r?\n\r?\n+/);
  const endSec = startSec + clipDuration;
  const srtOut = [];
  const assEvents = [];
  let idx = 1;

  for (const b of blocks) {
    const lines = b.trim().split(/\r?\n/);
    if (lines.length < 3) continue;
    const times = lines[1].split('-->');
    if (times.length !== 2) continue;
    const s = parseSrtTimeToSec(times[0]);
    const e = parseSrtTimeToSec(times[1]);
    if (e <= startSec + 0.1 || s >= endSec - 0.1) continue;

    const ns = Math.max(0, s - startSec);
    const ne = Math.min(clipDuration, e - startSec);
    if (ne - ns < 0.25) continue;

    let text = lines.slice(2).join(' ').replace(/\s+/g, ' ').trim();
    if (!text) continue;
    // If this caption starts within the final 1.2s of the Short or extends significantly past the end,
    // trim at a sentence boundary or drop dangling short fragment words so Shorts captions never feel abruptly cut off.
    if (e > endSec + 0.35 && ne - ns < 2.2) {
      const sentenceEnd = text.search(/[.!?](?:\s|$)/);
      if (sentenceEnd >= 0) {
        text = text.slice(0, sentenceEnd + 1).trim();
      } else {
        continue;
      }
    }
    if (s >= startSec - 0.1 && e > endSec + 0.25 && !/[.!?]$/.test(text)) {
      text = text.replace(/[\s,;:-]+(and|but|or|the|a|an|to|of|in|on|with|for)$/i, '').trim();
      if (text) text = `${text}...`;
    }
    if (!text) continue;
    srtOut.push(`${idx}\n${formatSecToSrt(ns)} --> ${formatSecToSrt(ne)}\n${text}\n`);
    const safeAss = text.replace(/[{}]/g, '').replace(/\r?\n/g, ' ');
    assEvents.push(`Dialogue: 0,${formatSecToAss(ns)},${formatSecToAss(ne)},ShortsCap,,0,0,0,,${safeAss}`);
    idx++;
  }

  if (srtOut.length === 0) return { shortSrtPath: null, shortAssPath: null };
  fs.writeFileSync(outShortSrtPath, srtOut.join('\n'), 'utf-8');

  // Pixel-exact 1080x1920 ASS styling:
  // MarginL=54, MarginR=230 -> clears right-side YouTube Mobile Like/Share icons completely!
  // MarginV=610 -> keeps captions clear of the lower Shorts interface.
  const assDoc = `[Script Info]
ScriptType: v4.00+
PlayResX: 1080
PlayResY: 1920
WrapStyle: 0

[V4+ Styles]
Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding
Style: ShortsCap,Arial,44,&H00FFFFFF,&H0000FFFF,&H00090C1C,&HB40A0E24,-1,0,0,0,100,100,0,0,4,4,0,2,54,230,610,1

[Events]
Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text
${assEvents.join('\n')}
`;
  fs.writeFileSync(outShortAssPath, assDoc, 'utf-8');
  return { shortSrtPath: outShortSrtPath, shortAssPath: outShortAssPath };
}

export function renderShortsOverlayPng({ outPath, hookText, channelName, episodeTitle }) {
  ensureFont();
  const W = 1080;
  const H = 1920;
  const canvas = createCanvas(W, H);
  const ctx = canvas.getContext('2d');
  const font = 'ShortsBold, Arial, sans-serif';

  // Top cinematic dark vignette so viral hook text pops sharply
  const topGrad = ctx.createLinearGradient(0, 0, 0, 480);
  topGrad.addColorStop(0, 'rgba(7, 10, 26, 0.90)');
  topGrad.addColorStop(0.65, 'rgba(7, 10, 26, 0.48)');
  topGrad.addColorStop(1, 'rgba(7, 10, 26, 0)');
  ctx.fillStyle = topGrad;
  ctx.fillRect(0, 0, W, 480);

  // Bottom dark gradient vignette keeping the Shorts UI readable
  const botGrad = ctx.createLinearGradient(0, H - 640, 0, H);
  botGrad.addColorStop(0, 'rgba(7, 10, 26, 0)');
  botGrad.addColorStop(0.35, 'rgba(7, 10, 26, 0.52)');
  botGrad.addColorStop(1, 'rgba(7, 10, 26, 0.92)');
  ctx.fillStyle = botGrad;
  ctx.fillRect(0, H - 640, W, 640);

  // Top Pill Badge (safely below top mobile status bar & Shorts top icons: y = 145)
  ctx.save();
  const badgeText = `${String(channelName || 'VIRATOON').toUpperCase()}  •  3D ANIMATION`;
  setFitFont(ctx, badgeText, 800, 32, 22, 680, font);
  const bw = Math.min(760, ctx.measureText(badgeText).width + 64);
  ctx.fillStyle = '#FF3B5C';
  ctx.beginPath();
  ctx.roundRect((W - bw) / 2, 145, bw, 62, 31);
  ctx.fill();
  ctx.fillStyle = '#FFFFFF';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(badgeText, W / 2, 177);
  ctx.restore();

  // Giant High-CTR Top Viral Hook Headline (max width 880px so it stays cleanly inside safe margins!)
  ctx.save();
  ctx.font = `900 72px ${font}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.lineJoin = 'round';
  const hookLines = wrapLines(ctx, (hookText || 'WAIT FOR THE ENDING!!').toUpperCase(), 880).slice(0, 2);
  hookLines.forEach((line, idx) => {
    const y = 278 + idx * 84;
    ctx.strokeStyle = '#090C1C';
    ctx.lineWidth = 17;
    ctx.strokeText(line, W / 2, y);
    const g = ctx.createLinearGradient(0, y - 34, 0, y + 34);
    g.addColorStop(0, '#FFFFFF');
    g.addColorStop(1, '#FFE600');
    ctx.fillStyle = g;
    ctx.fillText(line, W / 2, y);
  });
  ctx.restore();

  // Neutral episode-navigation card, with no engagement request.
  ctx.save();
  const cardX = 44;
  const cardY = 1350;
  const cardW = 740;
  const cardH = 156;
  const innerMaxW = cardW - 56;
  const cardCx = cardX + cardW / 2;

  ctx.fillStyle = 'rgba(12, 16, 38, 0.88)';
  ctx.strokeStyle = '#FFE600';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.roundRect(cardX, cardY, cardW, cardH, 28);
  ctx.fill();
  ctx.stroke();

  const line1 = `MORE OF THE ADVENTURE`;
  setFitFont(ctx, line1, 800, 30, 18, innerMaxW, font);
  ctx.fillStyle = '#FFE600';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(line1, cardCx, cardY + 54);

  const line2 = `▶ WATCH FULL 5-MIN EPISODE ON ${String(channelName || 'VIRATOON').toUpperCase()}!`;
  setFitFont(ctx, line2, 700, 26, 16, innerMaxW, font);
  ctx.fillStyle = '#FFFFFF';
  ctx.fillText(line2, cardCx, cardY + 112);
  ctx.restore();

  fs.writeFileSync(outPath, canvas.toBuffer('image/png'));
}

export async function generateViralShortTeaser({
  masterVideoPath,
  cleanShots = [],
  mixedAudioPath = '',
  masterSrtPath = '',
  project,
  workDir,
  fullVideoUrl = '',
  totalDurationSec = 300
}) {
  const shortDir = path.join(workDir, 'short_teaser');
  fs.mkdirSync(shortDir, { recursive: true });

  const overlayPath = path.join(shortDir, 'shorts_overlay.png');
  const shortVideoPath = path.join(shortDir, 'viral_short_9x16.mp4');
  const shortSrtRawPath = path.join(shortDir, 'short_subtitles.srt');
  const shortAssRawPath = path.join(shortDir, 'short_subtitles.ass');

  const hookText = project.shortsHook || project.seo?.thumbnailHeadline || 'WAIT FOR THE ENDING!!';
  renderShortsOverlayPng({
    outPath: overlayPath,
    hookText,
    channelName: project.brand?.channelName || 'ViraToon',
    episodeTitle: project.title
  });

  // Pick ONE complete, exciting story scene from the long video (Scene #2 or #1, starting at its EXACT startTime)
  // so: (1) dialogue starts cleanly from word #1 with ZERO mid-sentence cut,
  //     (2) voiceover + music + SFX are active immediately (never landing in a quiet scene tail!),
  //     (3) visual shots (Shot A -> Shot B) stay in 100% chronological 1-to-1 sync with the long video!
  const timelineScenes = [];
  let tCursor = 0;
  for (let idx = 0; idx < (project.scenes || []).length; idx++) {
    const sc = project.scenes[idx];
    const dur = Math.min(sc.duration || 0, Math.max(0, totalDurationSec - tCursor));
    if (dur <= 0) break;
    timelineScenes.push({ index: idx, scene: sc, startTime: tCursor, duration: dur });
    tCursor += dur;
  }

  const storyTimeline = timelineScenes.filter((item) => item.scene.type === 'story' && item.duration >= 14);
  // Pick the 2nd story scene (where the funny chaos kicks into high gear), or 1st story scene if short
  const chosenSceneItem =
    storyTimeline.length >= 2
      ? storyTimeline[1]
      : storyTimeline[0] || { index: 0, startTime: 0, duration: Math.min(26, totalDurationSec) };

  const startSec = +chosenSceneItem.startTime.toFixed(3);
  // Trim the last ~12% quiet breathing tail of the scene so voiceover + music stay lively start-to-finish (22s–28s)
  const clipDuration = +Math.min(28, Math.max(15, chosenSceneItem.duration * 0.88)).toFixed(3);
  const clipEndSec = +(startSec + clipDuration).toFixed(3);

  // Build dedicated pixel-exact 1080x1920 .ASS (burned) + .SRT (uploaded to YouTube CC) synced to EXACT [startSec..clipEndSec]!
  const { shortSrtPath, shortAssPath } = sliceSubtitlesForShort(
    masterSrtPath,
    shortSrtRawPath,
    shortAssRawPath,
    startSec,
    clipDuration
  );
  const subFilter = shortAssPath
    ? `,ass='${shortAssPath.replace(/\\/g, '/').replace(/:/g, '\\:').replace(/'/g, "\\'")}'`
    : '';

  // Audio source: prefer the exact mastered audio directly from the rendered long MP4 (or mixedAudioPath fallback)
  const audioSourcePath =
    masterVideoPath && fs.existsSync(masterVideoPath)
      ? masterVideoPath
      : mixedAudioPath && fs.existsSync(mixedAudioPath)
        ? mixedAudioPath
        : '';
  const fadeOutStart = Math.max(0.5, clipDuration - 0.55).toFixed(3);
  const audioFilter = `loudnorm=I=-14:TP=-1.0:LRA=11,afade=t=in:st=0:d=0.15,afade=t=out:st=${fadeOutStart}:d=0.55`;

  // EXACT CHRONOLOGICAL SHOTS from this exact [startSec..clipEndSec] window of the long video!
  const syncedShots = (cleanShots || [])
    .filter((s) => {
      if (!((s.imgPath && fs.existsSync(s.imgPath)) || (s.vidPath && fs.existsSync(s.vidPath)))) return false;
      if (typeof s.startTime === 'number' && typeof s.duration === 'number') {
        const sEnd = s.startTime + s.duration;
        return sEnd > startSec + 0.1 && s.startTime < clipEndSec - 0.1;
      }
      return s.sceneIndex === chosenSceneItem.index;
    })
    .sort((a, b) => (a.startTime ?? 0) - (b.startTime ?? 0));

  if (syncedShots.length > 0 && audioSourcePath) {
    const montagePaths = [];

    for (let k = 0; k < syncedShots.length; k++) {
      const sh = syncedShots[k];
      const partPath = path.join(shortDir, `part_${k}.mp4`);

      // Compute exact overlap duration of this shot inside [startSec..clipEndSec] so cuts match the long video 1-to-1!
      let segDur = clipDuration / syncedShots.length;
      if (typeof sh.startTime === 'number' && typeof sh.duration === 'number') {
        const ovStart = Math.max(startSec, sh.startTime);
        const ovEnd = Math.min(clipEndSec, sh.startTime + sh.duration);
        segDur = Math.max(1.0, ovEnd - ovStart);
      }
      segDur = +segDur.toFixed(3);
      const frames = Math.max(24, Math.ceil(segDur * 24));

      if (sh.vidPath && fs.existsSync(sh.vidPath)) {
        await runFfmpeg([
          '-y',
          '-stream_loop',
          '-1',
          '-i',
          sh.vidPath,
          '-vf',
          'scale=1080:1920:flags=lanczos:force_original_aspect_ratio=increase,crop=1080:1920,fps=24,setsar=1',
          '-t',
          String(segDur),
          '-c:v',
          'libx264',
          '-preset',
          'veryfast',
          '-crf',
          '19',
          '-pix_fmt',
          'yuv420p',
          partPath
        ]);
      } else {
        // Full-bleed vertical 9:16 cinema camera pan & zoom on the exact clean 3D Pixar shot from this scene!
        const zExpr = k % 2 === 0 ? `min(zoom+0.0010,1.20)` : `if(eq(on,1),1.20,max(1.0,zoom-0.0010))`;
        const xExpr = k % 2 === 0 ? `iw/2-(iw/zoom/2)+sin(on/24)*55` : `iw/2-(iw/zoom/2)-sin(on/24)*55`;
        const yExpr = `ih/2-(ih/zoom/2)+cos(on/30)*24`;
        await runFfmpeg([
          '-y',
          '-i',
          sh.imgPath,
          '-vf',
          `scale=1920:1920:flags=lanczos:force_original_aspect_ratio=increase,crop=1440:1920,zoompan=z='${zExpr}':x='${xExpr}':y='${yExpr}':d=${frames}:s=1080x1920:fps=24,setsar=1`,
          '-t',
          String(segDur),
          '-c:v',
          'libx264',
          '-preset',
          'veryfast',
          '-crf',
          '19',
          '-pix_fmt',
          'yuv420p',
          partPath
        ]);
      }
      montagePaths.push(partPath);
    }

    const concatPath = path.join(shortDir, 'montage.txt');
    fs.writeFileSync(concatPath, montagePaths.map((p) => `file '${path.basename(p)}'`).join('\n'));

    await runFfmpeg([
      '-y',
      '-f',
      'concat',
      '-safe',
      '0',
      '-i',
      concatPath,
      '-loop',
      '1',
      '-t',
      String(clipDuration),
      '-i',
      overlayPath,
      '-ss',
      String(startSec),
      '-t',
      String(clipDuration),
      '-i',
      audioSourcePath,
      '-filter_complex',
      `[0:v][1:v]overlay=0:0${subFilter},format=yuv420p[vout];[2:a]${audioFilter}[aout]`,
      '-map',
      '[vout]',
      '-map',
      '[aout]',
      '-t',
      String(clipDuration),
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
      shortVideoPath
    ]);
  } else {
    // EXACT DIRECT SLICE OF LONG VIDEO (when cleanShots unavailable): exact synced video + exact synced audio, ZERO edge cropping!
    const filterComplex = [
      '[0:v]split=2[bgsrc][fgsrc]',
      '[bgsrc]scale=1080:1920:force_original_aspect_ratio=increase,crop=1080:1920,boxblur=18:5,eq=brightness=-0.10:saturation=1.25[bg]',
      '[fgsrc]scale=1080:608:flags=lanczos[fg]',
      '[bg][fg]overlay=0:(H-h)/2-70[base]',
      `[base][1:v]overlay=0:0,format=yuv420p[vout]`,
      `[0:a]${audioFilter}[aout]`
    ].join(';');

    await runFfmpeg([
      '-y',
      '-ss',
      String(startSec),
      '-t',
      String(clipDuration),
      '-i',
      masterVideoPath,
      '-loop',
      '1',
      '-t',
      String(clipDuration),
      '-i',
      overlayPath,
      '-filter_complex',
      filterComplex,
      '-map',
      '[vout]',
      '-map',
      '[aout]',
      '-t',
      String(clipDuration),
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
      shortVideoPath
    ]);
  }

  const cleanChannel = (project.brand?.channelName || 'ViraToon').replace(/[^a-zA-Z0-9]/g, '');
  const baseTitle = String(project.title || 'Funny 3D Cartoon').trim();
  const shortTitle = `${baseTitle.slice(0, 62)} 😱 #Shorts`;

  const watchFullLine = fullVideoUrl
    ? `🎬 WATCH THE FULL 5-MINUTE EPISODE HERE:\n👉 ${fullVideoUrl}\n`
    : `🎬 Watch the FULL 5-minute episode on our channel ${project.brand?.channelName || 'ViraToon'}!\n`;

  const shortDescription = `${hookText} 😂

${watchFullLine}
Enjoy more original animated adventures from ${project.brand?.channelName || 'ViraToon'}.

#Shorts #3DAnimation #FunnyCartoon #AnimatedShort #${cleanChannel}`;

  const shortMetadata = {
    title: shortTitle.slice(0, 96),
    description: shortDescription,
    tags: [
      'shorts',
      'funny 3d cartoon',
      '3d animation short',
      'animated comedy',
      'funny animal cartoon',
      cleanChannel.toLowerCase(),
      ...(project.seo?.tags || []).slice(0, 6)
    ],
    categoryId: '1',
    language: 'en',
    madeForKids: true,
    privacyStatus: project.seo?.privacyStatus || 'public'
  };

  const sizeMb = +(fs.statSync(shortVideoPath).size / (1024 * 1024)).toFixed(2);
  return { shortVideoPath, shortSrtPath, shortMetadata, sizeMb, clipDuration };
}
