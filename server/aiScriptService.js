function extractJsonBlock(rawText) {
  if (!rawText) return null;
  const fenced = rawText.match(/```json\s*([\s\S]*?)```/i) || rawText.match(/```\s*([\s\S]*?)```/i);
  const candidate = fenced ? fenced[1] : rawText;
  const firstBrace = candidate.indexOf('{');
  const lastBrace = candidate.lastIndexOf('}');
  if (firstBrace === -1 || lastBrace === -1) return null;
  try {
    return JSON.parse(candidate.slice(firstBrace, lastBrace + 1));
  } catch {
    return null;
  }
}

const CHARACTER_NAMES = {
  'kiki-bunny': 'Bibi the Bunny',
  'ollie-octopus': 'Ollie the Octopus',
  'milo-fox': 'Milo the Fox',
  'pip-robot': 'Pip the Robot',
  'luna-owl': 'Luna the Owl',
  'bram-bear': 'Bram the Bear',
  'zuzu-cat': 'Zuzu the Cat',
  'sprout-prof': 'Professor Sprout'
};

function buildPrompt(project) {
  const storyScenes = project.scenes.filter((s) => s.type === 'story');
  const mainBg = storyScenes[0]?.background || 'sunny-meadow-park';
  const leadChar = storyScenes[0]?.leadCharacter || 'kiki-bunny';
  const sideChar = storyScenes[0]?.sideCharacter || 'milo-fox';
  const leadName = CHARACTER_NAMES[leadChar] || 'Bibi';
  const sideName = CHARACTER_NAMES[sideChar] || 'Ollie';
  const madeForKids = true;
  const plotGuides = {
    'mystery-whodunit': 'MYSTERY: open with an unexplained clue; investigate at least three distinct clues; let one clue mislead the friends harmlessly; reveal a surprising but fair explanation; resolve the mystery by connecting evidence.',
    'time-travel-discovery': 'TIME DISCOVERY: introduce a clear time anomaly; visit or witness two contrasting moments; establish a simple rule; let a choice create a complication; solve it by understanding cause and effect.',
    'rival-to-friends': 'RIVALRY: introduce two friendly competing goals; show different strengths and funny setbacks; raise the stakes without humiliation; reveal a shared obstacle; finish with cooperation and a fair shared win.',
    'hidden-world-expedition': 'EXPEDITION: discover a hidden entrance or world; cross three visually distinct locations; solve a practical obstacle in each; uncover the world’s secret; return or settle the journey with a meaningful discovery.',
    'wild-experiment': 'EXPERIMENT: state a testable question; show the setup and prediction; run two attempts with different outcomes; learn from the unexpected result; improve the design and demonstrate the lesson.',
    'mythic-fable-quest': 'FABLE QUEST: give the friends a concrete helpful mission; introduce a meaningful choice; meet a helper and a gentle obstacle; make the characters apply a value through action; resolve the quest with an earned lesson.'
  };
  const plotGuide = plotGuides[project.plotArchetype] || plotGuides['wild-experiment'];

  const outroRule = '22 to 32 words warm, joyful closing celebrating the story and inviting families to enjoy more original animated adventures. Do not ask for likes, subscriptions, comments, notifications, or other engagement actions.';

  return `You are an elite Pixar / Bluey animated comedy screenwriter AND YouTube retention strategist writing ONE SINGLE, ORIGINAL, HIGH-RETENTION 5-minute English animated comedy episode for an international family audience.

Episode Premise: "${project.title}"
Locked Setting (STAY IN THIS SAME WORLD ALL EPISODE): ${mainBg}
Locked Cast (KEEP THE SAME 2 FRIENDS ALL EPISODE):
- [LEAD] = ${leadName}
- [SIDE] = ${sideName}
- [NARRATOR] = Warm lively Disney/Pixar storyteller
Channel Name: ${project.brand.channelName}
Number of Story Scenes: ${storyScenes.length}

CRITICAL VIRAL RETENTION, CONVERSION & YPP ORIGINALITY RULES:
1. 5-SECOND COLD-OPEN HOOK (introNarration): NEVER say "Welcome to our channel!" Keep introNarration ultra-snappy (10 to 15 words ONLY!) starting IN MEDIAS RES with an instant hilarious shock or curiosity question (e.g. "[NARRATOR] Wait—did ${leadName} just turn a snowman into a giant bowling ball?!").
2. MULTI-CHARACTER VOICE ACTING & VISUAL SLAPSTICK: Every single story scene MUST include lively back-and-forth dialogue using exact speaker tags [NARRATOR], [LEAD], and [SIDE] (2 to 3 crisp, punchy speaker turns per scene) — pair short expressive lines with clear, hilarious PHYSICAL visual comedy (tripping, floating, chasing, bouncing, surprise reactions) that reads instantly even with the sound low!
3. AUDIENCE-SAFE STORY FLOW: Never interrupt the story with requests to like, subscribe, comment, ring a bell, or perform other engagement actions. For Made for Kids episodes, keep every scene focused on the characters, story, humor, and a satisfying resolution.
4. ARCHETYPE-LED STORY ARC: Follow this selected structure rather than reusing a generic chaos formula: ${plotGuide} Make each scene advance a new cause, clue, decision, discovery, or consequence. Do not insert audience-interaction challenges.
5. SCENE-TO-SCENE PROGRESSION: Give every scene a distinct dramatic job and a new visual event. Avoid repeating the same gag, obstacle, reaction, or solution in adjacent scenes. The twist must be foreshadowed by earlier evidence and the ending must resolve the episode’s specific central problem.
6. 100% UNIQUE CHAPTER TITLES: Every chapterTitle must be specific to THIS exact story's plot beats — never generic filler titles.
7. HIGH-CTR MOBILE TITLE & THUMBNAIL VISUAL: Make "viralTitle" punchy, emotional, curiosity-driven, and under 65 characters. Make "thumbnailVisual" an EXTREME DRAMATIC CLOSE-UP of the characters with giant wide-eyed shocked/laughing expressions reacting to the oversized absurd story object (e.g. giant melting pizza, runaway bowling snowman, giant rainbow bubble) so people MUST click!
8. NATURAL SPOKEN ENGLISH: Warm, funny, expressive, zero robotic repetition, zero ALL-CAPS spam in dialogue.

Return ONLY valid JSON matching this exact shape:
{
  "viralTitle": "Punchy curiosity-driven animated comedy title under 65 chars",
  "subtitle": "Warm playful 1-line premise under 70 chars",
  "thumbnailHeadline": "2 to 3 giant bold uppercase words ONLY (max 16 chars, e.g. IT EXPLODED?!)",
  "thumbnailVisual": "20 to 28 vivid visual words for a viral YouTube thumbnail: extreme close-up of the main characters with HUGE shocked/laughing Pixar faces reacting to the gigantic dramatic story object in vivid action lighting",
  "shortsHook": "3 to 5 bold uppercase words for vertical YouTube Short teaser (e.g. WAIT FOR THE ENDING!!)",
  "introVisual": "18 to 26 vivid visual words describing the opening 3D Pixar shot showing the EXACT main characters AND the key story subject (e.g. giant green T-Rex, giant pancake, etc.)",
  "outroVisual": "18 to 26 vivid visual words describing the happy 3D Pixar celebration shot of the main characters together at the end",
  "introNarration": "10 to 15 words ultra-snappy 5-second cold-open hook using [NARRATOR] or [LEAD]",
  "outroNarration": "${outroRule} (use [LEAD] and [NARRATOR] tags)",
  "scenes": [
    {
      "chapterTitle": "2 to 5 word story-specific chapter title",
      "calloutBadge": "1 to 3 short uppercase words",
      "visualShotA": "18 to 26 vivid visual words for the FIRST camera shot of this scene showing the exact story subjects, characters, and funny action happening right now",
      "visualShotB": "18 to 26 vivid visual words for a SECOND contrasting close-up or reaction camera shot of this exact same scene showing the funniest punchline or character reaction",
      "narration": "48 to 66 words lively multi-character script using [NARRATOR], [LEAD], and [SIDE] tags"
    }
  ]
}
Make sure "scenes" has exactly ${storyScenes.length} items that connect seamlessly in chronological order, and EVERY visualShotA / visualShotB explicitly names the concrete visual objects from that scene (e.g., giant green T-Rex, giant rainbow bubbles, flying pancake, etc.) — NO text or words inside images.`;
}

