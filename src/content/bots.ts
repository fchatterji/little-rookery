export type Style = 'none' | 'capture' | 'pawns' | 'knights' | 'queen' | 'check' | 'shy' | 'king';
export interface Bot {
  id: string; name: string; animal: string; level: number; blurb: string; tip: string;
  depth: number; ms: number; noise: number; oops: number; oopsMax: number; seesMate: number; style: Style; taste: number;
  say: { hi: string; capture: string[]; ouch: string[]; check: string[]; win: string; lose: string; draw: string; idle: string[] };
}
const b = (id: string, name: string, animal: string, level: number, depth: number, noise: number, oops: number, oopsMax: number, seesMate: number, style: Style, taste: number, blurb: string, tip: string, say: Bot['say']): Bot =>
  ({ id, name, animal, level, depth, ms: level > 12 ? 1200 : 700, noise, oops, oopsMax, seesMate, style, taste, blurb, tip, say });

export const BOTS: Bot[] = [
  b('dot', 'Dot', 'ladybird', 1, 1, 900, 0.75, 9999, 0.1, 'none', 0, 'Brand new to chess. Moves wherever the wind blows.', 'Look for pieces Dot forgets to guard.',
    { hi: 'Hello! Which one is the horsey again?', capture: ['Ooh, did I win a piece?', 'Nom!'], ouch: ['Bye bye, little piece!', 'Oh! I needed that.'], check: ['Is that a check? I think it is!'], win: 'I won? I WON! Can we play again?', lose: 'You are so good! Teach me?', draw: 'Nobody won, so we both did!', idle: ['Hmm, squares are fun.', 'La la la...', 'I like the diagonal ones.'] }),
  b('tumble', 'Tumble', 'hedgehog', 2, 1, 560, 0.47, 9999, 0.25, 'shy', 80, 'A shy hedgehog who likes to stay near home.', 'Bring your pieces out. Tumble will not stop you.',
    { hi: 'Oh! Hello. I might curl up a bit.', capture: ['Sorry! It was right there.', 'Excuse me!'], ouch: ['Eep!', 'I should have curled up.'], check: ['Um... check? Sorry!'], win: 'Goodness, I did it!', lose: 'Well played. I am going to roll home now.', draw: 'A tie is nice and cosy.', idle: ['It is safer back here.', 'Snuffle, snuffle.', 'Are you coming closer?'] }),
  b('waffles', 'Waffles', 'puppy', 3, 1, 520, 0.455, 9999, 0.35, 'capture', 170, 'Chases every piece like it is a ball.', 'Waffles takes everything. Set a trap with a guarded piece!',
    { hi: 'Play? Play! PLAY!', capture: ['Got it! Got it!', 'Fetch!'], ouch: ['Hey, that was my favourite!', 'Awoo...'], check: ['Woof! Check!'], win: 'Best. Day. Ever!', lose: 'Again! Again! Throw the pieces again!', draw: 'Tug of war! Nobody let go!', idle: ['Is that a squirrel?', 'Can I take that one?', 'Tail is wagging!'] }),
  b('pebble', 'Pebble', 'turtle', 4, 1, 370, 0.33, 900, 0.5, 'pawns', 90, 'Slow and steady. Loves pushing pawns.', 'Use your knights and bishops while Pebble moves pawns.',
    { hi: 'Hello... there... friend.', capture: ['Slow... but... yum.'], ouch: ['Oh... dear.'], check: ['Check... I... think.'], win: 'Steady... wins... the... game.', lose: 'You were... very... quick.', draw: 'We both... got there.', idle: ['One little step...', 'No... rush.', 'Pawns are... my... favourite.'] }),
  b('ziggy', 'Ziggy', 'frog', 5, 2, 330, 0.28, 750, 0.6, 'knights', 90, 'Bounces around the board with leaping knights.', 'Watch out for knight forks. Check where each knight can land.',
    { hi: 'Ribbit! Ready to hop?', capture: ['Hop, hop, gotcha!', 'Splash!'], ouch: ['Croak!', 'That was slippery.'], check: ['Boing! Check!'], win: 'I leapt to victory!', lose: 'You jumped higher than me!', draw: 'We landed on the same lily pad.', idle: ['Boing!', 'Where shall I land?', 'Knights are just fancy frogs.'] }),
  b('marzipan', 'Marzipan', 'cat', 6, 2, 240, 0.21, 600, 0.7, 'queen', 60, 'Her queen goes everywhere. Naturally.', 'Chase the queen with small pieces and gain time.',
    { hi: 'You may sit. My queen is ready.', capture: ['Mine.', 'Purrfect.'], ouch: ['How rude.', 'I meant to do that.'], check: ['Check. You are welcome.'], win: 'As expected. Purr.', lose: 'I let you have that one.', draw: 'Acceptable.', idle: ['*yawn*', 'My queen needs no help.', 'Do hurry. I have a nap at three.'] }),
  b('bramble', 'Bramble', 'badger', 7, 2, 170, 0.145, 440, 0.8, 'pawns', 25, 'Digs in and defends. A solid wall of pawns.', 'Be patient. Open a line for your rooks.',
    { hi: 'Come in, wipe your feet.', capture: ['That will do nicely.'], ouch: ['Hmph. Lucky dig.'], check: ['Check, young one.'], win: 'Solid work wins games.', lose: 'You found the way in. Well done.', draw: 'A sturdy result.', idle: ['A good wall takes time.', 'Hmm. Hmm.', 'Mind the tunnels.'] }),
  b('fizz', 'Captain Fizz', 'fox', 8, 3, 165, 0.13, 410, 0.86, 'check', 60, 'A fox who can never say no to a check.', 'A check is not always good. Step aside and win the attacker.',
    { hi: 'Ahoy! Prepare for tricks!', capture: ['Yoink!', 'Treasure!'], ouch: ['Blast! A clever one.'], check: ['Check! Ha-HA!', 'En garde! Check!'], win: 'Another daring victory!', lose: 'Out-foxed! Me!', draw: 'We shall duel again.', idle: ['I have a cunning plan.', 'Do not look at my queen.', 'Swish!'] }),
  b('juniper', 'Juniper', 'rabbit', 9, 3, 105, 0.082, 330, 0.94, 'king', 40, 'Rushes straight at your king.', 'Castle early, and keep the pawns in front of your king.',
    { hi: 'Hi hi hi! Quick, your move!', capture: ['Quick bite!'], ouch: ['Whoops, too fast!'], check: ['Check check check!'], win: 'Zoom! Did you see that?', lose: 'You kept calm. That is so smart!', draw: 'Phew! What a chase!', idle: ['Faster, faster!', 'Your king looks comfy...', 'Thump thump.'] }),
  b('otis', 'Otis', 'otter', 10, 3, 68, 0.052, 260, 1, 'none', 0, 'Plays by the book and floats along happily.', 'Look for two-move tricks. Otis rarely drops a piece.',
    { hi: 'Grab a float, let us play.', capture: ['Ooh, a nice shiny shell.'], ouch: ['That one drifted off.'], check: ['Splash! Check.'], win: 'That went swimmingly.', lose: 'What a wave! Great game.', draw: 'Smooth water today.', idle: ['Every piece likes a good square.', 'Drifting... thinking...', 'Do you know this opening?'] }),
  b('maple', 'Maple', 'deer', 11, 4, 52, 0.038, 210, 1, 'none', 0, 'Graceful, careful, and good at endings.', 'Keep your pawns healthy. Maple will notice weak ones.',
    { hi: 'Good day. Shall we take our time?', capture: ['Thank you kindly.'], ouch: ['A fine move.'], check: ['Check, I believe.'], win: 'A pleasure. You are getting stronger.', lose: 'Beautifully played!', draw: 'Balanced, like a winter forest.', idle: ['Listen to the position.', 'No need to hurry.', 'Every pawn matters.'] }),
  b('sable', 'Sable', 'wolf', 12, 5, 28, 0.017, 150, 1, 'king', 10, 'Leads the whole pack in an attack.', 'Do not leave any piece alone. Sable hunts strays.',
    { hi: 'The pack is ready. Are you?', capture: ['One less.'], ouch: ['You have sharp teeth.'], check: ['Check. Run.'], win: 'A good hunt.', lose: 'Tonight you lead the pack.', draw: 'We share the hill.', idle: ['I see a loose piece...', 'Patience.', 'The moon is bright tonight.'] }),
  b('quill', 'Professor Quill', 'owl', 13, 7, 8, 0, 0, 1, 'none', 0, 'Has read every chess book in the forest.', 'Trade pieces only when it helps you. Think about your plan.',
    { hi: 'Whooo is ready to learn?', capture: ['Page forty-two, I believe.'], ouch: ['Most instructive!'], check: ['Check. Do take notes.'], win: 'Let us look at that game together.', lose: 'Extraordinary! I must write this down.', draw: 'A scholarly result.', idle: ['Fascinating.', 'Consider your worst piece.', 'What do I want to do next?'] }),
  b('ember', 'Old Ember', 'dragon', 14, 40, 0, 0, 0, 1, 'none', 0, 'The oldest player in the land. Hardly ever wrong.', 'Even grown-ups lose to Ember. Try to last thirty moves!',
    { hi: 'A thousand years I have played. Sit.', capture: ['Ash.'], ouch: ['Hmm! That tickled.'], check: ['Check, small one.'], win: 'You played bravely. Come back stronger.', lose: 'In a thousand years... magnificent!', draw: 'Few have ever done this.', idle: ['*smoke curls*', 'I remember this position.', 'Interesting...'] }),
];
export const botById = (id: string) => BOTS.find((x) => x.id === id) ?? BOTS[0];
