export type ArtStyleId =
  | 'pixar-3d-glossy'
  | 'cosmic-kurzgesagt'
  | 'storybook-gouache'
  | 'cyber-comic'
  | 'vintage-ink'
  | 'papercraft-clay';

export type CharacterId =
  | 'kiki-bunny'
  | 'ollie-octopus'
  | 'milo-fox'
  | 'pip-robot'
  | 'luna-owl'
  | 'bram-bear'
  | 'zuzu-cat'
  | 'sprout-prof';

export type Emotion =
  | 'happy'
  | 'excited'
  | 'laughing'
  | 'silly'
  | 'curious'
  | 'thinking'
  | 'surprised'
  | 'determined'
  | 'warm';

export type ActionPose =
  | 'idle'
  | 'talk'
  | 'wave'
  | 'point'
  | 'jump'
  | 'walk'
  | 'celebrate';

export type BackgroundId =
  | 'sunny-meadow-park'
  | 'pastel-kitchen'
  | 'enchanted-forest'
  | 'starlight-observatory'
  | 'treehouse-lab'
  | 'neon-alley'
  | 'coastal-village'
  | 'deep-ocean'
  | 'desert-ruins'
  | 'cloud-kingdom';

export type CameraMove =
  | 'static'
  | 'zoom-in'
  | 'zoom-out'
  | 'pan-left'
  | 'pan-right'
  | 'dramatic-push';

export type TransitionType =
  | 'iris-wipe'
  | 'slide-pop'
  | 'comic-slash'
  | 'cross-fade'
  | 'star-burst';

export type MusicMood =
  | 'whimsical-marimba'
  | 'lofi-cartoon'
  | 'cosmic-wonder'
  | 'retro-swing'
  | 'cozy-adventure';

export type StoryNiche =
  | 'science-fable'
  | 'cozy-mystery'
  | 'hidden-history'
  | 'life-philosophy'
  | 'bedtime-adventure';

export type PropType =
  | 'none'
  | 'telescope'
  | 'lantern'
  | 'book'
  | 'compass'
  | 'crystal'
  | 'magnifying-glass'
  | 'coffee';

export type SfxCue =
  | 'none'
  | 'whoosh'
  | 'pop'
  | 'sparkle'
  | 'boing'
  | 'slide-whistle'
  | 'giggle'
  | 'honk'
  | 'splat'
  | 'chime'
  | 'fanfare';

export type SceneAction =
  | 'play-ball'
  | 'swim-ocean'
  | 'bubble-chase'
  | 'chase-giggle'
  | 'pancake-bounce'
  | 'skateboard-zoom'
  | 'balloon-float'
  | 'juggle-circus'
  | 'dance-party';

export interface Scene {
  id: string;
  type: 'intro' | 'story' | 'outro';
  chapterTitle: string;
  duration: number; // seconds
  background: BackgroundId;
  camera: CameraMove;
  transition: TransitionType;
  action?: SceneAction;
  leadCharacter: CharacterId;
  sideCharacter?: CharacterId;
  speakingCharacter: 'lead' | 'side' | 'narrator';
  leadEmotion: Emotion;
  sideEmotion?: Emotion;
  leadPose: ActionPose;
  sidePose?: ActionPose;
  narration: string;
  calloutBadge?: string;
  prop?: PropType;
  sfxCue?: SfxCue;
  aiImageUrl?: string;
  aiVideoUrl?: string;
}

export interface BrandConfig {
  channelName: string;
  tagline: string;
  logoDataUrl: string | null;
  logoBadgeIcon: 'fox' | 'star' | 'rocket' | 'owl' | 'spark';
  logoAccentColor: string;
  logoSize: number; // 0.6 to 1.6
  logoOpacity: number; // 0.5 to 1.0
  showSubtitles: boolean;
  outroHeadline: string;
  outroSubline: string;
}

export interface YouTubeMetadata {
  title: string;
  altTitles: string[];
  description: string;
  hashtags: string[];
  tags: string[];
  categoryId: string;
  categoryLabel: string;
  language: string;
  madeForKids: boolean;
  privacyStatus: 'private' | 'unlisted' | 'public';
  pinnedComment: string;
  thumbnailHeadline: string;
  thumbnailSubtext: string;
}

export type PlotArchetype =
  | 'mystery-whodunit'
  | 'time-travel-discovery'
  | 'rival-to-friends'
  | 'hidden-world-expedition'
  | 'wild-experiment'
  | 'mythic-fable-quest';

export interface VideoProject {
  id: string;
  topicId?: string;
  plotArchetype?: PlotArchetype;
  musicSeed?: number;
  title: string;
  subtitle: string;
  episodeTag: string;
  niche: StoryNiche;
  artStyle: ArtStyleId;
  musicMood: MusicMood;
  voicePreset: 'us-storyteller' | 'uk-cinematic' | 'duet-dynamic' | 'warm-narrator';
  targetDuration: number; // 300 seconds (5:00)
  brand: BrandConfig;
  scenes: Scene[];
  seo: YouTubeMetadata;
}

export interface ArtStyleSpec {
  id: ArtStyleId;
  name: string;
  tagline: string;
  description: string;
  palette: {
    skyTop: string;
    skyBottom: string;
    accent1: string;
    accent2: string;
    accent3: string;
    ink: string;
    paper: string;
    glow: string;
    subtitleBg: string;
    subtitleText: string;
  };
  outlineWidth: number;
  lineless3D?: boolean;
  textureMode: 'bokeh-3d' | 'stars' | 'gouache' | 'halftone' | 'film-grain' | 'paper-cut';
  fontFamily: string;
  shadowStyle: 'pixar-3d' | 'crisp' | 'soft' | 'comic' | 'retro' | 'papercut';
}
