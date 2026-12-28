# 05. From light to a handful of colours

Every pixel of the car is lit on its own, gets one brightness, and then picks one colour from a short list. Nothing is painted large and shrunk afterwards. This guide follows a pixel through all of it.

The files are `engine/raster.js` (the garden), `engine/hero.js` (car and robot) and `engine/palette.js` (every colour).

![The same corner of Rosso in six steps, from a dark grey form to the finished pixels](pictures/pixels-passes.png)

*Each picture adds one step. Between 3 and 4 the grey values turn into colour, and that's also where most of the brightness levels disappear.*

## Two sizes of pixel in one picture

The garden is drawn 180 pixels wide. The car is drawn 540 wide and laid over it. In the finished picture every garden pixel is a block of exactly 3 by 3 car pixels.

![Rosso's front corner, left on a grid of 180, right on a grid of 540](pictures/pixels-180-540.png)

*One crop, one painter, two grids. On the left the wheel is a guess. On the right you can see the spokes.*

The first version drew everything on one grid of 270. That sat badly between two wishes. A metre was 43.5 pixels then, so Rosso's door handle, 1.8 cm high, got less than one pixel, and all four cars came out as "a car". Now a metre of car is 87 pixels and the handle gets one and a half. The garden went the other way, to 29 pixels a metre, because big squares are the charm of the thing and a tree doesn't need spokes.

The step between them has to be a whole number. With 3, each fat square starts and ends where a fine one does. With 2.5 the edges would drift against each other.

## The camera can't see perspective

It looks down at 24 degrees, and it's a parallel view: things don't get smaller further away. That's not realistic, but a panel that swings towards you stays the same size, and you can follow it with your eyes.

Here's the sum for any point. `x` runs to the right of the picture, `y` up, `z` towards you, all in metres. The centre of the picture looks at a height of 2.06 m, which leaves room for a robot with its arm up.

```
right = 270 + 87 * x
down  = 270 - 87 * ((y - 2.06) * cos 24° - z * sin 24°)
near  = (y - 2.06) * sin 24° + z * cos 24°          cos 24° = 0.9135, sin 24° = 0.4067
```

**Where does Rosso's near front wheel land?** Its middle is 1.30 m in front of the car's centre, 0.33 m up and 0.68 m to the side. The parked car is turned by 218 degrees, and that puts the wheel at x = -0.606, y = 0.33, z = 1.336.

```
right = 270 - 87 * 0.606 = 217.3
down  = 270 - 87 * (-1.73 * 0.9135 - 1.336 * 0.4067)
      = 270 - 87 * (-1.580 - 0.543) = 270 + 184.8 = 454.8
near  = -1.73 * 0.4067 + 1.336 * 0.9135 = 0.52
```

You can check that one: `node tools/pick.mjs rosso dance 0 217,455` answers with a wheel.

`near` decides who's in front. Every pixel remembers the nearest thing it has met so far, and anything further away is ignored. The garden's plants keep their `near` values too, so a tree in front of the car hides it, even though they were drawn on different grids.

## How bright is this spot?

Three things add up.

**The sky.** Everything gets a little light from above: `0.17 + 0.13 x up + 0.10 x towards you`, where the two numbers say which way the surface faces (1 is straight at it).

**Near shade.** Corners are darker because their neighbours block the sky. For each pixel the painter looks at 12 spots in a small spiral around it, 2 to 17 pixels away. Each one that stands 3 to 90 cm in front takes away some sky, up to 82 % together. Look at the first grey picture above: the lamp wells and the wheel arches are dark before the sun has done anything.

**The sun.** It stands to the upper left and in front, 46 degrees high. Before anything is painted, the whole scene is drawn once from the sun's side, distances only, on a grid of 900 by 900 that covers 9.2 m. So one cell is about a centimetre. A spot that is further from the sun than the distance noted there is in shadow. The painter asks the four nearest cells and blends the answers, which softens the edge a bit.

```
brightness = sky x open + 0.7 x sun
```

`sun` is how squarely the surface faces the sun, 0 to 1. `open` is what the near shade left over.

## Paint and chrome look at a world that isn't there

Shiny things show their surroundings, and our car stands in an empty picture. So `world(x, y, z)` in `engine/hero.js` makes some up. It takes a direction and returns a brightness:

| Looking | Sees | Brightness |
|---|---|---|
| straight up | sky | 0.48 |
| lower | brighter sky | rising to 0.86 |
| just above level | pale horizon | 0.86 |
| level | a dark hedge with a wavy top | 0.07 |
| down | warm paving | 0.44, falling to 0.30 |

How much of that ends up in the pixel depends on the material. Chrome is nearly all mirror (88 %). Steel and brass take a third. Paint takes 13 %, and more towards the rim of a shape, where real paint starts to shine as well.

The dark hedge does the most work. With the hedge taken out, Azzurro's bumper lost the thin dark line along its middle and looked like painted plastic.

**One real pixel, from start to end.** Take (200, 400) in the first frame of Rosso's film, on the bonnet. The surface there faces 0.876 up and 0.468 towards us, it's 0.827 square to the sun, nothing shades it, and the near shade leaves 0.822 of the sky.

```
sky         0.17 + 0.13 x 0.876 + 0.10 x 0.468          = 0.331
            0.331 x 0.822 + 0.7 x 0.827                 = 0.851

mirror      this spot reflects the sky overhead           0.482
            dimmed by the near shade                    x 0.884 = 0.426
            share for paint, close to face on             0.135

brightness  0.851 x 0.9 + 0.426 x 0.135 - 0.045         = 0.778
```

Hold on to that 0.778.

## The ladder

Each material owns seven colours, from dark to light, typed in by hand. Rosso's paint:

```
#14060f  #260916  #3c0c1c  #560f22  #74182a  #a54048  #f2bda6
```

The garden uses just these seven. The car's painter puts two more between each pair, which makes 19. They're blended in squares, `sqrt((1 - f) x a² + f x b²)` for red, green and blue, because a plain average of two screen colours comes out too dark.

![Eight colour ladders with 7 and with 19 rungs, and below them a small coupe painted with two different yellow ladders](pictures/pixels-ladders.png)

*Top: the ladders as they are. Bottom: a copy of Crema in yellow, once with a ladder that only changes brightness and once with a hand-tuned one. More on that below.*

Our pixel's brightness of 0.778 lands at `0.778 x 18 = 14.0` on the long ladder. Rung 14 lies two thirds of the way from `#74182a` to `#a54048`. For red that's `sqrt(116² / 3 + 165² x 2 / 3) = 150`, and all three together give `#963640`. That's the colour in the film.

## Sixteen numbers that hide the steps

If you round every brightness to the nearest rung, a smooth bonnet breaks into bands with hard borders, like a map with height lines. So the rounding gets a nudge that depends on where the pixel is. These numbers repeat over the whole picture:

```
 0   8   2  10
12   4  14   6
 3  11   1   9
15   7  13   5
```

```
nudge = (number + 0.5) / 16 - 0.5            from -0.47 to +0.47
rung  = floor(brightness x 18 + 0.5 + nudge x 0.55)
```

**Say a patch has a brightness of 0.696.** Times 18 that's 12.53, almost exactly between two rungs. A pixel under the 0 gets `floor(12.53 + 0.5 - 0.26) = 12`. A pixel under the 15 gets `floor(12.53 + 0.5 + 0.26) = 13`. Go through all 16 and every number from 7 up gives 13. That's 9 pixels light, 7 dark, neatly mixed, and from a step back your eye sees 12.5.

![The foot of Rosso's windscreen four times: 7 and 19 rungs, each with plain rounding and with the pattern](pictures/pixels-dither.png)

*Compare the bonnet at the bottom left of each picture. With 7 rungs the pattern has to work so hard that you see the dots. With 19 it only has to smooth the borders.*

The 0.55 sets the strength. At that value a brightness close to a rung stays plain, and only the borders between rungs get mixed. We tried 1.6 and Azzurro's wing was covered in dots. Chrome and lamps use 0.25, since they should look hard and clean.

## Drawing the edges like you'd do by hand

After the light, `shade()` goes over the picture once more and looks at each pixel's four neighbours:

- **Outline.** A pixel with nothing next to it drops to the darkest rungs, unless the sun is on it and it's a top or left edge. Then it only loses 28 %.
- **Something in front.** If a neighbour stands more than 10 cm closer, brightness is halved. From 3 to 10 cm it's times 0.72. That's the thin shadow around a bumper.
- **A joint.** If the pixel to the left or above belongs to another part, times 0.74. Each part has a number, so the painter knows.
- **A crease that turns up to the light** gets 0.13 extra. It draws the bright line along the top of a sill or a lip.

The order is important. All of this changes the brightness *before* the ladder is asked, so an outline on a red car is the darkest red and not some separate black.

## Glass

Windows go onto a sheet of their own while the rest is drawn, so the seats behind them are already finished. Then the painter darkens what's behind to 62 %, cools it a little, and adds the mirrored world in ten plain steps. Near the window's edge it darkens a bit more.

Glass is the one place where colours are mixed freely. So a picture holds more colours than the ladders alone would give: 432 in the first frame of Rosso's film. Its garden gets by with 48.

## Making a ladder of your own

The usual mistake is to pick a yellow and multiply it. The left car above shows what that does: the shade goes to olive mud and the roof has no shine. Both cars have the same shape and the same light, and both ladders started from `#c8921c`.

```js
// PAINT in engine/palette.js
mustard: ['#3a2330', '#6b3f2c', '#9c6826', '#c8921c', '#e3b23a', '#f5d877', '#fffbe0'],
```

1. **Start with rung 4**, the fourth from the left. That's the colour people will name.
2. **Go down and turn it.** Shade isn't the same colour with less light. Yellow goes through brown to a dark plum, red goes towards wine, green towards blue-black.
3. **Go up and pale it.** The sixth is already milky, the seventh is close to white. Only the brightest spots reach it, so it may jump.
4. **Keep the three in the middle close together.** Most of a panel lives there.
5. **Watch reds.** If the light steps leave red too early, you get orange patches on the roof.

Then set `paint: 'mustard'` in the car's file and look at it with `tools/car.mjs`. Judge it on the car. Strips in a row can look lovely and still make a dull door.

Other materials sit in `LADDERS` in the same file, with one word in front that says how they behave: `matte`, `metal`, `mirror`, `paint` or `glow`.

## The patch of garden

`setting` at the end of a car's file is the whole order:

```js
setting: { paving: 'cobble', seed: 11, petals: ['#b33b6e', '#f6adb5'],
  props: [['pillar', [-1.8, -1.32], 1.55, 5], ['cypress', [-0.98, -1.72], 2.35, 31], ...] },
```

There are four pavings (`slab`, `cobble`, `gravel`, `tile`) and seven things to put on them (`olive`, `cypress`, `urn`, `lavender`, `pillar`, `rock`, `tuft`). After the name come the place, the size and a seed that decides how the leaves fall. Two or three plants are enough. Put them at the back left, and leave the right side empty, because that's where the robot raises its hand.

The garden never moves, so it's painted once, in three versions: in the sun, in shadow (two rungs darker), and right under the car (up to three). For each frame the painter only decides which version a pixel shows. The third one is easy to forget. It's found by looking down on a coarse 96 by 96 map of how low the car hangs over each spot. Leave it out and the paving between the wheels stays as light as the rest of the shadow, and the car seems to hover a little.

Colour, shape and light are done now. [Guide 06](06-the-moves.md) gets the robot to do something with them.
