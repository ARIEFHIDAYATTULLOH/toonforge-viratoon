import * as THREE from 'three';

export interface CharacterRig3D {
  id: string;
  root: THREE.Group;
  bodyPivot: THREE.Group;
  torso: THREE.Group;
  head: THREE.Group;
  leftArm: THREE.Group;
  rightArm: THREE.Group;
  leftLeg: THREE.Group;
  rightLeg: THREE.Group;
  leftEar?: THREE.Group;
  rightEar?: THREE.Group;
  tail?: THREE.Group;
  tentacles?: THREE.Group[];
  leftWing?: THREE.Group;
  rightWing?: THREE.Group;
  eyelids: THREE.Mesh[];
  leftBrow: THREE.Mesh;
  rightBrow: THREE.Mesh;
  mouthUpper: THREE.Mesh;
  mouthCavity: THREE.Mesh;
  tongue: THREE.Mesh;
  pupils: THREE.Group[];
}

export interface CharacterAnimState {
  t: number;
  x: number;
  y: number;
  z: number;
  facingY: number; // Y rotation in radians (0 = facing camera +Z)
  action: 'idle' | 'walk' | 'run' | 'jump' | 'kick' | 'wave' | 'dance' | 'shock' | 'swim' | 'talk';
  emotion: 'happy' | 'excited' | 'laughing' | 'surprised' | 'curious' | 'determined' | 'warm' | 'silly';
  mouthOpen: number; // 0..1 driven by REAL audio WAV amplitude envelope!
  lookAtCamera?: number; // 0..1 head turn toward camera
}

interface CharPalette {
  fur: number;
  belly: number;
  outfit: number;
  accent: number;
  iris: number;
  nose: number;
  cheek: number;
}

const PALETTES: Record<string, CharPalette> = {
  'kiki-bunny': { fur: 0xfffaf5, belly: 0xffffff, outfit: 0x3b82f6, accent: 0xff7b29, iris: 0xd97706, nose: 0xff8fab, cheek: 0xff9bb3 },
  'bram-bear': { fur: 0x9c6644, belly: 0xddb892, outfit: 0x38bdf8, accent: 0xfacc15, iris: 0x451a03, nose: 0x2b1810, cheek: 0xf4a261 },
  'zuzu-cat': { fur: 0x2b3654, belly: 0x4b5c82, outfit: 0xff6b2b, accent: 0xfbbf24, iris: 0x10b981, nose: 0xff8fab, cheek: 0xfb7185 },
  'milo-fox': { fur: 0xf97316, belly: 0xfff7ed, outfit: 0x0d9488, accent: 0xfde047, iris: 0x7c2d12, nose: 0x1e1b18, cheek: 0xfda4af },
  'ollie-octopus': { fur: 0x9333ea, belly: 0xd8b4fe, outfit: 0xa855f7, accent: 0xf472b6, iris: 0x0ea5e9, nose: 0xc084fc, cheek: 0xf472b6 },
  'pip-robot': { fur: 0x14b8a6, belly: 0x1e293b, outfit: 0xf59e0b, accent: 0x38bdf8, iris: 0x22d3ee, nose: 0xfbbf24, cheek: 0x38bdf8 },
  'luna-owl': { fur: 0xa78bfa, belly: 0xfef3c7, outfit: 0x8b5cf6, accent: 0xf59e0b, iris: 0xd97706, nose: 0xf59e0b, cheek: 0xf9a8d4 },
  'sprout-prof': { fur: 0xffdfc4, belly: 0x22c55e, outfit: 0x16a34a, accent: 0xfacc15, iris: 0x15803d, nose: 0xf4a261, cheek: 0xfda4af }
};

function mat(color: number, roughness = 0.52, metalness = 0.04): THREE.MeshStandardMaterial {
  return new THREE.MeshStandardMaterial({ color, roughness, metalness });
}

function glossyMat(color: number, roughness = 0.12): THREE.MeshPhysicalMaterial {
  return new THREE.MeshPhysicalMaterial({
    color,
    roughness,
    metalness: 0.05,
    clearcoat: 0.85,
    clearcoatRoughness: 0.12
  });
}

function addShadow(mesh: THREE.Object3D): THREE.Object3D {
  mesh.traverse((o) => {
    if ((o as THREE.Mesh).isMesh) {
      o.castShadow = true;
      o.receiveShadow = true;
    }
  });
  return mesh;
}

