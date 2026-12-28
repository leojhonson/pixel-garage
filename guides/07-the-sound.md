# 07. The sound, worked out like the picture

There's no recording anywhere in this project. Every clank is arithmetic, and it ends as 44,100 numbers a second for the left ear and as many for the right. That sounds like the hard way, and it has one huge advantage: the sound can read the same timetable as the picture.

Print a level report and a WAV file for any film:

```
node tools/snd.mjs rosso dance
```

The files land in `.scratch/sound/` inside the project. Add `--stems` and you also get every group on its own (motor, hits, feet, music and so on), which is the quickest way to find out what's making that noise.

| File | What's in it |
|---|---|
| `engine/clock.js` | `cues()`, the list of everything audible, in seconds |
| `engine/sound-kit.js` | noise, filters, ringing metal, echo, the loudness meter |
| `engine/sound-machine.js` | motor, servo, ratchet, latch, lock, footfall |
| `engine/sound-band.js` | the instruments |
| `engine/sound-score.js` | the music, one page per move |
| `engine/synth.js` | the mixing desk: who's heard, where and how loud |

## One list for eyes and ears

`cues(move, parts)` walks through the same seat table that moves the panels. Each panel gives a latch when its catch goes, a movement while it travels and a lock when it lands. Then come the things that belong to the body: the motor, two footfalls, the ripple of armour, the eyes. Rosso's dance film has 225 of these, about a hundred on the way up.

So when you move a door by a tenth of a second in `bots/rosso.js`, its clank moves too. You can't forget it.

`power` runs from 0 to 1 and grows with the size of the panel. For a lock it's `0.35 + 0.65 * size`. Rosso's bonnet has a size of 0.721, so its lock has a power of 0.82. A lamp has 0.48.

## A knock

Hit a bell and it keeps one clear note. Hit a car door and you get a clatter with no note in it. The difference is in how the ringing tones are spaced. In a bell or a string they're nearly whole multiples of the lowest one, and your ear glues them together. In a flat sheet of metal they're not, and it hears a crowd.

For a plate the tones sit at

```
f(i, j) = f0 * (i² + j² a²) / (1 + a²)       i and j are 1, 2, 3 ...
```

where `a` is how narrow the sheet is and `f0` the lowest tone. `plate()` in `sound-kit.js` does this, takes the lowest sixteen, and nudges each by up to 2.5 percent because no real panel is perfect.

### Rosso's bonnet

It's sheet metal, and for sheet `modesFor()` sets

```
f0 = 135 + 210 * (1 - power) + (0 to 30 at random)
```

Bigger panel, more power, lower tone. With power 0.82 that's 135 + 38 = 173, plus 15 for the middle of the dice: 188 Hz. For `a` the dice run from 0.55 to 0.80, so take 0.675, and `a²` is 0.456.

```
(1,1)   (1 + 0.456) / 1.456 = 1.00       188 Hz
(1,2)   (1 + 1.823) / 1.456 = 1.94       365 Hz
(2,1)   (4 + 0.456) / 1.456 = 3.06       576 Hz
(1,3)   (1 + 4.101) / 1.456 = 3.50       659 Hz
(2,2)   (4 + 1.823) / 1.456 = 4.00       752 Hz
```

Compare that with a string at 188: 376, 564, 752. Close enough to be uncomfortable, and that slightly sour spacing is what says sheet metal. The lowest tone dies away with a time constant of 0.12 seconds and the higher ones go sooner.

To make a tone ring you don't need a sine wave. You need something you can hit. `ring()` uses the smallest one there is, a number that remembers its last two values:

```
y = 2 r cos(w) * y1 - r² * y2 + push
w = 2π f / 44100          r = e^(-1 / (d * 44100))
```

Leave it alone and it's silent. Give it a short push and it swings at `f` and dies away over `d` seconds. One of these per tone, all given the same push, and you've got a panel.

### What else is in a lock

`lock()` lays several of these on top of each other, because a door shutting is more than a panel ringing:

