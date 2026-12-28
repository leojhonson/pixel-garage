# 06. The moves: hi, love, dance, salute

The robot is standing. It has four to eight seconds to do one thing, and nothing is going to float beside it to explain what it means. No heart symbol, no music notes. An early version did have a sign next to the hand, and all it did was let the hand get away with doing nothing.

Moves live in `engine/moves.js`. A move is a length in seconds, a few marks for the sound, and a function that takes the time and gives back a stance. A stance is the short list from [the robot](03-the-robot.md): where hips, hands and feet are and how they're turned.

## Write it as poses

You don't animate 60 pictures a second. You write down a handful of poses, and for each one when it starts and how long it takes to get there.

```js
play(rest, [[0.06, 0.4, ready], [0.42, 0.52, wave], [3.12, 0.62, rest]], u)
```

That's Verde's whole wave, minus the waving. At 0.06 seconds go to `ready`, taking 0.4. At 0.42 go to `wave`, taking 0.52. At 3.12 go home. Notice that the second one starts 0.04 before the first is done. A key takes over from wherever the body happens to be, so poses can overlap, and overlapping by a few hundredths gets rid of that stop-start feeling.

Each pose starts from `rest` and only names what's different:

```js
const drop = { ...attention, hips: [0, h - 0.07, 0], waist: turn(-3), head: turn(0), ... };
```

Arms are easier by direction than by place. `limbs(rest).arm('L', upper, fore, { palm, grip })` takes an arrow for the upper arm and one for the forearm, and works out the hand from the real arm lengths. You always write arrows for the left side. The right gets the mirror image.

## The body doesn't arrive all at once

This is the part that makes it look alive, and it's one small table.

Watch someone reach for a cup on a high shelf. The hips shift first, then the chest, then the arm, and the fingers open last. If everything starts and stops together you're looking at a toy with one motor in it. So `play()` gives each part of the body its own delay, in a table called `LATE`:

| Part | Delay |
|---|---|
| hips, feet, knees | 0 |
| waist | 0.025 s |
| chest | 0.045 s |
| hands and elbows | 0.05 s |
| head, eyes | 0.06 s |
| wrists | 0.085 s |
| fingers | 0.10 s |

Each move multiplies those by one number of its own: 1 for the wave, 0.8 for the dance, 0.7 for the heart, 0.5 for the salute. A soldier is crisper than someone saying hello.

These are tiny times. Do they show? Here's Rosso going from its first dance pose to its second, three ways.

![Three rows of the same half second: no delays, delays as built, and delays four times as long](pictures/moves-late.png)
*Look at the fourth picture in each row. Without delays the arm is already up. As built, the body is there and the arm is still on its way. At four times the delay the robot misses its own beat.*

In the middle row the hips are halfway at 0.676 seconds, the chest at 0.712, the wrists at 0.736 and the fingers at 0.756. In the top row they all are at 0.676. In the bottom row the hand is still a closed fist at 0.92, and the next pose starts at 1.0. So there's a range. A few hundredths reads as weight, and a third of a second reads as being late.

## Too far, then back

A machine that stops dead on its mark looks like a machine being switched off. So the curves go a little past the pose and come back. There are three.

```
swing   2.6 t²                                                     up to t = 0.45
        1 - 0.475 ((1 - t) / 0.55)^2.4 cos(5.4 (t - 0.45))         after that
snap    1 - (1 - t)³ cos(4.6 t)
soft    t² (3 - 2t)
```

| time | 0.1 | 0.2 | 0.3 | 0.4 | 0.5 | 0.6 | 0.7 | 0.8 | 0.9 |
|---|---|---|---|---|---|---|---|---|---|
| `swing` | 0.03 | 0.10 | 0.23 | 0.42 | 0.64 | 0.85 | 0.98 | 1.01 | 1.01 |
| `snap` | 0.35 | 0.69 | 0.94 | 1.06 | 1.08 | 1.06 | 1.03 | 1.01 | 1.00 |

`swing` is the everyday one: a slow start, and only 1.4 percent too far. `snap` leaves at full speed, is 8.4 percent past its mark halfway through its time, and spends the other half coming back. It's for the salute, where you want to hear the heels.

Work out what 8.4 percent means before you use it. On the salute the fingertips shoot in past the brim and come back about 9 cm. On a head turn of 20 degrees it's under 2 degrees. On a foot it would be a trip, which is why `play()` moves feet with `soft`, lifting them up to 14 cm on the way and never past the mark.

