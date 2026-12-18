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

function runFfmpeg(args, timeoutMs = 120000) {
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
      else reject(new Error(`FFmpeg Shorts exited ${code}: ${stderr.slice(-400)}`));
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

function renderShortsOverlayPng({ outPath, hookText, channelName, episodeTitle }) {
  ensureFont();
  const W = 1080;
  const H = 1920;
  const canvas = createCanvas(W, H);
  const ctx = canvas.getContext('2d');
  const font = 'ShortsBold, Arial, sans-serif';

  // Top dark gradient vignette so viral hook text pops crisply
  const topGrad = ctx.createLinearGradient(0, 0, 0, 520);
  topGrad.addColorStop(0, 'rgba(8, 11, 28, 0.88)');
  topGrad.addColorStop(0.65, 'rgba(8, 11, 28, 0.45)');
  topGrad.addColorStop(1, 'rgba(8, 11, 28, 0)');
  ctx.fillStyle = topGrad;
  ctx.fillRect(0, 0, W, 520);

  // Bottom dark gradient vignette for Subscribe + Full Episode CTA
  const botGrad = ctx.createLinearGradient(0, H - 540, 0, H);
  botGrad.addColorStop(0, 'rgba(8, 11, 28, 0)');
  botGrad.addColorStop(0.4, 'rgba(8, 11, 28, 0.55)');
  botGrad.addColorStop(1, 'rgba(8, 11, 28, 0.92)');
  ctx.fillStyle = botGrad;
  ctx.fillRect(0, H - 540, W, 540);

  // Top Pill Badge: Channel Brand
  ctx.save();
  ctx.font = `800 34px ${font}`;
  const badgeText = `${String(channelName || 'VIRATOON').toUpperCase()}  •  3D CARTOON`;
  const bw = Math.min(820, ctx.measureText(badgeText).width + 72);
  ctx.fillStyle = '#FF3B5C';
  ctx.beginPath();
  ctx.roundRect((W - bw) / 2, 110, bw, 68, 34);
  ctx.fill();
  ctx.fillStyle = '#FFFFFF';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(badgeText, W / 2, 145);
  ctx.restore();

  // Giant High-CTR Top Viral Hook Headline
  ctx.save();
  ctx.font = `900 76px ${font}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.lineJoin = 'round';
  const hookLines = wrapLines(ctx, (hookText || 'WAIT FOR THE ENDING!!').toUpperCase(), 920).slice(0, 2);
  hookLines.forEach((line, idx) => {
    const y = 265 + idx * 92;
    ctx.strokeStyle = '#0A0D1F';
    ctx.lineWidth = 18;
    ctx.strokeText(line, W / 2, y);
    const g = ctx.createLinearGradient(0, y - 36, 0, y + 36);
    g.addColorStop(0, '#FFFFFF');
    g.addColorStop(1, '#FFE600');
    ctx.fillStyle = g;
    ctx.fillText(line, W / 2, y);
  });
  ctx.restore();

  // Bottom Episode Teaser Title + Full Video CTA Card (kept safely above YouTube Shorts bottom UI!)
  ctx.save();
  const cardW = 920;
  const cardH = 176;
  const cardX = (W - cardW) / 2;
  const cardY = H - 430;
  ctx.fillStyle = 'rgba(14, 18, 42, 0.86)';
  ctx.strokeStyle = '#FFE600';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.roundRect(cardX, cardY, cardW, cardH, 32);
  ctx.fill();
  ctx.stroke();

  ctx.font = `800 34px ${font}`;
  ctx.fillStyle = '#FFE600';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(`FULL 5-MIN EPISODE ON ${String(channelName || 'VIRATOON').toUpperCase()}!`, W / 2, cardY + 56);

  ctx.font = `700 30px ${font}`;
  ctx.fillStyle = '#FFFFFF';
  const shortEpTitle = String(episodeTitle || 'New 3D Cartoon').slice(0, 44);
  ctx.fillText(`"${shortEpTitle}" — LIKE & SUBSCRIBE!`, W / 2, cardY + 118);
  ctx.restore();

  fs.writeFileSync(outPath, canvas.toBuffer('image/png'));
}

export async function generateViralShortTeaser({
  masterVideoPath,
  project,
  workDir,
  fullVideoUrl = '',
  totalDurationSec = 300
}) {
  const shortDir = path.join(workDir, 'short_teaser');
  fs.mkdirSync(shortDir, { recursive: true });

  const overlayPath = path.join(shortDir, 'shorts_overlay.png');
  const shortVideoPath = path.join(shortDir, 'viral_short_9x16.mp4');

  const hookText = project.shortsHook || project.seo?.thumbnailHeadline || 'WAIT FOR THE ENDING!!';
  renderShortsOverlayPng({
    outPath: overlayPath,
    hookText,
    channelName: project.brand?.channelName || 'ViraToon',
    episodeTitle: project.title
  });

  // Pick the funniest action climax clip (~50% into the video, 26 seconds long, strictly < 60s for YouTube Shorts)
  const clipDuration = Math.min(26, Math.max(12, Math.floor(totalDurationSec * 0.6)));
  const startSec = totalDurationSec > 60 ? Math.floor(totalDurationSec * 0.48) : 0;

  // 9:16 Vertical Cinema Layout:
  // 1) Blurred full-bleed animated background (1080x1920)
  // 2) Crisp zoomed 16:9 cartoon foreground centered cleanly (1080x608 -> zoomed 1280x720 center crop to 1080x720) so action looks huge on phones!
  // 3) Crisp top viral hook + bottom Full-Episode Subscribe CTA overlay!
  const filterComplex = [
    '[0:v]split=2[bgsrc][fgsrc]',
    '[bgsrc]scale=1080:1920:force_original_aspect_ratio=increase,crop=1080:1920,boxblur=18:5,eq=brightness=-0.08:saturation=1.25[bg]',
    '[fgsrc]scale=1280:720:force_original_aspect_ratio=increase,crop=1080:720:(iw-1080)/2:0[fg]',
    '[bg][fg]overlay=(W-w)/2:(H-h)/2[base]',
    '[base][1:v]overlay=0:0,format=yuv420p[vout]'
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
    '0:a?',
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
    '-movflags',
    '+faststart',
    '-shortest',
    shortVideoPath
  ]);

  const cleanChannel = (project.brand?.channelName || 'ViraToon').replace(/[^a-zA-Z0-9]/g, '');
  const baseTitle = String(project.title || 'Funny 3D Cartoon').trim();
  const shortTitle = `${baseTitle.slice(0, 62)} 😱 #Shorts`;

  const watchFullLine = fullVideoUrl
    ? `🎬 WATCH THE FULL 5-MINUTE EPISODE HERE:\n👉 ${fullVideoUrl}\n`
    : `🎬 Watch the FULL 5-minute episode on our channel ${project.brand?.channelName || 'ViraToon'}!\n`;

  const shortDescription = `${hookText} 😂

${watchFullLine}
🔔 SUBSCRIBE to ${project.brand?.channelName || 'ViraToon'} for a brand-new 5-minute 3D animated comedy + funny Short every day!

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
    madeForKids: Boolean(project.seo?.madeForKids),
    privacyStatus: project.seo?.privacyStatus || 'public'
  };

  const sizeMb = +(fs.statSync(shortVideoPath).size / (1024 * 1024)).toFixed(2);
  return { shortVideoPath, shortMetadata, sizeMb, clipDuration };
}
