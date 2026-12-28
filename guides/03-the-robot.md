# 03. The robot, before it wears any car

Take all the panels off and there's a machine underneath: hips, waist, chest, head, two arms, two legs, and hands with real fingers. This guide builds that machine. The next one, [the fold](04-the-fold.md), hides it inside a car.

Three files do the work. `bots/looks.js` says how long everything is, `engine/robot.js` works out where the joints go, and `engine/metal.js` makes the metal you see (with the heads next door in `engine/faces.js`).

![Verde, Crema, Rosso and Azzurro standing side by side against a ruler in metres](pictures/robot-four.png)
*All four at the same scale, measured to the top of helmet, crest or cap. Ignore the colours and look only at the outlines. You can still tell who's who.*

One thing about names before we start. In the robot's own space `+x` is where it faces and `+y` is up. Parts on the `+z` side end in `L` and their twins in `R`. That's left and right as **you** see them when the robot looks at you, so the arm Verde waves with is an `R` arm, on the right of your screen.

## Four sets of bones

These are the real lengths, in metres, from the `frame` entries in `bots/looks.js`.

| | Verde | Crema | Rosso | Azzurro |
|---|---|---|---|---|
| hip (middle to one side) | 0.37 | 0.35 | 0.31 | 0.33 |
| thigh | 0.82 | 0.68 | 0.97 | 0.91 |
| shin | 0.86 | 0.70 | 0.98 | 0.91 |
| shoulder, up from the waist joint | 0.66 | 0.60 | 0.69 | 0.69 |
| shoulder, out from the middle | 0.84 | 0.71 | 0.68 | 0.77 |
| upper arm | 0.72 | 0.70 | 0.73 | 0.71 |
| forearm | 0.74 | 0.70 | 0.75 | 0.73 |
| neck, up from the waist joint | 0.97 | 0.92 | 1.00 | 1.00 |
| head size | 1.12 | 1.28 | 1.06 | 1.12 |
| hand size | 1.24 | 1.18 | 1.14 | 1.18 |
| girth (how thick the frame is) | 1.14 | 1.06 | 0.90 | 1.00 |
| standing height | 4.20 | 4.01 | 4.55 | 4.52 |

Crema's height is to the top of the helmet. The little aerial adds 26 cm. What isn't in the table is the same for everyone and comes from `FRAME` in `engine/robot.js`: 0.24 from hips to waist, 0.44 from waist to chest, and an ankle 0.17 above the ground.

Look at how small the differences are. Rosso's thigh is only 6 cm longer than Azzurro's. The arms are within 5 cm of each other all the way across. The character sits in a few numbers.

**Legs against height.** Add thigh and shin and divide by the height. Rosso gets 1.95 / 4.55, which is 43 percent. Crema gets 1.38 / 4.01, 34 percent. That's most of the distance between a dancer and a toddler.

**Shoulders.** Verde's joints sit 0.84 m out from the spine, Rosso's 0.68. Verde is the shorter robot and still looks like the one you'd ask to move a piano.

**Head.** Crema's helmet is drawn at 1.28 on the smallest body, so it takes up more of the figure than any of the others.

### Change one number and look

For this test Rosso got two numbers from Crema's column, thigh 0.68 and shin 0.70, and everything else stayed.

![Rosso three times: as built, with short legs, and with short legs and a large head](pictures/robot-proportions.png)
*Same chest, same arms, same panels. Only the legs change in the second one, and only the head after that.*

The dancer is gone. The arms haven't grown a millimetre, but now the hands hang almost at the knees, and the whole thing looks like a wrestler waiting for a bell. Put the head up from 1.06 to 1.45 as well, and the wrestler turns into a kid in a borrowed helmet.

You can do this yourself in a minute. Copy the project somewhere, edit Rosso's line in `bots/looks.js`, and draw it from the front:

```
node tools/seat.mjs rosso legs.png 1 front
```

Do this **before** you design a single plate. If the bare proportions don't say who it is, the plates won't either.

## You place the hands and feet, the code finds the rest

A stance is a short list: where the hips are, where the feet are, where the hands are, how each of those is turned, and how closed the fists are. `stand()` in `engine/robot.js` holds the neutral one. You'll notice there's no elbow in it, and no knee.

