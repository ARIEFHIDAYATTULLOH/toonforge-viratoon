import {
  ArtStyleId,
  CharacterId,
  MusicMood,
  Scene,
  StoryNiche,
  VideoProject
} from '../types';
import { generateYouTubeSEO } from './seoGenerator';

export interface StoryTemplate {
  id: string;
  niche: StoryNiche;
  label: string;
  title: string;
  subtitle: string;
  episodeTag: string;
  artStyle: ArtStyleId;
  musicMood: MusicMood;
  lead: CharacterId;
  side: CharacterId;
  scenes: Omit<Scene, 'id'>[];
}

export const STORY_TEMPLATES: StoryTemplate[] = [
  // EPISODE 1: 100% ONE COHESIVE STORY — Sunny Meadow Park + Bibi & Milo + The Runaway Soccer Ball!
  {
    id: 'bibi-runaway-soccer-ball',
    niche: 'bedtime-adventure',
    label: '1-Story Pixar 3D: Soccer Park (5:00)',
    title: 'Bibi the Bunny and the Runaway Soccer Ball',
    subtitle: 'One Funny 5-Minute Story in Sunny Meadow Park',
    episodeTag: 'BIBI’S ADVENTURE • EP. 01',
    artStyle: 'pixar-3d-glossy',
    musicMood: 'whimsical-marimba',
    lead: 'kiki-bunny',
    side: 'milo-fox',
    scenes: [
      {
        type: 'intro',
        chapterTitle: 'Intro',
        duration: 12,
        background: 'sunny-meadow-park',
        camera: 'zoom-in',
        transition: 'cross-fade',
        action: 'play-ball',
        leadCharacter: 'kiki-bunny',
        sideCharacter: 'milo-fox',
        speakingCharacter: 'lead',
        leadEmotion: 'happy',
        sideEmotion: 'excited',
        leadPose: 'wave',
        sidePose: 'wave',
        narration:
          'Hi friends, welcome back to WonderCraft Toons! Today in Sunny Meadow Park, Bibi the Bunny and her best friend Milo are playing with their favorite orange soccer ball.',
        prop: 'none',
        sfxCue: 'fanfare',
        aiImageUrl: '/outputs/_demo/bibi_soccer_pixar.webp',
        aiVideoUrl: '/outputs/_demo/bibi_soccer_wan22.mp4'
      },
      {
        type: 'story',
        chapterTitle: 'The Big Super Kick',
        duration: 30,
        background: 'sunny-meadow-park',
        camera: 'pan-right',
        transition: 'cross-fade',
        action: 'play-ball',
        leadCharacter: 'kiki-bunny',
        sideCharacter: 'milo-fox',
        speakingCharacter: 'lead',
        leadEmotion: 'excited',
        sideEmotion: 'happy',
        leadPose: 'walk',
        sidePose: 'jump',
        narration:
          'It was a bright, warm afternoon in Sunny Meadow Park. Bibi adjusted her round glasses, smiled at Milo, and said, Watch my brand new super kick! She tapped the orange soccer ball with her foot, and it bounced much higher than she ever expected.',
        calloutBadge: 'SUPER KICK!',
        prop: 'none',
        sfxCue: 'boing',
        aiImageUrl: '/outputs/_demo/bibi_soccer_pixar.webp',
        aiVideoUrl: '/outputs/_demo/bibi_soccer_wan22.mp4'
      },
      {
        type: 'story',
        chapterTitle: 'The Ball Bounces Away',
        duration: 30,
        background: 'sunny-meadow-park',
        camera: 'pan-right',
        transition: 'cross-fade',
        action: 'chase-giggle',
        leadCharacter: 'kiki-bunny',
        sideCharacter: 'milo-fox',
        speakingCharacter: 'side',
        leadEmotion: 'surprised',
        sideEmotion: 'laughing',
        leadPose: 'walk',
        sidePose: 'walk',
        narration:
          'Whoa, look at it go! Milo laughed as the bouncy orange soccer ball hopped right over a patch of white daisies, bounced off a wooden park bench, and rolled playfully down the grassy hill. Wait for us, silly ball! Bibi giggled as they ran after it.',
        calloutBadge: 'CHASE IT!',
        prop: 'none',
        sfxCue: 'slide-whistle'
      },
      {
        type: 'story',
        chapterTitle: 'The Giggling Puddle Splash',
        duration: 30,
        background: 'sunny-meadow-park',
        camera: 'zoom-in',
        transition: 'cross-fade',
        action: 'chase-giggle',
        leadCharacter: 'kiki-bunny',
        sideCharacter: 'milo-fox',
        speakingCharacter: 'lead',
        leadEmotion: 'laughing',
        sideEmotion: 'silly',
        leadPose: 'jump',
        sidePose: 'celebrate',
        narration:
          'Milo zoomed ahead and leaped to catch the ball, but right beside the path sat a shiny little rain puddle. Splash! Milo landed gently on his bottom with tiny water droplets sparkling on his nose. Both friends burst out laughing together.',
        calloutBadge: 'SPLASH!',
        prop: 'none',
        sfxCue: 'splat'
      },
      {
        type: 'story',
        chapterTitle: 'Bouncing Into the Oak Tree',
        duration: 30,
        background: 'sunny-meadow-park',
        camera: 'zoom-out',
        transition: 'cross-fade',
        action: 'play-ball',
        leadCharacter: 'kiki-bunny',
        sideCharacter: 'milo-fox',
        speakingCharacter: 'side',
        leadEmotion: 'curious',
        sideEmotion: 'surprised',
        leadPose: 'point',
        sidePose: 'point',
        narration:
          'Before they could catch their breath, the runaway soccer ball bounced off a mossy rock and landed snug on a leafy branch of the big oak tree in the middle of the park. Oh no, Milo said, scratching his ear. It is way too high for us to reach!',
        calloutBadge: 'UP HIGH!',
        prop: 'none',
        sfxCue: 'boing'
      },
      {
        type: 'story',
        chapterTitle: 'A Silly Jumping Plan',
        duration: 30,
        background: 'sunny-meadow-park',
        camera: 'pan-left',
        transition: 'cross-fade',
        action: 'play-ball',
        leadCharacter: 'kiki-bunny',
        sideCharacter: 'milo-fox',
        speakingCharacter: 'lead',
        leadEmotion: 'silly',
        sideEmotion: 'laughing',
        leadPose: 'jump',
        sidePose: 'jump',
        narration:
          'First, Bibi tried her biggest bunny hop while Milo cheered her on, but her floppy ears still came up just a little short. Next, Milo tried doing a funny spinning jump, and ended up tumbling softly into a pile of clover leaves with a big giggle.',
        calloutBadge: 'NICE TRY!',
        prop: 'none',
        sfxCue: 'giggle'
      },
      {
        type: 'story',
        chapterTitle: 'A Friendly Park Helper',
        duration: 32,
        background: 'sunny-meadow-park',
        camera: 'zoom-in',
        transition: 'cross-fade',
        action: 'play-ball',
        leadCharacter: 'kiki-bunny',
        sideCharacter: 'milo-fox',
        speakingCharacter: 'lead',
        leadEmotion: 'happy',
        sideEmotion: 'excited',
        leadPose: 'wave',
        sidePose: 'wave',
        narration:
          'Just then, a friendly little squirrel peeked out from the oak tree leaves and chattered happily at the bright orange ball. Bibi smiled politely and waved up at the tree. Excuse me, little squirrel, could you please roll our soccer ball back down?',
        calloutBadge: 'SAY PLEASE!',
        prop: 'none',
        sfxCue: 'sparkle'
      },
      {
        type: 'story',
        chapterTitle: 'The Funny Trick Shot',
        duration: 32,
        background: 'sunny-meadow-park',
        camera: 'dramatic-push',
        transition: 'cross-fade',
        action: 'play-ball',
        leadCharacter: 'kiki-bunny',
        sideCharacter: 'milo-fox',
        speakingCharacter: 'side',
        leadEmotion: 'laughing',
        sideEmotion: 'laughing',
        leadPose: 'celebrate',
        sidePose: 'jump',
        narration:
          'The cheerful squirrel gave the orange ball a gentle nudge. Down it tumbled, bounced lightly off Bibi’s fluffy ear, hopped right over Milo’s head, and rolled straight between two park backpacks like the funniest trick-shot goal ever scored!',
        calloutBadge: 'GOAL!!',
        prop: 'none',
        sfxCue: 'fanfare'
      },
      {
        type: 'story',
        chapterTitle: 'Teamwork and Sharing',
        duration: 30,
        background: 'sunny-meadow-park',
        camera: 'pan-right',
        transition: 'cross-fade',
        action: 'play-ball',
        leadCharacter: 'kiki-bunny',
        sideCharacter: 'milo-fox',
        speakingCharacter: 'lead',
        leadEmotion: 'warm',
        sideEmotion: 'happy',
        leadPose: 'celebrate',
        sidePose: 'wave',
        narration:
          'Hooray! Bibi and Milo cheered and invited their new squirrel friend to join the game. Together on the sunny grass, they passed the orange ball gently back and forth, laughing with every single kick. Asking nicely and playing together made the afternoon twice as fun!',
        calloutBadge: 'TEAMWORK!',
        prop: 'none',
        sfxCue: 'chime'
      },
      {
        type: 'story',
        chapterTitle: 'A Friendly Goodbye',
        duration: 22,
        background: 'sunny-meadow-park',
        camera: 'static',
        transition: 'cross-fade',
        action: 'play-ball',
        leadCharacter: 'kiki-bunny',
        sideCharacter: 'milo-fox',
        speakingCharacter: 'lead',
        leadEmotion: 'happy',
        sideEmotion: 'happy',
        leadPose: 'wave',
        sidePose: 'wave',
        narration:
          'What a funny afternoon in Sunny Meadow Park! Bibi, Milo, and their squirrel friend rolled the orange ball beneath the oak tree, already planning their next game.',
        calloutBadge: 'SO FUN!',
        prop: 'none',
        sfxCue: 'pop'
      },
      {
        type: 'outro',
        chapterTitle: 'See You Next Time',
        duration: 22,
        background: 'sunny-meadow-park',
        camera: 'zoom-out',
        transition: 'cross-fade',
        action: 'dance-party',
        leadCharacter: 'kiki-bunny',
        sideCharacter: 'milo-fox',
        speakingCharacter: 'lead',
        leadEmotion: 'happy',
        sideEmotion: 'excited',
        leadPose: 'celebrate',
        sidePose: 'wave',
        narration:
          'Thanks for playing with us today on WonderCraft Toons! The friends waved beneath the oak tree as the afternoon breeze carried their laughter across the meadow. See you next time, friends!',
        prop: 'none',
        sfxCue: 'fanfare'
      }
    ]
  },

  // EPISODE 2: 100% ONE COHESIVE STORY — Deep Ocean Reef + Bibi & Ollie + The Giggling Pearl!
  {
    id: 'bibi-underwater-pearl',
    niche: 'cozy-mystery',
    label: '1-Story Pixar 3D: Ocean Reef (5:00)',
    title: 'Bibi the Bunny and the Giggling Ocean Pearl',
    subtitle: 'One Magical 5-Minute Underwater Story With Ollie Octopus',
    episodeTag: 'BIBI’S ADVENTURE • EP. 02',
    artStyle: 'pixar-3d-glossy',
    musicMood: 'cozy-adventure',
    lead: 'kiki-bunny',
    side: 'ollie-octopus',
    scenes: [
      {
        type: 'intro',
        chapterTitle: 'Intro',
        duration: 12,
        background: 'deep-ocean',
        camera: 'zoom-in',
        transition: 'cross-fade',
        action: 'swim-ocean',
        leadCharacter: 'kiki-bunny',
        sideCharacter: 'ollie-octopus',
        speakingCharacter: 'lead',
        leadEmotion: 'happy',
        sideEmotion: 'excited',
        leadPose: 'wave',
        sidePose: 'wave',
        narration:
          'Hello friends! Today Bibi the Bunny is swimming under the sparkling turquoise sea with her cheerful friend Ollie the Purple Octopus.',
        prop: 'none',
        sfxCue: 'fanfare'
      },
      {
        type: 'story',
        chapterTitle: 'A Sparkling Trail of Bubbles',
        duration: 38,
        background: 'deep-ocean',
        camera: 'pan-right',
        transition: 'cross-fade',
        action: 'swim-ocean',
        leadCharacter: 'kiki-bunny',
        sideCharacter: 'ollie-octopus',
        speakingCharacter: 'lead',
        leadEmotion: 'curious',
        sideEmotion: 'excited',
        leadPose: 'wave',
        sidePose: 'celebrate',
        narration:
          'Down among the bright pink corals, Bibi noticed a tiny trail of shimmering golden bubbles floating out from behind a giant seashell. Look, Ollie! she whispered happily. Where are those glowing bubbles coming from?',
        calloutBadge: 'BUBBLES!',
        prop: 'none',
        sfxCue: 'sparkle'
      },
      {
        type: 'story',
        chapterTitle: 'Swimming Past Friendly Fish',
        duration: 38,
        background: 'deep-ocean',
        camera: 'pan-left',
        transition: 'cross-fade',
        action: 'swim-ocean',
        leadCharacter: 'kiki-bunny',
        sideCharacter: 'ollie-octopus',
        speakingCharacter: 'side',
        leadEmotion: 'happy',
        sideEmotion: 'laughing',
        leadPose: 'walk',
        sidePose: 'wave',
        narration:
          'Ollie wiggled all eight purple tentacles and swam ahead with a joyful giggle. Follow me, Bibi! A school of bright yellow and orange tropical fish swam right beside them, pointing their little fins toward the swaying green kelp forest.',
        calloutBadge: 'TROPICAL FISH!',
        prop: 'none',
        sfxCue: 'giggle'
      },
      {
        type: 'story',
        chapterTitle: 'The Ticklish Seaweed Arch',
        duration: 38,
        background: 'deep-ocean',
        camera: 'zoom-in',
        transition: 'cross-fade',
        action: 'swim-ocean',
        leadCharacter: 'kiki-bunny',
        sideCharacter: 'ollie-octopus',
        speakingCharacter: 'lead',
        leadEmotion: 'laughing',
        sideEmotion: 'silly',
        leadPose: 'jump',
        sidePose: 'celebrate',
        narration:
          'As they glided gently through the tall green kelp, a soft frond tickled Ollie’s round purple tummy. Ollie laughed so hard he spun in a funny underwater somersault and blew five giant heart-shaped bubbles into the water!',
        calloutBadge: 'TICKLISH!',
        prop: 'none',
        sfxCue: 'boing'
      },
      {
        type: 'story',
        chapterTitle: 'The Shy Baby Clam',
        duration: 40,
        background: 'deep-ocean',
        camera: 'zoom-out',
        transition: 'cross-fade',
        action: 'swim-ocean',
        leadCharacter: 'kiki-bunny',
        sideCharacter: 'ollie-octopus',
        speakingCharacter: 'side',
        leadEmotion: 'surprised',
        sideEmotion: 'happy',
        leadPose: 'point',
        sidePose: 'wave',
        narration:
          'Right beyond the kelp arch sat a cozy pink seashell rocking gently from side to side. Inside was a tiny baby clam who had the hiccups—and every time it hiccupped, a shiny golden bubble floated out past its glowing pearl!',
        calloutBadge: 'SURPRISE!',
        prop: 'none',
        sfxCue: 'pop'
      },
      {
        type: 'story',
        chapterTitle: 'Helping a New Ocean Friend',
        duration: 40,
        background: 'deep-ocean',
        camera: 'pan-right',
        transition: 'cross-fade',
        action: 'swim-ocean',
        leadCharacter: 'kiki-bunny',
        sideCharacter: 'ollie-octopus',
        speakingCharacter: 'lead',
        leadEmotion: 'warm',
        sideEmotion: 'laughing',
        leadPose: 'wave',
        sidePose: 'celebrate',
        narration:
          'Bibi smiled kindly and did a funny bunny wiggle while Ollie juggled three tiny sea pebbles. The baby clam laughed so joyfully that its hiccups stopped right away, and the whole coral reef lit up with warm turquoise sunshine!',
        calloutBadge: 'NEW FRIEND!',
        prop: 'none',
        sfxCue: 'chime'
      },
      {
        type: 'story',
        chapterTitle: 'Underwater Celebration',
        duration: 36,
        background: 'deep-ocean',
        camera: 'zoom-in',
        transition: 'cross-fade',
        action: 'swim-ocean',
        leadCharacter: 'kiki-bunny',
        sideCharacter: 'ollie-octopus',
        speakingCharacter: 'lead',
        leadEmotion: 'happy',
        sideEmotion: 'happy',
        leadPose: 'celebrate',
        sidePose: 'wave',
        narration:
          'Bibi, Ollie, the colorful fish, and their new baby clam friend swam in a happy circle together. Helping a shy friend smile is the brightest treasure anywhere in the ocean!',
        calloutBadge: 'OCEAN TREASURE!',
        prop: 'none',
        sfxCue: 'sparkle'
      },
      {
        type: 'story',
        chapterTitle: 'A Gentle Farewell',
        duration: 36,
        background: 'deep-ocean',
        camera: 'static',
        transition: 'cross-fade',
        action: 'swim-ocean',
        leadCharacter: 'kiki-bunny',
        sideCharacter: 'ollie-octopus',
        speakingCharacter: 'side',
        leadEmotion: 'happy',
        sideEmotion: 'excited',
        leadPose: 'wave',
        sidePose: 'wave',
        narration:
          'The baby clam tucked its glowing pearl safely inside the shell. Ollie and Bibi waved goodbye as the reef shimmered peacefully around them. The new friends had learned that kindness makes every corner of the ocean brighter.',
        calloutBadge: 'SEA FRIENDS!',
        prop: 'none',
        sfxCue: 'pop'
      },
      {
        type: 'outro',
        chapterTitle: 'A Happy Farewell',
        duration: 22,
        background: 'deep-ocean',
        camera: 'zoom-out',
        transition: 'cross-fade',
        action: 'swim-ocean',
        leadCharacter: 'kiki-bunny',
        sideCharacter: 'ollie-octopus',
        speakingCharacter: 'lead',
        leadEmotion: 'happy',
        sideEmotion: 'excited',
        leadPose: 'celebrate',
        sidePose: 'wave',
        narration:
          'Thanks for swimming with Bibi and Ollie today! The reef glowed softly as their new friends swam home. Another ocean adventure will begin soon. Bye-bye, little friends!',
        prop: 'none',
        sfxCue: 'fanfare'
      }
    ]
  },

  // EPISODE 3: 100% ONE COHESIVE STORY — Sunny Pastel Kitchen + Bibi & Bram + Giant Pancake Morning!
  {
    id: 'bibi-pancake-kitchen',
    niche: 'life-philosophy',
    label: '1-Story Pixar 3D: Sunny Kitchen (5:00)',
    title: 'Bibi the Bunny’s Giant Fluffy Pancake Morning',
    subtitle: 'One Cozy & Funny 5-Minute Breakfast Story With Bram Bear',
    episodeTag: 'BIBI’S ADVENTURE • EP. 03',
    artStyle: 'pixar-3d-glossy',
    musicMood: 'whimsical-marimba',
    lead: 'kiki-bunny',
    side: 'bram-bear',
    scenes: [
      {
        type: 'intro',
        chapterTitle: 'Intro',
        duration: 12,
        background: 'pastel-kitchen',
        camera: 'zoom-in',
        transition: 'cross-fade',
        action: 'pancake-bounce',
        leadCharacter: 'kiki-bunny',
        sideCharacter: 'bram-bear',
        speakingCharacter: 'lead',
        leadEmotion: 'happy',
        sideEmotion: 'warm',
        leadPose: 'wave',
        sidePose: 'wave',
        narration:
          'Good morning, friends! Today in the sunny pastel kitchen, Bibi the Bunny and Bram Bear are trying to bake the fluffiest breakfast pancake ever.',
        prop: 'none',
        sfxCue: 'fanfare'
      },
      {
        type: 'story',
        chapterTitle: 'Mixing the Batter',
        duration: 44,
        background: 'pastel-kitchen',
        camera: 'pan-right',
        transition: 'cross-fade',
        action: 'pancake-bounce',
        leadCharacter: 'kiki-bunny',
        sideCharacter: 'bram-bear',
        speakingCharacter: 'lead',
        leadEmotion: 'excited',
        sideEmotion: 'happy',
        leadPose: 'talk',
        sidePose: 'wave',
        narration:
          'Sunlight poured through the kitchen window as Bibi measured flour, milk, and sweet berries into a big blue bowl. Bram Bear smiled warmly and handed her the wooden spoon. Just one small scoop of baking powder, Bibi! he reminded her gently.',
        calloutBadge: 'MIX IT UP!',
        prop: 'none',
        sfxCue: 'pop'
      },
      {
        type: 'story',
        chapterTitle: 'A Funny Extra Scoop',
        duration: 46,
        background: 'pastel-kitchen',
        camera: 'zoom-in',
        transition: 'cross-fade',
        action: 'pancake-bounce',
        leadCharacter: 'kiki-bunny',
        sideCharacter: 'bram-bear',
        speakingCharacter: 'side',
        leadEmotion: 'silly',
        sideEmotion: 'surprised',
        leadPose: 'jump',
        sidePose: 'point',
        narration:
          'While Bibi reached for the strawberries, a tiny sneeze tickled her bunny nose. Achoo! Her spoon accidentally tipped two extra scoops of fluffy baking powder right into the bowl, and the pancake began puffing up bigger and rounder in the pan!',
        calloutBadge: 'SO FLUFFY!',
        prop: 'none',
        sfxCue: 'boing'
      },
      {
        type: 'story',
        chapterTitle: 'The Big Pancake Flip',
        duration: 46,
        background: 'pastel-kitchen',
        camera: 'zoom-out',
        transition: 'cross-fade',
        action: 'pancake-bounce',
        leadCharacter: 'kiki-bunny',
        sideCharacter: 'bram-bear',
        speakingCharacter: 'lead',
        leadEmotion: 'laughing',
        sideEmotion: 'laughing',
        leadPose: 'celebrate',
        sidePose: 'jump',
        narration:
          'Ready for the big flip? Bibi counted one, two, three, and tossed the golden pancake into the air. Up it soared like a smiling golden sun, spun twice past the sunlit window, and landed softly right back on the plate with a cheerful bounce!',
        calloutBadge: 'GREAT CATCH!',
        prop: 'none',
        sfxCue: 'slide-whistle'
      },
      {
        type: 'story',
        chapterTitle: 'Decorating With Fruit',
        duration: 46,
        background: 'pastel-kitchen',
        camera: 'pan-left',
        transition: 'cross-fade',
        action: 'pancake-bounce',
        leadCharacter: 'kiki-bunny',
        sideCharacter: 'bram-bear',
        speakingCharacter: 'side',
        leadEmotion: 'happy',
        sideEmotion: 'warm',
        leadPose: 'point',
        sidePose: 'talk',
        narration:
          'Bram Bear chuckled and brought out shiny red strawberries, juicy blueberries, and crisp banana slices. Together they arranged the colorful fruit into a giant smiling bear face right on top of the warm golden pancake.',
        calloutBadge: 'YUMMY FRUIT!',
        prop: 'none',
        sfxCue: 'sparkle'
      },
      {
        type: 'story',
        chapterTitle: 'Sharing a Warm Breakfast',
        duration: 46,
        background: 'pastel-kitchen',
        camera: 'zoom-in',
        transition: 'cross-fade',
        action: 'dance-party',
        leadCharacter: 'kiki-bunny',
        sideCharacter: 'bram-bear',
        speakingCharacter: 'lead',
        leadEmotion: 'warm',
        sideEmotion: 'happy',
        leadPose: 'celebrate',
        sidePose: 'wave',
        narration:
          'The pancake was so gigantic that Bibi and Bram invited all their neighbors over to share warm slices at the sunny table. Even a little baking sneeze can turn into the happiest breakfast when you cook with patience and share with friends!',
        calloutBadge: 'SHARE WITH FRIENDS!',
        prop: 'none',
        sfxCue: 'chime'
      },
      {
        type: 'story',
        chapterTitle: 'A Sweet Ending',
        duration: 38,
        background: 'pastel-kitchen',
        camera: 'static',
        transition: 'cross-fade',
        action: 'pancake-bounce',
        leadCharacter: 'kiki-bunny',
        sideCharacter: 'bram-bear',
        speakingCharacter: 'lead',
        leadEmotion: 'happy',
        sideEmotion: 'warm',
        leadPose: 'wave',
        sidePose: 'wave',
        narration:
          'Bibi and Bram placed the last plate in the sink. The kitchen smelled of warm berries, and the friends smiled at the giant pancake they had made together. Working as a team made even the biggest breakfast feel easy.',
        calloutBadge: 'HEALTHY YUM!',
        prop: 'none',
        sfxCue: 'pop'
      },
      {
        type: 'outro',
        chapterTitle: 'A Happy Farewell',
        duration: 22,
        background: 'pastel-kitchen',
        camera: 'zoom-out',
        transition: 'cross-fade',
        action: 'dance-party',
        leadCharacter: 'kiki-bunny',
        sideCharacter: 'bram-bear',
        speakingCharacter: 'lead',
        leadEmotion: 'happy',
        sideEmotion: 'excited',
        leadPose: 'celebrate',
        sidePose: 'wave',
        narration:
          'Thanks for baking with Bibi and Bram Bear today! They packed away the mixing bowl and saved one last pancake for tomorrow. See you soon!',
        prop: 'none',
        sfxCue: 'fanfare'
      }
    ]
  }
];

