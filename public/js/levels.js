// What each level looks and sounds like: who the enemies are, what they say, who the boss is, how it can end.
// The rules in game.js are the same on every level; they only read `theme` (= LEVELS[level]).
//
// One life in nine scenes, three chapters. Each chapter starts over at 21 seconds (21, 31, 41):
//   arriving     the office → a newborn → a Sunday match
//   in between   the song you gave up → the child's wedding → your father in a wheelchair
//   going home   your mother's memory → the robot that ran for you → where all running began
//
// key:    the level's name in the code and in the database; its number may change when scenes are added
// zh:     its name in Chinese, for the moment after its goal (ceremony.js)
// room:   which ground, light and backdrop the shaders use (ROOM)
//
// goal:   ms to hold on in this scene; reaching it opens the next one
// pace:   first and crowd: enemies at the start and at most, for a 1280 × 720 arena (smaller ones get fewer);
//         spawnEvery (ms); deadlineEvery (ms per extra charging enemy), firstDeadlines; clutchEvery: ms until the last chance is back.
//         Longer goals need calmer crowds: check changes with a simulation, not by feel.
//         Tuned (Dec 2026) so a practised player (180 ms reactions, full difficulty) gets through about
//         45 / 24 / 17 %  ·  23 / 20 / 18 %  ·  17 / 15 / 14 %  of tries. The office is the way in; from the nursery on,
//         players found it too easy, so every later level was made about 1.5 times as hard (a third fewer get through).
//         First visits are gentler still (Progress.ease)
// quest:  the third star. count: a tally of game.js to bring to `of`; none: a tally that must stay at zero until the goal
// keep:   what comes home from here (home3d.js)
// events: [second, kind] with kind 'freeze' | 'ring'; afterwards one at random every 8s
// week:   boss stages: the first at `from`, a new one every `each` seconds; after the last, the board is cleared
// sky:    [second, mood] (MOODS in sky.js); `clear` is the mood once the week is over
// look:   emoji per enemy type. The emoji is drawn as is in 2D and names the 3D model
// moves:  how each emoji moves in 3D (see drawEnemies)
// feel:   beatMs: everything moves to this beat, and setting off on it gives a longer kick; cart: heavy, slow to turn;
//         fades: color drains and near misses bring it back; offline: no AI here, and what its button says instead

