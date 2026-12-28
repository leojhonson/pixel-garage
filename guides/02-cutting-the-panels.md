# 02. Cutting one skin into doors, wings and a bonnet

At the end of [guide 01](01-the-car-shape.md) we have a closed skin with no gaps in it, like a car dipped in paint. Now it gets cut. Rosso falls into 17 panels, and another 11 parts (wheels, lamps, seats and so on) are made separately and bolted on.

![Rosso taken apart in the air, with the name of each panel](pictures/panels-exploded.png)

*All 28 parts of Rosso, moved outwards from where they belong. Nothing here was made for this picture. These are the same pieces that fold into the robot, and that's why the insides have a colour.*

## Ask in order, and the first yes wins

Each car has a list called `cuts`. Here are a few lines of Rosso's:

```js
['waste',  holes],
['floor',  (x, y, z) => Math.max(y - 0.27, Math.abs(z) - 0.5, Math.abs(x) - 1.5)],
['doorL',  (x, y, z) => Math.max(door.at(x, y), 0.3 - z)],
['bonnet', (x, y, z) => Math.max(bonnet.at(x, z), 0.475 - y)],
...
['wingFL', (x, y, z) => Math.max(-0.2 - x, -z)],
['wingFR', (x) => -0.2 - x],
['wingRL', (x, y, z) => -z],
['wingRR', null],
```

A cut is a name and a region, and a region is a field again: negative where the panel is. `Math.max` means "all of these at once". So the floor is whatever lies lower than 27 cm, within 50 cm of the middle and within 1.5 m of the centre.

The knife goes down the list. Each cut takes its share out of what's left, and nobody can take a piece twice. That makes the big plain panels very easy to write. Look at `wingFR`. It says "everything in front of x = -0.2". That's true for the bonnet, the nose, the screen and the left wing as well, but they've all been served by then. The last one doesn't even have a region. It gets the scraps.

So put the careful shapes first (holes, doors, bonnet, lid, windscreen) and the lazy ones last. If a door swallows part of the wing, or a panel turns up empty, look at the order before you look at the shape.

A cut called `waste` is thrown away. That's how the wheel arches, the mouth and the lamp wells become real holes. On Rosso it removes 3,900 triangles.

## A door is drawn flat, like a tailor's pattern

Doors, windows and lids are cut from flat outlines. You look at the car from the side (or from above, or the front) and mark corners. Each corner is `[across, up, how round]`:

```js
const door = outline([[0.09, 0.275, 0.06], [0.1, 0.55, 0.3], [0.08, 0.812, 0.05], [0.0, 0.822, 0.04],
  [-0.15, 0.975, 0.1], [-0.31, 1.118, 0.06], [-0.5, 1.152, 0.2], [-0.735, 1.142, 0.03],
  [-0.755, 0.822, 0.2], [-0.8, 0.55, 0.3], [-0.77, 0.275, 0.1]]);
```

Eleven corners. The third number is how many metres before the corner the line starts to bend, up to half of each side. With 0.03 you get a crisp corner. With 0.3 the line never really goes straight, and the back edge of the door gets its gentle belly.

![Left: the door pattern with bands of equal distance. Middle: the car's triangles with the door's back edge drawn across them. Right: the same triangles, split along that edge](pictures/panels-door-pattern.png)

*Left, the pattern in side view, where darker is deeper inside. Middle and right, a small piece at the back edge of the door before and after the cut.*

What the rest of the code wants to know is "how far am I from the line, and on which side?" For each straight piece of the outline from `A` to `B`:

```
t = how far along the piece the nearest spot is, held between 0 and 1
distance = from the point to A + t x (B - A)
```

The shortest one wins, and a point inside the outline gets a minus sign.

**One point on the side window.** The window's front edge runs from A (-0.045, 0.845) to B (-0.17, 0.968), and is 0.175 long. Our point is (-0.11, 0.88).

```
from A to the point          (-0.065, 0.035)
direction of the edge        (-0.713, 0.701)
distance along the edge       0.065 x 0.713 + 0.035 x 0.701 = 0.0709
nearest spot                 (-0.045 - 0.0709 x 0.713,  0.845 + 0.0709 x 0.701) = (-0.0955, 0.8947)
distance                      sqrt(0.0145² + 0.0147²) = 0.0206
```

The point is inside, so the answer is -0.0206: two centimetres of glass between it and the frame. The code gives the same.

Doing this for every piece of the line at every point of the car would take ages. `outline()` does it once for a small grid with a step of 1.2 cm, and `at(u, v)` reads the grid and blends the four nearest values.

Here's the part that saves you trouble later. The same outline cuts the panel, paints its shut line, marks the glass and leads the chrome frame around it. Move one corner and all of them move. They can't disagree.

