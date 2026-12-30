import {
  ArtStyleId,
  BackgroundId,
  BrandConfig,
  CameraMove,
  CharacterId,
  MusicMood,
  PlotArchetype,
  PropType,
  Scene,
  SfxCue,
  StoryNiche,
  TransitionType,
  VideoProject
} from '../types';
import { calibrateToExactDuration } from './storyGenerator';
import { generateYouTubeSEO } from './seoGenerator';

export interface ViralTopicItem {
  id: string;
  niche: StoryNiche;
  title: string;
  hookFact: string;
  keySecret: string;
  twistDetail: string;
  takeaway: string;
}

// 60 HILARIOUS, SILLY, GIGGLY KIDS CARTOON EPISODES FOR INTERNATIONAL AUDIENCES!
export const VIRAL_TOPIC_BANK: ViralTopicItem[] = [
  // === SILLY INVENTIONS & LAB GIGGLES (12) ===
  {
    id: 'kids-pancake-trampoline',
    niche: 'science-fable',
    title: 'The Great Giant Pancake Trampoline Disaster!',
    hookFact: 'Pip accidentally poured ten giant jugs of super-bouncy bubble syrup into Milo’s pancake batter—and the pancake grew bigger than a school bus!',
    keySecret: 'Every time anyone poked the giant golden pancake with a fork, it went BOING and launched berries and whipped cream straight into the clouds!',
    twistDetail: 'Soon the whole neighborhood lined up in pajamas to bounce across the syrup trampoline—and caught falling strawberries right in their mouths!',
    takeaway: 'Even the silliest kitchen oopsie can turn into the bounciest party ever when you laugh together!'
  },
  {
    id: 'kids-rainbow-hiccups',
    niche: 'science-fable',
    title: 'Pip the Robot Learns How to Hiccup Rainbows!',
    hookFact: 'After sipping fizzy blueberry-sparkle soda, Pip started going HIC-BOING every three seconds—and tiny glowing rainbows popped out of his antenna!',
    keySecret: 'Milo tried jumping out shouting BOO, standing upside down on his ears, and wiggling his nose, which only made Pip hiccup polka-dot bubbles too!',
    twistDetail: 'The floating rainbow bubbles lifted Inspector Bear’s grumpy hat right off his head and gave everybody goofy sparkly hairstyles!',
    takeaway: 'A silly case of the giggles is the fastest way to brighten up everyone’s day!'
  },
  {
    id: 'kids-ice-cream-tower',
    niche: 'science-fable',
    title: 'The 100-Scoop Wobbly Ice Cream Tower Challenge!',
    hookFact: 'Zuzu and Pip tried to stack one hundred scoops of strawberry, mint, and banana-swirl ice cream all the way up to the treehouse window!',
    keySecret: 'At scoop ninety-nine, a tiny sneeze from a butterfly made the entire tower wobble like giant purple jelly—WIBBLE WOBBLE SPLAT!',
    twistDetail: 'Instead of making a sad mess, they zoomed down the melting ice cream slide on giant waffle cones into a pool of sprinkles!',
    takeaway: 'When your giant plan goes splat, grab a spoon and share the giggles with your friends!'
  },
  {
    id: 'kids-tickle-vacuum',
    niche: 'science-fable',
    title: 'Zuzu vs. The Unstoppable Tickle-Monster Vacuum!',
    hookFact: 'Professor Sprout built a helpful feather-duster vacuum to tidy up messy bedrooms—except he accidentally turned the dial to MEGA TICKLE MODE!',
    keySecret: 'Zooming around like a hyperactive puppy, the vacuum chased Milo’s fuzzy tail and tickled Inspector Bear’s tummy until he rolled across the rug laughing!',
    twistDetail: 'The only way to turn off the tickle vacuum was to give it a giant group hug—which made it purr like a sleepy kitten and neatly fold every sock!',
    takeaway: 'Cleaning up your room is ten times faster when you turn it into a silly giggle game!'
  },
  {
    id: 'kids-sideways-gravity',
    niche: 'science-fable',
    title: 'The Silly Day Gravity Turned Sideways at Playground Park!',
    hookFact: 'Pip pressed the big shiny polka-dot button on his Anti-Gravity Yo-Yo—WHOOSH! Suddenly everyone’s shoes stuck sideways on the tree trunks!',
    keySecret: 'Swings swung in giant loops, picnic sandwiches floated like tiny UFOs, and ducks paddled upside down through floating puddles of giggles!',
    twistDetail: 'To flip gravity back to normal, Milo and Zuzu had to do the wackiest synchronized chicken-dance mid-air while catching flying donuts!',
    takeaway: 'Seeing the world upside down for five minutes reminds you how fun imagination can be!'
  },
  {
    id: 'kids-giant-bubble-bus',
    niche: 'science-fable',
    title: 'The Unpoppable Soap Bubble That Carried Us to the Clouds!',
    hookFact: 'Milo mixed super-stretchy gumdrop soap into his bubble wand, blew one huge puff, and trapped himself and Pip inside a bouncy rainbow bubble!',
    keySecret: 'Up, up, up they floated past startled pigeons and fluffy sheep-shaped clouds while Pip played kazoo music to steer like a silly spaceship!',
    twistDetail: 'When a giggling cloud tickled the bubble with a sunbeam, they parachuted gently back down into a giant pile of fluffy pillows—POOF!',
    takeaway: 'Big imagination can take you all the way to the clouds without ever leaving your backyard!'
  },
  {
    id: 'kids-talking-shoes',
    niche: 'science-fable',
    title: 'The Runaway Sneakers That Would Not Stop Dancing!',
    hookFact: 'Milo put on a pair of shiny disco sneakers Professor Sprout invented—and before he could tie the laces, his feet burst into a nonstop salsa boogie!',
    keySecret: 'He moonwalked past the bakery, tap-danced over park benches, and accidentally started a hilarious conga line of twenty giggling squirrels!',
    twistDetail: 'Turns out the sneakers only paused when everyone sang a silly lullaby together—and then the shoes gave a tiny polite bow!',
    takeaway: 'Sometimes when life gets a little wiggly, the best thing to do is dance along and laugh!'
  },
  {
    id: 'kids-spaghetti-slide',
    niche: 'science-fable',
    title: 'The Great Spaghetti Slip-and-Slide Championship!',
    hookFact: 'Pip’s Super-Noodle-Maker 3000 went haywire and spun a half-mile noodle ribbon right down Whisper Woods hill—SLURP AND ZOOM!',
    keySecret: 'Giant bouncy meatballs rolled along like bowling balls while Milo surfed on a garlic-bread skateboard dodging flying clouds of parmesan cheese!',
    twistDetail: 'At the bottom of the hill waited a gigantic picnic table where every woodland friend cheered and enjoyed the tastiest noodle feast ever!',
    takeaway: 'Teamwork and a good sense of humor turn any wacky disaster into a yummy celebration!'
  },
  {
    id: 'kids-sneeze-disco-moon',
    niche: 'science-fable',
    title: 'Milo’s Giant Sneeze That Turned the Moon Into a Disco Ball!',
    hookFact: 'One tiny dandelion tickled Milo’s nose—AH-AH-ACHOOOO! His cartoon sneeze blew sparkly glitter dust all the way up to the sleepy Moon!',
    keySecret: 'Suddenly the Moon put on funky sunglasses, spun around flashing neon colors, and started playing bouncy marimba beats across the whole forest!',
    twistDetail: 'Owls did the robot dance, frogs formed a hip-hop choir, and nobody wanted bedtime until the Moon yawned and tucked itself behind a cloud blanket!',
    takeaway: 'Always cover your sneeze—unless you want to start the funniest midnight dance party in the galaxy!'
  },
  {
    id: 'kids-jelly-castle',
    niche: 'science-fable',
    title: 'Living Inside a Giant Wobbly Strawberry Jelly Castle!',
    hookFact: 'What happens if your whole treehouse turns into giant bouncy raspberry-and-lime wiggly jelly? BOING-WOBBLE-SPLASH!',
    keySecret: 'Every chair bounced you to the ceiling, doors went SQUISH-POP when you knocked, and Pip got his brass hat stuck in the wobbly chandelier!',
    twistDetail: 'Milo and Zuzu built a giant spoon catapult to launch Pip safely into a soft marshmallow pit while everybody cheered!',
    takeaway: 'Playing together with giggles is way better than worrying about getting a little sticky!'
  },
  {
    id: 'kids-shrink-ray-cookies',
    niche: 'science-fable',
    title: 'Oops! We Shrunk Smaller Than a Chocolate Chip Cookie!',
    hookFact: 'Pip accidentally aimed his Pocket Shrink-Ray backwards—ZAP! Suddenly Milo and Zuzu were tinier than a gummy bear on the kitchen table!',
    keySecret: 'A single pancake looked like a golden mountain, a teacup became a bubbly swimming pool, and a sleepy housecat looked like a fluffy giant dragon!',
    twistDetail: 'They rode a toy paper airplane straight to the Grow-Back button and popped back to full size just in time for cookie snack time!',
    takeaway: 'Even when you feel super tiny, big courage and a clever best friend can solve any giant adventure!'
  },
  {
    id: 'kids-weather-umbrella',
    niche: 'science-fable',
    title: 'The Silly Umbrella That Rained Popcorn and Marshmallows!',
    hookFact: 'Instead of keeping raindrops away, Professor Sprout’s upside-down magic umbrella started popping warm buttery popcorn right out of the sky—POP POP POP!',
    keySecret: 'First came cheesy popcorn snowdrifts, then bouncing pink marshmallows, and then a giggle-storm of gummy worms wiggling down the slides!',
    twistDetail: 'All the forest animals grabbed giant bowls and threw the coziest outdoor movie night under the stars!',
    takeaway: 'Sharing your surprises with friends makes every single day taste sweeter!'
  },

  // === FUNNY KIDS MYSTERIES & GOOFY DETECTIVES (12) ===
  {
    id: 'kids-runaway-socks',
    niche: 'cozy-mystery',
    title: 'Why Inspector Bear’s Polka-Dot Socks Ran Away to the Circus!',
    hookFact: 'Inspector Bram Bear woke up with cold tickly toes—his favorite red polka-dot socks had vanished, leaving behind tiny glitter footprints and a squeaky clown nose!',
    keySecret: 'Following the giggling trail through Harbor Town, they spotted two fuzzy socks juggling juggling-balls and bouncing on a mini tightrope!',
    twistDetail: 'Turns out two mischievous baby squirrels had borrowed the socks as cozy sleeping bags and accidentally joined the backyard circus parade!',
    takeaway: 'Never jump to grumpy conclusions—sometimes a missing sock is just having a silly adventure!'
  },
  {
    id: 'kids-giggle-monster',
    niche: 'cozy-mystery',
    title: 'The Spooky-Silly Giggle Monster Under the Treehouse!',
    hookFact: 'Every afternoon at snack time, strange rustling noises and squeaky "HEHEHE-SNORT!" giggles echoed from beneath the treehouse porch!',
    keySecret: 'Milo wore a shiny saucepan helmet and Pip brought a flashlight—only to find a trail of half-eaten banana peels and rubber duckies!',
    twistDetail: 'The "scary monster" turned out to be a tiny ticklish baby octopus wearing a snorkel who just wanted to play hide-and-seek!',
    takeaway: 'Most things that sound spooky at first are actually super friendly once you say hello!'
  },
  {
    id: 'kids-missing-giggles',
    niche: 'cozy-mystery',
    title: 'Who Stole All the Squeaks From the Rubber Duckies?',
    hookFact: 'At bath-time beach, a hundred yellow rubber duckies suddenly went MOO and BEEP instead of SQUEAK—sending Inspector Bear into total detective shock!',
    keySecret: 'Using his giant magnifying glass, Bram discovered tiny brass kazoo whistles tucked playfully inside every ducky’s beak!',
    twistDetail: 'Pip the Robot had been rehearsing a surprise barnyard symphony for Zuzu’s birthday party—and everybody burst into belly laughs!',
    takeaway: 'Silly surprises from best friends are the best kind of mysteries to solve!'
  },
  {
    id: 'kids-carrot-bandit',
    niche: 'cozy-mystery',
    title: 'The Mystery of the Disappearing Giant Birthday Cake!',
    hookFact: 'One minute the triple-decker rainbow sprinkle cake was on the picnic table—the next minute, POOF! Only a frosting moustache smudge remained!',
    keySecret: 'Clues led past a suspiciously sticky frog, a whistling squirrel, and a trail of rainbow sprinkles zigzagging toward the treehouse!',
    twistDetail: 'Bram caught the "cake thief" red-handed: it was Milo and Zuzu secretly adding sparkler candles and a giant marshmallow crown for Bram’s own surprise party!',
    takeaway: 'Best friends always find the sweetest ways to make you smile!'
  },
  {
    id: 'kids-mismatched-hats',
    niche: 'cozy-mystery',
    title: 'The Day Everybody in Town Woke Up Wearing the Wrong Hat!',
    hookFact: 'Inspector Bear had a giant pineapple hat, Luna Owl wore a shiny pirate bandana, and Pip the Robot had a fluffy bunny-ear beanie stuck on his antenna!',
    keySecret: 'A playful gust of swirling tornado-tickle wind had scooped up every hat in town and played musical chairs across the rooftops!',
    twistDetail: 'Before trading their hats back, the whole town hosted the wackiest Silly Hat Fashion Show on the harbor boardwalk!',
    takeaway: 'Looking a little goofy together is the quickest way to make new friends!'
  },
  {
    id: 'kids-boing-bushes',
    niche: 'cozy-mystery',
    title: 'Why Every Bush in Whisper Woods Started Going BOING!',
    hookFact: 'Whenever Zuzu tried to tip-toe through the park, the bushes bounced three feet into the air shouting BOING-WHEEE!',
    keySecret: 'Peeking behind the leaves, they spotted a dozen tiny kangaroos wearing springy pogo-stick sneakers practicing for the Jungle Jump Olympics!',
    twistDetail: 'Milo and Pip joined the jumping team and invented the famous Double-Backflip Giggle Hop!',
    takeaway: 'Trying something silly and new is twice as fun when you cheer each other on!'
  },
  {
    id: 'kids-invisible-paint',
    niche: 'cozy-mystery',
    title: 'Oops! Bram Bear Painted His Own Tail Invisible!',
    hookFact: 'Inspector Bear leaned against Professor Sprout’s brand-new Clear-As-Air Silly Paint—and suddenly his fuzzy tail vanished like a magic trick!',
    keySecret: 'Every time Bram tried to find it, he spun in dizzy circles chasing his own invisible wagging shadow—WHOOSH-BONK!',
    twistDetail: 'A quick splash of bubbly blueberry bath-foam turned his tail bright polka-dot pink and made him the star of the playground!',
    takeaway: 'Laughing at your own silly mistakes makes them disappear right away!'
  },
  {
    id: 'kids-squeaky-footprints',
    niche: 'cozy-mystery',
    title: 'The Mystery of the Squeaky Clown-Shoe Footprints!',
    hookFact: 'SQUEAK-HONK, SQUEAK-HONK! Giant neon-green shoe prints marched right up the lighthouse stairs and disappeared into a pile of balloons!',
    keySecret: 'Following the squeaks, Luna and Milo discovered a shy baby elephant trying on giant bouncy circus slippers so he could learn ballet!',
    twistDetail: 'Together they choreographed the funniest Swan-Lake Elephant Twirl and gave him a standing ovation!',
    takeaway: 'Anyone can dance and shine—no matter how big or squeaky their shoes are!'
  },
  {
    id: 'kids-ticklish-cactus',
    niche: 'cozy-mystery',
    title: 'The Desert Cactus That Only Bloomed When You Told a Joke!',
    hookFact: 'Out in the Golden Dunes, a grumpy-looking cactus refused to open its glowing rainbow flower—no matter how much water Professor Sprout poured!',
    keySecret: 'When Milo accidentally tripped over his shoelace and went SPLAT into a soft sand pile, the cactus shook with laughter and popped open two blossoms!',
    twistDetail: 'The whole crew took turns telling hilarious knock-knock jokes until the entire desert bloomed into a glowing flower carnival!',
    takeaway: 'A good laugh is like sunshine—it helps everything around you bloom!'
  },
  {
    id: 'kids-sleepwalking-toast',
    niche: 'cozy-mystery',
    title: 'The Case of the Flying Buttered Toast Armada!',
    hookFact: 'Every morning at 8:00 AM, crisp slices of jam-covered toast popped out of Pip’s super-toaster and zoomed around the room like tiny airplanes!',
    keySecret: 'Pip had accidentally upgraded the toaster springs with rocket-trampoline coils—PING-ZOOM-SPLAT!',
    twistDetail: 'Milo grabbed two big plates like baseball mitts and turned breakfast into the world’s funniest Catch-the-Toast Championship!',
    takeaway: 'Creative teamwork can catch even the wildest flying breakfast!'
  },
  {
    id: 'kids-parrot-prankster',
    niche: 'cozy-mystery',
    title: 'The Silly Pirate Parrot Who Imitated Everybody’s Voice!',
    hookFact: 'Someone kept shouting "FREE ICE CREAM FOR ALL!" from the harbor rooftops—making everyone run in goofy zigzags!',
    keySecret: 'Inspector Bear followed the mischievous squawks and found a brightly feathered parrot wearing tiny sunglasses sitting on the weathervane!',
    twistDetail: 'Instead of getting mad, they made the parrot the official comedy announcer for the village talent show!',
    takeaway: 'Turning a silly prank into joyful fun makes everyone a winner!'
  },
  {
    id: 'kids-jellybean-treasure',
    niche: 'cozy-mystery',
    title: 'The Treasure Map Drawn in Melted Chocolate!',
    hookFact: 'Zuzu found a crispy waffle-paper treasure map smelling deliciously like cocoa and leading straight to "X Marks the Giggle Spot"!',
    keySecret: 'Every clue required doing something hilarious: hopping like a frog past three mushrooms, humming like a bumblebee, and high-fiving a friendly turtle!',
    twistDetail: 'At the X spot waited a glowing piñata stuffed with rainbow jellybeans, stickers, and a note saying "The real treasure is playing together!"',
    takeaway: 'Every adventure is a treasure hunt when you explore with your best buddies!'
  },

  // === FUNNY ANIMAL & DINO COMEDY (12) ===
  {
    id: 'kids-scared-dino-bubbles',
    niche: 'hidden-history',
    title: 'The Giant T-Rex Who Was Afraid of Tiny Soap Bubbles!',
    hookFact: 'Meet Barnaby the giant green T-Rex—he had the loudest ROAR in Dinosaur Valley, yet one tiny floating soap bubble made him jump onto a tree branch shouting EEK!',
    keySecret: 'Because his arms were super short and wiggly, he thought shiny bubbles were ticklish flying eyeballs coming to poke his nose!',
    twistDetail: 'Milo showed Barnaby how to pop bubbles with his tail—POP POP POP! Soon Barnaby became the happiest Bubble-Popping Champion in prehistoric history!',
    takeaway: 'Trying something new with a kind friend turns scary surprises into super fun games!'
  },
  {
    id: 'kids-penguin-surfing',
    niche: 'hidden-history',
    title: 'The Clumsy Penguin Who Invented Belly-Flop Surfing!',
    hookFact: 'Little Puddles the Penguin could never stand upright on a surfboard—every single time he tried, he went WHOOPS-SPLASH right onto his chubby tummy!',
    keySecret: 'One sunny afternoon, his super-slick tuxedo belly slid across a sparkling wave faster than any dolphin!',
    twistDetail: 'Soon every penguin on Iceberg Beach joined the Belly-Flop Surf Club—sliding through rainbow ocean sprays with huge grins!',
    takeaway: 'Your funniest quirk might actually be your coolest hidden talent!'
  },
  {
    id: 'kids-owl-pillow-surfing',
    niche: 'hidden-history',
    title: 'Luna the Owl Forgets How to Sleep and Invents Pillow Surfing!',
    hookFact: 'Owls are supposed to nap all daytime—except Luna drank one sip of sparkly apple-fizz juice and got the daytime wiggles!',
    keySecret: 'She stacked ten fluffy cloud pillows down the observatory stairs and zoomed down shouting WHEEE-HOOT-HOOT!',
    twistDetail: 'After twenty hilarious pillow-slides with Milo, Luna let out the biggest cozy cartoon yawn and floated right off to dreamland!',
    takeaway: 'Play hard, giggle loud, and then enjoy the coziest nap in the world!'
  },
  {
    id: 'kids-frog-opera',
    niche: 'hidden-history',
    title: 'The Tiny Frog Who Wanted to Sing Opera Like a Giant Whale!',
    hookFact: 'Ribbit the tree frog puffed up his cheeks as big as a balloon—RIBBIIIIT-LA-LA-LA!—and accidentally bounced himself across the lily pads like a ping-pong ball!',
    keySecret: 'Every time he hit a high note, all the fireflies lit up like disco spotlights and the crickets started beatboxing!',
    twistDetail: 'Together they formed the Swamp Pop-Stars and put on the funniest concert under the full moon!',
    takeaway: 'Sing with your whole heart—no matter how tiny your voice starts out!'
  },
  {
    id: 'kids-squirrel-acorn-rocket',
    niche: 'hidden-history',
    title: 'The Cheeky Squirrel Who Built an Acorn-Powered Rocket Scooter!',
    hookFact: 'Nutty the Squirrel was tired of climbing tall oak trees, so he taped two fizzy soda bottles to his roller skates—FIZZ-WHOOSH-BOING!',
    keySecret: 'He zoomed past Milo’s ears leaving a trail of spinning leaves, rainbow bubbles, and giggling acorns!',
    twistDetail: 'With Pip’s help adding a soft parachute umbrella, Nutty nailed the world’s funniest gentle landing right into a hammock!',
    takeaway: 'Big ideas are awesome—just remember to add a safety helmet and a friendly co-pilot!'
  },
  {
    id: 'kids-octopus-juggling',
    niche: 'hidden-history',
    title: 'Ollie the Octopus Tries to Play Eight Instruments at Once!',
    hookFact: 'With eight wiggly arms, Ollie thought he could play drums, trumpet, maracas, violin, and kazoo all at the exact same second—BONK-TOOT-CLASH!',
    keySecret: 'His arms got tangled into a giant purple pretzel knot while the fish giggled so hard they blew heart-shaped bubbles!',
    twistDetail: 'Once he invited Milo and Zuzu to join his band instead of doing everything alone, they played the grooviest underwater jam ever!',
    takeaway: 'Music and playtime are always way better when you share the stage with friends!'
  },
  {
    id: 'kids-elephant-hide-seek',
    niche: 'hidden-history',
    title: 'The Giant Elephant Who Tried to Hide Behind a Tiny Daisy!',
    hookFact: 'During Jungle Hide-and-Seek, Ellie the Elephant squeezed behind a skinny daisy flower—leaving her giant pink ears and wiggling trunk sticking out everywhere!',
    keySecret: 'Milo pretended not to see her and said "Hmm, I wonder why this tiny flower just sneezed AH-CHOO!"—making Ellie giggle so hard she tumbled into the clover!',
    twistDetail: 'Then Ellie painted herself with goofy mud polka-dots and hid right next to a boulder—fooling everybody and winning the Golden Giggle Trophy!',
    takeaway: 'Playing fair and laughing together matters way more than winning!'
  },
  {
    id: 'kids-turtle-turbo-skates',
    niche: 'hidden-history',
    title: 'Turbo the Slow Turtle Gets Shiny Roller Skates!',
    hookFact: 'Everyone teased Turbo for taking ten minutes to cross a puddle—until Zuzu gifted him shiny light-up disco roller skates!',
    keySecret: 'WHOOSH! Turbo zoomed past the rabbits, did a spin-around-the-tree loop, and accidentally became the fastest delivery turtle in the forest!',
    twistDetail: 'Even with turbo speed, Turbo always slowed down to help tiny snails cross the sunny path safely!',
    takeaway: 'Being fast is cool, but being kind is the coolest superpower of all!'
  },
  {
    id: 'kids-crab-backwards-race',
    niche: 'hidden-history',
    title: 'The Sideways-Walking Crab Who Won the Silly Obstacle Race!',
    hookFact: 'Clickety the beach crab could only scuttle sideways—CLICK-CLACK-ZIG-ZAG!—while every other contestant ran straight ahead!',
    keySecret: 'When the race reached the Crazy Wiggle-Noodle Maze, everyone tripped over their feet while Clickety sidestepped straight through like a ninja!',
    twistDetail: 'Crossing the finish line sideways in a victory dance, Clickety taught the entire beach the hilarious Crab-Shuffle!',
    takeaway: 'Being different is not a problem—it might be your secret winning move!'
  },
  {
    id: 'kids-bear-bee-boogie',
    niche: 'hidden-history',
    title: 'Inspector Bear’s Hilarious Dance-Off With the Honeybees!',
    hookFact: 'Bram Bear wanted one tiny spoonful of golden honey, so the clever bees challenged him to a silly Wiggle-Waggle Dance-Off first!',
    keySecret: 'Bram shook his fluffy tummy, twirled his detective hat, and did the funniest buzzing tip-toe ballet the forest had ever seen!',
    twistDetail: 'The bees laughed so hard they crowned Bram Honorary Bee King and gifted him a giant jar of sparkling honey!',
    takeaway: 'Asking nicely—and bringing a silly dance move—opens every door!'
  },
  {
    id: 'kids-llama-haircut',
    niche: 'hidden-history',
    title: 'The Fluffy Llama Who Got a Wild Cartoon Rainbow Haircut!',
    hookFact: 'Larry the Llama asked Zuzu for a tiny trim—SNIP-POOF!—and ended up with a giant bouncy star-shaped puffball hairdo!',
    keySecret: 'At first Larry tried hiding under a bucket, until three giggling birds mistook his fluffy hair for the comfiest cloud trampoline!',
    twistDetail: 'Soon every animal in the valley lined up for Zuzu’s Crazy Star-Puff Salon—and Larry led the parade proudly!',
    takeaway: 'Rock your own unique style with a big smile!'
  },
  {
    id: 'kids-sloth-superhero',
    niche: 'hidden-history',
    title: 'Captain Slow-Mo: The Sleepiest Superhero in Cartoon City!',
    hookFact: 'Meet Sam the Sloth—he wears a bright red cape and moves at one inch per minute... yet somehow saves the day every single time!',
    keySecret: 'When a runaway bowling ball rolled toward the ice cream cart, Sam was taking a slow stretch right in the path—BOING!—and bounced it straight into a pillow pile!',
    twistDetail: 'Sam smiled slowly and said "Youuuu... areeee... welll-comeee!" while the whole city cheered!',
    takeaway: 'You do not have to rush to be a hero—staying calm works magic!'
  },

  // === HEARTWARMING FUNNY LESSONS FOR KIDS (12) ===
  {
    id: 'kids-grumpy-cloud',
    niche: 'life-philosophy',
    title: 'How Milo Tickled the Grumpiest Thundercloud Into Giggling!',
    hookFact: 'A tiny gray thundercloud named Grumbles hovered over the playground going GRRR-POUT and sprinkling chilly drizzle on everyone’s slide!',
    keySecret: 'Milo climbed up a giant ladder of bouncy balloons and gently tickled Grumbles’ fluffy belly with a giant peacock feather!',
    twistDetail: 'Grumbles burst out laughing—HAHAHA-POOF!—and rained sparkling rainbow confetti instead of grumpy rain!',
    takeaway: 'When a friend feels grumpy, a little kindness and silliness can bring their sunshine back!'
  },
  {
    id: 'kids-sharing-mega-pizza',
    niche: 'life-philosophy',
    title: 'The Giant Cheese Pizza That Stretched Across the Whole Town!',
    hookFact: 'Milo and Pip tried to eat a gigantic super-stretchy mozzarella pizza all by themselves—STRETCH-BOING!—and got tangled like cartoon mummies in gooey cheese!',
    keySecret: 'The cheese stretched out the window, around the flagpole, and straight across the bridge while they yelled "HEEEEELP, IT’S TOO CHEESY!"',
    twistDetail: 'When all their neighbors ran over to nibble them free, they realized sharing one giant pizza with twenty friends is way more fun than eating alone!',
    takeaway: 'Sharing turns every treat into a giant party!'
  },
  {
    id: 'kids-brushing-teeth-disco',
    niche: 'life-philosophy',
    title: 'The Magical Toothbrush That Turned Bedtime Into a Foam Party!',
    hookFact: 'Little Milo hated brushing his teeth—until Pip handed him a musical disco toothbrush that played bouncy marimba beats every time he brushed in circles!',
    keySecret: 'Minty sparkle bubbles popped into tiny dancing shapes—SHINY-SQUEAKY-CLEAN!—making brushing feel like a two-minute superhero mission!',
    twistDetail: 'By the end of the song, Milo’s smile sparkled so brightly it lit up the whole treehouse like a lighthouse!',
    takeaway: 'Even boring daily chores become super fun when you add music and imagination!'
  },
  {
    id: 'kids-messy-room-monster',
    niche: 'life-philosophy',
    title: 'When Zuzu’s Messy Toy Pile Came Alive for a Silly Parade!',
    hookFact: 'Zuzu tossed her blocks, plushies, and comic books into a mountain so tall it started wobbling and marching across the floor—STOMP-SQUEAK!',
    keySecret: 'A playful teddy bear perched on top wearing Zuzu’s crown shouted "Forward march to the Toy Box Castle!"',
    twistDetail: 'Zuzu laughed and raced the toy parade into the shelves—cleaning her entire bedroom in record sixty seconds!',
    takeaway: 'Picking up your toys is super easy when you pretend it’s a superhero rescue mission!'
  },
  {
    id: 'kids-trying-veggies',
    niche: 'life-philosophy',
    title: 'The Secret Superpower Hidden Inside Crunchy Broccoli Trees!',
    hookFact: 'Milo made a super goofy "BLEH!" face at his dinner plate—until Professor Sprout showed him that broccoli florets look just like tiny enchanted forest trees!',
    keySecret: 'Pretending to be friendly giant dinosaurs munching treetops—CRUNCH-MUNCH-ROAR!—made Milo and Pip laugh through the entire bowl!',
    twistDetail: 'After one crunchy dino-chomp, Milo’s eyes lit up: "Hey, with a little cheese sauce, mini-trees are actually YUMMY!"',
    takeaway: 'Never say yuck before you give a fun new bite a brave tiny try!'
  },
  {
    id: 'kids-waiting-turn-slide',
    niche: 'life-philosophy',
    title: 'The Crazy Traffic Jam on the World’s Curviest Water Slide!',
    hookFact: 'Everyone tried jumping down the Mega Twisty Rainbow Slide at the exact same second—BONK-SPLASH-GIGGLE!—creating a hilarious pile of splashing buddies!',
    keySecret: 'Pip put on a funny whistle and glowing traffic-light hat: "Green light—GO! Red light—DO A SILLY WIGGLE!"',
    twistDetail: 'Taking turns meant everybody zoomed twice as fast and pulled off epic mid-air belly-laugh splashes!',
    takeaway: 'Taking turns keeps the fun rolling fast and fair for everyone!'
  },
  {
    id: 'kids-lost-teddy-adventure',
    niche: 'life-philosophy',
    title: 'The Grand Rescue Mission for Captain Cuddles the Teddy Bear!',
    hookFact: 'Oh no! Milo’s favorite bowtie teddy bear accidentally floated away tied to three helium birthday balloons—UP, UP, AND AWAY!',
    keySecret: 'Zuzu piloted a cardboard-box airplane while Luna Owl zoomed ahead spotting the floating bear waving past a flock of geese!',
    twistDetail: 'With a giant soft butterfly net and a bouncy trampoline catch, Captain Cuddles landed safely right back in Milo’s hug!',
    takeaway: 'True friends always stick together on every big rescue mission!'
  },
  {
    id: 'kids-patience-seed',
    niche: 'life-philosophy',
    title: 'Milo Tries to Make a Sunflower Grow in Five Seconds!',
    hookFact: 'Impatient Milo planted a sunflower seed, stared at it for three seconds, sang to it, did jumping jacks around it, and shouted "GROW ALREADY!"',
    keySecret: 'Professor Sprout giggled and showed him how tiny roots wake up underground with water, sunshine, and daily care!',
    twistDetail: 'A few sunny days later, a giant smiling sunflower popped up taller than the treehouse—and gave Milo a gentle petal high-five!',
    takeaway: 'Good things take a little patience—and watching them grow is pure magic!'
  },
  {
    id: 'kids-magic-please-word',
    niche: 'life-philosophy',
    title: 'The Silly Vending Machine That Only Accepted "Please" and "Thank You"!',
    hookFact: 'Pip built a giant glowing snack machine that dispensed cotton candy and stickers—except pushing buttons only made it go HONK-NOPE!',
    keySecret: 'Milo tried jumping on it and making funny faces, until Luna politely smiled and said "May I have a rainbow sticker, PLEASE?"—DING-SPARKLE!',
    twistDetail: 'Out popped a fountain of star stickers, confetti, and a friendly robot voice cheering "Politeness level: ONE MILLION!"',
    takeaway: 'Please and Thank You are the real magic words that open smiles everywhere!'
  },
  {
    id: 'kids-making-new-friend',
    niche: 'life-philosophy',
    title: 'The Shy Little Alien Who Only Spoke in Funny Beeps!',
    hookFact: 'A tiny polka-dot saucer landed in the sandbox and out hopped a cute jellybean-shaped alien going "BEEP-BOOP-WIGGLE-ZAP!"',
    keySecret: 'Nobody understood alien language—until Milo handed him a bouncy red ball and started playing silly catch together!',
    twistDetail: 'Turns out giggles, high-fives, and playtime sound the exact same on every planet in the universe!',
    takeaway: 'You do not need the same words to become best friends—just a big smile and a game to share!'
  },
  {
    id: 'kids-rainy-day-fort',
    niche: 'life-philosophy',
    title: 'Turning a Boring Rainy Afternoon Into Blanket-Fort Kingdom!',
    hookFact: 'SPLISH-SPLASH! Rain canceled the backyard picnic, so Milo sighed dramatically and flopped onto the couch like a deflated balloon!',
    keySecret: 'Then Zuzu yelled "BLANKET FORT TIME!"—and within five minutes they built a mega pillow palace complete with flashlight stars and cardboard drawbridges!',
    twistDetail: 'Even when the sun came back out, nobody wanted to leave the coziest, silliest Blanket Castle in history!',
    takeaway: 'Rainy days are just secret invitations to build indoor adventures!'
  },
  {
    id: 'kids-oops-sorry-hug',
    niche: 'life-philosophy',
    title: 'The Great Block-Tower Crash and the Super-Sorry Fix!',
    hookFact: 'Milo zoomed past Pip’s giant thousand-block castle on his scooter—CRASH-CLATTER-BOING!—sending rainbow blocks flying everywhere!',
    keySecret: 'At first Milo wanted to hide under a lampshade, until he took a brave breath, said "I am really sorry, Pip!", and grabbed two armloads of blocks!',
    twistDetail: 'Together they rebuilt an even COOLER mega-castle with a secret slide and a drawbridge for both of them!',
    takeaway: 'Saying sorry and helping fix a mistake makes friendship twice as strong!'
  },

  // === WHIMSICAL GIGGLY KIDS ADVENTURES (12) ===
  {
    id: 'kids-cloud-sheep-bounce',
    niche: 'bedtime-adventure',
    title: 'Bouncing Across the Sky With Fluffy Cloud Sheep!',
    hookFact: 'Up in Floating Cloud Kingdom, Milo discovered that the soft white clouds are actually giant bouncy marshmallow-sheep who love playing leapfrog!',
    keySecret: 'Every jump sent sparkles flying—BOING-WHEEE!—while Pip played happy marimba music on rainbow icicles!',
    twistDetail: 'Before sunset, the friendly cloud sheep tucked everyone into a floating rainbow hammock for the dreamiest sky-ride home!',
    takeaway: 'Imagination lets you bounce higher than the tallest rainbow!'
  },
  {
    id: 'kids-underwater-tea-party',
    niche: 'bedtime-adventure',
    title: 'The Silly Underwater Bubble-Tea Party With Dancing Starfish!',
    hookFact: 'Wearing glowing bubble-helmets, Zuzu and Sprout dove into Coral Reef Palace where polite seahorses served floating jelly-bubbles in tiny shell cups!',
    keySecret: 'Every time you tried to sip a bubble-cookie, it floated upward—making everyone do goofy underwater flips to catch their snacks!',
    twistDetail: 'Five neon starfish joined hands and spun like a glowing underwater merry-go-round!',
    takeaway: 'Every corner of the ocean is bursting with colorful surprises!'
  },
  {
    id: 'kids-candy-island-map',
    niche: 'bedtime-adventure',
    title: 'Sailing a Giant Banana Boat to Marshmallow Island!',
    hookFact: 'Setting sail in a bright yellow inflatable banana boat, Milo and Bram paddled across sparkling turquoise waves toward an island shaped like a giant cupcake!',
    keySecret: 'Playful dolphins jumped over the boat splashing rainbow water droplets while seagulls cheered like tiny sports announcers!',
    twistDetail: 'On the beach they built the world’s tallest sandcastle topped with a glowing seashell flag!',
    takeaway: 'The best voyages are full of sunshine, teamwork, and big belly laughs!'
  },
  {
    id: 'kids-magic-chalk-world',
    niche: 'bedtime-adventure',
    title: 'The Sidewalk Chalk Drawings That Popped Out Into Real Life!',
    hookFact: 'Milo drew a goofy purple puppy and a polka-dot bicycle on the sidewalk—SPARKLE-POP!—and the chalk puppy wagged its tail and leaped right off the pavement!',
    keySecret: 'Zuzu quickly drew a giant rainbow trampoline and a rocket slide, turning the whole park into a live cartoon playground!',
    twistDetail: 'Before dinner, all the chalk creatures gave happy high-fives and hopped politely back into the sketchbook for tomorrow!',
    takeaway: 'Every time you draw a picture, you bring a brand-new world to life!'
  },
  {
    id: 'kids-moon-cheese-picnic',
    niche: 'bedtime-adventure',
    title: 'Blast Off! The Silly Cardboard Rocket Picnic on the Moon!',
    hookFact: 'Three, two, one—BOING-OFF! Milo, Pip, and Zuzu hopped inside their glitter-painted cardboard rocket and zoomed straight to the bouncy low-gravity Moon!',
    keySecret: 'Every single step sent them floating in hilarious slow-motion somersaults—WHEEE-BOUNCE!—while trying to pour floating orange juice!',
    twistDetail: 'They planted a funny smiley-face flag and waved back at twinkling blue Earth before parachuting home in time for dessert!',
    takeaway: 'With a cardboard box and good friends, space is only one giant leap away!'
  },
  {
    id: 'kids-giant-kite-ride',
    niche: 'bedtime-adventure',
    title: 'Flying the World’s Silliest Dragon Kite Over Harbor Cliffs!',
    hookFact: 'Pip stitched together twenty colorful scarves to make a mega smiling dragon kite—WHOOSH!—and the breeze was so bouncy it lifted Milo’s boots right off the grass!',
    keySecret: 'Zooming safely just above the daisies, Milo waved to startled bunnies and caught a floating dandelion wish mid-air!',
    twistDetail: 'All his friends grabbed the kite tail together like a laughing rainbow train dancing in the spring breeze!',
    takeaway: 'Hold on tight to your friends and enjoy every breezy adventure!'
  },
  {
    id: 'kids-toy-train-express',
    niche: 'bedtime-adventure',
    title: 'All Aboard the Giggle-Whistle Treehouse Express Train!',
    hookFact: 'CHOO-CHOO-TOOT-TOOT! Pip connected six cozy red wagons into a winding cartoon train chugging through Whisper Woods!',
    keySecret: 'At every stop, funny animal passengers hopped aboard—a juggling raccoon, a sleepy hedgehog, and three singing frogs!',
    twistDetail: 'When the train zoomed through a waterfall mist tunnel, a giant rainbow arched right over the tracks!',
    takeaway: 'There is always room for one more smiling friend on the adventure train!'
  },
  {
    id: 'kids-snowball-bowling',
    niche: 'bedtime-adventure',
    title: 'The Great Snowman Bowling Championship of Winter Hill!',
    hookFact: 'When fluffy snow covered Whisper Woods, Milo rolled a snowball that got bigger and bigger—ROLL-BOING!—until it became a giggling giant snow-ball!',
    keySecret: 'Instead of crashing, it rolled straight down the hill knocking over ten silly pine-cone bowling pins—STRIKE!!',
    twistDetail: 'They popped a carrot nose and fuzzy scarf onto the giant snowball and celebrated with steaming mugs of marshmallow cocoa!',
    takeaway: 'Chilly days feel super warm when you play outside with friends!'
  },
  {
    id: 'kids-rainbow-paint-puddle',
    niche: 'bedtime-adventure',
    title: 'Jumping Into the Magical Rainbow Puddle That Changed Colors!',
    hookFact: 'SPLISH-SPLASH-SPARKLE! Wearing bright yellow rainboots, Zuzu hopped into a shimmering puddle that turned her boots neon pink, then starry blue, then sunshine gold!',
    keySecret: 'Every big splash sent tiny musical notes bubbling into the air like a giant outdoor xylophone!',
    twistDetail: 'Soon the whole neighborhood was splashing in rhythm, creating the happiest Rainboot Symphony ever heard!',
    takeaway: 'Grab your boots—even a tiny puddle can become a giant playground!'
  },
  {
    id: 'kids-pillow-pirates',
    niche: 'bedtime-adventure',
    title: 'Ahoy Mateys! The Sofa-Cushion Pirates of Living Room Bay!',
    hookFact: 'Captain Milo hoisted a striped bedsheet sail on the couch-ship—AHOY GIGGLES!—sailing across the blue rug ocean in search of Cookie Island!',
    keySecret: 'Watch out for Ticklish Carpet Sharks and the Giant Squeaky Octopus guarding the Ottoman Reef!',
    twistDetail: 'Sharing warm chocolate-chip treasure coins with the "sharks" turned everyone into one big happy pirate crew!',
    takeaway: 'The funniest ocean adventures happen right on your living room rug!'
  },
  {
    id: 'kids-firefly-lantern-parade',
    niche: 'bedtime-adventure',
    title: 'The Glowing Firefly Carnival in Enchanted Whisper Woods!',
    hookFact: 'As twilight sparkled purple and gold, thousands of friendly fireflies blinked on like tiny flying fairy lights welcoming Milo and Luna!',
    keySecret: 'The fireflies formed hilarious glowing shapes in the sky—a giant dancing duck, a smiling rocket, and a huge bouncing crown!',
    twistDetail: 'Milo led a cheerful kazoo parade through the glowing meadow, ending with a cozy firework burst of harmless starlight!',
    takeaway: 'Nature puts on the coolest light show every single evening!'
  },
  {
    id: 'kids-magic-music-box',
    niche: 'bedtime-adventure',
    title: 'The Silly Music Box That Made Everything Dance!',
    hookFact: 'Wind up Professor Sprout’s golden cartoon music box—TING-A-LING!—and suddenly lampshades wiggled, teacups tapped their feet, and pillows did jumping jacks!',
    keySecret: 'Milo, Pip, and Zuzu couldn’t stop giggling as the whole cozy treehouse turned into a bouncing musical cartoon!',
    twistDetail: 'When the melody slowed into a soft twinkling lullaby, every dancing pillow floated gently back onto the beds—goodnight!',
    takeaway: 'A cheerful tune can turn any ordinary day into a magical cartoon!'
  }
];

