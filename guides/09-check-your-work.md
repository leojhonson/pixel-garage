# 09. Check your work

You can read this code all afternoon and not notice that a headlamp is hanging in the air. Make pictures and look at them, in roughly the order below. Each step catches things that would waste your time in the next one.

Rosso and its dance stand in for whatever you're working on.

## The car alone

```
node tools/car.mjs rosso car.png
```

Four views. Would you hang it on a wall? Can you tell the era and the body type if you ignore the colour? Is every window frame one clean line?

Stay here until the answers are yes. A poor car gives you a poor robot, with twenty-five chances to notice it.

## The robot alone

```
node tools/seat.mjs rosso robot.png
```

Also four views. Does each panel look as if it was made for where it sits? Can you see how an arm or a leg works? Is there car colour below the waist? If the whole car has gone to the chest, the legs look like they came from another kit.

Then put it next to the others at the same size (the picture in `films/garage.png` will do). If two robots could swap heads and nobody would notice, they're too alike.

## The change

```
node scripts/sheet.mjs rosso shift
```

Twelve pictures on one sheet, saved as `sheet-rosso-dance-shift.png` in the folder you're in. Go through it three times. First follow only the bonnet, from its place on the car to its place on the chest. Then a door. Then a wheel. Does it ever float, pass through something, or turn up somewhere without having travelled there?

Does it squat before it rises? Is there dust when a foot lands?

If something's wrong at a certain moment, zoom in on that moment:

```
node tools/look.mjs rosso dance s0.38,s0.43,s0.5 3 1 look.png
node tools/pick.mjs rosso dance 4.2 270,300 200,330
```

In the first, `s0.38` means 38 percent through the change, `b0.25` means a quarter of the way through the fold home, `m1.2` means 1.2 seconds into the move, and a bare number is seconds from the start. In the second you name a time and some pixels in the 540-pixel picture, and it tells you which part is under each. That one ends a lot of guessing. Here it says `wingFR` and `bonnet`.

### Now let a machine look

```
node tools/check-shift.mjs rosso
```

It walks through the change 60 times a second, both ways, which can take up to a minute per car. What it prints, and when to worry:

| Line | What it is | Our four cars | Look twice at |
|---|---|---|---|
| `jump/frame` | the furthest a part moves from one picture to the next, in metres | up to 0.09 going up, 0.11 going home | anything over 0.12 |
| `turn/frame` | the most a part turns between two pictures, in degrees | up to 7.2 and 8.6 | anything over 10 |
| `far from the body` | parts that touch nothing else, and by how much | fingertips, a front wing, a waist piston, 0.16 to 0.26 | a part with no carrier arm |
| `under ground` | parts below the floor | none | anything |
| `planted foot slip` | how far a standing foot slides | 0.000 | anything else |

The number after the `@` is the share of the change where it happened, so you can go straight there with `look.mjs`.

This finds things eyes miss. It found a door that turned 160 degrees between two pictures after its seat had been moved. At full speed that's one flicker, and you just think "something was odd there".

`node tools/times.mjs rosso` helps with the other question: not where it goes wrong but why. If a big panel has a large `own` number, it's riding the wrong bone. [The fold](04-the-fold.md) explains that column.

## The move

```
node scripts/sheet.mjs rosso move
```

Shrink the sheet on your screen to a quarter of its size. Can you still name the gesture? Is the working hand against empty paper, or lost in the tree? Is anything cut off when the arms go up? Does the robot freeze solid while it holds a pose? There should be a breath and a blink.

## The film

```
node scripts/sheet.mjs rosso
node scripts/test.mjs rosso
```

The sheet has 24 pictures from start to end. The first and last should be the same car on the same spot with its lamps off.

The test takes about twenty seconds per car. It checks that the film ends on the picture it began with, that no more than 30 percent of the picture changes in a tenth of a second (Rosso's worst is 17), that all 28 parts leave from and come home to their exact places, that no part goes further than 14 cm between two pictures or sinks, that the packed car on the page looks the same, and that the sound is there, doesn't clip and is as loud as the others.

## The sound

```
node tools/snd.mjs rosso dance
```

Is there a lock at each landing? Any hole longer than a second in the middle? Loudness close to -15? The rest needs ears, see [the sound](07-the-sound.md).

## The page

```
node scripts/build-page.mjs --fresh
node scripts/test.mjs page
```

The test plays every car with every move in a pretend browser, pulls the lever both ways and tries it without a graphics card. It can't see the layout. So open `index.html` yourself, on a computer and on a phone. Pick a second move while the first is still running. Drag it round. Pull the lever slowly.

## Get someone who hasn't seen it

Work on one car for long enough and you can't see it any more. You see what you meant. Here, a fresh reviewer found four faults in one go that had been in plain view, and one of them was a headlamp floating in the air.

Give them the sheet, the film and this page. That's all. Don't explain anything, don't say what you're proud of, and don't tell them what you think is weak, because then that's all they'll look at. If you're working with coding agents, start a fresh one and give it those same three things and none of the history. Ask for a list of faults with the time of each, worst first.

Then don't argue with the list. If somebody reads your salute as a headache, it's a headache.

Fix, look again, and expect to go round three to six times.

## Faults you'll probably meet

| You see | It's usually because |
|---|---|
| Parts swarm around the body | they ride the wrong bone. Fix `ride` before you touch the times |
| A panel spins wildly on the way | its seat is turned more than half a circle from where it leaves. Take the turn in two steps |
| A lamp hangs in the air for a moment | it travels alone. Give it `with`, so it stays in its wing |
| A black slab where a lamp was | the bowl behind the lamp is too deep to hide on the robot |
| Armour on the inside of the legs | knees and elbows bend opposite ways, and so do their hinges. Flip one |
| Specks near a foot | a sliver left over from a cut. Move the border a little |
| A cloud of dots on big panels | the rounding pattern is too strong |
| Orange patches on red paint | the light end of the colour ladder leaves red too early |
| Chrome looks grey | it has nothing dark to mirror. Keep the hedge in the mirrored world |
| The car floats over the ground | the deep dark right under it is missing |
| The gesture is there and nobody sees it | something of the same colour is behind the hand |
| A heart that doesn't close | the arms are too short, or a panel on the back pushes the elbows apart |
| The robot looks frozen in a pose | no breathing, no blink |
| The change sounds like one long hum | every lock has the same rank |

The ones about paint and pixels are explained in [the pixels](05-the-pixels.md), the slivers in [cutting the panels](02-cutting-the-panels.md).

When you hand it over, say what you looked at, and say what you couldn't judge.
