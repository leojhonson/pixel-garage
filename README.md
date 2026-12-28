# Pixel garage

Four vintage-style cars that stand up, turn out to be robots, do one thing (wave, make a heart, dance or salute) and fold themselves back into cars.

![Verde, Crema, Rosso and Azzurro, each as a car and as a robot](films/garage.png)

All of it is plain JavaScript. The cars come from short lists of numbers, the robots from a table of bone lengths, the colours from ladders of seven, and even the clanks are worked out. There are no 3D files in here and no recordings.

| | What kind of car | What it does | Watch |
|---|---|---|---|
| **Verde** | dark green fastback with its engine in the tail | waves hi | [verde-hi.mp4](films/verde-hi.mp4) |
| **Crema** | small round cream coupe | makes a heart with its arms | [crema-love.mp4](films/crema-love.mp4) |
| **Rosso** | long maroon tourer, mostly bonnet | dances, one pose per beat | [rosso-dance.mp4](films/rosso-dance.mp4) |
| **Azzurro** | silver-blue coupe with doors that open upwards | stands to attention and salutes | [azzurro-salute.mp4](films/azzurro-salute.mp4) |

## Play with it first

Download [`index.html`](index.html) and open it. It's one file, about 7 MB, and it doesn't need a server.

Tap a car. Pick a move. Drag to walk round it. Then grab the lever under the car and pull it slowly, because that's when you see how the thing really folds. You can stop with the doors half open and go backwards.

## How a car turns into a robot

![Rosso from the side in eight stages, from closed car to standing robot](guides/pictures/fold-stages.png)

### The car is a few curves

Rosso's bonnet is fifteen points on a side view, joined by a smooth line. Give the car a second line for its underside and a third for its width, and you've got a hull. Weld on wings and a cabin, and you've got a body.

"Weld" is one line of maths. Every shape can tell you how far a point is from its skin, with a minus sign if the point is inside. Take the smaller of two answers and you get both shapes with a hard crease between them. Take off a little extra where the two answers are close and the crease fills up, like body filler:

```
h = max(k - |a - b|, 0) / k
result = min(a, b) - h * h * k / 4
```

On Rosso `k` is 0.14 m where the front wing meets the bonnet. It lifts the bottom of that valley from 0.70 to 0.74 m, and those four centimetres are why it looks pressed from one sheet. [Guide 1](guides/01-the-car-shape.md) works the whole sum through.

### Then it gets cut up

![Rosso taken apart in the air, with the name of each panel](guides/pictures/panels-exploded.png)

Rosso's body starts as one closed skin of 28,500 triangles. Doors, bonnet and the rest are drawn as flat outlines, like a tailor's pattern, and cut out of it. Triangles that lie across a line are split exactly on the line, so the closed car has no gaps. It ends up as 17 panels and 11 fitted parts: wheels, lamps, bumpers, seats and a steering wheel. [Guide 2](guides/02-cutting-the-panels.md) has the list.

### There's already a skeleton inside

![Rosso drawn see-through with the small folded skeleton inside, next to the full skeleton standing](guides/pictures/fold-skeleton.png)

It lies in the closed car in two halves, at 54 % of its full size, ribs under the bonnet and feet over the back axle. The car folds in the middle. The front half ends up hanging as a chest, the back half becomes the legs.

Here's the part that took a failed first version to learn. If every panel flies to its place by itself, you get a swarm. So each panel is bolted to a bone from the first moment, and the bones do the travelling. Rosso's bonnet covers 4.20 m on its way to the chest and only 0.48 m of that is its own work.

The change takes 6.4 seconds:

| Seconds | What you see |
|---|---|
| 0.0 to 0.5 | the springs squat, the motor revs |
| 0.4 to 1.1 | catches let go, from the nose to the tail |
| 0.8 to 2.2 | doors, wings and tail swing out on their hinges |
| 1.6 to 3.2 | the back wheels push and the middle climbs |
| 2.8 to 4.0 | the arms open |
| 3.5 to 4.3 | the head comes up and looks round |
| 3.8 to 5.4 | one step, then the other |
| 5.1 to 6.4 | the armour tightens, the eyes light, the fists close |

