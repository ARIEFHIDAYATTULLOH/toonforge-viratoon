import { ArtStyleSpec, BackgroundId } from '../types';

export interface BackgroundMeta {
  id: BackgroundId;
  name: string;
  mood: string;
}

export const BACKGROUNDS: Record<BackgroundId, BackgroundMeta> = {
  'sunny-meadow-park': { id: 'sunny-meadow-park', name: 'Sunny 3D Meadow Park (Pixar)', mood: 'Bright & Cheerful' },
  'pastel-kitchen': { id: 'pastel-kitchen', name: 'Pastel Sunny Kitchen (Pixar)', mood: 'Warm & Cozy' },
  'enchanted-forest': { id: 'enchanted-forest', name: 'Enchanted Whisper Woods', mood: 'Magical & Cozy' },
  'starlight-observatory': { id: 'starlight-observatory', name: 'Starlight Cosmic Observatory', mood: 'Wonder & Discovery' },
  'treehouse-lab': { id: 'treehouse-lab', name: 'Treehouse Inventor Workshop', mood: 'Clever & Warm' },
  'neon-alley': { id: 'neon-alley', name: 'Neon Rooftop Skyline', mood: 'Bold & Energetic' },
  'coastal-village': { id: 'coastal-village', name: 'Sunlit Cliffside Harbor', mood: 'Breezy & Adventurous' },
  'deep-ocean': { id: 'deep-ocean', name: 'Bioluminescent Coral Reef', mood: 'Mysterious & Vibrant' },
  'desert-ruins': { id: 'desert-ruins', name: 'Golden Dune Ancient Arch', mood: 'Epic & Historic' },
  'cloud-kingdom': { id: 'cloud-kingdom', name: 'Floating Sky Islands', mood: 'Dreamy & Uplifting' }
};

export const BACKGROUND_LIST = Object.values(BACKGROUNDS);

// Deterministic pseudo-random for frame-consistent procedural art
function hash(n: number): number {
  const x = Math.sin(n * 127.1 + 311.7) * 43758.5453123;
  return x - Math.floor(x);
}

