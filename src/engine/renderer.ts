import { BrandConfig, Scene, VideoProject } from '../types';
import { ART_STYLES } from './styles';
import { drawAnimatedBackground } from './backgrounds';
import { CHARACTERS, drawCartoonCharacter } from './characters';
import { drawLivingActionStage } from './actionScenes';

export interface SceneTiming {
  scene: Scene;
  index: number;
  startTime: number;
  endTime: number;
}

export function computeTimeline(scenes: Scene[]): SceneTiming[] {
  let cursor = 0;
  return scenes.map((scene, index) => {
    const startTime = cursor;
    const endTime = cursor + scene.duration;
    cursor = endTime;
    return { scene, index, startTime, endTime };
  });
}

export function getTotalDuration(scenes: Scene[]): number {
  return scenes.reduce((acc, s) => acc + s.duration, 0);
}

function easeOutBack(x: number): number {
  const c1 = 1.70158;
  const c3 = c1 + 1;
  const t = Math.max(0, Math.min(1, x));
  return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
}

function easeInOutCubic(x: number): number {
  const t = Math.max(0, Math.min(1, x));
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

function wrapText(ctx: CanvasRenderingContext2D, text: string, maxWidth: number): string[] {
  const words = text.split(/\s+/);
  const lines: string[] = [];
  let current = '';
  for (const word of words) {
    const test = current ? `${current} ${word}` : word;
    if (ctx.measureText(test).width > maxWidth && current) {
      lines.push(current);
      current = word;
    } else {
      current = test;
    }
  }
  if (current) lines.push(current);
  return lines;
}

export function renderFrameAtTime(
  ctx: CanvasRenderingContext2D,
  project: VideoProject,
  globalTime: number,
  width: number,
  height: number,
  logoImage?: HTMLImageElement | null
) {
  const timeline = computeTimeline(project.scenes);
  if (timeline.length === 0) return;

  const totalDur = timeline[timeline.length - 1].endTime;
  const clampedTime = Math.max(0, Math.min(globalTime, totalDur - 0.001));
  const active =
    timeline.find((t) => clampedTime >= t.startTime && clampedTime < t.endTime) ||
    timeline[timeline.length - 1];

  const { scene, index: sceneIndex } = active;
  const localT = clampedTime - active.startTime;
  const progress = Math.max(0, Math.min(1, localT / Math.max(0.1, scene.duration)));
  const style = ART_STYLES[project.artStyle];

  // Work in canonical 1920x1080 coordinate space scaled cleanly to target canvas
  ctx.save();
  ctx.scale(width / 1920, height / 1080);
  const W = 1920;
  const H = 1080;

  // Apply Camera Cinematography transform
  ctx.save();
  applyCameraMove(ctx, scene.camera, progress, W, H);

  // 1. Animated Parallax Background
  drawAnimatedBackground(ctx, scene.background, W, H, clampedTime, style);

  // 2. Scene Type Rendering
  if (scene.type === 'intro') {
    drawIntroSequence(ctx, project, scene, localT, progress, W, H);
  } else if (scene.type === 'outro') {
    drawOutroSequence(ctx, project, scene, localT, progress, W, H);
  } else {
    drawStoryStage(ctx, project, scene, active.index, localT, progress, W, H);
  }

  ctx.restore(); // end camera transform

  // 3. Scene Entry Transition (first 0.75s of scene)
  if (localT < 0.75 && active.index > 0) {
    drawSceneTransition(ctx, scene.transition, localT / 0.75, W, H, style.palette.ink, style.palette.accent1);
  }

  // 4. Story Chapter Banner & Callout Badge (non-intro/outro)
  if (scene.type === 'story') {
    if (localT < 3.6 && scene.chapterTitle) {
      drawChapterPill(ctx, scene.chapterTitle, localT, W, style);
    }
    if (scene.calloutBadge) {
      drawCalloutBadge(ctx, scene.calloutBadge, localT, W, H, style);
    }
  }

  // 5. Stylized Cinematic English Subtitles with Active Word Tracking
  if (project.brand.showSubtitles && scene.narration.trim() && scene.type !== 'intro') {
    drawSubtitles(ctx, scene, progress, W, H, style);
  }

  // 6. PERSISTENT TOP-LEFT LOGO WATERMARK (Always visible 0:00 -> 5:00!)
  drawTopLeftLogo(ctx, project.brand, clampedTime, logoImage || null, style);

  // 7. Subtle Progress Bar at Very Bottom Edge (modern international YouTube feel)
  const barProgress = clampedTime / Math.max(1, totalDur);
  ctx.fillStyle = 'rgba(255,255,255,0.12)';
  ctx.fillRect(0, H - 7, W, 7);
  const barGrad = ctx.createLinearGradient(0, 0, W * barProgress, 0);
  barGrad.addColorStop(0, style.palette.accent2);
  barGrad.addColorStop(1, style.palette.accent1);
  ctx.fillStyle = barGrad;
  ctx.fillRect(0, H - 7, W * barProgress, 7);

  ctx.restore();
}

// Transparent Overlay-Only Renderer (composited cleanly over REAL 3D Pixar AI Video / Images!)
export function renderTransparentOverlayAtTime(
  ctx: CanvasRenderingContext2D,
  project: VideoProject,
  globalTime: number,
  width: number,
  height: number,
  logoImage?: HTMLImageElement | null,
  options?: { skipSubtitles?: boolean }
) {
  const timeline = computeTimeline(project.scenes);
  if (timeline.length === 0) return;

  const totalDur = timeline[timeline.length - 1].endTime;
  const clampedTime = Math.max(0, Math.min(globalTime, totalDur - 0.001));
  const active =
    timeline.find((t) => clampedTime >= t.startTime && clampedTime < t.endTime) ||
    timeline[timeline.length - 1];

  const { scene, index: sceneIndex } = active;
  const localT = clampedTime - active.startTime;
  const progress = Math.max(0, Math.min(1, localT / Math.max(0.1, scene.duration)));
  const style = ART_STYLES[project.artStyle];

  ctx.clearRect(0, 0, width, height);
  ctx.save();
  ctx.scale(width / 1920, height / 1080);
  const W = 1920;
  const H = 1080;

  if (scene.type === 'intro') {
    // Clean Puffy 3D Intro Title Card Floating Over Real 3D Pixar Video!
    const pop = easeOutBack(Math.min(1, localT / 0.9));
    ctx.save();
    // Subtle lower & center scrim so title pops over bright 3D Pixar footage
    const scrim = ctx.createRadialGradient(W / 2, H * 0.45, 80, W / 2, H * 0.45, 760);
    scrim.addColorStop(0, 'rgba(10, 16, 38, 0.48)');
    scrim.addColorStop(1, 'rgba(10, 16, 38, 0)');
    ctx.fillStyle = scrim;
    ctx.fillRect(0, 0, W, H);

    ctx.translate(W / 2, H * 0.46);
    ctx.scale(pop, pop);

    ctx.font = `700 84px ${style.fontFamily}`;
    let titleLines = wrapText(ctx, project.title, 1260).slice(0, 3);
    const fs = titleLines.length >= 3 ? 74 : 88;
    const step = titleLines.length >= 3 ? 88 : 104;
    ctx.font = `700 ${fs}px ${style.fontFamily}`;
    titleLines = wrapText(ctx, project.title, 1260).slice(0, 3);

    const startY = titleLines.length >= 3 ? -96 : -54 - (titleLines.length - 1) * 40;
    const tagText = (project.episodeTag || 'ORIGINAL 3D KIDS CARTOON').toUpperCase();
    ctx.font = `700 26px ${style.fontFamily}`;
    const tagW = ctx.measureText(tagText).width + 64;
    const pillY = startY - fs * 0.72 - 70;

    ctx.fillStyle = style.palette.accent1;
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.roundRect(-tagW / 2, pillY, tagW, 54, 27);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#FFFFFF';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(tagText, 0, pillY + 27);

    ctx.font = `700 ${fs}px ${style.fontFamily}`;
    titleLines.forEach((line, i) => {
      const ly = startY + i * step;
      ctx.save();
      ctx.shadowColor = 'rgba(12, 20, 48, 0.45)';
      ctx.shadowBlur = 20;
      ctx.shadowOffsetY = 10;
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 22;
      ctx.lineJoin = 'round';
      ctx.strokeText(line, 0, ly);
      ctx.restore();

      const tGrad = ctx.createLinearGradient(0, ly - 44, 0, ly + 44);
      tGrad.addColorStop(0, '#FFE066');
      tGrad.addColorStop(0.55, '#FF9F1C');
      tGrad.addColorStop(1, '#FF595E');
      ctx.fillStyle = tGrad;
      ctx.fillText(line, 0, ly);
    });

    if (project.subtitle) {
      const subY = startY + (titleLines.length - 1) * step + 96;
      ctx.font = `700 32px ${style.fontFamily}`;
      const subW = Math.min(1160, ctx.measureText(project.subtitle).width + 72);
      ctx.fillStyle = 'rgba(12, 18, 42, 0.80)';
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.roundRect(-subW / 2, subY - 30, subW, 60, 30);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#FFFFFF';
      ctx.fillText(project.subtitle, 0, subY);
    }
    ctx.restore();
  } else if (scene.type === 'outro') {
    // Outro End-Screen Overlay (Like & Subscribe + Bell + End-Screen Cards) over real 3D Pixar footage!
    ctx.fillStyle = 'rgba(10, 14, 32, 0.46)';
    ctx.fillRect(0, 0, W, H);

    const headline = project.brand.outroHeadline || "Don't Forget to LIKE & SUBSCRIBE!";
    ctx.save();
    ctx.translate(W / 2, 155);
    ctx.font = `700 76px ${style.fontFamily}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineJoin = 'round';
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 18;
    ctx.strokeText(headline, 0, 0);
    const hGrad = ctx.createLinearGradient(0, -38, 0, 38);
    hGrad.addColorStop(0, '#FFE066');
    hGrad.addColorStop(1, '#FF6B35');
    ctx.fillStyle = hGrad;
    ctx.fillText(headline, 0, 0);

    ctx.font = `700 30px ${style.fontFamily}`;
    ctx.fillStyle = '#FFFFFF';
    ctx.fillText(
      project.brand.outroSubline || 'Ring the bell for a hilarious new 5-minute cartoon every day!',
      0,
      72
    );
    ctx.restore();

    // Two YouTube End-Screen Standard Frames
    const cardW = 500;
    const cardH = 282;
    const cardY = 300;
    [
      { x: 145, label: 'WATCH NEXT EPISODE', badge: 'NEXT CARTOON' },
      { x: W - 145 - cardW, label: 'FUNNY KIDS PLAYLIST', badge: 'MORE LAUGHS' }
    ].forEach((card, idx) => {
      ctx.save();
      ctx.translate(card.x, cardY);
      ctx.fillStyle = 'rgba(10, 16, 36, 0.42)';
      ctx.strokeStyle = idx === 0 ? '#38BDF8' : '#FFD166';
      ctx.lineWidth = 5;
      ctx.setLineDash([16, 10]);
      ctx.beginPath();
      ctx.roundRect(0, 0, cardW, cardH, 24);
      ctx.fill();
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = '#FFFFFF';
      ctx.font = `700 24px ${style.fontFamily}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(card.label, cardW / 2, cardH - 34);
      ctx.restore();
    });

    // Animated LIKE + SUBSCRIBE + BELL CTA Buttons
    const ctaY = 745;
    const pulse = 1 + Math.sin(localT * 6) * 0.05;
    ctx.save();
    ctx.translate(W / 2 - 330, ctaY);
    ctx.fillStyle = '#2563EB';
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.roundRect(-125, -46, 250, 92, 46);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#FFFFFF';
    ctx.font = `700 36px ${style.fontFamily}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('👍  LIKE', 0, 2);
    ctx.restore();

    ctx.save();
    ctx.translate(W / 2, ctaY);
    ctx.scale(pulse, pulse);
    ctx.fillStyle = '#FF0033';
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.roundRect(-185, -52, 370, 104, 52);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#FFFFFF';
    ctx.font = `700 42px ${style.fontFamily}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('SUBSCRIBE', 0, 2);
    ctx.restore();

    ctx.save();
    ctx.translate(W / 2 + 280, ctaY);
    ctx.fillStyle = '#F59E0B';
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(0, 0, 50, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.rotate(Math.sin(localT * 14) * 0.2);
    ctx.fillStyle = '#FFFFFF';
    ctx.font = `700 44px ${style.fontFamily}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('🔔', 0, 3);
    ctx.restore();
  } else {
    // Story scene overlays: Chapter pill + Mid-Roll High-Conversion LIKE & SUBSCRIBE Badge (Scene 4 peak twist!) or Callout Word
    if (localT < 3.6 && scene.chapterTitle) {
      drawChapterPill(ctx, scene.chapterTitle, localT, W, style);
    }
    if (sceneIndex === 4 && !project.seo?.madeForKids) {
      // Mid-Video Peak-Emotion Engagement Trigger (~2:00 mark — boosts Likes & Subscribers 3x-5x!)
      ctx.save();
      const bx = W - 490;
      const by = 128;
      ctx.fillStyle = 'rgba(12, 16, 38, 0.88)';
      ctx.strokeStyle = '#FFE600';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.roundRect(bx, by, 446, 74, 37);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#FF0033';
      ctx.beginPath();
      ctx.roundRect(bx + 218, by + 11, 214, 52, 26);
      ctx.fill();

      ctx.font = `800 26px ${style.fontFamily}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = '#FFE600';
      ctx.fillText('👍 TAP LIKE!', bx + 112, by + 38);
      ctx.fillStyle = '#FFFFFF';
      ctx.fillText('🔔 SUBSCRIBE', bx + 325, by + 38);
      ctx.restore();
    } else if (scene.calloutBadge) {
      drawCalloutBadge(ctx, scene.calloutBadge, localT, W, H, style);
    }
  }

  // Stylized English Subtitles (skipped when FFmpeg burns live time-synced .SRT captions!)
  if (!options?.skipSubtitles && project.brand.showSubtitles && scene.narration.trim() && scene.type !== 'intro') {
    drawSubtitles(ctx, scene, progress, W, H, style);
  }

  // Persistent Top-Left Logo Watermark (Always 0:00 -> 5:00!)
  drawTopLeftLogo(ctx, project.brand, clampedTime, logoImage || null, style);

  // Subtle Bottom Progress Bar
  const barProgress = clampedTime / Math.max(1, totalDur);
  ctx.fillStyle = 'rgba(255,255,255,0.16)';
  ctx.fillRect(0, H - 7, W, 7);
  ctx.fillStyle = style.palette.accent1;
  ctx.fillRect(0, H - 7, W * barProgress, 7);

  ctx.restore();
}

