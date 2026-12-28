// AZZURRO throws its doors up first and keeps them there: they end as a pair of wings behind the shoulders.
import { turn } from '../engine/math.js';
import { seating } from './_seats.js';
import { LOOKS } from './looks.js';

export default {
  ...LOOKS.azzurro,
  nest: [1.46, 0.54, 0],
  // Straight-backed: rises like a flag, chest out, wings open.
  heaved: (rest) => ({ hips: [-0.8, rest.hips[1] - 0.36, 0], turnHips: turn(-16), waist: turn(-6) }),
  spread: (rest) => ({ hips: [-0.68, rest.hips[1] - 0.14, 0], turnHips: turn(-5), chest: turn(8), handL: [0.2, -0.16, 1.4], handR: [0.2, -0.16, -1.4] }),
  seats: seating({
    bonnet: { ride: 'chest', steps: [{ when: [0.34, 0.52], bone: 'chest', at: [0.36, 0.44, 0], turn: [-84], size: 0.76, kind: 'slide' }] },
    nose: { ride: 'chest', steps: [{ when: [0.38, 0.55], bone: 'chest', at: [0.28, -0.14, 0], turn: [0], size: 0.62 }] },
    bumperF: { ride: 'chest', steps: [{ when: [0.4, 0.58], bone: 'hips', at: [0.2, 0.02, 0], turn: [0], size: 0.5 }] },
    'lamp*': { ride: 'chest', steps: [{ when: [0.3, 0.46], bone: 'chest', at: [0.36, 0.74, 0.44], turn: [0, 0, 8], size: 0.9 }] },
    'wingF*': { ride: 'chest', steps: [{ when: [0.2, 0.34], hinge: [0.3, 0.6, 0.8], turn: [0, 0, -14], slide: [0, 0, 0.1] }, { when: [0.42, 0.62], bone: 'arm', at: [0.04, -0.2, 0.1], turn: [-90, 0, 0], size: 0.5, lift: 0.14 }] },
    'wheelF*': { ride: 'chest', steps: [{ when: [0.44, 0.62], bone: 'arm', at: [-0.12, -0.06, 0.16], turn: [0, 0, 0], size: 0.66, kind: 'slide' }] },
    'door*': { ride: 'hips', grip: [0, -0.16, 0.14], steps: [{ when: [0.13, 0.25], hinge: [-0.15, 1.25, 0.235], turn: [0, -80, 0] }, { when: [0.38, 0.6], bone: 'chest', at: [-0.36, 1.02, 0.84], turn: [-40, 0, 56], size: 0.92, lift: 0.01, anchor: [-0.3, 0.62, 0.36] }, { when: [0.61, 0.73], bone: 'chest', at: [-0.42, 0.62, 0.78], turn: [-70, 0, 60], size: 0.92, kind: 'fold', anchor: [-0.3, 0.62, 0.36] }] },
    screen: { ride: 'hips', link: true, steps: [{ when: [0.32, 0.54], bone: 'chest', at: [-0.3, 0.6, 0], turn: [100], size: 0.5, kind: 'fold' }] },
    roof: { ride: 'hips', link: true, steps: [{ when: [0.34, 0.58], bone: 'chest', at: [-0.38, 0.6, 0], turn: [90], size: 0.9, kind: 'fold' }] },
    hatch: { ride: 'hips', link: true, steps: [{ when: [0.3, 0.55], bone: 'chest', at: [-0.34, 0.22, 0], turn: [90], size: 0.62, kind: 'fold' }] },
    lid: { ride: 'hips', link: true, steps: [{ when: [0.26, 0.5], bone: 'hips', at: [-0.3, -0.12, 0], turn: [92], size: 0.62, kind: 'fold' }] },
    floor: { ride: 'hips', steps: [{ when: [0.3, 0.5], bone: 'chest', at: [-0.16, 0.4, 0], turn: [90], size: 0.28, kind: 'slide' }] },
    'sill*': { ride: 'thigh', steps: [{ when: [0.22, 0.42], bone: 'thigh', at: [0, -0.44, 0.17], turn: [90], size: 0.46, kind: 'slide' }] },
    'wingR*': { ride: 'shin', steps: [{ when: [0.17, 0.27], hinge: [-0.65, 0.6, 0.6], turn: [0, 0, 12], slide: [0, 0, 0.08] }, { when: [0.27, 0.54], bone: 'shin', at: [0.08, -0.44, 0.06], turn: [-90, 0, 14], size: 0.72 }] },
    'tail*': { ride: 'shin', link: true, steps: [{ when: [0.18, 0.28], hinge: [-1.75, 0.5, 0.6], turn: [0, 0, 24], slide: [0, 0, 0.06] }, { when: [0.28, 0.58], bone: 'foot', at: [-0.16, 0.04, 0], turn: [0], size: 0.5 }] },
    'wheelR*': { ride: 'ground', steps: [{ when: [0.46, 0.64], bone: 'shin', at: [-0.14, -0.4, 0.2], turn: [0, 0, 0], size: 0.72, kind: 'slide' }] },
    bumperR: { ride: 'hips', steps: [{ when: [0.2, 0.44], bone: 'hips', at: [-0.2, 0.04, 0], turn: [0, 0, 180], size: 0.5 }] },
    'seat*': { ride: 'hips', steps: [{ when: [0.27, 0.36], bone: 'hips', at: [-0.05, 0.3, 0.14], turn: [90], size: 0.42 }, { when: [0.4, 0.5], bone: 'chest', at: [0, 0.4, 0.2], turn: [0], size: 0.4 }] },
    steering: { ride: 'hips', steps: [{ when: [0.27, 0.36], bone: 'hips', at: [-0.05, 0.4, 0], turn: [90], size: 0.42 }, { when: [0.4, 0.5], bone: 'chest', at: [0, 0.4, 0], turn: [0], size: 0.36 }] },
  }),
};
