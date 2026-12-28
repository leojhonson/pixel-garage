/**
 * Write a left-hand part once ('door*') and get its right-hand twin.
 * A row: { ride, steps: [{ when: [from, to], ... }], pop?, away?, weight?, link?, grip? }
 *   ride  the bone the part is bolted to while the car is closed; 'ground' for wheels that stay on it and roll
 *   grip  where the carrier arm holds the part, from its centre, in car space; a step's `anchor` is where that arm starts
 *   step  either a seat on the robot:  { when, bone?, at: [x, y, z], turn: [pitch, lean, heading], size, kind?, lift?, out?, ease? }
 *         lift carries the part out from the body on its way, along `out` (in the bone's space) or straight off the car
 *         or a swing in car space:     { when, hinge: [x, y, z], turn: [pitch, lean, heading], slide?: [x, y, z] }
 */
export function seating(table) {
  const out = {}, pair = (b, s) => (b && /^(arm|fore|hand|thigh|shin|foot)$/.test(b) ? b + s : b);
  for (const [name, row] of Object.entries(table)) {
    if (!name.endsWith('*')) { out[name] = row; continue; }
    const n = name.slice(0, -1), wheel = n.startsWith('wheel');
    out[n + 'L'] = { ...row, ride: pair(row.ride, 'L'), ...(row.with && { with: row.with + 'L' }), steps: row.steps.map((s) => ({ ...s, bone: pair(s.bone, 'L') })) };
    out[n + 'R'] = {
      ...row, ride: pair(row.ride, 'R'), ...(row.with && { with: row.with + 'R' }), ...(row.grip && { grip: [row.grip[0], row.grip[1], -row.grip[2]] }), ...(row.away && { away: [row.away[0], row.away[1], -row.away[2]] }), steps: row.steps.map((s) => {
        const [p = 0, l = 0, h = 0] = s.turn ?? [], m = ([x, y, z]) => [x, y, -z];
        return { ...s, bone: pair(s.bone, 'R'), when: s.when.map((v) => v + 0.012), turn: [p, -l, wheel && !s.hinge ? 180 - h : -h], ...(s.at && { at: m(s.at) }), ...(s.hinge && { hinge: m(s.hinge) }), ...(s.slide && { slide: m(s.slide) }), ...(s.out && { out: m(s.out) }), ...(s.anchor && { anchor: m(s.anchor) }) };
      }),
    };
  }
  return out;
}
