// The machine inside each car: its proportions, its build and its face.
import { MAT } from '../engine/palette.js';

export const LOOKS = {
  // Broad sportsman: heavy shoulders and forearms, thick shins, wide stance.
  verde: { look: { head: 'racer', build: 'heavy', bulk: 1.14, accent: MAT.brass, engine: 'flat' }, frame: { girth: 1.14, hip: 0.37, thigh: 0.82, shin: 0.86, shoulder: [0, 0.66, 0.84], arm: 0.72, fore: 0.74, neck: 0.97, head: 1.12, hand: 1.24 } },
  // Short and round, with a big head and big shoes.
  crema: { look: { head: 'sweet', build: 'round', bulk: 1.06, accent: MAT.chrome, engine: 'flat' }, frame: { girth: 1.06, hip: 0.35, thigh: 0.68, shin: 0.7, shoulder: [0, 0.6, 0.71], arm: 0.7, fore: 0.7, neck: 0.92, head: 1.28, hand: 1.18 } },
  // Tall dancer: long legs, narrow waist, pointed shoulders.
  rosso: { look: { head: 'slim', build: 'slim', bulk: 0.9, accent: MAT.chrome, engine: 'six' }, frame: { girth: 0.9, hip: 0.31, thigh: 0.97, shin: 0.98, shoulder: [0, 0.69, 0.68], arm: 0.73, fore: 0.75, neck: 1.0, head: 1.06, hand: 1.14 } },
  // Upright officer: square shoulders, straight trouser lines.
  azzurro: { look: { head: 'cadet', build: 'officer', bulk: 1.02, accent: MAT.brass, engine: 'six' }, frame: { girth: 1, hip: 0.33, thigh: 0.91, shin: 0.91, shoulder: [0, 0.69, 0.77], arm: 0.71, fore: 0.73, neck: 1.0, head: 1.12, hand: 1.18 } },
};
