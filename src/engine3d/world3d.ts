import * as THREE from 'three';

export type StoryPropKind =
  | 'giant-bubble'
  | 'soccer-ball'
  | 'giant-pizza'
  | 'giant-pancake'
  | 'snowman-bowling'
  | 'banana-boat'
  | 'rocket-scooter'
  | 'giant-trex'
  | 'giant-duck'
  | 'ice-cream-tower'
  | 'magic-cactus'
  | 'party-balloons';

export interface World3DHandle {
  group: THREE.Group;
  update: (t: number) => void;
}

export interface HeroProp3DHandle {
  kind: StoryPropKind;
  group: THREE.Group;
  update: (t: number, phase: number) => void;
}

export function detectStoryProp(title: string, narration = ''): StoryPropKind {
  const txt = `${title} ${narration}`.toLowerCase();
  if (/bubble|soap|pop/.test(txt)) return 'giant-bubble';
  if (/pizza|cheese/.test(txt)) return 'giant-pizza';
  if (/pancake|trampoline|waffle/.test(txt)) return 'giant-pancake';
  if (/snowman|bowling|snow|iceberg/.test(txt)) return 'snowman-bowling';
  if (/banana|boat|pirate|ship|sofa|raft|sail/.test(txt)) return 'banana-boat';
  if (/rocket|scooter|skateboard|race|jetpack|zoom/.test(txt)) return 'rocket-scooter';
  if (/t-rex|dino|dinosaur|dragon/.test(txt)) return 'giant-trex';
  if (/duck|squeak|whale|frog|crab/.test(txt)) return 'giant-duck';
  if (/ice cream|scoop|cookie|cake|marshmallow|candy/.test(txt)) return 'ice-cream-tower';
  if (/cactus|desert|dune/.test(txt)) return 'magic-cactus';
  if (/soccer|ball|goal|kick/.test(txt)) return 'soccer-ball';
  return 'party-balloons';
}

function stdMat(color: number, roughness = 0.6, metalness = 0.04) {
  return new THREE.MeshStandardMaterial({ color, roughness, metalness });
}

