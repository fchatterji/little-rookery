import type { Show } from './shows';

export const THINK: Show[] = [
  { id: 'missing', title: 'The case of the missing queen', age: 2,
    fact: 'If you get a big present in chess, stop and ask: why? Sometimes it is a gift. And sometimes it is a trap!',
    doors: [{ to: '/lesson/traps', text: 'Learn more famous traps' }, { to: '/riddle/trap', text: 'Set a trap yourself' }, { to: '/setup/bramble', text: 'Play against Bramble' }],
    poster: { bg: ['#a9b8d8', '#4b4f7d'], cast: ['bramble'], thing: 'lens' },
    script: `
[scene street; light night; sky rain; board rn1qkbnr/ppp2p1p/3p2p1/4N3/2B1P3/2N5/PPPP1PPP/R1BbK2R w; free; name king e1; name thief d1 The bishop; name jumper e5 The knight; king sad; thief happy; tune sneaky; wait 1900; open; sound wind; wait 1300; sound thunder; wait 1200]
[bramble in left 14; bramble wears detective; sound steps; wait 800; waffles in right 86; waffles do hop; wait 800; sky off]
bramble think: Bramble is my name. I find what is lost. Who called me?
king sad: [cam e1 2] I did! My queen is gone! She stood right here beside me!
waffles happy: [cam all; waffles do hop] Sniff, sniff. I smell ... a slice of cheese. Oh. That is mine. [crowd laugh]
bramble think: Somebody stands on her square now. [cam d1 2.4; spot d1; tune uhoh; wait 900; thief oops] YOU!
thief oops: Yes, yes, I took her. But she stood there all alone! It was a present!
bramble think: [spot off; cam all] A queen as a present? Hm. That smells of trouble. Let us turn back the clock!
[light dark; tune mystery; sound rush; wait 500; board start; name king e1; name queen d1; name jumper g1 The knight; name thief c8 The bishop; name helper f1; name jumper2 b1; name dark e8 The black king; light day; wait 1200]
bramble happy: This is how it began. Pawn, pawn. Knight, pawn. [e2e4 e7e5 g1f3 d7d6]
bramble happy: The bishops come out. A knight, and a little pawn. [f1c4 c8g4 b1c3 g7g6]
waffles think: [arrow g4d1:bad; cam f3 1.6] Look! This bishop is staring at the queen. Only the knight stands in between.
bramble think: So the knight must not move. Or she is lost. And what does he do? [arrow off; cam all; wait 500; f3e5; sound boing; crowd gasp] [cam e5 1.7] He MOVES!
king oops: Knight! How could you! You left my queen alone!
jumper happy: [cam jumper 2.2] I will not say a word. [jumper do shake; sound clock; crowd laugh]
[cam d1 1.4; tune sneaky; thief think; wait 1000; g4d1; sound crash; thief cheer; king oops; crowd gasp; wait 1000]
thief cheer: And there I was, with a whole queen! What luck!
bramble happy: [cam all] The case is closed, then. The knight just forgot her. [bramble to 24; wait 700]
waffles oops: [waffles do jump; sound bark] Wait! Sniff, sniff. Look at the king. The BLACK king!
[lens in left 40; tune mystery; cam e8 2; spot e8 1.6; wait 1700; dark oops; dark do shiver; wait 900]
bramble oops: [spot off; cam all; lens out left; bramble to 14] He has nowhere to run. That was no mistake. It was a TRAP!
jumper cheer: Now I can tell you. Bishop, go! [c4f7; wait 800] Check! [e8e7; wait 500]
jumper cheer: And now my brother! [c3d5; sound boing; wait 700; dark flat; sound crash; shake; fx confetti; crowd cheer] Checkmate!
bramble think: [cam e7 1.7; mark f7 e5 d5 good] A bishop and two knights. They guard every single square around him.
queen cheer: [unmark; cam all; queen in trap 50; tune tada; crowd cheer] Hello! I was the cheese in the mousetrap!
thief sad: [cam d1 2; thief do sigh] I should have asked why she was so easy to take.
bramble happy: [cam all; queen to 60] This trap is really old. They say Mister Légal played it in Paris, more than 250 years ago.
[queen out trap; bramble do bow; crowd clap; wait 700; bag in top 50; sound plop; wait 800]
waffles cheer: Oh! A bag! It smells of sausage! [waffles to 64]
bramble oops: STOP! What do we ask first?
waffles think: Why ... is it so far away from my mouth? [crowd laugh; waffles to 50; sound munch; bag out puff; waffles cheer; fx hearts waffles; wait 1200; tune end; wait 800; close; crowd clap]
` },
  { id: 'machine', title: 'The machine with a secret', age: 2,
    fact: 'The famous chess machine from the year 1770 was a trick. A real person sat inside! Real chess computers came about two hundred years later.',
    doors: [{ to: '/setup/fizz', text: 'Play against Captain Fizz' }, { to: '/lesson/routine', text: 'Learn what to look at before you move' }, { to: '/play', text: 'Choose somebody to play with' }],
    poster: { bg: ['#f0c78a', '#8a4a4a'], cast: ['automat'] },
    script: `
[scene salon; light warm; automat in left 50; fizz in right 84; tune waltz; wait 1800; open; crowd clap; wait 1500]
fizz cheer: Ladies and gentlemen! We are in Vienna, in the year 1770. This machine can play CHESS!
[crowd gasp; automat do shake; sound gears; fx sparkle automat; wait 1500]
fizz happy: You do not believe me? Look inside! [automat out puff; automatopen in puff 50; sound creak; wait 700] Wheels! Only wheels!
[spot automatopen; sound gears; wait 1300; sound sneeze; automatopen do bump; fizz oops; crowd gasp; wait 1100]
fizz oops: That was ... um ... a wheel. It has a cold. [crowd laugh; spot off; automatopen out puff; automat in puff 50]
fizz cheer: Who dares to play against it?
bramble cheer: [bramble in left 14; bramble wears bicorne; tune march; wait 500] I do! I am the great emperor Napoleon!
fizz happy: [automat to 86; fizz out right; board start; name rook a1; name rook2 h1] That really happened, in 1809. And they tell a funny story about it.
bramble happy: I begin. [e2e4; wait 500; automat do bow; sound gears; wait 700; e7e5] Oh! It really plays!
bramble think: [tune sneaky] Now my rook jumps over the pawn. Nobody will notice. [cheat a1a4; wait 500; crowd gasp]
[automat do shake; sound gears; wait 900; cheat a4a1; sound knock; crowd laugh; wait 900]
bramble oops: Hey! It put my rook back!
bramble think: Once more. Very quietly. [cheat a1a4; wait 700; sound gears; automat do shake; wait 900; rook out right; sound whoosh; bramble oops; crowd laugh]
bramble oops: Now it took my rook away! [bramble do jump] And if I do it a third time? [cheat h1h4; wait 700]
[light alarm; sound gears; automat do shake; wait 1000; sound crash; shake 3; men out left; tune chase; bramble oops; crowd gasp; wait 1300; light warm]
bramble cheer: It swept away EVERYTHING! [bramble do laugh; crowd laugh] What a wonderful machine!
fizz happy: [board off; automat to 50; fizz in right 86] Then the emperor played without cheating. And he lost.
fizz think: And now I tell you the secret. Come closer. [light dark; tune mystery; spot automat 1.2] Closer!
[wait 700; sound sneeze; automat do bump; wait 900; automat out puff; automatopen in puff 50 back; tumble in puff 50; tumble oops; tumble big 0.75; candle in puff 64; light night; crowd gasp; wait 1000]
tumble oops: [spot off; cam tumble 1.6] Oh. Um. Hello. [tumble do bow; crowd laugh]
fizz happy: [cam all; light warm] A real player was hiding in there! He sat on a little seat that could slide.
tumble happy: [cam tumble 1.3] One door opens, and I slide to the left. [tumble to 36; sound whoosh] The other door opens, and I slide to the right! [tumble to 62; sound whoosh; wait 800; tumble to 50]
tumble sad: [cam tumble 1.7] It is dark. It is hot. And the candle tickles my nose. [sound sneeze; tumble do bump; crowd aww]
fizz happy: [cam all; light dark; tumble out puff; candle out puff; bramble out left; automatopen out puff; wait 500; scene map; light day; tune march; automat in left 34; wait 500; automat to 62; sound steps] So they travelled through many countries, for years and years. Many people guessed. Few of them knew.
[light dark; automat out right; wait 600; scene salon; light warm; bramble in left 14; tumble in puff 50; tumble big 0.9; wait 900]
bramble oops: So I lost against a PERSON? But that is cheating!
tumble think: [cam tumble 1.5] You cheated, too. Three times. [cam bramble 1.5] [bramble oops; crowd laugh; wait 800]
bramble cheer: [cam all; bramble do laugh] That is true. Shall we play once more? A fair game?
fizz happy: Today computers can really play chess. Nobody sits inside your tablet. Nobody at all!
[light warm; wait 700; sound sneeze; shake; fizz oops; bramble oops; tumble oops; crowd gasp; wait 1000]
fizz oops: That was not a wheel. Who is in there?
[tune sneaky; wait 500; dot in trap 68; dot big 0.8; sound pop; wait 700]
dot cheer: Only me! It is so cosy in here! [dot do hops; crowd laugh; wait 900; tune end; wait 800; close; crowd clap]
` },
  { id: 'jose', title: 'The boy who watched', age: 2,
    fact: 'José Raúl Capablanca learned chess at four, just by watching. In 1921 he became champion of the world.',
    doors: [{ to: '/vision/hops', text: 'Find the squares for the knight' }, { to: '/vision/verdict', text: 'Spot what is wrong on the board' }, { to: '/lesson/knight', text: 'Jump with the knight' }],
    poster: { bg: ['#ffe0a0', '#e07a5a'], cast: ['otis'], thing: 'palm' },
    script: `
[scene veranda; light warm; board start; name horse g1; otis in left 14; bramble in right 86; bramble wears straw; name papa otis Papa; name guest bramble The friend; tune waltz; wait 1700; open; wait 1300; pip in trap 50]
pip happy: This story is true. The boy in it told it himself, when he was big.
pip happy: It is long ago, on the island of Cuba. A papa plays chess with his friend. [pip out trap; e2e4; wait 500; e7e5]
[otis2 in left 34; otis2 big 0.6; name jose otis2 José; jose think; sound steps; wait 1000]
papa happy: Shh, José. You are only four. This is a game for big people. [papa do nod]
jose think: [cam jose 1.7] I am only watching. [jose do nod]
[cam all; g1f3; wait 700; b8c6; wait 900; light night; tune lullaby; wait 1500; light day; f1c4; wait 700; f8c5; wait 900; light night; wait 1500; light day; wait 600]
pip happy: [pip in trap 50] So he watched. One day. Two days. And on the third day ... [pip out trap]
papa think: Now I play my knight. To ... here. [arrow f3f5:bad; sound clock; tune uhoh; wait 900]
guest think: Hm. A good move. Hm, hm. [jose oops; jose do jump; crowd gasp]
jose cheer: Papa! Papa, that is WRONG! [jose do laugh; crowd laugh]
papa oops: What? How do you know? You cannot play chess!
jose happy: [cam f3 1.7] A knight goes one, two, and round the corner. [arrow off; mark f4 f5 look; wait 900; unmark; mark g5 good; wait 500; f3g5; sound boing] Like this!
guest oops: [unmark; cam all; crowd gasp] The boy is right!
papa oops: Who showed you that?
jose happy: You did. I watched. [papa do jump; crowd laugh]
papa think: Then sit down, José. Show me what you can do. [guest out right; papa to 86; jose to 14; jose big 0.75; board start; name king e8; tune sneaky; wait 1200]
pip think: [pip in trap 50] Nobody wrote down his first game. Maybe it went like this. [pip out trap; e2e4; wait 500; e7e5; wait 500; f1c4; wait 500; b8c6]
jose think: [d1h5; sound whoosh] And my queen goes ... there.
papa happy: How sweet. Now I chase her away. [g8f6; wait 700; arrow h5f7:good; arrow c4f7:good; king oops; wait 1100; arrow off]
jose cheer: Papa? [h5f7; sound crash; king flat; shake; fx stars f7; crowd cheer] Checkmate!
papa oops: Against my own son. He is FOUR! [papa flat; sound thud; crowd laugh; wait 900]
[papa rise; papa cheer; papa to 34; fx hearts papa; board off; tune wonder; crowd aww; wait 1500; papa out left; scene hall; jose to 50; jose big 0.95; wait 900]
pip happy: [pip in left 16] He never stopped. At twelve he won a match against the champion of Cuba! [jose do bow; crowd clap]
pip cheer: And in 1921 José Raúl Capablanca became champion of the WHOLE WORLD! [jose wears crown; jose big 1.25; tune tada; fx confetti; crowd cheer]
[papa in right 84; papa think; board start; scene veranda; jose to 14; pip out left; tune waltz; wait 1500]
papa happy: That is my boy! I taught him everything! [papa do nod]
jose think: Papa ...
papa oops: Well. Nearly everything. [crowd laugh; e2e4; e7e5; wait 500]
papa think: Now. My knight goes to ... here! [arrow g8g6:bad; tune uhoh; wait 1200]
jose cheer: PAPA! [jose do laugh; crowd laugh; arrow off; papa oops; wait 900; papa cheer; fx hearts papa; tune end; wait 900; close; crowd clap]
` },
  { id: 'stars', title: 'A game among the stars', age: 2,
    fact: 'In June 1970 two men in a spaceship played chess against two people on Earth. It was the first game ever between space and Earth.',
    doors: [{ to: '/lesson/draws', text: 'Learn when a game is a draw' }, { to: '/lesson/notation', text: 'Learn to say your moves' }, { to: '/setup/juniper', text: 'Play against Juniper' }],
    poster: { bg: ['#6a7be0', '#1f2450'], cast: ['fizz'], thing: 'rocket' },
    script: `
[scene control; light day; rocket in trap 50; quill in left 14; bramble in right 86; quill wears phones; bramble wears phones; tune wonder; wait 1700; open; wait 1200]
quill happy: It is June 1970. Two men fly into space. Ready? Three ... two ... one ...
bramble cheer: Go! [sound rocket; shake 3; fx smoke rocket; rocket do shake; wait 900; rocket out top; crowd cheer; wait 1400; quill out left; bramble out right; light dark; wait 600]
[scene space; sky stars; light day; fizz in left 20; fizz wears helmet; juniper in right 76; juniper wears helmet; fizz up 50; juniper up 90; sound radio; wait 1200]
juniper cheer: Look at me! I am flying! [juniper do roll; juniper up 150; juniper to 50; fizz up 90; wait 600] Everything flies up here!
fizz happy: Even your lunch. [juniper to 78; juniper up 70; fizz up 40; sandwich in left 30; sandwich up 90; wait 200; sandwich to 72; juniper oops; wait 900; sandwich out right; crowd laugh] There it goes.
juniper happy: I want to play chess! Against somebody down there on Earth. Nobody has ever done that!
fizz think: On a normal board? [fizz to 14; fizz up 14; juniper to 86; juniper up 20; board start; name queen d1; name king e1; wait 1100; men up 40; sound rush; wait 500; men up 90; men do spin; crowd gasp; wait 1000]
queen oops: [cam queen 1.5] Help! I am floating away! [men do sway; king oops; crowd laugh]
juniper cheer: [cam all; men up 0; sound setup] That is why we have a special board. The pieces stand in little grooves. Click! [sound knock]
fizz cheer: [sound radio] Hello, Earth! We play White. Pawn to d4! [d2d4]
[fizz out puff; juniper out puff; sky off; scene control; light day; quill in puff 14; bramble in puff 86; sound radio; wait 1100]
quill happy: Hello, space! We can hear you. We play ... pawn to d5. [d7d5; sound radio]
bramble happy: And round the Earth they go. [c2c4; wait 500; d5c4; wait 500; e2e3; wait 500; e7e5] A spaceship needs only about an hour and a half for that!
[quill out puff; bramble out puff; scene space; sky stars; fizz in puff 14; juniper in puff 86; fizz up 12; juniper up 18; tune chase; board 3q3k/p6p/5rp1/3p4/2pP3Q/P1P2P1P/8/4R1K1 w; free; name rook e1; name boss h8; wait 1300]
fizz think: Many hours later. Now it gets exciting. Rook to e8, and check! [e1e8; sound whoosh; crowd gasp]
quill think: [sound radio; quill in trap 50; quill up 0] We take it. [d8e8; sound crash; quill out trap]
juniper cheer: And our queen takes, too. Check! [h4f6; sound crash; wait 700; h8g8]
fizz think: [cam board; mark c3 a3 d4 f3 h3 good; wait 900; mark a7 h7 g6 d5 c4 blue; wait 900] A queen and five pawns. And they have a queen and five pawns.
[unmark; cam all; sound clock; juniper think; wait 1300]
juniper happy: Then nobody wins. It is a draw!
fizz cheer: A draw against the whole Earth! [tune tada; fx confetti; crowd cheer; fizz do spin; juniper do spin; wait 700]
[board off; light dark; tune lullaby; wait 1400; juniper sleep; juniper to 62; juniper up 80; fizz up 40; sound snore; wait 1500]
fizz happy: [light day] And do you know why the pieces must not fly around? One of the men explained it.
[woodpawn in left 30; woodpawn up 170; tune sneaky; wait 400; cam juniper 1.3; woodpawn to 62; wait 1900; woodpawn out puff; sound plop; juniper oops; juniper do jump; crowd gasp; wait 900]
juniper oops: Mmmpf! [juniper do shake] Pfft! [cam all; woodpawn in puff 62; woodpawn up 170; woodpawn to 82]
fizz cheer: One of them could fly into the mouth of somebody who is asleep! [crowd laugh]
juniper sad: It tastes like wood. [crowd laugh; fizz do laugh; wait 1100; juniper cheer; tune end; wait 800; close; crowd clap]
` },
  { id: 'robot', title: 'What does a computer think?', age: 2,
    fact: 'A chess computer counts millions of moves in one second. But it does not know that it is playing. The fun is all yours!',
    doors: [{ to: '/lesson/ahead', text: 'Think ahead like a computer' }, { to: '/lesson/tree', text: 'Climb the tree of moves' }, { to: '/setup/quill', text: 'Play against Professor Quill' }],
    poster: { bg: ['#9fe3d6', '#2f6f8f'], cast: ['robot'] },
    script: `
[scene chip; robot in right 84; call robot Robo; quill in left 14; board start; name knight g1; tune open; wait 1500; open; wait 1300]
quill happy: Good evening! My guest today plays chess better than any person. It is a computer!
robot: Good evening. Beep. [robot do bow; sound beep; crowd clap]
quill think: Tell us, Robo. What do you think when you see this board?
robot think: [cam robot 1.6] I do not think. I count. [sound gears; cam all; mark a3 b3 c3 d3 e3 f3 g3 h3; wait 350; mark a4 b4 c4 d4 e4 f4 g4 h4; wait 350; arrow b1a3 b1c3 g1f3 g1h3; card 20; wait 500]
robot: White can start in twenty ways. Then Black has twenty answers. [unmark; arrow off; wait 300; card 400] That makes four hundred.
quill think: [cam quill 1.5] Four hundred different games after only one move each? Oh my. And after two moves each?
robot think: [cam all; sky bits; sound gears; robot do shake; wait 700; card 197,281; robot happy; sound ding; crowd gasp] One hundred ninety-seven thousand, two hundred and eighty-one.
quill oops: [cam quill 1.6] And you look at all of those?
robot: [sky off; card off; cam robot 1.7] Yes. Finished. [crowd laugh] That was faster than you can blink.
quill happy: [cam all; board off; robot to 62; robot big 1.4; quill to 18; card 200 million; sky bits; sound gears] In 1997 the computer Deep Blue played against the world champion. It could look at 200 million positions every second!
quill think: [card off; sky off; robot to 74; robot big 1; robot do bow; quill to 26] And it won. So you must be very clever.
robot: I do not know. Now I have a question. [cam robot 1.6] How many moves do YOU look at?
quill think: [cam quill 1.6] Me? Two or three. [crowd laugh; sound tick; wait 500]
robot oops: [cam robot 1.6; robot do jump; sound boing] Only THREE? And you still find a good one? How?
quill happy: [cam quill 1.5] I look at a picture, and I remember. And sometimes I just have a feeling.
robot think: [cam robot 1.5] Feeling. Searching. [sound gears; robot do shake; wait 900; tune uhoh] Not found.
[cam all; robot to 84; quill to 13; dot in left 40; dot cheer; cake in left 61; tune happy; sound steps; wait 1300]
dot cheer: [cam dot 1.4] Hello, Robo! I brought you some cake! It smells sooo good!
robot happy: [cam all] Cake. Round. Three candles. [robot do shake] I cannot smell.
dot oops: [cam dot 1.6] Not at all? But you like to play, do you not?
robot think: [cam robot 1.6] I play. I win. But I do not notice it. [sound beep; cam all; dot sad; crowd aww; wait 900]
quill think: That is right. A computer never knows that it has won.
dot think: [cam dot 1.6; tune wonder; wait 700] Then I have an idea. You play a move. And I will be happy for you!
robot happy: [cam all; board start; wait 700] Knight to f3. [g1f3; sound boing; wait 400]
dot cheer: Hooray! [dot do hops; fx confetti; crowd cheer; quill cheer] What a BEAUTIFUL move! Bravo, Robo!
robot: [cam robot 1.7; wait 900] Beep. Please do that again.
dot cheer: [cam all] HOORAY! [dot do spin; fx stars dot; quill do hop; crowd cheer; crowd laugh]
dot happy: And I will eat your piece of cake for you, too. [cake out puff; slice in puff 61; sound munch; crowd laugh; wait 700; slice out puff]
robot: Thank you. [robot cheer; sound beep] Was it good?
dot cheer: [cam dot 1.8] One hundred ninety-seven thousand, two hundred and eighty-one times yum! [fx hearts dot; crowd laugh; wait 1100; cam all; robot do bow; tune end; wait 900; close; crowd clap]
` },
];
