import { StoryNiche, VideoProject, YouTubeMetadata } from '../types';
import { computeTimeline } from './renderer';
import { ART_STYLES } from './styles';

export function formatTimestamp(seconds: number): string {
  const s = Math.max(0, Math.floor(seconds));
  const mins = Math.floor(s / 60);
  const secs = s % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function formatSrtTime(seconds: number): string {
  const msTotal = Math.max(0, Math.round(seconds * 1000));
  const hours = Math.floor(msTotal / 3600000);
  const mins = Math.floor((msTotal % 3600000) / 60000);
  const secs = Math.floor((msTotal % 60000) / 1000);
  const ms = msTotal % 1000;
  return `${String(hours).padStart(2, '0')}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')},${String(ms).padStart(3, '0')}`;
}

export function stripSpeakerTags(rawText: string): string {
  return String(rawText || '')
    .replace(/\[(NARRATOR|LEAD|SIDE|HOST|KID|FRIEND)\]\s*:?\s*/gi, '')
    .replace(/\s+/g, ' ')
    .trim();
}

export function generateSrtSubtitles(
  project: VideoProject,
  options?: { skipIntroOutro?: boolean }
): string {
  const timeline = computeTimeline(project.scenes);
  let counter = 1;
  const blocks: string[] = [];

  for (const item of timeline) {
    if (options?.skipIntroOutro && (item.scene.type === 'intro' || item.scene.type === 'outro')) {
      continue;
    }
    const text = stripSpeakerTags(item.scene.narration);
    if (!text) continue;
    const words = text.split(/\s+/);
    const chunkSize = 11;
    const totalChunks = Math.ceil(words.length / chunkSize);
    const chunkDur = item.scene.duration / totalChunks;

    for (let i = 0; i < totalChunks; i++) {
      const start = item.startTime + i * chunkDur;
      const end = Math.min(item.endTime, start + chunkDur - 0.08);
      const chunkText = words.slice(i * chunkSize, (i + 1) * chunkSize).join(' ');
      blocks.push(`${counter}\n${formatSrtTime(start)} --> ${formatSrtTime(end)}\n${chunkText}\n`);
      counter++;
    }
  }

  return blocks.join('\n');
}

const NICHE_SEO: Record<
  StoryNiche,
  { hashtags: string[]; tags: string[]; hookLine: string; categoryId: string; categoryLabel: string }
> = {
  'science-fable': {
    hashtags: ['#3DAnimation', '#FunnyCartoon', '#AnimatedShort', '#FamilyComedy', '#CartoonStory'],
    tags: [
      'funny 3d animated short',
      'hilarious cartoon episode',
      'family comedy animation',
      'original animated story',
      'funny animal animation',
      'pixar style short film',
      'english cartoon comedy',
      '5 minute animated short',
      'laugh out loud cartoon',
      'cute 3d animation'
    ],
    hookLine: 'One wild idea, two chaotic best friends, and 5 minutes of nonstop animated comedy!',
    categoryId: '1',
    categoryLabel: 'Film & Animation'
  },
  'cozy-mystery': {
    hashtags: ['#AnimatedMystery', '#FunnyCartoon', '#3DAnimation', '#CartoonShort', '#FamilyAnimation'],
    tags: [
      'funny animated mystery',
      'comedy detective cartoon',
      '3d animated short film',
      'family friendly animation',
      'hilarious cartoon story',
      'original 3d cartoon',
      'funny animal short film',
      'english animated episode',
      'cartoon comedy 5 minutes'
    ],
    hookLine: 'Can you spot the hilarious twist before our clueless detectives figure it out?',
    categoryId: '1',
    categoryLabel: 'Film & Animation'
  },
  'hidden-history': {
    hashtags: ['#FunnyAnimals', '#3DAnimation', '#AnimatedShort', '#CartoonComedy', '#OriginalCartoon'],
    tags: [
      'funny animal cartoon',
      '3d animation comedy',
      'hilarious animated short',
      'original cartoon episode',
      'family comedy cartoon',
      '5 minute cartoon story',
      'cute 3d short film',
      'animated comedy series',
      'english animation'
    ],
    hookLine: 'Wait until you see how this chaotic adventure spirals out of control in 5 hilarious minutes!',
    categoryId: '1',
    categoryLabel: 'Film & Animation'
  },
  'life-philosophy': {
    hashtags: ['#AnimatedShort', '#HeartwarmingCartoon', '#3DAnimation', '#FunnyCartoon', '#FamilyStories'],
    tags: [
      'heartwarming animated short',
      'funny family cartoon',
      '3d animated story',
      'pixar inspired animation',
      'original comedy cartoon',
      '5 minute short film',
      'feel good animation',
      'english cartoon stories'
    ],
    hookLine: 'A laugh-out-loud 5-minute animated comedy with a surprisingly sweet ending for the whole family!',
    categoryId: '1',
    categoryLabel: 'Film & Animation'
  },
  'bedtime-adventure': {
    hashtags: ['#3DAnimation', '#AnimatedAdventure', '#FunnyCartoon', '#ShortFilm', '#FamilyComedy'],
    tags: [
      'funny adventure cartoon',
      '3d animated short film',
      'family animation comedy',
      '5 minute animated episode',
      'original english cartoon',
      'hilarious cartoon adventure',
      'cute animated characters',
      'animation comedy series'
    ],
    hookLine: 'Buckle up for a colorful, chaotic 5-minute 3D animated adventure packed with plot twists and laughs!',
    categoryId: '1',
    categoryLabel: 'Film & Animation'
  }
};

const STOP_WORDS = new Set([
  'that', 'this', 'with', 'from', 'they', 'them', 'their', 'what', 'when', 'where',
  'which', 'while', 'about', 'into', 'over', 'under', 'found', 'made', 'have', 'been',
  'were', 'will', 'would', 'could', 'should', 'your', 'just', 'more', 'very', 'case'
]);

export function generateYouTubeSEO(project: VideoProject): YouTubeMetadata {
  const nicheMeta = NICHE_SEO[project.niche];
  const timeline = computeTimeline(project.scenes);
  const styleName = ART_STYLES[project.artStyle].name;

  const chaptersText = timeline
    .map((item) => `${formatTimestamp(item.startTime)} - ${item.scene.chapterTitle}`)
    .join('\n');

  const keywordsFromTitle = project.title
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, '')
    .split(/\s+/)
    .filter((w) => w.length > 3 && !STOP_WORDS.has(w))
    .slice(0, 6);

  // Concise, word-safe High-CTR & Search-Friendly Titles modeled on top-performing 3D kids story channels
  const seedNum = (project.musicSeed || project.title.length * 13) % 4;
  const cleanTitle = project.title.trim().replace(/\s+/g, ' ');
  const trimToWords = (str: string, maxLen: number) => {
    if (str.length <= maxLen) return str;
    const sliced = str.slice(0, maxLen);
    const lastSpace = sliced.lastIndexOf(' ');
    return (lastSpace > 24 ? sliced.slice(0, lastSpace) : sliced).replace(/[,:;–—-]+$/, '').trim();
  };
  const ctrSuffixes = [
    '😂 | 3D Animated Story',
    '😱 | Funny 3D Cartoon',
    '🤣 | 3D Animation Short Film',
    '✨ | Cute 3D Animal Story'
  ];
  const chosenSuffix = ctrSuffixes[seedNum];
  const maxBaseLen = Math.max(24, 88 - chosenSuffix.length);
  const shortBase = trimToWords(cleanTitle, maxBaseLen);
  const mainTitle = `${shortBase} ${chosenSuffix}`;

  const altTitles = [
    `${shortBase} | Funny 3D Animated Short`,
    `${shortBase} | 3D Cartoon for Kids`,
    `${shortBase} — ${project.brand.channelName}`
  ];

  const hashtags = [
    ...nicheMeta.hashtags.slice(0, 4),
    `#${project.brand.channelName.replace(/[^a-zA-Z0-9]/g, '')}`
  ];

  const cleanStyleTag = styleName.replace(/[^a-zA-Z0-9\s]/g, ' ').replace(/\s+/g, ' ').trim().toLowerCase();
  const cleanChannelTag = project.brand.channelName.replace(/[^a-zA-Z0-9\s]/g, ' ').replace(/\s+/g, ' ').trim().toLowerCase();

  const combinedTags = Array.from(
    new Set([
      ...nicheMeta.tags,
      '3d animated story',
      '3d animation short film',
      'funny animal cartoon',
      'kids cartoon story',
      ...keywordsFromTitle.map((k) => `${k} cartoon`),
      ...keywordsFromTitle.map((k) => `${k} animation`),
      cleanChannelTag,
      cleanStyleTag,
      '3d animated comedy',
      'original animated short'
    ])
  )
    .map((t) => t.replace(/[^a-zA-Z0-9\s-]/g, ' ').replace(/\s+/g, ' ').trim())
    .filter((t) => t.length >= 2 && t.length <= 32);

  // Enforce YouTube 500-character total keyword limit safely (counting +2 quotes on multi-word tags!)
  const trimmedTags: string[] = [];
  let charCount = 0;
  for (const tag of combinedTags) {
    const cost = tag.length + (tag.includes(' ') ? 3 : 1);
    if (charCount + cost <= 410) {
      trimmedTags.push(tag);
      charCount += cost;
    }
  }

  // Audience classification must reflect the actual intended audience. Never infer "not made for kids" to chase engagement or ad rates.
  const madeForKids = true;

  const totalSeconds = timeline.length > 0 ? timeline[timeline.length - 1].endTime : 300;
  const formattedTotal = formatTimestamp(totalSeconds);
  const closingMessage = `✨ Thanks for joining this adventure with ${project.brand.channelName}. Enjoy more original animated stories together!`;

  const description = `${nicheMeta.hookLine}

In today's original animated story from ${project.brand.channelName} ("${shortBase}"), ${project.subtitle || 'two playful best friends turn a simple plan into an unforgettable 3D adventure.'}

⏱️ Runtime: ${formattedTotal} | 🌍 English Multi-Voice Comedy + Full Subtitles

📑 CHAPTERS:
${chaptersText}

${closingMessage}

${hashtags.join(' ')}`;

  // Derive thumbnail headline from the FIRST core subject words so it always matches the visible title
  const headWords = shortBase
    .replace(/[^a-zA-Z0-9\s!?'-]/g, '')
    .split(/\s+/)
    .filter((w) => w.length > 2 && !['the', 'and', 'for', 'with', 'from', 'into', 'that', 'this', 'case', 'secret'].includes(w.toLowerCase()));
  const thumbHead =
    headWords.length === 0
      ? 'BIG ADVENTURE!'
      : headWords.slice(0, 3).join(' ').toUpperCase() + (/[!?]$/.test(headWords[Math.min(2, headWords.length - 1)]) ? '' : '!');

  return {
    title: mainTitle.slice(0, 96),
    altTitles,
    description,
    hashtags,
    tags: trimmedTags,
    categoryId: nicheMeta.categoryId,
    categoryLabel: nicheMeta.categoryLabel,
    language: 'en',
    madeForKids,
    privacyStatus: 'private',
    // Comments are disabled on Made for Kids videos; do not generate a pinned-comment prompt.
    pinnedComment: '',
    thumbnailHeadline: thumbHead,
    thumbnailSubtext: 'NEW 3D STORY'
  };
}