export function calibrateToExactDuration(scenes: Scene[], targetSeconds = 300): Scene[] {
  if (scenes.length === 0) return scenes;
  const intros = scenes.filter((s) => s.type === 'intro');
  const outros = scenes.filter((s) => s.type === 'outro');
  const storyScenes = scenes.filter((s) => s.type === 'story');

  const introDurs = new Map<string, number>();
  intros.forEach((s) => {
    introDurs.set(s.id, Math.max(4, Math.min(18, Math.round(s.duration))));
  });
  const outroDurs = new Map<string, number>();
  outros.forEach((s) => {
    outroDurs.set(s.id, Math.max(12, Math.min(25, Math.round(s.duration))));
  });

  const totalIntroDur = Array.from(introDurs.values()).reduce((a, b) => a + b, 0);
  const totalOutroDur = Array.from(outroDurs.values()).reduce((a, b) => a + b, 0);
  const remaining = Math.max(30, targetSeconds - totalIntroDur - totalOutroDur);

  const rawStoryTotal = storyScenes.reduce((acc, s) => acc + Math.max(5, s.duration), 0);
  let assigned = 0;

  const scaledStory = storyScenes.map((s, idx) => {
    if (idx === storyScenes.length - 1) {
      return { ...s, duration: Math.max(8, remaining - assigned) };
    }
    const scaled = Math.max(10, Math.round((Math.max(5, s.duration) / rawStoryTotal) * remaining));
    assigned += scaled;
    return { ...s, duration: scaled };
  });

  return scenes.map((s) => {
    if (s.type === 'intro') return { ...s, duration: introDurs.get(s.id) ?? 6 };
    if (s.type === 'outro') return { ...s, duration: outroDurs.get(s.id) ?? 18 };
    return scaledStory.find((x) => x.id === s.id) || s;
  });
}

