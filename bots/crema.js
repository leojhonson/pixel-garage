// CREMA folds up small and round: wings become puffed sleeves, doors close over the back like a beetle's cases.
import { turn } from '../engine/math.js';
import { seating } from './_seats.js';
import { LOOKS } from './looks.js';

export default {
  ...LOOKS.crema,
  nest: [1.14, 0.5, 0], small: 0.54,
  // Springy: a low squat, then arms flung out like a child on ice.
  heaved: (rest) => ({ hips: [-0.76, rest.hips[1] - 0.4, 0], turnHips: turn(-16) }),
  spread: (rest) => ({ hips: [-0.66, rest.hips[1] - 0.16, 0], handL: [0.12, 0.34, 1.58], handR: [0.12, 0.34, -1.58], chest: turn(9) }),
  seats: seating({
    bonnet: { ride: 'chest', steps: [{ when: [0.34, 0.52], bone: 'chest', at: [0.41, 0.42, 0], turn: [-80], size: 0.84, kind: 'slide' }] },
    nose: { ride: 'chest', steps: [{ when: [0.38, 0.55], bone: 'chest', at: [0.33, -0.08, 0], turn: [0], size: 0.7 }] },
    bumperF: { ride: 'chest', steps: [{ when: [0.4, 0.58], bone: 'chest', at: [0.42, -0.12, 0], turn: [0], size: 0.55 }] },
    'lamp*': { ride: 'chest', steps: [{ when: [0.3, 0.46], bone: 'chest', at: [0.42, 0.74, 0.46], turn: [0, 0, 8], size: 1 }] },
    'wingF*': { ride: 'chest', steps: [{ when: [0.2, 0.34], hinge: [0.45, 0.6, 0.7], turn: [0, 0, -18], slide: [0, 0, 0.1] }, { when: [0.42, 0.6], bone: 'arm', at: [0.04, -0.08, 0.1], turn: [-90, 0, 0], size: 0.64, lift: 0.1 }] },
    'wheelF*': { ride: 'chest', steps: [{ when: [0.42, 0.62], bone: 'hips', at: [0, -0.06, 0.5], turn: [0, 0, 0], size: 0.66, kind: 'slide' }] },
    'door*': { ride: 'hips', steps: [{ when: [0.13, 0.24], hinge: [0.46, 0.6, 0.72], turn: [0, 0, 50] }, { when: [0.42, 0.64], bone: 'chest', at: [-0.4, 0.2, 0.5], turn: [-70, 0, 60], size: 0.72, lift: 0.1, anchor: [-0.3, 0.5, 0.36] }] },
    screen: { ride: 'hips', link: true, steps: [{ when: [0.32, 0.54], bone: 'chest', at: [-0.26, 0.6, 0], turn: [100], size: 0.5, kind: 'fold' }] },
    roof: { ride: 'hips', link: true, steps: [{ when: [0.34, 0.58], bone: 'chest', at: [-0.3, 0.74, 0], turn: [60], size: 0.7, kind: 'fold' }] },
    hatch: { ride: 'hips', link: true, steps: [{ when: [0.3, 0.55], bone: 'chest', at: [-0.34, 0.36, 0], turn: [90], size: 0.66, kind: 'fold' }] },
    lid: { ride: 'hips', link: true, steps: [{ when: [0.26, 0.5], bone: 'hips', at: [-0.28, -0.06, 0], turn: [90], size: 0.7, kind: 'fold' }] },
    floor: { ride: 'hips', steps: [{ when: [0.3, 0.5], bone: 'chest', at: [-0.16, 0.4, 0], turn: [90], size: 0.28, kind: 'slide' }] },
    'sill*': { ride: 'thigh', steps: [{ when: [0.22, 0.42], bone: 'thigh', at: [0.02, -0.34, 0.16], turn: [90], size: 0.42, kind: 'slide' }] },
    'wingR*': { ride: 'shin', steps: [{ when: [0.17, 0.27], hinge: [-0.5, 0.6, 0.5], turn: [0, 0, 14], slide: [0, 0, 0.08] }, { when: [0.27, 0.54], bone: 'shin', at: [0.07, -0.36, 0.08], turn: [-90, 0, 42], size: 0.6 }] },
    'tail*': { ride: 'shin', link: true, steps: [{ when: [0.18, 0.28], hinge: [-1.4, 0.5, 0.6], turn: [0, 0, 26], slide: [0, 0, 0.06] }, { when: [0.28, 0.58], bone: 'foot', at: [-0.16, 0.06, 0], turn: [0], size: 0.42 }] },
    'wheelR*': { ride: 'ground', steps: [{ when: [0.46, 0.64], bone: 'foot', at: [-0.2, 0.0, 0.26], turn: [0, 0, 0], size: 0.52, kind: 'slide' }] },
    bumperR: { ride: 'hips', steps: [{ when: [0.2, 0.44], bone: 'hips', at: [-0.2, 0.06, 0], turn: [0, 0, 180], size: 0.52 }] },
    'seat*': { ride: 'hips', steps: [{ when: [0.27, 0.36], bone: 'hips', at: [-0.05, 0.3, 0.14], turn: [90], size: 0.42 }, { when: [0.4, 0.5], bone: 'chest', at: [0, 0.4, 0.2], turn: [0], size: 0.4 }] },
    steering: { ride: 'hips', steps: [{ when: [0.27, 0.36], bone: 'hips', at: [-0.05, 0.4, 0], turn: [90], size: 0.42 }, { when: [0.4, 0.5], bone: 'chest', at: [0, 0.4, 0], turn: [0], size: 0.36 }] },
  }),
};