export function drawAnimatedBackground(
  ctx: CanvasRenderingContext2D,
  bgId: BackgroundId,
  width: number,
  height: number,
  t: number,
  style: ArtStyleSpec
) {
  ctx.save();

  // 1. Base Atmospheric Sky Gradient
  const skyGrad = ctx.createLinearGradient(0, 0, 0, height);
  if (bgId === 'sunny-meadow-park') {
    skyGrad.addColorStop(0, '#38BDF8');
    skyGrad.addColorStop(0.55, '#BAE6FD');
    skyGrad.addColorStop(1, '#FEF9C3');
  } else if (bgId === 'pastel-kitchen') {
    skyGrad.addColorStop(0, '#E0F2FE');
    skyGrad.addColorStop(1, '#FEF3C7');
  } else if (bgId === 'deep-ocean') {
    skyGrad.addColorStop(0, '#0284C7');
    skyGrad.addColorStop(0.55, '#0EA5E9');
    skyGrad.addColorStop(1, '#0369A1');
  } else if (bgId === 'desert-ruins') {
    skyGrad.addColorStop(0, '#3D2352');
    skyGrad.addColorStop(0.55, '#D96B43');
    skyGrad.addColorStop(1, '#F6B96E');
  } else if (bgId === 'coastal-village' || bgId === 'cloud-kingdom') {
    skyGrad.addColorStop(0, '#277DA1');
    skyGrad.addColorStop(0.55, '#6CCFF6');
    skyGrad.addColorStop(1, '#FFE6A7');
  } else {
    skyGrad.addColorStop(0, style.palette.skyTop);
    skyGrad.addColorStop(1, style.palette.skyBottom);
  }
  ctx.fillStyle = skyGrad;
  ctx.fillRect(0, 0, width, height);

  // 2. Celestial / Atmospheric Backdrop (Sun, Moon, Planets, Twinkling Stars)
  if (bgId === 'starlight-observatory' || bgId === 'neon-alley' || style.id === 'cosmic-kurzgesagt') {
    for (let i = 0; i < 65; i++) {
      const sx = hash(i * 3.1) * width;
      const sy = hash(i * 7.3) * height * 0.68;
      const r = 1.2 + hash(i * 11.7) * 3.0;
      const twinkle = 0.35 + Math.abs(Math.sin(t * (1.2 + hash(i) * 2.5) + i)) * 0.65;
      ctx.fillStyle = `rgba(255, 250, 230, ${twinkle.toFixed(2)})`;
      ctx.beginPath();
      ctx.arc(sx, sy, r, 0, Math.PI * 2);
      ctx.fill();
    }
    // Stylized ringed planet
    const px = width * 0.78;
    const py = height * 0.24 + Math.sin(t * 0.6) * 8;
    const planetGlow = ctx.createRadialGradient(px, py, 20, px, py, 140);
    planetGlow.addColorStop(0, style.palette.glow + '88');
    planetGlow.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = planetGlow;
    ctx.beginPath();
    ctx.arc(px, py, 140, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = style.palette.accent1;
    ctx.beginPath();
    ctx.arc(px, py, 56, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = style.palette.accent3;
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.ellipse(px, py, 98, 22, -0.22, 0, Math.PI * 2);
    ctx.stroke();
  } else {
    // Warm glowing sun / moon with rays
    const sx = width * 0.76;
    const sy = height * 0.22;
    const sunGlow = ctx.createRadialGradient(sx, sy, 20, sx, sy, 220);
    sunGlow.addColorStop(0, 'rgba(255, 243, 176, 0.92)');
    sunGlow.addColorStop(0.35, 'rgba(255, 209, 102, 0.35)');
    sunGlow.addColorStop(1, 'rgba(255, 209, 102, 0)');
    ctx.fillStyle = sunGlow;
    ctx.beginPath();
    ctx.arc(sx, sy, 220, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#FFF3B0';
    ctx.beginPath();
    ctx.arc(sx, sy, 48, 0, Math.PI * 2);
    ctx.fill();
  }

  // 3. Drifting Multi-Layer Cartoon Clouds
  if (bgId !== 'deep-ocean' && bgId !== 'treehouse-lab' && bgId !== 'pastel-kitchen') {
    for (let c = 0; c < 5; c++) {
      const speed = 14 + c * 6;
      const cx = ((hash(c * 17) * (width + 400) + t * speed) % (width + 420)) - 210;
      const cy = height * (0.14 + (c % 3) * 0.11);
      const scale = 0.75 + (c % 3) * 0.35;
      drawStylizedCloud(
        ctx,
        cx,
        cy,
        scale,
        bgId === 'neon-alley'
          ? 'rgba(130, 80, 210, 0.28)'
          : bgId === 'sunny-meadow-park'
            ? 'rgba(255, 255, 255, 0.82)'
            : 'rgba(255, 255, 255, 0.26)'
      );
    }
  }

  // 4. Environment-Specific Parallax Architecture & Landscape
  switch (bgId) {
    case 'sunny-meadow-park':
      drawSunnyMeadow3D(ctx, width, height, t);
      break;
    case 'pastel-kitchen':
      drawPastelKitchen3D(ctx, width, height, t);
      break;
    case 'enchanted-forest':
      drawEnchantedForest(ctx, width, height, t, style);
      break;
    case 'starlight-observatory':
      drawObservatory(ctx, width, height, t, style);
      break;
    case 'treehouse-lab':
      drawTreehouseLab(ctx, width, height, t, style);
      break;
    case 'neon-alley':
      drawNeonSkyline(ctx, width, height, t, style);
      break;
    case 'coastal-village':
      drawCoastalVillage(ctx, width, height, t, style);
      break;
    case 'deep-ocean':
      drawDeepOcean(ctx, width, height, t, style);
      break;
    case 'desert-ruins':
      drawDesertRuins(ctx, width, height, t, style);
      break;
    case 'cloud-kingdom':
      drawCloudKingdom(ctx, width, height, t, style);
      break;
  }

  // 5. Living Animated Background Wildlife (Flapping Birds in Sky / Darting Fish in Ocean!)
  if (bgId === 'deep-ocean') {
    for (let f = 0; f < 5; f++) {
      const dir = f % 2 === 0 ? 1 : -1;
      const fx = dir === 1
        ? ((t * (75 + f * 18) + f * 310) % (width + 200)) - 100
        : width + 100 - ((t * (75 + f * 18) + f * 310) % (width + 200));
      const fy = height * (0.22 + f * 0.11) + Math.sin(t * 2.5 + f) * 18;
      ctx.save();
      ctx.translate(fx, fy);
      ctx.scale(dir, 1);
      ctx.fillStyle = f % 2 === 0 ? '#FFE66D' : '#FF6B6B';
      ctx.beginPath();
      ctx.ellipse(0, 0, 22, 12, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(-18, 0);
      ctx.lineTo(-32, -11);
      ctx.lineTo(-32, 11);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
  } else if (bgId !== 'treehouse-lab' && bgId !== 'pastel-kitchen') {
    // Cheerful flapping cartoon birds soaring across the sky!
    for (let b = 0; b < 4; b++) {
      const bx = ((t * (85 + b * 22) + b * 440) % (width + 260)) - 130;
      const by = height * (0.14 + (b % 3) * 0.08) + Math.sin(t * 3 + b * 2) * 14;
      const flap = Math.sin(t * 11 + b * 1.7) * 12;
      ctx.save();
      ctx.strokeStyle = 'rgba(255,255,255,0.68)';
      ctx.lineWidth = 4;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(bx - 18, by - flap);
      ctx.quadraticCurveTo(bx - 8, by - 8, bx, by);
      ctx.quadraticCurveTo(bx + 8, by - 8, bx + 18, by - flap);
      ctx.stroke();
      ctx.restore();
    }
  }

  // 6. Floating Ambient Particles (Fireflies / Bubbles / Stardust / Sun Motes)
  for (let p = 0; p < 24; p++) {
    const px = (hash(p * 19.3) * width + Math.sin(t * 0.8 + p) * 36 + width) % width;
    const py =
      bgId === 'deep-ocean'
        ? height - ((hash(p * 23.1) * height + t * (28 + (p % 4) * 10)) % height)
        : (hash(p * 23.1) * height * 0.82 + Math.cos(t * 1.1 + p * 2) * 24 + height) % height;
    const rad = bgId === 'deep-ocean' ? 3 + (p % 5) * 2.2 : 2.5 + (p % 3) * 2;
    const alpha = 0.25 + Math.abs(Math.sin(t * 2.2 + p)) * 0.55;

    ctx.fillStyle =
      bgId === 'deep-ocean'
        ? `rgba(180, 245, 255, ${alpha.toFixed(2)})`
        : `rgba(255, 238, 150, ${alpha.toFixed(2)})`;
    ctx.beginPath();
    ctx.arc(px, py, rad, 0, Math.PI * 2);
    ctx.fill();
  }

  // 6. Signature Style Texture Overlay (Non-Generic Finish!)
  applyArtStyleTexture(ctx, width, height, t, style);

  ctx.restore();
}

function drawStylizedCloud(ctx: CanvasRenderingContext2D, x: number, y: number, s: number, color: string) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(-45, 8, 28, 0, Math.PI * 2);
  ctx.arc(-12, -10, 38, 0, Math.PI * 2);
  ctx.arc(32, -4, 32, 0, Math.PI * 2);
  ctx.arc(62, 12, 22, 0, Math.PI * 2);
  ctx.roundRect(-55, 6, 125, 26, 13);
  ctx.fill();
  ctx.restore();
}

function drawSunnyMeadow3D(ctx: CanvasRenderingContext2D, w: number, h: number, t: number) {
  // Warm volumetric golden Pixar sunbeams streaming diagonally from upper right!
  ctx.save();
  for (let r = 0; r < 5; r++) {
    const rx = w * (0.58 + r * 0.09);
    const g = ctx.createLinearGradient(rx, 0, rx - 320, h * 0.85);
    g.addColorStop(0, 'rgba(255, 250, 210, 0.34)');
    g.addColorStop(1, 'rgba(255, 250, 210, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(rx - 30, 0);
    ctx.lineTo(rx + 60, 0);
    ctx.lineTo(rx - 180, h * 0.9);
    ctx.lineTo(rx - 360, h * 0.9);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();

  // Soft shallow-DOF distant green hills (creamy Pixar gradients!)
  const farHill = ctx.createLinearGradient(0, h * 0.56, 0, h);
  farHill.addColorStop(0, '#86EFAC');
  farHill.addColorStop(1, '#4ADE80');
  drawHillLayer(ctx, w, h, 0.62, 48, farHill as unknown as string, 0.6);

  // Soft bokeh sunlit 3D park trees on sides
  [0.08, 0.2, 0.82, 0.93].forEach((pos, idx) => {
    const tx = w * pos;
    const ty = h * 0.76;
    const sway = Math.sin(t * 1.3 + idx) * 0.025;
    ctx.save();
    ctx.translate(tx, ty);
    ctx.rotate(sway);
    ctx.fillStyle = '#A16207';
    ctx.beginPath();
    ctx.roundRect(-16, -145, 32, 150, 12);
    ctx.fill();
    const leafGrad = ctx.createRadialGradient(-25, -195, 16, 0, -165, 110);
    leafGrad.addColorStop(0, '#BEF264');
    leafGrad.addColorStop(0.6, '#22C55E');
    leafGrad.addColorStop(1, '#15803D');
    ctx.fillStyle = leafGrad;
    ctx.beginPath();
    ctx.arc(0, -172, 78, 0, Math.PI * 2);
    ctx.arc(-50, -135, 52, 0, Math.PI * 2);
    ctx.arc(52, -138, 54, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  });

  // Lush sunny foreground meadow
  const fgHill = ctx.createLinearGradient(0, h * 0.74, 0, h);
  fgHill.addColorStop(0, '#4ADE80');
  fgHill.addColorStop(0.5, '#22C55E');
  fgHill.addColorStop(1, '#16A34A');
  drawHillLayer(ctx, w, h, 0.78, 22, fgHill as unknown as string, 1.9);

  // Cute blooming pastel daisies across foreground grass
  [0.12, 0.25, 0.42, 0.68, 0.84, 0.92].forEach((pos, i) => {
    const fx = w * pos;
    const fy = h * (0.85 + (i % 3) * 0.03);
    ctx.fillStyle = i % 2 === 0 ? '#FFFFFF' : '#FBCFE8';
    for (let p = 0; p < 5; p++) {
      const a = (p * Math.PI * 2) / 5 + Math.sin(t * 2 + i) * 0.08;
      ctx.beginPath();
      ctx.arc(fx + Math.cos(a) * 11, fy + Math.sin(a) * 11, 8, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#FACC15';
    ctx.beginPath();
    ctx.arc(fx, fy, 7, 0, Math.PI * 2);
    ctx.fill();
  });
}

function drawPastelKitchen3D(ctx: CanvasRenderingContext2D, w: number, h: number, t: number) {
  // Soft pastel cream walls with pastel mint/sky upper cabinets (exact ViraToon Ep 52 vibe!)
  ctx.fillStyle = '#FFFBEB';
  ctx.fillRect(0, 0, w, h);

  // Big bright sunny kitchen window in center with sunlit sky & trees outside!
  const wx = w * 0.28;
  const wy = h * 0.14;
  const ww = w * 0.44;
  const wh = h * 0.42;
  const winGrad = ctx.createLinearGradient(wx, wy, wx, wy + wh);
  winGrad.addColorStop(0, '#7DD3FC');
  winGrad.addColorStop(1, '#FEF08A');
  ctx.fillStyle = winGrad;
  ctx.beginPath();
  ctx.roundRect(wx, wy, ww, wh, 22);
  ctx.fill();
  ctx.strokeStyle = '#FFFFFF';
  ctx.lineWidth = 18;
  ctx.stroke();

  // Pastel sky-blue 3D cabinets flanking window
  ctx.fillStyle = '#93C5FD';
  ctx.beginPath();
  ctx.roundRect(w * 0.04, h * 0.14, w * 0.20, h * 0.40, 22);
  ctx.roundRect(w * 0.76, h * 0.14, w * 0.20, h * 0.40, 22);
  ctx.fill();
  ctx.fillStyle = '#DBEAFE';
  ctx.beginPath();
  ctx.roundRect(w * 0.06, h * 0.17, w * 0.16, h * 0.34, 16);
  ctx.roundRect(w * 0.78, h * 0.17, w * 0.16, h * 0.34, 16);
  ctx.fill();

  // Warm sunlit golden rays through window
  ctx.fillStyle = `rgba(255, 245, 190, ${(0.18 + Math.sin(t * 1.5) * 0.03).toFixed(2)})`;
  ctx.beginPath();
  ctx.moveTo(wx, wy + wh);
  ctx.lineTo(wx + ww, wy + wh);
  ctx.lineTo(wx + ww + 180, h);
  ctx.lineTo(wx - 180, h);
  ctx.closePath();
  ctx.fill();

  // Warm glossy wooden kitchen counter + cute 3D bowl of glossy veggies/carrots!
  const counterGrad = ctx.createLinearGradient(0, h * 0.76, 0, h);
  counterGrad.addColorStop(0, '#FDBA74');
  counterGrad.addColorStop(1, '#D97706');
  ctx.fillStyle = counterGrad;
  ctx.fillRect(0, h * 0.76, w, h * 0.26);
  ctx.fillStyle = '#FEF3C7';
  ctx.fillRect(0, h * 0.75, w, 16);

  // Cute glossy veggie bowl on left counter
  ctx.fillStyle = '#38BDF8';
  ctx.beginPath();
  ctx.arc(w * 0.14, h * 0.75, 58, 0, Math.PI);
  ctx.fill();
  ctx.fillStyle = '#EF4444';
  ctx.beginPath();
  ctx.arc(w * 0.12, h * 0.73, 22, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#22C55E';
  ctx.beginPath();
  ctx.arc(w * 0.16, h * 0.72, 24, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#F97316';
  ctx.beginPath();
  ctx.ellipse(w * 0.14, h * 0.70, 26, 12, -0.3, 0, Math.PI * 2);
  ctx.fill();
}

function drawEnchantedForest(ctx: CanvasRenderingContext2D, w: number, h: number, t: number, style: ArtStyleSpec) {
  // Distant rolling hills
  drawHillLayer(ctx, w, h, 0.64, 55, '#1D3557', 0.5);
  drawHillLayer(ctx, w, h, 0.72, 42, '#2A6F68', 1.6);

  // Swaying stylized pine & canopy trees
  const treePositions = [0.08, 0.22, 0.84, 0.94];
  treePositions.forEach((pos, idx) => {
    const tx = w * pos;
    const ty = h * 0.78;
    const sway = Math.sin(t * 1.4 + idx * 1.3) * 0.035;
    ctx.save();
    ctx.translate(tx, ty);
    ctx.rotate(sway);
    ctx.fillStyle = '#4A312C';
    ctx.fillRect(-14, -140, 28, 145);
    ctx.fillStyle = idx % 2 === 0 ? '#2A9D8F' : '#40916C';
    ctx.strokeStyle = style.palette.ink;
    ctx.lineWidth = style.outlineWidth;
    ctx.beginPath();
    ctx.arc(0, -170, 68, 0, Math.PI * 2);
    ctx.arc(-44, -135, 44, 0, Math.PI * 2);
    ctx.arc(46, -138, 46, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  });

  // Foreground lush meadow floor
  drawHillLayer(ctx, w, h, 0.82, 24, '#1B4332', 2.8);

  // Glowing mushrooms
  [0.14, 0.88].forEach((pos, i) => {
    const mx = w * pos;
    const my = h * 0.88;
    ctx.fillStyle = '#F8F9FA';
    ctx.fillRect(mx - 6, my - 26, 12, 28);
    ctx.fillStyle = i === 0 ? style.palette.accent1 : style.palette.accent3;
    ctx.beginPath();
    ctx.arc(mx, my - 26, 22, Math.PI, 0);
    ctx.fill();
  });
}

function drawObservatory(ctx: CanvasRenderingContext2D, w: number, h: number, t: number, style: ArtStyleSpec) {
  // Floating orbital rings in sky
  ctx.save();
  ctx.strokeStyle = 'rgba(255,255,255,0.14)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(w * 0.5, h * 0.45, 290, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(w * 0.5, h * 0.45, 420, 0, Math.PI * 2);
  ctx.stroke();
  // Orbiting mini moon
  const orbX = w * 0.5 + Math.cos(t * 0.5) * 290;
  const orbY = h * 0.45 + Math.sin(t * 0.5) * 290;
  ctx.fillStyle = style.palette.accent2;
  ctx.beginPath();
  ctx.arc(orbX, orbY, 12, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Mountain ridge silhouette
  drawHillLayer(ctx, w, h, 0.72, 72, '#1A1B41', 0.9);

  // Observatory stone balcony floor
  ctx.fillStyle = '#242554';
  ctx.fillRect(0, h * 0.80, w, h * 0.22);
  ctx.fillStyle = style.palette.accent3;
  ctx.fillRect(0, h * 0.79, w, 8);

  // Giant stylized brass telescope on right
  ctx.save();
  ctx.translate(w * 0.85, h * 0.79);
  ctx.strokeStyle = style.palette.ink;
  ctx.lineWidth = style.outlineWidth;
  ctx.fillStyle = '#3A3D7A';
  ctx.beginPath();
  ctx.moveTo(-40, 0);
  ctx.lineTo(0, -110);
  ctx.lineTo(40, 0);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.translate(0, -110);
  ctx.rotate(-0.5 + Math.sin(t * 0.7) * 0.06);
  ctx.fillStyle = '#F4A261';
  ctx.beginPath();
  ctx.roundRect(-80, -24, 170, 48, 12);
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

function drawTreehouseLab(ctx: CanvasRenderingContext2D, w: number, h: number, t: number, style: ArtStyleSpec) {
  // Warm wooden interior walls
  ctx.fillStyle = '#4A312C';
  ctx.fillRect(0, 0, w, h);
  // Vertical wood planks
  ctx.strokeStyle = 'rgba(0,0,0,0.18)';
  ctx.lineWidth = 3;
  for (let x = 0; x < w; x += 96) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, h);
    ctx.stroke();
  }
  // Round cozy window showing sky & leaves
  const wx = w * 0.5;
  const wy = h * 0.34;
  const skyGrad = ctx.createRadialGradient(wx, wy, 10, wx, wy, 155);
  skyGrad.addColorStop(0, '#FFE6A7');
  skyGrad.addColorStop(1, '#5FA8D3');
  ctx.fillStyle = skyGrad;
  ctx.beginPath();
  ctx.arc(wx, wy, 145, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#8D5B4C';
  ctx.lineWidth = 18;
  ctx.stroke();

  // Bookshelf & glowing potion flasks
  ctx.fillStyle = '#6D4C41';
  ctx.fillRect(w * 0.06, h * 0.36, 220, 18);
  ctx.fillRect(w * 0.78, h * 0.36, 220, 18);
  const potionColors = [style.palette.accent1, style.palette.accent2, style.palette.accent3];
  potionColors.forEach((col, idx) => {
    const bx = w * 0.09 + idx * 60;
    const by = h * 0.36;
    ctx.fillStyle = col;
    ctx.beginPath();
    ctx.arc(bx, by - 22, 18, 0, Math.PI * 2);
    ctx.fill();
    // Bubbling sparkle
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.arc(bx, by - 46 - ((t * 25 + idx * 14) % 24), 4, 0, Math.PI * 2);
    ctx.fill();
  });

  // Wooden floor & cozy rug
  ctx.fillStyle = '#33201C';
  ctx.fillRect(0, h * 0.78, w, h * 0.24);
  ctx.fillStyle = style.palette.accent1;
  ctx.beginPath();
  ctx.ellipse(w * 0.5, h * 0.89, 340, 44, 0, 0, Math.PI * 2);
  ctx.fill();
}

function drawNeonSkyline(ctx: CanvasRenderingContext2D, w: number, h: number, t: number, style: ArtStyleSpec) {
  // Layered futuristic neon city blocks
  const buildings = [
    { x: 0.02, bw: 0.12, bh: 0.48 },
    { x: 0.13, bw: 0.11, bh: 0.62 },
    { x: 0.25, bw: 0.14, bh: 0.42 },
    { x: 0.62, bw: 0.13, bh: 0.56 },
    { x: 0.76, bw: 0.11, bh: 0.66 },
    { x: 0.87, bw: 0.13, bh: 0.48 }
  ];
  buildings.forEach((b, idx) => {
    const bx = w * b.x;
    const bw = w * b.bw;
    const bh = h * b.bh;
    const by = h * 0.82 - bh;
    ctx.fillStyle = idx % 2 === 0 ? '#141530' : '#1E163B';
    ctx.fillRect(bx, by, bw, bh);
    ctx.strokeStyle = idx % 2 === 0 ? style.palette.accent2 : style.palette.accent1;
    ctx.lineWidth = 3;
    ctx.strokeRect(bx, by, bw, bh);

    // Lit windows
    ctx.fillStyle = idx % 2 === 0 ? 'rgba(0, 240, 255, 0.55)' : 'rgba(255, 46, 147, 0.55)';
    for (let wy = by + 24; wy < h * 0.76; wy += 32) {
      for (let wx = bx + 18; wx < bx + bw - 24; wx += 28) {
        if (hash(wx + wy) > 0.35) {
          ctx.fillRect(wx, wy, 14, 18);
        }
      }
    }
  });

  // Glowing neon rooftop deck
  ctx.fillStyle = '#0D0E1F';
  ctx.fillRect(0, h * 0.80, w, h * 0.22);
  const pulse = 0.7 + Math.sin(t * 4) * 0.3;
  ctx.strokeStyle = style.palette.accent2;
  ctx.globalAlpha = pulse;
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(0, h * 0.80);
  ctx.lineTo(w, h * 0.80);
  ctx.stroke();
  ctx.globalAlpha = 1;
}

function drawCoastalVillage(ctx: CanvasRenderingContext2D, w: number, h: number, t: number, style: ArtStyleSpec) {
  // Shimmering ocean waves
  ctx.fillStyle = '#0077B6';
  ctx.fillRect(0, h * 0.62, w, h * 0.24);
  ctx.strokeStyle = 'rgba(255,255,255,0.45)';
  ctx.lineWidth = 4;
  for (let i = 0; i < 6; i++) {
    const wy = h * 0.66 + i * 22;
    const offset = Math.sin(t * 2 + i) * 28;
    ctx.beginPath();
    ctx.moveTo(w * 0.1 + offset, wy);
    ctx.quadraticCurveTo(w * 0.25 + offset, wy - 8, w * 0.4 + offset, wy);
    ctx.stroke();
  }

  // Cute lighthouse on left cliff
  ctx.fillStyle = '#FFFFFF';
  ctx.strokeStyle = style.palette.ink;
  ctx.lineWidth = style.outlineWidth;
  ctx.beginPath();
  ctx.moveTo(w * 0.11, h * 0.76);
  ctx.lineTo(w * 0.13, h * 0.42);
  ctx.lineTo(w * 0.17, h * 0.42);
  ctx.lineTo(w * 0.19, h * 0.76);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#E63946';
  ctx.fillRect(w * 0.125, h * 0.52, w * 0.05, 24);
  ctx.fillRect(w * 0.118, h * 0.64, w * 0.064, 24);

  // Foreground grassy boardwalk cliff
  drawHillLayer(ctx, w, h, 0.80, 26, '#52B788', 1.2);
}

function drawDeepOcean(ctx: CanvasRenderingContext2D, w: number, h: number, t: number, style: ArtStyleSpec) {
  // Underwater caustic sun rays from top
  ctx.save();
  for (let i = 0; i < 5; i++) {
    const rx = w * (0.14 + i * 0.19) + Math.sin(t * 0.9 + i) * 35;
    const grad = ctx.createLinearGradient(rx, 0, rx + 80, h * 0.8);
    grad.addColorStop(0, 'rgba(144, 224, 239, 0.24)');
    grad.addColorStop(1, 'rgba(144, 224, 239, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(rx - 30, 0);
    ctx.lineTo(rx + 45, 0);
    ctx.lineTo(rx + 150, h * 0.85);
    ctx.lineTo(rx - 20, h * 0.85);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();

  // Swaying kelp & vibrant coral
  [0.08, 0.16, 0.86, 0.93].forEach((pos, idx) => {
    const kx = w * pos;
    ctx.strokeStyle = idx % 2 === 0 ? '#2EC4B6' : style.palette.accent1;
    ctx.lineWidth = 14;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(kx, h * 0.92);
    ctx.quadraticCurveTo(kx + Math.sin(t * 2 + idx) * 28, h * 0.74, kx + Math.cos(t * 2 + idx) * 18, h * 0.56);
    ctx.stroke();
  });

  // Sandy sea floor
  drawHillLayer(ctx, w, h, 0.82, 24, '#C9ADA7', 0.4);
}

function drawDesertRuins(ctx: CanvasRenderingContext2D, w: number, h: number, t: number, style: ArtStyleSpec) {
  // Pyramids & sand dunes
  ctx.fillStyle = '#B5653B';
  ctx.beginPath();
  ctx.moveTo(w * 0.12, h * 0.76);
  ctx.lineTo(w * 0.28, h * 0.40);
  ctx.lineTo(w * 0.44, h * 0.76);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = '#9C4D2B';
  ctx.beginPath();
  ctx.moveTo(w * 0.64, h * 0.76);
  ctx.lineTo(w * 0.76, h * 0.48);
  ctx.lineTo(w * 0.88, h * 0.76);
  ctx.closePath();
  ctx.fill();

  drawHillLayer(ctx, w, h, 0.74, 38, '#E09F5A', 0.8);
  drawHillLayer(ctx, w, h, 0.82, 24, '#C97B3A', 2.2);

  // Floating golden dust shimmer
  ctx.fillStyle = `rgba(255, 220, 130, ${(0.08 + Math.sin(t * 1.5) * 0.03).toFixed(2)})`;
  ctx.fillRect(0, h * 0.65, w, h * 0.35);
}

function drawCloudKingdom(ctx: CanvasRenderingContext2D, w: number, h: number, t: number, style: ArtStyleSpec) {
  // Floating islands in background
  [[0.18, 0.48, 0.8], [0.82, 0.44, 0.95]].forEach(([ix, iy, sc], idx) => {
    const bob = Math.sin(t * 1.4 + idx * 2) * 12;
    ctx.save();
    ctx.translate(w * ix, h * iy + bob);
    ctx.scale(sc, sc);
    ctx.fillStyle = '#8D6E63';
    ctx.beginPath();
    ctx.moveTo(-75, 0);
    ctx.lineTo(75, 0);
    ctx.lineTo(20, 75);
    ctx.lineTo(-25, 60);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#52B788';
    ctx.beginPath();
    ctx.ellipse(0, 0, 82, 22, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  });

  // Main cloud terrace floor
  ctx.fillStyle = '#FFFDF9';
  for (let i = 0; i < 10; i++) {
    ctx.beginPath();
    ctx.arc(w * (i / 9), h * 0.88 + Math.sin(t * 1.5 + i) * 5, 110, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = style.palette.accent3 + '33';
  ctx.fillRect(0, h * 0.88, w, h * 0.14);
}

function drawHillLayer(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  baseYRatio: number,
  amp: number,
  color: string,
  phase: number
) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(0, h);
  for (let x = 0; x <= w; x += 40) {
    const y = h * baseYRatio + Math.sin((x / w) * Math.PI * 2.4 + phase) * amp;
    ctx.lineTo(x, y);
  }
  ctx.lineTo(w, h);
  ctx.closePath();
  ctx.fill();
}

function applyArtStyleTexture(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  t: number,
  style: ArtStyleSpec
) {
  ctx.save();
  if (style.textureMode === 'bokeh-3d') {
    // Creamy shallow-depth-of-field Pixar bokeh light orbs & warm sunlit bloom!
    for (let i = 0; i < 16; i++) {
      const bx = ((hash(i * 41.3) * w + Math.sin(t * 0.6 + i) * 28) % w + w) % w;
      const by = hash(i * 19.7) * h * 0.72;
      const br = 24 + (i % 4) * 18;
      const alpha = 0.08 + Math.abs(Math.sin(t * 1.2 + i)) * 0.1;
      const g = ctx.createRadialGradient(bx, by, 2, bx, by, br);
      g.addColorStop(0, `rgba(255, 252, 220, ${(alpha * 1.4).toFixed(2)})`);
      g.addColorStop(1, 'rgba(255, 252, 220, 0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(bx, by, br, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (style.textureMode === 'halftone') {
    // Comic halftone corner accent dots
    ctx.fillStyle = 'rgba(255, 255, 255, 0.06)';
    for (let x = 24; x < w; x += 42) {
      for (let y = 24; y < h * 0.35; y += 42) {
        ctx.beginPath();
        ctx.arc(x, y, 3.2, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  } else if (style.textureMode === 'film-grain') {
    // Subtle warm vintage vignette + animated projector speckles
    const vig = ctx.createRadialGradient(w * 0.5, h * 0.5, h * 0.3, w * 0.5, h * 0.5, w * 0.7);
    vig.addColorStop(0, 'rgba(0,0,0,0)');
    vig.addColorStop(1, 'rgba(30, 18, 8, 0.44)');
    ctx.fillStyle = vig;
    ctx.fillRect(0, 0, w, h);

    ctx.fillStyle = 'rgba(255, 240, 210, 0.16)';
    for (let i = 0; i < 16; i++) {
      const gx = hash(Math.floor(t * 12) * 31 + i) * w;
      const gy = hash(Math.floor(t * 12) * 17 + i * 3) * h;
      ctx.fillRect(gx, gy, 3, 3);
    }
  } else if (style.textureMode === 'gouache') {
    // Warm sunlit vignette glow
    const sun = ctx.createRadialGradient(w * 0.5, h * 0.3, 40, w * 0.5, h * 0.5, w * 0.72);
    sun.addColorStop(0, 'rgba(255, 232, 179, 0.08)');
    sun.addColorStop(1, 'rgba(18, 12, 10, 0.26)');
    ctx.fillStyle = sun;
    ctx.fillRect(0, 0, w, h);
  }
  ctx.restore();
}