That's on purpose. If you pose a leg by angles (thigh 10 degrees forward, knee bent 20) the foot ends up wherever it ends up, and every time you touch the hips the foot slides over the floor. If you say where the foot **is**, it stays there, and the knee can be worked out. The usual name for this is two-bone inverse kinematics. It's one triangle.

### The triangle

You know the thigh `l1`, the shin `l2` and the distance `d` between hip and ankle. Three known sides, so there's only one triangle, and the knee is its third corner.

Walk from the hip straight towards the ankle for a distance `a`, then step out sideways by `h`. That's the knee.

```
a = (l1² - l2² + d²) / (2 d)
h = √(l1² - a²)
```

The first line is the law of cosines with the angle already taken out. The second is Pythagoras: `a` and `h` are the short sides of a right-angled triangle whose long side is the thigh. In `limb()` it looks like this:

```js
len = clamp(len, Math.abs(l1 - l2) + 0.02, far);          // far is 99.8 % of l1 + l2
const a = (l1 * l1 - l2 * l2 + len * len) / (2 * len), h = Math.sqrt(Math.max(0, l1 * l1 - a * a));
const side = unit(sub(pole, dir.map((v) => v * dot(pole, dir))));
const joint = add(add(from, dir, a), side, h), end = add(from, dir, len);
```

### Rosso's left knee, by hand

Rosso stands in its neutral pose.

```
hip      (0.000, 2.085, 0.310)
ankle    (0.020, 0.170, 0.440)
thigh    l1 = 0.97
shin     l2 = 0.98
```

The way from hip to ankle is (0.020, -1.915, 0.130), so

```
d  = √(0.0004 + 3.6672 + 0.0169) = 1.9195
a  = (0.9409 - 0.9604 + 3.6845) / 3.8390 = 0.9547
h  = √(0.9409 - 0.9114) = 0.1717
```

So go 95 cm down the line and 17 cm out to the front. Doing that in all three directions puts the knee at (0.178, 1.137, 0.411), and that's what `solve()` returns too.

The bend itself comes from the same three sides:

```
cos(angle) = (l1² + l2² - d²) / (2 l1 l2) = (0.9409 + 0.9604 - 3.6845) / 1.9012 = -0.938
angle      = 159.7 degrees
```

A straight leg would be 180, so it stands with the knee about 20 degrees bent. That's deliberate as well. `stand()` puts the hips 3.5 cm lower than a dead straight leg would, because a robot on locked knees looks like a clothes stand.

![Two side views of the leg with the triangle drawn over it, standing and crouching](pictures/robot-knee.png)
*Left is the sum above. Right, the hips are half a metre lower and nothing else was touched. The foot hasn't moved, and h has grown from 17 to 67 cm.*

The clamp in the first line of code is there for the day you ask for something silly. Send a hand two metres past the end of the arm and `len` stops at 99.8 percent of the full reach. The arm points at the target, nearly straight, and stays in one piece.

### Which way does it bend?

The triangle has one gap in it. You know the knee is 17 cm out from the line, but out to **which** side? It could point forwards, backwards or anywhere round a circle.

That's what the pole vector settles. It's an arrow that says "bend roughly this way". For the left knee it's `[1, 0, 0.22]`: forwards, and a little outwards. For the left elbow it's `[-0.8, -0.1, 0.55]`: backwards and outwards. You don't have to be exact, because the code takes off whatever part of the arrow runs along the limb and keeps the rest. That's the `side` line above.

If an elbow ever flips from one picture to the next, it's nearly always the pole. Check that it isn't pointing along the arm at that moment. An arrow that runs along the limb has nothing left once that part is taken off.

One more detail that costs people time: knees fold forwards and elbows fold backwards, so their hinge axes run opposite ways. `limb()` takes a flag for it (`knee`). Forget it and the armour ends up on the inside of the legs.

### Hands live in the chest's space

Feet are given in the robot's space, because feet belong to the floor. Hands are given in the **chest's** space, because when you lean back your arms come along.

