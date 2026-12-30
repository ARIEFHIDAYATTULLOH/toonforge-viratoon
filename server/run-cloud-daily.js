import fs from 'node:fs';
import path from 'node:path';
import { enhanceProjectWithFreeAI } from './aiScriptService.js';
import { renderPixarCinemaMaster } from './pixarVideoComposer.js';
import { renderRigged3DCartoonMaster } from './three3dRenderer.js';
import { generateViralShortTeaser } from './shortsGenerator.js';
import { loadYouTubeConfig, uploadVideoToYouTube } from './youtubeService.js';

const CLOUD_HISTORY_PATH = path.resolve(process.cwd(), 'cloud-history.json');

function loadCloudHistory() {
  if (!fs.existsSync(CLOUD_HISTORY_PATH)) {
    return { entries: [] };
  }
  try {
    const parsed = JSON.parse(fs.readFileSync(CLOUD_HISTORY_PATH, 'utf-8'));
    return { entries: Array.isArray(parsed.entries) ? parsed.entries : [] };
  } catch {
    return { entries: [] };
  }
}

function saveCloudHistory(data) {
  fs.writeFileSync(CLOUD_HISTORY_PATH, JSON.stringify(data, null, 2));
}

function loadOptionalChannelLogoDataUrl() {
  const candidates = [
    path.resolve(process.cwd(), 'assets', 'channel-logo.png'),
    path.resolve(process.cwd(), 'assets', 'channel-logo.jpg'),
    path.resolve(process.cwd(), 'assets', 'channel-logo.webp')
  ];
  for (const p of candidates) {
    if (fs.existsSync(p)) {
      const ext = path.extname(p).slice(1).toLowerCase();
      const mime = ext === 'jpg' ? 'image/jpeg' : `image/${ext}`;
      const b64 = fs.readFileSync(p).toString('base64');
      console.log(`[CloudDaily] Loaded custom top-left channel logo: ${path.basename(p)}`);
      return `data:${mime};base64,${b64}`;
    }
  }
  return null;
}