export const PLOT_ARCHETYPES: Array<{ id: PlotArchetype; name: string; vibe: string }> = [
  { id: 'wild-experiment', name: 'Wacky Invention Gone Boing!', vibe: 'Silly gadget, funny splat & giggles' },
  { id: 'mystery-whodunit', name: 'Goofy Kids Detective Clue Hunt', vibe: 'Silly clues, giggling twist & big laugh' },
  { id: 'rival-to-friends', name: 'Super Silly Comedy Contest', vibe: 'Playful race, funny slip-ups & shared win' },
  { id: 'hidden-world-expedition', name: 'Giggly Cartoon Adventure', vibe: 'Bouncy realms, funny friends & happy party' },
  { id: 'time-travel-discovery', name: 'Magic Oopsie Mix-Up!', vibe: 'Silly magic sparkle, crazy comedy & joy' },
  { id: 'mythic-fable-quest', name: 'Heartwarming Funny Kids Tale', vibe: 'Goofy laughs & sweet kid-friendly moral' }
];

const ALL_STYLES: ArtStyleId[] = [
  'pixar-3d-glossy',
  'pixar-3d-glossy',
  'storybook-gouache',
  'papercraft-clay',
  'cosmic-kurzgesagt'
];

const ALL_MOODS: MusicMood[] = [
  'whimsical-marimba',
  'cozy-adventure',
  'retro-swing',
  'cosmic-wonder',
  'lofi-cartoon'
];