## Then hold still

A gesture needs a stop in it or nobody can read it. The salute arrives at 1.02 seconds and stays until 3.08. The heart is closed by 2.66 and stays until 4.3. When a move feels rushed, the fix is almost never a slower arm. Get there quickly and stay longer.

Still isn't the same as frozen, though. The salute used to look as if the film had stopped, and what fixed it was breathing. `alive()` wraps a move and lays three slow waves under every pose:

| | How much | How often |
|---|---|---|
| hips up and down | 0.8 cm each way | every 2.4 s |
| chest tips back and forth | 1.3 degrees | every 2.4 s |
| head tips, a quarter of a second behind the chest | 1.6 degrees | every 2.4 s |
| hips drift sideways, head turns a touch | 1.2 cm, 2 degrees | every 3.7 s |

The periods come from the code as 2π / 2.6 = 2.42 s and 2π / 1.7 = 3.70 s. They're chosen so they don't line up. If they did, the robot would rock like a chair.

All of it fades in during the first 0.8 seconds and out before the end, because a move has to start and stop exactly in `rest`. Otherwise it would jerk when the fold begins.

Then blinks. Each one lasts 0.13 seconds, which is 8 pictures at 60 a second, two or three per move at fixed times. Place them where the body changes its mind. A blink in the middle of a turn feels natural. One in the middle of a stare looks like a fault.

## Hi (Verde, 4.2 seconds)

![Seven pictures of Verde waving](pictures/moves-hi.png)
*The arm goes up at one side, over empty paper. The other fist goes on the hip so that only one hand is talking.*

| Seconds | What happens |
|---|---|
| 0.06 | dips 12 cm, brings both hands in. That's the wind-up |
| 0.42 to 0.94 | arm up, weight onto one leg, head tilted towards the hand |
| 1.15 to 2.86 | waves |
| 3.12 to 3.74 | nods, arm down, back to rest |

The upper arm points straight out and doesn't move. All the waving is in the forearm, which leans 13 degrees out and swings 20 either way, so between -7 and 33. A swing takes 0.36 seconds. You see five of them, all the same speed. Keep them even. Swings of different lengths read as nerves.

The hand trails 0.075 seconds behind the forearm, about a fifth of a swing, and tips a little further. Measured at the wrist the hand sweeps about 32 cm. The waist and head rock against it by a degree or two.

There's one exception to the delay rule here. While it's waving, `play()`'s delays are switched off for the arm, chest and head, because a hand that lags behind its own swing goes soft. Its trailing is written in by hand instead.

## Love (Crema, 5.2 seconds)

![Eight pictures of Crema: hands on the chest, two heartbeats, a dip and then a heart made of both arms](pictures/moves-love.png)
*Two heartbeats first, so that you know what's coming before the arms go up.*

| Seconds | What happens |
|---|---|
| 0.12 to 0.82 | both hands go to the chest |
| 1.04 and 1.64 | two heartbeats. The chest pushes the hands out and lets go, the second a bit stronger |
| 1.86 | a small bow, gathering |
| 1.95 to 2.55 | turns 15 degrees to face you |
| 2.06 to 2.66 | arms go up into a heart |
| 2.66 to 4.3 | holds it, swaying gently, eyes on you |
| 4.42 to 5.08 | arms down |

A heartbeat is quick up and slow down: a third of its 0.48 seconds rising, two thirds falling. Do it the other way round and it looks like breathing.

The heart is drawn by the whole of both arms. Elbows out, wrists up, hands bowing down to meet in the notch at the top. In the held pose the fingertips are 1.5 cm apart, and that's with every arm length in the pose taken from the robot itself. Short arms can't close a heart. That's why Crema's arms are nearly as long as Verde's on a body 20 cm shorter.

Three things had to get out of the way. The head sinks 24 cm into the collar, the shoulders shrug up 13, and the aerial slides in. And the hands may not go straight up, because Crema's head is there. They're sent round the outside in an arc.

## Dance (Rosso, 8.5 seconds)

![Fourteen pictures of Rosso dancing](pictures/moves-dance.png)
*One pose on each beat. Every one of them has an outline you could cut out of black paper.*

The beat is half a second, 120 to the minute, and there's a pose on every single one from 0 to 12: crouch, a long slant to each side, a low drop, two square-shouldered ones with one hand up and one down, a wide bend, forearms stacked, one arm to the sky, the same arm swept down, two marching knees, and a wind-up. Then a full turn on the spot from 6.18 to 7.05 seconds, and the big lunge, which starts at 6.94 with the turn still running out.