[Guide 4](guides/04-the-fold.md) is the one to read if you only read one.

### Pixels in two sizes

The garden is drawn 180 pixels wide, so its squares are nice and fat. The car is drawn 540 wide, so a wire wheel can have spokes. Every pixel gets one brightness from the light, and that number picks a step on a short ladder of colours. The dark steps lean towards blue and purple, the light ones towards cream. [Guide 5](guides/05-the-pixels.md) follows one pixel from sunlight to `#963640`.

## Teach your agent to build one

This repo is also a skill for coding agents. For Claude Code:

```
git clone https://github.com/leojhonson/pixel-garage.git ~/.claude/skills/pixel-garage
```

Then ask the way you'd ask a person:

- "Add a yellow 1930s taxi to the garage. It should turn into a robot and wave."
- "Make Rosso salute and give me the film."
- "I want a robot that bows. Try it on all four."
- "Do the same thing with a small fishing boat."

With another agent, clone the repo anywhere and tell it to read `SKILL.md` first. If you want the method without this code, hand over [PROMPT.md](PROMPT.md).

A new car takes a good few rounds of drawing, looking and correcting. The skill makes the agent do that looking, but you'll still want to look yourself. Your eye on a roof line beats any check in here.

## Run it yourself

You need Node 20 or newer, and `ffmpeg` for films and sound. There's nothing to install.

```
node tools/car.mjs rosso car.png       the closed car from four sides
node scripts/film.mjs rosso dance      one film, 1080 x 1080, into films/
node scripts/film.mjs all              all four
node scripts/sheet.mjs crema           a whole film on one sheet of pictures
node scripts/build-page.mjs            pack the page into index.html
node scripts/test.mjs                  loops, parts, sound and page
```

Two more print the numbers that the guides talk about, so you never have to take our word for one:

```
node tools/numbers.mjs rosso           sizes, panels, triangles
node tools/times.mjs rosso             when each part lets go, where it lands, how far it goes
```

## The guides

They go in order, but you can start anywhere.

| | |
|---|---|
| [1. Drawing a car with a handful of curves](guides/01-the-car-shape.md) | side lines, welds, roofs, and what each wrong number looks like |
| [2. Cutting it up](guides/02-cutting-the-panels.md) | doors, shut lines, glass, and all the bright bits |
| [3. The robot](guides/03-the-robot.md) | bone lengths, knees worked out by hand, pistons, heads |
| [4. The fold](guides/04-the-fold.md) | hinges, seats, timing, and one bonnet followed all the way |
| [5. The pixels](guides/05-the-pixels.md) | light, shadow, colour ladders, dots |
| [6. The moves](guides/06-the-moves.md) | hi, love, dance, salute, and how to write a fifth |
| [7. The sound](guides/07-the-sound.md) | why a door doesn't ring like a bell |
| [8. The page](guides/08-the-page.md) | fitting four cars into one file |
| [9. Check your work](guides/09-check-your-work.md) | what to look at, and which numbers should worry you |
| [10. How it went](guides/10-how-it-went.md) | the order it was done in, wrong turns included |

## What's where

```
cars/      one file per car: its curves, cuts, bright work and patch of garden
bots/      one file per robot: where each panel goes. looks.js has the bone lengths
engine/    the maths, the painters, the sound
page/      the playable page before it's packed
scripts/   film, sheet, build-page, test
tools/     for looking and measuring while you work
guides/    the ten above
films/     the four finished films
```

## What it doesn't do well

- The robot is bigger than the car could hold. The skeleton grows and some panels shrink on the way. You can spot it if you look for it.
- On Rosso and Azzurro the roof folds away inside the back, so from behind they're mostly bare metal.
- Films render slowly. One processor paints every pixel, at about 40 thousandths of a second per picture, so 20 seconds of film take a minute or more.
- The sound was tuned with meters. Measuring isn't listening, so trust your ears over the numbers.

## Licence

MIT, see [LICENSE](LICENSE). Take it apart and make something else out of it.