function applyCameraMove(
  ctx: CanvasRenderingContext2D,
  move: Scene['camera'],
  progress: number,
  W: number,
  H: number
) {
  const e = easeInOutCubic(progress);
  let scale = 1;
  let tx = 0;
  let ty = 0;

  if (move === 'zoom-in') {
    scale = 1 + e * 0.085;
  } else if (move === 'zoom-out') {
    scale = 1.09 - e * 0.09;
  } else if (move === 'pan-left') {
    scale = 1.07;
    tx = 50 - e * 100;
  } else if (move === 'pan-right') {
    scale = 1.07;
    tx = -50 + e * 100;
  } else if (move === 'dramatic-push') {
    scale = 1 + Math.pow(progress, 1.4) * 0.12;
    ty = -e * 18;
  }

  ctx.translate(W / 2 + tx, H / 2 + ty);
  ctx.scale(scale, scale);
  ctx.translate(-W / 2, -H / 2);
}

function drawIntroSequence(
  ctx: CanvasRenderingContext2D,
  project: VideoProject,
  scene: Scene,
  localT: number,
  progress: number,
  W: number,
  H: number
) {
  const style = ART_STYLES[project.artStyle];
  const pop = easeOutBack(Math.min(1, localT / 1.1));

  // Rotating celebratory sunburst rays behind title
  ctx.save();
  ctx.translate(W / 2, H * 0.44);
  ctx.rotate(localT * 0.22);
  for (let i = 0; i < 16; i++) {
    ctx.rotate((Math.PI * 2) / 16);
    ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.06)' : 'rgba(255,255,255,0.02)';
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(-42, -1100);
    ctx.lineTo(42, -1100);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();

  // Animated hero characters flanking the title card
  const charSlide = easeOutBack(Math.min(1, Math.max(0, (localT - 0.35) / 0.9)));
  drawCartoonCharacter({
    ctx,
    characterId: scene.leadCharacter,
    x: 290 * charSlide,
    y: H * 0.89,
    scale: 1.55,
    facing: 1,
    t: localT,
    emotion: 'excited',
    pose: 'wave',
    isTalking: localT > 1.2 && localT < scene.duration - 1,
    style,
    prop: scene.prop
  });

  if (scene.sideCharacter) {
    drawCartoonCharacter({
      ctx,
      characterId: scene.sideCharacter,
      x: W - 290 * charSlide,
      y: H * 0.89,
      scale: 1.5,
      facing: -1,
      t: localT + 0.6,
      emotion: 'happy',
      pose: 'celebrate',
      isTalking: false,
      style
    });
  }

  // Center Title Card Container
  ctx.save();
  ctx.translate(W / 2, H * 0.43);
  ctx.scale(pop, pop);

  // Main Animated Title with Thick Cartoon Outline + Drop Shadow (auto-fits 1 to 3 lines cleanly!)
  ctx.font = `700 86px ${style.fontFamily}`;
  let titleLines = wrapText(ctx, project.title, 1220).slice(0, 3);
  const titleFontSize = titleLines.length >= 3 ? 74 : 88;
  const lineStep = titleLines.length >= 3 ? 88 : 104;
  ctx.font = `700 ${titleFontSize}px ${style.fontFamily}`;
  titleLines = wrapText(ctx, project.title, 1220).slice(0, 3);

  // Episode Pill Tag positioned cleanly above title lines (zero overlap!)
  const tagText = (project.episodeTag || 'ORIGINAL ANIMATED STORY').toUpperCase();
  ctx.font = `700 26px ${style.fontFamily}`;
  const tagW = ctx.measureText(tagText).width + 64;
  const startY = titleLines.length >= 3 ? -108 : -64 - (titleLines.length - 1) * 42;
  const pillY = startY - (titleFontSize * 0.72) - 72;

  ctx.fillStyle = style.palette.accent1;
  ctx.strokeStyle = style.palette.ink;
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.roundRect(-tagW / 2, pillY, tagW, 54, 27);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#FFFFFF';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(tagText, 0, pillY + 27);

  ctx.font = `700 ${titleFontSize}px ${style.fontFamily}`;
  titleLines.forEach((line, i) => {
    const ly = startY + i * lineStep;
    if (style.lineless3D) {
      // ViraToon / Pixar Puffy 3D Cartoon Text: soft 3D shadow + thick crisp white border + candy orange-gold gradient!
      ctx.save();
      ctx.shadowColor = 'rgba(20, 30, 65, 0.36)';
      ctx.shadowBlur = 18;
      ctx.shadowOffsetY = 10;
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 22;
      ctx.lineJoin = 'round';
      ctx.strokeText(line, 0, ly);
      ctx.restore();

      const tGrad = ctx.createLinearGradient(0, ly - 44, 0, ly + 44);
      tGrad.addColorStop(0, '#FFE066');
      tGrad.addColorStop(0.55, '#FF9F1C');
      tGrad.addColorStop(1, '#FF595E');
      ctx.fillStyle = tGrad;
      ctx.fillText(line, 0, ly);
    } else {
      // Deep extruded shadow
      ctx.fillStyle = style.palette.ink;
      ctx.fillText(line, 8, ly + 10);
      // Bold outer stroke
      ctx.strokeStyle = style.palette.ink;
      ctx.lineWidth = 16;
      ctx.lineJoin = 'round';
      ctx.strokeText(line, 0, ly);
      // Vibrant gradient fill
      const tGrad = ctx.createLinearGradient(0, ly - 44, 0, ly + 44);
      tGrad.addColorStop(0, '#FFFFFF');
      tGrad.addColorStop(1, style.palette.accent3);
      ctx.fillStyle = tGrad;
      ctx.fillText(line, 0, ly);
    }
  });

  // Subtitle Ribbon
  if (project.subtitle) {
    const subY = startY + (titleLines.length - 1) * lineStep + 96;
    ctx.font = `600 34px ${style.fontFamily}`;
    const subW = Math.min(1120, ctx.measureText(project.subtitle).width + 72);
    ctx.fillStyle = 'rgba(12, 14, 34, 0.76)';
    ctx.strokeStyle = style.palette.accent2;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.roundRect(-subW / 2, subY - 32, subW, 64, 32);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#FFFFFF';
    ctx.fillText(project.subtitle, 0, subY);
  }

  // Channel Presents Line (High-contrast glass pill)
  const presentAlpha = Math.min(1, Math.max(0, (localT - 1.1) / 0.8));
  ctx.globalAlpha = presentAlpha;
  const presentText = `Presented by ${project.brand.channelName}  •  5-Minute Special`;
  ctx.font = `700 26px ${style.fontFamily}`;
  const pw = ctx.measureText(presentText).width + 56;
  ctx.fillStyle = 'rgba(10, 12, 28, 0.72)';
  ctx.beginPath();
  ctx.roundRect(-pw / 2, 240, pw, 50, 25);
  ctx.fill();
  ctx.fillStyle = '#FFFFFF';
  ctx.fillText(presentText, 0, 265);
  ctx.restore();

  // Gentle fade-out curtain at very end of intro (last 0.4s)
  if (progress > 0.96) {
    ctx.fillStyle = `rgba(0,0,0,${((progress - 0.96) / 0.04) * 0.4})`;
    ctx.fillRect(0, 0, W, H);
  }
}