Each pose takes 0.4 of the 0.5 seconds to reach, so there's a tenth of a second where it just stands in it. That's just long enough to see it.

Under all of that the knees give by 6 cm on every beat and push back up in between:

```
dip = 0.06 * |cos(π b)|^1.5      b is the beat number
```

That's 1 on every whole beat and 0 halfway. The poses are what you remember afterwards, but this is what puts them on the music. Without it you'd have a slide show of fourteen good poses.

The two square poses swap arms, up for down. The straight way between them takes the forearm through the elbow, so there's a small in-between pose with both forearms pointing forwards. If a limb passes through something, don't fight the curve. Add a pose in the middle.

The dance doesn't get the breathing. It's moving enough.

## Salute (Azzurro, 4.4 seconds)

![Seven pictures of Azzurro coming to attention and saluting](pictures/moves-salute.png)
*Feet together, stand tall, then the hand. The free arm stays dead straight.*

| Seconds | What happens |
|---|---|
| 0.04 | one foot comes in and the body sinks 7 cm |
| 0.20 to 0.46 | heels together, up 4.5 cm above normal, turned 11 degrees to face you |
| 0.42 | the click |
| 0.54 | the hand swings out in front |
| 0.66 to 1.02 | up to the brim, a little too far, back |
| 1.02 to 3.08 | holds |
| 3.17 to 3.45 | hand down, hard |
| 3.74 | at ease |

Here the pose is worked out backwards from the thing that has to be right. The fingertips must touch the edge of the cap, so we start with that point: 0.25 m in front, half a metre above the neck joint, 0.24 to the side. The hand points in a chosen direction from there, and the wrist is 0.52 m times the hand size back along it. For Azzurro that's 0.52 * 1.18 = 0.61 m. The arm solver does the rest.

The hand swings out in front on its way up and on its way down. Straight up from the hip, the elbow would have to fold completely flat halfway.

## Writing your own

Here's a bow. It's a real one, tried on Azzurro.

```js
const BOW = {
  length: 4,
  marks: [[0.3, 'servo', 0.6, 0.5], [0.95, 'click', 0.6], [2.6, 'servo', 0.6, 0.5]],
  at(rest, u) {
    const { arm } = limbs(rest), h = rest.hips[1];
    const down = { ...rest,
      ...arm('R', [0.3, -0.8, -0.2], [0.5, 0.3, -0.9], { palm: [-1, 0, 0], grip: 0.2 }),
      hips: [-0.12, h - 0.08, 0], waist: turn(-24), chest: turn(-16), head: turn(-10) };
    return { stance: play(rest, [[0.2, 0.7, down], [2.5, 0.8, rest]], u) };
  },
};
```

![Seven pictures of Azzurro bowing](pictures/moves-bow.png)
*Forty degrees of bow split between waist and chest, hips going back 12 cm so that it doesn't fall on its nose.*

Put it above `MOVES` in `engine/moves.js`, add `bow: alive(BOW)` to the list, and look at it before you do anything about its sound:

```
node tools/look.mjs azzurro bow m0,m0.5,m0.7,m1.5,m3 5 1 bow.png
```

`m0.5` means half a second into the move. Then go through this:

1. **Squint.** Would the outline alone say it? If a black shape wouldn't, detail won't either.
2. **Where's the hand?** Put it against empty paper. In front of the tree or the chest it disappears.
3. **Is there a stop?** At least half a second in which nothing travels.
4. **Does the body answer?** Hips go the other way, the head looks at the hand or at you.
5. **Does it repeat evenly?**
6. **Try it on all four.** Their arms differ, and a hand that meets one brow will miss another. Use the numbers in `rest.build` (arm, forearm, shoulder height and width, hand size, neck, hip) in place of fixed ones.

A move that turns the whole robot returns a `heading` in degrees next to its stance.

When it looks right, give it a sound. `marks` are `[seconds, kind, power, length]`, and the kinds the mixing desk knows are `servo`, `click`, `wave`, `beat`, `glow`, `heels`, `stomp` and `spin`. For films it also needs music: a page in `BOOK`, a hand in `HANDS` and a tune in `PIECE` in `engine/sound-score.js`, and a level in `FRONT` in `engine/synth.js`. [The sound guide](07-the-sound.md) explains those. For the page it needs a word and a portrait in `scripts/build-page.mjs`, see [the page](08-the-page.md).
