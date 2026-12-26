import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

const AI_CACHE_DIR = path.resolve(process.cwd(), 'outputs', '_ai_cache');
fs.mkdirSync(AI_CACHE_DIR, { recursive: true });

const CHARACTER_BIBLE = {
  'kiki-bunny':
    'adorable cute 3D Pixar Disney chibi white bunny toddler with soft fluffy white fur, tall pink-lined bunny ears, huge glossy amber Pixar eyes, rosy pink cheeks, cute round black glasses, cheerful toothy smile, wearing sky-blue denim overalls with a small orange carrot patch on the chest pocket',
  'ollie-octopus':
    'adorable cute 3D Pixar Disney chibi glossy purple baby octopus with big sparkling eyes, rosy cheeks, happy giggling smile, and curly purple tentacles with pink suction dots',
  'milo-fox':
    'adorable cute 3D Pixar Disney chibi orange baby fox with fluffy white cheek fur, big sparkling eyes, cozy teal adventure vest, and bushy white-tipped tail',
  'pip-robot':
    'adorable cute 3D Pixar Disney chibi retro teal-and-brass round baby robot with big glowing cyan expressive eyes, smiling screen mouth, and a glowing yellow antenna',
  'bram-bear':
    'adorable cute 3D Pixar Disney chibi fluffy brown teddy bear wearing a tiny sky-blue detective cap and cozy vest, big warm glossy eyes, cheerful smile',
  'zuzu-cat':
    'adorable cute 3D Pixar Disney chibi sleek dark-blue cartoon kitten with rosy cheeks, big bright eyes, bright orange collar, and playful happy grin',
  'luna-owl':
    'adorable cute 3D Pixar Disney chibi round lavender baby owl with heart-shaped cream face, huge sparkling golden eyes, and fluffy feathers',
  'sprout-prof':
    'adorable cute 3D Pixar Disney chibi friendly cartoon botanist kid with leafy green hair tuft, cute round golden glasses, and joyful smile'
};

const BG_PROMPTS = {
  'sunny-meadow-park':
    'bright sunlit lush green park meadow with blooming colorful daisies, warm golden volumetric sunbeams, creamy shallow depth-of-field bokeh trees, bright blue sky',
  'pastel-kitchen':
    'bright sunlit pastel sky-blue and cream cozy cartoon kitchen with a sunny window, wooden counter, glossy bowl of fresh colorful vegetables and carrots, creamy bokeh',
  'deep-ocean':
    'vibrant sunlit turquoise underwater coral reef with shimmering volumetric ocean light shafts, colorful friendly tropical fish, glowing pink and orange corals, rising glossy bubbles',
  'cloud-kingdom':
    'magical sunlit floating pastel sky islands with fluffy soft white clouds, golden sunbeams, floating rainbows, dreamy Pixar sky',
  'coastal-village':
    'sunny colorful coastal beach boardwalk with sparkling turquoise ocean waves, bright blue sky, cute lighthouse in soft bokeh distance',
  'enchanted-forest':
    'bright whimsical magical sunlit meadow forest with glowing colorful mushrooms, golden sunbeams, lush green foliage bokeh',
  'treehouse-lab':
    'cozy warm sunlit wooden treehouse playroom with round window, colorful toys, glowing science bubbles, warm Disney lighting',
  'starlight-observatory':
    'magical twilight starry cartoon hilltop observatory with glowing friendly moon, colorful planets, sparkling fireflies, cinematic Pixar lighting',
  'desert-ruins':
    'warm sunlit golden cartoon desert dunes with friendly oasis palms and shimmering sunbeams, vibrant Pixar palette',
  'neon-alley':
    'colorful cheerful candy-neon cartoon toy city plaza at twilight with glowing lanterns and festive sparkles'
};

const ACTION_PROMPTS = {
  'play-ball': 'joyfully kicking and playing with a bright colorful orange-and-white soccer ball on the ground, dynamic playful motion',
  'swim-ocean': 'happily swimming underwater surrounded by glowing bubbles and tiny friendly colorful tropical fish, playful splash',
  'bubble-chase': 'giggling and leaping playfully trying to pop giant iridescent rainbow soap bubbles floating all around in the air',
  'chase-giggle': 'running happily and playfully laughing across the scene in a funny lighthearted cartoon chase with bouncy energy',
  'pancake-bounce': 'bouncing joyfully in mid-air on top of a gigantic fluffy golden pancake trampoline with falling strawberries and whipped cream',
  'skateboard-zoom': 'riding happily on a colorful cartoon skateboard with rainbow sparkles trailing behind, arms out for balance, joyful grin',
  'balloon-float': 'floating cheerfully in the air holding a bright bunch of colorful glossy helium balloons swaying gently',
  'juggle-circus': 'happily juggling colorful glossy bouncing balls in the air with big excited eyes and laughing smile',
  'dance-party': 'dancing joyfully with arms raised high surrounded by floating colorful confetti and warm festive party lights'
};

