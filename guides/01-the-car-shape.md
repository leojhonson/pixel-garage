# 01. Drawing a car with a handful of curves

There's no model file in this repo. Open `cars/rosso.js` and you'll find short lists of numbers, and those lists are the car. This guide shows how they turn into a body you can look at from every side, with the sums worked out on real points of Rosso, the maroon one.

Keep two commands next to you while you read:

```
node tools/car.mjs rosso /tmp/rosso.png     four views of the closed car
node tools/numbers.mjs rosso                its sizes and panels, measured
```

![Rosso growing in four stages: a flat smooth hull, the hull with a cabin, the same with wings and a raised ridge on the bonnet, and the finished car](pictures/car-stages.png)

*Four stages, same scale. Picture 3 is already the whole body. Everything that makes picture 4 look like a car you could sit in is cutting, glass and trim, which is guide 02.*

## Metres, and where zero is

Everything is in real metres. The middle of the car is `x = 0`, the ground is `y = 0`.

- `+x` runs to the nose, `-x` to the tail
- `+y` is up
- `+z` is out of the side that faces away from you in the films

The body is the same on both sides, so the shapes only ever see the size of `z`, never its sign. You draw half a car and get the other half free.

One warning about names. Parts on the `+z` side end in `L` and their twins in `R`. If you sat in the car, `+z` would be on your right (the steering wheel is at `z = -0.28`). Treat the letter as a label for the side and you won't get lost.

Working in metres pays off all the time. If a door handle comes out 40 cm long, you know it's wrong before you draw it.

## Four cars in numbers

| | Verde | Crema | Rosso | Azzurro |
|---|---|---|---|---|
| Body length | 4.36 m | 3.57 m | 4.49 m | 4.19 m |
| Body width | 1.89 m | 1.70 m | 1.65 m | 1.77 m |
| Roof above ground | 1.29 m | 1.37 m | 1.24 m | 1.28 m |
| Wheelbase | 2.44 m | 1.99 m | 2.47 m | 2.41 m |
| Wheel, across | 0.72 m | 0.65 m | 0.66 m | 0.70 m |
| Bonnet panel | 1.43 m | 1.06 m | 1.92 m | 1.50 m |
| Bonnet, share of length | 33 % | 30 % | 43 % | 36 % |
| Skin before cutting | 57,948 triangles | 26,004 | 28,500 | 54,056 |
| Whole car | 176,264 triangles | 94,370 | 102,778 | 156,020 |

`node tools/numbers.mjs` prints all of it (and more decimals).

Look at the roof row. Crema is the shortest car and has the highest roof. That's most of why it looks friendly. Rosso is the longest and the lowest, and more than 40 % of it is bonnet. Also look at what hardly changes: the wheelbase is 55 to 58 % of the length in all four. If your own car looks odd and you can't say why, check that one first.

## A body is a question you can ask any point

You could describe a car as a pile of triangles. We don't, because moving the roof down 5 cm would then mean moving hundreds of corners by hand. We write one function instead:

```
body(x, y, z)  ->  a number
```

Negative means the point is inside the body. Positive means outside. Zero is the skin. The size of the number is roughly the distance to the skin in metres, so `-0.02` says "inside, about 2 cm deep". Such a function is called a field.

It's handy for three reasons. You can join two shapes with one line of arithmetic. You can ask "where's the skin?" from any direction by walking until the sign flips, and that's how every bit of chrome finds its place. And a cut is just another field: negative where the door is.

## The curve that never overshoots

Here is the top of Rosso's hull, from `cars/rosso.js`. Each pair is a place along the car and a height:

```
top: [[-2.2, 0.575], ... [0.5, 0.805], [0.9, 0.755], [1.3, 0.685], [1.65, 0.615], ... [2.25, 0.44]]
```

![Side view of Rosso, faded, with three curves drawn over it and their control points marked: cabin line, top of the hull and underside](pictures/car-side-line.png)

*The real control points over the finished car, nose to the right. Notice that the bonnet sits higher than the red hull line. That gap is the front wing and the power bulge, which are added later.*

Fifteen points, and `curve()` in `engine/math.js` runs a smooth line through all of them. Ordinary smooth curves have a bad habit: between two points at the same height they swing a little above or below. On a bonnet you see that at once, it looks like a dent. So each point gets its slope by a careful rule:

- work out the slope of the straight piece before the point, `a`, and after it, `b`
- if one goes up and the other down, the point is a peak, and its slope is 0
- otherwise use `2ab / (a + b)`, an average that leans towards the flatter of the two

