# 08. A page you can poke

A film decides everything for you. On the page you tap a car, it stands up, and you choose what it does. The whole toy is one file, `index.html`, 7.1 MB, and it needs no server. The only thing it loads from outside is its two fonts, and without them it falls back to what the computer has.

The source is `page/app.js` and `page/template.html`. `node scripts/build-page.mjs` packs them, the cars and the sounds together. It reuses what it made last time, so after a change to a car, a robot, a move or a sound, add `--fresh`.

## The page is a small table of states

At any moment the page is in one state, and each state only knows how long it lasts and what follows.

| State | Lasts | Then |
|---|---|---|
| `car` | until you tap or pick a move | `wake` |
| `wake` | 1.3 s | `shift` |
| `shift` | 6.4 s | the move that's waiting, or `stand` |
| `stand` | until you tap or pick | a move, or `back` |
| `move` | 4.2 to 8.5 s, by move | the next one waiting, or `back` |
| `back` | 5.2 s | `rest` |
| `rest` | 0.95 s | `car`, or `wake` if a move is waiting |
| `hand` | while you hold the lever | `settle` |
| `settle` | until the lever gets to one end | `stand` or `car`, or a waiting move |

Pick a move while the car is still unfolding and it waits its turn. Pick the same one again and it's cancelled. That's one variable, `next`, and it means there are no dead buttons.

None of this draws anything. The state says "we're 2.3 seconds into the shift", `Stage.moment()` turns that into lamps, springs and a stance, and the painter paints it. The films go through the same function. So a fault in the page is nearly always in this table, and a fault in the picture is nearly always in the engine.

The first 0.3 seconds of the wake-up are skipped (`START` in `app.js`). A film can afford a quiet beat. A tap wants an answer.

## Why the film painter was too slow

The painter from [guide 05](05-the-pixels.md) runs on the processor, one pixel after another. Measured on the machine these notes were checked on, it takes about 40 ms a picture, which is 25 a second with nothing else to do. On top of that, modelling a car takes one to two seconds. Three things fixed it.

### 1. Settle: ask for the colour once

Rosso and Crema carry their colours as a question, `plan(x, y, z)`, asked again for every pixel. A graphics card can't call our JavaScript, so `settle()` in `engine/settle.js` asks ahead of time. It splits each triangle that has more than one colour in it, first in half and half again until its sides are 1.2 cm or less, then exactly along the border, which it finds by halving the gap 12 times.