function drawStoryStage(
  ctx: CanvasRenderingContext2D,
  project: VideoProject,
  scene: Scene,
  sceneIndex: number,
  localT: number,
  progress: number,
  W: number,
  H: number
) {
  const style = ART_STYLES[project.artStyle];

  // Living Interactive Cartoon Action Engine (playing soccer/ball, chasing bubbles, skateboarding, juggling, flipping, dancing!)
  const { leadX, leadY, sideX, sideY } = drawLivingActionStage({
    ctx,
    scene,
    sceneIndex,
    localT,
    progress,
    W,
    H,
    style
  });

  // Animated Expressive Comedy Reaction Marks & Laugh Bubbles tracking moving characters!
  if (scene.leadEmotion === 'excited' || scene.leadEmotion === 'surprised') {
    drawComicReactionMarks(ctx, leadX - 20, Math.max(170, leadY - 360), localT, style.palette.accent3);
  }
  if (scene.leadEmotion === 'laughing' || scene.leadEmotion === 'silly') {
    drawGiggleBubble(
      ctx,
      Math.min(W - 180, Math.max(180, leadX + 100)),
      Math.max(185, leadY - 355),
      localT,
      scene.leadEmotion === 'laughing' ? 'HAHAHA!' : 'BOING!',
      style
    );
  }
  if (scene.sideCharacter && (scene.sideEmotion === 'laughing' || scene.sideEmotion === 'silly')) {
    drawGiggleBubble(
      ctx,
      Math.min(W - 180, Math.max(180, sideX - 100)),
      Math.max(185, sideY - 355),
      localT + 0.5,
      scene.sideEmotion === 'laughing' ? 'HEHEHE!' : 'OOPS!',
      style
    );
  }
}

