import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { MsEdgeTTS, OUTPUT_FORMAT } from 'msedge-tts';

// 100% NATURAL, STUDIO-CLEAN Microsoft Edge Neural Voices — ZERO robotic pitch warping or echo!
// Natural child & warm storyteller voices sound genuinely human and expressive for kids.
const NATURAL_VOICE_MAP = {
  'kiki-bunny': {
    voice: 'en-US-AnaNeural', // Genuine natural young child voice (warm, cheerful, lifelike!)
    pitch: '+0Hz',
    rate: '-2%'
  },
  'ollie-octopus': {
    voice: 'en-GB-MaisieNeural', // Genuine natural British child voice (cute, expressive!)
    pitch: '+0Hz',
    rate: '+0%'
  },
  'milo-fox': {
    voice: 'en-US-AriaNeural', // Warm, lively, expressive friendly voice
    pitch: '+2Hz',
    rate: '+0%'
  },
  'pip-robot': {
    voice: 'en-US-ChristopherNeural', // Clear, friendly animated buddy voice
    pitch: '+2Hz',
    rate: '+0%'
  },
  'luna-owl': {
    voice: 'en-GB-SoniaNeural', // Warm, gentle British storyteller voice
    pitch: '+0Hz',
    rate: '-2%'
  },
  'bram-bear': {
    voice: 'en-GB-RyanNeural', // Warm, kind, gentle big-bear storytelling voice
    pitch: '-2Hz',
    rate: '-3%'
  },
  'zuzu-cat': {
    voice: 'en-US-JennyNeural', // Warm, cheerful, natural kids storyteller voice
    pitch: '+1Hz',
    rate: '+0%'
  },
  'sprout-prof': {
    voice: 'en-AU-WilliamNeural', // Friendly, cheerful Australian narrator voice
    pitch: '+0Hz',
    rate: '-2%'
  },
  narrator: {
    voice: 'en-US-JennyNeural', // Studio-grade warm Disney/YouTube Kids storyteller
    pitch: '+0Hz',
    rate: '-2%'
  }
};

// Clean spoken text so Neural TTS reads naturally with warm intonation (never spells out ALL-CAPS or robotic dashes!)
function cleanForNaturalSpeech(rawText) {
  return String(rawText || '')
    .replace(/\[(NARRATOR|LEAD|SIDE|HOST|KID|FRIEND)\]\s*:?\s*/gi, '')
    .replace(/\b([A-Z]{3,})\b/g, (word) => word[0] + word.slice(1).toLowerCase())
    .replace(/—/g, ', ')
    .replace(/!{2,}/g, '!')
    .replace(/\?{2,}/g, '?')
    .replace(/\s+/g, ' ')
    .trim();
}

// Parse multi-character script lines like "[NARRATOR] ... [LEAD] ... [SIDE] ..." so characters genuinely converse!
function parseDialogueSegments(rawText, scene, voicePreset, sceneIndex) {
  const raw = String(rawText || '').trim();
  const tagRegex = /\[(NARRATOR|LEAD|SIDE)\]\s*:?\s*/gi;
  const matches = [...raw.matchAll(tagRegex)];

  const resolveVoiceKey = (role) => {
    if (role === 'LEAD') return scene.leadCharacter || 'kiki-bunny';
    if (role === 'SIDE') return scene.sideCharacter || 'ollie-octopus';
    return 'narrator';
  };

  if (matches.length > 0 && voicePreset === 'duet-dynamic') {
    const segments = [];
    for (let m = 0; m < matches.length; m++) {
      const role = matches[m][1].toUpperCase();
      const start = matches[m].index + matches[m][0].length;
      const end = m + 1 < matches.length ? matches[m + 1].index : raw.length;
      const lineText = cleanForNaturalSpeech(raw.slice(start, end));
      if (lineText.length >= 2) {
        segments.push({ speakerKey: resolveVoiceKey(role), text: lineText });
      }
    }
    if (segments.length > 0) return segments;
  }

  // Fallback single-speaker resolution when narration has no inline [LEAD]/[SIDE] speaker cues
  const cleanText = cleanForNaturalSpeech(raw);
  if (!cleanText) return [];

  let speakerKey = 'narrator';
  if (voicePreset === 'duet-dynamic') {
    if (scene.speakingCharacter === 'lead') speakerKey = scene.leadCharacter;
    else if (scene.speakingCharacter === 'side' && scene.sideCharacter) speakerKey = scene.sideCharacter;
    else speakerKey = 'narrator';
  } else if (voicePreset === 'uk-cinematic') {
    speakerKey = sceneIndex % 2 === 0 ? 'ollie-octopus' : 'luna-owl';
  } else if (voicePreset === 'us-storyteller') {
    speakerKey = sceneIndex % 2 === 0 ? 'kiki-bunny' : 'narrator';
  }
  return [{ speakerKey, text: cleanText }];
}