const CHARACTER_PAIRS: Array<[CharacterId, CharacterId]> = [
  ['kiki-bunny', 'milo-fox'],
  ['kiki-bunny', 'ollie-octopus'],
  ['kiki-bunny', 'pip-robot'],
  ['kiki-bunny', 'zuzu-cat'],
  ['kiki-bunny', 'bram-bear'],
  ['kiki-bunny', 'luna-owl'],
  ['milo-fox', 'ollie-octopus'],
  ['bram-bear', 'zuzu-cat']
];

const ALL_BACKGROUNDS: BackgroundId[] = [
  'sunny-meadow-park',
  'pastel-kitchen',
  'deep-ocean',
  'cloud-kingdom',
  'coastal-village',
  'enchanted-forest',
  'treehouse-lab',
  'starlight-observatory'
];

const ALL_CAMERAS: CameraMove[] = ['zoom-in', 'pan-right', 'zoom-out', 'pan-left', 'dramatic-push', 'static'];
const ALL_TRANSITIONS: TransitionType[] = ['slide-pop', 'star-burst', 'iris-wipe', 'comic-slash', 'cross-fade'];
const ALL_PROPS: PropType[] = ['lantern', 'magnifying-glass', 'book', 'compass', 'crystal', 'telescope', 'coffee'];
const COMEDY_SFX: SfxCue[] = ['boing', 'giggle', 'slide-whistle', 'pop', 'honk', 'splat', 'sparkle', 'fanfare'];

