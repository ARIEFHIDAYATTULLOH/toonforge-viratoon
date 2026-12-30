import * as THREE from 'three';
import { createCharacterRig3D, animateCharacterRig3D, CharacterRig3D, CharacterAnimState } from './characters3d';
import { buildWorld3D, createHeroProp3D, detectStoryProp, World3DHandle, HeroProp3DHandle } from './world3d';

export interface SceneTimelineItem {
  index: number;
  startTime: number;
  endTime: number;
  scene: {
    id: string;
    type: 'intro' | 'story' | 'outro';
    chapterTitle: string;
    duration: number;
    background: string;
    leadCharacter: string;
    sideCharacter?: string;
    speakingCharacter: 'lead' | 'side' | 'narrator';
    leadEmotion: string;
    sideEmotion?: string;
    action?: string;
    narration: string;
    calloutBadge?: string;
  };
}

export interface Studio3DConfig {
  width: number;
  height: number;
  fastCpuMode?: boolean; // Optimized for headless Linux CPU SwiftShader (8x faster!)
  project: {
    title: string;
    subtitle?: string;
    scenes: SceneTimelineItem['scene'][];
  };
  lipSyncFrames?: number[]; // Per-frame normalized 0..1 audio voice envelope!
  speakerFrames?: number[]; // Optional per-frame speaker: 0=narrator, 1=lead, 2=side
  fps?: number;
}

export class Studio3DRenderer {
  public renderer: THREE.WebGLRenderer;
  public scene: THREE.Scene;
  public camera: THREE.PerspectiveCamera;
  private world: World3DHandle;
  private prop: HeroProp3DHandle;
  private leadRig: CharacterRig3D;
  private sideRig: CharacterRig3D | null = null;
  private timeline: SceneTimelineItem[] = [];
  private confetti: THREE.Mesh[] = [];
  private dustPuffs: THREE.Mesh[] = [];
  private lipSyncFrames: number[];
  private speakerFrames: number[];
  private fps: number;
  private isVertical: boolean;

