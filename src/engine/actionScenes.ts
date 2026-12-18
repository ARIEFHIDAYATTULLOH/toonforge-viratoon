import { ArtStyleSpec, Scene, SceneAction } from '../types';
import { drawCartoonCharacter } from './characters';

export const SCENE_ACTIONS: Array<{ id: SceneAction; label: string; emoji: string }> = [
  { id: 'play-ball', label: 'Playing Soccer / Ball', emoji: '⚽' },
  { id: 'swim-ocean', label: 'Swimming Underwater With Fish', emoji: '🐠' },
  { id: 'bubble-chase', label: 'Chasing & Popping Bubbles', emoji: '🫧' },
  { id: 'chase-giggle', label: 'Funny Cartoon Chase', emoji: '🏃' },
  { id: 'pancake-bounce', label: 'Giant Pancake Trampoline Flip', emoji: '🥞' },
  { id: 'skateboard-zoom', label: 'Skateboard & Scooter Stunts', emoji: '🛹' },
  { id: 'balloon-float', label: 'Floating With Rainbow Balloons', emoji: '🎈' },
  { id: 'juggle-circus', label: 'Circus Juggling & Catch', emoji: '🎪' },
  { id: 'dance-party', label: 'Disco Dance-Off & Music', emoji: '🕺' }
];

// Smart auto-picker so every scene gets an action matching its story keywords (or varied dynamically!)
export function resolveSceneAction(scene: Scene, sceneIndex: number): SceneAction {
  if (scene.action) return scene.action;
  if (scene.background === 'deep-ocean') return 'swim-ocean';
  const text = `${scene.chapterTitle} ${scene.narration}`.toLowerCase();
  if (/ocean|sea|swim|fish|octopus|reef|whale|crab/.test(text)) return 'swim-ocean';
  if (/ball|soccer|kick|catch|bowling|snowball|meatball/.test(text)) return 'play-ball';
  if (/pancake|trampoline|jelly|bounce|pogo|bounce/.test(text)) return 'pancake-bounce';
  if (/bubble|soap|rain|popcorn|ice cream|sprinkle/.test(text)) return 'bubble-chase';
  if (/skate|scooter|slide|surf|train|rocket|zoom|race/.test(text)) return 'skateboard-zoom';
  if (/balloon|float|cloud|kite|fly|sky|moon/.test(text)) return 'balloon-float';
  if (/juggle|circus|sock|duck|instrument|hat/.test(text)) return 'juggle-circus';
  if (/dance|disco|party|boogie|music|sing|parade|celebrat/.test(text)) return 'dance-party';
  if (/chase|run|sneak|tip-toe|vacuum|monster|hide/.test(text)) return 'chase-giggle';

  const cycle: SceneAction[] = [
    'play-ball',
    'bubble-chase',
    'skateboard-zoom',
    'chase-giggle',
    'pancake-bounce',
    'balloon-float',
    'juggle-circus',
    'dance-party'
  ];
  return cycle[sceneIndex % cycle.length];
}

export interface ActionStageResult {
  leadX: number;
  leadY: number;
  sideX: number;
  sideY: number;
}