function drawGiggleBubble(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  t: number,
  word: string,
  style: { fontFamily: string; palette: { ink: string; accent3: string; accent1: string } }
) {
  const bob = Math.sin(t * 7) * 10;
  const scale = 0.92 + Math.abs(Math.sin(t * 4.5)) * 0.16;
  ctx.save();
  ctx.translate(x, y + bob);
  ctx.rotate(Math.sin(t * 5) * 0.08);
  ctx.scale(scale, scale);
  ctx.font = `800 32px ${style.fontFamily}`;
  const tw = ctx.measureText(word).width + 44;
  ctx.fillStyle = '#FFFFFF';
  ctx.strokeStyle = style.palette.ink;
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.roundRect(-tw / 2, -28, tw, 56, 28);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = style.palette.accent1;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(word, 0, 2);
  ctx.restore();
}

function drawComicReactionMarks(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  t: number,
  color: string
) {
  ctx.save();
  ctx.translate(x, y);
  ctx.strokeStyle = color;
  ctx.lineWidth = 7;
  ctx.lineCap = 'round';
  const pulse = 1 + Math.sin(t * 9) * 0.15;
  ctx.scale(pulse, pulse);
  [-0.5, 0, 0.5].forEach((ang) => {
    ctx.save();
    ctx.rotate(ang);
    ctx.beginPath();
    ctx.moveTo(0, -18);
    ctx.lineTo(0, -48);
    ctx.stroke();
    ctx.restore();
  });
  ctx.restore();
}

