import fs from 'node:fs';
import path from 'node:path';

const HISTORY_PATH = path.resolve(process.cwd(), '.toonforge-history.json');

export function loadHistory() {
  if (!fs.existsSync(HISTORY_PATH)) {
    return { entries: [] };
  }
  try {
    const parsed = JSON.parse(fs.readFileSync(HISTORY_PATH, 'utf-8'));
    return { entries: Array.isArray(parsed.entries) ? parsed.entries : [] };
  } catch {
    return { entries: [] };
  }
}

export function saveHistory(data) {
  fs.writeFileSync(HISTORY_PATH, JSON.stringify(data, null, 2));
}

export function recordEpisode(entry) {
  const data = loadHistory();
  const nextEntry = {
    id: entry.id || `ep_${Date.now()}`,
    createdAt: new Date().toISOString(),
    topicId: entry.topicId || null,
    title: entry.title || 'Untitled Episode',
    niche: entry.niche || 'science-fable',
    artStyle: entry.artStyle || 'cosmic-kurzgesagt',
    plotArchetype: entry.plotArchetype || 'mystery-whodunit',
    leadCharacter: entry.leadCharacter || 'milo-fox',
    sideCharacter: entry.sideCharacter || 'pip-robot',
    musicMood: entry.musicMood || 'cosmic-wonder',
    musicSeed: entry.musicSeed || 1,
    scriptSource: entry.scriptSource || 'Multi-Plot Engine',
    renderId: entry.renderId || null,
    videoUrl: entry.videoUrl || null,
    thumbnailUrl: entry.thumbnailUrl || null,
    youtubeVideoId: entry.youtubeVideoId || null,
    youtubeUrl: entry.youtubeUrl || null,
    trigger: entry.trigger || 'manual'
  };
  data.entries.unshift(nextEntry);
  // Keep last 500 episodes cleanly
  data.entries = data.entries.slice(0, 500);
  saveHistory(data);
  return nextEntry;
}

export function getAntiRepeatContext() {
  const { entries } = loadHistory();
  const usedTopicIds = entries.map((e) => e.topicId).filter(Boolean);
  const latest = entries[0] || null;
  return {
    usedTopicIds,
    episodeCount: entries.length,
    lastArtStyle: latest?.artStyle,
    lastPlotArchetype: latest?.plotArchetype,
    lastLeadCharacter: latest?.leadCharacter,
    lastMusicMood: latest?.musicMood
  };
}

export function clearHistory() {
  saveHistory({ entries: [] });
}