function runProcess(cmd, args, timeoutMs = 45000) {
  return new Promise((resolve, reject) => {
    const child = spawn(cmd, args, { windowsHide: true });
    let stderr = '';
    const timer = setTimeout(() => {
      child.kill();
      reject(new Error(`${cmd} timed out`));
    }, timeoutMs);

    child.stderr.on('data', (d) => {
      stderr += d.toString();
    });
    child.on('error', (err) => {
      clearTimeout(timer);
      reject(err);
    });
    child.on('close', (code) => {
      clearTimeout(timer);
      if (code === 0) resolve();
      else reject(new Error(`${cmd} exited ${code}: ${stderr.slice(-400)}`));
    });
  });
}

async function synthesizeEdgeTts(text, voiceCfg, outMp3Path) {
  const tts = new MsEdgeTTS();
  await tts.setMetadata(voiceCfg.voice, OUTPUT_FORMAT.AUDIO_24KHZ_48KBITRATE_MONO_MP3);
  const { audioStream } = tts.toStream(text, {
    pitch: voiceCfg.pitch,
    rate: voiceCfg.rate
  });

  await new Promise((resolve, reject) => {
    const ws = fs.createWriteStream(outMp3Path);
    audioStream.pipe(ws);
    audioStream.on('error', reject);
    ws.on('error', reject);
    ws.on('finish', resolve);
  });
}