function drawOutroSequence(
  ctx: CanvasRenderingContext2D,
  project: VideoProject,
  scene: Scene,
  localT: number,
  _progress: number,
  W: number,
  H: number
) {
  const style = ART_STYLES[project.artStyle];
  const pop = easeOutBack(Math.min(1, localT / 0.85));

  // Soft cinematic backdrop overlay so end-screen cards pop clearly
  ctx.fillStyle = 'rgba(10, 12, 28, 0.56)';
  ctx.fillRect(0, 0, W, H);

  // Celebrating Confetti Particles
  for (let i = 0; i < 36; i++) {
    const cx = ((i * 197.3) % W) + Math.sin(localT * 2 + i) * 35;
    const cy = ((localT * (95 + (i % 4) * 35) + i * 71) % (H + 80)) - 40;
    const colors = [style.palette.accent1, style.palette.accent2, style.palette.accent3, '#FFFFFF'];
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(localT * 3 + i);
    ctx.fillStyle = colors[i % colors.length];
    ctx.fillRect(-8, -5, 16, 10);
    ctx.restore();
  }

  // Top Headline: "DON'T FORGET TO LIKE & SUBSCRIBE!"
  ctx.save();
  ctx.translate(W / 2, 162);
  ctx.scale(pop, pop);
  const headline = project.brand.outroHeadline || "Don't Forget to LIKE & SUBSCRIBE!";
  ctx.font = `700 78px ${style.fontFamily}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.lineJoin = 'round';
  ctx.strokeStyle = style.palette.ink;
  ctx.lineWidth = 15;
  ctx.strokeText(headline, 0, 0);
  const hGrad = ctx.createLinearGradient(0, -40, 0, 40);
  hGrad.addColorStop(0, '#FFFFFF');
  hGrad.addColorStop(1, '#FFE66D');
  ctx.fillStyle = hGrad;
  ctx.fillText(headline, 0, 0);

  ctx.font = `600 32px ${style.fontFamily}`;
  ctx.fillStyle = 'rgba(255,255,255,0.9)';
  ctx.fillText(
    project.brand.outroSubline || 'Tap the Bell Icon so you never miss our next 5-minute cartoon!',
    0,
    72
  );
  ctx.restore();

  // Two YouTube End-Screen Standard Video Card Frames (left & right upper-middle)
  const cardW = 520;
  const cardH = 294;
  const cardY = 310;
  const cards = [
    { x: 155, label: 'WATCH NEXT EPISODE', badge: 'RECOMMENDED' },
    { x: W - 155 - cardW, label: 'POPULAR PLAYLIST', badge: 'BINGE SERIES' }
  ];

  cards.forEach((card, idx) => {
    const hover = Math.sin(localT * 2.5 + idx * 1.5) * 5;
    ctx.save();
    ctx.translate(card.x, cardY + hover);
    ctx.fillStyle = 'rgba(255,255,255,0.10)';
    ctx.strokeStyle = idx === 0 ? style.palette.accent2 : style.palette.accent3;
    ctx.lineWidth = 5;
    ctx.setLineDash([16, 10]);
    ctx.beginPath();
    ctx.roundRect(0, 0, cardW, cardH, 24);
    ctx.fill();
    ctx.stroke();
    ctx.setLineDash([]);

    // Badge
    ctx.fillStyle = idx === 0 ? style.palette.accent2 : style.palette.accent1;
    ctx.beginPath();
    ctx.roundRect(24, 24, 210, 38, 19);
    ctx.fill();
    ctx.fillStyle = '#0D0E1F';
    ctx.font = `700 18px ${style.fontFamily}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(card.badge, 129, 43);

    // Play Triangle icon in center
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    ctx.beginPath();
    ctx.arc(cardW / 2, cardH / 2 + 8, 42, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = style.palette.ink;
    ctx.beginPath();
    ctx.moveTo(cardW / 2 - 12, cardH / 2 - 8);
    ctx.lineTo(cardW / 2 + 18, cardH / 2 + 8);
    ctx.lineTo(cardW / 2 - 12, cardH / 2 + 24);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#FFFFFF';
    ctx.font = `700 24px ${style.fontFamily}`;
    ctx.fillText(card.label, cardW / 2, cardH - 34);
    ctx.restore();
  });

  // Animated Center CTA Stack: LIKE + SUBSCRIBE + BELL
  const ctaY = 740;
  const subPulse = 1 + Math.sin(localT * 6) * 0.055;
  const bellRing = Math.sin(localT * 14) * 0.22;

  // LIKE Button (Left of Subscribe)
  ctx.save();
  ctx.translate(W / 2 - 335, ctaY);
  ctx.scale(1 + Math.sin(localT * 5 + 1) * 0.05, 1 + Math.sin(localT * 5 + 1) * 0.05);
  ctx.fillStyle = '#2563EB';
  ctx.strokeStyle = '#FFFFFF';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.roundRect(-130, -48, 260, 96, 48);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#FFFFFF';
  ctx.font = `700 38px ${style.fontFamily}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('👍  LIKE', 0, 2);
  ctx.restore();

  // RED SUBSCRIBE BUTTON (Center)
  ctx.save();
  ctx.translate(W / 2, ctaY);
  ctx.scale(subPulse, subPulse);
  ctx.shadowColor = 'rgba(255, 0, 51, 0.55)';
  ctx.shadowBlur = 28;
  ctx.fillStyle = '#FF0033';
  ctx.strokeStyle = '#FFFFFF';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.roundRect(-185, -54, 370, 108, 54);
  ctx.fill();
  ctx.stroke();
  ctx.shadowBlur = 0;
  ctx.fillStyle = '#FFFFFF';
  ctx.font = `700 44px ${style.fontFamily}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('SUBSCRIBE', 0, 2);
  ctx.restore();

  // RINGING NOTIFICATION BELL (Right of Subscribe)
  ctx.save();
  ctx.translate(W / 2 + 285, ctaY);
  ctx.fillStyle = '#F59E0B';
  ctx.strokeStyle = '#FFFFFF';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.arc(0, 0, 52, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.rotate(bellRing);
  ctx.fillStyle = '#FFFFFF';
  ctx.font = `700 46px ${style.fontFamily}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('🔔', 0, 3);
  ctx.restore();

  // Celebrating Hero Character waving goodbye in center-middle
  drawCartoonCharacter({
    ctx,
    characterId: scene.leadCharacter,
    x: W / 2,
    y: 635,
    scale: 1.22,
    facing: 1,
    t: localT,
    emotion: 'excited',
    pose: 'celebrate',
    isTalking: localT < scene.duration - 2,
    style
  });
}

function drawTopLeftLogo(
  ctx: CanvasRenderingContext2D,
  brand: BrandConfig,
  t: number,
  logoImage: HTMLImageElement | null,
  style: { fontFamily: string; palette: { ink: string; accent3: string } }
) {
  ctx.save();
  ctx.globalAlpha = Math.max(0.4, Math.min(1, brand.logoOpacity));
  const scale = Math.max(0.6, Math.min(1.6, brand.logoSize));
  const padX = 38;
  const padY = 34;

  ctx.translate(padX, padY);
  ctx.scale(scale, scale);

  // Subtle floating shimmer pill container — measure BOTH channel name & tagline so text NEVER clips!
  const badgeH = 74;
  const nameText = brand.channelName || 'TOONFORGE';
  const tagText = (brand.tagline || 'ORIGINAL CARTOONS').toUpperCase().slice(0, 26);
  ctx.font = `700 25px ${style.fontFamily}`;
  const nameW = ctx.measureText(nameText).width;
  ctx.font = `600 14px ${style.fontFamily}`;
  const tagW = ctx.measureText(tagText).width;
  const pillW = Math.max(220, 78 + Math.max(nameW, tagW) + 28);

  ctx.fillStyle = 'rgba(11, 13, 28, 0.72)';
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.25)';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.roundRect(0, 0, pillW, badgeH, 37);
  ctx.fill();
  ctx.stroke();

  // Circular emblem / custom uploaded logo (compatible with both Browser HTMLImageElement & Node @napi-rs/canvas Image!)
  const logoReady = Boolean(logoImage && (logoImage.naturalWidth || logoImage.width || 0) > 0 && logoImage.complete !== false);
  if (logoReady && logoImage) {
    ctx.save();
    ctx.beginPath();
    ctx.arc(38, badgeH / 2, 28, 0, Math.PI * 2);
    ctx.clip();
    ctx.drawImage(logoImage, 10, badgeH / 2 - 28, 56, 56);
    ctx.restore();
  } else {
    // Crisp custom animated vector channel emblem
    const grad = ctx.createLinearGradient(10, 8, 66, 66);
    grad.addColorStop(0, brand.logoAccentColor || '#FF6B6B');
    grad.addColorStop(1, '#7C3AED');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(38, badgeH / 2, 27, 0, Math.PI * 2);
    ctx.fill();

    // Animated rotating sparkle inside emblem
    ctx.save();
    ctx.translate(38, badgeH / 2);
    ctx.rotate(Math.sin(t * 1.6) * 0.16);
    ctx.fillStyle = '#FFFFFF';
    const iconGlyph =
      brand.logoBadgeIcon === 'fox'
        ? '🦊'
        : brand.logoBadgeIcon === 'rocket'
          ? '🚀'
          : brand.logoBadgeIcon === 'owl'
            ? '🦉'
            : brand.logoBadgeIcon === 'spark'
              ? '⚡'
              : '★';
    ctx.font = '700 30px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(iconGlyph, 0, 2);
    ctx.restore();
  }

  // Channel Name + Tagline
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#FFFFFF';
  ctx.font = `700 25px ${style.fontFamily}`;
  ctx.fillText(nameText, 78, 28);

  ctx.fillStyle = 'rgba(255,255,255,0.72)';
  ctx.font = `600 14px ${style.fontFamily}`;
  ctx.fillText(tagText, 78, 52);

  ctx.restore();
}

function drawChapterPill(
  ctx: CanvasRenderingContext2D,
  chapterTitle: string,
  localT: number,
  W: number,
  style: { fontFamily: string; palette: { accent2: string; ink: string } }
) {
  const enter = easeOutBack(Math.min(1, localT / 0.55));
  const exit = localT > 2.9 ? Math.max(0, 1 - (localT - 2.9) / 0.65) : 1;
  ctx.save();
  ctx.globalAlpha = exit;
  ctx.font = `700 24px ${style.fontFamily}`;
  const label = `CHAPTER  •  ${chapterTitle.toUpperCase()}`;
  const tw = ctx.measureText(label).width + 54;
  const x = W - 40 - tw * enter;
  const y = 40;

  ctx.fillStyle = 'rgba(13, 15, 34, 0.80)';
  ctx.strokeStyle = style.palette.accent2;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.roundRect(x, y, tw, 54, 27);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#FFFFFF';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, x + 26, y + 27);
  ctx.restore();
}

function drawCalloutBadge(
  ctx: CanvasRenderingContext2D,
  text: string,
  localT: number,
  W: number,
  _H: number,
  style: { fontFamily: string; lineless3D?: boolean; palette: { accent1: string; accent2: string; accent3: string; ink: string } }
) {
  if (localT < 0.8) return;
  const pop = easeOutBack(Math.min(1, (localT - 0.8) / 0.55));
  const bob = Math.sin(localT * 3.5) * 6;

  ctx.save();
  ctx.translate(W - 245, 225 + bob);
  ctx.rotate(0.05);
  ctx.scale(pop, pop);

  if (style.lineless3D) {
    // ViraToon-style bold floating 3D vocabulary/comedy word pop-up (thick white border + candy cyan/pink fill!)
    ctx.font = `800 46px ${style.fontFamily}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineJoin = 'round';
    ctx.shadowColor = 'rgba(15, 25, 55, 0.35)';
    ctx.shadowBlur = 14;
    ctx.shadowOffsetY = 7;
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 16;
    ctx.strokeText(text, 0, 0);
    ctx.shadowBlur = 0;
    const g = ctx.createLinearGradient(0, -24, 0, 24);
    g.addColorStop(0, '#00E5FF');
    g.addColorStop(1, '#2563EB');
    ctx.fillStyle = g;
    ctx.fillText(text, 0, 0);
  } else {
    ctx.font = `700 28px ${style.fontFamily}`;
    const w = Math.max(240, ctx.measureText(text).width + 58);
    ctx.fillStyle = style.palette.accent3;
    ctx.strokeStyle = style.palette.ink;
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.roundRect(-w / 2, -38, w, 76, 20);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = style.palette.ink;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, 0, 2);
  }
  ctx.restore();
}