export function createCharacterRig3D(characterId: string): CharacterRig3D {
  const pal = PALETTES[characterId] || PALETTES['kiki-bunny'];
  const furMat = mat(pal.fur, characterId === 'ollie-octopus' ? 0.22 : 0.62, characterId === 'pip-robot' ? 0.35 : 0.02);
  const bellyMat = mat(pal.belly, 0.58);
  const outfitMat = mat(pal.outfit, characterId === 'pip-robot' ? 0.28 : 0.68, characterId === 'pip-robot' ? 0.5 : 0.04);
  const accentMat = mat(pal.accent, 0.38);
  const cheekMat = mat(pal.cheek, 0.65);

  const root = new THREE.Group();
  const bodyPivot = new THREE.Group();
  root.add(bodyPivot);

  // Soft ground contact shadow disc (always anchors character visually onto 3D ground!)
  const contactShadow = new THREE.Mesh(
    new THREE.CircleGeometry(0.62, 24),
    new THREE.MeshBasicMaterial({ color: 0x0b1224, transparent: true, opacity: 0.24, depthWrite: false })
  );
  contactShadow.rotation.x = -Math.PI / 2;
  contactShadow.position.y = 0.02;
  root.add(contactShadow);

  // TORSO GROUP
  const torso = new THREE.Group();
  torso.position.y = 0.92;
  bodyPivot.add(torso);

  const torsoMesh = new THREE.Mesh(new THREE.CapsuleGeometry(0.42, 0.34, 14, 24), characterId === 'pip-robot' ? furMat : outfitMat);
  torso.add(torsoMesh);

  // Belly patch / overalls detail
  if (characterId === 'kiki-bunny') {
    const shirt = new THREE.Mesh(new THREE.SphereGeometry(0.41, 20, 16), furMat);
    shirt.position.set(0, 0.15, 0.02);
    shirt.scale.set(0.98, 0.85, 0.96);
    torso.add(shirt);
    // Cute orange carrot patch on overalls chest pocket
    const pocket = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.22, 0.08), mat(0x2563eb, 0.65));
    pocket.position.set(0, -0.02, 0.40);
    torso.add(pocket);
    const carrot = new THREE.Mesh(new THREE.ConeGeometry(0.055, 0.16, 12), accentMat);
    carrot.position.set(0, -0.02, 0.45);
    carrot.rotation.z = Math.PI + 0.22;
    torso.add(carrot);
    // Overall straps + yellow buttons
    [-0.17, 0.17].forEach((sx) => {
      const strap = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.34, 0.48), outfitMat);
      strap.position.set(sx, 0.16, 0.08);
      torso.add(strap);
      const btn = new THREE.Mesh(new THREE.SphereGeometry(0.045, 10, 10), mat(0xfde047, 0.25));
      btn.position.set(sx, 0.10, 0.39);
      torso.add(btn);
    });
  } else {
    const belly = new THREE.Mesh(new THREE.SphereGeometry(0.31, 18, 16), bellyMat);
    belly.position.set(0, -0.02, 0.26);
    belly.scale.set(0.86, 0.98, 0.58);
    torso.add(belly);

    if (characterId === 'zuzu-cat') {
      const collar = new THREE.Mesh(new THREE.TorusGeometry(0.34, 0.065, 12, 24), outfitMat);
      collar.rotation.x = Math.PI / 2;
      collar.position.set(0, 0.34, 0);
      torso.add(collar);
      const bell = new THREE.Mesh(new THREE.SphereGeometry(0.085, 14, 14), glossyMat(0xfbbf24, 0.15));
      bell.position.set(0, 0.30, 0.36);
      torso.add(bell);
    }
  }

  // HEAD GROUP (oversized chibi-Pixar proportions — huge appeal for kids & families!)
  const head = new THREE.Group();
  head.position.set(0, 0.88, 0.02);
  torso.add(head);

  const headSphere = new THREE.Mesh(new THREE.SphereGeometry(0.58, 28, 24), furMat);
  headSphere.scale.set(1.06, 0.96, 1.0);
  head.add(headSphere);

  // Cute muzzle / snout for furry characters
  if (['kiki-bunny', 'bram-bear', 'zuzu-cat', 'milo-fox'].includes(characterId)) {
    const muzzle = new THREE.Mesh(new THREE.SphereGeometry(0.24, 18, 16), bellyMat);
    muzzle.position.set(0, -0.10, 0.46);
    muzzle.scale.set(1.25, 0.82, 0.85);
    head.add(muzzle);
  }

  // BIG EXPRESSIVE GLOSSY PIXAR EYES + BLINKING EYELIDS + CATCHLIGHTS
  const eyelids: THREE.Mesh[] = [];
  const pupils: THREE.Group[] = [];
  const eyeScleraMat = glossyMat(0xffffff, 0.08);
  const irisMat = glossyMat(pal.iris, 0.08);
  const pupilMat = glossyMat(0x0b0f1a, 0.06);
  const shineMat = new THREE.MeshBasicMaterial({ color: 0xffffff });

  [-0.21, 0.21].forEach((ex) => {
    const eyeGroup = new THREE.Group();
    eyeGroup.position.set(ex, 0.09, 0.48);
    head.add(eyeGroup);

    const sclera = new THREE.Mesh(new THREE.SphereGeometry(0.155, 20, 18), eyeScleraMat);
    sclera.scale.set(0.95, 1.08, 0.62);
    eyeGroup.add(sclera);

    const pupilGrp = new THREE.Group();
    pupilGrp.position.set(0, 0, 0.075);
    eyeGroup.add(pupilGrp);
    pupils.push(pupilGrp);

    const iris = new THREE.Mesh(new THREE.SphereGeometry(0.105, 18, 16), irisMat);
    iris.scale.set(0.95, 1.06, 0.45);
    pupilGrp.add(iris);

    const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.068, 16, 14), pupilMat);
    pupil.position.set(0, 0, 0.032);
    pupil.scale.set(0.95, 1.05, 0.35);
    pupilGrp.add(pupil);

    // Dual Pixar specular eye-catchlights (instantly brings 3D characters to life!)
    const catchBig = new THREE.Mesh(new THREE.SphereGeometry(0.032, 10, 10), shineMat);
    catchBig.position.set(0.038, 0.042, 0.055);
    pupilGrp.add(catchBig);
    const catchSmall = new THREE.Mesh(new THREE.SphereGeometry(0.015, 8, 8), shineMat);
    catchSmall.position.set(-0.028, -0.028, 0.055);
    pupilGrp.add(catchSmall);

    // Animated Eyelid Hemisphere
    const lid = new THREE.Mesh(
      new THREE.SphereGeometry(0.165, 18, 14, 0, Math.PI * 2, 0, Math.PI * 0.55),
      furMat
    );
    lid.scale.set(0.98, 1.1, 0.68);
    lid.rotation.x = -Math.PI * 0.62; // open by default
    eyeGroup.add(lid);
    eyelids.push(lid);
  });

  // Expressive Eyebrows
  const browMat = mat(characterId === 'kiki-bunny' || characterId === 'bram-bear' ? 0x3b2618 : 0x1e293b, 0.5);
  const leftBrow = new THREE.Mesh(new THREE.CapsuleGeometry(0.028, 0.13, 6, 10), browMat);
  leftBrow.position.set(-0.21, 0.29, 0.53);
  leftBrow.rotation.z = Math.PI / 2 + 0.12;
  head.add(leftBrow);

  const rightBrow = new THREE.Mesh(new THREE.CapsuleGeometry(0.028, 0.13, 6, 10), browMat);
  rightBrow.position.set(0.21, 0.29, 0.53);
  rightBrow.rotation.z = Math.PI / 2 - 0.12;
  head.add(rightBrow);

  // Cute Rosy Cheeks
  [-0.36, 0.36].forEach((cx) => {
    const ch = new THREE.Mesh(new THREE.SphereGeometry(0.095, 12, 12), cheekMat);
    ch.position.set(cx, -0.05, 0.44);
    ch.scale.set(1.2, 0.72, 0.45);
    head.add(ch);
  });

  // Cute Nose / Beak
  if (characterId === 'luna-owl') {
    const beak = new THREE.Mesh(new THREE.ConeGeometry(0.085, 0.18, 12), glossyMat(0xf59e0b, 0.25));
    beak.position.set(0, -0.04, 0.60);
    beak.rotation.x = Math.PI / 2 + 0.2;
    head.add(beak);
  } else if (characterId !== 'ollie-octopus' && characterId !== 'pip-robot') {
    const nose = new THREE.Mesh(new THREE.SphereGeometry(0.072, 14, 14), glossyMat(pal.nose, 0.18));
    nose.position.set(0, -0.03, 0.61);
    nose.scale.set(1.22, 0.86, 0.86);
    head.add(nose);
  }

  // 3D AUDIO-DRIVEN LIP-SYNC MOUTH (cavity + pink tongue + expressive upper lip!)
  const mouthCavity = new THREE.Mesh(new THREE.SphereGeometry(0.135, 16, 14), mat(0x4a0e1f, 0.8));
  mouthCavity.position.set(0, -0.19, 0.53);
  mouthCavity.scale.set(1.15, 0.25, 0.45);
  head.add(mouthCavity);

  const tongue = new THREE.Mesh(new THREE.SphereGeometry(0.085, 12, 10), mat(0xff6b8b, 0.45));
  tongue.position.set(0, -0.23, 0.56);
  tongue.scale.set(1.0, 0.35, 0.45);
  head.add(tongue);

  const mouthUpper = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.022, 10, 20, Math.PI), mat(0x3a1420, 0.5));
  mouthUpper.position.set(0, -0.15, 0.56);
  mouthUpper.rotation.z = Math.PI;
  head.add(mouthUpper);

  // CHARACTER-SPECIFIC ACCESSORIES & EARS/WINGS/TAIL
  let leftEar: THREE.Group | undefined;
  let rightEar: THREE.Group | undefined;
  let tail: THREE.Group | undefined;
  let tentacles: THREE.Group[] | undefined;
  let leftWing: THREE.Group | undefined;
  let rightWing: THREE.Group | undefined;

  if (characterId === 'kiki-bunny') {
    // Tall adorable pink-lined bunny ears + cute round black glasses!
    const innerPink = mat(0xffb3c6, 0.6);
    leftEar = new THREE.Group();
    leftEar.position.set(-0.24, 0.52, -0.04);
    const lEarOuter = new THREE.Mesh(new THREE.CapsuleGeometry(0.12, 0.48, 12, 18), furMat);
    lEarOuter.position.y = 0.28;
    const lEarInner = new THREE.Mesh(new THREE.CapsuleGeometry(0.072, 0.38, 10, 14), innerPink);
    lEarInner.position.set(0, 0.27, 0.065);
    leftEar.add(lEarOuter, lEarInner);
    head.add(leftEar);

    rightEar = new THREE.Group();
    rightEar.position.set(0.24, 0.52, -0.04);
    const rEarOuter = new THREE.Mesh(new THREE.CapsuleGeometry(0.12, 0.48, 12, 18), furMat);
    rEarOuter.position.y = 0.28;
    const rEarInner = new THREE.Mesh(new THREE.CapsuleGeometry(0.072, 0.38, 10, 14), innerPink);
    rEarInner.position.set(0, 0.27, 0.065);
    rightEar.add(rEarOuter, rEarInner);
    head.add(rightEar);

    // Iconic round black glasses
    const frameMat = glossyMat(0x111827, 0.15);
    [-0.21, 0.21].forEach((gx) => {
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.185, 0.028, 12, 28), frameMat);
      ring.position.set(gx, 0.09, 0.57);
      head.add(ring);
    });
    const bridge = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.11, 8), frameMat);
    bridge.rotation.z = Math.PI / 2;
    bridge.position.set(0, 0.10, 0.57);
    head.add(bridge);
  } else if (characterId === 'bram-bear') {
    // Round teddy bear ears + sky-blue detective cap!
    leftEar = new THREE.Group();
    leftEar.position.set(-0.44, 0.42, 0);
    leftEar.add(new THREE.Mesh(new THREE.SphereGeometry(0.17, 16, 16), furMat));
    head.add(leftEar);
    rightEar = new THREE.Group();
    rightEar.position.set(0.44, 0.42, 0);
    rightEar.add(new THREE.Mesh(new THREE.SphereGeometry(0.17, 16, 16), furMat));
    head.add(rightEar);

    const capDome = new THREE.Mesh(new THREE.SphereGeometry(0.42, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.52), outfitMat);
    capDome.position.set(0, 0.34, 0);
    const capBrim = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.34, 0.045, 20), outfitMat);
    capBrim.position.set(0, 0.36, 0.34);
    capBrim.rotation.x = 0.18;
    head.add(capDome, capBrim);
  } else if (characterId === 'zuzu-cat' || characterId === 'milo-fox') {
    // Pointed triangular ears + fluffy swishing tail!
    leftEar = new THREE.Group();
    leftEar.position.set(-0.34, 0.46, 0);
    leftEar.rotation.z = 0.25;
    leftEar.add(new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.38, 16), furMat));
    head.add(leftEar);

    rightEar = new THREE.Group();
    rightEar.position.set(0.34, 0.46, 0);
    rightEar.rotation.z = -0.25;
    rightEar.add(new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.38, 16), furMat));
    head.add(rightEar);

    tail = new THREE.Group();
    tail.position.set(0, -0.18, -0.36);
    const tailBody = new THREE.Mesh(new THREE.CapsuleGeometry(0.11, 0.52, 10, 14), furMat);
    tailBody.rotation.x = -0.95;
    tailBody.position.set(0, 0.15, -0.22);
    tail.add(tailBody);
    if (characterId === 'milo-fox') {
      const tip = new THREE.Mesh(new THREE.SphereGeometry(0.13, 14, 14), bellyMat);
      tip.position.set(0, 0.32, -0.46);
      tail.add(tip);
    }
    torso.add(tail);
  } else if (characterId === 'pip-robot') {
    // Glowing yellow antenna on head
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.28, 10), outfitMat);
    stem.position.set(0, 0.65, 0);
    const bulb = new THREE.Mesh(
      new THREE.SphereGeometry(0.095, 14, 14),
      new THREE.MeshStandardMaterial({ color: 0xfef08a, emissive: 0xfacc15, emissiveIntensity: 0.75, roughness: 0.2 })
    );
    bulb.position.set(0, 0.80, 0);
    head.add(stem, bulb);
  } else if (characterId === 'luna-owl') {
    leftWing = new THREE.Group();
    leftWing.position.set(-0.42, 0.15, 0);
    const lw = new THREE.Mesh(new THREE.SphereGeometry(0.24, 14, 14), furMat);
    lw.scale.set(0.55, 1.35, 0.85);
    lw.position.set(-0.08, -0.18, 0);
    leftWing.add(lw);
    torso.add(leftWing);

    rightWing = new THREE.Group();
    rightWing.position.set(0.42, 0.15, 0);
    const rw = new THREE.Mesh(new THREE.SphereGeometry(0.24, 14, 14), furMat);
    rw.scale.set(0.55, 1.35, 0.85);
    rw.position.set(0.08, -0.18, 0);
    rightWing.add(rw);
    torso.add(rightWing);
  } else if (characterId === 'ollie-octopus') {
    tentacles = [];
    for (let k = 0; k < 6; k++) {
      const ang = (k / 6) * Math.PI * 2;
      const tg = new THREE.Group();
      tg.position.set(Math.cos(ang) * 0.32, -0.35, Math.sin(ang) * 0.32);
      const tMesh = new THREE.Mesh(new THREE.CapsuleGeometry(0.095, 0.46, 10, 14), furMat);
      tMesh.position.set(Math.cos(ang) * 0.16, -0.22, Math.sin(ang) * 0.16);
      tMesh.rotation.z = -Math.cos(ang) * 0.55;
      tMesh.rotation.x = Math.sin(ang) * 0.55;
      tg.add(tMesh);
      torso.add(tg);
      tentacles.push(tg);
    }
  } else if (characterId === 'sprout-prof') {
    // Leafy green hair tuft + golden glasses
    [-0.12, 0, 0.12].forEach((lx, i) => {
      const leaf = new THREE.Mesh(new THREE.SphereGeometry(0.14, 12, 12), mat(0x22c55e, 0.45));
      leaf.scale.set(0.6, 1.45, 0.55);
      leaf.position.set(lx, 0.62, 0);
      leaf.rotation.z = (i - 1) * -0.35;
      head.add(leaf);
    });
  }

  // ARTICULATED ARMS (Shoulder Pivots!)
  const armMat = characterId === 'kiki-bunny' ? furMat : furMat;
  const leftArm = new THREE.Group();
  leftArm.position.set(-0.46, 0.22, 0);
  const laMesh = new THREE.Mesh(new THREE.CapsuleGeometry(0.11, 0.34, 10, 14), armMat);
  laMesh.position.set(0, -0.22, 0);
  const lHand = new THREE.Mesh(new THREE.SphereGeometry(0.125, 14, 14), furMat);
  lHand.position.set(0, -0.42, 0);
  leftArm.add(laMesh, lHand);
  torso.add(leftArm);

  const rightArm = new THREE.Group();
  rightArm.position.set(0.46, 0.22, 0);
  const raMesh = new THREE.Mesh(new THREE.CapsuleGeometry(0.11, 0.34, 10, 14), armMat);
  raMesh.position.set(0, -0.22, 0);
  const rHand = new THREE.Mesh(new THREE.SphereGeometry(0.125, 14, 14), furMat);
  rHand.position.set(0, -0.42, 0);
  rightArm.add(raMesh, rHand);
  torso.add(rightArm);

  // ARTICULATED LEGS (Hip Pivots + Shoes/Paws!)
  const legMat = characterId === 'kiki-bunny' ? outfitMat : furMat;
  const shoeMat = mat(characterId === 'kiki-bunny' ? 0xef4444 : pal.accent, 0.42);
  const leftLeg = new THREE.Group();
  leftLeg.position.set(-0.19, -0.36, 0);
  const llMesh = new THREE.Mesh(new THREE.CapsuleGeometry(0.12, 0.32, 10, 14), legMat);
  llMesh.position.set(0, -0.22, 0);
  const lFoot = new THREE.Mesh(new THREE.SphereGeometry(0.145, 14, 14), shoeMat);
  lFoot.scale.set(1.0, 0.68, 1.38);
  lFoot.position.set(0, -0.46, 0.06);
  leftLeg.add(llMesh, lFoot);
  torso.add(leftLeg);

  const rightLeg = new THREE.Group();
  rightLeg.position.set(0.19, -0.36, 0);
  const rlMesh = new THREE.Mesh(new THREE.CapsuleGeometry(0.12, 0.32, 10, 14), legMat);
  rlMesh.position.set(0, -0.22, 0);
  const rFoot = new THREE.Mesh(new THREE.SphereGeometry(0.145, 14, 14), shoeMat);
  rFoot.scale.set(1.0, 0.68, 1.38);
  rFoot.position.set(0, -0.46, 0.06);
  rightLeg.add(rlMesh, rFoot);
  torso.add(rightLeg);

  if (characterId === 'ollie-octopus') {
    leftLeg.visible = false;
    rightLeg.visible = false;
  }

  addShadow(root);

  return {
    id: characterId,
    root,
    bodyPivot,
    torso,
    head,
    leftArm,
    rightArm,
    leftLeg,
    rightLeg,
    leftEar,
    rightEar,
    tail,
    tentacles,
    leftWing,
    rightWing,
    eyelids,
    leftBrow,
    rightBrow,
    mouthUpper,
    mouthCavity,
    tongue,
    pupils
  };
}