async function synthesizeWindowsOfflineTts(text, outWavPath) {
  const safeText = text.replace(/'/g, "''").replace(/[\r\n]+/g, ' ');
  const psScript = `
Add-Type -AssemblyName System.Speech
$synth = New-Object System.Speech.Synthesis.SpeechSynthesizer
$synth.Rate = 0
$synth.SetOutputToWaveFile('${outWavPath.replace(/'/g, "''")}')
$synth.Speak('${safeText}')
$synth.Dispose()
`;
  await runProcess('powershell', ['-NoProfile', '-Command', psScript], 30000);
}

async function convertAndFitClip(inputPath, outputWavPath, targetDurationSec) {
  // Clean broadcast-grade mastering ONLY: remove low rumble, 0.35s natural lead-in, exact duration, warm broadcast loudness!
  const filterChain = [
    'highpass=f=75',
    'adelay=350|350',
    'apad',
    `atrim=0:${targetDurationSec.toFixed(3)}`,
    'loudnorm=I=-16:TP=-1.5:LRA=11'
  ].join(',');

  await runProcess('ffmpeg', [
    '-y',
    '-i',
    inputPath,
    '-af',
    filterChain,
    '-ar',
    '44100',
    '-ac',
    '2',
    outputWavPath
  ]);
}

async function createSilenceWav(outputWavPath, durationSec) {
  await runProcess('ffmpeg', [
    '-y',
    '-f',
    'lavfi',
    '-i',
    'anullsrc=r=44100:cl=stereo',
    '-t',
    durationSec.toFixed(3),
    outputWavPath
  ]);
}

export async function generateFullVoiceoverTrack({
  scenes,
  workDir,
  voicePreset = 'duet-dynamic',
  onProgress
}) {
  const voiceDir = path.join(workDir, 'voices');
  fs.mkdirSync(voiceDir, { recursive: true });

  const fittedClips = [];
  let edgeSuccessCount = 0;

  for (let i = 0; i < scenes.length; i++) {
    const scene = scenes[i];
    const fittedPath = path.join(voiceDir, `scene_${String(i).padStart(3, '0')}.wav`);
    const segments = parseDialogueSegments(scene.narration || '', scene, voicePreset, i);

    onProgress?.({
      stage: 'tts',
      percent: Math.round(((i + 0.5) / scenes.length) * 100),
      message: `Generating multi-voice English acting (${i + 1}/${scenes.length}): ${scene.chapterTitle}`
    });

    if (segments.length === 0) {
      await createSilenceWav(fittedPath, scene.duration);
      fittedClips.push(fittedPath);
      continue;
    }

    const lineWavs = [];
    for (let s = 0; s < segments.length; s++) {
      const seg = segments[s];
      const voiceCfg = NATURAL_VOICE_MAP[seg.speakerKey] || NATURAL_VOICE_MAP.narrator;
      const rawMp3 = path.join(voiceDir, `raw_${i}_${s}.mp3`);
      const rawWav = path.join(voiceDir, `raw_${i}_${s}.wav`);
      const normWav = path.join(voiceDir, `line_${i}_${s}.wav`);

      let synthesized = null;
      try {
        await synthesizeEdgeTts(seg.text, voiceCfg, rawMp3);
        if (fs.existsSync(rawMp3) && fs.statSync(rawMp3).size > 400) {
          synthesized = rawMp3;
          edgeSuccessCount++;
        }
      } catch {
        try {
          await synthesizeWindowsOfflineTts(seg.text, rawWav);
          if (fs.existsSync(rawWav) && fs.statSync(rawWav).size > 400) {
            synthesized = rawWav;
          }
        } catch {
          synthesized = null;
        }
      }

      if (synthesized) {
        // Convert each character line cleanly to 44.1kHz stereo WAV with a 0.18s natural conversational pause after it
        await runProcess('ffmpeg', [
          '-y',
          '-i',
          synthesized,
          '-af',
          'highpass=f=75,apad=pad_dur=0.18',
          '-ar',
          '44100',
          '-ac',
          '2',
          normWav
        ]);
        lineWavs.push(normWav);
      }
    }

    if (lineWavs.length === 1) {
      await convertAndFitClip(lineWavs[0], fittedPath, scene.duration);
    } else if (lineWavs.length > 1) {
      const lineConcatPath = path.join(voiceDir, `lines_${i}.txt`);
      const mergedRawWav = path.join(voiceDir, `merged_${i}.wav`);
      fs.writeFileSync(
        lineConcatPath,
        lineWavs.map((p) => `file '${path.basename(p)}'`).join('\n')
      );
      await runProcess('ffmpeg', [
        '-y',
        '-f',
        'concat',
        '-safe',
        '0',
        '-i',
        lineConcatPath,
        '-ar',
        '44100',
        '-ac',
        '2',
        mergedRawWav
      ]);
      await convertAndFitClip(mergedRawWav, fittedPath, scene.duration);
    } else {
      await createSilenceWav(fittedPath, scene.duration);
    }

    fittedClips.push(fittedPath);
  }

  const concatListPath = path.join(voiceDir, 'concat.txt');
  fs.writeFileSync(
    concatListPath,
    fittedClips.map((p) => `file '${path.basename(p)}'`).join('\n')
  );

  const masterVoicePath = path.join(workDir, 'voiceover_master.wav');
  await runProcess('ffmpeg', [
    '-y',
    '-f',
    'concat',
    '-safe',
    '0',
    '-i',
    concatListPath,
    '-ar',
    '44100',
    '-ac',
    '2',
    masterVoicePath
  ]);

  const usedEngine =
    edgeSuccessCount > 0
      ? 'Microsoft Edge Natural Kids & Storyteller Voices (Clean Studio Audio)'
      : 'Windows Offline Natural Voice (Fallback)';

  return { masterVoicePath, usedEngine };
}

export async function mixVoiceAndMusic({ voiceWavPath, musicWavPath, outputWavPath, totalDurationSec }) {
  // Natural studio balance: crystal-clear voice, soft musical bed smoothly ducked underneath!
  await runProcess('ffmpeg', [
    '-y',
    '-i',
    voiceWavPath,
    '-i',
    musicWavPath,
    '-filter_complex',
    '[0:a]asplit=2[vo_sc][vo_mix];[1:a]volume=0.28[bg];[bg][vo_sc]sidechaincompress=threshold=0.035:ratio=4.5:attack=25:release=320[bg_duck];[vo_mix][bg_duck]amix=inputs=2:duration=first:dropout_transition=2,alimiter=limit=0.95[out]',
    '-map',
    '[out]',
    '-t',
    totalDurationSec.toFixed(3),
    '-ar',
    '44100',
    '-ac',
    '2',
    outputWavPath
  ]);

  return outputWavPath;
}
