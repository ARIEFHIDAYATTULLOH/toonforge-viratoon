import { ActionPose, ArtStyleSpec, CharacterId, Emotion, PropType } from '../types';

export interface CharacterMeta {
  id: CharacterId;
  name: string;
  role: string;
  voiceId: string;
  voicePitch: string;
  primaryColor: string;
  secondaryColor: string;
  accentColor: string;
  clothingColor: string;
}

export const CHARACTERS: Record<CharacterId, CharacterMeta> = {
  'kiki-bunny': {
    id: 'kiki-bunny',
    name: 'Bibi the Sunny Bunny',
    role: 'Cheerful Chibi Star (Pixar 3D)',
    voiceId: 'en-US-AnaNeural',
    voicePitch: '+10Hz',
    primaryColor: '#FFF9F4',
    secondaryColor: '#FFD6E0',
    accentColor: '#FF7A2F',
    clothingColor: '#4DA8DA'
  },
  'ollie-octopus': {
    id: 'ollie-octopus',
    name: 'Ollie the Giggle Octopus',
    role: 'Playful 3D Ocean Buddy',
    voiceId: 'en-GB-MaisieNeural',
    voicePitch: '+12Hz',
    primaryColor: '#A855F7',
    secondaryColor: '#F3D9FA',
    accentColor: '#FFD166',
    clothingColor: '#9333EA'
  },
  'milo-fox': {
    id: 'milo-fox',
    name: 'Milo the Explorer Fox',
    role: 'Curious Adventurer',
    voiceId: 'en-US-GuyNeural',
    voicePitch: '+4Hz',
    primaryColor: '#E86A33',
    secondaryColor: '#FFF3E2',
    accentColor: '#2B2D42',
    clothingColor: '#2A9D8F'
  },
  'pip-robot': {
    id: 'pip-robot',
    name: 'Pip the Brass Bot',
    role: 'Witty Mechanical Companion',
    voiceId: 'en-US-ChristopherNeural',
    voicePitch: '+12Hz',
    primaryColor: '#4EA8DE',
    secondaryColor: '#CAF0F8',
    accentColor: '#FFB703',
    clothingColor: '#3A506B'
  },
  'luna-owl': {
    id: 'luna-owl',
    name: 'Luna the Stargazer Owl',
    role: 'Wise Storyteller',
    voiceId: 'en-GB-SoniaNeural',
    voicePitch: '+2Hz',
    primaryColor: '#6C5CE7',
    secondaryColor: '#F3EEFF',
    accentColor: '#FDCB6E',
    clothingColor: '#2D3436'
  },
  'bram-bear': {
    id: 'bram-bear',
    name: 'Inspector Bram Bear',
    role: 'Cozy Mystery Detective',
    voiceId: 'en-GB-RyanNeural',
    voicePitch: '-6Hz',
    primaryColor: '#8D5B4C',
    secondaryColor: '#F2D7B6',
    accentColor: '#E63946',
    clothingColor: '#457B9D'
  },
  'zuzu-cat': {
    id: 'zuzu-cat',
    name: 'Zuzu the Astro-Cat',
    role: 'Energetic Inventor',
    voiceId: 'en-US-AriaNeural',
    voicePitch: '+8Hz',
    primaryColor: '#3B3B58',
    secondaryColor: '#FFE5EC',
    accentColor: '#FF4D6D',
    clothingColor: '#F77F00'
  },
  'sprout-prof': {
    id: 'sprout-prof',
    name: 'Prof. Fern Sprout',
    role: 'Botanical Scientist',
    voiceId: 'en-AU-WilliamNeural',
    voicePitch: '+0Hz',
    primaryColor: '#52B788',
    secondaryColor: '#D8F3DC',
    accentColor: '#FFD166',
    clothingColor: '#6D4C41'
  }
};

export const CHARACTER_LIST = Object.values(CHARACTERS);

export interface DrawCharacterParams {
  ctx: CanvasRenderingContext2D;
  characterId: CharacterId;
  x: number;
  y: number;
  scale: number;
  facing: 1 | -1;
  t: number; // local scene time in seconds
  emotion: Emotion;
  pose: ActionPose;
  isTalking: boolean;
  style: ArtStyleSpec;
  prop?: PropType;
  // Dynamic real-motion overrides for living cartoon action!
  yOffset?: number;      // height above ground (jumps, flights, flips)
  spinAngle?: number;    // full body somersault rotation
  leanAngle?: number;    // forward sprint lean or skateboard tilt
  runSpeed?: number;     // 0 = standing, 1 = walking, 2 = fast cartoon sprint!
  kickPhase?: number;    // 0..1 leg kick extension (soccer/ball kick)
  reachUp?: boolean;     // both arms reaching up for ball/balloon/juggle
}

function roundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}

// Helper to lighten/darken hex colors for true Pixar 3D volumetric shading!
function shadeHex(hex: string, pct: number): string {
  const clean = hex.replace('#', '');
  if (clean.length !== 6) return hex;
  const num = parseInt(clean, 16);
  const r = Math.min(255, Math.max(0, ((num >> 16) & 255) + Math.round(255 * pct)));
  const g = Math.min(255, Math.max(0, ((num >> 8) & 255) + Math.round(255 * pct)));
  const b = Math.min(255, Math.max(0, (num & 255) + Math.round(255 * pct)));
  return `rgb(${r}, ${g}, ${b})`;
}

function make3DFill(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  r: number,
  baseHex: string,
  is3D: boolean
): string | CanvasGradient {
  if (!is3D) return baseHex;
  const g = ctx.createRadialGradient(x - r * 0.34, y - r * 0.36, r * 0.08, x, y, r * 1.18);
  g.addColorStop(0, shadeHex(baseHex, 0.24));
  g.addColorStop(0.58, baseHex);
  g.addColorStop(1, shadeHex(baseHex, -0.22));
  return g;
}

function maybeStroke(ctx: CanvasRenderingContext2D, style: ArtStyleSpec) {
  if (!style.lineless3D && style.outlineWidth > 0) {
    ctx.stroke();
  }
}