export function buildWorld3D(
  scene: THREE.Scene,
  backgroundId: string,
  titleHint = ''
): World3DHandle {
  const group = new THREE.Group();
  const lowerTitle = titleHint.toLowerCase();
  const effectiveBg =
    /snow|snowman|winter|ice|frozen/.test(lowerTitle) ? 'winter-snow' : backgroundId || 'sunny-meadow-park';

  const animatedItems: Array<(t: number) => void> = [];

  // Sky color & atmospheric Pixar depth fog
  const bgThemes: Record<string, { sky: number; fog: number; ground: number; accent: number }> = {
    'sunny-meadow-park': { sky: 0x7dd3fc, fog: 0xbae6fd, ground: 0x4ade80, accent: 0x22c55e },
    'winter-snow': { sky: 0x93c5fd, fog: 0xe0f2fe, ground: 0xf1f5f9, accent: 0x38bdf8 },
    'deep-ocean': { sky: 0x0284c7, fog: 0x0ea5e9, ground: 0xfde68a, accent: 0x06b6d4 },
    'pastel-kitchen': { sky: 0xfef3c7, fog: 0xfffbeb, ground: 0xfed7aa, accent: 0xfb923c },
    'cloud-kingdom': { sky: 0x60a5fa, fog: 0xdbeafe, ground: 0xf8fafc, accent: 0xf472b6 },
    'enchanted-forest': { sky: 0x38bdf8, fog: 0xa7f3d0, ground: 0x34d399, accent: 0xa855f7 },
    'desert-ruins': { sky: 0x38bdf8, fog: 0xfde68a, ground: 0xfbbf24, accent: 0xf97316 }
  };
  const theme = bgThemes[effectiveBg] || bgThemes['sunny-meadow-park'];
  scene.background = new THREE.Color(theme.sky);
  scene.fog = new THREE.Fog(theme.fog, 18, 48);

  // Main sunlit ground plane
  const ground = new THREE.Mesh(
    new THREE.CircleGeometry(42, 48),
    stdMat(theme.ground, 0.85)
  );
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  group.add(ground);

  // Center sunny play-path / stage ring so characters pop clearly
  const stageColor =
    effectiveBg === 'pastel-kitchen'
      ? 0xfef08a
      : effectiveBg === 'deep-ocean'
        ? 0xfcd34d
        : effectiveBg === 'winter-snow'
          ? 0xdbeafe
          : 0xfde68a;
  const playPath = new THREE.Mesh(
    new THREE.CylinderGeometry(4.8, 5.2, 0.05, 36),
    stdMat(stageColor, 0.82)
  );
  playPath.position.y = 0.01;
  playPath.receiveShadow = true;
  group.add(playPath);

  // Soft Rolling Background Hills strictly in the BACK backdrop (z < -10) so no hill EVER blocks the camera!
  if (effectiveBg !== 'pastel-kitchen') {
    for (let i = 0; i < 7; i++) {
      const ang = Math.PI + 0.15 + (i / 6) * (Math.PI - 0.3);
      const hill = new THREE.Mesh(
        new THREE.SphereGeometry(6.5 + (i % 3) * 2.2, 22, 16),
        stdMat(i % 2 === 0 ? theme.ground : theme.accent, 0.88)
      );
      hill.scale.set(1.5, 0.42, 1.2);
      hill.position.set(Math.cos(ang) * 20, -0.9, Math.sin(ang) * 18 - 6);
      hill.receiveShadow = true;
      group.add(hill);
    }
  }

  // Glowing Sun / Underwater Light Orb
  const sun = new THREE.Mesh(
    new THREE.SphereGeometry(2.3, 20, 20),
    new THREE.MeshBasicMaterial({ color: effectiveBg === 'deep-ocean' ? 0xe0f2fe : 0xfef08a })
  );
  sun.position.set(12, 14, -24);
  group.add(sun);

  // Fluffy Drifting 3D Pixar Clouds (for sky worlds)
  if (effectiveBg !== 'deep-ocean' && effectiveBg !== 'pastel-kitchen') {
    for (let c = 0; c < 7; c++) {
      const cloud = new THREE.Group();
      const cMat = stdMat(0xffffff, 0.9);
      [-1.1, 0, 1.1, 0.4].forEach((ox, k) => {
        const puff = new THREE.Mesh(new THREE.SphereGeometry(k === 1 ? 1.25 : 0.9, 14, 12), cMat);
        puff.position.set(ox, k === 1 ? 0.35 : 0, (k % 2) * 0.35);
        cloud.add(puff);
      });
      const baseX = -18 + c * 6.5;
      const baseY = 7.5 + (c % 3) * 1.6;
      const baseZ = -14 - (c % 4) * 3.5;
      cloud.position.set(baseX, baseY, baseZ);
      group.add(cloud);
      animatedItems.push((t) => {
        cloud.position.x = baseX + Math.sin(t * 0.25 + c) * 2.2;
      });
    }
  }

  // World-specific lush 3D scenery!
  if (effectiveBg === 'deep-ocean') {
    // Colorful 3D coral reefs + rising bubbles + swimming 3D tropical fish!
    const coralColors = [0xf472b6, 0xfb923c, 0xc084fc, 0x34d399];
    for (let i = 0; i < 12; i++) {
      const ang = (i / 12) * Math.PI * 2;
      const dist = 7.5 + (i % 3) * 2.5;
      const coral = new THREE.Group();
      for (let b = 0; b < 3; b++) {
        const branch = new THREE.Mesh(
          new THREE.CapsuleGeometry(0.28, 1.1 + b * 0.4, 8, 12),
          stdMat(coralColors[(i + b) % coralColors.length], 0.55)
        );
        branch.position.set((b - 1) * 0.38, 0.7, 0);
        branch.rotation.z = (b - 1) * 0.28;
        branch.castShadow = true;
        coral.add(branch);
      }
      coral.position.set(Math.cos(ang) * dist, 0, Math.sin(ang) * dist - 2);
      group.add(coral);
    }
    // Swimming 3D tropical fish orbiting gently!
    for (let f = 0; f < 8; f++) {
      const fish = new THREE.Group();
      const fBody = new THREE.Mesh(
        new THREE.SphereGeometry(0.32, 14, 12),
        stdMat(f % 2 === 0 ? 0xf97316 : 0xfacc15, 0.3)
      );
      fBody.scale.set(1.4, 0.9, 0.55);
      const fTail = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.36, 10), stdMat(0xfef08a, 0.3));
      fTail.rotation.z = -Math.PI / 2;
      fTail.position.x = -0.45;
      fish.add(fBody, fTail);
      group.add(fish);
      animatedItems.push((t) => {
        const a = t * (0.45 + (f % 3) * 0.14) + f * 0.9;
        const r = 6.2 + (f % 3) * 1.8;
        fish.position.set(Math.cos(a) * r, 2.2 + Math.sin(t * 2 + f) * 0.7 + (f % 3) * 0.8, Math.sin(a) * r - 2);
        fish.rotation.y = -a + Math.PI / 2;
        fTail.rotation.y = Math.sin(t * 14 + f) * 0.45;
      });
    }
  } else if (effectiveBg === 'pastel-kitchen') {
    // Cozy 3D pastel kitchen wall, sunlit window & wooden counter!
    const backWall = new THREE.Mesh(new THREE.BoxGeometry(24, 12, 0.5), stdMat(0xbae6fd, 0.85));
    backWall.position.set(0, 6, -8.5);
    backWall.receiveShadow = true;
    group.add(backWall);

    const counter = new THREE.Mesh(new THREE.BoxGeometry(10, 1.8, 2.2), stdMat(0xfef9c3, 0.65));
    counter.position.set(0, 0.9, -6.5);
    counter.castShadow = true;
    counter.receiveShadow = true;
    const counterTop = new THREE.Mesh(new THREE.BoxGeometry(10.3, 0.22, 2.4), stdMat(0xd97706, 0.45));
    counterTop.position.set(0, 1.85, -6.5);
    group.add(counter, counterTop);

    // Sunny kitchen window
    const winGlass = new THREE.Mesh(new THREE.BoxGeometry(4.2, 3.2, 0.2), new THREE.MeshBasicMaterial({ color: 0xe0f2fe }));
    winGlass.position.set(0, 5.2, -8.2);
    const winFrame = new THREE.Mesh(new THREE.BoxGeometry(4.5, 3.5, 0.12), stdMat(0xffffff, 0.5));
    winFrame.position.set(0, 5.2, -8.28);
    group.add(winFrame, winGlass);
  } else if (effectiveBg === 'cloud-kingdom') {
    // Giant colorful 3D Rainbow Arch!
    const rbColors = [0xef4444, 0xf97316, 0xfacc15, 0x22c55e, 0x3b82f6, 0xa855f7];
    rbColors.forEach((col, idx) => {
      const arc = new THREE.Mesh(
        new THREE.TorusGeometry(10.5 - idx * 0.42, 0.22, 10, 48, Math.PI),
        new THREE.MeshStandardMaterial({ color: col, roughness: 0.35, emissive: col, emissiveIntensity: 0.18 })
      );
      arc.position.set(0, 0.5, -13);
      group.add(arc);
    });
  } else {
    // Stylized Pixar 3D Trees / Snowy Pines / Glowing Mushrooms + Colorful Flowers + Fence!
    const treeCount = 10;
    for (let i = 0; i < treeCount; i++) {
      const ang = -Math.PI * 0.9 + (i / (treeCount - 1)) * Math.PI * 0.8 + Math.PI;
      const dist = 8.5 + (i % 3) * 2.6;
      const tree = new THREE.Group();

      if (effectiveBg === 'desert-ruins') {
        const cactusMat = stdMat(0x22c55e, 0.65);
        const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.42, 2.2, 10, 14), cactusMat);
        body.position.y = 1.4;
        body.castShadow = true;
        const armL = new THREE.Mesh(new THREE.CapsuleGeometry(0.24, 0.9, 8, 10), cactusMat);
        armL.position.set(-0.62, 1.7, 0);
        armL.rotation.z = 0.5;
        tree.add(body, armL);
      } else if (effectiveBg === 'winter-snow') {
        const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.32, 1.4, 10), stdMat(0x78350f, 0.85));
        trunk.position.y = 0.7;
        const c1 = new THREE.Mesh(new THREE.ConeGeometry(1.4, 2.4, 14), stdMat(0x15803d, 0.75));
        c1.position.y = 2.2;
        const snowCap = new THREE.Mesh(new THREE.ConeGeometry(0.95, 1.4, 14), stdMat(0xffffff, 0.6));
        snowCap.position.y = 3.2;
        tree.add(trunk, c1, snowCap);
      } else {
        const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.42, 2.0, 12), stdMat(0x92400e, 0.85));
        trunk.position.y = 1.0;
        trunk.castShadow = true;
        const leafCol =
          effectiveBg === 'enchanted-forest'
            ? i % 2 === 0
              ? 0x10b981
              : 0xa855f7
            : i % 2 === 0
              ? 0x22c55e
              : 0x16a34a;
        const crown1 = new THREE.Mesh(new THREE.SphereGeometry(1.45, 16, 14), stdMat(leafCol, 0.68));
        crown1.position.y = 2.8;
        crown1.castShadow = true;
        const crown2 = new THREE.Mesh(new THREE.SphereGeometry(1.05, 14, 12), stdMat(leafCol, 0.68));
        crown2.position.set(0.75, 2.45, 0.35);
        tree.add(trunk, crown1, crown2);
      }

      tree.position.set(Math.cos(ang) * dist, 0, Math.sin(ang) * dist - 2.5);
      group.add(tree);
      animatedItems.push((t) => {
        tree.rotation.z = Math.sin(t * 1.4 + i) * 0.035;
      });
    }

    // Blooming colorful 3D flowers around the meadow
    const flowerCols = [0xf43f5e, 0xfacc15, 0xc084fc, 0x38bdf8, 0xfb923c];
    for (let fl = 0; fl < 18; fl++) {
      const a = (fl / 18) * Math.PI * 2;
      const r = 5.4 + (fl % 3) * 1.2;
      const flower = new THREE.Mesh(
        new THREE.SphereGeometry(0.18, 10, 10),
        stdMat(flowerCols[fl % flowerCols.length], 0.4)
      );
      flower.position.set(Math.cos(a) * r, 0.16, Math.sin(a) * r);
      group.add(flower);
    }
  }

  scene.add(group);
  return {
    group,
    update: (t: number) => {
      for (const fn of animatedItems) fn(t);
    }
  };
}