export function buildProjectFromTemplate(
  template: StoryTemplate,
  channelName = 'WonderCraft Toons'
): VideoProject {
  const scenes: Scene[] = calibrateToExactDuration(
    template.scenes.map((s, idx) => ({ ...s, id: `scene-${idx + 1}` })),
    300
  );

  const project: VideoProject = {
    id: `proj-${Date.now()}`,
    title: template.title,
    subtitle: template.subtitle,
    episodeTag: template.episodeTag,
    niche: template.niche,
    artStyle: template.artStyle,
    musicMood: template.musicMood,
    voicePreset: 'duet-dynamic',
    targetDuration: 300,
    brand: {
      channelName,
      tagline: 'Funny 5-Min Kids Cartoons',
      logoDataUrl: null,
      logoBadgeIcon: 'fox',
      logoAccentColor: '#FF6B6B',
      logoSize: 1.0,
      logoOpacity: 0.94,
      showSubtitles: true,
      outroHeadline: 'See You Next Time!',
      outroSubline: 'A new original adventure is waiting around the corner.'
    },
    scenes,
    seo: {
      title: '',
      altTitles: [],
      description: '',
      hashtags: [],
      tags: [],
      categoryId: '1',
      categoryLabel: 'Film & Animation',
      language: 'en',
      madeForKids: true,
      privacyStatus: 'private',
      pinnedComment: '',
      thumbnailHeadline: '',
      thumbnailSubtext: ''
    }
  };

  project.seo = generateYouTubeSEO(project);
  return project;
}
