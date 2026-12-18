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

function buildPrompt(project) {
  const storyScenes = project.scenes.filter((s) => s.type === 'story');
  const mainBg = storyScenes[0]?.background || 'sunny-meadow-park';
  const leadChar = storyScenes[0]?.leadCharacter || 'kiki-bunny';
  const sideChar = storyScenes[0]?.sideCharacter || 'milo-fox';
  return `You are a Pixar / Bluey kids animation screenwriter writing ONE SINGLE, COHESIVE, FUNNY, NATURAL 5-minute English cartoon episode for kids & families worldwide.

Episode Title: "${project.title}"
Locked Setting (STAY IN THIS SAME WORLD ALL EPISODE): ${mainBg}
Locked Cast (KEEP THE SAME 2 FRIENDS ALL EPISODE): ${leadChar} and ${sideChar}
Channel Name: ${project.brand.channelName}
Number of Story Scenes: ${storyScenes.length}

CRITICAL STORY & VOICE RULES:
1. ONE SINGLE CONTINUOUS STORY ARC from Scene 1 to Scene ${storyScenes.length} (Beginning -> Funny Problem -> Silly Attempts -> Surprising Twist -> Teamwork Resolution -> Warm Happy Ending). NEVER jump to unrelated mini-stories or random new places!
2. Write NATURAL, WARM, CONVERSATIONAL SPOKEN ENGLISH that sounds wonderful when read aloud by a real human child/storyteller voice! Avoid awkward ALL-CAPS sound spam or choppy robot phrases.
3. Make it genuinely funny, playful, and heartwarming for kids ages 4–9.

Return ONLY valid JSON matching this exact shape:
{
  "viralTitle": "Fun, catchy kids cartoon YouTube title under 85 chars",
  "subtitle": "Warm playful subtitle under 70 chars",
  "thumbnailHeadline": "3 to 5 punchy uppercase words",
  "introNarration": "18 to 26 words warm, natural cheerful intro greeting kids",
  "outroNarration": "24 to 34 words warm closing reminding kids and parents to Like, Subscribe, and ring the bell",
  "scenes": [
    {
      "chapterTitle": "2 to 4 word continuous chapter title",
      "calloutBadge": "1 to 3 short uppercase words",
      "narration": "42 to 60 words natural, funny, continuous spoken English storytelling for this scene"
    }
  ]
}
Make sure "scenes" has exactly ${storyScenes.length} items that connect seamlessly in chronological order.`;
}

async function callGeminiFree({ apiKey, model = 'gemini-3.5-flash-lite', prompt }) {
  const candidates = Array.from(
    new Set([model, 'gemini-3.5-flash-lite', 'gemini-3.5-flash', 'gemini-flash-latest'])
  );
  let lastErr = null;
  for (const m of candidates) {
    try {
      const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(m)}:generateContent?key=${encodeURIComponent(apiKey)}`;
      const res = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }],
          generationConfig: {
            temperature: 0.9,
            responseMimeType: 'application/json'
          }
        }),
        signal: AbortSignal.timeout(75000)
      });
      if (!res.ok) {
        const errText = await res.text();
        lastErr = new Error(`${m} HTTP ${res.status}: ${errText.slice(0, 120)}`);
        continue;
      }
      const data = await res.json();
      const parts = data?.candidates?.[0]?.content?.parts || [];
      const text = parts
        .filter((p) => !p.thought && typeof p.text === 'string')
        .map((p) => p.text)
        .join('\n');
      const json = extractJsonBlock(text);
      if (json) return { json, usedModel: m };
      lastErr = new Error(`${m} returned invalid JSON`);
    } catch (e) {
      lastErr = e;
    }
  }
  throw lastErr || new Error('Gemini Free models temporarily busy');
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
  geminiModel = 'gemini-3.5-flash-lite',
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
      if (!geminiApiKey || !geminiApiKey.trim()) {
        throw new Error('Gemini Free API Key is empty');
      }
      const gRes = await callGeminiFree({ apiKey: geminiApiKey.trim(), model: geminiModel, prompt });
      parsed = gRes.json;
      sourceLabel = `Gemini Free AI (${gRes.usedModel})`;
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

  // Merge freshly AI-written script cleanly onto the project's scenes
  let storyIdx = 0;
  const updatedScenes = project.scenes.map((scene) => {
    if (scene.type === 'intro' && typeof parsed.introNarration === 'string' && parsed.introNarration.trim()) {
      return { ...scene, narration: parsed.introNarration.trim() };
    }
    if (scene.type === 'outro' && typeof parsed.outroNarration === 'string' && parsed.outroNarration.trim()) {
      return { ...scene, narration: parsed.outroNarration.trim() };
    }
    if (scene.type === 'story') {
      const aiScene = parsed.scenes[storyIdx];
      storyIdx++;
      if (aiScene && typeof aiScene.narration === 'string' && aiScene.narration.trim()) {
        return {
          ...scene,
          chapterTitle: (aiScene.chapterTitle || scene.chapterTitle).slice(0, 42),
          calloutBadge: (aiScene.calloutBadge || scene.calloutBadge || '').toUpperCase().slice(0, 26),
          narration: aiScene.narration.trim()
        };
      }
    }
    return scene;
  });

  const nextProject = {
    ...project,
    title: typeof parsed.viralTitle === 'string' && parsed.viralTitle.trim() ? parsed.viralTitle.trim() : project.title,
    subtitle: typeof parsed.subtitle === 'string' && parsed.subtitle.trim() ? parsed.subtitle.trim() : project.subtitle,
    scenes: updatedScenes
  };

  if (typeof generateYouTubeSEO === 'function') {
    nextProject.seo = generateYouTubeSEO(nextProject);
    if (typeof parsed.thumbnailHeadline === 'string' && parsed.thumbnailHeadline.trim()) {
      nextProject.seo.thumbnailHeadline = parsed.thumbnailHeadline.trim().toUpperCase();
    }
  }

  return { project: nextProject, scriptSource: sourceLabel };
}