1. the bolt, a hard contact of about a fifth of a millisecond, ringing at 1,900 to 2,700 Hz
2. a spit of noise, gone in 3 thousandths of a second
3. the panel itself, with two quick bounces 9 to 27 milliseconds after the hit
4. a low thud that falls from about 145 Hz to 60. You feel this one more than you hear it
5. the latch dropping behind the bolt, 32 to 55 milliseconds later
6. on the important ones, a faint after-ring tuned to the key of the music

The after-ring takes its pitch from the chord of the piece, so the clanks don't fight the tune.

What a part is made of comes from its name. `stuff()` turns `lamp` and `screen` into glass, `bumper` into chrome, `wheel` into a wheel, `sill` and `floor` into iron, and everything else into sheet. Chrome uses the tones of a tube, longer and clearer. Glass starts at 620 Hz and up.

## Joints and the motor

A **servo** is a whine whose pitch follows its speed. The speed goes up, stays, comes down, and the pitch goes from a low number to a high one and back along with it. On top of the main tone `servo()` adds a second copy 0.7 percent higher (the two beat against each other), a few overtones and a gear whine at about five times the pitch. Then it's bent a little by `tanh`, so it growls under load.

A **ratchet** is seven slightly different clicks, played slow, fast, slow, from roughly 13 a second to 40 and back. Every other tooth is stronger. Seven are enough that you never hear the same one twice in a row.

The **motor** is the nicest one. There's no engine sound in it. Each time a cylinder fires, a short push is sent into a pipe, and the pipe answers with an echo of itself, upside down and quieter. That's all `motor()` does, and the note comes out by itself.

```
firings per second = rpm / 60 * firings per turn
Rosso, six cylinders    760 / 60 * 3 = 38
Verde, flat four        880 / 60 * 2 = 29
```

The six has two pipes of nearly the same length (6.1 and 6.4 thousandths of a second for a round trip) and beats evenly. The flat four has a short one and a long one (5.2 and 7.9), and its four firings aren't equally strong, so it limps along with that uneven putter. Change those numbers and you have a different engine.

A **note** is worked out from its number on a piano, with 69 for the A above middle C:

```
f = 440 * 2^((n - 69) / 12)
```

The dance is in E, and its lowest E is number 40. That's 440 * 2^(-29/12) = 82.4 Hz.

## You can't listen to a hundred things

The first time all the cues were played at the volume they'd earned, it was just noise. Thirty-three locks in two and a half seconds sound like a drawer of cutlery falling down the stairs.

So `rank()` in `synth.js` picks. It goes through the locks from the heaviest down. A lock with a power over 0.45 and no other leader within a quarter of a second leads. One with no leader or helper within 0.085 seconds helps. Everything else becomes a little tick.

| Change to robot | locks | leaders | helpers | ticks |
|---|---|---|---|---|
| Verde | 31 | 8 | 4 | 19 |
| Crema | 33 | 8 | 5 | 20 |
| Rosso | 33 | 7 | 6 | 20 |
| Azzurro | 35 | 8 | 6 | 21 |

Leaders are laid down at 0.72, helpers at 0.31, ticks at 0.11. In decibels, that puts a helper 7 below a leader and a tick 16 below, before their size counts.