![The corner of Rosso's side window: left, large plain triangles, right, the same triangles cut into glass, frame, paint and shut line](pictures/page-settle.png)

*The lower back corner of a door window. The triangles in the middle of the glass stay large. Only the ones that see a border are cut up.*

Rosso's left door goes from 4,590 triangles to 16,493. The picture hardly notices: across the twelve frames we compared, at most 18 of 291,600 pixels changed.

### 2. Pack: send small numbers

A corner is three positions, three numbers for the way it faces, and a material. Written the ordinary way that's a lot of bytes that look random, and zip can't do much with random. `engine/pack.js` makes them small first:

- positions become whole numbers, 8192 steps to the metre, which is about an eighth of a millimetre
- facings become one byte each
- each number is stored as the difference from the one before

The differences are small because corners are written in the order the triangles meet them, so neighbours in the list are neighbours on the car.

**The first corners of Rosso's roof, `x` only:**

```
in metres        -0.4199   -0.4199   -0.4252   -0.4216   -0.4266
times 8192        -3440     -3440     -3483     -3454     -3495
difference        -3440         0       -43       +29       -41
no minus signs     6879         0        85        58        81
```

The last line folds minus into plus: a positive `d` becomes `2d`, a negative one becomes `2|d| - 1`. So 29 gives 58 and -43 gives 85. Over the whole car three out of four now fit in one byte. The high bytes, which are mostly zero, go in a list of their own, and zip squeezes that to almost nothing.

For all of Rosso's positions:

| Kept as | Before zip | After zip |
|---|---|---|
| ordinary 4-byte numbers | 1,763 KB | 992 KB |
| whole numbers | 882 KB | 524 KB |
| differences, low and high bytes apart | 882 KB | 389 KB |

Triangles get the same treatment, as "how many corners ago". For the roof every single one of those fits in a byte.

All in all Rosso is 760 KB zipped. The browser unzips it and has the parts back in about 20 ms, and setting up its garden and skeleton takes another tenth of a second or two. `node tools/numbers.mjs rosso --page` prints the sizes for any car.

The three sources of weight in `index.html` are the cars with 3.8 million characters, the sounds with 2.1, and the small pictures with 1.1. All the code and the page itself come to 0.4.

### 3. One long list, and a painter made of shaders

`engine/card.js` puts every mesh of a car, bones included, into one buffer. For Rosso that's 222,306 corners of 12 bytes, sent to the graphics card once. Each corner carries its seat number, and there are 111 seats. To move the whole car, each frame sends one table with a matrix per seat: 111 x 48 bytes = 5,328 bytes. The other 2.5 MB stay where they are.

Then eight short passes paint the picture:

| Pass | Makes |
|---|---|
| `sun` | distances as the sun sees them, for shadows |
| `solid` | depth, facing, material and part number of everything that isn't glass |
| `panes` | the same for glass |
| `under` | how low the car hangs over the ground |
| `hang` | that, blurred: the dark patch under the car |
| `tone` | a brightness for each pixel |
| `art` | ladder, pattern, edges, glass, garden: the finished 540 by 540 picture |
| `show` | the picture blown up to your screen with hard square pixels |

They repeat `hero.js` and `raster.js` step by step, with the same numbers. That's the price: change a number in one and you have to change its twin in the other, or the page and the films drift apart. When the two were compared at 21 moments, about 0.3 % of the pixels differed, nearly all by a single rung.

Dust, steam and sparks are so few that the old code still draws them, on a sheet that's laid on top.

If the browser has no WebGL 2, the page uses the film painter on a plain canvas. It's slower, but the picture is the same.

A parked car has nothing to show but falling petals, so it's redrawn every 60 ms only, or once a second for people who asked their system for less motion. And nothing is painted while the stage is scrolled out of view.

## Drag and lever

Drag, and the car turns 200 degrees for one full width of the picture. Let go and it rolls on a bit. When the show starts it comes round to face you again, so that it doesn't wave at a tree.

The lever is the best part for understanding the fold. It's a slider from 0 to 1000, and its value *is* the time in the change. You can stop halfway, go back three millimetres, and watch one door latch and unlatch. Let go and it finishes by itself towards the nearer end.

## Sound that keeps up

`actSound(stage, move, part)` in `engine/synth.js` renders one act on its own: `open`, `move` or `home`, with its echo left to ring out. The build stores twelve MP3s, an opening and a homecoming for each of the four cars and one for each of the four moves.

A browser may need a moment to unpack one of those. So when a sound turns up late, it doesn't start from its beginning. The page looks at how far the picture has got and starts the sound at the same place. When you switch to another tab, the clock and the sound stop together and go on together.

The lever can't have a recording, since nobody knows how fast you'll pull. Each panel that lands on the way makes its own knock instead, worked out on the spot from its size and what it's made of. There's a pause of at least 0.03 seconds between two knocks, or a fast pull would be one long rattle.

## Adding a car

Once it's in `cars/index.js`, it gets its button, its sounds and its little portraits from the build. What's left is one line of colour in `page/template.html`:

```css
:root[data-car=mycar]{--field:#e2694a;--deep:#cc5033;--pop:#4b1022;--on:#fff0dc;--em:.25}
```

- `--field`, the page around the car. Both the car and the green garden have to stand out from it.
- `--deep`, a slightly darker version for the huge name behind the car.
- `--pop` and `--on`, buttons and the writing on them.
- `--em`, the size of the name: about 0.98 divided by the width of the word in ems.

Look at a narrow window too. The rows of buttons there are laid out for four.

## Adding a move

Write the move first ([guide 06](06-the-moves.md)) and give it its music ([guide 07](07-the-sound.md)). The page then makes a button for it. Two things in `scripts/build-page.mjs` make that button nicer: its word in `words` (otherwise it's the move's own name with a capital), and in `PORTRAIT` the second at which it looks most like itself (otherwise it's the middle of the move).

A move's sound is recorded once, with the car that performs it in its own film. If no car does, the first one in `cars/index.js` steps in. The motor and the clanks in it are that car's, even when another robot does the move on the page.

## Testing it without a browser

```
node scripts/build-page.mjs
node scripts/test.mjs page
```

The test opens the built file in a pretend browser, a small stand-in with a clock that's turned by hand (`scripts/pretend.mjs`). It plays all four moves on every car, checks that a move picked early waits its turn, taps the car up and down again, pulls the lever both ways, and then does it again without a graphics card. It takes about twelve seconds.

It can't see. A button on top of the car's nose would pass every check. So open the real page as well, on a computer and on a phone, and go through [guide 09](09-check-your-work.md) with it.

On a keyboard, 1 to 4 pick the moves, and with the car in focus Enter or space taps it and the arrow keys turn it. An address ending in `#rosso` opens on that car.