## Splitting triangles right at the border

The skin's triangles are about 4 cm wide. If you handed each whole triangle to one panel or the other, the door would have the edge of a bread knife. So a triangle that lies across the border gets split.

Ask the region for its value at each corner. All negative: the triangle belongs to the panel. All positive: it stays with the rest. Mixed: on the two sides where the sign changes, put a new corner where the value would be zero.

```
t = a / (a - b)            a and b are the values at the two ends
new corner = A + t x (B - A)
```

**A real side from the back edge of Rosso's door.** Corner A is at (-0.780, 0.987) with the value +0.0353, so 3.5 cm behind the door. Corner B is at (-0.740, 0.990) with -0.0045, just inside it.

```
t = 0.0353 / (0.0353 + 0.0045) = 0.887
x = -0.780 + 0.887 x 0.040 = -0.7445
y =  0.987 + 0.887 x 0.003 =  0.990
```

The outline crosses that height at the same x. The triangle becomes three: one on one side of the line, two on the other. Rosso's left door has 1,187 triangles that lie completely inside, and 220 that had to be split.

New corners are remembered by the pair they came from. The neighbour across the edge asks for the same pair and gets the same corner, so both panels share one seam to the last digit. That's why a closed car shows no light through its joints even though it's made of loose pieces.

Two small safety rules in `panels()` are worth knowing. A value closer to zero than a hundredth of a millimetre is pushed aside, because a corner lying exactly on the border would make triangles with no area. And loose crumbs are dropped: any island smaller than a fifth of its panel. If a piece of your panel vanishes, it was probably an island.

## Giving the metal two sides

A skin has no thickness, and the first door that swings open would prove it. `shell()` in `engine/solids.js` does three things to each panel:

- copies every corner 3.2 cm inwards (1.6 cm on Verde and Azzurro) and builds a second face from the copies, looking in
- finds the sides that only one triangle uses, because those are the open edges
- closes those edges with a strip, so you see a rim and not a hole

Rosso's left door is 1,519 triangles outside, the same again inside, and 446 for the rim. That adds up to the 3,484 you see in the first column of `tools/numbers.mjs`.

The inside gets its own colour from `lining(name)`. On Rosso the doors, roof, screen and hatch are a dark brown inside, and everything else is dark metal. You get a good look at those insides while the car unfolds, so choose them on purpose.

## Colour that depends on where you are

A door isn't one colour. It has paint, glass, a dark shut line. There are two ways of saying that here, one for each family of cars.

**Ask at every pixel (Rosso, Crema).** `plan(x, y, z, panel)` takes a point and returns a material. For Rosso's door it says: above 0.83 m and inside the window outline is glass, within 1.2 cm of the door's own edge is shut line, all else is paint. It's easy to write, and very thin lines stay thin, because no triangle has to be as small as the line.

**Cut the colours in (Verde, Azzurro).** `inlays` is a list of `[which panels, region, material]`. The skin is split along each region just as it was for the panels, so every triangle ends up with one plain colour. The first match wins again. That gives a neat trick for window frames:

```js
[/^screen/, screenGlass, MAT.glass],
[/^screen/, (x, y, z) => screenGlass(x, y, z) - 0.01, MAT.black],
[/^screen/, (x, y, z) => screenGlass(x, y, z) - 0.024, MAT.chrome],
```

Subtracting 0.01 from a distance makes the shape 1 cm bigger all round. The glass has already been taken, so what's left is a ring: 1 cm of black rubber, then 1.4 cm of chrome. Three lines and you've got a proper windscreen.

## Shut lines are mostly about pixels

A car in the film is drawn at 87 pixels to the metre. Rosso's shut line is 0.012 m wide: `0.012 x 87 = 1.04`. One pixel, on purpose. At half that width the joints go thin and pale, and at 3 cm the bonnet looks as if somebody went round it with a marker pen.

On Verde and Azzurro the line is laid along both sides of a joint, 0.0082 m each. There's a catch, though. Distance to a cut isn't distance along the metal. Where the skin runs nearly level with the cut, a few millimetres in the air can be several centimetres on the car, and the line smears into a black patch. `gap()` divides by the slope of the region along the skin, and that gives the real width. The line where a left and a right half meet in the middle is left out, since a real car has no gap there.

## Everything that shines

The cut car still looks like a toy. What helps most, in this order: thin bright window frames, round lamps with depth, seats behind the glass, proper wheels, bumpers and a grille, then the handles, wipers, mirrors and pipes. Dark liners in the wheel arches are cheap and stop you looking right through the car.