function createRng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function shuffleWithRng<T>(arr: T[], rng: () => number): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export interface UniqueGenerateOptions {
  usedTopicIds?: string[];
  usedTopicTitles?: string[];
  lastArtStyle?: ArtStyleId;
  lastPlotArchetype?: PlotArchetype;
  lastLeadCharacter?: CharacterId;
  lastMusicMood?: MusicMood;
  customTopicTitle?: string;
  preferredNiche?: StoryNiche | 'any';
  forcedStyle?: ArtStyleId;
  forcedMood?: MusicMood;
  brand: BrandConfig;
  episodeNumber?: number;
  seed?: number;
}

function pickDifferent<T>(items: T[], avoid: T | undefined, rng: () => number): T {
  const filtered = avoid ? items.filter((i) => i !== avoid) : items;
  const pool = filtered.length > 0 ? filtered : items;
  return pool[Math.floor(rng() * pool.length)];
}

function buildFunnyKidsScenes(params: {
  archetype: PlotArchetype;
  topic: ViralTopicItem;
  lead: CharacterId;
  side: CharacterId;
  channelName: string;
  bgs: BackgroundId[];
  rng: () => number;
}): Scene[] {
  const { archetype, topic, lead, side, channelName, bgs, rng } = params;
  const pickCam = (idx: number): CameraMove => ALL_CAMERAS[(idx + Math.floor(rng() * 3)) % ALL_CAMERAS.length];
  const pickTr = (idx: number): TransitionType =>
    ALL_TRANSITIONS[(idx + Math.floor(rng() * 3)) % ALL_TRANSITIONS.length];
  const pickProp = (idx: number): PropType => ALL_PROPS[(idx + Math.floor(rng() * 2)) % ALL_PROPS.length];
  const pickSfx = (idx: number): SfxCue => COMEDY_SFX[(idx + Math.floor(rng() * 3)) % COMEDY_SFX.length];

  type Beat = {
    chapter: string;
    speaker: 'lead' | 'side' | 'narrator';
    leadEmo: Scene['leadEmotion'];
    sideEmo: Scene['leadEmotion'];
    leadPose: Scene['leadPose'];
    sidePose: Scene['leadPose'];
    badge: string;
    sfx: SfxCue;
    narration: string;
  };

  let beats: Beat[] = [];

  const storyBeat = (
    chapter: string,
    speaker: Beat['speaker'],
    narration: string,
    badge: string,
    sfx: SfxCue,
    leadEmo: Scene['leadEmotion'] = 'excited',
    sideEmo: Scene['leadEmotion'] = 'happy'
  ): Beat => ({
    chapter, speaker, leadEmo, sideEmo,
    leadPose: speaker === 'lead' ? 'point' : 'talk',
    sidePose: speaker === 'lead' ? 'talk' : 'point',
    badge, sfx, narration
  });

  if (archetype === 'wild-experiment') {
    beats = [
      {
        chapter: 'A Super Silly Idea!',
        speaker: 'lead',
        leadEmo: 'excited',
        sideEmo: 'silly',
        leadPose: 'jump',
        sidePose: 'wave',
        badge: 'HEHEHE!',
        sfx: 'giggle',
        narration: `Hooray! It is giggles time! Today our funny buddies had the wackiest idea ever: ${topic.title} What could possibly go wrong? Hehehe, EVERYTHING!`
      },
      {
        chapter: 'Oopsie-Daisy Moment!',
        speaker: 'side',
        leadEmo: 'surprised',
        sideEmo: 'silly',
        leadPose: 'jump',
        sidePose: 'talk',
        badge: 'BOING!!',
        sfx: 'boing',
        narration: `Uh-oh! Hold onto your hats, kids! ${topic.hookFact} Whoopsie-daisy! Look at those goofy faces—their ears went completely wiggly!`
      },
      {
        chapter: 'Wibble Wobble Chaos!',
        speaker: 'lead',
        leadEmo: 'silly',
        sideEmo: 'laughing',
        leadPose: 'walk',
        sidePose: 'celebrate',
        badge: 'WOBBLE!',
        sfx: 'slide-whistle',
        narration: `Try as they might to grab it, it bounced left, zoomed right, and tickled their noses! Boing, boing, honk! Even the squirrels stopped munching acorns just to point and giggle!`
      },
      {
        chapter: 'Silly Plan Number One!',
        speaker: 'side',
        leadEmo: 'thinking',
        sideEmo: 'excited',
        leadPose: 'point',
        sidePose: 'talk',
        badge: 'SPLAT!!',
        sfx: 'splat',
        narration: `Wait a second! Look what happened next! ${topic.keySecret} Splat! Oh my goodness, have you ever seen anything that goofy in your entire life?`
      },
      {
        chapter: 'Testing the Second Idea',
        speaker: 'lead',
        leadEmo: 'laughing',
        sideEmo: 'silly',
        leadPose: 'celebrate',
        sidePose: 'jump',
        badge: 'HAHAHA!',
        sfx: 'giggle',
        narration: `Their first test made the pancake wobble even harder. The friends tried a gentle tap, then a careful bounce, and watched closely for a pattern.`
      },
      {
        chapter: 'A Wacky Super Plan!',
        speaker: 'side',
        leadEmo: 'determined',
        sideEmo: 'excited',
        leadPose: 'point',
        sidePose: 'wave',
        badge: 'GENIUS?!',
        sfx: 'honk',
        narration: `Putting their thinking caps on upside down, our two silly heroes cooked up Plan Number Two! With three rubber duckies, one bouncy jump, and a gigantic giggle, they gave it a try!`
      },
      {
        chapter: 'The Hilarious Big Twist!',
        speaker: 'lead',
        leadEmo: 'laughing',
        sideEmo: 'laughing',
        leadPose: 'celebrate',
        sidePose: 'jump',
        badge: 'NO WAY!!',
        sfx: 'fanfare',
        narration: `Hold everything—you are NOT going to believe this hilarious twist! ${topic.twistDetail} Everybody laughed so hard their tummies jiggled like pudding!`
      },
      {
        chapter: 'Happy Belly-Laugh Party!',
        speaker: 'side',
        leadEmo: 'laughing',
        sideEmo: 'excited',
        leadPose: 'celebrate',
        sidePose: 'celebrate',
        badge: 'YAY!!',
        sfx: 'sparkle',
        narration: `High-fives all around! What started as the goofiest cartoon oopsie turned into the funniest, happiest celebration in the whole wide neighborhood!`
      },
      {
        chapter: 'Sweet Happy Lesson!',
        speaker: 'lead',
        leadEmo: 'warm',
        sideEmo: 'happy',
        leadPose: 'wave',
        sidePose: 'talk',
        badge: 'BIG SMILE!',
        sfx: 'chime',
        narration: `As the last giggles faded, the friends understood the lesson: ${topic.takeaway} They packed away their tools, proud of what they had learned together.`
      }
    ];
  } else if (archetype === 'mystery-whodunit') {
    beats = [
      {
        chapter: 'A Silly Mystery Begins!',
        speaker: 'lead',
        leadEmo: 'curious',
        sideEmo: 'silly',
        leadPose: 'point',
        sidePose: 'wave',
        badge: 'WHO DID IT?!',
        sfx: 'slide-whistle',
        narration: `Grab your silly detective hats, kids! Something super goofy just happened today in: ${topic.title} Let’s tip-toe like sneaky penguins and find out!`
      },
      {
        chapter: 'Funny Clue Number One!',
        speaker: 'side',
        leadEmo: 'surprised',
        sideEmo: 'excited',
        leadPose: 'jump',
        sidePose: 'talk',
        badge: 'CLUE #1!',
        sfx: 'pop',
        narration: `Whoa, look right there! ${topic.hookFact} Hehehe, what kind of wacky prankster leaves a clue as silly as THAT behind?`
      },
      {
        chapter: 'Tip-Toe, Honk, Boing!',
        speaker: 'lead',
        leadEmo: 'silly',
        sideEmo: 'laughing',
        leadPose: 'walk',
        sidePose: 'point',
        badge: 'HONK HONK!',
        sfx: 'honk',
        narration: `Tip-toe, tip-toe—HONK! Oops! Somebody stepped right on a squeaky rubber chicken! Both detectives jumped ten feet in the air and giggled until they got the hiccups!`
      },
      {
        chapter: 'The Goofy Discovery!',
        speaker: 'side',
        leadEmo: 'surprised',
        sideEmo: 'silly',
        leadPose: 'idle',
        sidePose: 'point',
        badge: 'LOOK THERE!',
        sfx: 'boing',
        narration: `Zooming in with the giant cartoon magnifying glass, their eyes popped wide open! ${topic.keySecret} No way! That is the funniest clue in cartoon history!`
      },
      {
        chapter: 'Comparing the Clues',
        speaker: 'lead',
        leadEmo: 'excited',
        sideEmo: 'happy',
        leadPose: 'wave',
        sidePose: 'talk',
        badge: 'YOUR GUESS!',
        sfx: 'giggle',
        narration: `The detectives compared the strange footprints with the sounds near the window. One clue did not fit, so they followed the quieter trail toward the old music box.`
      },
      {
        chapter: 'Caught Red-Handed!',
        speaker: 'side',
        leadEmo: 'laughing',
        sideEmo: 'laughing',
        leadPose: 'jump',
        sidePose: 'celebrate',
        badge: 'HAHAHA!!',
        sfx: 'splat',
        narration: `Peek-a-boo! Mystery solved—and it is SO funny! ${topic.twistDetail} Everybody burst into huge belly laughs and started doing a silly victory wiggle!`
      },
      {
        chapter: 'Silly Detective Dance!',
        speaker: 'lead',
        leadEmo: 'laughing',
        sideEmo: 'excited',
        leadPose: 'celebrate',
        sidePose: 'celebrate',
        badge: 'CASE CLOSED!',
        sfx: 'fanfare',
        narration: `Stamping a giant gold smiley star on their detective notebook, our goofy heroes cheered louder than a marching band of happy ducks!`
      },
      {
        chapter: 'Happy Moral for Kids!',
        speaker: 'side',
        leadEmo: 'warm',
        sideEmo: 'warm',
        leadPose: 'talk',
        sidePose: 'wave',
        badge: 'YAY FRIENDS!',
        sfx: 'sparkle',
        narration: `The case was closed, and the friends recorded what they had learned: ${topic.takeaway} Bram pinned the final clue into the detective notebook.`
      }
    ];
  } else if (archetype === 'rival-to-friends') {
    beats = [
      {
        chapter: 'Ready, Set, Giggle!',
        speaker: 'lead',
        leadEmo: 'excited',
        sideEmo: 'silly',
        leadPose: 'jump',
        sidePose: 'wave',
        badge: 'GAME ON!!',
        sfx: 'fanfare',
        narration: `Welcome to the wackiest, funniest cartoon challenge of the week: ${topic.title} On your marks, get set, wiggle your ears, and GO!`
      },
      {
        chapter: 'Goofy Surprise Start!',
        speaker: 'side',
        leadEmo: 'surprised',
        sideEmo: 'laughing',
        leadPose: 'point',
        sidePose: 'talk',
        badge: 'WHOA!!',
        sfx: 'boing',
        narration: `Right out of the starting gate—BOING! ${topic.hookFact} Hahaha, nobody expected the race to get THIS bouncy in the very first minute!`
      },
      {
        chapter: 'Slip, Slide & Boogie!',
        speaker: 'lead',
        leadEmo: 'silly',
        sideEmo: 'laughing',
        leadPose: 'walk',
        sidePose: 'jump',
        badge: 'SLIP SLIDE!',
        sfx: 'slide-whistle',
        narration: `Zooming left, sliding right, and doing goofy mid-air spins! One buddy tried hopping like a bunny while the other waddled like a cheerful penguin—waddle, waddle, wheee!`
      },
      {
        chapter: 'The Silly Super Obstacle!',
        speaker: 'side',
        leadEmo: 'surprised',
        sideEmo: 'silly',
        leadPose: 'jump',
        sidePose: 'point',
        badge: 'UH-OH!!',
        sfx: 'splat',
        narration: `Then—SPLAT-BOING! Look what popped up right in the middle of the playground! ${topic.keySecret} Trying to get past it alone only made both of them spin like dizzy tops!`
      },
      {
        chapter: 'Teamwork Makes Us Giggle!',
        speaker: 'lead',
        leadEmo: 'happy',
        sideEmo: 'excited',
        leadPose: 'celebrate',
        sidePose: 'wave',
        badge: 'TEAMWORK!',
        sfx: 'giggle',
        narration: `Wait a minute! Why race against each other when teaming up is TEN times funnier? High-five! Together they invented the Double-Giggle Super-Jump!`
      },
      {
        chapter: 'The Crazy Fun Finish!',
        speaker: 'side',
        leadEmo: 'laughing',
        sideEmo: 'laughing',
        leadPose: 'celebrate',
        sidePose: 'celebrate',
        badge: 'SO FUNNY!',
        sfx: 'honk',
        narration: `And just as they crossed the rainbow finish line—TA-DA! ${topic.twistDetail} The crowd cheered and threw colorful paper confetti everywhere!`
      },
      {
        chapter: 'Everybody Wins the Trophy!',
        speaker: 'lead',
        leadEmo: 'laughing',
        sideEmo: 'warm',
        leadPose: 'wave',
        sidePose: 'celebrate',
        badge: 'TROPHY TIME!',
        sfx: 'sparkle',
        narration: `Holding up the shiny Golden Giggle Cup together, our heroes smiled from ear to ear! Remember, kids: ${topic.takeaway}`
      },
      {
        chapter: 'Sweet Lesson to Remember!',
        speaker: 'side',
        leadEmo: 'warm',
        sideEmo: 'happy',
        leadPose: 'wave',
        sidePose: 'talk',
        badge: 'SO SWEET!',
        sfx: 'chime',
        narration: `By the time the stars appeared, the friends had learned: ${topic.takeaway} They headed home with a new story to remember.`
      }
    ];
  } else if (archetype === 'hidden-world-expedition') {
    beats = [
      storyBeat('The Door Beneath the Roots', 'lead', 'A narrow blue doorway appeared beneath the oldest tree. Its symbols matched the strange mark in ' + topic.hookFact + ' Milo brushed away the leaves and found a path leading below the familiar forest.', 'SECRET DOOR!', 'sparkle', 'curious', 'surprised'),
      storyBeat('A World Behind the Wall', 'side', 'Beyond the doorway stretched a hidden place filled with unusual lights and winding bridges. The friends stepped inside carefully, keeping the entrance in sight. ' + topic.keySecret, 'HIDDEN WORLD!', 'chime', 'surprised', 'excited'),
      storyBeat('The Map That Would Not Sit Still', 'lead', 'Their map curled, unfolded, and pointed in three directions at once. A trail of silver dust marked the safest route, so they followed it past glowing stones and quiet pools.', 'FOLLOW THE MAP!', 'pop', 'thinking', 'curious'),
      storyBeat('The Bridge of Shifting Stones', 'side', 'Halfway across, the stepping stones drifted apart whenever someone hurried. The friends waited, watched their rhythm, and crossed one steady step at a time.', 'STEADY STEPS!', 'boing', 'determined', 'curious'),
      storyBeat('The Clue in the Echo Cave', 'lead', 'A soft bell rang from the cave ceiling. Its echo repeated the same three notes, revealing the direction of the missing path. The pattern connected with this secret: ' + topic.keySecret, 'THREE NOTES!', 'chime', 'curious', 'excited'),
      storyBeat('The Choice at the Crystal Gate', 'side', 'Two gates opened: one glittered with shortcuts, while the other carried the same three-note rhythm. The friends chose the familiar pattern and unlocked the safer passage together.', 'CHOOSE THE TRUE PATH!', 'fanfare', 'thinking', 'determined'),
      storyBeat('What the Hidden World Protected', 'lead', 'At the end of the passage, the friends discovered the reason the place had stayed hidden. ' + topic.twistDetail + ' The strange clues finally made sense.', 'THE DISCOVERY!', 'sparkle', 'excited', 'happy'),
      storyBeat('Back Through the Little Door', 'side', 'They followed the silver trail home and carefully closed the tiny doorway. The journey changed how they saw their own forest: ' + topic.takeaway, 'HOME AGAIN!', 'chime', 'warm', 'happy')
    ];
  } else if (archetype === 'time-travel-discovery') {
    beats = [
      storyBeat('The Clock Runs Backward', 'lead', 'Every clock in the workshop began ticking in reverse, and a paper calendar fluttered toward yesterday. The strange event began when ' + topic.hookFact + ' The friends realized time itself had slipped out of order.', 'TIME IS FLIPPING!', 'boing', 'surprised', 'curious'),
      storyBeat('One Rule for the Time Door', 'side', 'A bright ring appeared around the clock face. Whenever the minute hand stopped, the room shifted to another moment. The friends agreed to observe the rule before touching anything.', 'WATCH THE CLOCK!', 'sparkle', 'thinking', 'determined'),
      storyBeat('A Visit to Yesterday', 'lead', 'The ring carried them to the same workshop one day earlier. Tools stood in different places, a fresh footprint crossed the floor, and a familiar tune played before anyone had wound the music box.', 'YESTERDAY!', 'slide-whistle', 'excited', 'happy'),
      storyBeat('The Small Change with Big Results', 'side', 'A tiny brass key was missing from its hook. Without it, the clock could not complete its final turn. The friends compared the old room with the present and spotted a trail beneath the workbench.', 'WHERE IS THE KEY?', 'pop', 'curious', 'thinking'),
      storyBeat('The Moment That Caused the Mix-Up', 'lead', 'They found the key beside a loose gear. A rushed repair had nudged the gear out of place, creating the time loop. The clue from earlier now had a clear meaning: ' + topic.keySecret, 'THE CAUSE!', 'honk', 'thinking', 'surprised'),
      storyBeat('Fixing the Past Carefully', 'side', 'The friends returned the key to its hook and reset the gear exactly as it had been. They waited for the clock hand to complete one full circle instead of forcing it forward.', 'ONE FULL TURN!', 'fanfare', 'determined', 'thinking'),
      storyBeat('The Present Falls Back into Place', 'lead', 'The clock chimed once, and every object returned to its proper moment. Then the final surprise appeared: ' + topic.twistDetail + ' The friends understood how one careful choice had changed the whole sequence.', 'TIME RESTORED!', 'sparkle', 'happy', 'excited'),
      storyBeat('A Lesson from Tomorrow', 'side', 'Back in their own time, the friends wrote down what the clock had taught them: ' + topic.takeaway + ' This time, they checked every gear before starting the machine.', 'A MOMENT TO REMEMBER', 'chime', 'warm', 'happy')
    ];
  } else if (archetype === 'mythic-fable-quest') {
    beats = [
      storyBeat('A Promise at the Old Fountain', 'lead', 'A small silver bird arrived at the village fountain carrying a message: the valley source of light was fading. The trouble began when ' + topic.hookFact + ' The friends promised to help before sunset.', 'A QUEST BEGINS!', 'fanfare', 'determined', 'curious'),
      storyBeat('The Guide with the Tiny Lantern', 'side', 'An elderly firefly keeper offered a lantern that glowed only when its holder acted with patience. The guide explained that the path would reveal itself one honest step at a time.', 'A WISE GUIDE', 'sparkle', 'curious', 'warm'),
      storyBeat('The Hill of Heavy Stones', 'lead', 'The first path climbed a steep hill covered in stones. The friends tried pushing together, but the stones only rolled back. They stopped, studied the slope, and found a narrow path around it.', 'A BETTER WAY', 'boing', 'thinking', 'determined'),
      storyBeat('The Keeper’s Difficult Request', 'side', 'At the gate, a shy forest keeper asked them to return a lost seed before passing. The seed held the key to the valley light, and its hiding place was connected to ' + topic.keySecret, 'HELP THE KEEPER', 'chime', 'curious', 'thinking'),
      storyBeat('Choosing to Help First', 'lead', 'The friends could have hurried toward the bright tower, but they chose to search for the seed. They shared the lantern, listened for its faint glow, and found the seed beneath a fallen leaf.', 'KINDNESS FIRST', 'sparkle', 'determined', 'warm'),
      storyBeat('The Seed’s Unexpected Power', 'side', 'When the seed returned to the keeper, the lantern shone across the whole path. The keeper revealed the final truth: ' + topic.twistDetail + ' The friends had brought the valley closer to saving itself.', 'THE TRUE SECRET', 'fanfare', 'surprised', 'happy'),
      storyBeat('Light Returns to the Valley', 'lead', 'Together they planted the seed beside the fountain. A gentle ribbon of light flowed through the trees, waking flowers and guiding every lost creature home.', 'THE VALLEY GLOWS', 'sparkle', 'happy', 'excited'),
      storyBeat('The Promise They Kept', 'side', 'The silver bird carried their thanks across the valley. The friends returned home knowing that ' + topic.takeaway + ' Their greatest reward was seeing the whole valley shine again.', 'A PROMISE KEPT', 'chime', 'warm', 'happy')
    ];
  } else {
    beats = [
      storyBeat('A New Adventure Begins', 'lead', topic.title + ' The friends discovered that ' + topic.hookFact + ' They set off to understand what had happened.', 'ADVENTURE!', 'sparkle'),
      storyBeat('The First Strange Clue', 'side', topic.keySecret + ' The clue pointed toward a place neither friend had noticed before.', 'A CLUE!', 'pop'),
      storyBeat('A Problem on the Path', 'lead', 'Their route was blocked, so they paused and studied the surroundings instead of rushing ahead.', 'WHAT NOW?', 'boing'),
      storyBeat('A Careful New Plan', 'side', 'They combined what each had noticed and found a safe way forward.', 'TEAM PLAN!', 'chime'),
      storyBeat('The Hidden Detail', 'lead', 'One small detail changed everything: ' + topic.twistDetail, 'THE TWIST!', 'fanfare'),
      storyBeat('Working It Out Together', 'side', 'The friends used their discovery to solve the problem and help the others nearby.', 'TOGETHER!', 'sparkle'),
      storyBeat('A Bright Ending', 'lead', 'The place returned to calm, and the friends celebrated the solution they had earned.', 'WE DID IT!', 'fanfare'),
      storyBeat('What They Learned', 'side', topic.takeaway, 'THE LESSON', 'chime', 'warm', 'happy')
    ];
  }

  // LOCK ONE CONSISTENT SETTING & MAIN ACTION ACROSS THE ENTIRE EPISODE (1 cohesive story, never jumping worlds!)
  const topicText = `${topic.title} ${topic.hookFact} ${topic.keySecret}`.toLowerCase();
  const lockedBg: BackgroundId =
    /ocean|underwater|sea|reef|octopus|whale|fish|penguin|crab|beach|boat|coral|dolphin|swim/.test(topicText)
      ? 'deep-ocean'
      : /kitchen|pancake|pizza|cookie|toast|ice cream|cake|broccoli|breakfast/.test(topicText)
        ? 'pastel-kitchen'
        : /cloud|sky|balloon|kite|moon|rocket|star|aurora/.test(topicText)
          ? 'cloud-kingdom'
          : /desert|cactus|dune/.test(topicText)
            ? 'desert-ruins'
            : /forest|woods|treehouse|squirrel|owl|dino|mushroom/.test(topicText)
              ? 'enchanted-forest'
              : 'sunny-meadow-park';

  const hookScene: Scene = {
    id: 'scene-cold-open',
    type: 'intro',
    chapterTitle: 'The Big Uh-Oh!',
    duration: 3.5,
    background: lockedBg,
    camera: 'dramatic-push',
    transition: 'comic-slash',
    leadCharacter: lead,
    sideCharacter: side,
    speakingCharacter: 'lead',
    leadEmotion: 'surprised',
    sideEmotion: 'surprised',
    leadPose: 'jump',
    sidePose: 'point',
    narration: `${topic.hookFact} What will our friends do?`,
    calloutBadge: 'UH-OH!',
    prop: 'none',
    sfxCue: 'boing'
  };

  const introScene: Scene = {
    id: 'scene-intro',
    type: 'intro',
    chapterTitle: 'The Adventure Begins',
    duration: 2.5,
    background: lockedBg,
    camera: 'zoom-in',
    transition: 'cross-fade',
    leadCharacter: lead,
    sideCharacter: side,
    speakingCharacter: 'lead',
    leadEmotion: 'happy',
    sideEmotion: 'excited',
    leadPose: 'wave',
    sidePose: 'wave',
    narration: `${topic.title}!`,
    prop: pickProp(0),
    sfxCue: 'fanfare'
  };

  const storyScenes: Scene[] = beats.map((b, idx) => ({
    id: `scene-story-${idx + 1}`,
    type: 'story',
    chapterTitle: b.chapter,
    duration: 30,
    background: lockedBg, // SAME consistent world throughout the whole episode!
    camera: pickCam(idx),
    transition: 'cross-fade', // Smooth cinematic cross-dissolves keep 1-story immersion!
    leadCharacter: lead,
    sideCharacter: side,
    speakingCharacter: b.speaker,
    leadEmotion: b.leadEmo,
    sideEmotion: b.sideEmo,
    leadPose: b.leadPose,
    sidePose: b.sidePose,
    narration: b.narration,
    calloutBadge: b.badge,
    prop: pickProp(idx + 1),
    sfxCue: b.sfx || pickSfx(idx)
  }));

  const outroScene: Scene = {
    id: 'scene-outro',
    type: 'outro',
    chapterTitle: 'See You Next Time',
    duration: 18,
    background: lockedBg,
    camera: 'zoom-out',
    transition: 'cross-fade',
    leadCharacter: lead,
    sideCharacter: side,
    speakingCharacter: 'lead',
    leadEmotion: 'happy',
    sideEmotion: 'excited',
    leadPose: 'celebrate',
    sidePose: 'wave',
    narration: `Thanks for joining ${channelName} today! Keep exploring and enjoy another original story soon. See you next time, friends!`,
    prop: 'none',
    sfxCue: 'fanfare'
  };

  return calibrateToExactDuration([hookScene, introScene, ...storyScenes, outroScene], 300);
}

