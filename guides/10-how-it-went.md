# 10. How it went, wrong turns included

The other guides make this look tidy, as if it had been written down in one go, correct from the first line. It didn't go like that. There was a whole first version that got thrown out, and a lot of what came after started with looking at a picture and not liking it.

Here's the order things were really done in. If you make your own car, follow the order and skip the mistakes.

## Four lines before any code

Each car started as four short answers: what kind of car, who is it, what does it do, where does it stand.

| | Car | Character | Gesture | Place |
|---|---|---|---|---|
| Verde | dark green fastback, engine in the tail | broad, planted, sure of itself | waves hi | stone slabs, olive tree |
| Crema | small round cream coupe | big eyes, soft heart | makes a heart | gravel, olive tree, lavender |
| Rosso | maroon tourer, mostly bonnet | long, low, light on its feet | dances | cobbles, pillar with roses |
| Azzurro | silver-blue coupe, doors open upwards | upright, a little proud | salutes | tiles, two cypresses |

It looks like nothing, and it settles a lot of small decisions later. When you're choosing how wide a shoulder should be, "sure of itself" is a better answer than any number.

## The first version

It worked. The films rendered, they looped, the cars turned into robots. And they weren't good, for four separate reasons.

**The cars were blocky.** Everything was drawn on one grid of 270 pixels, with 13 plain panels per car. On a grid like that a door handle is smaller than a pixel. So you saw "a car", four times, in four colours.

**Parts flew.** Every panel had a start and an end and travelled between them on its own. It was smooth, and it looked like a trick with threads. Nothing held anything.

**The robots were cousins.** One skeleton did for all four, repainted.

**A sign did the acting.** A symbol floated next to the hand to explain the gesture. With the sign there, the hand got away with doing very little.

It would have been possible to polish that. It was thrown away instead, and each of the next steps answers one line of the list.

## Two sizes of pixel

The blockiness had an obvious fix (more pixels) that would have killed the charm. The garden looked good in big squares. It was only the car that suffered.

So they were split. The garden went **down**, to 180 pixels across, and the car and robot went up to 540, three times finer, laid over it. A wire wheel can be a wire wheel now, and the olive tree is still made of squares you can count.

The finer painter then got the things a car needs and a garden doesn't: soft shadow edges, shade where parts nearly touch, a little world for paint and chrome to mirror, and a separate sheet for glass so that you can see the seats. That's all in [the pixels](05-the-pixels.md).

## The cars, which took the longest

Most of the work went here, and it's the right place for it.

The routine was the same for each one. The side line first, then the width seen from above, then the wings, then the cabin. After that the windows as real holes with real glass, and the bright parts last. After every change `tools/car.mjs` drew it from four sides, and the next correction came from that picture.

The five things that helped the most, in order:

1. getting the roof low enough
2. leaning the sides of the cabin in
3. round lamps with a bowl behind the glass
4. thin bright frames round the windows
5. seats you can see through them

Notice that the first two cost nothing. They're changes to a few numbers. Bright parts only turn up at number three, and they wouldn't have saved a car with a tall roof. [The car's shape](01-the-car-shape.md) goes through all of it.

## A skeleton worth showing

The second round of robots was built from the inside. Cast frames, joints with pins you can see, hands with fingers that bend. Pistons were bolted to two bones at once, so they get longer and shorter by themselves and nobody has to animate them.

Then `bots/looks.js` gave each robot its own lengths, its own way of being built, and a head nobody else has: a racing helmet, a round one with an aerial, a pointed crest, a peaked cap. That was the end of the cousins. See [the robot](03-the-robot.md).

## One sentence that fixed the change

For the flying parts there wasn't a clever curve or a better set of times. What fixed it was deciding how the thing folds:

> The car folds in the middle, and bones carry the panels.

The skeleton lies folded inside the closed car at a bit over half its size, ribs under the bonnet, legs back over the rear axle. The back wheels push, the middle climbs, and the front half ends up hanging as a chest. Every panel is bolted to a bone from the first moment, so none of them has to fly anywhere. It pops, it swings on its hinge, it locks.

Three details then gave it weight. The springs squat before anything opens. Each foot takes one real step. And at the end the armour tightens from the feet up.

It's worth remembering how that went. The first version's panels moved beautifully. They were moving when they should have been carried.

## Numbers found what eyes had missed

There are 28 parts per car and sixteen main bones, and you can't watch them all. `tools/check-shift.mjs` was written to watch them: 60 times a second, every jump, every spin, every part that touches nothing, every foot that slides.

It earned its keep with a door. A seat had been moved, everything looked fine in the pictures, and the tool said that the door turned 160 degrees between one picture and the next. The two ends of its path were facing nearly opposite ways, so it took the whole turn at once. The cure was to give it a second fold, a bit later, so that it turns in two goes. If you want to see what such a row looks like, Azzurro's doors have three steps: open upwards, up behind the shoulders, then down and back into place.

## The moves, without the sign

With the floating symbol gone, the body had to do it. Every gesture was judged as a thumbnail, by its outline, and each needed something else.

The wave got a raised elbow, an open hand and five even swings, over the side of the picture where there's only paper.

The heart was the difficult one. It needed longer arms to close at all. And the doors hid the hands, so they moved to Crema's back, where they now lie closed like a beetle's wing cases.

The salute was correct and dead. It stopped so completely that it looked as though the film had stuck. Slow breathing under every pose and a blink fixed that. [The moves](06-the-moves.md) has the numbers.

## Then it was far too loud

A film has a bit over two hundred moments that make a sound. The first soundtrack played them all, at the same level, and it was noise.

It turned into a machine once they were ranked: a few leaders, some helpers, and little ticks for the rest. After that came a motor for each car, a tune per move in its own key, one small courtyard that they all echo in, and one loudness for all four films, so that you don't jump when the next one starts. See [the sound](07-the-sound.md).

## Showing it to someone who hadn't seen it

If you build a thing for long enough you stop seeing it. So near the end a fresh reviewer got both versions, the films and a list of questions. No history and no explanations.

The list that came back:

- a headlamp that floated on its own for half a second
- a black slab behind another lamp
- a heart that didn't quite close
- a salute that froze

All four were in plain view, and all four were fixed before the films were made. [Check your work](09-check-your-work.md) says how to do it.

## Making it something you can play with

The painter that makes the films needs about 40 thousandths of a second per picture, with one processor doing nothing else. For a film that's fine. On a page it would be 25 pictures a second at best, and a good deal less on a phone.

Three things made it quick:

1. The painted panels were cut along their colour lines into plain triangles, once, ahead of time (`engine/settle.js`). Nothing has to be worked out per pixel any more.
2. The finished parts were packed small (`engine/pack.js`), so that a car opens in a fraction of a second. Building one from scratch takes one to two.
3. The painter was written a second time, for the graphics card (`engine/card.js`), and compared with the first one at 21 moments. About 0.3 percent of the pixels come out different, nearly all of them by a single step of their colour ladder.

The third one is the kind of job where you're tempted to look at both and say "looks the same". Counting the pixels is what makes it safe to change either of them later.

Then the page itself: tap a car, pick a move, drag to turn it round. And a lever, because once you've seen the change a few times you want to do it slowly, with your own hand, and stop halfway. [The page](08-the-page.md) covers all that.