export function drawCartoonCharacter(params: DrawCharacterParams) {
  const {
    ctx,
    characterId,
    x,
    y,
    scale,
    facing,
    t,
    emotion,
    pose,
    isTalking,
    style,
    prop,
    yOffset = 0,
    spinAngle = 0,
    leanAngle = 0,
    runSpeed = 0,
    kickPhase = 0,
    reachUp = false
  } = params;
  const meta = CHARACTERS[characterId];
  const ink = style.palette.ink;
  const lw = style.outlineWidth;
  const is3D = Boolean(style.lineless3D);

  // Procedural animation curves driven by real locomotion speed + action!
  const breathe = Math.sin(t * 2.8) * 0.025;
  const effectiveRun = runSpeed > 0 ? runSpeed : pose === 'walk' ? 1 : 0;
  const strideFreq = effectiveRun > 1.3 ? 16 : 9.5;
  const walkCycle = effectiveRun > 0 ? Math.sin(t * strideFreq) * Math.min(1.5, effectiveRun) : 0;
  const runHop = effectiveRun > 0 ? Math.abs(Math.sin(t * strideFreq)) * (10 + effectiveRun * 9) : 0;

  const autoJump =
    yOffset > 0
      ? yOffset
      : pose === 'jump'
        ? Math.abs(Math.sin(t * 5.2)) * 52
        : pose === 'celebrate' || emotion === 'laughing'
          ? Math.abs(Math.sin(t * 7.5)) * 24
          : runHop;

  const squashX = 1 + breathe + (autoJump > 18 || emotion === 'laughing' ? Math.cos(t * 10) * 0.06 : 0);
  const squashY = 1 - breathe - (autoJump > 18 || emotion === 'laughing' ? Math.cos(t * 10) * 0.06 : 0);
  const headBob =
    emotion === 'laughing'
      ? Math.sin(t * 18) * 6.5
      : Math.sin(t * (isTalking ? 9.5 : 3.2)) * (isTalking ? 4.2 : 2.2);
  const bodyTilt =
    leanAngle +
    (effectiveRun > 1.1 ? 0.16 : 0) +
    (emotion === 'silly'
      ? Math.sin(t * 8) * 0.14
      : pose === 'wave'
        ? -0.07
        : pose === 'point'
          ? 0.09
          : pose === 'celebrate' || emotion === 'laughing'
            ? Math.sin(t * 9) * 0.11
            : Math.sin(t * 1.8) * 0.03);

  // Blinking every ~3.4s
  const blinkPhase = (t * 0.9 + characterId.length * 0.7) % 3.6;
  const isBlinking = blinkPhase > 3.44;

  // Talking mouth openness (organic syllable rhythm)
  const talkAmp = isTalking
    ? Math.max(
        0,
        Math.sin(t * 17) * 0.45 + Math.sin(t * 29) * 0.35 + Math.cos(t * 11) * 0.25 + 0.35
      )
    : 0;

  ctx.save();
  ctx.translate(x, y);

  // Animated Cartoon Dust Puffs behind feet when sprinting/running!
  if (effectiveRun >= 1.1 && autoJump < 45) {
    ctx.save();
    for (let d = 0; d < 3; d++) {
      const puffAge = (t * 3.8 + d * 0.33) % 1;
      const px = -facing * (35 + puffAge * 75) * scale;
      const py = (-8 - puffAge * 26) * scale;
      const pr = (8 + puffAge * 16) * scale;
      ctx.fillStyle = `rgba(255, 250, 235, ${(0.55 * (1 - puffAge)).toFixed(2)})`;
      ctx.beginPath();
      ctx.arc(px, py, pr, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  // Soft ground shadow (shrinks dynamically as character jumps or flies higher!)
  ctx.save();
  const shadowScale = Math.max(0.35, 1 - autoJump / 220);
  ctx.fillStyle = 'rgba(0, 0, 0, 0.28)';
  ctx.beginPath();
  ctx.ellipse(0, 12 * scale, 72 * scale * shadowScale, 16 * scale * shadowScale, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Apply character transform (with somersault pivot around center of body when spinning!)
  ctx.translate(0, -autoJump * scale);
  if (Math.abs(spinAngle) > 0.001) {
    ctx.translate(0, -100 * scale);
    ctx.rotate(spinAngle * facing);
    ctx.translate(0, 100 * scale);
  }
  ctx.scale(facing * scale * squashX, scale * squashY);
  ctx.rotate(bodyTilt);

  // Papercraft, Pixar 3D soft ambient shadow, or comic drop shadow
  if (style.shadowStyle === 'pixar-3d') {
    ctx.shadowColor = 'rgba(20, 35, 70, 0.22)';
    ctx.shadowBlur = 22;
    ctx.shadowOffsetX = 4 * facing;
    ctx.shadowOffsetY = 10;
  } else if (style.shadowStyle === 'papercut') {
    ctx.shadowColor = 'rgba(0,0,0,0.32)';
    ctx.shadowBlur = 18;
    ctx.shadowOffsetX = 6 * facing;
    ctx.shadowOffsetY = 10;
  } else if (style.shadowStyle === 'comic') {
    ctx.shadowColor = style.palette.accent1;
    ctx.shadowBlur = 0;
    ctx.shadowOffsetX = -6 * facing;
    ctx.shadowOffsetY = 6;
  }

  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  ctx.strokeStyle = is3D ? 'rgba(0,0,0,0)' : ink;
  ctx.lineWidth = is3D ? 0 : lw;

  // === SPECIAL 3D PIXAR BODY FOR OLLIE THE PURPLE OCTOPUS ===
  if (characterId === 'ollie-octopus') {
    drawOllieOctopus3D(ctx, meta, t, emotion, isBlinking, talkAmp, style, is3D);
    ctx.restore();
    return;
  }

  // 1. TAIL (for Fox, Cat, Bunny fluffy pom-pom!)
  if (characterId === 'kiki-bunny') {
    ctx.save();
    ctx.fillStyle = make3DFill(ctx, -40, -56, 22, '#FFF9F4', is3D);
    ctx.beginPath();
    ctx.arc(-42, -56 + Math.sin(t * 6) * 2, 20, 0, Math.PI * 2);
    ctx.fill();
    maybeStroke(ctx, style);
    ctx.restore();
  } else if (characterId === 'milo-fox' || characterId === 'zuzu-cat') {
    const tailWag = Math.sin(t * 4.5) * 0.25;
    ctx.save();
    ctx.translate(-42, -52);
    ctx.rotate(-0.4 + tailWag);
    ctx.fillStyle = meta.primaryColor;
    ctx.beginPath();
    if (characterId === 'milo-fox') {
      ctx.moveTo(0, 0);
      ctx.bezierCurveTo(-55, -20, -85, -70, -40, -95);
      ctx.bezierCurveTo(-10, -85, -5, -30, 5, -5);
    } else {
      ctx.moveTo(0, 0);
      ctx.bezierCurveTo(-55, -10, -75, -75, -45, -105);
      ctx.bezierCurveTo(-30, -110, -25, -80, -35, -60);
      ctx.bezierCurveTo(-45, -35, -15, -15, 0, -5);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Fox fluffy white tail tip
    if (characterId === 'milo-fox') {
      ctx.fillStyle = meta.secondaryColor;
      ctx.beginPath();
      ctx.arc(-44, -84, 18, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  // 2. LEGS & SHOES (Real Running Stride + Soccer Kick Extension!)
  const legSpread = 22;
  const leftLegRot = walkCycle * 0.55;
  const rightLegRot = kickPhase > 0 ? -kickPhase * 1.25 : -walkCycle * 0.55;

  // Back leg
  ctx.save();
  ctx.translate(-legSpread, -42);
  ctx.rotate(leftLegRot);
  ctx.fillStyle = meta.accentColor;
  roundedRect(ctx, -12, 0, 24, 44, 12);
  ctx.fill();
  ctx.stroke();
  // Shoe
  ctx.fillStyle = style.palette.accent1;
  ctx.beginPath();
  ctx.ellipse(6, 44, 18, 10, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.restore();

  // Front leg
  ctx.save();
  ctx.translate(legSpread, -42);
  ctx.rotate(rightLegRot);
  ctx.fillStyle = meta.accentColor;
  roundedRect(ctx, -12, 0, 24, 44, 12);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = style.palette.accent1;
  ctx.beginPath();
  ctx.ellipse(6, 44, 18, 10, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.restore();

  // 3. BACK ARM
  const backArmAngle = reachUp
    ? -2.6 + Math.sin(t * 9) * 0.22
    : pose === 'celebrate'
      ? -2.4 + Math.sin(t * 8) * 0.25
      : pose === 'wave'
        ? -2.2 + Math.sin(t * 10) * 0.35
        : -0.35 + Math.sin(t * 3) * 0.08 - walkCycle * 0.45;

  ctx.save();
  ctx.translate(-38, -112);
  ctx.rotate(backArmAngle);
  ctx.fillStyle = meta.clothingColor;
  roundedRect(ctx, -11, 0, 22, 54, 11);
  ctx.fill();
  ctx.stroke();
  // Hand / Paw
  ctx.fillStyle = meta.secondaryColor;
  ctx.beginPath();
  ctx.arc(0, 56, 13, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.restore();

  // 4. TORSO / OUTFIT
  ctx.save();
  if (characterId === 'kiki-bunny') {
    // Adorable Chibi Toddler Pixar 3D White Tee + Sky-Blue Denim Overalls + Carrot Pocket!
    ctx.fillStyle = make3DFill(ctx, 0, -90, 58, '#FFFFFF', is3D);
    ctx.beginPath();
    ctx.moveTo(-34, -130);
    ctx.bezierCurveTo(-48, -94, -46, -46, -32, -36);
    ctx.lineTo(32, -36);
    ctx.bezierCurveTo(46, -46, 48, -94, 34, -130);
    ctx.closePath();
    ctx.fill();
    maybeStroke(ctx, style);

    // Sky-blue denim overalls bib & shorts
    ctx.fillStyle = make3DFill(ctx, 0, -72, 54, '#4DA8DA', is3D);
    ctx.beginPath();
    ctx.roundRect(-36, -98, 72, 64, 18);
    ctx.fill();
    maybeStroke(ctx, style);

    // Overall shoulder straps + golden buttons
    ctx.fillStyle = '#3B8EC2';
    ctx.beginPath();
    ctx.roundRect(-28, -130, 14, 38, 6);
    ctx.roundRect(14, -130, 14, 38, 6);
    ctx.fill();
    ctx.fillStyle = '#FFD166';
    ctx.beginPath();
    ctx.arc(-21, -96, 5, 0, Math.PI * 2);
    ctx.arc(21, -96, 5, 0, Math.PI * 2);
    ctx.fill();

    // Front Overall Pocket + Signature Orange Carrot Emblem!
    ctx.fillStyle = '#60B8E8';
    ctx.beginPath();
    ctx.roundRect(-20, -84, 40, 28, 8);
    ctx.fill();
    // Cute orange carrot icon on pocket
    ctx.fillStyle = '#FF7A2F';
    ctx.beginPath();
    ctx.moveTo(0, -60);
    ctx.lineTo(-9, -76);
    ctx.lineTo(9, -76);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#4ADE80';
    ctx.beginPath();
    ctx.arc(0, -79, 5, 0, Math.PI * 2);
    ctx.fill();
  } else if (characterId === 'pip-robot') {
    // Retro brass/teal robot chassis
    ctx.fillStyle = meta.primaryColor;
    roundedRect(ctx, -46, -135, 92, 98, 22);
    ctx.fill();
    ctx.stroke();
    // Glowing chest core
    ctx.fillStyle = meta.clothingColor;
    roundedRect(ctx, -28, -115, 56, 42, 10);
    ctx.fill();
    ctx.stroke();
    const pulse = 0.65 + Math.sin(t * 5) * 0.35;
    ctx.fillStyle = meta.accentColor;
    ctx.globalAlpha = pulse;
    ctx.beginPath();
    ctx.arc(0, -94, 12, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
    // Rivets
    ctx.fillStyle = '#E0FBFC';
    [[-34, -124], [34, -124], [-34, -48], [34, -48]].forEach(([rx, ry]) => {
      ctx.beginPath();
      ctx.arc(rx, ry, 3.5, 0, Math.PI * 2);
      ctx.fill();
    });
  } else {
    // Organic pear-shaped cartoon body with cozy adventure vest / scarf / trenchcoat
    ctx.fillStyle = meta.clothingColor;
    ctx.beginPath();
    ctx.moveTo(-36, -132);
    ctx.bezierCurveTo(-52, -95, -50, -45, -34, -36);
    ctx.lineTo(34, -36);
    ctx.bezierCurveTo(50, -45, 52, -95, 36, -132);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Cel highlight on torso
    ctx.fillStyle = 'rgba(255,255,255,0.16)';
    ctx.beginPath();
    ctx.ellipse(-18, -90, 14, 34, -0.15, 0, Math.PI * 2);
    ctx.fill();

    // Shirt / Belly patch
    ctx.fillStyle = meta.secondaryColor;
    ctx.beginPath();
    ctx.ellipse(6, -86, 22, 34, 0, 0, Math.PI * 2);
    ctx.fill();

    // Signature Scarf / Collar / Tie
    ctx.fillStyle = meta.accentColor;
    roundedRect(ctx, -34, -138, 68, 18, 9);
    ctx.fill();
    ctx.stroke();
    // Trailing scarf ribbon
    ctx.beginPath();
    ctx.moveTo(-22, -124);
    ctx.quadraticCurveTo(-48, -105 + Math.sin(t * 4) * 6, -54, -84 + Math.sin(t * 4) * 8);
    ctx.lineTo(-36, -80 + Math.sin(t * 4) * 6);
    ctx.quadraticCurveTo(-28, -104, -10, -120);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }
  ctx.restore();

  // 5. HEAD ASSEMBLY (with bob & expression!)
  ctx.save();
  ctx.translate(0, -168 + headBob);
  const headTilt =
    emotion === 'curious'
      ? 0.14
      : emotion === 'thinking'
        ? -0.12
        : Math.sin(t * 2.2) * 0.03;
  ctx.rotate(headTilt);

  // Character-specific EARS / ANTENNA / HAT / LEAF
  drawHeadFeaturesBack(ctx, characterId, meta, t, lw, ink, style);

  // Main Head Silhouette (3D volumetric radial shading when Pixar 3D Glossy is active!)
  ctx.fillStyle = make3DFill(ctx, 0, -10, 66, meta.primaryColor, is3D);
  if (characterId === 'kiki-bunny') {
    // Super cute oversized round chibi toddler bunny head with soft fluffy cheeks!
    ctx.beginPath();
    ctx.ellipse(0, -6, 62, 56, 0, 0, Math.PI * 2);
    ctx.fill();
    maybeStroke(ctx, style);
    // Warm sunlit fur rim-glow on top of head
    const furGlow = ctx.createRadialGradient(-20, -34, 6, 0, -10, 62);
    furGlow.addColorStop(0, 'rgba(255,255,255,0.85)');
    furGlow.addColorStop(0.5, 'rgba(255,248,240,0.0)');
    furGlow.addColorStop(1, 'rgba(235,215,205,0.28)');
    ctx.fillStyle = furGlow;
    ctx.beginPath();
    ctx.ellipse(0, -6, 62, 56, 0, 0, Math.PI * 2);
    ctx.fill();
    // Cute fluffy tuft of fur on forehead
    ctx.fillStyle = make3DFill(ctx, 0, -56, 16, '#FFFFFF', is3D);
    ctx.beginPath();
    ctx.arc(-8, -56, 11, 0, Math.PI * 2);
    ctx.arc(4, -60, 12, 0, Math.PI * 2);
    ctx.fill();
  } else if (characterId === 'pip-robot') {
    roundedRect(ctx, -56, -52, 112, 92, 28);
    ctx.fill();
    ctx.stroke();
    // Visor screen
    ctx.fillStyle = '#1B263B';
    roundedRect(ctx, -44, -36, 88, 56, 16);
    ctx.fill();
    ctx.stroke();
  } else if (characterId === 'milo-fox') {
    // Sleek charming fox head with cheek tufts
    ctx.beginPath();
    ctx.moveTo(-54, -4);
    ctx.bezierCurveTo(-60, -48, -32, -62, 0, -62);
    ctx.bezierCurveTo(34, -62, 62, -46, 56, -4);
    ctx.bezierCurveTo(64, 14, 42, 42, 0, 42);
    ctx.bezierCurveTo(-42, 42, -64, 14, -54, -4);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // White fox cheek fur
    ctx.fillStyle = meta.secondaryColor;
    ctx.beginPath();
    ctx.moveTo(-52, 4);
    ctx.quadraticCurveTo(-22, -6, 0, 14);
    ctx.quadraticCurveTo(22, -6, 54, 4);
    ctx.bezierCurveTo(46, 36, 20, 42, 0, 42);
    ctx.bezierCurveTo(-20, 42, -46, 36, -52, 4);
    ctx.closePath();
    ctx.fill();
  } else if (characterId === 'luna-owl') {
    // Round expressive owl head with heart facial disc
    ctx.beginPath();
    ctx.ellipse(0, -6, 56, 52, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    // Heart-shaped cream face disc
    ctx.fillStyle = meta.secondaryColor;
    ctx.beginPath();
    ctx.arc(-18, -6, 26, 0, Math.PI * 2);
    ctx.arc(18, -6, 26, 0, Math.PI * 2);
    ctx.ellipse(0, 12, 36, 24, 0, 0, Math.PI * 2);
    ctx.fill();
  } else if (characterId === 'bram-bear') {
    ctx.beginPath();
    ctx.ellipse(0, -6, 58, 52, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    // Bear snout
    ctx.fillStyle = meta.secondaryColor;
    ctx.beginPath();
    ctx.ellipse(6, 14, 28, 22, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else if (characterId === 'zuzu-cat') {
    ctx.beginPath();
    ctx.ellipse(0, -4, 54, 48, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    // Cute cat muzzle
    ctx.fillStyle = meta.secondaryColor;
    ctx.beginPath();
    ctx.ellipse(4, 14, 24, 16, 0, 0, Math.PI * 2);
    ctx.fill();
  } else {
    // Prof. Fern Sprout (charming stylized human/botanist cartoon)
    ctx.fillStyle = '#F6D0B1';
    ctx.beginPath();
    ctx.ellipse(0, -6, 48, 52, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    // Leafy hair tuft
    ctx.fillStyle = meta.primaryColor;
    ctx.beginPath();
    ctx.arc(-26, -42, 24, 0, Math.PI * 2);
    ctx.arc(0, -52, 28, 0, Math.PI * 2);
    ctx.arc(28, -40, 22, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  // Rim light highlight on head
  ctx.strokeStyle = 'rgba(255,255,255,0.28)';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(0, -10, 46, -Math.PI * 0.85, -Math.PI * 0.25);
  ctx.stroke();
  ctx.strokeStyle = ink;
  ctx.lineWidth = lw;

  // EYES (Expressive + Blinking + Glossy Pixar Specular Catchlights!)
  drawEyes(ctx, characterId, emotion, isBlinking, t, ink, style);

  // NOSE / BEAK
  if (characterId === 'kiki-bunny') {
    // Adorable glossy pink bunny button nose
    ctx.fillStyle = make3DFill(ctx, 6, 5, 11, '#FF8FAB', is3D);
    ctx.beginPath();
    ctx.ellipse(6, 6, 9, 6.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.75)';
    ctx.beginPath();
    ctx.ellipse(3, 3.5, 3, 2, -0.3, 0, Math.PI * 2);
    ctx.fill();
  } else if (characterId === 'luna-owl') {
    ctx.fillStyle = '#F77F00';
    ctx.beginPath();
    ctx.moveTo(0, -4);
    ctx.lineTo(12, 8);
    ctx.lineTo(0, 18);
    ctx.lineTo(-8, 8);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (characterId !== 'pip-robot') {
    ctx.fillStyle = characterId === 'zuzu-cat' ? '#FF758F' : '#2B2D42';
    ctx.beginPath();
    ctx.ellipse(8, 6, 9, 6.5, 0, 0, Math.PI * 2);
    ctx.fill();
    // Nose shine
    ctx.fillStyle = 'rgba(255,255,255,0.55)';
    ctx.beginPath();
    ctx.ellipse(5, 4, 3, 2, -0.3, 0, Math.PI * 2);
    ctx.fill();
  }

  // ROSY CHEEKS
  if (characterId !== 'pip-robot') {
    ctx.fillStyle = 'rgba(255, 107, 129, 0.32)';
    ctx.beginPath();
    ctx.ellipse(-28, 12, 10, 6, 0, 0, Math.PI * 2);
    ctx.ellipse(34, 12, 10, 6, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // MOUTH (Lip-Sync + Emotion!)
  drawMouth(ctx, characterId, emotion, talkAmp, ink, style);

  // Front Head Accessories (glasses, explorer goggles, detective cap, astro visor)
  drawHeadAccessories(ctx, characterId, meta, lw, ink);

  ctx.restore(); // end head

  // 6. FRONT ARM + OPTIONAL PROP
  const frontArmAngle = reachUp
    ? -2.5 + Math.cos(t * 9) * 0.24
    : pose === 'point'
      ? -1.25 + Math.sin(t * 5) * 0.08
      : pose === 'celebrate'
        ? -2.5 + Math.cos(t * 8) * 0.25
        : pose === 'talk' || isTalking
          ? -0.55 + Math.sin(t * 7.5) * 0.28
          : 0.22 + walkCycle * 0.52;

  ctx.save();
  ctx.translate(32, -112);
  ctx.rotate(frontArmAngle);
  ctx.fillStyle = meta.clothingColor;
  roundedRect(ctx, -11, 0, 22, 54, 11);
  ctx.fill();
  ctx.stroke();
  // Hand / Paw
  ctx.fillStyle = meta.secondaryColor;
  ctx.beginPath();
  ctx.arc(0, 56, 13, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  if (prop && prop !== 'none') {
    drawProp(ctx, prop, 4, 58, t, ink, lw, style);
  }
  ctx.restore();

  ctx.restore(); // end character root
}

function drawHeadFeaturesBack(
  ctx: CanvasRenderingContext2D,
  id: CharacterId,
  meta: CharacterMeta,
  t: number,
  lw: number,
  ink: string,
  style: ArtStyleSpec
) {
  ctx.strokeStyle = ink;
  ctx.lineWidth = lw;

  if (id === 'kiki-bunny') {
    const earBounce = Math.sin(t * 5.2) * 0.08;
    const is3D = Boolean(style.lineless3D);
    // Tall fluffy 3D Bunny Ears with soft pink inner ear!
    [
      { x: -24, y: -52, rot: -0.22 - earBounce },
      { x: 24, y: -52, rot: 0.22 + earBounce }
    ].forEach((ear) => {
      ctx.save();
      ctx.translate(ear.x, ear.y);
      ctx.rotate(ear.rot);
      ctx.fillStyle = make3DFill(ctx, 0, -40, 44, '#FFF9F4', is3D);
      ctx.beginPath();
      ctx.ellipse(0, -38, 19, 48, 0, 0, Math.PI * 2);
      ctx.fill();
      maybeStroke(ctx, style);
      // Soft pink 3D inner ear
      ctx.fillStyle = make3DFill(ctx, 0, -36, 26, '#FFB3C6', is3D);
      ctx.beginPath();
      ctx.ellipse(0, -35, 10, 32, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    });
  } else if (id === 'milo-fox' || id === 'zuzu-cat') {
    const earTwitch = Math.sin(t * 3.1) > 0.92 ? 0.14 : 0;
    // Left Ear
    ctx.save();
    ctx.translate(-34, -44);
    ctx.rotate(-0.35 - earTwitch);
    ctx.fillStyle = meta.primaryColor;
    ctx.beginPath();
    ctx.moveTo(-18, 12);
    ctx.quadraticCurveTo(-8, -36, 4, -44);
    ctx.quadraticCurveTo(22, -26, 20, 12);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = meta.secondaryColor;
    ctx.beginPath();
    ctx.moveTo(-8, 6);
    ctx.quadraticCurveTo(0, -22, 4, -26);
    ctx.quadraticCurveTo(12, -16, 10, 6);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    // Right Ear
    ctx.save();
    ctx.translate(34, -44);
    ctx.rotate(0.35 + earTwitch);
    ctx.fillStyle = meta.primaryColor;
    ctx.beginPath();
    ctx.moveTo(-20, 12);
    ctx.quadraticCurveTo(-22, -26, -4, -44);
    ctx.quadraticCurveTo(8, -36, 18, 12);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = meta.secondaryColor;
    ctx.beginPath();
    ctx.moveTo(-10, 6);
    ctx.quadraticCurveTo(-12, -16, -4, -26);
    ctx.quadraticCurveTo(0, -22, 8, 6);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  } else if (id === 'bram-bear') {
    [[-42, -42], [42, -42]].forEach(([ex, ey]) => {
      ctx.fillStyle = meta.primaryColor;
      ctx.beginPath();
      ctx.arc(ex, ey, 20, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = meta.secondaryColor;
      ctx.beginPath();
      ctx.arc(ex, ey, 10, 0, Math.PI * 2);
      ctx.fill();
    });
  } else if (id === 'luna-owl') {
    // Feather ear tufts
    ctx.fillStyle = meta.primaryColor;
    [[-34, -44, -0.5], [34, -44, 0.5]].forEach(([ex, ey, rot]) => {
      ctx.save();
      ctx.translate(ex, ey);
      ctx.rotate(rot);
      ctx.beginPath();
      ctx.moveTo(-12, 10);
      ctx.lineTo(0, -26);
      ctx.lineTo(14, 10);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    });
  } else if (id === 'pip-robot') {
    // Glowing antenna
    ctx.beginPath();
    ctx.moveTo(0, -52);
    ctx.lineTo(0, -82);
    ctx.stroke();
    ctx.fillStyle = style.palette.accent3;
    ctx.beginPath();
    ctx.arc(0, -88, 10 + Math.sin(t * 7) * 2, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }
}

function drawHeadAccessories(
  ctx: CanvasRenderingContext2D,
  id: CharacterId,
  meta: CharacterMeta,
  lw: number,
  ink: string
) {
  ctx.strokeStyle = ink;
  ctx.lineWidth = lw;

  if (id === 'kiki-bunny') {
    // Signature adorable oversized round dark glasses (ViraToon Kiki charm!)
    ctx.strokeStyle = '#2B2D42';
    ctx.lineWidth = 4.5;
    ctx.beginPath();
    ctx.arc(-18, -11, 20, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(24, -11, 20, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(2, -11);
    ctx.lineTo(4, -11);
    ctx.stroke();
    // Subtle glossy lens shine
    ctx.fillStyle = 'rgba(255,255,255,0.18)';
    ctx.beginPath();
    ctx.arc(-18, -11, 18, 0, Math.PI * 2);
    ctx.arc(24, -11, 18, 0, Math.PI * 2);
    ctx.fill();
  } else if (id === 'bram-bear') {
    // Cozy Detective Cap
    ctx.fillStyle = '#457B9D';
    ctx.beginPath();
    ctx.arc(0, -44, 42, Math.PI, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Brim
    ctx.fillStyle = '#1D3557';
    ctx.beginPath();
    ctx.ellipse(16, -44, 34, 9, 0.08, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else if (id === 'sprout-prof') {
    // Round scholar glasses
    ctx.strokeStyle = '#FFD166';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(-16, -12, 16, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(22, -12, 16, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, -12);
    ctx.lineTo(6, -12);
    ctx.stroke();
  } else if (id === 'milo-fox') {
    // Explorer brass goggles on forehead
    ctx.fillStyle = '#FFB703';
    roundedRect(ctx, -38, -56, 76, 18, 9);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#8ECAE6';
    ctx.beginPath();
    ctx.arc(-14, -47, 11, 0, Math.PI * 2);
    ctx.arc(16, -47, 11, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else if (id === 'zuzu-cat') {
    // Star hairclip / astro badge
    ctx.fillStyle = meta.accentColor;
    ctx.beginPath();
    ctx.arc(30, -34, 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }
}

function drawEyes(
  ctx: CanvasRenderingContext2D,
  id: CharacterId,
  emotion: Emotion,
  isBlinking: boolean,
  t: number,
  ink: string,
  style: ArtStyleSpec
) {
  const leftX = -16;
  const rightX = 22;
  const eyeY = -12;

  if (id === 'pip-robot') {
    // Expressive glowing LED eyes
    ctx.fillStyle = style.palette.accent2;
    ctx.strokeStyle = style.palette.accent2;
    ctx.lineWidth = 5;
    [leftX, rightX].forEach((ex) => {
      if (isBlinking) {
        ctx.beginPath();
        ctx.moveTo(ex - 11, eyeY);
        ctx.lineTo(ex + 11, eyeY);
        ctx.stroke();
      } else if (emotion === 'happy' || emotion === 'excited') {
        ctx.beginPath();
        ctx.arc(ex, eyeY + 4, 11, Math.PI * 1.1, Math.PI * 1.9);
        ctx.stroke();
      } else {
        ctx.beginPath();
        ctx.arc(ex, eyeY, emotion === 'surprised' ? 12 : 9, 0, Math.PI * 2);
        ctx.fill();
      }
    });
    return;
  }

  const eyeRadius = emotion === 'surprised' ? 14 : 12;
  const pupilLookX = Math.sin(t * 1.1) * 2.5 + 2.5;
  const pupilLookY = emotion === 'thinking' ? -4 : 0;

  [leftX, rightX].forEach((ex, idx) => {
    if (emotion === 'laughing') {
      // Hilarious happy squeezed-shut ^ ^ laughing eyes!
      ctx.strokeStyle = ink;
      ctx.lineWidth = 4.5;
      ctx.beginPath();
      ctx.arc(ex, eyeY + 5, 11, Math.PI * 1.12, Math.PI * 1.88);
      ctx.stroke();
    } else if (emotion === 'silly') {
      // Goofy cartoon wobbly cross-eyes!
      ctx.fillStyle = '#FFFFFF';
      ctx.strokeStyle = ink;
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.arc(ex, eyeY, idx === 0 ? 14 : 10, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      const wobbleX = (idx === 0 ? 4 : -4) + Math.sin(t * 9) * 2;
      const wobbleY = Math.cos(t * 9) * 3;
      ctx.fillStyle = '#1B1B2F';
      ctx.beginPath();
      ctx.arc(ex + wobbleX, eyeY + wobbleY, 5.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.arc(ex + wobbleX - 2, eyeY + wobbleY - 2, 2.2, 0, Math.PI * 2);
      ctx.fill();
    } else if (isBlinking) {
      ctx.strokeStyle = ink;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(ex, eyeY + 2, 10, 0.15, Math.PI - 0.15);
      ctx.stroke();
    } else if (emotion === 'happy' || emotion === 'warm') {
      // Joyful oversized glossy Pixar 3D eyes with warm chestnut iris & twin sparkles!
      const rEye = style.lineless3D ? eyeRadius * 1.18 : eyeRadius;
      ctx.fillStyle = '#FFFFFF';
      ctx.strokeStyle = style.lineless3D ? 'rgba(60,40,70,0.15)' : ink;
      ctx.lineWidth = style.lineless3D ? 1.5 : 3.5;
      ctx.beginPath();
      ctx.ellipse(ex, eyeY, rEye, rEye * 1.08, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Rich glossy iris gradient
      const irisGrad = ctx.createRadialGradient(
        ex + pupilLookX,
        eyeY + pupilLookY + 3,
        2,
        ex + pupilLookX,
        eyeY + pupilLookY,
        rEye * 0.72
      );
      irisGrad.addColorStop(0, '#5C3A21');
      irisGrad.addColorStop(0.6, '#2A1810');
      irisGrad.addColorStop(1, '#120A07');
      ctx.fillStyle = style.lineless3D ? irisGrad : '#1B1B2F';
      ctx.beginPath();
      ctx.arc(ex + pupilLookX, eyeY + pupilLookY, style.lineless3D ? 8.8 : 6.5, 0, Math.PI * 2);
      ctx.fill();

      // Twin animated Pixar specular catchlights!
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.arc(ex + pupilLookX - 3.2, eyeY + pupilLookY - 3.4, 3.6, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(ex + pupilLookX + 3.2, eyeY + pupilLookY + 2.8, 1.8, 0, Math.PI * 2);
      ctx.fill();
    } else {
      const rEye = style.lineless3D ? eyeRadius * 1.18 : eyeRadius;
      ctx.fillStyle = '#FFFFFF';
      ctx.strokeStyle = style.lineless3D ? 'rgba(60,40,70,0.15)' : ink;
      ctx.lineWidth = style.lineless3D ? 1.5 : 3.5;
      ctx.beginPath();
      ctx.ellipse(ex, eyeY, rEye, rEye * 1.1, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#1B1218';
      ctx.beginPath();
      ctx.arc(ex + pupilLookX, eyeY + pupilLookY, emotion === 'surprised' ? 5.5 : 8.4, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.arc(ex + pupilLookX - 3, eyeY + pupilLookY - 3, 3.4, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(ex + pupilLookX + 2.8, eyeY + pupilLookY + 2.4, 1.6, 0, Math.PI * 2);
      ctx.fill();
    }

    // Expressive Eyebrows
    ctx.strokeStyle = ink;
    ctx.lineWidth = 4.2;
    ctx.beginPath();
    if (emotion === 'determined') {
      const slant = idx === 0 ? 5 : -5;
      ctx.moveTo(ex - 11, eyeY - 19 - slant);
      ctx.lineTo(ex + 11, eyeY - 19 + slant);
    } else if (emotion === 'surprised' || emotion === 'excited') {
      ctx.arc(ex, eyeY - 16, 11, Math.PI * 1.15, Math.PI * 1.85);
    } else if (emotion === 'curious' || emotion === 'thinking') {
      const lift = idx === 1 ? -6 : 0;
      ctx.moveTo(ex - 10, eyeY - 18 + lift);
      ctx.quadraticCurveTo(ex, eyeY - 23 + lift, ex + 10, eyeY - 18 + lift);
    } else {
      ctx.moveTo(ex - 9, eyeY - 19);
      ctx.quadraticCurveTo(ex, eyeY - 23, ex + 9, eyeY - 19);
    }
    ctx.stroke();
  });
}

function drawMouth(
  ctx: CanvasRenderingContext2D,
  id: CharacterId,
  emotion: Emotion,
  talkAmp: number,
  ink: string,
  style: ArtStyleSpec
) {
  const mx = 6;
  const my = 20;

  if (id === 'pip-robot') {
    // Digital waveform mouth
    ctx.strokeStyle = style.palette.accent3;
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    for (let i = -20; i <= 20; i += 4) {
      const wave = talkAmp > 0.05 ? Math.sin(i * 0.45 + talkAmp * 14) * (4 + talkAmp * 8) : Math.cos(i * 0.08) * 3;
      if (i === -20) ctx.moveTo(mx + i, my - 4 + wave);
      else ctx.lineTo(mx + i, my - 4 + wave);
    }
    ctx.stroke();
    return;
  }

  if (emotion === 'silly' && talkAmp <= 0.14) {
    // Goofy sticking-out pink cartoon tongue!
    ctx.strokeStyle = ink;
    ctx.lineWidth = 3.8;
    ctx.beginPath();
    ctx.arc(mx, my - 4, 14, 0.2, Math.PI - 0.2);
    ctx.stroke();
    ctx.fillStyle = '#FF5C8A';
    ctx.beginPath();
    ctx.ellipse(mx + 6, my + 10, 9, 12, 0.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else if (emotion === 'laughing' || talkAmp > 0.14) {
    // Animated huge joyful laughing / talking mouth with pink tongue!
    const laughBoost = emotion === 'laughing' ? 0.85 : talkAmp;
    const openH = 7 + laughBoost * 15;
    const openW = 12 + laughBoost * 7;
    ctx.fillStyle = '#590D22';
    ctx.strokeStyle = ink;
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.ellipse(mx, my + 2, openW, openH, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Cute pink tongue
    ctx.fillStyle = '#FF758F';
    ctx.beginPath();
    ctx.ellipse(mx, my + openH * 0.45, openW * 0.65, openH * 0.42, 0, 0, Math.PI * 2);
    ctx.fill();
  } else if (emotion === 'surprised') {
    ctx.fillStyle = '#590D22';
    ctx.strokeStyle = ink;
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.ellipse(mx, my + 2, 8, 11, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else if (emotion === 'thinking' || emotion === 'curious') {
    ctx.strokeStyle = ink;
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.moveTo(mx - 10, my + 2);
    ctx.quadraticCurveTo(mx, my - 2, mx + 10, my + 3);
    ctx.stroke();
  } else {
    // Warm cheerful cartoon smile
    ctx.strokeStyle = ink;
    ctx.lineWidth = 3.8;
    ctx.beginPath();
    ctx.arc(mx, my - 4, 13, 0.25, Math.PI - 0.25);
    ctx.stroke();
  }
}

function drawProp(
  ctx: CanvasRenderingContext2D,
  prop: PropType,
  x: number,
  y: number,
  t: number,
  ink: string,
  lw: number,
  style: ArtStyleSpec
) {
  ctx.save();
  ctx.translate(x, y);
  ctx.strokeStyle = ink;
  ctx.lineWidth = lw * 0.85;

  if (prop === 'lantern') {
    const glow = 26 + Math.sin(t * 6) * 5;
    const grad = ctx.createRadialGradient(0, 26, 4, 0, 26, glow * 1.8);
    grad.addColorStop(0, 'rgba(255, 224, 102, 0.85)');
    grad.addColorStop(1, 'rgba(255, 224, 102, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(0, 26, glow * 1.8, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#FFE066';
    roundedRect(ctx, -14, 10, 28, 34, 8);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#495057';
    roundedRect(ctx, -17, 4, 34, 9, 4);
    ctx.fill();
    ctx.stroke();
  } else if (prop === 'magnifying-glass') {
    ctx.fillStyle = '#8D5B4C';
    roundedRect(ctx, -4, 0, 8, 28, 4);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = 'rgba(142, 202, 230, 0.65)';
    ctx.beginPath();
    ctx.arc(0, -18, 20, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else if (prop === 'book') {
    ctx.fillStyle = style.palette.accent1;
    roundedRect(ctx, -22, -16, 44, 32, 5);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#FFFDF7';
    roundedRect(ctx, -16, -12, 32, 24, 3);
    ctx.fill();
  } else if (prop === 'crystal') {
    ctx.fillStyle = style.palette.accent2;
    ctx.beginPath();
    ctx.moveTo(0, -34);
    ctx.lineTo(16, -6);
    ctx.lineTo(0, 20);
    ctx.lineTo(-16, -6);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (prop === 'telescope') {
    ctx.rotate(-0.45);
    ctx.fillStyle = '#FFB703';
    roundedRect(ctx, -10, -10, 56, 18, 6);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#023047';
    roundedRect(ctx, 42, -12, 10, 22, 4);
    ctx.fill();
    ctx.stroke();
  } else if (prop === 'compass') {
    ctx.fillStyle = '#FFB703';
    ctx.beginPath();
    ctx.arc(0, 0, 18, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.arc(0, 0, 13, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#E63946';
    ctx.beginPath();
    ctx.moveTo(0, -10);
    ctx.lineTo(4, 0);
    ctx.lineTo(-4, 0);
    ctx.closePath();
    ctx.fill();
  } else if (prop === 'coffee') {
    ctx.fillStyle = '#F8F9FA';
    roundedRect(ctx, -14, -14, 28, 28, 6);
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,0.75)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-4, -20);
    ctx.quadraticCurveTo(-8 + Math.sin(t * 4) * 4, -28, -4, -36);
    ctx.moveTo(6, -20);
    ctx.quadraticCurveTo(2 + Math.cos(t * 4) * 4, -28, 6, -36);
    ctx.stroke();
  }

  ctx.restore();
}

function drawOllieOctopus3D(
  ctx: CanvasRenderingContext2D,
  meta: CharacterMeta,
  t: number,
  emotion: Emotion,
  isBlinking: boolean,
  talkAmp: number,
  style: ArtStyleSpec,
  is3D: boolean
) {
  // 6 Animated Wiggling Squishy 3D Octopus Tentacles!
  for (let i = 0; i < 6; i++) {
    const spread = (i - 2.5) * 28;
    const wave = Math.sin(t * 6.5 + i * 1.1) * 18;
    ctx.save();
    ctx.strokeStyle = make3DFill(ctx, spread, -55, 50, meta.primaryColor, is3D) as unknown as string;
    ctx.fillStyle = make3DFill(ctx, spread, -55, 50, meta.primaryColor, is3D);
    ctx.beginPath();
    ctx.moveTo(spread * 0.65, -75);
    ctx.quadraticCurveTo(spread + wave, -35, spread * 1.25 - wave * 0.6, -6);
    ctx.arc(spread * 1.25 - wave * 0.6, -6, 12, 0, Math.PI * 2);
    ctx.lineWidth = 22;
    ctx.lineCap = 'round';
    ctx.stroke();
    // Cute pink suction dots
    ctx.fillStyle = '#F9A8D4';
    ctx.beginPath();
    ctx.arc(spread * 1.1 - wave * 0.3, -24, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Giant Glossy 3D Purple Octopus Bulb Head!
  ctx.fillStyle = make3DFill(ctx, 0, -130, 86, meta.primaryColor, is3D);
  ctx.beginPath();
  ctx.ellipse(0, -132, 74, 68, 0, 0, Math.PI * 2);
  ctx.fill();
  maybeStroke(ctx, style);

  // Specular glossy candy highlight on forehead
  ctx.fillStyle = 'rgba(255,255,255,0.42)';
  ctx.beginPath();
  ctx.ellipse(-26, -162, 22, 12, -0.45, 0, Math.PI * 2);
  ctx.fill();

  // Expressive Pixar Eyes + Rosy Cheeks + Big Smile
  ctx.save();
  ctx.translate(0, -112);
  drawEyes(ctx, 'kiki-bunny', emotion, isBlinking, t, style.palette.ink, style);
  ctx.fillStyle = 'rgba(255, 130, 180, 0.45)';
  ctx.beginPath();
  ctx.ellipse(-34, 10, 12, 7, 0, 0, Math.PI * 2);
  ctx.ellipse(38, 10, 12, 7, 0, 0, Math.PI * 2);
  ctx.fill();
  drawMouth(ctx, 'kiki-bunny', emotion, talkAmp, style.palette.ink, style);
  ctx.restore();
}