async function main() {
  const dryRun = process.argv.includes('--dry-run');
  const enginePath = path.resolve(process.cwd(), 'server', 'dist-engine.mjs');
  if (!fs.existsSync(enginePath)) {
    throw new Error('Missing server/dist-engine.mjs. Run `npm run build:engine` first.');
  }

  const engine = await import(`file:///${enginePath.replace(/\\/g, '/')}`);
  const history = loadCloudHistory();
  const usedTopicIds = history.entries.map((e) => e.topicId).filter(Boolean);
  const usedTopicTitles = history.entries.map((e) => e.title).filter(Boolean);
  const latest = history.entries[0] || null;

  const channelName = process.env.CHANNEL_NAME || 'ViraToon';
  const channelTagline = process.env.CHANNEL_TAGLINE || 'Funny 5-Min Kids Cartoons';
  const outroHeadline = process.env.OUTRO_HEADLINE || 'See You Next Time!';
  const outroSubline =
    process.env.OUTRO_SUBLINE || 'Join us for a new 5-minute cartoon adventure every day!';
  const privacyStatus = process.env.YOUTUBE_PRIVACY || 'public';
  const resolution = process.env.VIDEO_RESOLUTION || '720p';
  const durationMode = process.env.DURATION_MODE || 'full'; // 'full' (300s) or 'sample' (20s)
  const renderEngine = process.env.RENDER_ENGINE || 'rigged-3d-hybrid';
  const hfToken = process.env.HF_TOKEN || '';
  const cfAccountId = process.env.CF_ACCOUNT_ID || '';
  const cfApiToken = process.env.CF_API_TOKEN || '';
  const geminiApiKey = process.env.GEMINI_API_KEY || '';
  const groqApiKey = process.env.GROQ_API_KEY || '';
  const geminiModel = process.env.GEMINI_MODEL || 'gemini-3.1-flash-lite';
  const audienceMode = 'made-for-kids'; // ViraToon is a child-directed channel.
  const autoUploadShort = (process.env.AUTO_UPLOAD_SHORT || 'true').toLowerCase() !== 'false';
  const customTopic = process.env.CUSTOM_TOPIC || '';

  const brand = {
    channelName,
    tagline: channelTagline,
    logoDataUrl: loadOptionalChannelLogoDataUrl(),
    logoBadgeIcon: 'fox',
    logoAccentColor: '#FF6B35',
    logoSize: 1.0,
    logoOpacity: 0.94,
    showSubtitles: true,
    outroHeadline,
    outroSubline
  };

  console.log(`[CloudDaily] Generating unique 1-story 5:00 episode #${history.entries.length + 1} for ${channelName}...`);
  const baseProject = engine.generateUniqueDailyProject({
    usedTopicIds,
    usedTopicTitles,
    lastArtStyle: latest?.artStyle,
    lastPlotArchetype: latest?.plotArchetype,
    lastLeadCharacter: latest?.leadCharacter,
    lastMusicMood: latest?.musicMood,
    customTopicTitle: customTopic || undefined,
    preferredNiche: 'any',
    forcedStyle: 'pixar-3d-glossy',
    brand,
    episodeNumber: history.entries.length + 1
  });

  baseProject.seo.madeForKids = audienceMode === 'made-for-kids';

  const { project, scriptSource } = await enhanceProjectWithFreeAI({
    project: baseProject,
    aiProvider: geminiApiKey || groqApiKey ? 'gemini-free' : 'offline',
    geminiApiKey,
    geminiModel,
    groqApiKey,
    generateYouTubeSEO: engine.generateYouTubeSEO
  });

  project.seo.madeForKids = audienceMode === 'made-for-kids';
  project.seo.privacyStatus = privacyStatus;

  console.log(`[CloudDaily] Title: "${project.title}"`);
  console.log(`[CloudDaily] Script Source: ${scriptSource}`);
  console.log(`[CloudDaily] Scenes: ${project.scenes.length} | Locked Setting: ${project.scenes[1]?.background}`);

  const storySceneCount = project.scenes.filter((s) => s.type === 'story').length;
  if (durationMode !== 'sample' && storySceneCount < 3) {
    throw new Error(
      `Aborting: episode "${project.title}" generated only ${storySceneCount} story scenes (${project.scenes.length} total). Expected at least 3 story scenes for a full episode.`
    );
  }

  if (dryRun) {
    console.log('[CloudDaily] --dry-run complete! Everything is ready for cloud execution.');
    return;
  }

  const width = resolution === '1080p' ? 1920 : 1280;
  const height = resolution === '1080p' ? 1080 : 720;
  const durationSeconds = durationMode === 'sample' ? 20 : 300;

  const rendered =
    renderEngine === 'rigged-3d-hybrid'
      ? await renderRigged3DCartoonMaster({
          project,
          width,
          height,
          durationSeconds,
          generateShort: autoUploadShort,
          hfToken,
          cfAccountId,
          cfApiToken,
          onProgress: (p) => {
            console.log(`[CloudDaily] [${p.percent}%] (${p.stage}) ${p.message}`);
          }
        })
      : await renderPixarCinemaMaster({
          project,
          width,
          height,
          fps: 24,
          durationSeconds,
          enableAiVideo: renderEngine !== 'pixar-ai-image',
          require3dAi: Boolean(cfAccountId && cfApiToken),
          hfToken,
          cfAccountId,
          cfApiToken,
          geminiApiKey,
          onProgress: (p) => {
            console.log(`[CloudDaily] [${p.percent}%] (${p.stage}) ${p.message}`);
          }
        });

  console.log(`[CloudDaily] Master MP4 built: ${rendered.videoPath} (${rendered.sizeMb} MB) | Engine: ${rendered.usedEngine}`);

  // ANTI-BAIT-AND-SWITCH GUARD for static AI engine only
  if (renderEngine !== 'rigged-3d-hybrid' && (cfAccountId || hfToken) && rendered.aiImageClipsCount === 0) {
    throw new Error('Aborting upload: 0 real 3D Pixar images generated (Cloudflare/HF temporarily unavailable). Refusing to publish 2D fallback as 3D Cartoon.');
  }

  // Save latest artifact copy in predictable folder for GitHub Actions artifact upload
  const latestDir = path.resolve(process.cwd(), 'outputs', 'cloud-latest');
  fs.mkdirSync(latestDir, { recursive: true });
  fs.copyFileSync(rendered.thumbnailPath, path.join(latestDir, 'thumbnail.png'));
  fs.copyFileSync(rendered.srtPath, path.join(latestDir, 'subtitles.srt'));
  fs.copyFileSync(
    path.join(rendered.renderDir, 'youtube-metadata.txt'),
    path.join(latestDir, 'youtube-metadata.txt')
  );

  // Automatic Upload to YouTube if YouTube OAuth secrets are configured!
  let ytResult = null;
  let shortYtResult = null;
  const ytCfg = loadYouTubeConfig();
  if (ytCfg.tokens && ytCfg.clientId && ytCfg.clientSecret) {
    console.log(`[CloudDaily] Uploading full 5:00 episode directly to YouTube (${privacyStatus}, madeForKids=${project.seo.madeForKids})...`);
    ytResult = await uploadVideoToYouTube({
      videoPath: rendered.videoPath,
      thumbnailPath: rendered.thumbnailPath,
      srtPath: rendered.srtPath,
      metadata: project.seo
    });
    console.log(`[CloudDaily] UPLOADED FULL 5:00 VIDEO! Watch: ${ytResult.youtubeUrl}`);
    if (ytResult.warnings?.length) {
      console.warn('[CloudDaily] Upload notes:', ytResult.warnings.join(' | '));
    }

    // Automatic Viral Traffic Funnel: Upload NATIVE 9:16 Vertical 3D Rigged Short (or fallback slice) linking to the full 5-min episode!
    if (autoUploadShort) {
      try {
        let shortVideoPath = rendered.nativeShortResult?.shortVideoPath || null;
        let shortSrtPath = rendered.nativeShortResult?.shortSrtPath || null;
        let shortMetadata = null;

        if (shortVideoPath && fs.existsSync(shortVideoPath)) {
          const cleanChannel = (project.brand?.channelName || 'ViraToon').replace(/[^a-zA-Z0-9]/g, '');
          const baseTitle = String(project.title || 'Funny 3D Cartoon').trim();
          const hookText = project.shortsHook || project.seo?.thumbnailHeadline || 'WAIT FOR THE ENDING!!';
          shortMetadata = {
            title: `${baseTitle.slice(0, 62)} 😱 #Shorts`.slice(0, 96),
            description: `${hookText} 😂\n\n🎬 WATCH THE FULL 5-MINUTE EPISODE HERE:\n👉 ${ytResult.youtubeUrl}\n\nEnjoy more original animated adventures from ${project.brand?.channelName || 'ViraToon'}.\n\n#Shorts #3DAnimation #FunnyCartoon #AnimatedShort #${cleanChannel}`,
            tags: [
              'shorts',
              'funny 3d cartoon',
              '3d animation short',
              'animated comedy',
              'funny animal cartoon',
              cleanChannel.toLowerCase(),
              ...(project.seo?.tags || []).slice(0, 6)
            ],
            categoryId: '1',
            language: 'en',
            madeForKids: true,
            privacyStatus: project.seo?.privacyStatus || 'public'
          };
          console.log(`[CloudDaily] Native 9:16 3D Rigged Short ready (${rendered.nativeShortResult.sizeMb} MB, ${rendered.nativeShortResult.clipDuration}s). Uploading to YouTube Shorts...`);
        } else {
          console.log('[CloudDaily] Building a 9:16 story teaser for the full episode...');
          const shortPack = await generateViralShortTeaser({
            masterVideoPath: rendered.videoPath,
            cleanShots: rendered.cleanShots || [],
            mixedAudioPath: rendered.mixedAudioPath || '',
            masterSrtPath: rendered.srtPath || '',
            project,
            workDir: rendered.renderDir,
            fullVideoUrl: ytResult.youtubeUrl,
            totalDurationSec: durationSeconds
          });
          shortVideoPath = shortPack.shortVideoPath;
          shortSrtPath = shortPack.shortSrtPath || null;
          shortMetadata = shortPack.shortMetadata;
        }

        shortYtResult = await uploadVideoToYouTube({
          videoPath: shortVideoPath,
          thumbnailPath: null,
          srtPath: shortSrtPath,
          metadata: shortMetadata
        });
        console.log(`[CloudDaily] UPLOADED VIRAL YOUTUBE SHORT! Watch: ${shortYtResult.youtubeUrl}`);
      } catch (shortErr) {
        console.warn('[CloudDaily] Short teaser note (non-fatal):', shortErr.message);
      }
    }
  } else {
    console.warn('[CloudDaily] YouTube secrets not configured yet — skipped direct upload.');
  }

  // Record to cloud-history.json so tomorrow NEVER repeats this episode!
  history.entries.unshift({
    id: `cloud_${Date.now()}`,
    createdAt: new Date().toISOString(),
    topicId: project.topicId,
    title: project.title,
    niche: project.niche,
    artStyle: project.artStyle,
    plotArchetype: project.plotArchetype,
    leadCharacter: project.scenes[1]?.leadCharacter || 'kiki-bunny',
    sideCharacter: project.scenes[1]?.sideCharacter || 'milo-fox',
    musicMood: project.musicMood,
    musicSeed: project.musicSeed,
    scriptSource,
    sizeMb: rendered.sizeMb,
    youtubeVideoId: ytResult?.videoId || null,
    youtubeUrl: ytResult?.youtubeUrl || null,
    shortYoutubeVideoId: shortYtResult?.videoId || null,
    shortYoutubeUrl: shortYtResult?.youtubeUrl || null
  });
  history.entries = history.entries.slice(0, 500);
  saveCloudHistory(history);

  // Write nice summary for GitHub Actions dashboard
  if (process.env.GITHUB_STEP_SUMMARY) {
    const summaryMd = [
      `## 🎬 ToonForge Daily Cartoon Production Report`,
      `- **Channel:** ${channelName}`,
      `- **Title:** ${project.seo.title}`,
      `- **Script Engine:** ${scriptSource}`,
      `- **Audience Mode:** ${project.seo.madeForKids ? 'Made for Kids' : 'Family All-Ages Comedy (Full RPM + Comments + Bell)'}`,
      `- **Visual & Audio:** ${rendered.usedEngine}`,
      `- **File Size:** ${rendered.sizeMb} MB`,
      ytResult
        ? `- **Full 5-Min Video:** ${ytResult.youtubeUrl}\n- **YouTube Studio:** ${ytResult.studioUrl}`
        : `- **YouTube Upload:** Skipped (configure YouTube Secrets in GitHub Repo Settings)`,
      shortYtResult ? `- **Viral 9:16 Short Teaser:** ${shortYtResult.youtubeUrl}` : ''
    ]
      .filter(Boolean)
      .join('\n');
    fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY, summaryMd + '\n');
  }
}

main().catch((err) => {
  console.error('[CloudDaily] FATAL:', err);
  process.exit(1);
});
