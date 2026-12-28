// ROSSO stands up tall: the long bonnet narrows into the waist, the long wings run down the forearms like blades.
import { turn } from '../engine/math.js';
import { seating } from './_seats.js';
import { LOOKS } from './looks.js';

export default {
  ...LOOKS.rosso,
  nest: [1.36, 0.46, 0], small: 0.54,
  // Light on its feet: hardly crouches, unfolds upwards, arms low and wide like a dancer's.
  heaved: (rest) => ({ hips: [-0.78, rest.hips[1] - 0.34, 0], turnHips: turn(-18), footL: [-0.72, 0, 0.38], footR: [-0.72, 0, -0.38] }),
  spread: (rest) => ({ hips: [-0.66, rest.hips[1] - 0.14, 0], handL: [0.06, -0.1, 1.6], handR: [0.06, -0.1, -1.6], chest: turn(8) }),
  seats: seating({
    bonnet: { ride: 'chest', steps: [{ when: [0.34, 0.52], bone: 'chest', at: [0.34, 0.32, 0], turn: [-82], size: 0.66, kind: 'slide' }] },
    nose: { ride: 'chest', steps: [{ when: [0.38, 0.55], bone: 'chest', at: [0.26, -0.22, 0], turn: [-20], size: 0.6 }] },
    bumperF: { ride: 'chest', steps: [{ when: [0.4, 0.58], bone: 'chest', at: [0.34, -0.26, 0], turn: [-20], size: 0.44 }] },
    'lamp*': { ride: 'chest', steps: [{ when: [0.3, 0.46], bone: 'chest', at: [0.36, 0.62, 0.44], turn: [24, 0, 10], size: 0.8 }] },
    'wingF*': { ride: 'chest', steps: [{ when: [0.2, 0.34], hinge: [0.2, 0.6, 0.7], turn: [0, 0, -14], slide: [0, 0, 0.1] }, { when: [0.42, 0.62], bone: 'fore', at: [0.02, -0.32, 0.08], turn: [-90, 0, 0], size: 0.44, lift: 0.14 }] },
    'wheelF*': { ride: 'chest', steps: [{ when: [0.44, 0.62], bone: 'arm', at: [0, 0.02, 0.2], turn: [0, 0, 0], size: 0.62, kind: 'slide' }] },
    'door*': { ride: 'hips', steps: [{ when: [0.13, 0.24], hinge: [0.08, 0.6, 0.7], turn: [0, 0, 46] }, { when: [0.4, 0.6], bone: 'hips', at: [-0.12, -0.24, 0.42], turn: [90, 0, 16], size: 0.7, lift: 0.15 }] },
    screen: { ride: 'hips', link: true, steps: [{ when: [0.32, 0.54], bone: 'chest', at: [-0.24, 0.5, 0], turn: [100], size: 0.5, kind: 'fold' }] },
    roof: { ride: 'hips', link: true, steps: [{ when: [0.34, 0.58], bone: 'chest', at: [-0.3, 0.66, 0], turn: [80], size: 0.8, kind: 'fold' }] },
    hatch: { ride: 'hips', link: true, steps: [{ when: [0.3, 0.55], bone: 'chest', at: [-0.3, 0.2, 0], turn: [90], size: 0.6, kind: 'fold' }] },
    lid: { ride: 'hips', link: true, steps: [{ when: [0.26, 0.5], bone: 'hips', at: [-0.26, -0.06, 0], turn: [90], size: 0.8, kind: 'fold' }] },
    floor: { ride: 'hips', steps: [{ when: [0.3, 0.5], bone: 'chest', at: [-0.16, 0.4, 0], turn: [90], size: 0.28, kind: 'slide' }] },
    'sill*': { ride: 'thigh', steps: [{ when: [0.22, 0.42], bone: 'thigh', at: [0, -0.46, 0.13], turn: [90], size: 0.46, kind: 'slide' }] },
    'wingR*': { ride: 'shin', steps: [{ when: [0.17, 0.27], hinge: [-0.75, 0.6, 0.5], turn: [0, 0, 14], slide: [0, 0, 0.08] }, { when: [0.27, 0.54], bone: 'shin', at: [0.06, -0.32, 0.07], turn: [-90, 0, 42], size: 0.6 }] },
    'tail*': { ride: 'shin', link: true, steps: [{ when: [0.18, 0.28], hinge: [-1.7, 0.5, 0.6], turn: [0, 0, 26], slide: [0, 0, 0.06] }, { when: [0.28, 0.58], bone: 'foot', at: [-0.14, 0.04, 0], turn: [0], size: 0.4 }] },
    'wheelR*': { ride: 'ground', steps: [{ when: [0.46, 0.64], bone: 'shin', at: [-0.14, -0.34, 0.17], turn: [0, 0, 0], size: 0.66, kind: 'slide' }] },
    bumperR: { ride: 'hips', steps: [{ when: [0.2, 0.44], bone: 'hips', at: [-0.18, 0.04, 0], turn: [0, 0, 180], size: 0.48 }] },
    'seat*': { ride: 'hips', steps: [{ when: [0.27, 0.36], bone: 'hips', at: [-0.05, 0.3, 0.14], turn: [90], size: 0.42 }, { when: [0.4, 0.5], bone: 'chest', at: [0, 0.4, 0.2], turn: [0], size: 0.4 }] },
    steering: { ride: 'hips', steps: [{ when: [0.27, 0.36], bone: 'hips', at: [-0.05, 0.4, 0], turn: [90], size: 0.42 }, { when: [0.4, 0.5], bone: 'chest', at: [0, 0.4, 0], turn: [0], size: 0.36 }] },
  }),
};