A window frame is made by `trace()` in `cars/_fittings.js`. It walks along the outline in steps of about 3.5 cm, shoots a ray at the body from each point to find the metal, asks the field which way is outwards there, and drags a small profile along. Rosso's profile is `bead(0.022, 0.012, 0.012)`: 2.2 cm wide, 1.2 cm proud, and sunk 1.2 cm so that no gap shows below. It also tips the shading a bit towards the sky, so that a frame two pixels wide reads as one clean bright line.

Some others, all in `cars/_fittings.js` or `engine/fittings.js`:

- **Lamps.** Rosso's sit in a well: a hole in the wing, a bucket behind it, a round lamp on the bottom, a sheet of glass over the top that follows the wing. That bowl behind the glass was one of the biggest gains on all four cars.
- **Wire wheels.** Two fans of 20 spokes lean opposite ways between the hub and the rim. Between them you see a dark disc further in.
- **Seats.** Pleats, a rolled edge, and a height to check through the side window, because that's where they'll be seen.
- **Louvres.** Nine raised slats a side on Rosso's bonnet, over a dark patch.
- **The mouth.** A bucket 15 cm deep, a rolled lip and 15 upright wires.

## Getting all of it to travel with the right panel

In the finished robot the bonnet is on the chest, and its louvres had better be there too. `kit(graft)` handles that. You say which panel a piece belongs to:

```js
k.pair('door', frame)      on doorL, and mirrored on doorR
k.two('hatch', frame)      twice on the same panel, left and right
k.add('screen', wiper)     once
k.fit()                    and now bolt it all on
```

After `fit()` the frame isn't a separate thing any more. Its triangles are part of the door's own mesh. When the door swings, one matrix moves all of it.

Panels keep their corners in car coordinates and remember their middle, `off`, so that they turn around themselves. Wheels, lamps, bumpers, seats and the steering wheel are parts of their own, each with a `home`: a place, a turn and a size. The dashboard belongs to the steering wheel. Both kinds go into one list in `assemble()`, and from then on the rest of the project can't tell them apart.

Names carry meaning. The robot's seat table finds parts by name, and the build stops with an error when a panel has no seat. The ending `L` or `R` decides which side a sound comes from, and the word itself picks the sound: `hatch` and `screen` rattle like glass, `sill` like iron, `bumper` like chrome.

## The full list for one car

Rosso, in cutting order. The two numbers are triangles as cut, and with what's bolted on.

| Panel | Cut | Fitted | What it is, and what rides on it |
|---|---|---|---|
| `floor` | 9,272 | 9,272 | The underside between the wheels and beyond, 1 m wide |
| `doorL` | 3,484 | 4,590 | Door with its window. Bright frame, handle |
| `doorR` | 3,500 | 4,606 | Its twin |
| `bonnet` | 6,652 | 7,420 | From the screen almost to the mouth. 18 louvres |
| `lid` | 1,332 | 1,332 | The small boot lid |
| `screen` | 3,520 | 5,388 | Windscreen and the metal at its foot. Frame, three wipers, mirror |
| `hatch` | 5,628 | 8,638 | Back of the cabin with three windows. Frames, the striped shelf behind the seats |
| `roof` | 2,276 | 2,276 | What's left between screen and hatch |
| `nose` | 3,448 | 4,768 | The mouth with its lip, bucket and wires |
| `tailL` | 3,808 | 4,360 | Left tail corner. Red lamp, tail pipe, number plate |
| `tailR` | 3,804 | 4,268 | Right tail corner. Red lamp, tail pipe |
| `sillL` | 2,004 | 2,004 | The strip under the door |
| `sillR` | 1,984 | 1,984 | Its twin |
| `wingFL` | 7,104 | 8,208 | Front wing back to the door. Arch liner and lip, amber lamp, lamp well |
| `wingFR` | 7,084 | 8,188 | Its twin |
| `wingRL` | 2,848 | 3,490 | Rear wing. Arch liner and lip |
| `wingRR` | 2,796 | 3,438 | All that nobody else wanted |

Left and right differ by a few triangles. The corners of the skin are mirrored, but the diagonals between them aren't, so the knife meets slightly different triangles on each side. The loose parts are four wheels, two lamps, two bumpers, two seats and the steering wheel with its dashboard. Together they make 28 parts and 102,778 triangles. `node tools/numbers.mjs rosso` prints the same list for your own car.

If you spot an odd bit in a picture and can't tell what it is, point at it:

```
node tools/pick.mjs rosso dance 0 200,400
```

That prints `200,400 bonnet`, the part under that pixel at second 0 of the film. (Parts that share a mesh all answer with the first one's name, so every wheel says `wheelFL`.)

Next: [the robot that wears these panels](03-the-robot.md).
