# 04. How the car folds up into a robot

This is the guide the whole project hangs on. If the change works, people forgive a wonky mirror. If it doesn't, the nicest car in the world won't help.

We'll follow Rosso most of the way, the long maroon one. All the numbers come from the real code, and you can print them yourself:

```
node tools/times.mjs rosso
```

That lists every part of the car, when it lets go, when it locks, which bone it ends on and how far it travels. Keep it open next to this page.

![Rosso from the side in eight stages, from closed car to standing robot](pictures/fold-stages.png)
*The whole change, 6.4 seconds. Under each picture is the time and, in brackets, the share of the change from 0 to 1. Look at the bonnet from 2.11 to 3.01: its back edge goes up, its nose stays low, and it ends as a chest.*

## Why it folds in the middle

The obvious way to do this is to give every panel a start and an end and slide it from one to the other. That was the first version here, and it was a mess to look at. The panels moved smoothly and it still looked wrong, because thirteen pieces of metal were floating through the air with nothing holding them.

Think about what a real machine would do. It wouldn't throw its bonnet at its own chest. It would have the bonnet bolted to the chest already, and it would move the **chest**.

So that's the rule here: bones do the travelling, and panels hang on to bones. The car breaks at the front edge of the doors like a pocket knife. The middle goes up. The front half ends up hanging with its nose down and becomes the chest and arms. The back half hangs down from the hips and becomes the legs. The cabin rides up between them and folds away behind the shoulders.

`tools/times.mjs` has two columns that show how well this works. `path m` is how far a part travels through the world. `own m` is how much of that it does by itself, measured against the bone it's bolted to.

| Rosso | path | own | share it does itself |
|---|---|---|---|
| bonnet | 4.20 m | 0.48 m | 11 % |
| nose | 4.75 m | 0.89 m | 19 % |
| front bumper | 5.27 m | 1.09 m | 21 % |
| left rear wing | 2.75 m | 0.92 m | 33 % |
| left door | 4.03 m | 1.43 m | 35 % |
| roof | 3.82 m | 2.35 m | 62 % |

The bonnet travels more than four metres and moves half a metre. The roof is near the other end of the list. It has to change halves, from the hips to the chest, and there's no way round that.