Then every stretch is filled with a cubic that starts and ends at the right heights with the right slopes.

**Rosso's bonnet at x = 1.1.** That's halfway between the points at 0.9 and 1.3, so `h = 0.4` and `u = 0.5`.

```
straight slopes    0.5 to 0.9    (0.755 - 0.805) / 0.40 = -0.125
                   0.9 to 1.3    (0.685 - 0.755) / 0.40 = -0.175
                   1.3 to 1.65   (0.615 - 0.685) / 0.35 = -0.200

slope at 0.9       2 x 0.125 x 0.175 / 0.300 = 0.1458, downhill, so -0.1458
slope at 1.3       2 x 0.175 x 0.200 / 0.375 = 0.1867, downhill, so -0.1867

height, halfway    (0.755 + 0.685) / 2  +  0.4 x (-0.1458 + 0.1867) / 8
                 = 0.7200 + 0.0020
                 = 0.722 m
```

A straight line would have said 0.720. Two millimetres of belly is all the smoothness costs, and it can't bulge past its own points.

## From three curves to a hull

The hull has three curves along the car: `top`, `bottom` and `half` (half the width). At any `x` they give you a box that the cross-section has to fit in. What's missing is how round the corners of that box are. One number does it, called `p`:

```js
// hull() in cars/_fittings.js, shortened
const hh = (hi - lo) / 2, hw = w(x);           // half height, half width
const q = Math.pow(Math.pow(Math.abs(z) / hw, p)
        + Math.pow(Math.abs(y - (hi + lo) / 2) / hh, p), 1 / p) - 1;
return q * Math.min(hh, hw);
```

With `p = 2` that's an ellipse. Turn `p` up and the corners fill out towards a box. Turn it down and the shoulders shrink. Rosso uses 2.25, Crema 2.35, both just a touch fuller than an ellipse.

**Is the point (1.1, 0.65, 0.5) inside Rosso's hull?** Top is 0.722 from above. The other two curves give a bottom of 0.175 and a half width of 0.774.

```
middle height   (0.722 + 0.175) / 2 = 0.4485
half height     (0.722 - 0.175) / 2 = 0.2735

sideways        0.5 / 0.774              = 0.646    to the power 2.25 = 0.374
upwards         (0.65 - 0.4485) / 0.2735 = 0.737    to the power 2.25 = 0.503

sum             0.877,  to the power 1/2.25 = 0.943,  minus 1 = -0.057
in metres       -0.057 x 0.2735 = -0.0155
```

Inside, about a centimetre and a half under the skin. The last step matters: without the multiplication you'd have a pure ratio, and nothing further on could treat it as a distance.

There's one more term in the real function, `Math.max(x0 - x, x - x1, 0)`, which closes the two ends. The curves should be nearly closed by then. In the picture of the side line the top and underside run together at the nose and tail, and the half width does the same: 0.77 at the front wheel, 0.2 at the very tip. Keep the width near 0.7 right to the ends instead and the nose turns into a shovel with two sharp corners, with the bumpers running out to meet them.

## Wings are eggs led along a line

A wing is an oval that travels. You give the height and the side position of its middle (`y`, `z`) and its half height and half width (`ry`, `rz`), each as a curve along the car. `wing()` in `cars/_fittings.js` measures how far a point is from that oval.

Rosso's front wing at `x = 1.1` has its middle at `y = 0.53, z = 0.545`, and it reaches 0.275 up and 0.233 sideways. Its top is therefore at 0.805, while the hull's centre line is at 0.722 there. That 8 cm step is what you see as a wing. The power bulge down the middle of the bonnet is a third `wing()`, very flat, sitting at `z = 0`.

## The weld, or why the parts look like one piece of metal

You could simply take the smaller of two fields. The shapes would then meet in a hard crease, like two bars of soap pushed together. `join(a, b, k)` fills the crease:

```
h = max(k - |a - b|, 0) / k
result = min(a, b) - h x h x k / 4
```

In words: far from the meeting line nothing happens. Where both skins are equally close, the body gains extra metal, at most a quarter of `k`. So `k` is the width of the weld in metres, and a weld of 0.14 can add 3.5 cm.

**The valley between Rosso's bonnet and wing**, at (1.1, 0.72, 0.35). The hull's field there is 0.0176. For the wing:

```
up        (0.72 - 0.53)  / 0.275 =  0.691
sideways  (0.35 - 0.545) / 0.233 = -0.836
length    sqrt(0.691² + 0.836²) = 1.085,  minus 1, times 0.233 = 0.0198
```

