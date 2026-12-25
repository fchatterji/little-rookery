import type { Show } from './shows';

export const TALES: Show[] = [
  { id: 'midnight', title: 'The ghost at midnight', age: 1,
    fact: 'Some players can play without seeing the board. They keep every piece in their head. That is called blindfold chess.',
    doors: [{ to: '/vision/blind', text: 'Play with your eyes closed' }, { to: '/vision/memory', text: 'Remember where the pieces stood' }],
    poster: { bg: ['#6f7fd0', '#2a2f66'], cast: ['ghost'], thing: 'clock' },
    script: `
[scene attic; light night; board start; name knight b1; tumble in left 14; tumble wears night; tumble sleep; waffles in right 86; waffles wears night; waffles sleep; tune night; wait 1700; open; wait 1500; sound midnight; wait 1700; sound snore; wait 900]
[cam e2 1.8; wait 1000; e2e4; sound boing; crowd gasp; wait 1100; cam all; tumble oops; wait 700]
tumble oops: Waffles! [tumble do jump] Wake up! A pawn has moved. All by itself!
waffles sleep: Mmm. You had a dream. Pieces cannot just get up and ... [e7e5; sound boing; waffles oops; waffles do jump; crowd laugh] walk!
[g1f3; sound boing; wait 700; b8c6; sound boing; waffles do shiver; tumble do shiver; crowd gasp; wait 1200]
tumble oops: It is a ghost! A ghost that plays chess!
waffles sad: And it plays better than me. [crowd laugh]
voice: [light dark; sound hoot; tune mystery] Bishop ... to c4.
[light night; f1c4; sound whoosh; wait 800; tumble do jump; waffles do jump; crowd gasp; wait 900]
tumble oops: Did you hear that? The ghost can TALK!
waffles oops: I am not afraid. [waffles do shiver] Not at all. [crowd laugh] You go first.
tumble think: Let us look. Very ... very ... quietly. [tune sneaky; tumble to 38; waffles to 62; wait 900; cam c4 1.6; spot c4 1.4]
[cam c4 2.3; wait 1300; dot in puff d4; dot big 0.7; sound pop; spot off; light warm; dot cheer; tumble oops; waffles oops; crowd gasp; wait 900]
dot cheer: Boo! [dot do hops; crowd laugh] Hee hee! It is only me!
waffles cheer: [cam all; tumble to 14; waffles to 86] Dot! You are so small, we did not see you at all!
tumble think: But who is playing against you? And who said "bishop to c4"?
[sound hoot; wait 600; quill in top 50; quill wears blindfold; wait 1100]
quill happy: Good evening. I play bishop to c5. [dot to d5; f8c5; sound clock]
waffles oops: He has a scarf over his eyes! He cannot see the board!
quill happy: I see it in my head. Every piece, on every square. It is called blindfold chess.
tumble think: Can people do that, too?
quill cheer: With practice! In 2016 one man played forty-eight games like that. All at the same time! [card 48 boards; crowd gasp]
waffles sad: [card off] Forty-eight! I forget where I put my ONE bone. [crowd laugh]
quill happy: Start small. Close your eyes. Where does the white king stand? [light dark; tune mystery; wait 3200]
quill cheer: On e1! [light night; mark e1 look; cam e1 1.6; sound ding] Did you see him in your head?
tumble happy: [unmark; cam all] So there was no ghost. Good night, everybody!
[dot out puff; quill out top; tumble to 14; waffles to 86; wait 900; tumble sleep; waffles sleep; light dark; tune lullaby; wait 2600; light night; cam b1 2.1; wait 1300]
[b1c3; sound boing; wait 900; tumble oops; waffles oops; crowd gasp; cam c3 2.2; wait 900]
knight cheer: Shh! Do not tell. I just LOVE jumping. [knight do nod; crowd laugh; wait 900; tune end; wait 700; close; crowd clap]
` },
  { id: 'short', title: 'The shortest game', age: 1,
    fact: 'The quickest checkmate takes only two moves. The longest game between masters took 269 moves, and then nobody had won!',
    doors: [{ to: '/openings/foolsmate', text: 'Play the shortest game yourself' }, { to: '/lesson/fourmoves', text: 'Learn to stop a quick mate' }, { to: '/setup/pebble', text: 'Play against Pebble' }],
    poster: { bg: ['#ffe9a8', '#e8a04a'], cast: ['pebble'], thing: 'sandwich' },
    script: `
[scene meadow; board start; name king e1; name queen d8; tune open; wait 1500; open; wait 1200; waffles in trap 50; waffles wears cap]
waffles cheer: Welcome to the big game! [crowd cheer] Pebble plays White. [pebble in left 14; wait 300] Juniper plays Black!
[juniper in right 86; juniper do hops; waffles out trap; wait 900]
pebble happy: Chess ... takes ... time. So I brought a few things. [pillow in top 34; sound thud; wait 500; sandwich in top 52; sound plop; wait 500; lamp in top 68; sound thud]
juniper oops: A lamp? How long do you want to play?
pebble happy: Until ... tomorrow. [crowd laugh]
pebble think: First ... I think. [sound tick; wait 1700; light dusk; juniper do shiver; sound tick; wait 1700]
pebble happy: Pawn ... to f3. [f2f3; light day]
juniper cheer: Pawn to e5! [e7e5; juniper do hops] That was quick, was it not?
pebble happy: Very ... nice. And now ... pawn to g4. [g2g4] Time for my sandwich.
juniper think: [cam all; arrow d8h4:good; tune sneaky] Wait a moment. My queen can go ... Can that be true?
juniper cheer: Queen to h4! [arrow off; d8h4; sound whoosh; wait 700; fx zap h4; king oops; shake; crowd gasp] Checkmate!
pebble oops: Check ... what? [crowd laugh]
juniper happy: [cam f2 1.6; arrow h4e1:bad] You opened the door to your king. Nobody can stand in the way. And he cannot run!
[arrow off; king flat; sound thud; wait 800; cam all; pebble sad; crowd aww; wait 700]
pebble sad: But I have not even ... opened my sandwich. [crowd laugh]
waffles cheer: [waffles in trap 50; pillow out trap; sandwich out trap; lamp out trap; card 2 moves; tune tada] Two moves each, and it is over! No game can be shorter.
waffles think: [card off; scene hall; board 4k3/R7/8/3KB3/8/8/8/1r6 w; wait 600] And do you know the longest? [card 269 moves; tune wonder]
waffles happy: In 1989 two masters in Belgrade [a7a6; wait 300; b1b2; light dusk; wait 300; a6a7; wait 300; b2b1; light night; wait 300] made 269 moves. [a7a6; wait 300; b1b2; light day; wait 300; a6a7; wait 300; b2b1; light dusk] It took them more than twenty hours!
juniper oops: [card off; light day] Twenty HOURS? [juniper do shiver] And who won?
waffles cheer: Nobody! It was a draw. [crowd laugh]
pebble cheer: [pebble do hops] That is ... my kind of game! Again, please!
[scene meadow; waffles out trap; board start; pebble to 14; juniper to 86; sandwich in top 46; sound setup; wait 1500]
pebble happy: This time ... I start in the middle. [e2e4; sound clock; wait 700; e7e5]
pebble think: And now ... I ... think. [sound tick; wait 1200; light dusk; sound tick; juniper sad; wait 1500; light night; juniper sleep; sound snore; wait 1500; light day; sound ding]
pebble cheer: I know! Knight to f3! [g1f3; sound boing] Your turn, Juniper. Juniper? [crowd laugh]
[cam juniper 1.7; sound snore; wait 1500; cam all; pebble to 38; wait 900]
pebble happy: More ... sandwich ... for me. [sound munch; sandwich out puff; sandwichgone in puff 46; fx hearts pebble; crowd laugh; wait 900; tune end; wait 800; close; crowd clap]
` },
  { id: 'wheat', title: 'The king and the wheat', age: 1,
    fact: 'If you always double, small numbers become huge. Two, four, eight ... and before the board is full, all the wheat in the world is gone!',
    doors: [{ to: '/vision/tour', text: 'Visit every square of the board' }, { to: '/vision/find', text: 'Find the squares by name' }, { to: '/setup/tumble', text: 'Play a game with Tumble' }],
    poster: { bg: ['#ffd98a', '#d98a4a'], cast: ['ember'], thing: 'heap' },
    script: `
[scene palace; pip in left 16; throne in top 76 back; ember in right 76; ember wears crown; ember sad; call ember The king; tune east; wait 1700; open; wait 1500]
pip happy: This is a very old story. Maybe it never happened. But the numbers in it are true!
pip happy: Once there was a king who had everything. [cam ember 1.5] And he was very, very bored.
ember sad: Gold. Boring. Elephants. Boring. Cake ... [sound yawn; ember do sigh] boring. [crowd gasp]
[pip out left; cam all; tumble in left 20; tumble oops; sound steps; wait 1100]
tumble happy: Um. Hello, king. I made something for you. [tumble do bow] It is a game!
[board start; ember to 88; tumble to 12; ember think; wait 1300; tune happy; e2e4 e7e5 g1f3 b8c6; wait 300; ember cheer; ember do hops; fx stars; crowd cheer; wait 900]
ember cheer: This is wonderful! I am not bored any more! Make a wish. Anything you like!
tumble happy: [board empty; wait 500] Just a little wheat, please. One grain for the first square. [put grain a1; sound grain; card 1]
ember think: One grain?
tumble happy: Two for the next one. [put grain b1; card 2; sound grain] Then four. [put grains c1; card 4; sound grain] Always twice as many!
ember cheer: [ember do laugh; crowd laugh] Ha ha ha! What a tiny wish. Bring the wheat!
[tune march; put grains d1; card 8; sound grain; wait 600; put grains e1; card 16; sound grain; wait 600; put heap f1; card 32; sound grain; wait 600; put heap g1; card 64; sound grain; wait 600; put heap h1; card 128; sound grain; wait 1000]
ember happy: One hundred and twenty-eight. That fits into a cup! [ember do laugh]
[tune march; put heap a2 b2; card 512; sound pour; wait 700; put heap c2 d2; card 2,048; sound pour; wait 700; put sack e2 f2; card 8,192; sound pour; wait 700; put sack g2 h2; card 32,768; ember think; wait 1100]
ember think: Hm. Now it is a whole bag.
[tune hurry; put sack a3 b3 c3 d3 e3 f3 g3 h3; card 8,388,608; sound pour; shake; wait 1200; put sack a4 b4 c4 d4 e4 f4 g4 h4; card 2,147,483,648; sound pour; shake; ember oops; crowd gasp; wait 1200]
ember oops: Two BILLION grains? And the board is only half full?
tumble happy: Yes. And now it REALLY starts to grow. [crowd laugh]
[card off; tune chase; light gold; fx grains; sound pour; shake 2; put sack a5 b5 c5 d5 e5 f5 g5 h5; wait 900; fx grains; put sack a6 b6 c6 d6 e6 f6 g6 h6; sound pour; shake 2; wait 900; put sack a7 b7 c7 d7 e7 f7 g7 h7 a8 b8 c8 d8 e8 f8 g8 h8; fx grains; sound crash; shake 3; card 9,223,372,036,854,775,808; wait 1900]
[board off; card off; fx grains; hill in trap 50 back; sound pour; ember to 50; ember up 120; ember do shiver; tumble to 14; light day; crowd gasp; wait 1800]
ember oops: Stop! STOP! There is not so much wheat in the whole world!
pip happy: [pip in right 84] That is true. All fields on Earth would have to grow wheat for more than a thousand years!
ember sad: I gave my word. And now I cannot pay you. [wait 500; hill out trap; ember up 0; sound fall; crowd aww]
tumble happy: That is all right. I do not need any wheat. [tumble do nod]
ember think: Then what DO you want?
tumble cheer: Somebody to play with! [tune happy; crowd aww; fx hearts tumble]
ember cheer: [ember do hops] Then let us start! [cake in left 34; sound steps] And we will eat some cake, too.
tumble happy: Oh yes! One piece for the first square, two for the second ... [ember oops]
ember oops: [cam ember 1.6; ember do jump] NO! [crowd laugh; wait 1000; cam all; tune end; wait 800; close; crowd clap]
` },
  { id: 'sand', title: 'The little people in the sand', age: 1,
    fact: 'The Lewis chess pieces are about eight hundred years old. Their rook is a fighter who bites his own shield!',
    doors: [{ to: '/lesson/rook', text: 'Meet the rook of today' }, { to: '/lesson/setup', text: 'Set up all the pieces' }, { to: '/play', text: 'Play a game with a friend' }],
    poster: { bg: ['#bfe3ea', '#e0b46a'], cast: ['carvedking', 'carvedrook'] },
    script: `
[scene isle; light cold; sky rain; tune mystery; wait 1500; open; sound wind; wait 1200; sound thunder; wait 1300; light day; sky off; sound waves; otis in left 20]
otis happy: What a storm! I am on the Isle of Lewis, in Scotland. Let us see what is under the sand.
otis cheer: [spade in left 36; otis do push; sound thud] Dig, [otis do push; sound thud; fx puff spade] dig, [otis do push; sound knock; shake] dig ... Oh! Something hard!
[spade out left; stonebox in trap 60; sound creak; fx puff stonebox; wait 1000]
otis think: A little box of stone. Is somebody in there? [sound knock]
[wait 800; sound knock; stonebox do shake; otis oops; otis do jump; crowd gasp; wait 1100]
[stonebox to 60; carvedqueen in trap 42; name queen carvedqueen; carvedking in trap 62; name king carvedking; carvedrook in trap 84; name rook carvedrook; stonebox out trap; otis to 13; sound magic; fx puff king; wait 1200]
king: Good morning. Is it still winter?
queen: Oh, my poor head. How long did we sleep?
otis think: When did you lie down?
king: [cam king 1.5] About the year twelve hundred. [king do nod]
otis oops: [cam otis 1.6; otis do jump] That is SIX HUNDRED years ago! [tune wonder; crowd gasp]
queen: [cam queen 1.6; queen do jump; wait 500] Then it is time for breakfast. [crowd laugh]
otis happy: [cam all] You are chess pieces! Where do you come from?
king: [light dark; tune march; wait 500; otis out puff; scene snow; sky snow; light day; king to 54; queen to 30; rook to 80; wait 700] From the north. Most people think from Norway.
queen: Somebody carved us there, very slowly, from walrus tusks. [cam queen 1.6] Yes, tusks! Do not laugh. [crowd laugh]
king: [cam all] Then a ship took us over the sea. [sound waves; ship in left 30 back; wait 1700; ship out right; king out right; queen out right; rook out right]
[wait 1300; light dark; wait 700; scene isle; sky off; tune happy; light day; otis in puff 13; queen in puff 42; king in puff 62; rook in puff 84; wait 1100]
otis think: And why does HE bite his shield?
rook: [cam rook 2] Mmmpf! Grrrmpf! [rook do shake; sound growl; shake]
king: He is our rook. Before a fight he gets so wild that he bites things. [rook do shake; sound growl]
queen: [cam queen 1.6] Yesterday it was my shoe. [crowd laugh]
otis cheer: [cam all] Come and play with me! [board 3qk3/8/8/8/8/8/8/3QK3 w; name lady d1; king out right; rook out right; queen big 0.9; queen to 86; wait 700]
queen: Me first! [arrow d1e2] I take one step, on a slant. That is all a queen may do.
otis happy: Not any more! [arrow off; free; tune hurry] Look what a queen can do today! [d1h5 h5a5 a5a1 a1h8; sound whoosh; wait 2300; fx stars h8]
queen: [queen do jump; crowd laugh] ALL THAT WAY? I slept much too long!
[scene museum; board off; queen big 1; queen to 46; king in right 66; rook in right 87; tune waltz; wait 1300]
otis happy: Today they live in two museums, in London and in Edinburgh. Children come to see them every day.
king: [cam king 1.5] It is warm here. And dry.
queen: And nobody puts us back into the box! [queen do nod]
[cam all; sandwich in puff 28; tune sneaky; wait 700; rook to 30; wait 1500; sound munch; sandwich out puff; sandwichgone in puff 28; crowd laugh; rook do shake; wait 700]
otis oops: Hey! That was my lunch!
rook: Mmmpf. [rook do nod; crowd laugh; wait 900; tune end; wait 800; close; crowd clap]
` },
  { id: 'elephant', title: 'The elephant on the board', age: 1,
    fact: 'Long ago the bishop was an elephant! In Russian and in Spanish he still has the old elephant name.',
    doors: [{ to: '/lesson/bishop', text: 'Slide with the bishop' }, { to: '/words', text: 'Learn more chess words' }, { to: '/setup/fizz', text: 'Play against Captain Fizz' }],
    poster: { bg: ['#ffcf9a', '#c96a7a'], cast: ['elephant'] },
    script: `
[scene palace; elephant in left 38; name ella elephant; fizz in right 82; tune east; wait 1700; open; wait 1300]
fizz cheer: Ahoy! Captain Fizz here. Today we go on the longest journey in chess!
fizz happy: It begins in India, about fifteen hundred years ago. The game had soldiers, horses, carts, and ...
ella cheer: ... elephants! [sound elephant; ella do hops] Me! Hello! My name is Ella!
fizz happy: It was a very good game. Everybody who travelled took it along. [scene map; tune march; fizz to 86; ella to 24]
[camel in left 40; sound steps; wait 2300; camel out right; card Persia; wait 1500]
fizz happy: First to Persia. There a king was called a "shah". When he was trapped, they said "shah mat"!
ella think: [card off; cam ella 1.4] Shah mat. [ella do nod] Shah-mat. Shackmat. Check ... mat. [crowd gasp]
ella cheer: CHECKMATE! [ella do jump; shake; sound elephant] So that is where the word comes from!
[cam all; ship in left 26 back; sound waves; wait 1500; ella out puff; wait 300; tune hurry; sound elephant; ship out right; wait 2600]
fizz cheer: Over the sea they went, to Spain, to Italy and on to England. That was about a thousand years ago.
[scene castle; card England; fizz to 86; ella in left 46; marzipan in left 14; marzipan wears crown; marzipan oops; sound elephant; wait 1500; card off]
marzipan oops: Aaah! What is THAT? A nose with legs? [crowd laugh]
fizz happy: You see, people there did not know elephants. And the wooden elephant had only two points left: its tusks.
marzipan think: Two points. Hm. [marzipan do nod] But of course! It is a bishop's hat!
[board 8/8/8/8/8/3B4/8/8 w; free; name bishop d3 Ella; ella do spin; sound magic; fx puff ella; wait 900; ella out puff; bishop wears mitre; bishop oops; bishop big 1.5; bishop to 50; wait 900; board off; cam bishop 1.5; wait 900]
bishop oops: What? But I am an ELEPHANT! [bishop do jump; crowd laugh]
marzipan happy: [cam all; marzipan to 28] Nonsense, darling. Such a pretty hat. [bishop sad; bishop do sigh]
fizz happy: [marzipan out left; card France] And in France they said: two points? That is the cap of a jester! [bishop wears jester; sound boing; bishop do hops; crowd laugh]
bishop sad: [card off; cam bishop 1.5] I do not want to be a jester. I want my nose back. [crowd aww]
fizz cheer: Then come with me! [scene snow; sky snow; cam all; tune wonder] We sail to the north. In Russian you are called "slon".
bishop think: Slon? What does that mean?
fizz cheer: Elephant! [bishop wears nothing; bishop cheer; bishop do spin; sound magic; fx stars bishop]
[sky off; bishop out puff; ella in puff 44; sound elephant; fx hearts ella; crowd cheer; wait 1300]
ella cheer: I am still me! [ella do hops] Slon! Slon! Slooon!
fizz happy: In Spanish, too. There you are "alfil". That comes from the Arab word for elephant.
ella happy: And do I still walk on a slant?
fizz cheer: On every board in the world! [ella to 12; board 8/8/8/8/8/8/8/2B5 w; wait 900; c1h6 h6f8 f8a3 a3c1; sound whoosh; wait 2400]
ella think: There is one thing I do not understand. Where did my nose go?
fizz happy: The box was too small. [crowd laugh; ella oops; sound elephant; wait 1000; ella cheer; tune end; wait 900; close; crowd clap]
` },
  { id: 'slowqueen', title: 'When the queen was slow', age: 1,
    fact: 'For hundreds of years the queen could only take one small step on a slant. She has been fast for only about five hundred years.',
    doors: [{ to: '/lesson/queen', text: 'Fly with the queen' }, { to: '/riddle/loose', text: 'Find what a queen can take' }, { to: '/setup/marzipan', text: 'Play against Marzipan and her queen' }],
    poster: { bg: ['#f3c9e6', '#9a5fae'], cast: ['man5'], thing: 'cup' },
    script: `
[scene castle; light warm; board 8/8/8/8/8/8/8/R2QKB2 w; free; name rook a1; name queen d1; name king e1; name bishop f1; put cup h8; queen sad; quill in left 14; tune royal; wait 1700; open; wait 1400]
quill happy: Good evening. This is a story from the old, old times. [light day]
quill happy: In those days the queen was called the king's adviser. And she was very, very slow.
queen sad: [cam d1 2.1] One step, on a slant. That is all I can do. [d1e2; sound clock; wait 600; queen do sigh]
rook cheer: [cam all] Wheee! [a1a8; sound whoosh; wait 500; fx puff a8] Look at me! All the way up!
queen sad: [cam e2 2.1; e2d3; sound clock] Another step. Phew. [crowd aww]
king happy: [cam king 2.1] My dear, my cup is up there on h8. Would you bring it to me?
queen think: [cam all; arrow d3h8; wait 900; arrow off] Of course, dear. I will be back on Thursday. [crowd laugh]
quill happy: So it was for hundreds of years. But then, in Spain, some players had a wild idea.
[quill out left; light dark; tune mystery; wait 1400; quill in left 14; book in left 38; sound page; light night; wait 900]
quill cheer: From today, she shall go as far as she likes. In EVERY direction! [sound thunder; shake 2; light gold; fx zap queen; queen oops; queen do spin]
queen think: [cam queen 2.2; light day; book out trap] As far as I like? Really? [queen do nod] Let me try that.
queen cheer: [cam all; tune chase; d3h7; sound whoosh; shake; wait 750; h7b1; sound whoosh; rook oops; wait 800; b1b7; sound whoosh; king oops; wait 700; b7h1; sound whoosh; wait 800; h1h6; fx stars h6] Wheeeeeeee!
rook oops: [cam a8 2] Hey! She goes straight. That is MY move!
bishop cheer: [cam f1 2] And look at me! I may run far now, too! [cam all; f1a6; sound whoosh; bishop do hop]
queen cheer: [cam h6 2; queen do hops] I go like a rook AND like a bishop! That is so nice!
king oops: [cam king 2.1; king do shiver] Slow down, my dear! I am getting dizzy! [crowd laugh]
quill happy: [cam all] Some people grumbled. They called it the chess of the mad queen.
queen cheer: Mad? [queen do spin] I call it FUN!
quill happy: It was so much fun that soon all of Europe played this way. And today the whole world does.
king think: [cam king 2.1; king do hop] And me? Do I get a new move, too?
queen happy: [cam all; queen do shake] No, dear. You take one step. Somebody has to be looked after. [king sad; crowd aww]
[tune hurry; h6h8; sound whoosh; wait 450; take h8; queen wears none; sound ding; wait 400; h8d8; sound whoosh; wait 550; d8d1; sound whoosh; wait 700]
queen happy: [cam d1 2; cup in puff 50; king cheer; fx hearts king] Your cup, dear. It is not even Thursday. [crowd laugh; wait 1100; cam all; tune end; wait 800; close; crowd clap]
` },
  { id: 'before', title: 'Frogs in my tummy', age: 1,
    fact: 'Even champions are nervous before a big game. And before the first move, the two players shake hands.',
    doors: [{ to: '/lesson/firstday', text: 'Get ready for your first big day' }, { to: '/play', text: 'Shake hands and play' }],
    poster: { bg: ['#ffd9b0', '#7a8fd0'], cast: ['tumble', 'sable'] },
    script: `
[scene room; light night; bed in left 72 back; tumble in left 40; tumble wears night; tumble oops; tune night; wait 1700; open; wait 1400]
tumble oops: Tomorrow is my first big chess day. And there are frogs in my tummy!
[light warm; sound knock; ziggy in right 84; ziggy oops; sound croak; wait 500]
ziggy oops: Frogs? Where? WHERE? [crowd laugh]
tumble sad: [cam tumble 1.5] Not real ones. I mean, I am so nervous. What if I forget how the knight jumps?
fizz cheer: [cam all; ziggy to 88; fizz in left 14; pen in left 27; sound ding] Take my lucky pen! With this pen I never lose. Well. Nearly never. [crowd laugh]
tumble think: Does that help?
fizz happy: Many masters have a lucky pen. [fizz do nod] It does not play for you. But it feels good.
[fizz out left; pen out left; ziggy out right; tumble out right; bed out right; light dark; wait 500; scene pond; sky flies; light dusk; maple in right 60; maple wears phones; tune lullaby; wait 900]
maple happy: [maple do sway] I listen to soft music. [maple do sway] Some champions do that, too.
juniper cheer: [maple out right; sky off; scene meadow; light day; tune chase; juniper in left 12; sound rush; juniper to 88; wait 900; juniper to 50; juniper do hops] I run outside! Fresh air, and off go the frogs!
quill happy: [juniper out right; scene attic; light warm; tune night; quill in left 14; sound hoot; board start; e2e4 e7e5 g1f3 b8c6] I look at my first moves once more. Only the first ones. Then I go to bed.
marzipan happy: [quill out left; marzipan in right 86; scene salon; sound purr; wait 500; marzipan to 50; marzipan do lean; sound purr] The champion Alekhine had a cat. It was allowed to sniff the board!
[board off; light dark; marzipan out right; wait 600; scene room; light night; bed in right 72 back; tumble in left 40; wait 900]
waffles cheer: [waffles in right 86; waffles wears phones; pen in right 72; sound rush] I do EVERYTHING! Pen! Music! Running! Sniffing! [waffles do spin; wait 700; waffles flat; pen out puff; sound crash; shake; crowd laugh]
[waffles rise; waffles out right; tumble to 66; wait 700; tumble sleep; light dark; tune lullaby; sound snore; wait 2600]
[scene hall; bed out right; light day; tumble to 14; tumble wears nothing; tumble oops; board start; name knight g1; tune march; crowd clap; wait 1500; sable in right 86; sable think; sound steps; tumble do shiver; wait 1100]
tumble oops: Oh dear. I have to play against a WOLF.
[cam sable 1.7; tune uhoh; wait 1300]
sable sad: Um. Hello. [sable do shiver] There are frogs in my tummy. [crowd gasp]
ziggy oops: [cam all; ziggy in trap 50; sound croak; wait 400] Frogs? WHERE? [crowd laugh; wait 2000; ziggy out trap]
tumble oops: You, too? But you are so big!
sable sad: Before every game. Every single one.
tumble happy: [tumble do nod] Then we both have frogs. That is nice. [fx hearts tumble; crowd aww]
sable happy: Shall we shake hands? You always do that before a game.
[tumble to 41; sable to 59; sound steps; wait 1500; tumble do nod; sable do nod; sound knock; fx sparkle; tumble cheer; sable cheer; crowd clap; wait 1200]
sable happy: [sable to 86; tumble to 14] Good luck, Tumble!
tumble happy: Good luck, Sable! [e2e4; sound clock; wait 700; e7e5; wait 500]
tumble think: And now ... my knight. [cam g1 1.9; wait 500] One, two, and round the corner! [g1f3; sound boing; cam all]
tumble cheer: I did not forget! [tumble do hops; crowd cheer; sable cheer; wait 900]
sable oops: [sound croak; tune sneaky; wait 700] Was that your tummy? Or my tummy?
ziggy cheer: [ziggy in trap 50; ziggy wears party2; sound croak; fx confetti] I found the frog! It was ME! [crowd laugh; ziggy do hops; tumble do laugh; sable do laugh; wait 1100; tune end; wait 800; close; crowd clap]
` },
];