export function drawLivingActionStage(params: {
  ctx: CanvasRenderingContext2D;
  scene: Scene;
  sceneIndex: number;
  localT: number;
  progress: number;
  W: number;
  H: number;
  style: ArtStyleSpec;
}): ActionStageResult {
  const { ctx, scene, sceneIndex, localT, progress, W, H, style } = params;
  const action = resolveSceneAction(scene, sceneIndex);
  const groundY = H * 0.84;
  const hasTwo = Boolean(scene.sideCharacter);
  const leadTalking =
    (scene.speakingCharacter === 'lead' || (scene.speakingCharacter === 'narrator' && !hasTwo)) &&
    progress > 0.04 &&
    progress < 0.95;
  const sideTalking = scene.speakingCharacter === 'side' && progress > 0.04 && progress < 0.95;

  // ==================== 1. PLAYING SOCCER / BOUNCY BALL ====================
  if (action === 'play-ball') {
    const cycleDur = 2.6; // full pass L->R or R->L every 2.6s
    const cycleNum = Math.floor(localT / cycleDur);
    const u = (localT % cycleDur) / cycleDur; // 0 -> 1
    const goingRight = cycleNum % 2 === 0;

    // Both characters dynamically run across the pitch to meet and kick the ball!
    const leadBaseX = W * 0.27 + Math.sin(localT * 1.4) * 115;
    const sideBaseX = W * 0.73 + Math.cos(localT * 1.3) * 115;

    // Kick animation right when ball launches (u < 0.22) or arrives (u > 0.85)
    const leadKick = goingRight && u < 0.24 ? Math.sin((u / 0.24) * Math.PI) : 0;
    const sideKick = !goingRight && u < 0.24 ? Math.sin((u / 0.24) * Math.PI) : 0;
    const leadJump = !goingRight && u > 0.82 ? Math.sin(((u - 0.82) / 0.18) * Math.PI) * 55 : 0;
    const sideJump = goingRight && u > 0.82 ? Math.sin(((u - 0.82) / 0.18) * Math.PI) * 55 : 0;

    // Draw Lead Player
    drawCartoonCharacter({
      ctx,
      characterId: scene.leadCharacter,
      x: leadBaseX,
      y: groundY,
      scale: 1.56,
      facing: 1,
      t: localT,
      emotion: leadKick > 0.3 ? 'excited' : scene.leadEmotion,
      pose: 'walk',
      isTalking: leadTalking,
      style,
      runSpeed: 1.45,
      kickPhase: leadKick,
      yOffset: leadJump
    });

    // Draw Co-Star Player
    if (scene.sideCharacter) {
      drawCartoonCharacter({
        ctx,
        characterId: scene.sideCharacter,
        x: sideBaseX,
        y: groundY,
        scale: 1.54,
        facing: -1,
        t: localT + 0.8,
        emotion: sideKick > 0.3 ? 'laughing' : scene.sideEmotion || 'excited',
        pose: 'walk',
        isTalking: sideTalking,
        style,
        runSpeed: 1.45,
        kickPhase: sideKick,
        yOffset: sideJump
      });
    }

    // Parabolic Bouncing Cartoon Soccer / Beach Ball flying between them!
    const startX = goingRight ? leadBaseX + 90 : sideBaseX - 90;
    const endX = goingRight ? (hasTwo ? sideBaseX - 90 : W * 0.82) : leadBaseX + 90;
    const ballX = startX + (endX - startX) * u;
    const arcHeight = Math.sin(u * Math.PI) * 330 + Math.abs(Math.sin(u * Math.PI * 2)) * 35;
    const ballY = groundY - 42 - arcHeight;

    // Ball ground shadow
    ctx.save();
    ctx.fillStyle = 'rgba(0,0,0,0.25)';
    const shScale = Math.max(0.35, 1 - arcHeight / 420);
    ctx.beginPath();
    ctx.ellipse(ballX, groundY + 12, 46 * shScale, 12 * shScale, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Motion trail arcs behind ball
    for (let tr = 1; tr <= 3; tr++) {
      const tu = Math.max(0, u - tr * 0.035);
      const tx = startX + (endX - startX) * tu;
      const ty = groundY - 42 - (Math.sin(tu * Math.PI) * 330 + Math.abs(Math.sin(tu * Math.PI * 2)) * 35);
      ctx.fillStyle = `rgba(255, 230, 109, ${(0.35 - tr * 0.09).toFixed(2)})`;
      ctx.beginPath();
      ctx.arc(tx, ty, 30 - tr * 6, 0, Math.PI * 2);
      ctx.fill();
    }

    // Draw colorful spinning cartoon beach/soccer ball!
    drawCartoonBall(ctx, ballX, ballY, 44, localT * (goingRight ? 7 : -7), style);

    // Comic "POW!" starburst on kick impact!
    if (u < 0.14) {
      drawImpactBurst(ctx, startX, groundY - 55, (0.14 - u) / 0.14, style.palette.accent3);
    }

    return { leadX: leadBaseX, leadY: groundY - leadJump, sideX: sideBaseX, sideY: groundY - sideJump };
  }

  // ==================== 1B. SWIMMING UNDERWATER WITH FISH & OCTOPUS (VIRATOON EP 18 VIBE!) ====================
  if (action === 'swim-ocean') {
    const leadX = W * 0.38 + Math.sin(localT * 1.1) * 240;
    const leadDir: 1 | -1 = Math.cos(localT * 1.1) >= 0 ? 1 : -1;
    const leadSwimH = 165 + Math.sin(localT * 2.4) * 55;

    const sideX = W * 0.65 + Math.cos(localT * 0.95) * 210;
    const sideDir: 1 | -1 = -Math.sin(localT * 0.95) >= 0 ? 1 : -1;
    const sideSwimH = 155 + Math.cos(localT * 2.1) * 55;

    // Rising glossy underwater bubble stream!
    for (let b = 0; b < 14; b++) {
      const bx = ((b * 155 + Math.sin(localT * 2 + b) * 35) % (W - 100)) + 50;
      const by = H - ((localT * (95 + (b % 3) * 30) + b * 95) % (H + 80));
      const r = 10 + (b % 4) * 7;
      ctx.fillStyle = 'rgba(224, 247, 250, 0.42)';
      ctx.strokeStyle = 'rgba(255,255,255,0.75)';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(bx, by, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    drawCartoonCharacter({
      ctx,
      characterId: scene.leadCharacter,
      x: leadX,
      y: groundY,
      scale: 1.5,
      facing: leadDir,
      t: localT,
      emotion: 'excited',
      pose: 'wave',
      isTalking: leadTalking,
      style,
      yOffset: leadSwimH,
      leanAngle: 0.22 * Math.sin(localT * 2.4),
      runSpeed: 1.1,
      reachUp: true
    });

    if (scene.sideCharacter) {
      drawCartoonCharacter({
        ctx,
        characterId: scene.sideCharacter,
        x: sideX,
        y: groundY,
        scale: 1.48,
        facing: sideDir,
        t: localT + 0.7,
        emotion: 'laughing',
        pose: 'celebrate',
        isTalking: sideTalking,
        style,
        yOffset: sideSwimH,
        leanAngle: 0.16 * Math.cos(localT * 2.1),
        runSpeed: 0.8
      });
    }

    return { leadX, leadY: groundY - leadSwimH, sideX, sideY: groundY - sideSwimH };
  }

  // ==================== 2. GIANT BOUNCY PANCAKE / TRAMPOLINE FLIP ====================
  if (action === 'pancake-bounce') {
    const cx = W * 0.5;
    const bounce1 = Math.abs(Math.sin(localT * 2.6));
    const bounce2 = Math.abs(Math.sin(localT * 2.6 + 1.55));
    const squash = 1 - Math.max(0, 0.25 - Math.min(bounce1, bounce2)) * 0.85;

    // Giant Animated Golden Pancake Trampoline with Butter & Syrup!
    ctx.save();
    ctx.translate(cx, groundY + 10);
    ctx.scale(2 - squash, squash);
    ctx.strokeStyle = style.palette.ink;
    ctx.lineWidth = 6;
    // Stack of 3 giant bouncy pancakes
    [0, -28, -56].forEach((py, idx) => {
      ctx.fillStyle = idx === 2 ? '#F4A261' : '#E76F51';
      ctx.beginPath();
      ctx.ellipse(0, py, 370 - idx * 14, 52, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    });
    // Melting golden syrup drips & pat of butter
    ctx.fillStyle = '#FFE66D';
    ctx.beginPath();
    ctx.roundRect(-55, -104, 110, 38, 12);
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    // Falling giant berries & rainbow sprinkles!
    for (let i = 0; i < 14; i++) {
      const fx = W * 0.18 + ((i * 137) % (W * 0.64));
      const fy = ((localT * (140 + (i % 4) * 35) + i * 97) % (H * 0.82));
      ctx.save();
      ctx.translate(fx, fy);
      ctx.rotate(localT * 2.5 + i);
      ctx.fillStyle = i % 3 === 0 ? '#FF2E63' : i % 3 === 1 ? '#4EA8DE' : '#FFE66D';
      ctx.strokeStyle = style.palette.ink;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(0, 0, i % 3 === 0 ? 18 : 13, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    // Characters leaping off the trampoline and doing FULL 360° SOMERSAULT FLIPS!
    const leadX = cx - 175 + Math.sin(localT * 1.3) * 45;
    const sideX = cx + 175 - Math.sin(localT * 1.3) * 45;
    const leadHeight = bounce1 * 290;
    const sideHeight = bounce2 * 270;
    const leadFlip = bounce1 > 0.35 ? (localT * 2.6) % (Math.PI * 2) : 0;
    const sideFlip = bounce2 > 0.35 ? -((localT * 2.6 + 1.55) % (Math.PI * 2)) : 0;

    drawCartoonCharacter({
      ctx,
      characterId: scene.leadCharacter,
      x: leadX,
      y: groundY - 45,
      scale: 1.48,
      facing: 1,
      t: localT,
      emotion: 'laughing',
      pose: 'celebrate',
      isTalking: leadTalking,
      style,
      yOffset: leadHeight,
      spinAngle: leadFlip,
      reachUp: bounce1 > 0.5
    });

    if (scene.sideCharacter) {
      drawCartoonCharacter({
        ctx,
        characterId: scene.sideCharacter,
        x: sideX,
        y: groundY - 45,
        scale: 1.45,
        facing: -1,
        t: localT + 0.5,
        emotion: 'silly',
        pose: 'jump',
        isTalking: sideTalking,
        style,
        yOffset: sideHeight,
        spinAngle: sideFlip,
        reachUp: bounce2 > 0.5
      });
    }

    return { leadX, leadY: groundY - leadHeight, sideX, sideY: groundY - sideHeight };
  }

  // ==================== 3. CHASING & POPPING GIANT RAINBOW BUBBLES ====================
  if (action === 'bubble-chase') {
    // Characters run left & right dynamically chasing floating rainbow bubbles!
    const leadX = W * 0.38 + Math.sin(localT * 1.45) * 320;
    const leadFacing: 1 | -1 = Math.cos(localT * 1.45) >= 0 ? 1 : -1;
    const sideX = W * 0.62 + Math.cos(localT * 1.25) * 300;
    const sideFacing: 1 | -1 = -Math.sin(localT * 1.25) >= 0 ? 1 : -1;

    const leadLeap = Math.max(0, Math.sin(localT * 3.4)) * 125;
    const sideLeap = Math.max(0, Math.cos(localT * 3.1)) * 115;

    drawCartoonCharacter({
      ctx,
      characterId: scene.leadCharacter,
      x: leadX,
      y: groundY,
      scale: 1.55,
      facing: leadFacing,
      t: localT,
      emotion: 'laughing',
      pose: 'walk',
      isTalking: leadTalking,
      style,
      runSpeed: 1.65,
      yOffset: leadLeap,
      reachUp: leadLeap > 25
    });

    if (scene.sideCharacter) {
      drawCartoonCharacter({
        ctx,
        characterId: scene.sideCharacter,
        x: sideX,
        y: groundY,
        scale: 1.5,
        facing: sideFacing,
        t: localT + 1.1,
        emotion: 'excited',
        pose: 'walk',
        isTalking: sideTalking,
        style,
        runSpeed: 1.55,
        yOffset: sideLeap,
        reachUp: sideLeap > 25
      });
    }

    // 14 Giant Shimmering Rainbow Bubbles rising across the stage — POP when touched!
    for (let i = 0; i < 14; i++) {
      const bx = ((i * 183 + Math.sin(localT * 1.6 + i) * 70 + W) % (W - 180)) + 90;
      const by = H - ((localT * (90 + (i % 4) * 28) + i * 115) % (H + 120));
      const r = 34 + (i % 4) * 14;
      const nearLead = Math.hypot(bx - leadX, by - (groundY - 220 - leadLeap)) < 125;
      const nearSide = hasTwo && Math.hypot(bx - sideX, by - (groundY - 220 - sideLeap)) < 125;

      if (nearLead || nearSide) {
        // POP BURST!
        drawImpactBurst(ctx, bx, by, 0.9, '#72EFDD');
      } else {
        ctx.save();
        const bGrad = ctx.createRadialGradient(bx - r * 0.3, by - r * 0.3, r * 0.1, bx, by, r);
        bGrad.addColorStop(0, 'rgba(255,255,255,0.85)');
        bGrad.addColorStop(0.55, i % 2 === 0 ? 'rgba(114,239,221,0.35)' : 'rgba(255,153,200,0.35)');
        bGrad.addColorStop(1, 'rgba(180,140,255,0.65)');
        ctx.fillStyle = bGrad;
        ctx.strokeStyle = 'rgba(255,255,255,0.85)';
        ctx.lineWidth = 3.5;
        ctx.beginPath();
        ctx.arc(bx, by, r, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        // Glossy crescent highlight
        ctx.fillStyle = 'rgba(255,255,255,0.85)';
        ctx.beginPath();
        ctx.ellipse(bx - r * 0.32, by - r * 0.32, r * 0.24, r * 0.13, -0.6, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    }

    return { leadX, leadY: groundY - leadLeap, sideX, sideY: groundY - sideLeap };
  }

  // ==================== 4. CLASSIC CARTOON SLAPSTICK CHASE ACROSS SCREEN ====================
  if (action === 'chase-giggle') {
    const passDur = 4.2;
    const passNum = Math.floor(localT / passDur);
    const u = (localT % passDur) / passDur;
    const dir: 1 | -1 = passNum % 2 === 0 ? 1 : -1;

    // Sprint completely across the screen and loop back from the other side!
    const runawayX = dir === 1 ? -140 + u * (W + 460) : W + 140 - u * (W + 460);
    const leadX = runawayX - dir * 240;
    const sideX = runawayX - dir * 470;

    // Draw Cartoon Speed Lines across background
    ctx.save();
    ctx.strokeStyle = 'rgba(255,255,255,0.22)';
    ctx.lineWidth = 4;
    for (let s = 0; s < 8; s++) {
      const sy = 220 + s * 88;
      const sx = ((localT * 1100 * -dir + s * 310) % W + W) % W;
      ctx.beginPath();
      ctx.moveTo(sx, sy);
      ctx.lineTo(sx + 180, sy);
      ctx.stroke();
    }
    ctx.restore();

    // Runaway Silly Bouncing Target (giant polka-dot rolling beach ball / cupcake / sock!)
    const targetBounce = Math.abs(Math.sin(localT * 9)) * 75;
    drawCartoonBall(ctx, runawayX, groundY - 46 - targetBounce, 48, localT * 11 * dir, style);

    drawCartoonCharacter({
      ctx,
      characterId: scene.leadCharacter,
      x: leadX,
      y: groundY,
      scale: 1.54,
      facing: dir,
      t: localT,
      emotion: 'laughing',
      pose: 'walk',
      isTalking: leadTalking,
      style,
      runSpeed: 2.1,
      leanAngle: 0.14
    });

    if (scene.sideCharacter) {
      drawCartoonCharacter({
        ctx,
        characterId: scene.sideCharacter,
        x: sideX,
        y: groundY,
        scale: 1.48,
        facing: dir,
        t: localT + 0.4,
        emotion: 'silly',
        pose: 'walk',
        isTalking: sideTalking,
        style,
        runSpeed: 2.0,
        leanAngle: 0.16,
        reachUp: true
      });
    }

    return {
      leadX: Math.max(200, Math.min(W - 200, leadX)),
      leadY: groundY,
      sideX: Math.max(200, Math.min(W - 200, sideX)),
      sideY: groundY
    };
  }

  // ==================== 5. SKATEBOARD & ROCKET SCOOTER STUNTS ====================
  if (action === 'skateboard-zoom') {
    const leadX = W * 0.5 + Math.sin(localT * 1.15) * 520;
    const dir: 1 | -1 = Math.cos(localT * 1.15) >= 0 ? 1 : -1;
    // Periodic ramp ollie jump!
    const olliePhase = (localT * 0.65) % 1;
    const ollieH = olliePhase > 0.65 ? Math.sin(((olliePhase - 0.65) / 0.35) * Math.PI) * 185 : 0;
    const boardTilt = ollieH > 10 ? -0.22 * dir : Math.sin(localT * 5) * 0.05;

    // Rainbow sparkle trail behind skateboard!
    for (let k = 1; k <= 6; k++) {
      ctx.fillStyle = ['#FF2E63', '#FFE66D', '#4ECDC4', '#A855F7'][k % 4];
      ctx.globalAlpha = 0.7 - k * 0.1;
      ctx.beginPath();
      ctx.arc(leadX - dir * (70 + k * 34), groundY - 22 - ollieH + Math.sin(localT * 12 + k) * 12, 14 - k * 1.5, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    // Animated Colorful Skateboard beneath lead character!
    ctx.save();
    ctx.translate(leadX, groundY - 12 - ollieH);
    ctx.rotate(boardTilt);
    ctx.fillStyle = style.palette.accent1;
    ctx.strokeStyle = style.palette.ink;
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.roundRect(-115, -14, 230, 26, 13);
    ctx.fill();
    ctx.stroke();
    // Spinning wheels
    [-72, 72].forEach((wx) => {
      ctx.save();
      ctx.translate(wx, 20);
      ctx.rotate(localT * 14 * dir);
      ctx.fillStyle = style.palette.accent3;
      ctx.beginPath();
      ctx.arc(0, 0, 18, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(-10, 0);
      ctx.lineTo(10, 0);
      ctx.stroke();
      ctx.restore();
    });
    ctx.restore();

    drawCartoonCharacter({
      ctx,
      characterId: scene.leadCharacter,
      x: leadX,
      y: groundY - 32,
      scale: 1.5,
      facing: dir,
      t: localT,
      emotion: ollieH > 30 ? 'laughing' : 'excited',
      pose: 'celebrate',
      isTalking: leadTalking,
      style,
      yOffset: ollieH,
      leanAngle: boardTilt * dir,
      reachUp: ollieH > 30
    });

    // Co-star cheering and jogging alongside in background!
    const sideX = W * 0.5 - Math.sin(localT * 1.15) * 340;
    if (scene.sideCharacter) {
      drawCartoonCharacter({
        ctx,
        characterId: scene.sideCharacter,
        x: sideX,
        y: groundY,
        scale: 1.45,
        facing: leadX > sideX ? 1 : -1,
        t: localT + 0.7,
        emotion: 'laughing',
        pose: 'walk',
        isTalking: sideTalking,
        style,
        runSpeed: 1.35
      });
    }

    return { leadX, leadY: groundY - ollieH, sideX, sideY: groundY };
  }

  // ==================== 6. FLOATING WITH RAINBOW HELIUM BALLOONS ====================
  if (action === 'balloon-float') {
    const floatX = W * 0.48 + Math.sin(localT * 0.9) * 320;
    const floatH = 210 + Math.sin(localT * 2.1) * 58;
    const dir: 1 | -1 = Math.cos(localT * 0.9) >= 0 ? 1 : -1;

    // 6 Colorful Swaying Helium Balloons lifting the character!
    const handX = floatX + dir * 45;
    const handY = groundY - floatH - 250;
    const bColors = ['#FF2E63', '#FFE66D', '#4ECDC4', '#A855F7', '#FF9F1C', '#38BDF8'];
    bColors.forEach((col, i) => {
      const bx = handX + (i - 2.5) * 44 + Math.sin(localT * 2.6 + i) * 14;
      const by = handY - 155 - (i % 2) * 38 + Math.cos(localT * 2.2 + i) * 10;
      ctx.strokeStyle = 'rgba(255,255,255,0.8)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(handX, handY);
      ctx.quadraticCurveTo((handX + bx) / 2, (handY + by) / 2 + 20, bx, by + 42);
      ctx.stroke();

      ctx.fillStyle = col;
      ctx.strokeStyle = style.palette.ink;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.ellipse(bx, by, 34, 42, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = 'rgba(255,255,255,0.55)';
      ctx.beginPath();
      ctx.ellipse(bx - 11, by - 14, 7, 13, -0.3, 0, Math.PI * 2);
      ctx.fill();
    });

    drawCartoonCharacter({
      ctx,
      characterId: scene.leadCharacter,
      x: floatX,
      y: groundY,
      scale: 1.44,
      facing: dir,
      t: localT,
      emotion: 'laughing',
      pose: 'wave',
      isTalking: leadTalking,
      style,
      yOffset: floatH,
      leanAngle: Math.sin(localT * 2) * 0.1,
      reachUp: true
    });

    // Co-star running underneath leaping to catch them!
    const sideX = floatX - dir * 165 + Math.cos(localT * 2.1) * 90;
    const sideLeap = Math.abs(Math.sin(localT * 3.4)) * 75;
    if (scene.sideCharacter) {
      drawCartoonCharacter({
        ctx,
        characterId: scene.sideCharacter,
        x: sideX,
        y: groundY,
        scale: 1.5,
        facing: floatX > sideX ? 1 : -1,
        t: localT + 0.5,
        emotion: 'silly',
        pose: 'walk',
        isTalking: sideTalking,
        style,
        runSpeed: 1.55,
        yOffset: sideLeap,
        reachUp: true
      });
    }

    return { leadX: floatX, leadY: groundY - floatH, sideX, sideY: groundY - sideLeap };
  }

  // ==================== 7. CIRCUS JUGGLING & CATCH ====================
  if (action === 'juggle-circus') {
    const leadX = W * 0.38 + Math.sin(localT * 1.1) * 95;
    const sideX = W * 0.70 + Math.cos(localT * 1.2) * 110;

    drawCartoonCharacter({
      ctx,
      characterId: scene.leadCharacter,
      x: leadX,
      y: groundY,
      scale: 1.55,
      facing: 1,
      t: localT,
      emotion: 'silly',
      pose: 'celebrate',
      isTalking: leadTalking,
      style,
      runSpeed: 0.9,
      reachUp: true
    });

    if (scene.sideCharacter) {
      const catchJump = Math.max(0, Math.sin(localT * 3.6)) * 70;
      drawCartoonCharacter({
        ctx,
        characterId: scene.sideCharacter,
        x: sideX,
        y: groundY,
        scale: 1.52,
        facing: -1,
        t: localT + 0.6,
        emotion: 'laughing',
        pose: 'jump',
        isTalking: sideTalking,
        style,
        runSpeed: 1.1,
        yOffset: catchJump
      });
    }

    // 4 Colorful Juggling Balls arcing in a true figure-8 cascade above lead character!
    const jColors = ['#FF2E63', '#FFE66D', '#4ECDC4', '#A855F7'];
    for (let j = 0; j < 4; j++) {
      const ph = localT * 3.6 + (j * Math.PI) / 2;
      const jx = leadX + Math.sin(ph) * 165;
      const jy = groundY - 260 - Math.abs(Math.cos(ph)) * 210;
      ctx.save();
      ctx.fillStyle = jColors[j];
      ctx.strokeStyle = style.palette.ink;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(jx, jy, 26, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = 'rgba(255,255,255,0.65)';
      ctx.beginPath();
      ctx.arc(jx - 8, jy - 8, 7, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    return { leadX, leadY: groundY, sideX, sideY: groundY };
  }

  // ==================== 8. FULL-STAGE DISCO DANCE PARTY ====================
  // Sweeping colorful disco spotlights!
  ctx.save();
  [
    { x: W * 0.2, col: 'rgba(255, 46, 147, 0.16)', sp: 1.4 },
    { x: W * 0.5, col: 'rgba(0, 240, 255, 0.16)', sp: -1.8 },
    { x: W * 0.8, col: 'rgba(255, 230, 109, 0.16)', sp: 1.6 }
  ].forEach((beam) => {
    const sweep = Math.sin(localT * beam.sp) * 260;
    ctx.fillStyle = beam.col;
    ctx.beginPath();
    ctx.moveTo(beam.x, 0);
    ctx.lineTo(beam.x + sweep - 140, H);
    ctx.lineTo(beam.x + sweep + 140, H);
    ctx.closePath();
    ctx.fill();
  });
  ctx.restore();

  // Floating Musical Notes (♪ ♫ ★) dancing across the room!
  const glyphs = ['♪', '♫', '★', '♪', '♫'];
  for (let m = 0; m < 10; m++) {
    const mx = ((m * 210 + Math.sin(localT * 2 + m) * 70) % (W - 140)) + 70;
    const my = H - ((localT * (110 + (m % 3) * 30) + m * 120) % (H * 0.85));
    ctx.save();
    ctx.translate(mx, my);
    ctx.rotate(Math.sin(localT * 4 + m) * 0.25);
    ctx.font = '800 46px sans-serif';
    ctx.fillStyle = m % 2 === 0 ? style.palette.accent3 : style.palette.accent2;
    ctx.fillText(glyphs[m % glyphs.length], 0, 0);
    ctx.restore();
  }

  // Both characters boogie-sliding, hopping, and spinning across the dance floor!
  const leadX = W * 0.36 + Math.sin(localT * 2.2) * 190;
  const sideX = W * 0.64 - Math.sin(localT * 2.2) * 190;
  const beatHop1 = Math.abs(Math.sin(localT * 5.6)) * 68;
  const beatHop2 = Math.abs(Math.cos(localT * 5.6)) * 68;

  drawCartoonCharacter({
    ctx,
    characterId: scene.leadCharacter,
    x: leadX,
    y: groundY,
    scale: 1.56,
    facing: Math.cos(localT * 2.2) >= 0 ? 1 : -1,
    t: localT,
    emotion: 'laughing',
    pose: 'celebrate',
    isTalking: leadTalking,
    style,
    runSpeed: 1.3,
    yOffset: beatHop1,
    reachUp: beatHop1 > 30
  });

  if (scene.sideCharacter) {
    drawCartoonCharacter({
      ctx,
      characterId: scene.sideCharacter,
      x: sideX,
      y: groundY,
      scale: 1.54,
      facing: Math.cos(localT * 2.2) >= 0 ? -1 : 1,
      t: localT + 0.5,
      emotion: 'silly',
      pose: 'celebrate',
      isTalking: sideTalking,
      style,
      runSpeed: 1.3,
      yOffset: beatHop2,
      reachUp: beatHop2 > 30
    });
  }

  return { leadX, leadY: groundY - beatHop1, sideX, sideY: groundY - beatHop2 };
}

function drawCartoonBall(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  r: number,
  rot: number,
  style: ArtStyleSpec
) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);

  // Vibrant beach/soccer cartoon ball panels
  const colors = ['#FFFFFF', '#FF2E63', '#FFE66D', '#00BBF9'];
  for (let i = 0; i < 4; i++) {
    ctx.fillStyle = colors[i];
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.arc(0, 0, r, (i * Math.PI) / 2, ((i + 1) * Math.PI) / 2);
    ctx.closePath();
    ctx.fill();
  }
  ctx.strokeStyle = style.palette.ink;
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.stroke();

  // Center white button & glossy highlight
  ctx.fillStyle = '#FFFFFF';
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.28, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.restore();
}

function drawImpactBurst(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  intensity: number,
  color: string
) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(0.6 + intensity * 0.6, 0.6 + intensity * 0.6);
  ctx.globalAlpha = Math.min(1, intensity);
  ctx.fillStyle = color;
  ctx.beginPath();
  for (let i = 0; i < 12; i++) {
    const ang = (i * Math.PI) / 6;
    const rad = i % 2 === 0 ? 58 : 24;
    const px = Math.cos(ang) * rad;
    const py = Math.sin(ang) * rad;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}