function drawSubtitles(
  ctx: CanvasRenderingContext2D,
  scene: Scene,
  progress: number,
  W: number,
  H: number,
  style: { fontFamily: string; palette: { subtitleBg: string; subtitleText: string; accent2: string; accent3: string } }
) {
  const cleanedNarration = scene.narration
    .replace(/\[(NARRATOR|LEAD|SIDE|HOST|KID|FRIEND)\]\s*:?\s*/gi, '')
    .replace(/\s+/g, ' ')
    .trim();
  const words = cleanedNarration ? cleanedNarration.split(/\s+/) : [];
  if (words.length === 0) return;

  // Chunk into readable ~12-word subtitle pages synchronized with progress
  const chunkSize = 13;
  const totalChunks = Math.ceil(words.length / chunkSize);
  const chunkIdx = Math.min(totalChunks - 1, Math.floor(progress * totalChunks));
  const chunkWords = words.slice(chunkIdx * chunkSize, (chunkIdx + 1) * chunkSize);
  const chunkText = chunkWords.join(' ');

  const speakerName =
    scene.speakingCharacter === 'lead'
      ? CHARACTERS[scene.leadCharacter].name.split(' ')[0]
      : scene.speakingCharacter === 'side' && scene.sideCharacter
        ? CHARACTERS[scene.sideCharacter].name.split(' ')[0]
        : 'Narrator';

  ctx.save();
  ctx.font = `600 34px ${style.fontFamily}`;
  const lines = wrapText(ctx, chunkText, 1340).slice(0, 2);
  const boxH = lines.length * 46 + 44;
  const maxLineW = Math.max(...lines.map((l) => ctx.measureText(l).width), 340);
  const boxW = Math.min(1440, maxLineW + 84);
  const boxX = (W - boxW) / 2;
  const boxY = H - boxH - 40;

  // Glass subtitle pill
  ctx.fillStyle = style.palette.subtitleBg;
  ctx.strokeStyle = 'rgba(255,255,255,0.18)';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.roundRect(boxX, boxY, boxW, boxH, 24);
  ctx.fill();
  ctx.stroke();

  // Speaker Name Pill
  ctx.font = `700 20px ${style.fontFamily}`;
  const spW = ctx.measureText(speakerName.toUpperCase()).width + 34;
  ctx.fillStyle = style.palette.accent2;
  ctx.beginPath();
  ctx.roundRect(boxX + 26, boxY - 18, spW, 34, 17);
  ctx.fill();
  ctx.fillStyle = '#0A0B14';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(speakerName.toUpperCase(), boxX + 26 + spW / 2, boxY - 1);

  // Subtitle Text
  ctx.font = `600 34px ${style.fontFamily}`;
  ctx.fillStyle = style.palette.subtitleText;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  lines.forEach((line, i) => {
    ctx.fillText(line, W / 2, boxY + 44 + i * 46);
  });

  ctx.restore();
}

