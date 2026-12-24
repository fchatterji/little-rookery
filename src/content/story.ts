// The story of the Lantern Journey. Chapters are in the order of the saved worlds; the road goes along ORDER in core/pace.ts.
export interface Line { who: string; say: string; mood?: 'cheer' | 'think' | 'oops' }
/** `at` is the number of lanterns that shine when it is told: 0 on arrival, 6 at the end. */
export interface Scene { at: number; lines: Line[] }
export interface Chapter { scenes: Scene[]; /** What the guide says before the last lantern: five tasks, each of another kind. */ dare: string }
const s = (at: number, ...lines: [string, string, Line['mood']?][]): Scene => ({ at, lines: lines.map(([who, say, mood]) => ({ who, say, mood })) });

export const STORY: Chapter[] = [
  // Acorn Meadow
  { dare: 'The last lantern in my meadow! I made five tasks for you. All of them are different. Um, good luck!', scenes: [
    s(0, ['tumble', 'Oh! You are here. Something strange happened. Last night every lantern in the land went dark.', 'oops'], ['pip', 'There was no storm and no wind. Who takes the light out of a lantern? And why?', 'think'], ['tumble', 'Every puzzle you solve makes a little light. Five of them fill a lantern. Will you help me?']),
    s(2, ['tumble', 'Look, silver dust on the beehive! It glitters. And it tickles my nose. Atchoo!'], ['pip', 'That does not come from a bee. Let us keep our eyes open.', 'think']),
    s(4, ['tumble', 'The bees saw somebody small fly by in the night. There was a light under each wing.'], ['pip', 'Then somebody took the lights! But who?', 'think']),
    s(6, ['tumble', 'The meadow glows again! And look, the silver dust goes on, all the way to the sea.', 'cheer'], ['pip', 'Then we go there too. Thank you, Tumble!'], ['tumble', 'Be careful out there. I will guard the meadow. From under this leaf.']) ] },
  // Tidepool Bay
  { dare: 'The lighthouse needs a really big light. Here are five tasks, each one different. Dive in!', scenes: [
    s(0, ['otis', 'Ahoy! Our lighthouse is dark, and the ships cannot find their way home.', 'oops'], ['pip', 'Did you see somebody small, with lights under the wings?', 'think'], ['otis', 'Let us light some lanterns, then I can think. Here you look for the one move that ends the game: checkmate!']),
    s(2, ['otis', 'Now I remember! A tiny glow flew over the water. Very slowly, as if it pulled something heavy.', 'think'], ['pip', 'Something heavier than a light? What could that be?', 'think']),
    s(4, ['otis', 'The whale heard a little voice out there. It was singing a lullaby.'], ['pip', 'A thief who sings lullabies? I never heard of one.', 'think']),
    s(6, ['otis', 'The lighthouse shines! Every ship is on its way home.', 'cheer'], ['pip', 'And there is silver dust on the rail. It leads to the marsh. Come on!']) ] },
  // Lantern Marsh
  { dare: 'Hop, hop, hop! Five tasks, five lily pads. No two are the same. Can you reach the hut?', scenes: [
    s(0, ['ziggy', 'Ribbit! Mind the mud. It is so dark that I hopped onto my own foot.', 'oops'], ['pip', 'Even the fireflies are dark! Did somebody take their light too?', 'think'], ['ziggy', 'We can ask them when they wake up. Until then I show you my best trick: attack two things at once. A fork!', 'cheer']),
    s(2, ['ziggy', 'The fireflies are awake! They say nobody stole anything. A visitor asked them, very nicely.'], ['pip', 'She asked? For their light?', 'think'], ['ziggy', 'She said: May I borrow it, please? I will bring it back. Who borrows light?', 'think']),
    s(4, ['pip', 'What did the visitor look like?', 'think'], ['ziggy', 'Soft wings, two little feathers on her head, and very tired eyes. She was a moth!']),
    s(6, ['ziggy', 'Ten thousand fireflies are dancing for you! They hope that the moth is all right.', 'cheer'], ['pip', 'I hope so too. The dust goes into town now. Let us follow it.']) ] },
  // Clockwork Town
  { dare: 'Hmph. A tower clock needs five wheels, and every wheel is different. So are my five tasks.', scenes: [
    s(0, ['bramble', 'Wipe your feet. Nothing works here. No light, no clock, no train.', 'oops'], ['pip', 'We are looking for a moth. She borrows lights.'], ['bramble', 'First we work, then we talk. Everything here runs in straight lines. So do pins and skewers.']),
    s(2, ['bramble', 'Hmph. A doll bed is gone from the toy shop, and a small blanket. But she left three gems for them.', 'think'], ['pip', 'So she pays for what she takes. What does a moth need a doll bed for?', 'think']),
    s(4, ['bramble', 'My robot saw her. One moth, one little cart, one bed. And something in the bed was glowing.'], ['pip', 'Something that glows and needs a blanket? Now I am really curious.', 'think']),
    s(6, ['bramble', 'Tick, tock. The tower runs again. And this note was stuck between the wheels.', 'cheer'], ['pip', 'It says: Sorry for the dark! I will bring it all back. Please do not be angry. Wisp.'], ['bramble', 'Hmph. Good manners, that moth. Her cart went up the mountain.']) ] },
  // Frostpeak Pass
  { dare: 'The way to the peak has five steps, and each of them is different. Take your time.', scenes: [
    s(0, ['maple', 'Good day. It is very cold up here, and now it is dark as well.'], ['pip', 'Wisp came by with her cart. Why did she go where it is so cold?', 'think'], ['maple', 'Let us think two moves ahead, then we will find out. Kings get stuck here, behind their own pawns.']),
    s(2, ['maple', 'Come and look. There is a deep hole in the snow. It has the shape of a star.', 'think'], ['pip', 'With five points! Something fell down here, from very high up.', 'oops']),
    s(4, ['maple', 'The snow owl saw it. A little star fell from the sky. It cried, because it was so cold.', 'oops'], ['pip', 'And Wisp heard it! So that is who lies in the little bed.', 'cheer']),
    s(6, ['maple', 'The beacon burns. Now I can see the marks of her cart. They go down to the green hills.', 'cheer'], ['pip', 'A moth who takes care of a star. I do not think she is a thief at all.']) ] },
  // The Sunken Library
  { dare: 'My lamp opens with five riddles from five different books. Do take notes!', scenes: [
    s(0, ['quill', 'Hush! A moth sat here and read all night. She even put the books back.'], ['pip', 'What did she read?', 'think'], ['quill', 'We shall find out. Move one book, and you see what hides behind it. It is the same with chess pieces.']),
    s(2, ['quill', 'Here, page forty two. A star that falls down slowly gets cold. One day it stops shining.', 'think'], ['pip', 'Oh no! Poor little Glim.', 'oops']),
    s(4, ['quill', 'And on the next page: Only light keeps a star warm. A lot of light.'], ['pip', 'So that is why she borrows the lanterns. She keeps Glim warm with them!', 'cheer']),
    s(6, ['quill', 'One page has a fold in it. It shows the great forge in Ember Canyon, the warmest place in the land.', 'think'], ['pip', 'The road there goes through Thistle Wood, and it is night. Let us hurry!']) ] },
  // Ember Canyon
  { dare: 'En garde! Five duels, and I fight in another way each time. Light my forge, if you dare!', scenes: [
    s(0, ['fizz', 'Ahoy! Halt! What is in that cart? Treasure?'], ['wisp', 'A star. She needs the warmest fire in the land.'], ['fizz', 'Then she needs the great forge! But it went out. You must be brave here. Sometimes you give a piece away to win.', 'cheer']),
    s(2, ['glim', 'The cave is so pretty! It looks like home, with stars all around me.', 'cheer'], ['wisp', 'Do you miss it very much?', 'think'], ['glim', 'Yes. My sisters keep my place free for me.']),
    s(4, ['fizz', 'The gate is open! Careful, the stones on this path are hot.'], ['glim', 'Hot? Ooh! I think I can feel my toes!', 'cheer']),
    s(6, ['fizz', 'The forge roars! And look at the little star. She has pink cheeks!', 'cheer'], ['glim', 'I am warm! You can give all the lights back now, Wisp.', 'cheer'], ['pip', 'But a star does not live in a cart. How do we get Glim back up?', 'think']) ] },
  // Starfall Observatory
  { dare: 'Hmm! Many came this far. I have five tasks, small one, and I never ask the same thing twice.', scenes: [
    s(0, ['ember', 'I have watched the sky for a thousand years. One night, one star was missing.', 'think'], ['glim', 'That was me. I wanted to see the lanterns. And then I leaned over too far.', 'oops'], ['ember', 'Hmm! So the lights brought you down. Then lights shall bring you up again.']),
    s(2, ['ember', 'Look up through the moon gate. There is a gap between those six stars.'], ['glim', 'My place! It is still free!', 'cheer']),
    s(4, ['ember', 'My machine says that she needs a road of light, all the way up. No star can climb without one.', 'think'], ['wisp', 'I can carry some of it. But only in very small pieces.', 'think']),
    s(6, ['ember', 'The great telescope shines. I see something in the clouds. Tents, music, and a very proud cat.', 'cheer'], ['pip', 'That must be Marzipan! Nobody lifts more things into the air than her carnival.']) ] },
  // Sprout Hill
  { dare: 'Five... small seeds. Each one... is different. Shall we see... what grows?', scenes: [
    s(0, ['pebble', 'Hello... there. In my garden... small things... grow big.'], ['pip', 'Like pawns! A pawn that walks all the way across becomes a queen.', 'cheer'], ['pebble', 'Yes. One... little step... at a time.']),
    s(2, ['pebble', 'My sunflowers... opened. In the middle... of the night.', 'think'], ['pip', 'They only open when it is light and warm. So the star was here!', 'cheer']),
    s(4, ['pebble', 'I saw them. The moth... pulled the cart. She said: Hold on, Glim.'], ['pip', 'Glim! So that is the name of the star.', 'cheer']),
    s(6, ['pebble', 'The glass house... glows. I gave Wisp... some soup. Slow soup... is the best.', 'cheer'], ['pip', 'Did she say where she was going?', 'think'], ['pebble', 'To find a book... about stars... that feel cold.']) ] },
  // Thistle Wood
  { dare: 'The pack has five hunters, and each one hunts in another way. Five tasks. Stay awake.', scenes: [
    s(0, ['sable', 'Stop. Who walks in my wood? Ah, it is you. The pack smelled the silver dust.'], ['pip', 'Please do not chase the moth! She is helping somebody.', 'oops'], ['sable', 'A wolf can help too. But this wood is full of traps. Look well before every step.']),
    s(2, ['sable', 'Listen. Somebody small is crying, behind the thorns.', 'think'], ['pip', 'Hello? Wisp? We are not angry with you!']),
    s(4, ['wisp', 'My wing is stuck, and Glim is so cold. I was afraid that you all hate me now.', 'oops'], ['pip', 'Nobody hates you. Hold still. We know how to get out of a trap.']),
    s(6, ['wisp', 'I am free! Thank you. I only wanted to keep her warm. I did not know how to ask for so much.', 'cheer'], ['sable', 'Next time, howl. The whole pack would come.'], ['glim', 'Hello. I am Glim. Are you the one who makes the light?']) ] },
  // Cloud Carnival
  { dare: 'My great show has five acts, darling, and no act is like the last one. Curtain up!', scenes: [
    s(0, ['marzipan', 'Welcome to my carnival. You may clap now.'], ['pip', 'We have to lift a star up into the sky.'], ['marzipan', 'How charming. First learn my tricks: two checks at once, and moves that nobody expects.', 'cheer']),
    s(2, ['glim', 'Again! Again! I went round and round, and my light made a ring!', 'cheer'], ['marzipan', 'A star on my merry go round. Now the queue is two clouds long. Purr.']),
    s(4, ['wisp', 'Glim laughs so much here. What if she does not want to go home?', 'think'], ['glim', 'I do want to. But I wish you could come and see me up there.']),
    s(6, ['marzipan', 'My fireworks fly high. But not high enough. I do not say that often.', 'think'], ['wisp', 'Then we need the place where the land ends and the sky begins.'], ['marzipan', "That is Dawn's Edge. Take my best balloon. And no scratches!"]) ] },
  // Dawn's Edge
  { dare: 'This is the very last lantern! We all made the five tasks together. I helped with the easy bit!', scenes: [
    s(0, ['dot', 'Hello! I came all the way by myself! I am the smallest, so I brought the smallest lantern.', 'cheer'], ['pip', 'This is the end of the road. Everything you have learned comes back here.'], ['glim', 'I can see my sisters! They are so high up.']),
    s(2, ['dot', 'Look behind you! There are lanterns on every hill. You lit all of those!', 'cheer'], ['wisp', 'I see the meadow, and the bay, and the marsh. They all shine this way.', 'cheer']),
    s(4, ['dot', 'Everybody is coming! Tumble, Otis, Ziggy, Bramble, and one very slow light. That is Pebble.', 'cheer'], ['glim', 'All of them? For me?', 'think']),
    s(6, ['pip', 'Now! Everybody, lift up your lanterns!', 'cheer'], ['glim', 'A road of light, and it holds me! Thank you, all of you. Thank you, Wisp.', 'cheer'], ['wisp', 'Good night, little star. I will fly up and visit you. I know the way now.'], ['dot', 'Look, there she is, the one that winks! She winks at you.', 'cheer']) ] },
];
/** What a child has to know who comes in later on the road, by how far the road has gone. */
const BEFORE_THIS: [number, Line[]][] = [
  [0, []],
  [1, [{ who: 'pip', say: 'Good that you are here! One night, all the lanterns in the land went dark. There was no storm and no wind.', mood: 'oops' }, { who: 'pip', say: 'Somebody small took the lights away. We follow a trail of silver dust to find out why.', mood: 'think' }]],
  [5, [{ who: 'pip', say: 'Good that you are here! Wisp, a small moth, borrowed the light of all the lanterns.' }, { who: 'pip', say: 'A star fell from the sky, and she takes care of it. We follow her cart, to help.' }]],
  [8, [{ who: 'pip', say: 'Good that you are here! This is Wisp, the moth. She borrowed all the lights to keep a fallen star warm.' }, { who: 'pip', say: 'The star is called Glim. We want to bring her back up into the sky.', mood: 'cheer' }]],
];
export const recap = (place: number) => BEFORE_THIS.filter(([from]) => from <= place).pop()![1];
/** What is told when this many lanterns shine in a world. */
export const sceneAt = (w: number, at: number) => STORY[w].scenes.find((x) => x.at === at);
