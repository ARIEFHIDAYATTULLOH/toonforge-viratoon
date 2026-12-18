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

export function generateSrtSubtitles(project: VideoProject): string {
  const timeline = computeTimeline(project.scenes);
  let counter = 1;
  const blocks: string[] = [];

  for (const item of timeline) {
    const text = item.scene.narration.trim();
    if (!text) continue;
    const words = text.split(/\s+/);
    const chunkSize = 13;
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
    hashtags: ['#FunnyKidsCartoon', '#KidsAnimation', '#CartoonForKids', '#5MinuteCartoon', '#KidsComedy'],
    tags: [
      'funny cartoon for kids',
      'kids cartoon 5 minutes',
      'hilarious kids animation',
      'funny animated stories for kids',
      'english kids cartoon',
      'silly cartoon comedy',
      'kids cartoons in english',
      'family friendly cartoon',
      'funny animal cartoon',
      'original kids animation',
      'bedtime funny cartoon',
      'cartoon stories for children'
    ],
    hookLine: 'Get ready for 5 minutes of nonstop giggles, silly cartoon sound effects, and wacky adventures for kids!',
    categoryId: '1',
    categoryLabel: 'Film & Animation'
  },
  'cozy-mystery': {
    hashtags: ['#FunnyKidsMystery', '#CartoonForKids', '#KidsComedy', '#AnimatedStories', '#KidsCartoon'],
    tags: [
      'funny kids mystery cartoon',
      'silly detective cartoon for kids',
      'funny cartoon 5 minutes',
      'english kids cartoons',
      'hilarious animated story',
      'kids comedy cartoon',
      'family friendly animation',
      'funny bear cartoon',
      'cartoon stories for kids',
      'kids youtube cartoon'
    ],
    hookLine: 'Can you solve this super silly cartoon mystery before our goofy heroes burst out laughing?',
    categoryId: '1',
    categoryLabel: 'Film & Animation'
  },
  'hidden-history': {
    hashtags: ['#FunnyAnimalCartoon', '#KidsCartoon', '#CartoonComedy', '#KidsAnimation', '#FunnyStories'],
    tags: [
      'funny animal cartoon for kids',
      'silly dinosaur cartoon',
      '5 minute kids cartoon',
      'kids comedy animation',
      'english cartoon for children',
      'funny stories for kids',
      'hilarious animal animation',
      'family cartoon',
      'original kids cartoon'
    ],
    hookLine: 'Hilarious animal & dinosaur comedy packed with boings, giggles, and happy smiles for kids!',
    categoryId: '1',
    categoryLabel: 'Film & Animation'
  },
  'life-philosophy': {
    hashtags: ['#KidsMoralStories', '#FunnyKidsCartoon', '#KidsAnimation', '#KindnessCartoon', '#CartoonForKids'],
    tags: [
      'funny moral stories for kids',
      'kids kindness cartoon',
      '5 minute kids animated story',
      'funny bedtime stories for kids',
      'english kids cartoon',
      'preschool comedy cartoon',
      'heartwarming kids animation',
      'funny stories for children'
    ],
    hookLine: 'A laugh-out-loud 5-minute cartoon with a sweet, joyful lesson for kids and families!',
    categoryId: '1',
    categoryLabel: 'Film & Animation'
  },
  'bedtime-adventure': {
    hashtags: ['#KidsAdventureCartoon', '#FunnyCartoon', '#5MinuteStories', '#CartoonForKids', '#KidsAnimation'],
    tags: [
      'funny kids adventure cartoon',
      '5 minute cartoon for kids',
      'hilarious bedtime cartoon',
      'english kids animated stories',
      'silly cartoon adventures',
      'family friendly kids cartoon',
      'original kids cartoon series',
      'cartoon comedy for children'
    ],
    hookLine: 'Hop aboard for a super funny, colorful 5-minute cartoon adventure made to make kids laugh!',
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

  const mainTitle = `${project.title} 😂 Funny 5-Minute Kids Cartoon!`;
  const altTitles = [
    `${project.title} | Hilarious 5-Min Cartoon For Kids`,
    `TRY NOT TO LAUGH! 😂 ${project.title} | Kids Cartoon`,
    `${project.title} — ${project.brand.channelName} Funny Kids Episode`
  ];

  const hashtags = [
    ...nicheMeta.hashtags,
    `#${project.brand.channelName.replace(/[^a-zA-Z0-9]/g, '')}`
  ];

  const cleanStyleTag = styleName.replace(/[^a-zA-Z0-9\s]/g, ' ').replace(/\s+/g, ' ').trim().toLowerCase();
  const cleanChannelTag = project.brand.channelName.replace(/[^a-zA-Z0-9\s]/g, ' ').replace(/\s+/g, ' ').trim().toLowerCase();

  const combinedTags = Array.from(
    new Set([
      ...nicheMeta.tags,
      ...keywordsFromTitle.map((k) => `${k} cartoon`),
      ...keywordsFromTitle.map((k) => `${k} kids story`),
      cleanChannelTag,
      cleanStyleTag,
      'youtube kids cartoon',
      'original 3d cartoon'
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

  const description = `${nicheMeta.hookLine}

Welcome to ${project.brand.channelName}! In today's 5-minute original cartoon ("${project.title}"), ${project.subtitle || 'our characters embark on a vibrant animated journey crafted with custom visual artistry.'}

✨ Visual Style: ${styleName}
⏱️ Duration: 5:00 Full Episode
🌍 Language: English (with full subtitles)

━━━━━━━━━━━━━━━━━━━━━━
📑 CHAPTERS / TIMESTAMPS
━━━━━━━━━━━━━━━━━━━━━━
${chaptersText}

━━━━━━━━━━━━━━━━━━━━━━
💬 JOIN THE CONVERSATION
━━━━━━━━━━━━━━━━━━━━━━
Which scene or plot twist was your favorite? Leave a comment below — we read every single one and turn viewer ideas into upcoming episodes!

🔔 Don't forget to LIKE, SUBSCRIBE, and ring the notification bell so you never miss our weekly 5-minute animated stories!

${hashtags.join(' ')}`;

  const shortWords = project.title.split(/\s+/);
  const thumbHead =
    shortWords.length <= 5
      ? project.title.toUpperCase()
      : shortWords.slice(-5).join(' ').toUpperCase() + '!';

  return {
    title: mainTitle.slice(0, 100),
    altTitles,
    description,
    hashtags,
    tags: trimmedTags,
    categoryId: nicheMeta.categoryId,
    categoryLabel: nicheMeta.categoryLabel,
    language: 'en',
    madeForKids: true,
    privacyStatus: 'private',
    pinnedComment: `😂 Thanks for laughing with us! Which funny moment in "${project.title}" made you giggle the most? Tell us below! 👇🎉`,
    thumbnailHeadline: thumbHead,
    thumbnailSubtext: 'FUNNY 5-MIN KIDS CARTOON'
  };
}