![The bonnet's path through the world on the left, and seen from the chest bone on the right](pictures/fold-bonnet.png)
*The same bonnet at the same six moments, twice. Left, how you see it. Right, how the chest sees it: it barely shuffles.*

### What happens with the wrong bone

`ride` is the bone a panel is bolted to while the car is closed. It's one word in the table and it matters more than all the times together. Here's what you get if you change it.

![Three rows: the front half riding the chest, only the bonnet riding the hips, the whole front half riding the hips](pictures/fold-wrong-bone.png)
*Same times, same seats, only `ride` is different.*

In the middle row only the bonnet rides the hips. At 2.56 seconds it floats flat in the air while the car it belongs to is standing on its nose next to it. Its own path goes from 0.48 to 2.21 m. In the bottom row the whole front half rides the hips, so it rears up nose first, and the chest it should be covering is hanging out underneath with its arm dangling.

If your parts swarm, fix `ride` first. Don't touch the times until it's right.

## There's already a skeleton in the boot

And under the bonnet. The closed car has a complete skeleton in it, lying down, a bit over half size, in two halves.

![Rosso drawn see-through with the small folded skeleton inside, next to the full skeleton standing](pictures/fold-skeleton.png)
*Both at the same scale. The front half lies on its back with its head towards the cabin, the back half lies on its front with its feet over the rear axle.*

Three things in `engine/shift.js` describe this.

**`lying`** is the stance of the back half. The hips are at (-0.36, 0.60), tipped over by 90 degrees so that the legs run straight back. The feet are at (-1.44, 0.42), just past the back wheels. This is the same for all four cars.

**`nest`** is where the bottom of the chest lies, with the breast facing up under the bonnet and the neck pointing back at the cabin. That sounds upside down until you fold it. Lift the neck end and the breast turns to face forwards, with the bonnet still on it.

**`small`** is the size it's hidden at. While the middle climbs, from share 0.25 to 0.52, it grows to full size.

| | Verde | Crema | Rosso | Azzurro |
|---|---|---|---|---|
| `nest` (x, height) | 1.39, 0.56 | 1.14, 0.50 | 1.36, 0.46 | 1.46, 0.54 |
| `small` | 0.58 | 0.54 | 0.54 | 0.58 |
| hips, standing | 1.92 m | 1.62 m | 2.19 m | 2.06 m |

Rosso's two halves lie 1.72 m apart, hips to chest. The spine between waist and chest is 0.44 m long on the finished robot, but here that gap is 1.60. It's a telescope. From share 0.20 a strut is drawn between the halves, and the gap closes to 0.44 by 3.20 seconds.

Yes, a body that grows is a cheat, and so is a panel that shrinks (more on that below). A car this low simply has no room for a four and a half metre robot. We tried bigger skeletons in Rosso. At 0.70 the elbows and knees stick out below the sills and reach the ground. At 0.85 the knees are 22 cm under it.

There's a second small cheat. The bones aren't drawn before share 0.13, which is 0.83 seconds, and they need until 0.20 to come up from about a third of their folded size. The doors swing open at that very moment, so you're looking at the doors.

## What a pose is

Everything from here on is made of one little thing, so let's get it straight.

A pose is a place, a turn and a size. `{ p, q, s }` in `engine/math.js`. The place is three numbers in metres. The size is one number. The turn is a quaternion, four numbers that hold a direction to turn round and how far. You never have to write one, because `turn(pitch, lean, heading)` makes it from degrees: pitch tips the nose up or down, lean rolls it sideways, heading swings it round like a compass.

### Standing on someone's shoulders

If you know where the chest is, and you know where the bonnet sits **on the chest**, you can work out where the bonnet is. Take the bonnet's place on the chest, turn it the way the chest is turned, scale it by the chest's size, and add the chest's own place. The turns stack and the sizes multiply. That's `chain`:

```js
export function chain(a, b) {
  const v = qrot(a.q, b.p);
  return { p: [a.p[0] + v[0] * a.s, a.p[1] + v[1] * a.s, a.p[2] + v[2] * a.s], q: qmul(a.q, b.q), s: a.s * b.s };
}
```

Try it on Rosso at share 0.6, which is 3.84 seconds. The chest is at (-0.558, 2.689), full size, tipped by -2.1 degrees. The bonnet's seat on it is (0.34, 0.32): 34 cm in front, 32 cm up. Turning a point (x, y) by an angle gives (x cos - y sin, x sin + y cos), and for -2.1 degrees cos is 0.9993 and sin is -0.0366.

```
turned seat   x = 0.34 * 0.9993 + 0.32 * 0.0366 = 0.351
              y = -0.34 * 0.0366 + 0.32 * 0.9993 = 0.307
add the chest     (-0.558 + 0.351, 2.689 + 0.307) = (-0.207, 2.996)
```

Measured in the running code: (-0.206, 2.996). A millimetre of rounding.

### And back down again

Now the other way round, and this is the bit that makes the fold work. The bonnet has a place on the **car**. We want its place on the **bone**, so that the bone can carry it off and nothing jumps in the first picture.

Subtract the bone's place and undo its turn. In the closed Rosso the bonnet's middle is at (1.131, 0.676) and the chest lies at (1.360, 0.460), pitched up by 90 degrees.

```
difference             (1.131 - 1.360, 0.676 - 0.460) = (-0.229, 0.216)
turned back by 90      (x, y) becomes (y, -x)         = (0.216, 0.229)
its own turn           0 - 90                         = -90 degrees
```

So seen from the chest, the bonnet is 22 cm in front, 23 cm up, and tipped by -90. `build()` does this once for every part and keeps it as `rel`.

Now look at where it has to end: (0.34, 0.32), tipped by -82. That's 15 cm further and 8 degrees. A panel that has to go from lying flat over an engine to standing up on a chest has almost nothing to do. The seat was chosen for that.

There's one small extra. The chest grows on its way up, and its ribs would come straight through the bonnet. So everything that rides the chest is pushed forward along with it, by 0.42 times whatever the chest has grown. For Rosso that ends at 0.42 * (1 - 0.54) = 0.193 m.

## Hinges

A door that turns round its own middle looks like a revolving door in a hotel. A real one turns round its front edge. The maths is three steps: slide everything so the hinge is at zero, turn, slide back.

```
new = hinge + turn(old - hinge)
```

In a heading turn only x and z change:

```
x' = x cos + z sin
z' = z cos - x sin
```

Rosso's left door has its hinge at (0.08, 0.60, 0.70) and swings 46 degrees. Take the rear edge, halfway up. On the closed car it's at (-0.794, 0.526, 0.770).

```
from the hinge     (-0.874, -0.074, 0.070)
cos 46 = 0.695     sin 46 = 0.719
x'                 -0.874 * 0.695 + 0.070 * 0.719 = -0.557
z'                  0.070 * 0.695 + 0.874 * 0.719 =  0.677
back to the car    (0.08 - 0.557, 0.526, 0.70 + 0.677) = (-0.477, 0.526, 1.377)
```

The back of the door has gone 61 cm outwards and 32 cm forwards, and the height hasn't changed. That's what a car door does. Azzurro's doors use the same three steps with a hinge up on the roof and 80 degrees of lean, and they open like wings.

Hinge numbers are written in the car's own metres, so you can read them straight off the car. The code turns them into bone space afterwards, the same way as above. A hinge step may also have a `slide`. Rosso's front wings swing 14 degrees and move 10 cm sideways in one go, which looks like a wing that has to clear the wheel first.

## Slides, folds and the long way over

Once a panel is off its hinge it goes to its seat. It doesn't travel in a straight line if it can help it. `screw()` in `engine/math.js` looks at the two poses, works out the one axis that would swing the first into the second, and turns the panel round that while sliding along it, like a nut on a thread. If that axis would be far off (it starts giving up at 0.9 m and has quit by 1.7), or there's hardly any turn, it slides straight. You'll never call it, but it's why a roof seems to fold over instead of drifting.

Some panels still have to cross open air. They get `lift`, the number of metres they're carried out from the body on the way, up and back down in one arc:

```
out(u) = lift * sin(π u^0.85)^1.4       u from 0 to 1 through the step
```

The door has a lift of 0.15, the front wing 0.14. It keeps them out of the way of the arms.

And whatever crosses open air gets held. A panel with `lift` or `link: true` has a telescopic arm drawn from the body to it: a dark sleeve, a bright rod, a pad on the end. `along()` stretches it between the two points each frame. It fades up to full thickness when the gap is between 16 and 34 cm, so you never see it on a panel that's lying snug. On all four cars the doors, screen, hatch, roof, lid, tail halves and front wings have one.

Panels also shrink. A car has far more skin than a robot can wear, so the bonnet ends at 66 percent and a tail half at 40. It happens during the move and it's hard to spot, because the panel is turning at the same time.

## Nothing moves at constant speed

Say a panel is 30 percent through its time. How far is it along its way? If the answer is 30 percent, it looks like a slide in a presentation. Metal has weight. It starts slowly, gets going, and stops with a bump.

![The two easing curves, drive with a small overshoot and heavy without one](pictures/fold-curves.png)
*Read it upwards: at 0.4 of the time a panel has done only 23 percent of the way, and at 0.7 already 85.*

There are two curves at the top of `engine/shift.js`. `drive` is for panels:

```
v = t^1.1
e = (2v)^2.4 / 2                     while v is under one half
e = 1 - (2 - 2v)^2.8 / 2             after that
drive = e + 0.03 sin(π (t - 0.78) / 0.22)      the last bit only from t = 0.78
```

`heavy` is for hips and chest:

```
w = t^1.3
heavy = w² (3 - 2w)
```

| time | 0 | 0.1 | 0.2 | 0.3 | 0.4 | 0.5 | 0.6 | 0.7 | 0.8 | 0.9 | 1 |
|---|---|---|---|---|---|---|---|---|---|---|---|
| `drive` | 0 | 0.006 | 0.038 | 0.110 | 0.235 | 0.423 | 0.672 | 0.851 | 0.960 | 1.023 | 1 |
| `heavy` | 0 | 0.007 | 0.042 | 0.113 | 0.221 | 0.361 | 0.522 | 0.689 | 0.842 | 0.955 | 1 |

Let's do one. At t = 0.4, v is 0.4^1.1 = 0.365. That's under a half, so e = 0.730^2.4 / 2 = 0.470 / 2 = 0.235. No sine yet. 23.5 percent.

**Why does `drive` go past 1?** Because of the 0.03. At 0.915 of its time the panel is 2.4 percent too far, and then it settles back. A part with a metre to go passes its seat by 2.4 cm and drops into it. You don't consciously see it. You see something that has hit a stop. Hips don't get that treatment: a heavy machine that wobbles at the end looks like rubber, so `heavy` just arrives late. It needs 59 percent of its time for the first half of the way, `drive` 53.

## The 6.4 seconds

The big beats are in `BEATS` in `engine/clock.js`, as shares of the change. The sound reads the same table, which is why a clank can't come at the wrong time.

| Beat | Shares | Seconds | What you see |
|---|---|---|---|
| `brace` | 0 to 0.075 | 0.00 to 0.48 | springs squat, the motor revs |
| `latch` | 0.06 to 0.17 | 0.38 to 1.09 | panels pop out by a finger, nose first |
| `open` | 0.13 to 0.34 | 0.83 to 2.18 | doors, wings and tail swing on their hinges |
| `rise` | 0.25 to 0.50 | 1.60 to 3.20 | back wheels push, the middle climbs, both ends hang |
| `arms` | 0.44 to 0.63 | 2.82 to 4.03 | arms open wide |
| `head` | 0.54 to 0.67 | 3.46 to 4.29 | head comes up out of the chest, then turns |
| `stepL` | 0.60 to 0.71 | 3.84 to 4.54 | first step |
| `stepR` | 0.73 to 0.84 | 4.67 to 5.38 | second step |
| `ripple` | 0.80 to 0.93 | 5.12 to 5.95 | armour tightens from the feet up |
| `eyes` | 0.93 | 5.95 | eyes on |
| `fists` | 0.92 to 1 | 5.89 to 6.40 | hands close, then relax |

To go from one to the other, multiply by 6.4. The fold back takes 5.2 seconds, so there you multiply by 5.2 and count from the end: something at share 0.34 happens (1 - 0.34) * 5.2 = 3.43 seconds into the way home. `node tools/times.mjs rosso --back` prints that timetable.

![A bar for every part of Rosso, showing when its catch lets go, when it moves and when it locks](pictures/fold-timetable.png)
*The dot is the catch, the thick bars are movement, the word at the end is the bone it lands on. Colours show what it rides at first. Notice the staircase, and notice that everything is on by 4.2 seconds.*

Two things in that chart are worth stealing. First, the starts are spread out. At the busiest moment, around 2.9 seconds, twenty of the twenty-five parts are on the move. It doesn't look like a crowd because they left one after another, and they land at eighteen different moments. In a test where all the panels left and arrived together, the change turned into a burst: at 2.56 seconds loose metal stuck out at both ends, and by 3.01 the big red front, the shape your eye was following, had already come apart. Second, the last two seconds have no panel in them at all. The robot is finished and takes its two steps as a person.

The right-hand twin of each part comes 0.012 later than the left one, 77 milliseconds. It's too little to notice as a delay and it stops the thing looking like a mirror.

## Following the bonnet

Here's one panel all the way, measured in the robot's space.

| Share | Seconds | Middle (x, height) | Tipped | Size | What's going on |
|---|---|---|---|---|---|
| 0 | 0.00 | 1.13, 0.68 | 0 | 1.00 | shut |
| 0.03 | 0.19 | 1.13, 0.62 | 0 | 1.00 | the springs have squatted, 5.5 cm down |
| 0.10 | 0.64 | 1.15, 0.73 | 0 | 1.00 | catch let go at 0.52 s, bonnet stands proud |
| 0.25 | 1.60 | 1.15, 0.69 | 0 | 1.00 | waiting, the back wheels start to push |
| 0.34 | 2.18 | 1.14, 1.09 | -25 | 1.00 | carried up by the chest, its own step starts here |
| 0.38 | 2.43 | 1.11, 1.49 | -56 | 0.98 | standing on its nose |
| 0.43 | 2.75 | 0.70, 2.04 | -94 | 0.86 | upright, and moving back over the feet |
| 0.50 | 3.20 | -0.08, 2.62 | -106 | 0.65 | the chest leans back, the bonnet is almost home |
| 0.52 | 3.33 | -0.10, 2.69 | -102 | 0.66 | **locks** |
| 0.70 | 4.48 | 0.09, 3.07 | -83 | 0.66 | just a chest now, going along with the first step |
| 1 | 6.40 | 0.34, 3.18 | -82 | 0.66 | home |

See the size at 0.50? It's 0.65, below the final 0.66. That's the overshoot, in the shrinking as well.

By the time its own step begins the bonnet has already risen 40 cm and tipped 25 degrees. It did none of that itself.

## The seat table

Every robot has one table, in `bots/<car>.js`, with one row per part. Here are two rows of Rosso's.

```js
bonnet: { ride: 'chest', steps: [
  { when: [0.34, 0.52], bone: 'chest', at: [0.34, 0.32, 0], turn: [-82], size: 0.66, kind: 'slide' },
] },
'door*': { ride: 'hips', steps: [
  { when: [0.13, 0.24], hinge: [0.08, 0.6, 0.7], turn: [0, 0, 46] },
  { when: [0.4, 0.6], bone: 'hips', at: [-0.12, -0.24, 0.42], turn: [90, 0, 16], size: 0.7, lift: 0.15 },
] },
```

Read the second one aloud. The door rides the hips. From 0.13 to 0.24 it swings open 46 degrees on its hinge. It waits there. From 0.40 to 0.60 it goes to a place on the hips, below the belt and out to the side, turned to hang straight down, at 70 percent of its size, carried 15 cm clear of the body on the way.

The star means "write the left one, I'll make the right one". `seating()` in `bots/_seats.js` mirrors it and starts it 0.012 later.

For a row:

| Field | What it does |
|---|---|
| `ride` | the bone it's bolted to while the car is closed. `'ground'` is for back wheels, which stay on the floor and roll |
| `steps` | the list of movements, in order |
| `with: 'wingF'` | no steps of its own, it stays in that other part. Verde's lamps stay in their wings like this |
| `link: true` | always draw a carrier arm |
| `grip` | where the arm holds the part, measured from its middle |
| `pop` | the moment the catch lets go. Leave it out and it's worked out from the place on the car |
| `away` | which way "out" is for this part, for the pop and the lift |
| `weight` | 0 to 1, how heavy it sounds. Leave it out and it comes from the size of the mesh |

For a step:

| Field | What it does |
|---|---|
| `when: [from, to]` | shares of the change |
| `hinge`, `turn`, `slide` | a swing in the car's own space |
| `bone`, `at`, `turn`, `size` | a seat on a bone. `turn` is pitch, lean, heading in degrees |
| `lift`, `out` | how far it's carried clear, and in which direction |
| `anchor` | where on the bone its carrier arm starts |
| `kind` | `'swing'`, `'slide'` or `'fold'`. This one only picks the **sound** |
| `ease` | a curve of your own instead of `drive` |

The catches don't need times because they follow a simple rule. The catch goes at

```
0.06 + 0.09 * (2.1 - x) / 4.2
```

where x is how far forward the part sits on the car. Rosso's nose at x = 1.98 gives 0.063, which is 0.40 seconds. The tail at -1.93 gives 0.146, or 0.94 seconds. So the pops run down the car from front to back in about half a second, each part standing 4 cm proud of the body.

## Where it all ends up

| | Verde | Crema | Rosso | Azzurro |
|---|---|---|---|---|
| bonnet | breast | breast | breast | breast |
| nose | belly | belly | belly | belly |
| front bumper | front of the hips | belly | belly | front of the hips |
| lamps | in the shoulders, with the wings | either side of the breast | either side of the breast | either side of the breast |
| front wings | shoulders | upper arms | forearms | upper arms |
| front wheels | shoulders | sides of the hips | shoulders | upper arms |
| doors | up behind the shoulders | closed over the back | skirts at the hips | wings behind the shoulders |
| roof | the back, in plain sight | top of the back | tucked into the back frame | tucked into the back frame |
| hatch | back of the hips | tucked into the back frame | tucked into the back frame | tucked into the back frame |
| boot lid | back of the hips | back of the hips | back of the hips | back of the hips |
| sills | thighs | thighs | thighs | thighs |
| rear wings | shins | shins | shins | shins |
| tail halves | heels | heels | heels | heels |
| rear wheels | outside of the shins | beside the heels | outside of the shins | outside of the shins |

The first two rows and the leg rows are the same for everyone, because the fold decides those. The character is in the middle: wings, front wheels, doors. Verde keeps each front corner of the car in one piece and wears it as a shoulder. Rosso runs its long wings down the forearms. Give two robots the same thing in all three rows and they'll be the same person in different paint.

The roof row is a good first thing to play with. On Rosso and Azzurro the roof and hatch end **inside** the back frame, behind the bars of the radiator, so from the rear you mostly see bare metal. Take 0.12 off the first number of `at` for both (`-0.3` becomes `-0.42`) and draw Rosso from the rear: now it wears its roof across the shoulder blades and the rear window under it. Which one you like better is up to you.

## Weight

A lot of small things here do nothing except say "this is heavy".

**The squat.** Before anything opens, the body goes down 5.5 cm on its springs. It's lowest at 0.20 seconds. When the catches go it heaves up to 2.2 cm above normal at 0.70, and dips another 3 cm at 1.47 while the back legs gather themselves. The wheels don't move with it. That's what tells you there are springs.

**The push.** The back wheels roll 42 cm forward during the rise. On Rosso's 0.33 m wheels that's 0.42 / 0.33 = 1.27 radians, 73 degrees, and they really turn by that much. If they slid instead, you'd feel it even if you couldn't name it.

**The steps.** Each foot takes one step of 74 cm in 0.70 seconds, lifts 32 cm at the highest, and lands flat. The other foot is planted and doesn't move at all. The hips lean 13 cm over onto the foot that's standing, which is what your own hips do when you lift a leg. When the foot lands the hips drop by 10 cm, or 11 on the second one, and need about a fifth of a second to reach the bottom.

**The ground.** Each landing kicks up a ring of 14 puffs of dust. They're drawn on the garden's big pixels, because dust belongs to the garden. The back wheels throw smaller ones when they start to push, at 1.66 and 1.73 seconds. Big panels, anything with a size over 0.35, give off nine sparks when they lock for the last time.

**The ripple.** At the end, each piece of armour swells by up to 5 percent and shrinks back, starting at the feet. The body sinks 5 cm, draws its elbows out and stands tall. It's a person settling into a coat.

## When you change something

Look first, then measure.

```
node tools/seat.mjs rosso change.png 0.2,0.35,0.5,0.7,1
node tools/seat.mjs rosso door.png 0.3,0.45,0.6 film,rear door,wingR
node tools/times.mjs rosso
node tools/check-shift.mjs rosso
```

The first draws the change from four sides. The second shows only the parts you name, which is the fastest way to see where a door really goes. The third is the timetable. The last walks through the change 60 times a second and lists the biggest jumps and turns, loose parts, anything under the floor and sliding feet. [Check your work](09-check-your-work.md) says which of its numbers should worry you.

For a new car, go in this order. Set `nest` so the ribs lie under the bonnet and nothing pokes out. Pick `ride` for every part. Then the seats, looking only at the standing robot. Then the hinges. Times come last, and copying Rosso's is a good start.

How the bones got their lengths is in [the robot](03-the-robot.md). How the car was cut into these panels in the first place is in [cutting the panels](02-cutting-the-panels.md).
