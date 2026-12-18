import { ArtStyleId, ArtStyleSpec } from '../types';

export const ART_STYLES: Record<ArtStyleId, ArtStyleSpec> = {
  'pixar-3d-glossy': {
    id: 'pixar-3d-glossy',
    name: 'Pixar 3D Glossy CGI (ViraToon Style)',
    tagline: 'Lineless 3D chibi characters, glossy Pixar eyes, sunlit bokeh & puffy 3D titles',
    description: 'Soft volumetric 3D shading with warm rim lighting, shallow depth-of-field bokeh, vibrant candy colors, and puffy white-outlined cartoon titles.',
    palette: {
      skyTop: '#38BDF8',
      skyBottom: '#E0F7FA',
      accent1: '#FF6B35',
      accent2: '#00C2CB',
      accent3: '#FFD166',
      ink: '#3B2848',
      paper: '#FFFFFF',
      glow: '#FFF3B0',
      subtitleBg: 'rgba(18, 28, 56, 0.78)',
      subtitleText: '#FFFFFF'
    },
    outlineWidth: 0,
    lineless3D: true,
    textureMode: 'bokeh-3d',
    fontFamily: '"Fredoka", "Plus Jakarta Sans", sans-serif',
    shadowStyle: 'pixar-3d'
  },
  'cosmic-kurzgesagt': {
    id: 'cosmic-kurzgesagt',
    name: 'Neo-Cosmic Flat',
    tagline: 'Vibrant geometric storytelling inspired by modern science explainers',
    description: 'Deep luminous gradients, glowing rim-lights, crisp vector shapes, and floating orbital particles.',
    palette: {
      skyTop: '#0F1035',
      skyBottom: '#2E1A5E',
      accent1: '#FF6B6B',
      accent2: '#4ECDC4',
      accent3: '#FFE66D',
      ink: '#130F26',
      paper: '#F8F9FA',
      glow: '#7B61FF',
      subtitleBg: 'rgba(13, 14, 42, 0.86)',
      subtitleText: '#FFFFFF'
    },
    outlineWidth: 3.5,
    textureMode: 'stars',
    fontFamily: '"Fredoka", "Space Grotesk", sans-serif',
    shadowStyle: 'crisp'
  },
  'storybook-gouache': {
    id: 'storybook-gouache',
    name: 'Indie Storybook Gouache',
    tagline: 'Warm painterly cinema with golden sunbeams and cozy charm',
    description: 'Layered atmospheric hills, warm amber light, textured brushwork grain, and heartwarming character shading.',
    palette: {
      skyTop: '#2D5A7B',
      skyBottom: '#F2B880',
      accent1: '#E76F51',
      accent2: '#2A9D8F',
      accent3: '#F4A261',
      ink: '#2A1E1B',
      paper: '#FFF8EC',
      glow: '#FFD166',
      subtitleBg: 'rgba(32, 22, 18, 0.84)',
      subtitleText: '#FFF8EB'
    },
    outlineWidth: 4.0,
    textureMode: 'gouache',
    fontFamily: '"Fredoka", "Plus Jakarta Sans", sans-serif',
    shadowStyle: 'soft'
  },
  'cyber-comic': {
    id: 'cyber-comic',
    name: 'Cyber-Pop Halftone',
    tagline: 'Bold comic ink lines, halftone dots, and electric neon rims',
    description: 'High-energy graphic novel framing with magenta/cyan highlights, halftone overlays, and punchy motion lines.',
    palette: {
      skyTop: '#0B0C1E',
      skyBottom: '#2B0D3E',
      accent1: '#FF2E93',
      accent2: '#00F0FF',
      accent3: '#FFE600',
      ink: '#07070F',
      paper: '#F4F4FF',
      glow: '#FF2E93',
      subtitleBg: 'rgba(7, 7, 15, 0.90)',
      subtitleText: '#FFF200'
    },
    outlineWidth: 5.0,
    textureMode: 'halftone',
    fontFamily: '"Space Grotesk", "Fredoka", sans-serif',
    shadowStyle: 'comic'
  },
  'vintage-ink': {
    id: 'vintage-ink',
    name: '1930s Rubberhose Ink',
    tagline: 'Nostalgic warm parchment, film grain, and bouncy ink animation',
    description: 'Classic cartoon charm reimagined with warm sepia creams, expressive ink outlines, and subtle projector flicker.',
    palette: {
      skyTop: '#3C2F2F',
      skyBottom: '#C8A97E',
      accent1: '#D94E34',
      accent2: '#4A7C7E',
      accent3: '#E9C46A',
      ink: '#1E1612',
      paper: '#F6ECD9',
      glow: '#F4D58D',
      subtitleBg: 'rgba(28, 20, 16, 0.88)',
      subtitleText: '#F6ECD9'
    },
    outlineWidth: 4.8,
    textureMode: 'film-grain',
    fontFamily: '"Fredoka", serif',
    shadowStyle: 'retro'
  },
  'papercraft-clay': {
    id: 'papercraft-clay',
    name: 'Tactile Papercraft Diorama',
    tagline: 'Layered cutout depth, soft studio shadows, and pastel whimsy',
    description: 'Hand-crafted paper theater aesthetic with multi-plane drop shadows and crisp tactile silhouettes.',
    palette: {
      skyTop: '#355070',
      skyBottom: '#E56B6F',
      accent1: '#EAAC8B',
      accent2: '#6D597A',
      accent3: '#B56576',
      ink: '#22223B',
      paper: '#FDF6F0',
      glow: '#FFCDB2',
      subtitleBg: 'rgba(34, 34, 59, 0.85)',
      subtitleText: '#FFF8F3'
    },
    outlineWidth: 3.0,
    textureMode: 'paper-cut',
    fontFamily: '"Fredoka", "Plus Jakarta Sans", sans-serif',
    shadowStyle: 'papercut'
  }
};

export const ART_STYLE_LIST = Object.values(ART_STYLES);