They're also given in the arm lengths of one reference robot, 0.70 + 0.72 = 1.42 m. `solve()` multiplies by the real arm length divided by 1.42. For Rosso that's 1.48 / 1.42 = 1.042, for Crema 1.40 / 1.42 = 0.986. So one "hands by your sides" fits all four.

## Pistons that nobody animates

There are four kinds of piston on each side: waist, biceps, calf and ankle. Nobody tells them how long to be.

Each one is two pieces. The sleeve is pinned to one bone, the bright rod to another, and each is turned to look at the other's pin. When the two bones move, the pins move, the pieces keep facing each other, and the rod slides in and out by itself. The pin places are in `ramTable()` in `engine/metal.js`.

Take Rosso's calf piston. The sleeve is 0.34 m, the rod 0.40.

| | pin to pin | rod still inside the sleeve |
|---|---|---|
| standing | 0.654 | 0.34 + 0.40 - 0.654 = 0.086 |
| hips half a metre lower | 0.397 | 0.343, more than the sleeve holds |

In the crouch the rod is longer than the space it has, so its end pokes 3 mm past the pin at the top, where you can't see it. When you make your own, check the long end first: a rod that comes out of its sleeve is the one everybody notices. If the pins ever get further apart than both pieces together, as they do while the body is still in two halves inside the car, `solve()` shrinks that piston to nothing until its ends are back within reach. It happens in the dance too, for a moment, when an arm is flung out straight: the biceps pins get 0.573 m apart and the two pieces only cover 0.54.

It's the cheapest detail in the whole robot. It costs one table of eight pins and it makes every single pose look mechanical.

## The metal

Lengths come from `frame`. The **shape** of the metal comes from `build`, one of four in `BUILDS` in `engine/metal.js`. A build holds half widths for the plates and picks which colours go where. Verde's thigh (`heavy`) is 0.17 at its widest, Rosso's (`slim`) 0.125. `officer` gets white gloves with a flared cuff and three brass buttons, `round` gets soft shells and a chrome knee.

Every limb is made of the same few layers: a dark cast frame inside, a painted plate in front, a bright rail peeking out behind it, and a round joint with a visible pin at the end. Leave some dark air between the layers. The gaps are what makes it look assembled.

Guards at the knee and elbow sit on bones of their own (`kneeL`, `elbowL` and so on) that turn about half as far as the joint does: 0.45 of the way for the knee, 0.5 for the elbow. That way there's never a hole on the outside of a bent joint.

## Hands

Four fingers with three links each, and a thumb with two. The lengths are in `FINGERS`: the middle finger is 12.5, 9.2 and 7 cm, multiplied by the robot's hand size.

![A hand with grip at 0, 0.42, 0.7 and 1](pictures/robot-hands.png)
*One number closes the whole hand. The second from the left is how they hang when nobody asks them for anything.*

You steer a hand with three numbers. `grip` runs from 0 (open) to 1 (fist), `thumb` from 0 (tucked in) to 1 (out), and `fan` spreads the fingers. A full grip bends the three joints by 86, 98 and 64 degrees.

In between, the fingers don't close together. Each one is offset a little by `(i - 1.2) * 0.09`, strongest at half grip and gone at both ends. At the rest value of 0.42 that makes a natural, slightly uneven curl. Set all four the same and you get a fork.

## Heads

Heads are where people look first, so each robot has its own from the ground up: `racer`, `sweet`, `slim` and `cadet` in `engine/faces.js`. A racing helmet with a stripe, a round one with two lamps and a smile, a swept one with a crest, a peaked cap over a square jaw.

The eyes are separate pieces, and behind each one lies a dim slit. To blink, the code leaves the eye out for a moment and you see the slit. That's all a blink is.

A new character deserves a new head. If you only swap the colour of an old one, the two will look like cousins however different the cars are.

## Making your own

1. Write down who it is in one line. "Upright, a little proud" is Azzurro's.
2. Copy the closest entry in `bots/looks.js` and change the leg lengths and the shoulder width first. Draw it. Repeat until the outline alone says that line.
3. Then the head size, then `build`, then the details.
4. Draw it next to the others at the same scale. If you could swap two heads and nobody would notice, go back to step 2.

Then give it a car to hide in. That's [the fold](04-the-fold.md).