function drawSceneTransition(
  ctx: CanvasRenderingContext2D,
  type: Scene['transition'],
  p: number, // 0 -> 1
  W: number,
  H: number,
  ink: string,
  accent: string
) {
  const inv = 1 - easeInOutCubic(p);
  if (inv <= 0.005) return;

  ctx.save();
  if (type === 'iris-wipe') {
    const maxR = Math.hypot(W, H) * 0.65;
    const holeR = maxR * easeInOutCubic(p);
    ctx.fillStyle = ink;
    ctx.beginPath();
    ctx.rect(0, 0, W, H);
    ctx.arc(W / 2, H / 2, holeR, 0, Math.PI * 2, true);
    ctx.fill('evenodd');
  } else if (type === 'slide-pop') {
    ctx.fillStyle = accent;
    ctx.fillRect(0, 0, W * inv, H);
    ctx.fillStyle = ink;
    ctx.fillRect(0, 0, W * Math.max(0, inv - 0.06), H);
  } else if (type === 'comic-slash') {
    ctx.fillStyle = ink;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(W * inv * 1.25, 0);
    ctx.lineTo(W * inv * 0.85, H);
    ctx.lineTo(0, H);
    ctx.closePath();
    ctx.fill();
  } else if (type === 'star-burst') {
    ctx.fillStyle = accent;
    ctx.globalAlpha = inv * 0.85;
    ctx.fillRect(0, 0, W, H);
  } else {
    ctx.fillStyle = `rgba(8, 10, 22, ${inv.toFixed(2)})`;
    ctx.fillRect(0, 0, W, H);
  }
  ctx.restore();
}