export function animateCharacterRig3D(rig: CharacterRig3D, st: CharacterAnimState) {
  const { t, x, y, z, facingY, action, emotion, mouthOpen } = st;

  rig.root.position.set(x, 0, z);
  rig.bodyPivot.position.y = Math.max(0, y);
  rig.bodyPivot.rotation.y = facingY;

  // Reset base transforms smoothly
  rig.torso.rotation.set(0, 0, 0);
  rig.bodyPivot.scale.set(1, 1, 1);
  rig.head.rotation.set(0, 0, 0);
  rig.leftArm.rotation.set(0, 0, 0.25);
  rig.rightArm.rotation.set(0, 0, -0.25);
  rig.leftLeg.rotation.set(0, 0, 0);
  rig.rightLeg.rotation.set(0, 0, 0);

  // Subtle living breathing idle
  const breath = Math.sin(t * 3.1) * 0.025;
  rig.torso.scale.set(1 - breath * 0.5, 1 + breath, 1 - breath * 0.5);

  if (action === 'run') {
    const cycle = t * 13.5;
    const stride = Math.sin(cycle);
    const hop = Math.abs(Math.sin(cycle)) * 0.22;
    rig.bodyPivot.position.y += hop;
    rig.torso.rotation.x = 0.24; // athletic forward lean!
    rig.torso.rotation.z = Math.cos(cycle) * 0.09;
    rig.leftLeg.rotation.x = stride * 0.95;
    rig.rightLeg.rotation.x = -stride * 0.95;
    rig.leftArm.rotation.x = -stride * 0.95;
    rig.rightArm.rotation.x = stride * 0.95;
    rig.head.rotation.x = -0.14 + Math.abs(stride) * 0.08;
    // Squash & stretch on landing!
    const stretch = 1 + (hop - 0.1) * 0.45;
    rig.bodyPivot.scale.set(1 / Math.sqrt(stretch), stretch, 1 / Math.sqrt(stretch));
  } else if (action === 'walk') {
    const cycle = t * 7.5;
    const stride = Math.sin(cycle);
    rig.bodyPivot.position.y += Math.abs(stride) * 0.10;
    rig.torso.rotation.z = Math.cos(cycle) * 0.06;
    rig.leftLeg.rotation.x = stride * 0.58;
    rig.rightLeg.rotation.x = -stride * 0.58;
    rig.leftArm.rotation.x = -stride * 0.52;
    rig.rightArm.rotation.x = stride * 0.52;
  } else if (action === 'jump') {
    const jumpPhase = (t * 2.2) % 1;
    const arc = Math.sin(jumpPhase * Math.PI);
    rig.bodyPivot.position.y += arc * 1.15;
    rig.leftArm.rotation.z = 2.4 * arc + 0.35;
    rig.rightArm.rotation.z = -2.4 * arc - 0.35;
    rig.leftLeg.rotation.x = -0.45 * arc;
    rig.rightLeg.rotation.x = 0.45 * arc;
    const sq = arc > 0.1 ? 1 + arc * 0.14 : 0.88;
    rig.bodyPivot.scale.set(1 / Math.sqrt(sq), sq, 1 / Math.sqrt(sq));
  } else if (action === 'kick') {
    const kCycle = (t * 2.4) % 1;
    const kickSwing = kCycle < 0.35 ? -kCycle * 2.0 : Math.sin((kCycle - 0.35) * Math.PI * 1.5) * 1.15;
    rig.rightLeg.rotation.x = -kickSwing;
    rig.leftArm.rotation.z = 0.95;
    rig.rightArm.rotation.z = -0.75;
    rig.torso.rotation.x = kickSwing * 0.15;
  } else if (action === 'wave') {
    rig.rightArm.rotation.z = -2.65 + Math.sin(t * 11) * 0.38;
    rig.leftArm.rotation.z = 0.35;
    rig.head.rotation.z = Math.sin(t * 4.2) * 0.12;
    rig.bodyPivot.position.y += Math.abs(Math.sin(t * 4.5)) * 0.08;
  } else if (action === 'dance') {
    const beat = t * 8.5;
    rig.bodyPivot.position.y += Math.abs(Math.sin(beat)) * 0.28;
    rig.torso.rotation.z = Math.sin(beat * 0.5) * 0.22;
    rig.leftArm.rotation.z = 2.1 + Math.sin(beat) * 0.55;
    rig.rightArm.rotation.z = -2.1 + Math.cos(beat) * 0.55;
    rig.leftLeg.rotation.x = Math.sin(beat) * 0.42;
    rig.rightLeg.rotation.x = -Math.sin(beat) * 0.42;
    rig.head.rotation.y = Math.sin(beat * 0.5) * 0.25;
  } else if (action === 'shock') {
    rig.leftArm.rotation.z = 2.25;
    rig.rightArm.rotation.z = -2.25;
    rig.leftArm.rotation.x = -0.6;
    rig.rightArm.rotation.x = -0.6;
    rig.bodyPivot.position.y += Math.abs(Math.sin(t * 16)) * 0.12;
    rig.head.rotation.z = Math.sin(t * 22) * 0.08;
  } else if (action === 'swim') {
    rig.bodyPivot.position.y += 0.65 + Math.sin(t * 3.0) * 0.25;
    rig.torso.rotation.x = 0.55;
    rig.leftArm.rotation.x = Math.sin(t * 6.5) * 0.9;
    rig.rightArm.rotation.x = -Math.sin(t * 6.5) * 0.9;
    rig.leftLeg.rotation.x = Math.sin(t * 9.5) * 0.55;
    rig.rightLeg.rotation.x = -Math.sin(t * 9.5) * 0.55;
  } else if (action === 'talk') {
    // Expressive animated talking gestures!
    const g = Math.sin(t * 6.2);
    rig.leftArm.rotation.z = 0.55 + mouthOpen * 0.65 + g * 0.22;
    rig.rightArm.rotation.z = -0.55 - mouthOpen * 0.65 + g * 0.22;
    rig.leftArm.rotation.x = -0.45 * mouthOpen;
    rig.rightArm.rotation.x = -0.45 * mouthOpen;
    rig.head.rotation.x = Math.sin(t * 7.5) * 0.11 * (0.3 + mouthOpen);
    rig.head.rotation.z = Math.cos(t * 3.8) * 0.08;
    rig.bodyPivot.position.y += mouthOpen * 0.08;
  }

  // Secondary physics: floppy ears, wagging tail, flapping owl wings, waving octopus tentacles!
  if (rig.leftEar && rig.rightEar) {
    const earBounce = Math.sin(t * (action === 'run' ? 13.5 : 4.2) - 0.6) * (action === 'run' ? 0.28 : 0.08);
    rig.leftEar.rotation.z = 0.18 + earBounce;
    rig.rightEar.rotation.z = -0.18 - earBounce;
  }
  if (rig.tail) {
    rig.tail.rotation.y = Math.sin(t * 8.5) * 0.45;
  }
  if (rig.leftWing && rig.rightWing) {
    const flap = Math.sin(t * (action === 'run' || action === 'jump' ? 14 : 6)) * 0.55;
    rig.leftWing.rotation.z = 0.35 + flap;
    rig.rightWing.rotation.z = -0.35 - flap;
  }
  if (rig.tentacles) {
    rig.tentacles.forEach((tg, i) => {
      tg.rotation.x = Math.sin(t * 6.5 + i * 1.1) * 0.38;
      tg.rotation.z = Math.cos(t * 5.8 + i * 0.9) * 0.32;
    });
  }

  // NATURAL PERIODIC EYE BLINKING (every ~3.4 seconds!)
  const blinkPhase = (t + (rig.id.length * 0.7)) % 3.4;
  const isBlinking = blinkPhase > 3.22;
  const blinkFactor = isBlinking ? Math.sin(((blinkPhase - 3.22) / 0.18) * Math.PI) : 0;
  rig.eyelids.forEach((lid) => {
    lid.rotation.x = -Math.PI * 0.62 + blinkFactor * (Math.PI * 0.62);
  });

  // EXPRESSIVE EYEBROWS
  if (emotion === 'surprised' || action === 'shock') {
    rig.leftBrow.position.y = 0.35;
    rig.rightBrow.position.y = 0.35;
    rig.leftBrow.rotation.z = Math.PI / 2 + 0.25;
    rig.rightBrow.rotation.z = Math.PI / 2 - 0.25;
  } else if (emotion === 'determined') {
    rig.leftBrow.position.y = 0.27;
    rig.rightBrow.position.y = 0.27;
    rig.leftBrow.rotation.z = Math.PI / 2 - 0.22;
    rig.rightBrow.rotation.z = Math.PI / 2 + 0.22;
  } else {
    rig.leftBrow.position.y = 0.30 + mouthOpen * 0.03;
    rig.rightBrow.position.y = 0.30 + mouthOpen * 0.03;
    rig.leftBrow.rotation.z = Math.PI / 2 + 0.14;
    rig.rightBrow.rotation.z = Math.PI / 2 - 0.14;
  }

  // REAL AUDIO-DRIVEN 3D LIP-SYNC MOUTH!
  const effectiveMouth = Math.max(
    mouthOpen,
    emotion === 'laughing' ? 0.45 + Math.abs(Math.sin(t * 14)) * 0.45 : emotion === 'surprised' ? 0.62 : 0.08
  );
  rig.mouthCavity.scale.set(
    1.05 + effectiveMouth * 0.32,
    0.18 + effectiveMouth * 1.05,
    0.45
  );
  rig.mouthCavity.position.y = -0.18 - effectiveMouth * 0.035;
  rig.tongue.visible = effectiveMouth > 0.24;
  rig.tongue.scale.set(0.95, 0.28 + effectiveMouth * 0.42, 0.45);
  rig.tongue.position.y = -0.22 - effectiveMouth * 0.05;
}