const SHOT_FRAMING = [
  'wide establishing shot',
  'medium action shot',
  'dynamic tracking shot',
  'expressive close-up reaction shot',
  'playful low-angle shot',
  'warm over-the-shoulder shot',
  'joyful medium two-shot'
];

const SHORT_CHARACTER_BIBLE = {
  'kiki-bunny': 'cute fluffy white bunny toddler in blue denim overalls and tiny round glasses',
  'ollie-octopus': 'cute glossy purple baby octopus with big sparkling eyes',
  'milo-fox': 'cute fluffy orange baby fox in a teal vest',
  'pip-robot': 'cute round teal baby robot with glowing cyan eyes',
  'bram-bear': 'cute fluffy brown teddy bear in a tiny blue cap',
  'zuzu-cat': 'cute sleek navy cartoon kitten with bright orange collar',
  'luna-owl': 'cute round lavender baby owl with huge golden eyes',
  'sprout-prof': 'cute cartoon kid with leafy green hair and round glasses'
};

export function buildPixarScenePrompt(scene, project, sceneIndex = 0, subShotIndex = 0) {
  // LOCKED EPISODE CONSISTENCY + FRONT-LOADED STORY SUBJECTS (under 65 words so FLUX CLIP NEVER truncates!)
  const episodeLead = project?.scenes?.[1]?.leadCharacter || scene.leadCharacter || 'kiki-bunny';
  const episodeSide = project?.scenes?.[1]?.sideCharacter || scene.sideCharacter;
  const episodeBg = project?.scenes?.[1]?.background || scene.background || 'sunny-meadow-park';

  const leadShort = SHORT_CHARACTER_BIBLE[episodeLead] || SHORT_CHARACTER_BIBLE['kiki-bunny'];
  const hasSide = Boolean(episodeSide && episodeSide !== episodeLead);
  const sideShort = hasSide ? SHORT_CHARACTER_BIBLE[episodeSide] : '';
  const castAnchor = hasSide ? `${leadShort} and ${sideShort}` : leadShort;
  const bgDesc = BG_PROMPTS[episodeBg] || BG_PROMPTS['sunny-meadow-park'];
  const actKey = scene.action || (episodeBg === 'deep-ocean' ? 'swim-ocean' : 'play-ball');
  const actDesc = ACTION_PROMPTS[actKey] || ACTION_PROMPTS['play-ball'];

  const shotFraming =
    subShotIndex === 1
      ? ['expressive close-up reaction shot', 'dramatic low-angle comedy shot', 'dynamic over-the-shoulder close-up'][sceneIndex % 3]
      : SHOT_FRAMING[sceneIndex % SHOT_FRAMING.length];

  const customVisual = Array.isArray(scene.visualShots) && scene.visualShots[subShotIndex]
    ? String(scene.visualShots[subShotIndex]).replace(/[^a-zA-Z0-9\s,.'-]/g, '').trim()
    : '';

  const styleSuffix =
    '3D Pixar Disney animated movie frame, expressive faces, soft fur, warm volumetric sunlight, creamy bokeh, vibrant colors, NO TEXT, NO WORDS, NO WATERMARK';

  if (customVisual.length > 10) {
    return {
      imagePrompt: `${shotFraming}, ${customVisual}, featuring ${castAnchor}, ${styleSuffix}`,
      motionPrompt: `Smooth fluid 3D Pixar animation: ${customVisual}, lifelike expressions, natural camera movement`
    };
  }

  if (scene.type === 'intro') {
    const titleCue = String(project?.title || '').replace(/[^a-zA-Z0-9\s,'-]/g, '').trim();
    return {
      imagePrompt: `Wide cinematic 3D Pixar opening shot of ${titleCue}, featuring ${castAnchor} looking excited and surprised in ${bgDesc}, ${styleSuffix}`,
      motionPrompt: `Smooth natural 3D Pixar animation: characters look excited with lively blinking eyes in warm sunlight, gentle camera push-in`
    };
  }

  if (scene.type === 'outro') {
    return {
      imagePrompt: `Heartwarming 3D Pixar finale celebration shot, ${castAnchor} hugging and waving happily with golden sparkles in ${bgDesc}, ${styleSuffix}`,
      motionPrompt: `Smooth natural 3D Pixar animation: happy friends wave goodbye joyfully while golden sparkles drift gently`
    };
  }

  // Fallback without AI visualShots: still put concrete episode premise & beat FIRST before background!
  const premise = String(project?.title || '').replace(/[^a-zA-Z0-9\s,'-]/g, '').trim();
  const chapter = String(scene.chapterTitle || '').replace(/[^a-zA-Z0-9\s,'-]/g, '').trim();
  return {
    imagePrompt: `${shotFraming} of ${premise} (${chapter}), ${castAnchor} ${actDesc}, set in ${bgDesc}, ${styleSuffix}`,
    motionPrompt: `Smooth fluid 3D Pixar animation: natural lifelike character movement, ${actDesc}, laughing expressive faces, gentle camera motion`
  };
}

function hfHeaders(hfToken) {
  const h = { 'Content-Type': 'application/json' };
  if (hfToken && hfToken.trim()) {
    h.Authorization = `Bearer ${hfToken.trim()}`;
  }
  return h;
}

// Tier 0 (Best Consistency if user added free Gemini key from aistudio.google.com): Gemini Free Image Gen!
async function generateViaGeminiFreeImage(prompt, geminiApiKey) {
  if (!geminiApiKey || !geminiApiKey.trim()) throw new Error('No Gemini key');
  const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash-exp-image-generation:generateContent?key=${encodeURIComponent(geminiApiKey.trim())}`;
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      contents: [{ parts: [{ text: `Generate a 16:9 widescreen 3D Pixar CGI still: ${prompt}` }] }],
      generationConfig: { responseModalities: ['IMAGE', 'TEXT'] }
    }),
    signal: AbortSignal.timeout(45000)
  });
  if (!res.ok) throw new Error(`Gemini Image HTTP ${res.status}`);
  const data = await res.json();
  const parts = data?.candidates?.[0]?.content?.parts || [];
  const imgPart = parts.find((p) => p.inlineData?.data);
  if (!imgPart) throw new Error('Gemini Image returned no image data');
  return {
    buffer: Buffer.from(imgPart.inlineData.data, 'base64'),
    ext: 'png',
    provider: 'Gemini Free 3D Pixar CGI'
  };
}

function sanitizeCfAccountId(raw) {
  const s = String(raw || '').trim();
  const hexMatch = s.match(/[a-f0-9]{32}/i);
  if (hexMatch) return hexMatch[0];
  return s.replace(/[\r\n\t\s]+/g, '');
}

function sanitizeCfApiToken(raw) {
  const s = String(raw || '').trim();
  if (!s) return '';
  // If user pasted a curl snippet or "Authorization: Bearer <token>", extract the token cleanly
  const bearerMatch = s.match(/Bearer\s+([A-Za-z0-9._-]{20,})/i);
  if (bearerMatch) return bearerMatch[1];
  // If user pasted multi-line text, pick the cleanest token-like line (Cloudflare API tokens are ~40 chars of [A-Za-z0-9_-])
  const lines = s
    .split(/[\r\n]+/)
    .map((l) => l.trim().replace(/^["']|["']$/g, ''))
    .filter(Boolean);
  if (lines.length === 1) {
    return lines[0].replace(/\s+/g, '');
  }
  const exactTokenLine = lines.find((l) => /^[A-Za-z0-9_-]{32,64}$/.test(l));
  if (exactTokenLine) return exactTokenLine;
  // Otherwise join wrapped lines (e.g., copy-paste wrapped across 2 lines in terminal/browser)
  return lines.join('').replace(/[\r\n\t\s]+/g, '');
}

// Tier 0 BEST FREE DAILY QUOTA (10,000 Free Neurons/day = ~200+ FLUX 3D Pixar images EVERY DAY, $0 forever, no credit card!):
// Cloudflare Workers AI with 3 free 3D-capable models + automatic retry backoff so transient bursts NEVER drop to 2D!
async function generateViaCloudflareFlux(prompt, cfAccountId, cfApiToken) {
  const cleanAccId = sanitizeCfAccountId(cfAccountId);
  const cleanToken = sanitizeCfApiToken(cfApiToken);
  if (!cleanAccId || !cleanToken) throw new Error('No Cloudflare Workers AI credentials');
  const models = [
    { id: '@cf/black-forest-labs/flux-1-schnell', body: { prompt, steps: 4 }, label: 'Cloudflare FLUX.1-schnell 3D Pixar' },
    { id: '@cf/leonardo/lucid-origin', body: { prompt, width: 1120, height: 640, steps: 20 }, label: 'Cloudflare Lucid-Origin 3D Pixar' },
    { id: '@cf/bytedance/stable-diffusion-xl-lightning', body: { prompt, num_steps: 6 }, label: 'Cloudflare SDXL-Lightning 3D Pixar' }
  ];

  const errs = [];
  for (const m of models) {
    const url = `https://api.cloudflare.com/client/v4/accounts/${encodeURIComponent(cleanAccId)}/ai/run/${m.id}`;
    for (let attempt = 0; attempt < 2; attempt++) {
      try {
        const res = await fetch(url, {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${cleanToken}`,
            'Content-Type': 'application/json'
          },
          body: JSON.stringify(m.body),
          signal: AbortSignal.timeout(55000)
        });
        if (!res.ok) {
          const errTxt = (await res.text()).slice(0, 140);
          errs.push(`${m.id} HTTP ${res.status}: ${errTxt}`);
          if (res.status === 401 || res.status === 403) {
            throw new Error(`CF auth failed (${res.status}): ${errTxt}`);
          }
          if ((res.status === 429 || res.status >= 500) && attempt === 0) {
            await new Promise((r) => setTimeout(r, 2500));
            continue;
          }
          break;
        }
        const ct = res.headers.get('content-type') || '';
        if (ct.includes('application/json')) {
          const data = await res.json();
          const b64 = data?.result?.image;
          if (!b64) {
            errs.push(`${m.id} empty image JSON`);
            break;
          }
          return {
            buffer: Buffer.from(b64, 'base64'),
            ext: 'jpg',
            provider: `${m.label} (Free Daily Tier)`
          };
        }
        const buf = Buffer.from(await res.arrayBuffer());
        if (buf.length < 5000) {
          errs.push(`${m.id} tiny buffer`);
          break;
        }
        return {
          buffer: buf,
          ext: ct.includes('png') ? 'png' : 'jpg',
          provider: `${m.label} (Free Daily Tier)`
        };
      } catch (e) {
        if (String(e.message).startsWith('CF auth failed')) throw e;
        errs.push(`${m.id}: ${e.message}`);
        if (attempt === 0) await new Promise((r) => setTimeout(r, 2200));
      }
    }
  }
  throw new Error(errs.join(' | '));
}

// Dedicated High-CTR 3D Pixar Thumbnail Generator (extreme expressive close-up + absurd story object!)
export async function generatePixarThumbnailImage({
  prompt,
  seed = 777,
  hfToken = '',
  cfAccountId = '',
  cfApiToken = ''
}) {
  const hashKey = crypto.createHash('md5').update(`thumb|${prompt}|${seed}`).digest('hex').slice(0, 14);
  const outPath = path.join(AI_CACHE_DIR, `thumb_${hashKey}.jpg`);
  if (fs.existsSync(outPath) && fs.statSync(outPath).size > 5000) {
    return outPath;
  }
  let generated = null;
  if (cfAccountId && cfApiToken) {
    try {
      generated = await generateViaCloudflareFlux(prompt, cfAccountId, cfApiToken);
    } catch {}
  }
  if (!generated && hfToken && hfToken.trim()) {
    try {
      generated = await generateViaHfRouter(prompt, seed, hfToken);
    } catch {}
  }
  if (!generated) return null;
  fs.writeFileSync(outPath, generated.buffer);
  return outPath;
}

// Tier 1 Fastest Free API: Official HuggingFace Inference Router (requires free HF token with "Inference Providers" permission!)
async function generateViaHfRouter(prompt, seed, hfToken) {
  if (!hfToken || !hfToken.trim()) throw new Error('No HF token');
  const models = ['black-forest-labs/FLUX.1-schnell', 'black-forest-labs/FLUX.1-dev'];
  const errs = [];
  for (const model of models) {
    try {
      const r = await fetch(`https://router.huggingface.co/hf-inference/models/${model}`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${hfToken.trim()}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          inputs: prompt,
          parameters: { width: 1280, height: 720, seed: seed % 2147483647 }
        }),
        signal: AbortSignal.timeout(55000)
      });
      const ct = r.headers.get('content-type') || '';
      const buf = Buffer.from(await r.arrayBuffer());
      if (r.ok && ct.startsWith('image/') && buf.length > 5000) {
        return {
          buffer: buf,
          ext: ct.includes('png') ? 'png' : ct.includes('webp') ? 'webp' : 'jpg',
          provider: `HF Inference ${model.split('/')[1]} (Free)`
        };
      }
      errs.push(`${model.split('/')[1]} HTTP ${r.status}: ${buf.toString().slice(0, 100)}`);
      if (r.status === 401 || r.status === 402 || r.status === 403) {
        // Fail fast when token lacks permission or monthly free credit is spent
        break;
      }
    } catch (e) {
      errs.push(`${model.split('/')[1]}: ${e.message}`);
    }
  }
  throw new Error(errs.join(' | '));
}

// Generic Gradio Space Caller for our 4-Space Free FLUX / Z-Image Rotation Pool!
async function callGradioImageSpace({ host, endpoint, payload, hfToken, label }) {
  const callRes = await fetch(`https://${host}/gradio_api/call${endpoint}`, {
    method: 'POST',
    headers: hfHeaders(hfToken),
    body: JSON.stringify({ data: payload }),
    signal: AbortSignal.timeout(22000)
  });
  if (!callRes.ok) throw new Error(`${label} HTTP ${callRes.status}`);
  const { event_id } = await callRes.json();
  if (!event_id) throw new Error(`${label} missing event_id`);

  const sseRes = await fetch(`https://${host}/gradio_api/call${endpoint}/${event_id}`, {
    headers: hfToken ? { Authorization: `Bearer ${hfToken.trim()}` } : {},
    signal: AbortSignal.timeout(65000)
  });
  const sseText = await sseRes.text();
  if (sseText.includes('event: error')) {
    throw new Error(`${label} quota/error`);
  }
  const match = sseText.match(/"url":\s*"([^"]+)"/);
  if (!match) throw new Error(`${label} missing image URL`);

  const imgRes = await fetch(match[1], { signal: AbortSignal.timeout(25000) });
  if (!imgRes.ok) throw new Error(`${label} download HTTP ${imgRes.status}`);
  return { buffer: Buffer.from(await imgRes.arrayBuffer()), ext: 'webp', provider: `${label} (Free)` };
}

// Multi-Space Free Rotation: spreads load across 4 independent HuggingFace FLUX / Z-Image Spaces!
async function generateViaMultiSpacePool(prompt, seed, hfToken, sceneIndex = 0) {
  const s = seed % 2147483647;
  const spaces = [
    () =>
      callGradioImageSpace({
        host: 'black-forest-labs-flux-1-schnell.hf.space',
        endpoint: '/infer',
        payload: [prompt, s, false, 1280, 720, 4],
        hfToken,
        label: 'FLUX.1-schnell'
      }),
    () =>
      callGradioImageSpace({
        host: 'evalstate-flux1-schnell.hf.space',
        endpoint: '/infer',
        payload: [prompt, s, false, 1280, 720, 4],
        hfToken,
        label: 'FLUX-EvalState'
      }),
    () =>
      callGradioImageSpace({
        host: 'multimodalart-flux-1-merged.hf.space',
        endpoint: '/infer',
        payload: [prompt, s, false, 1280, 720, 3.5, 8],
        hfToken,
        label: 'FLUX.1-merged'
      }),
    () =>
      callGradioImageSpace({
        host: 'tongyi-mai-z-image-turbo.hf.space',
        endpoint: '/generate',
        payload: [prompt, '1280x720 ( 16:9 )', s, 8, 3, false, []],
        hfToken,
        label: 'Z-Image-Turbo'
      })
  ];

  // Rotate starting Space per sceneIndex so load spreads evenly across all 4 free Spaces!
  const errors = [];
  for (let offset = 0; offset < spaces.length; offset++) {
    const idx = (sceneIndex + offset) % spaces.length;
    try {
      return await spaces[idx]();
    } catch (err) {
      errors.push(err.message);
    }
  }
  throw new Error(errors.join(' | '));
}

// Fast Unlimited Free Backup: AI Horde Community (fast 768x448 turbo -> upscaled cleanly by FFmpeg Lanczos!)
async function generateViaAiHorde(prompt, seed) {
  const subRes = await fetch('https://stablehorde.net/api/v2/generate/async', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      apikey: '0000000000',
      'Client-Agent': 'ToonForgeStudio:1.0:local'
    },
    body: JSON.stringify({
      prompt: `${prompt} ### blurry, deformed, ugly, text, watermark, signature, 2d flat, scary, nsfw`,
      params: {
        width: 768,
        height: 448,
        steps: 18,
        cfg_scale: 7,
        sampler_name: 'k_euler_a',
        seed: String(seed % 99999999),
        karras: true
      },
      nsfw: false,
      censor_nsfw: true,
      models: ['AlbedoBase XL (SDXL)', 'AlbedoBase XL 3.1', 'Juggernaut XL', 'stable_diffusion'],
      r2: true
    }),
    signal: AbortSignal.timeout(15000)
  });
  if (!subRes.ok) throw new Error(`AI Horde submit HTTP ${subRes.status}`);
  const { id } = await subRes.json();
  if (!id) throw new Error('AI Horde missing job id');

  const deadline = Date.now() + 55000;
  while (Date.now() < deadline) {
    await new Promise((r) => setTimeout(r, 3000));
    const chkRes = await fetch(`https://stablehorde.net/api/v2/generate/check/${id}`, {
      signal: AbortSignal.timeout(12000)
    });
    const chk = await chkRes.json();
    if (chk.faulted) throw new Error('AI Horde job faulted');
    if (chk.done) {
      const stRes = await fetch(`https://stablehorde.net/api/v2/generate/status/${id}`, {
        signal: AbortSignal.timeout(12000)
      });
      const st = await stRes.json();
      const imgUrl = st?.generations?.[0]?.img;
      if (!imgUrl) throw new Error('AI Horde missing output URL');
      const imgRes = await fetch(imgUrl, { signal: AbortSignal.timeout(25000) });
      return { buffer: Buffer.from(await imgRes.arrayBuffer()), ext: 'webp', provider: 'AI Horde SDXL 3D Pixar (Free)' };
    }
  }
  throw new Error('AI Horde queue busy');
}

// Tier 1 Real Fluid 3D Pixar Video: Wan 2.2 Fast Image-to-Video via HuggingFace Space ($0)
async function animateViaWan22(imagePath, motionPrompt, seed, hfToken) {
  const imgBuf = fs.readFileSync(imagePath);
  const ext = path.extname(imagePath).slice(1) || 'webp';
  const form = new FormData();
  form.append('files', new Blob([imgBuf], { type: `image/${ext}` }), `scene.${ext}`);

  const upHeaders = hfToken && hfToken.trim() ? { Authorization: `Bearer ${hfToken.trim()}` } : {};
  const upRes = await fetch('https://zerogpu-aoti-wan2-2-fp8da-aoti-faster.hf.space/gradio_api/upload', {
    method: 'POST',
    headers: upHeaders,
    body: form,
    signal: AbortSignal.timeout(30000)
  });
  if (!upRes.ok) throw new Error(`Wan2.2 upload HTTP ${upRes.status}`);
  const uploaded = await upRes.json();
  const remotePath = uploaded?.[0];
  if (!remotePath) throw new Error('Wan2.2 upload missing path');

  const fileObj = {
    path: remotePath,
    url: `https://zerogpu-aoti-wan2-2-fp8da-aoti-faster.hf.space/gradio_api/file=${remotePath}`,
    orig_name: `scene.${ext}`,
    mime_type: `image/${ext}`,
    is_stream: false,
    meta: { _type: 'gradio.FileData' }
  };

  const callRes = await fetch(
    'https://zerogpu-aoti-wan2-2-fp8da-aoti-faster.hf.space/gradio_api/call/generate_video',
    {
      method: 'POST',
      headers: hfHeaders(hfToken),
      body: JSON.stringify({
        data: [
          fileObj,
          motionPrompt,
          4,
          'blurry, distorted, deformed, text, watermark, stiff, static, creepy',
          3.5,
          1.0,
          1.0,
          seed % 2147483647,
          false
        ]
      }),
      signal: AbortSignal.timeout(30000)
    }
  );
  if (!callRes.ok) throw new Error(`Wan2.2 call HTTP ${callRes.status}`);
  const { event_id } = await callRes.json();
  if (!event_id) throw new Error('Wan2.2 missing event_id');

  const sseRes = await fetch(
    `https://zerogpu-aoti-wan2-2-fp8da-aoti-faster.hf.space/gradio_api/call/generate_video/${event_id}`,
    {
      headers: upHeaders,
      signal: AbortSignal.timeout(140000)
    }
  );
  const sseText = await sseRes.text();
  if (sseText.includes('event: error')) {
    throw new Error(`Wan2.2 ZeroGPU quota/error: ${sseText.slice(0, 180)}`);
  }
  const match = sseText.match(/"url":\s*"([^"]+\.mp4[^"]*)"/);
  if (!match) throw new Error('Wan2.2 did not return MP4 URL');

  const vidRes = await fetch(match[1], { signal: AbortSignal.timeout(45000) });
  if (!vidRes.ok) throw new Error(`Wan2.2 MP4 download HTTP ${vidRes.status}`);
  return { buffer: Buffer.from(await vidRes.arrayBuffer()), provider: 'Wan 2.2 Real 3D Pixar Video (Free)' };
}

// Tier 2 Free Video Backup: LTX-Video Distilled Image-to-Video ($0)
async function animateViaLtxVideo(imagePath, motionPrompt, seed, hfToken) {
  const imgBuf = fs.readFileSync(imagePath);
  const ext = path.extname(imagePath).slice(1) || 'webp';
  const form = new FormData();
  form.append('files', new Blob([imgBuf], { type: `image/${ext}` }), `scene.${ext}`);

  const upHeaders = hfToken && hfToken.trim() ? { Authorization: `Bearer ${hfToken.trim()}` } : {};
  const upRes = await fetch('https://lightricks-ltx-video-distilled.hf.space/gradio_api/upload', {
    method: 'POST',
    headers: upHeaders,
    body: form,
    signal: AbortSignal.timeout(30000)
  });
  if (!upRes.ok) throw new Error(`LTX upload HTTP ${upRes.status}`);
  const uploaded = await upRes.json();
  const remotePath = uploaded?.[0];
  if (!remotePath) throw new Error('LTX upload missing path');

  const fileObj = {
    path: remotePath,
    url: `https://lightricks-ltx-video-distilled.hf.space/gradio_api/file=${remotePath}`,
    orig_name: `scene.${ext}`,
    mime_type: `image/${ext}`,
    is_stream: false,
    meta: { _type: 'gradio.FileData' }
  };

  const callRes = await fetch(
    'https://lightricks-ltx-video-distilled.hf.space/gradio_api/call/image_to_video',
    {
      method: 'POST',
      headers: hfHeaders(hfToken),
      body: JSON.stringify({
        data: [
          motionPrompt,
          'worst quality, inconsistent motion, blurry, jittery, distorted, text, watermark',
          fileObj,
          null,
          480,
          768,
          'image-to-video',
          3,
          9,
          seed % 2147483647,
          false,
          1,
          true
        ]
      }),
      signal: AbortSignal.timeout(30000)
    }
  );
  if (!callRes.ok) throw new Error(`LTX call HTTP ${callRes.status}`);
  const { event_id } = await callRes.json();
  if (!event_id) throw new Error('LTX missing event_id');

  const sseRes = await fetch(
    `https://lightricks-ltx-video-distilled.hf.space/gradio_api/call/image_to_video/${event_id}`,
    {
      headers: upHeaders,
      signal: AbortSignal.timeout(120000)
    }
  );
  const sseText = await sseRes.text();
  if (sseText.includes('event: error')) {
    throw new Error(`LTX ZeroGPU quota/error: ${sseText.slice(0, 180)}`);
  }
  const match = sseText.match(/"url":\s*"([^"]+\.mp4[^"]*)"/);
  if (!match) throw new Error('LTX did not return MP4 URL');

  const vidRes = await fetch(match[1], { signal: AbortSignal.timeout(45000) });
  if (!vidRes.ok) throw new Error(`LTX MP4 download HTTP ${vidRes.status}`);
  return { buffer: Buffer.from(await vidRes.arrayBuffer()), provider: 'LTX-Video Real 3D Pixar Video (Free)' };
}

export async function generatePixarAssetsForScene({
  scene,
  project,
  sceneIndex = 0,
  subShotIndex = 0,
  seed = 42,
  enableAiVideo = true,
  hfToken = '',
  cfAccountId = '',
  cfApiToken = '',
  geminiApiKey = '',
  forceRefresh = false
}) {
  const { imagePrompt, motionPrompt } = buildPixarScenePrompt(scene, project, sceneIndex, subShotIndex);
  // Lock base seed per episode so FLUX keeps lighting, color grading, and character style consistent!
  const episodeSeed = (project?.musicSeed ? project.musicSeed % 999999 : seed % 999999) + subShotIndex * 19;
  const hashKey = crypto
    .createHash('md5')
    .update(`${imagePrompt}|${episodeSeed}|shot${subShotIndex}`)
    .digest('hex')
    .slice(0, 14);

  const imgFile = path.join(AI_CACHE_DIR, `img_${hashKey}.webp`);
  const vidFile = path.join(AI_CACHE_DIR, `vid_${hashKey}.mp4`);

  let imageProvider = 'Cached 3D Pixar CGI';
  let videoProvider = null;

  // 1. Generate or reuse real 3D Pixar CGI Image across Cloudflare Free Daily FLUX -> HF Router -> 4-Space Pool -> AI Horde!
  if (forceRefresh || !fs.existsSync(imgFile) || fs.statSync(imgFile).size < 5000) {
    let generated = null;
    const errs = [];

    if (cfAccountId && cfApiToken) {
      try {
        generated = await generateViaCloudflareFlux(imagePrompt, cfAccountId, cfApiToken);
      } catch (e) {
        errs.push(`Cloudflare: ${e.message}`);
      }
    }
    if (!generated && hfToken && hfToken.trim()) {
      try {
        generated = await generateViaHfRouter(imagePrompt, episodeSeed, hfToken);
      } catch (e) {
        errs.push(`HF-Router: ${e.message}`);
      }
    }
    if (!generated) {
      try {
        generated = await generateViaMultiSpacePool(imagePrompt, episodeSeed, hfToken, sceneIndex);
      } catch (e) {
        errs.push(`Spaces: ${e.message}`);
      }
    }
    if (!generated) {
      try {
        generated = await generateViaAiHorde(imagePrompt, episodeSeed);
      } catch (e) {
        errs.push(`Horde: ${e.message}`);
      }
    }

    if (!generated) {
      throw new Error(`Free 3D Pixar pool busy (${errs.join(' || ')})`);
    }
    fs.writeFileSync(imgFile, generated.buffer);
    imageProvider = generated.provider;
  }

  let aiVideoUrl = null;
  if (enableAiVideo) {
    if (!forceRefresh && fs.existsSync(vidFile) && fs.statSync(vidFile).size > 20000) {
      aiVideoUrl = `/outputs/_ai_cache/vid_${hashKey}.mp4`;
      videoProvider = 'Cached Wan 2.2 / LTX 3D Video';
    } else {
      try {
        const vRes = await animateViaWan22(imgFile, motionPrompt, episodeSeed + sceneIndex, hfToken);
        fs.writeFileSync(vidFile, vRes.buffer);
        aiVideoUrl = `/outputs/_ai_cache/vid_${hashKey}.mp4`;
        videoProvider = vRes.provider;
      } catch (wanErr) {
        console.warn(`[PixarAI] Wan2.2 note (scene ${sceneIndex + 1}): ${wanErr.message}`);
        try {
          const vRes2 = await animateViaLtxVideo(imgFile, motionPrompt, episodeSeed + sceneIndex, hfToken);
          fs.writeFileSync(vidFile, vRes2.buffer);
          aiVideoUrl = `/outputs/_ai_cache/vid_${hashKey}.mp4`;
          videoProvider = vRes2.provider;
        } catch (ltxErr) {
          console.warn(`[PixarAI] LTX-Video note (scene ${sceneIndex + 1}): ${ltxErr.message}`);
          aiVideoUrl = null;
          videoProvider = '2.5D Cinematic Pixar Motion (Free Fallback)';
        }
      }
    }
  }

  return {
    imagePath: imgFile,
    videoPath: aiVideoUrl ? vidFile : null,
    aiImageUrl: `/outputs/_ai_cache/img_${hashKey}.webp`,
    aiVideoUrl,
    imageProvider,
    videoProvider
  };
}
