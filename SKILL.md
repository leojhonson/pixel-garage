---
name: pixel-garage
description: "Turns a vehicle or gadget into a robot and back, panel by panel, as pixel art with sound: short looping films and a one-file playable page, all in plain JavaScript with no 3D files, image generators or samples. Shapes the car from a few curves, cuts its skin into real panels, hides a folded skeleton inside, and moves every panel on a bone. Use when someone wants a car, truck, bike, boat, plane or object that transforms into a robot or character, a pixel-art transformation video or loop, a new car, robot or move for this garage, or a tap-to-transform toy. Not for photoreal video or for editing existing footage."
license: MIT
---

# Pixel garage

You're going to take a car apart in front of people and have them believe it. Not much is needed for that. The car has to be a car they'd like to own, every piece has to go somewhere, and it all has to feel heavy.

Everything here is computed: shapes from curves, colours from short ladders, sound from formulas. You need Node 20 and `ffmpeg`, nothing else.

## How it works, in one breath

A car body is a function that says how far a point is from the skin. It becomes a mesh, the mesh is cut into about 17 panels, and trim is bolted on. A skeleton a bit over half size lies folded inside the closed car. Each panel is fixed to one of its bones from the start. When the back wheels push, the middle climbs, the front half hangs down and becomes the chest, the rear half becomes the legs. Each panel then only has to pop its catch, swing or slide a little, and lock. One table of times drives the picture and the sound.

## What are you making?

| They ask for | Do this |
|---|---|
| a film of a car that's here, with any move | `node scripts/film.mjs rosso salute` |
| a new car or other vehicle | the eight steps below, starting from the nearest file in `cars/` |
| a new move | [guide 6](guides/06-the-moves.md), then steps 6 to 8 |
| a change to the page | [guide 8](guides/08-the-page.md) |
| the method in another project | [PROMPT.md](PROMPT.md) |

## The rules that matter

Each of these is here because breaking it looked bad.

1. **Bones travel, panels ride.** A panel that crosses the picture by itself looks like it's on a string. Rosso's bonnet travels 4.20 m and does 0.48 m of it by itself. If your panels swarm, change the bone they ride (`ride`) before you touch a single time.
2. **Nothing fades and nothing is swapped.** The bonnet you see leave is the bonnet you see arrive, with its louvres on.
3. **The car comes first.** Stay on the closed car until you'd hang a picture of it on the wall. No robot has ever saved a dull car.
4. **Squat, push, step.** The springs go down 5.5 cm before anything opens. The back wheels really roll. Each foot takes one real step and the other one doesn't slide a millimetre.
5. **One after another.** Panels start at different times and lock at different times, so there's always one thing to follow.
6. **The body does the acting.** No heart symbols, notes, captions or cursors. If the outline alone doesn't say it, the pose is wrong.
7. **It never stands completely still.** Breathing every 2.4 seconds, a blink of 0.13. A frozen robot looks like a stuck film.
8. **Two pixel sizes.** Garden 180 wide, car and robot 540. The step has to be a whole number.
9. **Colours come from the ladders** in `engine/palette.js`, seven steps each, cool in the dark and warm in the light. Don't invent one in the middle of a drawing routine.
10. **The first picture is the last picture**, and the sound joins up too.
11. **Make it your own.** An era and a body type, never one maker's car. No badges, no names, and a robot that's nobody's film character.

## Eight steps to a new car

**1. Write four lines.** What car (era, body type, one colour), who it is, what it does, where it stands. "A yellow 1930s taxi, patient, seen it all, waves, stands by a lamp post." If two of your cars could swap lines, do them again.

**2. Shape the body.** Read [guide 1](guides/01-the-car-shape.md). Copy the nearest car, set the wheels, then the side line, the underside, the width, the wings, the cabin. After each change:

```
node tools/car.mjs <car> car.png
```

and look at all four views. Fix things in this order: roof height, bonnet length, wing height, width at the ends, wheel size. The roof is nearly always too high at first. Our four are between 1.24 and 1.37 m.

**3. Cut it and dress it.** Read [guide 2](guides/02-cutting-the-panels.md). Put careful shapes first in `cuts` and the leftovers last. Then add bright window frames, round lamps with a bowl behind the glass, seats, wheels, bumpers. That's what turns a smooth shape into an old car. `node tools/numbers.mjs <car>` tells you whether a panel came out empty.

**4. Build the robot.** Read [guide 3](guides/03-the-robot.md). Leg length and shoulder width first, then the head, then the metal. Draw it next to the others. Then write one row per panel in the seat table: which bone it rides, how it swings, where it locks.

```
node tools/seat.mjs <car> robot.png
```

**5. Make it fold.** Read [guide 4](guides/04-the-fold.md), all of it. Set `nest` so that the ribs lie under the bonnet, pick `ride` for each part, then do the hinges, and the times last.

```
node tools/seat.mjs <car> change.png 0.2,0.35,0.5,0.7,1
node tools/times.mjs <car>
node tools/check-shift.mjs <car>
```

Look twice at anything that moves more than 0.12 m or turns more than 10 degrees between two pictures. A planted foot must slip 0.000.

**6. Check the move.** `node scripts/sheet.mjs <car> <move> move`, shrunk until it's thumbnail size. Can you still name it? Arms differ from robot to robot, so a hand that met one brow will miss another.

**7. Look at the whole film.** `node scripts/sheet.mjs <car>`, then go through [guide 9](guides/09-check-your-work.md). Then get someone fresh. If you can start another agent, give it the sheet, the film and that guide, no history, and ask for faults with the worst first. Expect to go round three to six times.

**8. Hand it over.** Add the car to `cars/index.js`, give it its colours in `page/template.html` (guide 8), and:

```
node scripts/test.mjs <car>
node scripts/film.mjs <car>
node scripts/build-page.mjs --fresh
node scripts/test.mjs page
```

Then say what you looked at and what you couldn't judge. You can measure the sound but not hear it, and the page test can't see the layout. Ask a person for both.

## When something looks wrong

| You see | Try |
|---|---|
| panels swarm round the body | a different `ride` |
| one panel spins wildly | take its turn in two steps |
| a lamp hangs in the air | `with: 'wingF'`, so that it stays in its wing |
| chrome lands in a strange place | the body under it. Trim is laid by a ray from the front, the side or above, and something is in its way |
| everything looks like plastic | the dark hedge in `world()`, which is what chrome and paint mirror |
| the car seems to float | the dark patch right under it |
| the change sounds like a drawer of cutlery | too many locks at the same level, see `rank()` in `engine/synth.js` |

There's a longer list in guide 9.

## Where things are

```
cars/      a car: curves, cuts, trim, paint, garden        index.js lists them
bots/      a robot: its seat table                         looks.js has bones, builds and heads
engine/    math, solids                                    curves, fields, meshes, cutting
           coachwork, fittings, forge, metal, faces        car bodies, trim, the metal of the robots
           robot, shift, moves, clock                      knees and elbows, the fold, the gestures, the times
           raster, hero, ground, dust, palette, stage      the painter that makes the films
           card, settle, pack                              the painter and the packing for the page
           synth, sound-*                                  motor, clanks, music, mixing desk
page/      the page before it's packed
scripts/   film, sheet, build-page, test
tools/     car, seat, look, pick, check-shift, snd, numbers, times
guides/    01 to 10, one topic each. Guide 10 is the story of how it was made
films/     the four finished films
```