Both are positive, so on their own both shapes say "you're outside, by 2 cm". Now the weld with `k = 0.14`:

```
|a - b| = 0.0022
h       = (0.14 - 0.0022) / 0.14 = 0.984
result  = 0.0176 - 0.984² x 0.14 / 4 = 0.0176 - 0.0339 = -0.016
```

Inside. The valley floor at this spot is at 0.700 m without the weld and at 0.742 with it. Four centimetres, and it's the difference between parts stuck together and a pressed panel.

The width is worth playing with, because it's most of a car's character. Rosso's wings use 0.14 in front and 0.17 behind, Crema's softer ones 0.17 and 0.20, and the bulge on the bonnet only 0.035, because it should stay a crisp ridge. The cabin's weld changes on the way: 0.05 at the windscreen, where you want an edge, growing to 0.21 at the tail, where the roof melts into the body.

## A cabin that leans in

The cabin starts like the hull, with a line from the side (`line`) and a half width (`half`). Then it gets the things that stop it looking like a box on a sled.

**Lean and tuck.** Above the belt line (0.82 m on Rosso) the sides come inwards:

```
half width = half(x) - lean x h - tuck x h²         h is the height above the belt
```

`lean` is a straight tilt, `tuck` curls the last bit in. At `x = -0.5` the half width is 0.623, `lean` is 0.24, `tuck` is 0.5. At 1.10 m up, `h` is 0.28:

```
0.623 - 0.24 x 0.28 - 0.5 x 0.28² = 0.623 - 0.067 - 0.039 = 0.517 m
```

So each side has moved in by more than 10 cm. The finished body measures 0.501 there, because the rounded shoulder (`round: 0.2`) has already started to eat into it.

**Crown.** The roof drops by `crown x z²`. With 0.12, that's 3 cm lower half a metre from the centre. A dead flat roof looks dented.

**Bow.** Seen from above, the windscreen isn't straight. `bow` pushes the glass back towards its corners by `0.5 z²`, about 12 cm at `z = 0.5`.

The roof and the sides are then combined with `both()`, the opposite of `join()`: keep only what both agree on, and round the edge.

One small trick hides in `rail()`. "How far below the line am I?" isn't the same as "how far from the line am I?" when the line is steep, as it is along the windscreen. Dividing by `sqrt(1 + slope²)` turns the first into the second. Rosso's screen falls about 0.85 for each metre, so there the field is multiplied by 0.76. Skip this and distances near the screen come out too large, and every rounding there goes wrong.

## Verde and Azzurro are built from sheets

The other two cars look tauter, and they're made another way. Think of holding sheets of metal around a car and keeping the space that's behind all of them: one over the top, one down the side, one at the nose, one at the tail, one underneath. In `low()` in `cars/verde.js` each sheet is one line, and `meet()` rounds the edge where two of them cross.

| | Rosso, Crema | Verde, Azzurro |
|---|---|---|
| Body is | a hull with wings welded on | the space behind five sheets |
| Wings are | separate ovals | swellings of the top sheet (`crest`, `crestAt`) |
| Edges come from | `join`, soft valleys | `meet`, soft ridges |
| Good for | old, round, organic cars | flatter sides and long creases |
| Cell of the skin | 4 cm | 3 cm |

Pick the first if you're starting out. You can see each piece on its own, and that makes mistakes easy to find.

## Wheel arches are circles you throw away

An arch is a circle around the wheel's middle, a little bigger than the tyre:

```
distance to the wheel's middle, minus the arch radius
```

Rosso's front wheel is at `x = 1.3, y = 0.33`, with a radius of 0.33 and an arch of 0.365, which leaves 3.5 cm of air. Take the point (1.55, 0.55): `sqrt(0.25² + 0.22²) - 0.365 = 0.333 - 0.365 = -0.032`. Negative, so it's in the hole. A second condition, `0.42 - |z|`, keeps the hole out of the middle of the car.

In these four cars the arches aren't dug out of the field. The skin is made whole and the circle is the first thing cut out of it, as a panel called `waste`. That gives a perfectly round edge, which a grid of 4 cm cells never would.

## Turning the field into triangles

`skin()` in `engine/solids.js` lays a grid over the car and does this:

1. **Ask every grid point for its number.** For Rosso that's 128 x 41 x 54 cells of 4 cm. Only one half is asked, the other is copied.
2. **Find the cells the skin runs through.** Some of their corners are negative and some positive. Each of these cells gets exactly one point.
3. **Place the point.** On each cell edge where the sign flips, work out where the zero must be, and average those spots.
4. **Slide it onto the skin**, twice, along the slope of the field, by 90 % of the distance each time.
5. **Join neighbours** into two triangles wherever four cells share an edge that crosses the skin.

Step 3 on the bonnet's centre line at `x = 1.08`: the field is -0.0036 at a height of 0.80 and +0.0364 at 0.84.

```
share of the way = 0.0036 / (0.0036 + 0.0364) = 0.09
height           = 0.80 + 0.09 x 0.04 = 0.8036 m
```

The true skin is at 0.8035. So a 4 cm grid can hold a curve to a fraction of a millimetre, as long as the shape is smooth. It can't hold anything sharp. That's why no gap, arch or window is ever modelled here. They're cut in afterwards.

Rosso ends up with 14,252 corners and 28,500 triangles. With 2 cm cells it's 114,704 triangles, and building the car takes eight times as long. In the finished picture 789 of the car's 32,377 pixels came out different, and side by side the two look the same.

## What to fix first when it looks wrong

Work in this order. Each step changes how you judge the next one, so going backwards wastes time.

1. **Roof height.** Almost always too high at first.
2. **Bonnet length.** Move the foot of the windscreen, not the nose.
3. **Wing height** against the bonnet.
4. **Width at the ends.**
5. **Wheel size.**

Every row below was tried on a copy of Rosso and drawn, one idea at a time:

| Changed | What it looked like |
|---|---|
| Roof and windows up from 1.237 to 1.35 m | A bubble on a sledge. The bonnet suddenly seems shorter, though it hasn't moved |
| Only the roof line up, windows left alone | A bowler hat: a thick forehead over small glass |
| Roof down to 1.15 m | Fast, but the screen's bright frame slid off the glass onto the bonnet |
| `p` from 2.25 to 5 | The flanks go upright and flat, and the soft light patch on the door disappears |
| Front wing's middle 8 cm lower | The nose sags, and the front tyre stands out of its arch |
| The same, 8 cm higher | One tall slab from nose to door, and the screen frame lies on the bonnet again |
| Welds from 0.14 and 0.17 to 0.4 m | Wings and cabin melt together. The bonnet rises and swallows its own louvres |
| Welds down to 0.02 m | Creases round every wing, and a lamp well that shot down through the ground |
| `lean` and `tuck` set to 0 | A telephone box for a cabin. From the front it's as wide at the top as at the belt |
| Wheels from 0.66 to 0.54 m | A heavy body on wheels borrowed from something smaller |

![Three pairs of Rosso. Left always as it is. Right: a higher roof seen from the side, an upright cabin seen from the front, and very wide welds seen from the film's angle](pictures/car-wrong-values.png)

*Eleven centimetres of roof, a cabin without lean, and welds more than twice as wide. In the last one the screen frame is lying on the bonnet.*

That loose frame turned up in three of the tries, so it's worth knowing the cause. Trim is laid by shooting a ray at the car from the front and stopping at the first metal. Raise the bonnet or a wing above the foot of the windscreen, or lower the windscreen behind them, and the ray stops too early. When chrome lands in a strange place, look at the body, not at the chrome.

## Starting your own

1. Write down what it is before you type a number: era, body type, one colour, one sentence about its character.
2. Copy the car that's closest, say `cars/crema.js` to `cars/mycar.js`, and change `id` and `name`. `tools/car.mjs` finds cars by file name, so you can draw it straight away.
3. Set `wheels` first: `front`, `rear`, `r`, `arch`. Everything else is judged against them.
4. Draw `top`, `bottom` and the cabin's `line`. Look at the side view until the outline alone says what it is.
5. Do `half`, then look from the front. Pull both ends in.
6. Add wings. Then lean the cabin.
7. Move the outlines of doors and windows to the new body (guide 02), because they won't follow by themselves.
8. For its colour, add a ladder of seven steps to `PAINT` in `engine/palette.js` ([guide 05](05-the-pixels.md) shows how).
9. Once it has a robot, add both to `cars/index.js`. Films and the page read that list.

Draw it from all four sides after every change. A side view can look perfect while the front looks like a loaf.

Don't copy a real maker's car. Work from an era and a body type, mix a lamp from one idea with a roof line from another, and leave off badges and names.

Next: [cutting the skin into panels](02-cutting-the-panels.md).