function createProceduralTopics(rng: () => number, usedTitles: Set<string>, seed: number): ViralTopicItem[] {
  const settings = ['the underwater library', 'a silent moon carnival', 'the upside-down museum', 'the midnight train station', 'the floating garden', 'the crystal lighthouse', 'the dinosaur science fair', 'the windy rooftop observatory', 'the hidden jungle theater', 'the tiny cloud village', 'the magnetic playground', 'the clockwork forest'];
  const phenomena = ['every shadow starts telling jokes', 'all the colors swap places', 'the echoes arrive before the sounds', 'the footprints walk away by themselves', 'the stars begin falling upward', 'every door opens into the wrong season', 'the statues secretly change poses', 'the wind starts painting invisible pictures', 'the puddles show tomorrow', 'the moonlight turns objects weightless', 'the clocks count down to a surprise', 'the trees grow musical staircases'];
  const missions = ['find the missing sunrise', 'return a runaway constellation', 'rescue a sleepy comet', 'solve the backwards treasure map', 'deliver a message to yesterday', 'rebuild the invisible bridge', 'catch the runaway rainbow', 'wake the library of dreams', 'guide a lost cloud whale', "stop the world's quietest parade", 'find who switched the north and south', 'save the last note of a song'];
  const twists = ['the smallest helper knows the answer', 'the apparent villain was protecting everyone', 'the solution needs everyone to stay perfectly still', 'the map is actually a musical score', 'the missing object was hiding in plain sight', 'the team must ask their own reflection for help', 'the problem disappears when they share the task', 'the final clue is a sound, not a picture'];
  const used = new Set(Array.from(usedTitles).map((v) => v.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim()));
  const topics: ViralTopicItem[] = [];
  for (let i = 0; i < 120; i++) {
    const setting = settings[Math.floor(rng() * settings.length)];
    const phenomenon = phenomena[Math.floor(rng() * phenomena.length)];
    const mission = missions[Math.floor(rng() * missions.length)];
    const twist = twists[Math.floor(rng() * twists.length)];
    const shortSetting = setting.replace(/^(the|a|an)\s+/i, '').replace(/\b\w/g, (c) => c.toUpperCase());
    const shortMission = mission.replace(/\b\w/g, (c) => c.toUpperCase());
    const titleTemplates = [
      `Secret of the ${shortSetting}!`,
      `${shortMission} at the ${shortSetting}!`,
      `The ${shortSetting} Surprise!`,
      `Mystery of the ${shortSetting}!`
    ];
    const title = titleTemplates[i % titleTemplates.length];
    const normalized = title.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
    if (used.has(normalized) || topics.some((item) => item.title.toLowerCase() === title.toLowerCase())) continue;
    topics.push({
      id: `procedural-${seed}-${i}`,
      niche: ['cozy-mystery', 'hidden-history', 'bedtime-adventure', 'life-philosophy', 'science-fable'][Math.floor(rng() * 5)] as StoryNiche,
      title,
      hookFact: `The team discovers that at ${setting}, ${phenomenon}. They have only one adventure to ${mission} before the whole place changes again!`,
      keySecret: `Every clue points toward one surprising rule: ${twist}. The friends test silly ideas, follow strange sounds, and uncover a hidden pattern.`,
      twistDetail: `Just when the mystery seems impossible, they learn that ${twist}. Their teamwork turns the strange event into a joyful celebration.`,
      takeaway: 'Curiosity, patience, and teamwork can turn an unexpected problem into a wonderful discovery.'
    });
  }
  return topics;
}