export function createHeroProp3D(kind: StoryPropKind): HeroProp3DHandle {
  const group = new THREE.Group();
  let updater = (t: number, _phase: number) => {
    group.position.y = 0.8 + Math.sin(t * 3) * 0.25;
  };

  if (kind === 'giant-bubble') {
    const bubbleMat = new THREE.MeshPhysicalMaterial({
      color: 0xa5f3fc,
      emissive: 0x38bdf8,
      emissiveIntensity: 0.2,
      roughness: 0.05,
      metalness: 0.1,
      transparent: true,
      opacity: 0.58,
      clearcoat: 1.0,
      clearcoatRoughness: 0.05
    });
    const big = new THREE.Mesh(new THREE.SphereGeometry(1.45, 28, 24), bubbleMat);
    const sheen = new THREE.Mesh(
      new THREE.SphereGeometry(0.35, 14, 14),
      new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.72 })
    );
    sheen.position.set(-0.55, 0.65, 1.05);
    group.add(big, sheen);
    // Mini orbiting soap bubbles!
    const minis: THREE.Mesh[] = [];
    for (let i = 0; i < 6; i++) {
      const mb = new THREE.Mesh(new THREE.SphereGeometry(0.24 + (i % 3) * 0.1, 14, 12), bubbleMat);
      group.add(mb);
      minis.push(mb);
    }
    updater = (t) => {
      group.position.set(Math.sin(t * 1.1) * 1.6, 2.25 + Math.sin(t * 2.4) * 0.45, -0.3 + Math.cos(t * 0.9) * 0.8);
      const wobX = 1 + Math.sin(t * 5.2) * 0.08;
      const wobY = 1 + Math.cos(t * 5.2) * 0.08;
      big.scale.set(wobX, wobY, 1);
      minis.forEach((m, i) => {
        const a = t * 1.8 + i * 1.05;
        m.position.set(Math.cos(a) * 2.1, Math.sin(t * 2.5 + i) * 1.0, Math.sin(a) * 1.6);
      });
    };
  } else if (kind === 'soccer-ball') {
    const ball = new THREE.Mesh(new THREE.SphereGeometry(0.52, 22, 18), stdMat(0xffffff, 0.35));
    ball.castShadow = true;
    const stripe = new THREE.Mesh(new THREE.TorusGeometry(0.49, 0.09, 10, 20), stdMat(0xf97316, 0.35));
    const stripe2 = stripe.clone();
    stripe2.rotation.y = Math.PI / 2;
    group.add(ball, stripe, stripe2);
    updater = (t) => {
      const bx = Math.sin(t * 2.2) * 2.4;
      const bounce = Math.abs(Math.sin(t * 4.4)) * 1.15;
      group.position.set(bx, 0.52 + bounce, 0.45);
      group.rotation.z = -bx * 2.2;
      group.rotation.x = t * 3.5;
    };
  } else if (kind === 'giant-pizza') {
    const crust = new THREE.Mesh(new THREE.CylinderGeometry(2.1, 2.15, 0.28, 32), stdMat(0xd97706, 0.72));
    const cheese = new THREE.Mesh(new THREE.CylinderGeometry(1.85, 1.85, 0.32, 32), stdMat(0xfacc15, 0.38));
    cheese.position.y = 0.05;
    crust.castShadow = true;
    group.add(crust, cheese);
    for (let p = 0; p < 8; p++) {
      const a = (p / 8) * Math.PI * 2;
      const r = p % 2 === 0 ? 1.15 : 0.55;
      const pep = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.08, 16), stdMat(0xdc2626, 0.42));
      pep.position.set(Math.cos(a) * r, 0.24, Math.sin(a) * r);
      group.add(pep);
    }
    updater = (t) => {
      const pulse = 1 + Math.sin(t * 3.2) * 0.14;
      group.scale.set(pulse, 1, pulse);
      group.position.set(0, 0.45 + Math.abs(Math.sin(t * 3.2)) * 0.45, -1.2);
      group.rotation.y = t * 0.9;
    };
  } else if (kind === 'giant-pancake') {
    for (let s = 0; s < 3; s++) {
      const cake = new THREE.Mesh(new THREE.CylinderGeometry(1.85 - s * 0.12, 1.9 - s * 0.12, 0.34, 32), stdMat(0xf59e0b, 0.65));
      cake.position.y = 0.22 + s * 0.32;
      cake.castShadow = true;
      group.add(cake);
    }
    const butter = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.24, 0.62), stdMat(0xfef08a, 0.25));
    butter.position.y = 1.15;
    group.add(butter);
    updater = (t) => {
      const boing = Math.sin(t * 5.2);
      group.scale.set(1 - boing * 0.08, 1 + boing * 0.16, 1 - boing * 0.08);
      group.position.set(0, 0.05, -0.8);
    };
  } else if (kind === 'snowman-bowling') {
    const snowMat = stdMat(0xffffff, 0.72);
    const b1 = new THREE.Mesh(new THREE.SphereGeometry(0.88, 20, 16), snowMat);
    b1.position.y = 0.88;
    const b2 = new THREE.Mesh(new THREE.SphereGeometry(0.62, 18, 14), snowMat);
    b2.position.y = 2.05;
    const nose = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.45, 12), stdMat(0xf97316, 0.4));
    nose.rotation.x = Math.PI / 2;
    nose.position.set(0, 2.08, 0.68);
    const hat = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.42, 0.55, 16), stdMat(0x1e293b, 0.5));
    hat.position.y = 2.82;
    group.add(b1, b2, nose, hat);
    // 3 Bowling pins flanking!
    const pins: THREE.Mesh[] = [];
    [-1.7, 1.7, 2.3].forEach((px) => {
      const pin = new THREE.Mesh(new THREE.CapsuleGeometry(0.18, 0.68, 8, 12), stdMat(0xf8fafc, 0.35));
      pin.position.set(px, 0.55, 0.2);
      pin.castShadow = true;
      group.add(pin);
      pins.push(pin);
    });
    updater = (t) => {
      group.position.set(0, 0, -1.6);
      b2.rotation.z = Math.sin(t * 4) * 0.12;
      pins.forEach((p, idx) => {
        p.rotation.z = Math.sin(t * 5.5 + idx) * 0.45;
        p.position.y = 0.55 + Math.abs(Math.sin(t * 5.5 + idx)) * 0.35;
      });
    };
  } else if (kind === 'banana-boat') {
    const boat = new THREE.Mesh(new THREE.TorusGeometry(1.85, 0.52, 14, 32, Math.PI), stdMat(0xfacc15, 0.32));
    boat.rotation.z = Math.PI;
    boat.position.y = 1.85;
    boat.castShadow = true;
    const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 2.4, 10), stdMat(0x92400e, 0.7));
    mast.position.y = 1.4;
    const sail = new THREE.Mesh(new THREE.BoxGeometry(1.3, 1.1, 0.08), stdMat(0xef4444, 0.5));
    sail.position.set(0.45, 2.0, 0);
    group.add(boat, mast, sail);
    updater = (t) => {
      group.position.set(Math.sin(t * 1.4) * 1.4, 0.25 + Math.sin(t * 3.1) * 0.22, -1.3);
      group.rotation.z = Math.sin(t * 2.6) * 0.16;
    };
  } else if (kind === 'rocket-scooter') {
    const deck = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.18, 0.62), stdMat(0xef4444, 0.3));
    const booster = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.36, 0.85, 16), stdMat(0x38bdf8, 0.25, 0.4));
    booster.rotation.z = Math.PI / 2;
    booster.position.set(-0.95, 0.35, 0);
    const flame = new THREE.Mesh(
      new THREE.ConeGeometry(0.26, 0.85, 12),
      new THREE.MeshBasicMaterial({ color: 0xfde047 })
    );
    flame.rotation.z = Math.PI / 2;
    flame.position.set(-1.65, 0.35, 0);
    group.add(deck, booster, flame);
    updater = (t) => {
      group.position.set(Math.sin(t * 2.0) * 2.8, 0.55 + Math.sin(t * 8) * 0.12, -0.9);
      flame.scale.set(1, 0.8 + Math.abs(Math.sin(t * 24)) * 0.8, 1);
    };
  } else if (kind === 'giant-trex') {
    const green = stdMat(0x22c55e, 0.55);
    const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.95, 1.3, 12, 18), green);
    body.position.set(0, 1.85, 0);
    body.rotation.z = 0.2;
    const head = new THREE.Mesh(new THREE.BoxGeometry(1.35, 0.92, 0.95), green);
    head.position.set(0.65, 3.1, 0);
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.22, 12, 12), stdMat(0xffffff, 0.1));
    eye.position.set(0.95, 3.25, 0.45);
    const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 10), stdMat(0x0f172a, 0.1));
    pupil.position.set(1.05, 3.25, 0.56);
    group.add(body, head, eye, pupil);
    updater = (t) => {
      group.position.set(0.2, Math.abs(Math.sin(t * 4.5)) * 0.32, -2.5);
      head.rotation.z = Math.sin(t * 5) * 0.14;
    };
  } else if (kind === 'giant-duck') {
    const yel = stdMat(0xfacc15, 0.25);
    const body = new THREE.Mesh(new THREE.SphereGeometry(1.15, 22, 18), yel);
    body.scale.set(1.25, 0.9, 1.0);
    body.position.y = 1.05;
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.75, 20, 16), yel);
    head.position.set(0.68, 2.05, 0);
    const beak = new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.55, 14), stdMat(0xf97316, 0.3));
    beak.rotation.z = -Math.PI / 2;
    beak.position.set(1.42, 1.98, 0);
    group.add(body, head, beak);
    updater = (t) => {
      group.position.set(0, Math.abs(Math.sin(t * 4.2)) * 0.4, -1.6);
      group.rotation.z = Math.sin(t * 3.5) * 0.12;
    };
  } else if (kind === 'ice-cream-tower') {
    const cone = new THREE.Mesh(new THREE.ConeGeometry(0.75, 1.7, 18), stdMat(0xd97706, 0.72));
    cone.rotation.x = Math.PI;
    cone.position.y = 0.85;
    const s1 = new THREE.Mesh(new THREE.SphereGeometry(0.78, 18, 16), stdMat(0xf9a8d4, 0.42));
    s1.position.y = 1.95;
    const s2 = new THREE.Mesh(new THREE.SphereGeometry(0.68, 18, 16), stdMat(0x86efac, 0.42));
    s2.position.y = 2.95;
    const s3 = new THREE.Mesh(new THREE.SphereGeometry(0.58, 18, 16), stdMat(0xfef08a, 0.42));
    s3.position.y = 3.82;
    group.add(cone, s1, s2, s3);
    updater = (t) => {
      group.position.set(0, 0, -1.5);
      group.rotation.z = Math.sin(t * 3.8) * 0.16;
    };
  } else if (kind === 'magic-cactus') {
    const cac = new THREE.Mesh(new THREE.CapsuleGeometry(0.65, 2.0, 12, 18), stdMat(0x22c55e, 0.58));
    cac.position.y = 1.45;
    const bloom = new THREE.Mesh(new THREE.SphereGeometry(0.45, 14, 14), stdMat(0xf43f5e, 0.35));
    bloom.position.y = 2.85;
    group.add(cac, bloom);
    updater = (t) => {
      group.position.set(0, 0, -1.5);
      const sc = 0.85 + Math.abs(Math.sin(t * 3.4)) * 0.55;
      bloom.scale.set(sc, sc, sc);
    };
  } else {
    // Colorful glossy helium balloons!
    const cols = [0xef4444, 0x3b82f6, 0xfacc15, 0xa855f7, 0x22c55e];
    cols.forEach((c, idx) => {
      const b = new THREE.Mesh(new THREE.SphereGeometry(0.55, 18, 16), stdMat(c, 0.18));
      b.position.set((idx - 2) * 0.85, 2.8 + (idx % 2) * 0.5, -1.4);
      group.add(b);
    });
    updater = (t) => {
      group.position.y = Math.sin(t * 2.2) * 0.4;
      group.rotation.y = Math.sin(t * 0.8) * 0.25;
    };
  }

  group.traverse((o) => {
    if ((o as THREE.Mesh).isMesh) {
      o.castShadow = true;
      o.receiveShadow = true;
    }
  });

  return { kind, group, update: updater };
}