function sleep(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

async function callGeminiFree({ apiKey, model = 'gemini-3.1-flash-lite', prompt }) {
  const safeRequested = model && !model.includes('3.5') && !model.includes('2.5-flash-lite') ? model : 'gemini-3.1-flash-lite';
  const candidates = Array.from(
    new Set([
      safeRequested,
      'gemini-3.1-flash-lite',
      'gemini-flash-lite-latest',
      'gemini-3-flash-preview',
      'gemini-flash-latest'
    ])
  );
  let lastErr = null;
  for (const m of candidates) {
    for (let attempt = 0; attempt < 2; attempt++) {
      try {
        const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(m)}:generateContent?key=${encodeURIComponent(apiKey)}`;
        const res = await fetch(url, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            contents: [{ parts: [{ text: prompt }] }],
            generationConfig: {
              temperature: 0.92,
              responseMimeType: 'application/json'
            }
          }),
          signal: AbortSignal.timeout(75000)
        });
        if (!res.ok) {
          const errText = await res.text();
          lastErr = new Error(`${m} HTTP ${res.status}: ${errText.slice(0, 120)}`);
          if (res.status === 503 && attempt === 0) {
            await sleep(2200);
            continue;
          }
          break;
        }
        const data = await res.json();
        const candidate = data?.candidates?.[0];
        const finishReason = candidate?.finishReason || 'UNKNOWN';
        const parts = candidate?.content?.parts || [];
        const text = parts
          .filter((p) => !p.thought && typeof p.text === 'string')
          .map((p) => p.text)
          .join('\n');
        const json = extractJsonBlock(text);
        if (json && Array.isArray(json.scenes) && json.scenes.length > 0) {
          return { json, usedModel: m };
        }
        const reason = !json
          ? `invalid JSON (finishReason=${finishReason}, len=${text.length})`
          : `missing/empty scenes array (finishReason=${finishReason})`;
        console.warn(`[AIScript] Gemini ${m} skipped: ${reason}`);
        lastErr = new Error(`${m} ${reason}`);
        break;
      } catch (e) {
        lastErr = e;
        if (attempt === 0) await sleep(1500);
      }
    }
  }
  throw lastErr || new Error('Gemini Free models temporarily busy');
}

async function callGroqFree({ apiKey, prompt }) {
  const res = await fetch('https://api.groq.com/openai/v1/chat/completions', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${apiKey.trim()}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({
      model: 'llama-3.3-70b-versatile',
      temperature: 0.9,
      response_format: { type: 'json_object' },
      messages: [
        { role: 'system', content: 'You are an elite Pixar animated comedy writer. Return strict valid JSON only.' },
        { role: 'user', content: prompt }
      ]
    }),
    signal: AbortSignal.timeout(45000)
  });
  if (!res.ok) {
    throw new Error(`Groq HTTP ${res.status}: ${(await res.text()).slice(0, 120)}`);
  }
  const data = await res.json();
  const content = data?.choices?.[0]?.message?.content || '';
  const json = extractJsonBlock(content);
  if (!json || !Array.isArray(json.scenes) || json.scenes.length === 0) {
    throw new Error('Groq returned invalid JSON or empty scenes');
  }
  return { json, usedModel: 'llama-3.3-70b-versatile' };
}

async function callOllamaLocal({ baseUrl = 'http://localhost:11434', model = 'llama3.2', prompt }) {
  const endpoint = `${baseUrl.replace(/\/$/, '')}/api/chat`;
  const res = await fetch(endpoint, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      model,
      stream: false,
      format: 'json',
      messages: [
        { role: 'system', content: 'You output strict valid JSON only.' },
        { role: 'user', content: prompt }
      ]
    }),
    signal: AbortSignal.timeout(90000)
  });
  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`Ollama ${res.status}: ${errText.slice(0, 180)}`);
  }
  const data = await res.json();
  const text = data?.message?.content || '';
  return extractJsonBlock(text);
}

export async function enhanceProjectWithFreeAI({
  project,
  aiProvider = 'offline',
  geminiApiKey = '',
  geminiModel = 'gemini-3.1-flash-lite',
  groqApiKey = '',
  ollamaUrl = 'http://localhost:11434',
  ollamaModel = 'llama3.2',
  generateYouTubeSEO
}) {
  if (!aiProvider || aiProvider === 'offline') {
    return { project, scriptSource: 'Offline Multi-Plot Engine (Free)' };
  }

  const prompt = buildPrompt(project);
  let parsed = null;
  let sourceLabel = 'Offline Multi-Plot Engine (Fallback)';

  try {
    if (aiProvider === 'gemini-free') {
      if (geminiApiKey && geminiApiKey.trim()) {
        try {
          const gRes = await callGeminiFree({ apiKey: geminiApiKey.trim(), model: geminiModel, prompt });
          parsed = gRes.json;
          sourceLabel = `Gemini Free AI (${gRes.usedModel})`;
        } catch (gemErr) {
          if (groqApiKey && groqApiKey.trim()) {
            const qRes = await callGroqFree({ apiKey: groqApiKey.trim(), prompt });
            parsed = qRes.json;
            sourceLabel = `Groq Free AI (${qRes.usedModel})`;
          } else {
            throw gemErr;
          }
        }
      } else if (groqApiKey && groqApiKey.trim()) {
        const qRes = await callGroqFree({ apiKey: groqApiKey.trim(), prompt });
        parsed = qRes.json;
        sourceLabel = `Groq Free AI (${qRes.usedModel})`;
      } else {
        throw new Error('Gemini Free API Key is empty');
      }
    } else if (aiProvider === 'ollama') {
      parsed = await callOllamaLocal({ baseUrl: ollamaUrl, model: ollamaModel, prompt });
      sourceLabel = `Ollama Local AI (${ollamaModel})`;
    }
  } catch (err) {
    return {
      project,
      scriptSource: `Offline Multi-Plot Engine (AI fallback: ${err.message})`
    };
  }

  if (!parsed || !Array.isArray(parsed.scenes) || parsed.scenes.length === 0) {
    return { project, scriptSource: 'Offline Multi-Plot Engine (AI JSON fallback)' };
  }

  // Merge freshly AI-written script + story-accurate visual shot prompts cleanly onto the project's scenes
  let storyIdx = 0;
  const updatedScenes = project.scenes.map((scene) => {
    if (scene.type === 'intro') {
      return {
        ...scene,
        narration:
          typeof parsed.introNarration === 'string' && parsed.introNarration.trim()
            ? parsed.introNarration.trim()
            : scene.narration,
        visualShots:
          typeof parsed.introVisual === 'string' && parsed.introVisual.trim()
            ? [parsed.introVisual.trim()]
            : scene.visualShots
      };
    }
    if (scene.type === 'outro') {
      return {
        ...scene,
        narration:
          typeof parsed.outroNarration === 'string' && parsed.outroNarration.trim()
            ? parsed.outroNarration.trim()
            : scene.narration,
        visualShots:
          typeof parsed.outroVisual === 'string' && parsed.outroVisual.trim()
            ? [parsed.outroVisual.trim()]
            : scene.visualShots
      };
    }
    if (scene.type === 'story') {
      const aiScene = parsed.scenes[storyIdx];
      storyIdx++;
      if (aiScene && typeof aiScene.narration === 'string' && aiScene.narration.trim()) {
        const shots = [aiScene.visualShotA, aiScene.visualShotB]
          .filter((v) => typeof v === 'string' && v.trim().length > 8)
          .map((v) => v.trim());
        return {
          ...scene,
          chapterTitle: (aiScene.chapterTitle || scene.chapterTitle).slice(0, 44),
          calloutBadge: (aiScene.calloutBadge || scene.calloutBadge || '').toUpperCase().slice(0, 26),
          narration: aiScene.narration.trim(),
          visualShots: shots.length > 0 ? shots : scene.visualShots
        };
      }
    }
    return scene;
  });

  const nextProject = {
    ...project,
    title: typeof parsed.viralTitle === 'string' && parsed.viralTitle.trim() ? parsed.viralTitle.trim() : project.title,
    subtitle: typeof parsed.subtitle === 'string' && parsed.subtitle.trim() ? parsed.subtitle.trim() : project.subtitle,
    thumbnailVisual:
      typeof parsed.thumbnailVisual === 'string' && parsed.thumbnailVisual.trim().length > 10
        ? parsed.thumbnailVisual.trim()
        : undefined,
    shortsHook:
      typeof parsed.shortsHook === 'string' && parsed.shortsHook.trim()
        ? parsed.shortsHook.trim().toUpperCase().slice(0, 34)
        : 'WAIT FOR THE ENDING!!',
    scenes: updatedScenes
  };

  if (typeof generateYouTubeSEO === 'function') {
    const prevMadeForKids = project.seo?.madeForKids;
    nextProject.seo = generateYouTubeSEO(nextProject);
    if (typeof prevMadeForKids === 'boolean') {
      nextProject.seo.madeForKids = prevMadeForKids;
    }
    if (typeof parsed.thumbnailHeadline === 'string' && parsed.thumbnailHeadline.trim()) {
      nextProject.seo.thumbnailHeadline = parsed.thumbnailHeadline.trim().toUpperCase().slice(0, 26);
    }
  }

  return { project: nextProject, scriptSource: sourceLabel };
}
