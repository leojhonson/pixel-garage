# The whole method in one prompt

Paste everything below the line into a capable coding agent. It doesn't need this repo. Change the words in CAPITALS to get your own car.

It's long because the numbers are in it. "Make it look heavy" gets you nothing. "The springs go down 5.5 cm before anything opens" gets you a heavy car.

---

Make a film of about 20 seconds, 1080 by 1080 at 60 pictures a second, that loops without a visible join, and a one-file web page with the same thing to play with. Write all of it in plain JavaScript. No graphics library, no 3D files, no image or video generator, no audio samples.

## What happens

A VINTAGE-STYLE DARK GREEN FASTBACK stands on a small ragged patch of STONE PAVING WITH AN OLIVE TREE AND ONE POT, on plain cream paper. After a moment it starts up, unfolds into a robot, WAVES HI WITH AN OPEN HAND, and folds back into the same car on the same spot. Nobody clicks anything and no text explains it. Design both yourself: no badge, no maker's name, no character anyone knows.

## Work in this order

Render a picture after each step, look at it, and don't go on until it's right.

1. The closed car from four sides.
2. The robot standing, from four sides.
3. The change at twelve moments.
4. The gesture, shrunk to a thumbnail.
5. The sound, measured against the landings.
6. The page.

## The car

Work in metres. Describe the body as a function that gives the distance to the skin, negative inside. Start with three curves along the length (top, underside, half width) and a rounded cross-section between them. Weld on wings, which are ovals led along a line, with

    h = max(k - |a - b|, 0) / k,   result = min(a, b) - h*h*k/4

where k is the width of the weld, around 0.14 m. Add a cabin whose sides lean in by about 10 cm on the way up. Get the roof low: 1.24 to 1.37 m.

Turn that into a mesh with cells of 3 to 4 cm. Cut the one mesh into about 17 panels (doors, bonnet, lid, screen, roof, wings, sills, nose, tail), and split triangles exactly on every border: the new corner sits at a / (a - b) of the way between two corners with values a and b. Give each panel a thickness and a lining, because people will see the inside.

Then dress it. Windows are real glass with thin bright frames. Lamps are round with a bowl behind the glass. Add bumpers, spoked or capped wheels, handles, wipers, mirrors, pleated seats, a thin steering wheel. Most of your time belongs here.

## The robot

About as tall as the car is long. Hips, waist, chest, head, arms and legs in two pieces, feet, and hands with four jointed fingers and a thumb. Pick proportions that suit THIS CAR'S CHARACTER, legs and shoulders first. Under the armour you should see a machine: cast frames, joints with pins, and pistons pinned to two bones so that they lengthen by themselves.

A pose only says where hips, hands and feet are. Work out knees and elbows from the triangle: with bone lengths p and q and a distance d, go (p² - q² + d²) / (2d) along the line and √(p² - that²) out to the side.

## The fold

This is the part that decides everything, so stick to one idea: the car folds in the middle, and bones carry the panels.

A complete skeleton lies folded inside the closed car at 54 to 58 % of its size, in two halves, ribs under the bonnet and feet over the back axle. Every panel is fixed to a bone before anything moves. The front half ends up hanging as the chest and arms, the rear half becomes the legs, the cabin folds away behind the shoulders. A panel only does small honest things: its catch pops it 4 cm out, it swings on a hinge or slides, and it locks after going about 2 % too far. If it has to cross open air, draw a telescopic arm that holds it.

Over 6.4 seconds:

| Seconds | What |
|---|---|
| 0.0 to 0.5 | springs squat 5.5 cm, motor revs |
| 0.4 to 1.1 | catches let go, nose to tail |
| 0.8 to 2.2 | doors, wings and tail swing out |
| 1.6 to 3.2 | back wheels push and roll, the middle climbs, the skeleton grows to full size |
| 2.8 to 4.0 | arms open |
| 3.5 to 4.3 | head comes up, then turns |
| 3.8 to 4.5 | first step, 74 cm, with dust where it lands |
| 4.7 to 5.4 | second step |
| 5.1 to 5.9 | armour tightens from the feet up |
| 5.9 to 6.4 | eyes light, fists close |

Going home is the same path backwards in 5.2 seconds. Panels never all start or lock together. The planted foot doesn't slide.

## The move

Write it as a few poses with times. Hips go first, the chest 0.045 seconds later, wrists 0.085, fingers 0.1. Get there fast, go slightly too far, come back, and then hold still long enough to be read. Keep the hand in front of empty paper. Nothing floats beside the robot to explain it. Under everything it breathes, about once every 2.4 seconds, and it blinks.

## The picture

Use two grids: 180 pixels wide for the garden, 540 for the car and robot, laid over each other and enlarged by whole numbers with hard edges. View it in parallel from 24 degrees above, with the sun at the upper left in front.

Write a small painter that keeps depth, surface direction, material and part number for each pixel, with glass on its own sheet so that the seats show through. Then for each pixel:

1. Work out one brightness. Sky from above, less where neighbours stand close in front, plus the sun with its shadow. Paint mirrors a little of a made-up world (bright sky, a dark hedge at eye level, pale ground), and chrome mirrors nearly nothing else.
2. Darken the outer edge, anything just behind something nearer, and the joints between parts. Lighten creases that turn up to the light.
3. Pick a step on that material's colour ladder. Seven colours made by hand, cool in the dark, warm in the light, with two blended steps between each pair for the car. Nudge the rounding with a 4 by 4 pattern so that the steps don't show as bands.

## The sound

Compute it all from the same table that moves the panels. A motor is short pushes sent into a pipe that echoes them back. A panel that locks is a handful of ringing tones that don't fit together like a chord: lower for big panels, placed left or right where you see them. Add servos, ratchets, hinges, and feet with weight.

Then rank the locks. In each quarter of a second one leads, a few help, and the rest are little ticks. Put a short tune under it, in a key of its own, that climbs with the car and steps forward for the move. Aim for -15 LUFS with peaks under -1.5 dB, and no step where the loop joins.

## The page

Tap the car and it stands up. Four moves to pick from. After a move it folds back by itself, and a move picked early waits its turn. Drag to turn it. Give people a lever that works the change by hand, forwards and backwards. For speed, cut the coloured panels into plain triangles once, pack them into the file, and repeat the painter as shaders. Compare the two painters by counting pixels. It has to work with a thumb on a phone.

## Before you say it's done

Make a sheet of 24 pictures across the film and look at it, then 12 of the change alone.

- Would you hang the car on a wall?
- Can you follow the bonnet the whole way?
- Does anything float, jump or sink into the ground?
- Can you name the gesture when the sheet is tiny?
- Are the first and last pictures the same?
- Does every landing have a sound?

Fix what you find and look again. Then say plainly what you couldn't check.