![The waveform of Rosso's change with every landing marked](pictures/sound-change.png)
*The change on its own, 6.4 seconds. The ticks along the bottom are the twenty you're not supposed to notice.*

Of the leaders, one about every half second is an accent. For Rosso that's the door at 1.54, a front wing at 2.18, the bonnet at 3.33 and the wing again at 3.97 when it locks onto the forearm.

### The breath before the hit

If you want a bang to be louder and you're already at the ceiling, make what's before it quieter. For 75 thousandths of a second before each accent the machine and the music dip to 38 percent. Footfalls get a longer and deeper one.

![A close-up of 0.4 seconds around the bonnet's lock, with the dip just before it](pictures/sound-breath.png)
*In numbers: -18 dB before, -24 in the gap, -13 in the first moment of the hit. Nobody hears the gap. They hear a heavier bonnet.*

## Where it is

Each sound goes to two ears with a gain for each. If `p` runs from -1 (left) to 1 (right):

```
angle = (p + 1) * 45 degrees
left  = 1.414 cos(angle)       right = 1.414 sin(angle)
```

In the middle both are 1. A lock on an `L` part is laid at -0.45, which gives an angle of 25 degrees, 1.28 on the left and 0.59 on the right. That's about 6.7 dB of difference, clear but not silly.

`L` goes to the left ear, because that's where you see it: the robot faces you, and its `L` parts are on the left of the screen. For a while this was the wrong way round, and nobody spotted it by looking at the code. It turned up when the two channels were measured against the picture. If you add a sound by hand in `perform()`, check which side of the screen it belongs to.

The ending of the name decides. There's one exception written into `cues()`: the rear bumper is called `bumperR`, R for rear, and it belongs in the middle. If you name a middle part something that ends in `L` or `R`, add it there, or it'll wander off to one side.

## A small courtyard

Dry sounds feel like they're inside your head. `court()` puts them somewhere. First come six separate reflections, 13 to 83 thousandths of a second after the sound, some from the left and some from the right: the walls. Then eight delay lines feed each other for the soft tail, which takes 1.15 seconds to fall by 60 dB. High tones are swallowed sooner than low ones, as they are by plaster.

The music gets a second, slightly longer room of 1.7 seconds. The machine and the walls get the same one for all four cars, so they belong to the same place. The music never drowns the machine: it sits at 0.62 under the change and steps up in front when the move begins, to between 0.74 (salute) and 1 (heart).

## The music, briefly

Each move has a page in `BOOK`: a pulse, a key and four chords for the way up. The wave is in G at 0.36 seconds a beat, the heart in E flat at 0.30, the dance in E minor at 0.25, the salute in B flat at 0.30. All four share the same three notes as a motif, the fifth, the tonic and the third, so they sound like a family.

The chords climb while the car rises. Just before the last foot lands everything holds, then an open chord with no third in it. The third arrives with the final plate at 5.95 seconds. You don't need to know any theory to hear that something has just been finished.

## How loud

Peaks don't tell you how loud something feels. A single click can have the same peak as a whole orchestra. So the target is loudness as an ear averages it, in LUFS, and `loudness()` measures it like this:

1. lift the highs a bit and cut the deep lows, about the way an ear does
2. average the power over 0.4 seconds, a new average every 0.1
3. throw out the silence, everything under -70
4. take the average of what's left, throw out everything more than 10 under that, and average again

All films aim for -15, with peaks held under -1.5 dB (that's 0.84 of full scale). A limiter looks 3 thousandths of a second ahead and turns the level down before a peak arrives. Turning things down makes the whole a bit quieter, so it measures again and corrects, three times over.

```
rosso dance  23.20 s in 6.1 s   -15.01 LUFS   peak   -1 dB   limiter at most   -5 dB   dc 1.6e-5
```

What to look at in that line: loudness within a few tenths of -15. The peak is rounded, so -1 or -2 are both fine. On our four films the limiter bites 3 to 5 dB at the worst moment. If yours says much more, one sound is far too loud and is squashing everything around it. The table under it shows the level and the peak for each half second. The quietest rows in ours are about -35, in the last half second. A row like that in the middle of a film is a hole.

And the loop: whatever still rings at the end is laid over the beginning. `Reel` does that by itself, it's a tape glued into a ring.

## Measuring isn't hearing

All of the above can be checked with numbers, and all of it can be right while the result is still unpleasant. A meter knows that the bonnet is at -13 dB. It has no idea whether it sounds like a bonnet.

So be honest about it. If you can't listen, say so when you hand the work over, and ask a person to hear it twice, on a phone speaker and on headphones. On the phone the thuds disappear, and you find out whether the clanks can carry the scene alone. On headphones you find out whether something hisses.
