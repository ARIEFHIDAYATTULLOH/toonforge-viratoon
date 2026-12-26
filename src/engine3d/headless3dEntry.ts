import { Studio3DRenderer, Studio3DConfig } from './studio3dScene';
import { renderTransparentOverlayAtTime } from '../engine/renderer';
import type { VideoProject } from '../types';

declare global {
  interface Window {
    ToonForge3D?: {
      init: (cfg: Studio3DConfig & { fullProject?: VideoProject; logoDataUrl?: string | null; draw2dOverlay?: boolean }) => Promise<void>;
      renderFrameBase64: (globalTime: number, quality?: number) => string;
      renderBatchBase64: (times: number[], quality?: number) => string[];
    };
  }
}

let studio: Studio3DRenderer | null = null;
let outCanvas: HTMLCanvasElement | null = null;
let outCtx: CanvasRenderingContext2D | null = null;
let glCanvas: HTMLCanvasElement | null = null;
let overlayCanvas: HTMLCanvasElement | null = null;
let overlayCtx: CanvasRenderingContext2D | null = null;
let activeProject: VideoProject | null = null;
let activeLogoImg: HTMLImageElement | null = null;
let activeDrawOverlay = true;
let activeW = 1280;
let activeH = 720;
let glW = 1280;
let glH = 720;

function loadImg(dataUrl: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = dataUrl;
  });
}

window.ToonForge3D = {
  async init(cfg) {
    activeW = cfg.width;
    activeH = cfg.height;
    // In fastCpuMode (GitHub Actions CPU SwiftShader), render 3D WebGL at 0.65x internal resolution (4x fewer software pixels!)
    // while keeping 2D overlays (logo, titles, mid-roll CTA) at FULL razor-sharp native resolution!
    glW = cfg.fastCpuMode ? Math.round((activeW * 0.65) / 2) * 2 : activeW;
    glH = cfg.fastCpuMode ? Math.round((activeH * 0.65) / 2) * 2 : activeH;
    activeProject = cfg.fullProject || null;
    activeDrawOverlay = cfg.draw2dOverlay !== false;

    if (cfg.logoDataUrl) {
      activeLogoImg = await loadImg(cfg.logoDataUrl);
    } else {
      activeLogoImg = null;
    }

    glCanvas = document.createElement('canvas');
    glCanvas.width = glW;
    glCanvas.height = glH;

    outCanvas = document.createElement('canvas');
    outCanvas.width = activeW;
    outCanvas.height = activeH;
    outCtx = outCanvas.getContext('2d');
    if (outCtx) {
      outCtx.imageSmoothingEnabled = true;
      outCtx.imageSmoothingQuality = 'high';
    }

    overlayCanvas = document.createElement('canvas');
    overlayCanvas.width = activeW;
    overlayCanvas.height = activeH;
    overlayCtx = overlayCanvas.getContext('2d');

    studio = new Studio3DRenderer(glCanvas, { ...cfg, width: glW, height: glH });
  },

  renderFrameBase64(globalTime: number, quality = 0.84): string {
    if (!studio || !glCanvas || !outCanvas || !outCtx) return '';
    studio.renderAtTime(globalTime);
    outCtx.drawImage(glCanvas, 0, 0, activeW, activeH);

    if (activeDrawOverlay && activeProject && overlayCanvas && overlayCtx) {
      renderTransparentOverlayAtTime(
        overlayCtx,
        activeProject,
        globalTime,
        activeW,
        activeH,
        activeLogoImg,
        { skipSubtitles: true }
      );
      outCtx.drawImage(overlayCanvas, 0, 0, activeW, activeH);
    }

    const dataUrl = outCanvas.toDataURL('image/jpeg', quality);
    return dataUrl.slice(dataUrl.indexOf(',') + 1);
  },

  renderBatchBase64(times: number[], quality = 0.84): string[] {
    const res: string[] = [];
    for (let i = 0; i < times.length; i++) {
      res.push(window.ToonForge3D!.renderFrameBase64(times[i], quality));
    }
    return res;
  }
};
