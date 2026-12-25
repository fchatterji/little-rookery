import type { Show } from './shows';

export const FIRST: Show[] = [
  { id: 'late', title: 'The king who is always late', age: 0,
    fact: 'A king takes just one step at a time, in any direction. He is slow, but he is the piece that everybody looks after.',
    doors: [{ to: '/lesson/king', text: 'Walk with the king' }, { to: '/riddle/run', text: 'Help a king run away' }, { to: '/setup/tumble/kings', text: 'Play a race of kings' }],
    poster: { bg: ['#ffd58a', '#f08a5d'], cast: ['man6'], thing: 'cake' },
    script: `
[scene garden; board 8/8/8/8/8/8/8/3QKBNR w; free; name king e1; name queen d1; name bishop f1; name knight g1; name rook h1; king sleep; tune open; wait 1500; open; wait 1300; pip in left 14]
pip cheer: Hello! Come in! [crowd clap] Today there is a big party.
pip happy: The party is all the way up there. [mark a8 b8 c8 d8 e8 f8 g8 h8 good; put balloon a8 b8; put cake g8; sound sparkle; fx sparkle g8] Look, there is a cake!
waffles cheer: [waffles in right 86; sound bark] Cake? Did somebody say cake?
pip happy: Not yet, Waffles! [waffles to 60; wait 500; pip to 38; waffles oops; wait 400; waffles sad; crowd aww] First all the guests must come.
rook cheer: [unmark; pip to 14; waffles to 86; cam h2 1.5] Me first! I go straight ahead. [h1h8; cam h8 1.5; sound whoosh; wait 700; fx puff h8] Whoosh!
bishop cheer: [cam all] I always go on a slant. [f1a6; wait 600; a6c8; sound sparkle] Zip! And zip!
queen happy: I go any way I like. [d1d8; sound whoosh; wait 500; fx sparkle d8] Here I am!
knight cheer: And I can jump! [g1e2 e2f4 f4g6 g6f8; sound rush; wait 2300; knight do jump] Hop, hop, hop, hop!
[waffles cheer; waffles do hop; crowd clap; wait 1200]
pip think: Is everybody here? One, two, three, four ... [light warm] Wait. [waffles think] Where is the king?
[cam king 2.6; sound snore; wait 1700; sound snore; crowd laugh; wait 1500]
waffles cheer: [cam all; light day; waffles do jump; sound bark] Wake up, king! It is party time!
king oops: [king do jump; sound boing; cam king 2.2] What? A party? Today? Oh no, I am late!
king happy: I am coming as fast as I can! [e1e2; sound clock; wait 900] One step.
pip happy: [cam all; mark d3 e3 f3 d2 f2 d1 e1 f1 path; sound sparkle] That is how a king walks. One little step, any way he likes.
king happy: [unmark; cam king 1.8; e2e3; sound clock] Two steps. Phew! [king do sigh; put flower d4] Oh! What a pretty flower.
king cheer: I must stop and smell it. [e3d4; wait 500; fx hearts king; king do sway] Mmmm. Lovely.
waffles sad: [cam all; waffles do sigh] He is going to be so, so late. [crowd laugh] And I am so, so hungry.
[board 2BQ1N1R/8/8/r7/3K4/8/8/8 w; name guard a5; put balloon a8 b8; put cake g8; guard think; wait 900; light alarm; sound thud; shake; crowd gasp; tune uhoh; wait 900]
guard think: [cam a5 1.5; guard do push] Stop! [mark a5 b5 c5 d5 e5 f5 g5 h5 bad] This row is mine. Nobody walks across it.
king oops: [cam all; king do shiver] Oh dear. If I step there, he will catch me!
pip think: A king must never step into danger. [king sad; crowd aww] What now?
queen cheer: [cam queen 1.7; queen do hop] Nobody stops my king! [unmark; cam all; d8a5; light day; sound whoosh; wait 700; fx stars a5; sound crash; crowd cheer] Got you!
king cheer: [king do hops] Thank you, my queen! Now quick! [cam king 1.7; d4e5 e5e6 e6e7 e7e8; tune hurry] Step, step, step, step!
[a5d8; sound whoosh; cam all; wait 900; fx puff king; king do bow; wait 700]
king happy: [cam king 1.9] Phew! Seven steps. Happy birthday! [wait 500; king think] Um. Whose birthday is it?
queen cheer: [cam d8 1.9; crowd laugh] Yours, you silly king! [cam all; men cheer; men wears party2; pip wears party; waffles wears party2; men do hops; fx confetti; tune tada; crowd cheer; pip cheer; waffles cheer]
king oops: [cam king 2; king do spin] Mine? [king cheer; fx hearts king] I was late for my own birthday!
waffles happy: [cam all; waffles do hop] Can we eat the cake NOW? [wait 500; take g8; sound munch; crowd laugh; wait 600; waffles cheer; fx hearts waffles]
pip happy: [waffles happy] The king is the slowest of them all. But nobody starts a party without him.
[king sleep; cam king 2.4; sound snore; wait 1900; crowd laugh; waffles oops; wait 700]
waffles happy: [cam all] Shh. [crowd shush] Now he is asleep again. [tune end; wait 900; close; crowd clap]
` },
  { id: 'pim', title: 'Pim goes all the way', age: 0,
    fact: 'A pawn that gets all the way to the other side turns into a new piece. Nearly always a queen! You can even have two queens, or three.',
    doors: [{ to: '/lesson/race', text: 'Race your own pawns' }, { to: '/lesson/promote', text: 'Turn a pawn into a queen' }, { to: '/setup/dot/pawnrace', text: 'Race pawns with Dot' }],
    poster: { bg: ['#d8f0b0', '#6cb06a'], cast: ['man1', 'dot'] },
    script: `
[scene meadow; board 1r3bk1/8/4p3/8/8/8/PPPPPPPP/RNBQKBNR w; free; name pim e2; pim wears sprout; name queen d1; name king e1; name knight b1; name bishop f1; name grump e6; name rook b8; name bishop2 f8; name king2 g8; pim think; king2 sleep; tune open; wait 1500; open; wait 1300; dot in top 16]
dot cheer: La la la! Hello, I am Dot. [dot do hop; crowd clap] I am very, very small.
dot happy: But here is somebody even smaller. [cam pim 2.5; wait 500; pim happy; pim do hop] This is Pim. Pim is a pawn.
pim think: Dot, what is over there, on the other side? [cam all; mark a8 b8 c8 d8 e8 f8 g8 h8 look; sound sparkle]
queen happy: [unmark; cam queen 2.2; queen do shake] Nothing for you, little one. It is much too far for a pawn.
pim think: [cam pim 2.2] How far?
queen happy: Six whole rows! And you are small, and slow. [pim sad; crowd aww]
pim cheer: Then I had better start right now! [pim do hop; crowd laugh]
pim cheer: My first move can be a big one. [cam all; e2e4; sound boing; wait 450; fx puff e4] Two steps at once!
dot cheer: [dot do hops; king oops] Go, Pim, go!
pim happy: After that, it is one step at a time. [e4e5; sound clock; light dusk] Tip, tap.
[cam e5 2.2; sound thud; pim oops; grump think; wait 900; tune uhoh; wait 900]
grump think: Stop! This is my spot.
pim oops: Oh! May I come past?
grump think: No. [grump do shake] And I cannot get past you. [crowd laugh]
dot think: [cam all; dot to f4; sound whoosh] A pawn cannot take what stands right in front. They are stuck!
[light night; cam e5 2; sound tick; wait 1700; pim sleep; wait 600; sound snore; grump sleep; crowd laugh; wait 1000]
pim happy: [light day; dot to 16] Good morning. [wait 400; pim do hop] Nice weather.
grump happy: [grump do nod] Hm. Yes. [crowd laugh]
bishop2 happy: [cam f8 2] What is going on down there? I will go and have a look. [cam all; f8d6; sound whoosh; wait 500; fx puff d6]
dot oops: [dot do hops; arrow e5d6:good] Pim! Next to you! A pawn takes on a slant!
pim cheer: [arrow off; cam d6 1.7; e5d6; sound whoosh; wait 400; fx stars d6; crowd cheer] Hop! Got you! [grump oops]
[cam all; light cold; tune uhoh; b8b6; sound thud; shake; wait 900; pim oops; crowd gasp; wait 700]
rook think: [cam c6 1.9; arrow b6d6:bad; rook do push] Well, well. A lonely little pawn. Yummy!
pim sad: [pim do shiver] Help! I am all alone up here!
knight cheer: [cam all; arrow off; b1c3 c3e4; sound rush] No, you are not! [mark d6 good; arrow e4d6:good] If he takes you, I take him.
rook oops: [cam c6 1.7; rook do shiver; fx sweat rook] Oh. Um. I was just leaving. [unmark; arrow off; b6a6; cam all]
bishop cheer: [f1a6; light day; sound whoosh; wait 600; sound crash; fx stars a6; shake] Thank you for coming! [crowd cheer]
pim happy: [cam pim 2] It is good to have friends. [d6d7; sound clock; cam d7 2] One more step ...
[cam d8 2.3; light gold; tune wonder; pim think; wait 1500; d7d8q; sound magic; fx sparkle d8; pim oops; pim do spin; wait 700; pim cheer; fx stars d8; wait 900]
pim cheer: Look at me! I am a QUEEN! [cam all; fx confetti; tune tada; crowd cheer; dot cheer; dot do hops]
king2 oops: [light day; cam g8 2.1; sound boing; king2 do jump] Eek! Where did SHE come from? [g8g7; sound rush; crowd laugh]
queen oops: [cam queen 2.2; queen do shiver] But, but, but ... the queen is ME!
pim happy: [cam pim 2.2; pim do bow] There is room for two of us. And inside I am still Pim.
queen cheer: [cam all; queen do bow; fx hearts queen] Then welcome, little queen. [crowd aww]
[cam d2 1.6; pawns do hop; name pawn d2; wait 500; tune hurry; pawns cheer; wait 700]
pawn cheer: We want to go too! Me first! Me first! [cam all; d2d4 a2a4 h2h4 c2c4 g2g4; pawns do hop; sound rush]
king oops: [cam king 2.1; king do hops] Hey! Come back! Who is looking after ME? [crowd laugh; wait 900; tune end; wait 900; close; crowd clap]
` },
  { id: 'hop', title: 'How a knight sees the world', age: 0,
    fact: 'The knight is the only piece that can jump over others. But to get to the square right next to him, he needs three jumps!',
    doors: [{ to: '/lesson/knight', text: 'Jump with the knight' }, { to: '/vision/hops', text: 'Find the shortest way to hop' }, { to: '/setup/ziggy/knights', text: 'Play a knight game with Ziggy' }],
    poster: { bg: ['#bfe9ef', '#4a9fb8'], cast: ['man2', 'ziggy'] },
    script: `
[scene pond; board start; free; name rook a1; name bishop c1; name knight g1; tune open; wait 1500; open; wait 1300; ziggy in trap 14]
ziggy cheer: Ribbit! [sound croak; ziggy do poke] Good morning, everybody! Come out and play!
rook think: [cam a2 2.1; rook do push; sound knock] Let me out! Move, little pawn! I want to roll!
bishop sad: [cam c2 2.1; bishop do shiver] I want to go out too. Hey! Do not push!
ziggy think: [cam all; whites do push; blacks do push; sound knock; crowd laugh] What a traffic jam! Nobody can get out.
knight happy: [cam g2 2.1; knight do nod] Excuse me, please. Coming through!
[cam f2 1.7; wait 700; g1f3; sound boing; wait 560; fx puff f3; crowd gasp; whites oops; wait 1100]
rook oops: He jumped! He jumped right over us!
ziggy cheer: [cam all; whites happy; ziggy do jump; sound croak] He is a jumper! Just like me! [ziggy to 44; wait 600] Oh, please teach me!
[tune waltz; board 8/8/8/8/3N4/8/8/8 w; name knight d4; ziggy to 14; wait 1300]
knight happy: My dance goes like this. [mark d5 path; sound clock; wait 420; mark d6 path; sound clock; wait 420; mark e6 path; sound clock] One, two, and round the corner! [d4e6; sound boing; unmark]
ziggy happy: I can do that! [ziggy to d4; wait 900; ziggy to d5] One, [ziggy to d6; sound clock] two, [ziggy to c6; sound boing] and round the ... [ziggy flat; ziggy oops; sound crash; shake; crowd laugh]
knight cheer: [cam c6 1.8; ziggy rise; ziggy happy; knight do nod] Not bad at all!
knight happy: [ziggy to 14; cam all; e6d4; sound boing] From here I can jump to eight places. [put pad b3 b5 c2 c6 e2 e6 f3 f5; sound sparkle; fx sparkle knight] Look!
ziggy cheer: [ziggy do hops] Lily pads! Eight lily pads!
knight happy: [spot knight 3; cam knight 1.4] And that is all I can see. The rest is just fog.
juniper happy: [juniper in right 86; spot off; light day; cam all; put carrot d5; sound pop] Really? But there is a carrot right next to you!
knight think: [cam knight 2.2; knight do shake] Next to me? Where?
juniper cheer: [mark d5 look; juniper do hops] There! Right in front of your nose!
knight sad: [unmark] I cannot jump there. It is too close! [crowd laugh]
ziggy think: [cam all] Too close? How can a carrot be too CLOSE?
knight cheer: Do not worry. I know a way. [take b3 b5 c2 c6 e2 e6 f3 f5; tune hurry; d4f5; sound boing; juniper think] One ... [f5e7; sound boing; ziggy oops] two ...
[e7d5; sound boing; wait 500; take d5; sound munch; fx hearts knight; knight cheer; wait 800; crowd cheer; wait 700]
knight cheer: [cam knight 2] ... and three! Yum, yum, yum. [sound munch]
juniper oops: [cam all; juniper do shiver] Three jumps! For a carrot right beside him! [crowd laugh]
[board start; name rook a1; name knight g1; tune sneaky; cam a1 1.9; wait 1600; rook think; wait 700; rook cheer; rook do hop; wait 900]
rook cheer: If he can jump, I can jump too. Watch this!
ziggy oops: [cam all; ziggy do shiver] Oh no. No, no, no, no!
[cam c2 1.4; rook do jump; sound boing; wait 640; rook flat; rook oops; sound crash; shake; a2 flat; wait 90; b1 flat; b2 flat; wait 90; c1 flat; c2 flat; wait 90; d1 flat; d2 flat; sound crash; shake 2; wait 90; e1 flat; e2 flat; wait 90; f1 flat; f2 flat; wait 90; g2 flat; h1 flat; h2 flat; whites oops; crowd gasp; wait 1500; crowd laugh; wait 900]
rook sad: Ouch. [crowd laugh]
knight happy: [cam g1 2; knight happy; knight do nod] Rooks roll. Knights jump. [knight do jump; sound boing]
ziggy happy: [cam all; whites rise; whites happy; sound setup] Everybody up again! Only the knight can jump over his friends.
rook happy: [cam a1 2.1; rook happy; rook do nod] Fine. I will wait until the pawn moves. [crowd laugh; tune end; wait 900; close; crowd clap]
` },
  { id: 'quarrel', title: 'Who matters most?', age: 0,
    fact: 'Every piece can do something that the others cannot. And even the smallest pawn can give checkmate, if the big ones help!',
    doors: [{ to: '/lesson/team', text: 'Let the pieces help each other' }, { to: '/lesson/values', text: 'What is each piece worth?' }, { to: '/riddle/guard', text: 'Find out who guards whom' }],
    poster: { bg: ['#ffc9b8', '#d9596a'], cast: ['man5', 'man4'] },
    script: `
[scene castle; board rr5k/2p5/6P1/8/2B2N2/8/3RQ3/6K1 w; free; name queen e2; name rook d2; name bishop c4; name knight f4; name pawn g6; name king g1; name robber b8 Dark rook; name robber2 a8 Dark rook; name dark h8 Dark king; tune open; wait 1500; open; wait 1300; marzipan in right 86]
marzipan happy: Welcome, darlings! Today the pieces will play very nicely together.
queen happy: [cam e2 2.1; queen do nod] Of course. And I am the most important one.
rook oops: [cam d2 2.1; rook do hop] You? I am the strong one! I am made of stone!
bishop think: [cam c4 2.1] I am the clever one. Look at my hat.
knight cheer: [cam f4 2.1; knight do jump; sound boing] I can jump. Can you jump? No!
marzipan oops: [cam all; marzipan do shiver] Oh dear. Oh dear, oh dear.
[tune chase; marzipan out right; queen to 13; queen big 0.9; sound boing; wait 300; rook to 37; rook big 0.9; wait 300; bishop to 62; bishop big 0.9; wait 300; knight to 87; knight big 0.9; sound boing; wait 1100]
queen cheer: Me! [queen do hops; rook do hops] Me, me, me! [bishop do hops; knight do hops; sound rush; crowd laugh]
king think: [cam g1 2] Excuse me. If I am lost, the game is over.
pawn happy: [cam g6 2.2; pawn do hop] And me? Do I matter, too?
[cam all; queen do laugh; rook do laugh; bishop do laugh; knight do laugh; crowd laugh; wait 700; pawn sad; crowd aww; wait 1000]
queen cheer: You? You are only a pawn!
rook think: Hmpf. Then play without me! [rook out right; sound steps; bishop think] And without ME! [bishop out left; knight out right; queen out left; sound steps]
[light dusk; tune sad; wait 1500; king oops; cam king 1.5; wait 900]
king oops: Hello? Where is everybody?
pawn happy: [cam all; pawn do hop] I am still here, king.
robber cheer: [light cold; tune sneaky; cam b7 1.7; wait 500] Well, well. Nobody at home?
[cam all; b8b1; sound whoosh; king oops; wait 700; g1g2; wait 500; a8a2; sound whoosh; wait 600; g2g3; wait 500; b1b3; sound whoosh; wait 600; g3g4; crowd gasp; wait 600]
king oops: [king do shiver] Help! They chase me up the whole board!
pawn cheer: [cam g6 2] Come back! Please! The king needs EVERYBODY!
[cam all; queen in left 13; rook in right 87; wait 500; bishop in left 37; knight in right 63; queen oops; rook oops; bishop oops; knight oops; wait 1100]
queen oops: Oh my. What have we done? [tune hurry; light day; queen big 1; queen to e2; rook big 1; rook to d2; bishop big 1; bishop to c4; knight big 1; knight to f4; sound setup]
bishop cheer: I take this one! [c4b3; sound crash; fx stars b3; wait 600; c7c6]
rook cheer: And I take that one! [d2a2; sound crash; fx stars a2; crowd cheer; wait 700; c6c5]
queen happy: I watch this long line. [e2d3; wait 600; h8g7]
knight cheer: And I say check! [f4h5; sound boing; wait 700; g7h8] Now, who is going to finish?
[cam g6 1.9; tune wonder; pawn think; wait 1400; queen do nod; wait 900]
pawn happy: May ... may I?
pawn cheer: [g6g7; wait 700; fx sparkle g7; dark oops; dark flat; sound crash; cam all; fx confetti; crowd cheer; whites cheer; whites do hops] Checkmate!
queen happy: [cam g7 1.5; queen do bow] The smallest of us did it. I am sorry, little one. You matter a lot.
marzipan happy: [cam all; marzipan in right 86] So, darlings? Who matters most?
pawn cheer: [whites do hops; tune tada] All of us, together!
king happy: [cam king 2; king do nod] And I was very brave. I stayed alive! [crowd laugh; wait 900; cam all; tune end; wait 800; close; crowd clap]
` },
];