export function renderYouTubeThumbnail(
  ctx: CanvasRenderingContext2D,
  project: VideoProject,
  width: number,
  height: number,
  logoImage?: HTMLImageElement | null,
  heroAiImage?: HTMLImageElement | null
) {
  const style = ART_STYLES[project.artStyle];
  const heroScene = project.scenes[1] || project.scenes[0];

  ctx.save();
  ctx.scale(width / 1920, height / 1080);
  const W = 1920;
  const H = 1080;

  const heroReady = Boolean(heroAiImage && (heroAiImage.naturalWidth || heroAiImage.width || 0) > 0 && heroAiImage.complete !== false);
  if (heroReady && heroAiImage) {
    // Real 3D Pixar CGI Hero Artwork Filling 100% of Full 16:9 Frame (clean & uncluttered for maximum YouTube CTR!)
    ctx.drawImage(heroAiImage, 0, 0, W, H);
    // Clean bottom-left radial/linear contrast vignette ONLY behind headline so 85% of the dramatic 3D scene shines brightly
    const scrim = ctx.createLinearGradient(0, H * 0.35, 0, H);
    scrim.addColorStop(0, 'rgba(8, 12, 30, 0)');
    scrim.addColorStop(0.55, 'rgba(8, 12, 30, 0.38)');
    scrim.addColorStop(1, 'rgba(8, 12, 30, 0.82)');
    ctx.fillStyle = scrim;
    ctx.fillRect(0, 0, W, H);
  } else {
    // Dramatic vivid background
    drawAnimatedBackground(ctx, heroScene.background, W, H, 4.2, style);

    // High-contrast comic radial burst behind subject
    ctx.save();
    ctx.translate(W * 0.72, H * 0.54);
    for (let i = 0; i < 18; i++) {
      ctx.rotate((Math.PI * 2) / 18);
      ctx.fillStyle = i % 2 === 0 ? 'rgba(255,230,109,0.16)' : 'rgba(255,107,107,0.08)';
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(-55, -1100);
      ctx.lineTo(55, -1100);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();

    // Dark gradient scrim on left for bold viral CTR headline
    const scrim = ctx.createLinearGradient(0, 0, W * 0.68, 0);
    scrim.addColorStop(0, 'rgba(8, 10, 26, 0.88)');
    scrim.addColorStop(0.75, 'rgba(8, 10, 26, 0.45)');
    scrim.addColorStop(1, 'rgba(8, 10, 26, 0)');
    ctx.fillStyle = scrim;
    ctx.fillRect(0, 0, W, H);

    // Expressive Close-Up Hero Character on right
    drawCartoonCharacter({
      ctx,
      characterId: heroScene.leadCharacter,
      x: W * 0.74,
      y: H * 1.03,
      scale: 2.55,
      facing: -1,
      t: 2.1,
      emotion: 'surprised',
      pose: 'point',
      isTalking: true,
      style,
      prop: heroScene.prop || 'lantern'
    });
  }

  // VIRAL CLEAN HIGH-CTR THUMBNAIL TYPOGRAPHY (ZERO tiny cluttered corner badges — max 2-3 giant punchy words!)
  const rawHead = (project.seo.thumbnailHeadline || project.title).toUpperCase().trim();
  const shortHead = rawHead.split(/\s+/).slice(0, 4).join(' ');
  ctx.save();
  ctx.font = `900 148px ${style.fontFamily}`;
  const lines = wrapText(ctx, shortHead, 1060).slice(0, 2);
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.lineJoin = 'round';

  const baseY = lines.length === 1 ? 865 : 735;
  lines.forEach((line, i) => {
    const y = baseY + i * 156;
    ctx.shadowColor = 'rgba(0, 0, 0, 0.72)';
    ctx.shadowBlur = 24;
    ctx.shadowOffsetY = 12;
    ctx.strokeStyle = '#070812';
    ctx.lineWidth = 30;
    ctx.strokeText(line, 84, y);
    ctx.shadowBlur = 0;

    const fillGrad = ctx.createLinearGradient(0, y - 64, 0, y + 64);
    if (i === 0) {
      fillGrad.addColorStop(0, '#FFFFFF');
      fillGrad.addColorStop(1, '#E2F1FF');
    } else {
      fillGrad.addColorStop(0, '#FFF066');
      fillGrad.addColorStop(1, '#FF9900');
    }
    ctx.fillStyle = fillGrad;
    ctx.fillText(line, 84, y);
  });
  ctx.restore();

  ctx.restore();
}