const LEVELS = {
    // ===== 1. THE OFFICE =====
    1: {
        key: 'office', zh: '办公室', room: 1, name: 'The Office', goal: 21000,
        quest: { count: 'bowled', of: 4, text: 'Bowl over 4 of them on coffee', zh: '喝满咖啡，撞飞 4 个' },
        keep: { icon: '💡', name: 'The light left on', zh: '一盏留着的灯', text: 'Somebody always left it on for you.', zhText: '总有人替你留着它。' },
        pace: { first: 18, crowd: 36, spawnEvery: 185, deadlineEvery: 10800, firstDeadlines: 0, clutchEvery: 12000 },
        events: [[6, 'freeze'], [10, 'ring']],
        week: { from: 12, each: 2 }, // a whole week in eight seconds, and Friday just before the door opens
        sky: [[0, 'dusk'], [5, 'night'], [9, 'rain'], [12, 'storm']], clear: 'dawn',
        moves: { '🔔': 'swing', '💬': 'bounce', '📞': 'buzz', '📅': 'sway' },
        look: { email: ['📧', '💬', '🔔'], call: ['📞'], meeting: ['📅'], deadline: ['⏰'], replyall: ['📨'] },
        helper: '🙋', boss: '😡', lost: '💀', over: 'GAME OVER', cause: 'Cause of death:',
        lines: LINES,
        shouts: { freeze: '📶 WI-FI DOWN — EVERYONE IS BUFFERING', ring: '⚠ SOMEONE HIT REPLY-ALL ⚠', clear: '🎉 IT\'S FRIDAY!!! 🎉', next: 'NEW DAY. SAME INBOX.' },
        days: [
            ['MON', 'MONDAY HAS ARRIVED'],
            ['TUE', 'TUESDAY. SOMEHOW WORSE.'],
            ['WED', 'WEDNESDAY. STILL NOT FRIDAY.'],
            ['THU', 'THURSDAY. SO CLOSE. SO FAR.']
        ],
        milestones: { 8: 'STILL EMPLOYED!' },
        endings: { self: 'You lived every second of it.', both: '“Is it you today, or the other one?”', ai: 'It made it home. You didn’t.' },
        scale: [220, 261.63, 293.66, 329.63, 392.00, 440, 523.25, 587.33] // A minor pentatonic
    },

    // ===== 2. 3 A.M.: a new parent, with the baby strapped on =====
    // The player is terrified; the baby thinks it is the best game ever. Every near miss is a giggle.
    2: {
        key: 'nursery', zh: '凌晨三点', room: 2, name: '3 A.M.',
        pitch: 'A newborn on your chest and a room full of toys that won’t sleep. You are terrified. The baby is delighted.',
        quest: { count: 'grazes', of: 9, text: 'Make the baby giggle 9 times', zh: '逗宝宝笑 9 次' },
        keep: { icon: '🛏️', name: 'The crib', zh: '婴儿床', text: 'Small enough, once.', zhText: '曾经，小得刚刚好。' },
        goal: 31000,
        pace: { first: 17, crowd: 30, spawnEvery: 200, deadlineEvery: 13500, firstDeadlines: 0, clutchEvery: 10000 },
        events: [[6, 'freeze'], [12, 'ring'], [20, 'freeze'], [26, 'ring']],
        week: { from: 14, each: 4 },
        sky: [[0, 'small'], [9, 'wee'], [18, 'storm']], clear: 'dawn',
        moves: { '🧦': 'bounce', '🦆': 'waddle', '🧸': 'sway', '🚗': 'drive' },
        look: { email: ['🍼', '🧦', '👶'], call: ['🦆'], meeting: ['🧸'], deadline: ['🚗'], replyall: ['🧱'] }, // 👶 is a pacifier in 3D
        helper: '👵', boss: '💩', lost: '😴', over: 'FELL ASLEEP', cause: 'What did it:',
        lines: {
            graze: ['HEHE!', 'AGAIN! AGAIN!', 'WHEEE!', 'GAGAGA!', '*GIGGLE*', 'DA-DA-DA!', 'HIHIHI!', 'MORE!'],
            bowled: ['TIDIED UP', 'TOY BOX!', 'PUT AWAY', 'IN THE WASH', 'NAP TIME', 'ALL GONE!'],
            replied: ['SOOTHED ✓', 'FED ✓', 'CHANGED ✓', 'LOGGED ✓', 'MONITORED ✓'],
            chatter: {
                email:    ['Too hot!', 'Too cold!', 'Where\'s my other sock?', 'Not THIS one!', 'Dropped it. Again.'],
                call:     ['Squeak?', 'SQUEAK!', 'Bath time!'],
                meeting:  ['Hug me.', 'HUG ME.', 'One more story…'],
                deadline: ['VROOM!!', 'BEEP BEEP!!', 'WIND ME UP!']
            },
            intern: ['Give me the baby!', 'You were just like this!', 'Is he warm enough?', 'Let Grandma do it!'],
            death: {
                email:    ['Put the baby down gently. The baby noticed.', 'Looked for the other sock. It is still out there.'],
                call:     ['One squeak, 3 A.M., whole house awake.', 'Lost a staring contest with a duck.'],
                meeting:  ['Hugged a teddy bear. Just for a second. It was so soft.'],
                deadline: ['Hit by a very small car.', 'Taken out by something that runs on a spring.'],
                replyall: ['Found the toy brick. Barefoot.', 'The floor was toys.'],
                boss:     ['Underestimated a diaper.', 'It was not just gas.']
            }
        },
        shouts: { freeze: '🤫 SHHH… ALMOST ASLEEP — NOBODY MOVE', ring: '⚠ WHO LEFT THE BRICKS OUT?! ⚠', clear: '🎉 SLEPT THROUGH THE NIGHT!!! 🎉', next: 'GOOD MORNING. NOBODY SLEPT.' },
        days: [
            ['TEETH', 'TEETHING. NOBODY SLEEPS.'],
            ['COLIC', 'COLIC. NOBODY KNOWS WHY.'],
            ['FEVER', 'DAYCARE COLD. EVERYONE GETS ONE.'],
            ['4 A.M.', 'SLEEP REGRESSION. AGAIN.']
        ],
        milestones: { 10: 'STILL AWAKE!', 24: 'WHAT DAY IS IT?' },
        endings: { self: 'First steps. You were there.', both: 'First steps. You caught the second half.', ai: 'First steps. It has the recording.' },
        scale: [523.25, 659.25, 783.99, 880, 1046.5, 880, 783.99, 659.25] // a music box in C
    },

    // ===== 3. SUNDAY: two sweaters for goalposts, and a promise =====
    // To you it is a patch of grass. To the child running beside you it is the World Cup final.
    3: {
        key: 'sunday', zh: '星期天', room: 3, name: 'Sunday',
        pitch: 'To you, a patch of grass. To the child running beside you, the World Cup final.',
        quest: { count: 'combo', of: 4, text: 'Keep the ball up: a combo of 4', zh: '连续颠球：连击达到 4' },
        keep: { icon: '⚽', name: 'The match ball', zh: '决赛用球', text: 'Nobody remembers the score. Everybody remembers the dive.', zhText: '没人记得比分，都记得那一扑。' },
        goal: 41000,
        pace: { first: 20, crowd: 34, spawnEvery: 167, deadlineEvery: 12600, firstDeadlines: 0, clutchEvery: 9000 },
        events: [[6, 'freeze'], [13, 'ring'], [22, 'freeze'], [30, 'ring'], [36, 'freeze']],
        week: { from: 18, each: 5.5 },
        sky: [[0, 'noon'], [14, 'golden'], [28, 'flood']], clear: 'golden',
        look: { email: ['⚽', '🟨', '👟'], call: ['🐶'], meeting: ['📣'], deadline: ['☄️'], replyall: ['👦'] },
        moves: { '⚽': 'bounce', '🟨': 'flip', '👟': 'stomp', '🐶': 'gallop', '📣': 'sway', '☄️': 'roll' },
        helper: '🐿️', boss: '📱', lost: '😴', over: 'FULL TIME', cause: 'Substituted off:',
        lines: {
            graze: ['OLÉ!', 'NUTMEG!', 'WHAT A MOVE!', 'OOOOH!', 'SO CLOSE!', 'SKILLS!', 'THE CROWD GOES WILD!'],
            bowled: ['GOAL!', 'GOLAZO!', 'TOP CORNER!', 'OUT OF THE PARK!', 'RED CARD!', 'HAT TRICK!'],
            replied: ['OPTIMAL PASS ✓', 'TRACKED ✓', 'xG +0.3 ✓', 'INTERCEPTED ✓'],
            chatter: {
                email:    ['Offside!', 'Pass! PASS!', 'My ball!', 'Ref!!'],
                call:     ['WOOF!', 'BALL! BALL! BALL!', 'Throw it again!'],
                meeting:  ['RUN FASTER!', 'MY KID WAS OPEN!', 'ARE YOU BLIND, REF?!'],
                deadline: ['SHOOT!!', 'HEADS UP!!', 'INCOMING!!']
            },
            intern: ['*squirrel on the pitch*', '*runs the whole left wing*', '*has the ball now*'],
            death: {
                email:    ['Slipped on a ball. Got a standing ovation.', 'A yellow card, to the face.'],
                call:     ['Tackled by a dog. The dog was onside.'],
                meeting:  ['Coached from the sideline. To death.'],
                deadline: ['Took a penalty. With the stomach.'],
                replyall: ['Eleven six-year-olds. One ball. You.'],
                boss:     ['Just one quick call. On a Sunday.']
            }
        },
        shouts: { freeze: '📢 FWEEET! OFFSIDE — NOBODY MOVE', ring: '⚠ EVERYONE CHASES THE BALL ⚠', clear: '📵 PHONE OFF!!! 📵', next: '' },
        days: [
            ['1 CALL', 'WORK IS CALLING. IT IS SUNDAY.'],
            ['7 CALLS', '“JUST ONE QUICK THING.”'],
            ['URGENT', 'IT IS NOT URGENT.'],
            ['99+', 'THEY KNOW YOU CAN SEE THIS.']
        ],
        milestones: { 10: 'STILL ON THE PITCH!', 25: 'FIVE MORE MINUTES!' },
        endings: { self: 'You dove the wrong way. On purpose.', both: 'You let one in. It saved the rest.', ai: 'It has never let anyone win.' },
        scale: [392, 440, 493.88, 587.33, 659.25, 587.33, 493.88, 440], // G major, skipping
        beat(i) { if (i % 4 === 3) for (const at of [0, 0.03]) Sfx.tone('square', 1900, 900, 0.03, 0.05, at); if (i % 4 === 0) Sfx.tone('triangle', 130, 60, 0.1, 0.35); } // hand claps
    },

    // ===== 4. THE MUSIC SHOP: something you were good at, once =====
    // Every near miss plays the next note of the lullaby from the first film, at the moment you played it.
    // The ending plays your song back, with your timing.
    4: {
        key: 'shop', zh: '琴行', room: 4, name: 'The Music Shop',
        pitch: 'Every near miss plays the next note of a song. At the end, you hear what you played.',
        quest: { count: 'grazes', of: 7, text: 'Play the first seven notes of the song', zh: '弹出这首歌的前 7 个音' },
        keep: { icon: '🎹', name: 'The piano', zh: '钢琴', text: 'Out of tune, and played every night.', zhText: '音不准，但每晚都有人弹。' },
        goal: 21000,
        pace: { first: 28, crowd: 53, spawnEvery: 118, deadlineEvery: 6800, firstDeadlines: 0, clutchEvery: 11000 },
        events: [[6, 'freeze'], [10, 'ring']],
        week: { from: 12, each: 2 },
        sky: [[0, 'shop'], [6, 'lamplight'], [13, 'encore']], clear: 'lamplight',
        look: { email: ['🎵', '🪇', '🥁'], call: ['🎺'], meeting: ['🎻'], deadline: ['🎸'], replyall: ['🎹'] },
        moves: { '🎵': 'beat', '🪇': 'shake', '🥁': 'beat', '🎺': 'blare', '🎻': 'sway', '🎸': 'spin' },
        helper: '🐈', boss: '⏲️', lost: '😴', over: 'LAST NOTE', cause: 'Played off by:',
        lines: {
            graze: ['DO!', 'RE!', 'MI!', 'FA!', 'SOL!', 'LA!', 'TI!'],
            bowled: ['♪ CRASH', '♪ BADUM-TSS', '♪ TWANG', '♪ OUT OF TUNE', '♪ ENCORE!'],
            replied: ['AUTO-TUNED ✓', 'QUANTIZED ✓', 'MASTERED ✓', 'NOTE-PERFECT ✓'],
            chatter: {
                email:    ['One, two, three—', 'From the top!', 'You rushed that.', 'Flat.'],
                call:     ['TOOT!', 'SOLO!!'],
                meeting:  ['*weeps in D minor*', 'More feeling.', 'Do you even practice?'],
                deadline: ['GUITAR SOLO!!', 'LOUDER!!', 'TO ELEVEN!!']
            },
            intern: ['*walks on the piano*', '*meow in F sharp*', '*sits on the sheet music*'],
            death: {
                email:    ['Missed a beat. It did not miss back.', 'Killed by a quaver.'],
                call:     ['Stood in front of the brass section.'],
                meeting:  ['Played by a very small violin.'],
                deadline: ['Died during the guitar solo. It is still going.'],
                replyall: ['Eighty-eight keys. None of them the right one.'],
                boss:     ['Fell behind the beat.']
            }
        },
        shouts: { freeze: '𝄐 GRAND PAUSE — HOLD IT…', ring: '⚠ SOMEBODY SAT ON THE PIANO ⚠', clear: '🎶 RUBATO!!! YOUR TIME NOW 🎶', next: '' },
        days: [
            ['60 BPM', 'THE METRONOME. IT DOES NOT FEEL.'],
            ['90 BPM', 'FASTER. SAME TUNE.'],
            ['120 BPM', 'IT HAS NEVER BEEN MOVED.'],
            ['180 BPM', 'PRESTISSIMO!!!']
        ],
        milestones: { 10: 'IT\'S COMING BACK TO YOU!', 17: 'YOUR HANDS REMEMBER!' },
        endings: { self: 'Full of wrong notes. All of them yours.', both: 'Half of it was flawless. They hummed the other half.', ai: 'Flawless. Nobody hummed it on the way home.' },
        scale: [146.83, 220, 261.63, 349.23, 329.63, 261.63, 220, 174.61], // D minor, brushed
        song: [40, 43, 48, 47, 45, 43, 40, 36, 40, 45, 43, 48, 52, 50, 48, 43], // the lullaby, in semitones above C2
        beat(i) { if (i % 2) Sfx.tone('square', 5200, 4200, 0.02, 0.03); if (i % 4 === 0) Sfx.tone('sine', 73.4, 73.4, 0.3, 0.4); } // brushes and a walking bass
    },

    // ===== 5. THE WEDDING: the child's, already =====
    // Everything moves on the beat. Set off on the beat and you go further.
    5: {
        key: 'wedding', zh: '婚礼', room: 6, name: 'The Wedding',
        pitch: 'Corks, cake and Uncle Bob. Everything moves on the beat: set off on the beat and you fly.',
        quest: { count: 'beats', of: 20, text: 'Set off on the beat 20 times', zh: '踩着拍子出发 20 次' },
        keep: { icon: '🖼️', name: 'The photograph', zh: '合影', text: 'Nobody is looking at the camera. Best one of the day.', zhText: '没人看镜头，却是那天最好的一张。' },
        goal: 31000, beatMs: 520,
        pace: { first: 20, crowd: 35, spawnEvery: 164, deadlineEvery: 11000, firstDeadlines: 0, clutchEvery: 10000 },
        events: [[6, 'freeze'], [12, 'ring'], [20, 'freeze'], [26, 'ring']],
        week: { from: 14, each: 4 },
        sky: [[0, 'garden'], [12, 'party'], [22, 'lastsong']], clear: 'garden',
        look: { email: ['🥂', '💐', '🍰'], call: ['🎤'], meeting: ['🕺'], deadline: ['🍾'], replyall: ['💃'] },
        moves: { '🥂': 'beat', '💐': 'beat', '🍰': 'beat', '🎤': 'blare', '🕺': 'sway', '🍾': 'drive' },
        helper: '👧', boss: '🎂', lost: '😴', over: 'LAST DANCE', cause: 'Carried out by:',
        lines: {
            graze: ['SMOOTH!', 'TWIRL!', 'ON THE BEAT!', 'OPA!', 'STILL GOT IT!', 'THOSE HIPS!', 'CHEERS!'],
            bowled: ['♪ BOOM', 'CHEERS!', 'OFF THE FLOOR!', 'CATCH!', 'SECOND HELPING!'],
            replied: ['TOASTED ✓', 'RSVP\'D ✓', 'SEATED ✓', 'THANKED ✓'],
            chatter: {
                email:    ['One more glass!', 'Catch the bouquet!', 'Have some cake!', 'Who are you again?'],
                call:     ['Speech! SPEECH!', 'Is this thing on?'],
                meeting:  ['Watch THIS move!', 'I taught them that!', 'Remember Majorca?!'],
                deadline: ['*fizzing*', 'POP INCOMING!!']
            },
            intern: ['*throws petals*', 'You can\'t catch me!', '*has had three cakes*'],
            death: {
                email:    ['Agreed to one more glass.', 'The bouquet chose you. Hard.'],
                call:     ['Handed the microphone. Unprepared.'],
                meeting:  ['Pulled onto the floor by Uncle Bob.'],
                deadline: ['Stood in front of the good champagne.'],
                replyall: ['Joined the conga line. Never left it.'],
                boss:     ['There was always one more tier.']
            }
        },
        shouts: { freeze: '📸 SAY CHEESE — NOBODY MOVE', ring: '⚠ CONGA LINE ⚠', clear: '🎉 THEY\'RE PLAYING YOUR SONG!!! 🎉', next: '' },
        days: [
            ['SPEECH', 'UNCLE BOB HAS A FEW WORDS.'],
            ['SLIDES', 'THERE ARE SLIDES.'],
            ['KARAOKE', 'WHO GAVE HIM THE MICROPHONE?'],
            ['1 MORE!', '“ONE MORE SONG!!!”']
        ],
        milestones: { 10: 'THE FLOOR IS YOURS!', 24: 'SHOES OFF!' },
        endings: { self: 'You lost your place three times. There wasn’t a dry eye.', both: 'It wrote the first half. They remember when you put the paper down.', ai: 'The speech was perfect. Nobody put down their phone.' },
        scale: [261.63, 329.63, 392, 523.25, 440, 392, 329.63, 392], // C major, with a swing
        voice: 'triangle',
        beat(i) { if (i % 2 === 0) Sfx.tone('triangle', 120, 50, 0.12, 0.7); else for (const at of [0, 0.025]) Sfx.tone('square', 2100, 1100, 0.03, 0.06, at); }
    },

    // ===== 6. THE CORRIDOR: pushing your father's wheelchair =====
    // Heavier, and slow to turn. He thinks it is the best thing that has happened all week.
    6: {
        key: 'ward', zh: '走廊', room: 7, name: 'The Corridor',
        pitch: 'Your father, a wheelchair, and one long corridor. It is heavy and slow to turn. He wants to go faster.',
        quest: { none: 'dashes', text: 'A smooth ride: get there without a dash', zh: '平稳到达：全程不冲刺' },
        keep: { icon: '👴', name: 'His chair', zh: '他的轮椅', text: 'He still says it was the fastest in town.', zhText: '他至今说，那是全城最快的一辆。' },
        goal: 41000, cart: true,
        pace: { first: 21, crowd: 38, spawnEvery: 146, deadlineEvery: 11700, firstDeadlines: 0, clutchEvery: 9000 },
        events: [[6, 'freeze'], [13, 'ring'], [22, 'freeze'], [30, 'ring'], [36, 'freeze']],
        week: { from: 18, each: 5.5 },
        sky: [[0, 'ward'], [14, 'nightshift'], [30, 'smallhours']], clear: 'discharge',
        look: { email: ['📋', '💊', '🩹'], call: ['🖥️'], meeting: ['🛏️'], deadline: ['🚑'], replyall: ['🎫'] },
        moves: { '📋': 'flip', '💊': 'bounce', '🩹': 'stomp', '🖥️': 'blare', '🛏️': 'sway', '🚑': 'drive' },
        helper: '👩‍⚕️', boss: '🧾', lost: '😴', over: 'SIT DOWN A MINUTE', cause: 'Held up by:',
        lines: {
            graze: ['HA! AGAIN!', 'FASTER!', 'WHEEE!', 'LEFT! LEFT!', 'MIND THE PAINT!', 'I TAUGHT YOU THAT!', 'SHORTCUT!'],
            bowled: ['DISCHARGED!', 'SIGNED!', 'NEXT!', 'OUT OF THE WAY!', 'STAT!'],
            replied: ['FILED ✓', 'MEASURED ✓', 'CHARTED ✓', 'SCHEDULED ✓'],
            chatter: {
                email:    ['Sign here. And here.', 'Twice a day!', 'This may sting.', 'Date of birth?'],
                call:     ['beep.', 'beep. beep.', 'BEEP BEEP BEEP!'],
                meeting:  ['Coming through!', 'Wrong floor?', 'Mind the wheels!'],
                deadline: ['WEE-OO WEE-OO!!', 'MAKE WAY!!']
            },
            intern: ['I\'ll take the paperwork!', 'Go. I didn\'t see you.', 'Visiting hours? What hours?'],
            death: {
                email:    ['Form 27B was the wrong form.', 'Read the side effects. All of them.'],
                call:     ['Listened to one beep too many.'],
                meeting:  ['Lost a race against a bed.'],
                deadline: ['Did not make way.'],
                replyall: ['Now serving: 47. You are 812.'],
                boss:     ['Reached the bottom of the bill. There is a second page.']
            }
        },
        shouts: { freeze: '🤫 QUIET PLEASE — DOCTOR\'S ROUND', ring: '⚠ NOW SERVING: NOT YOU ⚠', clear: '🚪 THE DOOR TO THE GARDEN!!! 🚪', next: '' },
        days: [
            ['PAGE 1', 'THE BILL. PAGE ONE.'],
            ['PAGE 9', 'THERE IS AN ITEM CALLED “ITEM”.'],
            ['27B', 'YOU NEED FORM 27B TO GET FORM 27B.'],
            ['TOTAL', 'THIS IS NOT THE FINAL AMOUNT.']
        ],
        milestones: { 10: '“THIS IS MORE LIKE IT!”', 25: '“DON\'T TELL THE NURSE!”' },
        endings: { self: 'He used to push you like this.', both: 'It pushed the chair. You held his hand.', ai: 'It logged every heartbeat. It never held his hand.' },
        scale: [196, 246.94, 293.66, 329.63, 293.66, 246.94, 220, 246.94], // G major, at walking pace
        voice: 'sine',
        beat(i) { if (i % 4 === 0) Sfx.tone('sine', 988, 988, 0.07, 0.05); if (i % 2 === 0) Sfx.tone('triangle', 98, 82, 0.16, 0.4); } // a monitor, somewhere
    },

    // ===== 7. THE QUIET HOUSE: your mother is forgetting =====
    // Everything you ever ran from comes back, with its face missing. The color drains from the room;
    // every near miss brings back some of it, and one word.
    7: {
        key: 'memory', zh: '安静的房子', room: 8, name: 'The Quiet House',
        pitch: 'Your mother is forgetting. The color drains from the house, and every near miss brings a little of it back.',
        quest: { count: 'grazes', of: 8, text: 'Bring back 8 memories', zh: '找回 8 段记忆' },
        keep: { icon: '🚪', name: 'The blue door', zh: '蓝色的门', text: 'She forgot the address. Never the color.', zhText: '她忘了地址，没忘颜色。' },
        goal: 21000, fades: true,
        pace: { first: 34, crowd: 64, spawnEvery: 93, deadlineEvery: 5700, firstDeadlines: 0, clutchEvery: 11000 },
        events: [[6, 'freeze'], [10, 'ring']],
        week: { from: 12, each: 2 },
        sky: [[0, 'teatime'], [8, 'fog']], clear: 'remembered',
        look: { email: ['📧​', '🍼​', '⚽​', '🎵​'], call: ['🦆​', '📞​'], meeting: ['🧸​', '📅​'], deadline: ['🚗​'], replyall: ['🧱​'] }, // the zero-width mark keeps the old emoji but names the faceless model
        moves: { '📧​': 'drift', '🍼​': 'drift', '⚽​': 'bounce', '🎵​': 'drift', '🦆​': 'waddle', '📞​': 'drift', '🧸​': 'sway', '📅​': 'sway', '🚗​': 'drive' },
        helper: '👵', boss: '🕰️', lost: '😴', over: 'WHERE WAS I?', cause: 'Slipped away:',
        lines: {
            graze: ['THE BLUE DOOR!', 'SUNDAYS!', 'HIS LAUGH!', 'TOMATO SOUP!', 'THE SEA!', 'APRIL!', 'YOUR FIRST TOOTH!', 'THAT SONG!', 'THE RED COAT!'],
            bowled: ['THERE YOU ARE!', 'I KNOW YOU!', 'OF COURSE!', 'IT\'S YOU!', 'YES! YES!'],
            replied: ['INDEXED ✓', 'TAGGED ✓', 'BACKED UP ✓', 'RETRIEVED ✓'],
            chatter: {
                email:    ['…', 'What was I for?', 'It had a name.', 'Wasn\'t there a…'],
                call:     ['Hello? Who is it?', '…hello?'],
                meeting:  ['Is it Tuesday?', 'We\'ve met?'],
                deadline: ['Quick, before I forget—', 'Where was I going?!']
            },
            intern: ['Oh! I know this one!', 'That was the summer it rained!', 'She loved to dance, you know.'],
            death: {
                email:    ['Walked into a room and forgot why.'],
                call:     ['Answered. Nobody remembered who called.'],
                meeting:  ['It was on the tip of your tongue.'],
                deadline: ['Left in a hurry. For somewhere.'],
                replyall: ['Everything came back at once.'],
                boss:     ['Ran out of yesterdays.']
            }
        },
        shouts: { freeze: '💭 …WHAT WAS I SAYING?', ring: '⚠ EVERYTHING AT ONCE ⚠', clear: '🌷 SHE\'S SMILING AT YOU!!! 🌷', next: '' },
        days: [
            ['WHEN', '“IS IT MORNING?”'],
            ['WHERE', '“THIS ISN\'T MY HOUSE.”'],
            ['WHO', '“HAVE WE MET?”'],
            ['…', '“…”']
        ],
        milestones: { 9: '“YOU HAVE KIND EYES.”' },
        endings: { self: 'She forgot your name. Her hand didn’t.', both: 'It told her your name. You told her again.', ai: 'It remembers everything. She asked: who are you?' },
        scale: [329.63, 392, 493.88, 440, 392, 329.63, 293.66, 329.63], // E minor, a tune with gaps
        voice: 'sine'
    },

    // ===== 8. EMPTY BATTERY: now you carry it =====
    // The AI has run out of power. Q does nothing: it is in your arms.
    8: {
        key: 'desert', zh: '电池耗尽', room: 9, name: 'Empty Battery',
        pitch: 'It ran for you all your life. Now its battery is empty, and it is a long way home. Your turn to carry.',
        quest: { count: 'rampages', of: 1, text: 'Charge the robot up and wake it', zh: '给机器人充满电，唤醒它' },
        keep: { icon: '🤖', name: 'The robot', zh: '机器人', text: 'Fully charged. It likes to watch you do things yourself.', zhText: '电满了。它喜欢看你自己来。' },
        goal: 31000, offline: 'Battery 0%', fuel: '🔋',
        pace: { first: 24, crowd: 42, spawnEvery: 129, deadlineEvery: 9200, firstDeadlines: 0, clutchEvery: 9500 },
        events: [[6, 'freeze'], [12, 'ring'], [20, 'freeze'], [26, 'ring']],
        week: { from: 14, each: 4 },
        sky: [[0, 'glare'], [11, 'dust'], [22, 'afterglow']], clear: 'stars',
        look: { email: ['🔩', '🪫', '🥫'], call: ['🌪️'], meeting: ['📡'], deadline: ['🛰️'], replyall: ['🛸'] },
        moves: { '🔩': 'bounce', '🪫': 'stomp', '🥫': 'shake', '🌪️': 'whirl', '📡': 'sway', '🛰️': 'roll' },
        helper: '🌱', boss: '🧲', lost: '😴', over: 'OUT OF BREATH', cause: 'Stopped by:',
        lines: {
            graze: ['+1%', 'BZZT?', 'BEEP!', '+2%', 'IT BLINKED!', 'HOLD ON!', 'STILL WARM!'],
            bowled: ['RECYCLED!', 'OUT OF OFFICE!', 'SCRAP!', 'UNPLUGGED!', '404!'],
            replied: ['—'],
            chatter: {
                email:    ['*clink*', 'Low battery.', 'Best before 2091.'],
                call:     ['WHOOOOSH', '*sand, everywhere*'],
                meeting:  ['Searching for signal…', 'Is anybody there?'],
                deadline: ['DE-ORBITING!!', 'LOOK UP!!']
            },
            intern: ['*a leaf*', '*growing, regardless*', '*the only green for miles*'],
            death: {
                email:    ['Tripped over the twenty-first century.'],
                call:     ['Sand. In everything.'],
                meeting:  ['Stopped to listen. Nobody was calling.'],
                deadline: ['Hit by a satellite. It had one bar left.'],
                replyall: ['Delivered to the wrong address, by drones.'],
                boss:     ['It came for the robot. You were holding on.']
            }
        },
        shouts: { freeze: '🌫 THE WIND DROPS', ring: '⚠ DELIVERY DRONES. STILL DELIVERING. ⚠', clear: '🌠 THE DUST IS CLEARING!!! 🌠', next: '', rampage: '🔋 IT\'S AWAKE!!! 🔋' },
        days: [
            ['SCRAP', 'COLLECTION DAY. IT WANTS THE ROBOT.'],
            ['PULL', 'DON\'T LET GO.'],
            ['PULL!', '“IT\'S ONLY A MACHINE.”'],
            ['LET GO', 'NO.']
        ],
        milestones: { 10: 'ITS LIGHT BLINKED!', 24: '“WHY… DID YOU… COME BACK?”' },
        endings: { self: 'It asked why you came back. You said the light was still on.', both: 'It asked why you came back. You said the light was still on.', ai: 'It asked why you came back. You said the light was still on.' },
        scale: [146.83, 174.61, 220, 261.63, 220, 196, 174.61, 130.81], // D minor, wide and empty
        voice: 'triangle',
        beat(i) { if (i % 8 === 0) Sfx.tone('sine', 73.4, 65, 0.6, 0.6); if (i % 8 === 5) Sfx.tone('square', 1320, 1320, 0.04, 0.04); } // a heartbeat, or a fan bearing
    },

    // ===== 9. THE FIRST FOREST: before offices, before music, before words =====
    // No signal: the AI does not work here. Fires are lit around the clearing as you hold on.
    9: {
        key: 'forest', zh: '最初的森林', room: 5, name: 'The First Forest',
        pitch: 'No signal, no autopilot. A torch, the dark, and where all the running began.',
        quest: { count: 'dodged', of: 55, text: 'Shake off 55 shadows', zh: '甩开 55 个黑影' },
        keep: { icon: '🔥', name: 'The fire', zh: '炉火', text: 'The first one was lit so that somebody could find the way back.', zhText: '第一堆火，是为了让人找到回来的路。' },
        goal: 41000, offline: 'No signal',
        pace: { first: 22, crowd: 39, spawnEvery: 145, deadlineEvery: 12000, firstDeadlines: 0, clutchEvery: 9000 },
        events: [[6, 'freeze'], [13, 'ring'], [22, 'freeze'], [30, 'ring'], [36, 'freeze']],
        week: { from: 18, each: 5.5 },
        sky: [[0, 'jungle'], [13, 'mist'], [26, 'embers']], clear: 'firstlight',
        look: { email: ['🍄', '🪲', '🐸'], call: ['🐍'], meeting: ['🐗'], deadline: ['🐅'], replyall: ['🐺'] },
        moves: { '🍄': 'bounce', '🪲': 'fly', '🐸': 'leap', '🐍': 'slither', '🐗': 'stomp', '🐅': 'drive' },
        helper: '🐒', boss: '🦖', lost: '😴', over: 'REST NOW', cause: 'What caught you:',
        lines: {
            graze: ['STILL HERE!', 'FASTER!', 'NOT TONIGHT!', 'ALIVE!', 'KEEP GOING!', 'BREATHE!'],
            bowled: ['EXTINCT!', 'BACK IN THE CAVE!', 'SHOO!', 'FOSSIL!', 'NATURAL SELECTION!'],
            replied: ['NO SIGNAL'],
            chatter: {
                email:    ['*rustle*', '*croak*', '*glows menacingly*'],
                call:     ['Sssstay…', 'Ssssoft landing.'],
                meeting:  ['*snort*', '*was here first*'],
                deadline: ['*the grass stops moving*', 'GRRRRR!!']
            },
            intern: ['*throws a banana*', '*your cousin, technically*', '*invents tools*'],
            death: {
                email:    ['Ate the wrong mushroom. Somebody had to find out.'],
                call:     ['It was not a vine.'],
                meeting:  ['A disagreement with a pig.'],
                deadline: ['Heard a twig snap. It was not a twig.'],
                replyall: ['One wolf in front. Never just one.'],
                boss:     ['Sixty-six million years too early.']
            }
        },
        shouts: { freeze: '🌑 THE FOREST HOLDS ITS BREATH', ring: '⚠ EYES. ALL AROUND YOU. ⚠', clear: '🌅 FIRST LIGHT!!! 🌅', next: 'KEEP THE FIRE GOING.' },
        days: [
            ['THUMP', 'BEFORE MONDAY, THERE WAS THIS.'],
            ['THUMP!', 'IT HAS SMALL ARMS AND NO PATIENCE.'],
            ['HUNGRY', 'IT SKIPPED BREAKFAST.'],
            ['ROAR', 'DO NOT LOOK BACK.']
        ],
        milestones: { 10: 'THE FIRE IS STILL LIT!', 25: 'SOMEONE LIVED THROUGH THIS. THAT\'S WHY YOU\'RE HERE.' },
        endings: { self: 'Every light is someone who kept running.', both: 'Every light is someone who kept running.', ai: 'No signal out there. This one was all you.' },
        scale: [110, 130.81, 146.83, 164.81, 196, 164.81, 146.83, 130.81], // low A minor, like a bone flute
        beat(i) { if ([0, 3, 4, 6].includes(i % 8)) Sfx.tone('triangle', i % 8 ? 120 : 90, 45, 0.18, i % 8 ? 0.55 : 0.9); if (i % 8 === 7) Sfx.tone('square', 800, 500, 0.03, 0.06); } // skin drums
    }
};

// Where the run's clock stands when a level is started directly: after everything before it
Object.values(LEVELS).reduce((at, level) => { level.start = at; return at + level.goal; }, 0);