  constructor(canvas: HTMLCanvasElement, cfg: Studio3DConfig) {
    this.fps = cfg.fps || 24;
    this.lipSyncFrames = cfg.lipSyncFrames || [];
    this.speakerFrames = cfg.speakerFrames || [];
    this.isVertical = cfg.height > cfg.width;

    const fastCpu = Boolean(cfg.fastCpuMode);
    this.renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: !fastCpu,
      alpha: false,
      preserveDrawingBuffer: true,
      powerPreference: 'high-performance'
    });
    this.renderer.setSize(cfg.width, cfg.height, false);
    this.renderer.setPixelRatio(1);
    this.renderer.shadowMap.enabled = !fastCpu; // Ground contact shadows already anchor every character cleanly on CPU!
    if (!fastCpu) {
      this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    }
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.24;

    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(
      this.isVertical ? 52 : 42,
      cfg.width / cfg.height,
      0.1,
      120
    );

    // Bright Warm 3-Point Stylized Cartoon Lighting Setup!
    const hemi = new THREE.HemisphereLight(0xfffdf2, 0x86efac, 1.12);
    this.scene.add(hemi);

    const sun = new THREE.DirectionalLight(0xfff7e6, 1.82);
    sun.position.set(8, 15, 10);
    sun.castShadow = true;
    sun.shadow.mapSize.width = 1024;
    sun.shadow.mapSize.height = 1024;
    sun.shadow.camera.near = 2;
    sun.shadow.camera.far = 40;
    sun.shadow.camera.left = -11;
    sun.shadow.camera.right = 11;
    sun.shadow.camera.top = 11;
    sun.shadow.camera.bottom = -11;
    sun.shadow.bias = -0.001;
    this.scene.add(sun);

    const rim = new THREE.DirectionalLight(0xbae6fd, 0.78);
    rim.position.set(-9, 7, -8);
    this.scene.add(rim);

    const fill = new THREE.DirectionalLight(0xfef08a, 0.34);
    fill.position.set(-6, 3, 9);
    this.scene.add(fill);

    // Build timeline
    let cursor = 0;
    this.timeline = (cfg.project.scenes || []).map((sc, idx) => {
      const item: SceneTimelineItem = {
        index: idx,
        startTime: cursor,
        endTime: cursor + sc.duration,
        scene: sc
      };
      cursor += sc.duration;
      return item;
    });

    const mainStory = cfg.project.scenes[1] || cfg.project.scenes[0];
    this.world = buildWorld3D(this.scene, mainStory?.background || 'sunny-meadow-park', cfg.project.title);

    // Story-Specific Interactive 3D Hero Prop!
    const propKind = detectStoryProp(cfg.project.title, mainStory?.narration || '');
    this.prop = createHeroProp3D(propKind);
    this.scene.add(this.prop.group);

    // Build Lead & Sidekick 3D Articulated Character Rigs!
    this.leadRig = createCharacterRig3D(mainStory?.leadCharacter || 'kiki-bunny');
    this.scene.add(this.leadRig.root);

    if (mainStory?.sideCharacter && mainStory.sideCharacter !== mainStory.leadCharacter) {
      this.sideRig = createCharacterRig3D(mainStory.sideCharacter);
      this.scene.add(this.sideRig.root);
    }

    // Running Footstep 3D Dust Puffs!
    const dustMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.9, transparent: true, opacity: 0.65 });
    for (let d = 0; d < 8; d++) {
      const puff = new THREE.Mesh(new THREE.SphereGeometry(0.22, 10, 10), dustMat);
      puff.visible = false;
      this.scene.add(puff);
      this.dustPuffs.push(puff);
    }

    // Floating Celebration 3D Confetti (shown during climax & Outro!)
    const confColors = [0xef4444, 0xfacc15, 0x3b82f6, 0x22c55e, 0xf472b6, 0xa855f7];
    for (let c = 0; c < 36; c++) {
      const piece = new THREE.Mesh(
        new THREE.BoxGeometry(0.18, 0.12, 0.02),
        new THREE.MeshStandardMaterial({ color: confColors[c % confColors.length], roughness: 0.35 })
      );
      piece.visible = false;
      this.scene.add(piece);
      this.confetti.push(piece);
    }
  }

  public renderAtTime(globalTime: number) {
    const active =
      this.timeline.find((it) => globalTime >= it.startTime && globalTime < it.endTime) ||
      this.timeline[this.timeline.length - 1];
    if (!active) return;

    const sc = active.scene;
    const localT = globalTime - active.startTime;
    const progress = Math.max(0, Math.min(1, localT / Math.max(0.1, sc.duration)));
    const frameIdx = Math.max(0, Math.floor(globalTime * this.fps));

    // Real audio-driven lip-sync envelope (0..1) for this exact frame!
    const audioAmp =
      frameIdx < this.lipSyncFrames.length
        ? this.lipSyncFrames[frameIdx]
        : 0.25 + Math.abs(Math.sin(globalTime * 12)) * 0.45;

    // Determine who is actively speaking right now
    let activeSpeaker: 'lead' | 'side' | 'narrator' = sc.speakingCharacter || 'lead';
    if (frameIdx < this.speakerFrames.length) {
      const code = this.speakerFrames[frameIdx];
      activeSpeaker = code === 1 ? 'lead' : code === 2 ? 'side' : 'narrator';
    } else if (sc.type === 'story') {
      // Alternate naturally between lead & sidekick across beats when dialogue lines exist
      activeSpeaker = Math.floor(localT / 6) % 2 === 0 ? 'lead' : 'side';
    }

    const leadMouth = activeSpeaker === 'lead' || activeSpeaker === 'narrator' ? audioAmp : 0.05;
    const sideMouth = activeSpeaker === 'side' ? audioAmp : 0.05;

    // Update 3D World & Story Prop!
    this.world.update(globalTime);
    this.prop.update(globalTime, progress);

    // Choreograph TRUE 3D Character Movements (running, chasing, jumping, kicking, talking, dancing!)
    let leadX = -1.65;
    let leadZ = 0.65;
    let leadY = 0;
    let leadFace = 0.32;
    let leadAction: CharacterAnimState['action'] = 'talk';

    let sideX = 1.65;
    let sideZ = 0.65;
    let sideY = 0;
    let sideFace = -0.32;
    let sideAction: CharacterAnimState['action'] = 'idle';

    const showConfetti = sc.type === 'outro' || active.index >= this.timeline.length - 2;
    this.confetti.forEach((p, idx) => {
      p.visible = showConfetti;
      if (showConfetti) {
        p.position.set(
          Math.sin(globalTime * 1.1 + idx * 1.7) * 5.2,
          5.5 - ((globalTime * (1.2 + (idx % 4) * 0.35) + idx * 0.45) % 5.8),
          Math.cos(globalTime * 0.9 + idx) * 2.5
        );
        p.rotation.set(globalTime * 3 + idx, globalTime * 4, idx);
      }
    });

    if (sc.type === 'intro') {
      // Characters run joyfully in from the sides and wave excitedly at the camera!
      const runIn = Math.min(1, localT / 1.8);
      leadX = -4.2 + runIn * 2.65;
      sideX = 4.2 - runIn * 2.65;
      leadFace = runIn < 0.95 ? Math.PI / 2 : 0.22;
      sideFace = runIn < 0.95 ? -Math.PI / 2 : -0.22;
      leadAction = runIn < 0.95 ? 'run' : 'wave';
      sideAction = runIn < 0.95 ? 'run' : 'dance';
    } else if (sc.type === 'outro') {
      leadX = -1.35;
      sideX = 1.35;
      leadFace = 0.15;
      sideFace = -0.15;
      leadAction = 'wave';
      sideAction = 'dance';
    } else {
      // Dynamic multi-phase choreography inside EVERY story scene (changes every ~7 seconds so it NEVER feels static!)
      const beatPhase = Math.floor(localT / 7.5) % 4;
      const isOcean = sc.background === 'deep-ocean';

      if (isOcean) {
        leadX = Math.sin(globalTime * 0.9) * 2.4 - 0.8;
        leadZ = Math.cos(globalTime * 0.7) * 1.1 + 0.5;
        leadFace = Math.cos(globalTime * 0.9) >= 0 ? 0.85 : -0.85;
        leadAction = 'swim';

        sideX = Math.cos(globalTime * 0.85) * 2.4 + 0.8;
        sideZ = Math.sin(globalTime * 0.75) * 1.1 + 0.5;
        sideFace = -Math.sin(globalTime * 0.85) >= 0 ? 0.85 : -0.85;
        sideAction = 'swim';
      } else if (beatPhase === 0) {
        // PLAYFUL RUNNING & CHASING side-to-side keeping cute expressive 3D faces visible toward camera!
        const a = globalTime * 1.15;
        leadX = Math.sin(a) * 2.65;
        leadZ = 0.95 + Math.cos(a * 2) * 0.45;
        const leadDir = Math.cos(a) >= 0 ? 1 : -1;
        leadFace = leadDir * 0.92; // 3/4 view toward camera so eyes & smile stay visible!
        leadAction = 'run';

        const a2 = a - 0.85;
        sideX = Math.sin(a2) * 2.65;
        sideZ = 0.65 + Math.cos(a2 * 2) * 0.45;
        const sideDir = Math.cos(a2) >= 0 ? 1 : -1;
        sideFace = sideDir * 0.92;
        sideAction = 'run';
      } else if (beatPhase === 1) {
        // INTERACTIVE CONVERSATION & PLAY (facing each other + kicking/jumping + lively lip-sync!)
        leadX = -1.45;
        leadZ = 0.9;
        leadFace = activeSpeaker === 'lead' ? 0.42 : 0.95;
        leadAction = activeSpeaker === 'lead' ? 'talk' : this.prop.kind === 'soccer-ball' ? 'kick' : 'jump';

        sideX = 1.45;
        sideZ = 0.9;
        sideFace = activeSpeaker === 'side' ? -0.42 : -0.95;
        sideAction = activeSpeaker === 'side' ? 'talk' : 'jump';
      } else if (beatPhase === 2) {
        // FUNNY SURPRISE / CHAOS REACTION!
        leadX = -1.6 + Math.sin(globalTime * 1.8) * 0.6;
        leadZ = 0.95;
        leadFace = 0.25;
        leadAction = active.index === 4 ? 'jump' : 'shock';

        sideX = 1.6 - Math.sin(globalTime * 1.8) * 0.6;
        sideZ = 0.95;
        sideFace = -0.25;
        sideAction = 'run';
      } else {
        // CELEBRATION DANCE & LAUGHING TOGETHER!
        leadX = -1.25;
        leadZ = 0.85;
        leadFace = 0.2;
        leadAction = activeSpeaker === 'lead' ? 'talk' : 'dance';

        sideX = 1.25;
        sideZ = 0.85;
        sideFace = -0.2;
        sideAction = activeSpeaker === 'side' ? 'talk' : 'dance';
      }
    }

    // Show cute running dust puffs behind running characters!
    const isRunning = leadAction === 'run' || sideAction === 'run';
    this.dustPuffs.forEach((puff, idx) => {
      puff.visible = isRunning;
      if (isRunning) {
        const phase = (globalTime * 3.5 + idx * 0.28) % 1;
        const srcX = idx % 2 === 0 ? leadX : sideX;
        const srcZ = idx % 2 === 0 ? leadZ : sideZ;
        puff.position.set(srcX + Math.sin(idx * 2) * 0.35, 0.14 + phase * 0.55, srcZ - 0.35);
        const s = (1 - phase) * 1.1;
        puff.scale.set(s, s, s);
      }
    });

    animateCharacterRig3D(this.leadRig, {
      t: globalTime,
      x: leadX,
      y: leadY,
      z: leadZ,
      facingY: leadFace,
      action: leadAction,
      emotion: (sc.leadEmotion as CharacterAnimState['emotion']) || 'happy',
      mouthOpen: leadMouth
    });

    if (this.sideRig) {
      animateCharacterRig3D(this.sideRig, {
        t: globalTime + 0.4,
        x: sideX,
        y: sideY,
        z: sideZ,
        facingY: sideFace,
        action: sideAction,
        emotion: (sc.sideEmotion as CharacterAnimState['emotion']) || 'excited',
        mouthOpen: sideMouth
      });
    }

    // DYNAMIC 3D PIXAR CINEMATOGRAPHY (smooth camera cuts & tracking moves every ~7.5 seconds!)
    const camShot = sc.type === 'intro' ? 0 : sc.type === 'outro' ? 4 : Math.floor(localT / 7.5) % 4;
    const baseDist = this.isVertical ? 8.8 : 7.4;

    if (camShot === 0) {
      // Wide Establishing Dolly tracking slightly around the 3D stage
      this.camera.position.set(
        Math.sin(globalTime * 0.32) * 1.8,
        2.65 + Math.sin(globalTime * 0.4) * 0.25,
        baseDist
      );
      this.camera.lookAt(0, 1.45, -0.3);
    } else if (camShot === 1) {
      // Expressive Close-Up Dialogue Shot focusing smoothly on whoever is currently talking!
      const focusX = activeSpeaker === 'side' && this.sideRig ? sideX : leadX;
      const focusZ = activeSpeaker === 'side' && this.sideRig ? sideZ : leadZ;
      this.camera.position.set(focusX * 0.75 + Math.sin(globalTime * 0.5) * 0.4, 2.05, focusZ + (this.isVertical ? 5.6 : 4.2));
      this.camera.lookAt(focusX, 1.65, focusZ);
    } else if (camShot === 2) {
      // Dynamic Low-Angle Comedy Action Shot showing characters + giant 3D prop towering behind!
      this.camera.position.set(Math.sin(globalTime * 0.45) * 2.2, 1.35, baseDist - 0.6);
      this.camera.lookAt(0, 1.9, -0.8);
    } else if (camShot === 3) {
      // Smooth Action Follow-Cam tracking the running Lead character!
      this.camera.position.set(leadX * 0.65, 2.55, leadZ + (this.isVertical ? 6.8 : 5.4));
      this.camera.lookAt(leadX * 0.5, 1.45, 0);
    } else {
      // 360° Joyful Finale Celebration Orbit
      this.camera.position.set(Math.sin(globalTime * 0.55) * 3.0, 2.4, baseDist - 0.3);
      this.camera.lookAt(0, 1.55, 0);
    }

    this.renderer.render(this.scene, this.camera);
  }
}
