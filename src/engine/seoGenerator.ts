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

  // Rotating High-CTR Mobile-Friendly Titles (stays <= 72 chars so the punchline never truncates on phones!)
  const seedNum = (project.musicSeed || project.title.length * 13) % 5;
  const cleanTitle = project.title.trim();
  const ctrSuffixes = [
    '😂 (3D Animated Short)',
    '😱 Funny 3D Cartoon!',
    '🤣 Wait For The Ending!',
    '✨ 5-Min Animated Comedy',
    '🔥 Original 3D Cartoon'
  ];
  const chosenSuffix = ctrSuffixes[seedNum];
  const mainTitle =
    cleanTitle.length > 56
      ? `${cleanTitle.slice(0, 66)} 😂`
      : `${cleanTitle} ${chosenSuffix}`;

  const altTitles = [
    `${cleanTitle} | Funny 3D Animated Short`,
    `WAIT FOR THE TWIST! 😱 ${cleanTitle}`,
    `${cleanTitle} — ${project.brand.channelName} Original Episode`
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
  const madeForKids = typeof project.seo?.madeForKids === 'boolean' ? project.seo.madeForKids : true;

  const engagementBlock = madeForKids
    ? `✨ Enjoyed this original 5-minute animated comedy? Explore our channel ${project.brand.channelName} for brand-new adventures every day!`
    : `💬 QUESTION OF THE DAY:
Which plot twist or funny moment in "${project.title}" caught you off guard? Drop a comment below — we pick our favorite viewer ideas for upcoming episodes!

🔔 If this made you smile, hit LIKE, SUBSCRIBE to ${project.brand.channelName}, and turn on the notification bell for a brand-new 5-minute 3D animated short every day!`;

  const description = `${nicheMeta.hookLine}

In today's original 5-minute animated comedy from ${project.brand.channelName} ("${project.title}"), ${project.subtitle || 'two chaotic best friends turn a simple plan into an unforgettable animated adventure.'}

⏱️ Full 5:00 Original Episode | 🌍 English Multi-Voice Comedy + Full Subtitles

📑 CHAPTERS:
${chaptersText}

${engagementBlock}

${hashtags.join(' ')}`;

  const shortWords = cleanTitle.replace(/[^a-zA-Z0-9\s!?'-]/g, '').split(/\s+/).filter(Boolean);
  const thumbHead =
    shortWords.length <= 3
      ? shortWords.join(' ').toUpperCase()
      : shortWords.slice(-3).join(' ').toUpperCase() + '!';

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
    pinnedComment: madeForKids ? null : `Which moment in "${project.title}" made you laugh the hardest? Tell us below!`,
    thumbnailHeadline: thumbHead,
    thumbnailSubtext: 'NEW 5-MIN 3D EPISODE'
  };
}
