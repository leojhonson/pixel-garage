// VERDE unfolds broad: each front corner of the car, lamp, wing and wheel, stays together and becomes a shoulder.
import { seating } from './_seats.js';
import { LOOKS } from './looks.js';

export default {
  ...LOOKS.verde,
  // Heavy: goes deep and pushes up from the knees, elbows wide.
  heaved: (rest) => ({ hips: [-0.82, rest.hips[1] - 0.46, 0], footL: [-0.7, 0, 0.52], footR: [-0.7, 0, -0.52] }),
  spread: (rest) => ({ hips: [-0.68, rest.hips[1] - 0.24, 0], handL: [0.3, 0.1, 1.5], handR: [0.3, 0.1, -1.5] }),
  seats: seating({
    bonnet: { ride: 'chest', steps: [{ when: [0.34, 0.52], bone: 'chest', at: [0.44, 0.42, 0], turn: [-76], size: 0.78, kind: 'slide' }] },
    nose: { ride: 'chest', steps: [{ when: [0.38, 0.55], bone: 'chest', at: [0.32, -0.08, 0], turn: [4], size: 0.6 }] },
    bumperF: { ride: 'chest', steps: [{ when: [0.4, 0.58], bone: 'hips', at: [0.2, 0.06, 0], turn: [0], size: 0.52 }] },
    'lamp*': { ride: 'chest', with: 'wingF', steps: [{ when: [0.44, 0.62], bone: 'arm', at: [0, 0, 0] }] },
    'wingF*': { ride: 'chest', steps: [{ when: [0.2, 0.34], hinge: [0.5, 0.6, 0.8], turn: [0, 0, -16], slide: [0, 0, 0.1] }, { when: [0.44, 0.62], bone: 'arm', at: [0.02, 0.12, 0.12], turn: [0, 0, 0], size: 0.68, lift: 0.1 }] },
    'wheelF*': { ride: 'chest', steps: [{ when: [0.46, 0.63], bone: 'arm', at: [0.0, -0.02, 0.2], turn: [0, 0, 0], size: 0.68, kind: 'slide' }] },
    'door*': { ride: 'hips', steps: [{ when: [0.13, 0.24], hinge: [0.72, 0.6, 0.84], turn: [0, 0, 46] }, { when: [0.4, 0.62], bone: 'chest', at: [-0.38, 0.82, 0.74], turn: [-62, -8, 52], size: 0.72, lift: 0.06, anchor: [-0.3, 0.62, 0.4] }] },
    screen: { ride: 'hips', link: true, steps: [{ when: [0.32, 0.54], bone: 'chest', at: [-0.36, 0.7, 0], turn: [100], size: 0.5, kind: 'fold' }] },
    roof: { ride: 'hips', link: true, steps: [{ when: [0.34, 0.58], bone: 'chest', at: [-0.4, 0.42, 0], turn: [90], size: 0.8, kind: 'fold' }] },
    hatch: { ride: 'hips', link: true, steps: [{ when: [0.3, 0.55], bone: 'hips', at: [-0.26, -0.06, 0], turn: [90], size: 0.6, kind: 'fold' }] },
    lid: { ride: 'hips', link: true, steps: [{ when: [0.26, 0.5], bone: 'hips', at: [-0.3, -0.24, 0], turn: [96], size: 0.6, kind: 'fold' }] },
    floor: { ride: 'hips', steps: [{ when: [0.3, 0.5], bone: 'chest', at: [-0.16, 0.4, 0], turn: [90], size: 0.28, kind: 'slide' }] },
    'sill*': { ride: 'thigh', steps: [{ when: [0.22, 0.42], bone: 'thigh', at: [0, -0.4, 0.17], turn: [90], size: 0.44, kind: 'slide' }] },
    'wingR*': { ride: 'shin', steps: [{ when: [0.17, 0.27], hinge: [-0.7, 0.6, 0.6], turn: [0, 0, 12], slide: [0, 0, 0.08] }, { when: [0.27, 0.54], bone: 'shin', at: [0.1, -0.42, 0.06], turn: [-90, 0, 14], size: 0.68 }] },
    'tail*': { ride: 'shin', link: true, steps: [{ when: [0.18, 0.28], hinge: [-1.8, 0.5, 0.7], turn: [0, 0, 24], slide: [0, 0, 0.06] }, { when: [0.28, 0.6], bone: 'foot', at: [-0.2, 0.06, 0.02], turn: [10], size: 0.5 }] },
    'wheelR*': { ride: 'ground', steps: [{ when: [0.46, 0.64], bone: 'shin', at: [-0.12, -0.42, 0.2], turn: [0, 0, 0], size: 0.72, kind: 'slide' }] },
    bumperR: { ride: 'hips', steps: [{ when: [0.2, 0.44], bone: 'hips', at: [-0.24, 0.06, 0], turn: [0, 0, 0], size: 0.52 }] },
    'seat*': { ride: 'hips', steps: [{ when: [0.27, 0.36], bone: 'hips', at: [-0.05, 0.3, 0.14], turn: [90], size: 0.42 }, { when: [0.4, 0.5], bone: 'chest', at: [0, 0.4, 0.2], turn: [0], size: 0.4 }] },
    steering: { ride: 'hips', steps: [{ when: [0.27, 0.36], bone: 'hips', at: [-0.05, 0.4, 0], turn: [90], size: 0.42 }, { when: [0.4, 0.5], bone: 'chest', at: [0, 0.4, 0], turn: [0], size: 0.36 }] },
  }),
};