export function generateUniqueDailyProject(options: UniqueGenerateOptions): VideoProject {
  const seed = options.seed ?? ((Date.now() ^ Math.floor(Math.random() * 1e9)) >>> 0);
  const rng = createRng(seed);
  const usedSet = new Set(options.usedTopicIds || []);

  let topic: ViralTopicItem;
  if (options.customTopicTitle && options.customTopicTitle.trim()) {
    const clean = options.customTopicTitle.trim();
    const niche: StoryNiche =
      options.preferredNiche && options.preferredNiche !== 'any'
        ? options.preferredNiche
        : (['science-fable', 'cozy-mystery', 'hidden-history', 'life-philosophy', 'bedtime-adventure'][
            Math.floor(rng() * 5)
          ] as StoryNiche);
    topic = {
      id: `custom-${seed}`,
      niche,
      title: clean,
      hookFact: `Right when nobody expected it, ${clean} went BOING-SPLAT and started the silliest giggle storm in town!`,
      keySecret: `With goofy faces, bouncy jumps, and a mega splash of bubbles, ${clean} turned every frown upside down!`,
      twistDetail: `In the funniest twist ever, ${clean} ended with a gigantic rainbow dance party where everybody laughed together!`,
      takeaway: `Sharing big giggles and kindness turns even ${clean} into the best day ever!`
    };
  } else {
    const usedTitles = new Set(options.usedTopicTitles || []);
    const proceduralTopics = createProceduralTopics(rng, usedTitles, seed);
    const normalizeTitle = (value: string) => value.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
    let candidates = [
      ...VIRAL_TOPIC_BANK.filter((t) => !usedSet.has(t.id) && !usedTitles.has(normalizeTitle(t.title))),
      ...proceduralTopics
    ];
    if (options.preferredNiche && options.preferredNiche !== 'any') {
      const nicheFiltered = candidates.filter((t) => t.niche === options.preferredNiche);
      if (nicheFiltered.length > 0) candidates = nicheFiltered;
    }
    if (candidates.length === 0) {
      throw new Error('No unused story concepts available. Expand the procedural concept pool before publishing another episode.');
    }
    topic = candidates[Math.floor(rng() * candidates.length)];
  }

  const artStyle = options.forcedStyle || pickDifferent(ALL_STYLES, options.lastArtStyle, rng);
  const archetype = pickDifferent(
    PLOT_ARCHETYPES.map((p) => p.id),
    options.lastPlotArchetype,
    rng
  );
  const musicMood = options.forcedMood || pickDifferent(ALL_MOODS, options.lastMusicMood, rng);

  const pairPool = CHARACTER_PAIRS.filter(([lead]) => lead !== options.lastLeadCharacter);
  const [lead, side] = (pairPool.length > 0 ? pairPool : CHARACTER_PAIRS)[
    Math.floor(rng() * (pairPool.length > 0 ? pairPool.length : CHARACTER_PAIRS.length))
  ];
  const shuffledBgs = shuffleWithRng(ALL_BACKGROUNDS, rng);

  const epNum = options.episodeNumber ?? (usedSet.size + 1);

  const scenes = buildFunnyKidsScenes({
    archetype,
    topic,
    lead,
    side,
    channelName: options.brand.channelName,
    bgs: shuffledBgs,
    rng
  });

  const archetypeLabel = PLOT_ARCHETYPES.find((p) => p.id === archetype)?.name || 'Funny Kids Cartoon';

  const project: VideoProject = {
    id: `proj-${Date.now()}-${seed % 10000}`,
    topicId: topic.id,
    plotArchetype: archetype,
    musicSeed: seed,
    title: topic.title,
    subtitle: `${archetypeLabel} • Funny 5-Min Kids Cartoon`,
    episodeTag: `FUNNY KIDS CARTOON • EP. #${String(epNum).padStart(2, '0')}`,
    niche: topic.niche,
    artStyle,
    musicMood,
    voicePreset: 'duet-dynamic', // Always lively multi-character funny kids voices!
    targetDuration: 300,
    brand: { ...options.brand },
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