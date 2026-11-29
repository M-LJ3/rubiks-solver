// Cube model: Kociemba cubie representation, 18 moves, facelet conversion,
// and coordinate encodings. From-scratch implementation; no kit solver code used.
//
// Cubies: corners 0 URF, 1 UFL, 2 ULB, 3 UBR, 4 DFR, 5 DLF, 6 DBL, 7 DRB.
// Edges: 0 UR, 1 UF, 2 UL, 3 UB, 4 DR, 5 DF, 6 DL, 7 DB, 8 FR, 9 FL, 10 BL, 11 BR.
// Faces: 0 U, 1 R, 2 F, 3 D, 4 L, 5 B.
// Move index m = face * 3 + power, power 0 = clockwise, 1 = half, 2 = counter.
// A move is stored as permutations with the convention new[i] = old[p[i]] and
// orientation deltas added: newCo[i] = (oldCo[p[i]] + dCo[i]) % 3 (corners),
// newEo[i] = oldEo[p[i]] ^ dEo[i] (edges).

export const MOVE_NAMES = [
  'U', 'U2', "U'", 'R', 'R2', "R'",
  'F', 'F2', "F'", 'D', 'D2', "D'",
  'L', 'L2', "L'", 'B', 'B2', "B'",
];
export const FACE_OF_MOVE = [0, 0, 0, 1, 1, 1, 2, 2, 2, 3, 3, 3, 4, 4, 4, 5, 5, 5];
// G1 (phase-2) moves: U, U2, U', D, D2, D', R2, L2, F2, B2.
export const G1_MOVES = [0, 1, 2, 9, 10, 11, 4, 13, 7, 16];

// Base clockwise moves: [cp, co, ep, eo] for U, R, F, D, L, B.
const CP0             = [
  [3, 0, 1, 2, 4, 5, 6, 7],
  [4, 1, 2, 0, 7, 5, 6, 3],
  [1, 5, 2, 3, 0, 4, 6, 7],
  [0, 1, 2, 3, 5, 6, 7, 4],
  [0, 2, 6, 3, 4, 1, 5, 7],
  [0, 1, 3, 7, 4, 5, 2, 6],
];
const CO0             = [
  [0, 0, 0, 0, 0, 0, 0, 0],
  [2, 0, 0, 1, 1, 0, 0, 2],
  [1, 2, 0, 0, 2, 1, 0, 0],
  [0, 0, 0, 0, 0, 0, 0, 0],
  [0, 1, 2, 0, 0, 2, 1, 0],
  [0, 0, 1, 2, 0, 0, 2, 1],
];
const EP0             = [
  [3, 0, 1, 2, 4, 5, 6, 7, 8, 9, 10, 11],
  [8, 1, 2, 3, 11, 5, 6, 7, 4, 9, 10, 0],
  [0, 9, 2, 3, 4, 8, 6, 7, 1, 5, 10, 11],
  [0, 1, 2, 3, 5, 6, 7, 4, 8, 9, 10, 11],
  [0, 1, 10, 3, 4, 5, 9, 7, 8, 2, 6, 11],
  [0, 1, 2, 11, 4, 5, 6, 10, 8, 9, 3, 7],
];
const EO0             = [
  [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
  [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
  [0, 1, 0, 0, 0, 1, 0, 0, 1, 1, 0, 0],
  [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
  [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
  [0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 1, 1],
];

function composePerm(a          , b          )           {
  // Apply a then b: new[i] = old[a[b[i]]].
  const out = new Array(a.length);
  for (let i = 0; i < a.length; i++) out[i] = a[b[i]];
  return out;
}
function composeCo(aP          , aC          , bP          , bC          )           {
  const out = new Array(8);
  for (let i = 0; i < 8; i++) out[i] = (aC[bP[i]] + bC[i]) % 3;
  return out;
}
function composeEo(aP          , aE          , bP          , bE          )           {
  const out = new Array(12);
  for (let i = 0; i < 12; i++) out[i] = aE[bP[i]] ^ bE[i];
  return out;
}

// Full 18-move tables, derived by composing the base moves.
export const MOVE_CP             = [];
export const MOVE_CO             = [];
export const MOVE_EP             = [];
export const MOVE_EO             = [];
for (let f = 0; f < 6; f++) {
  const cp1 = CP0[f], co1 = CO0[f], ep1 = EP0[f], eo1 = EO0[f];
  const cp2 = composePerm(cp1, cp1);
  const co2 = composeCo(cp1, co1, cp1, co1);
  const ep2 = composePerm(ep1, ep1);
  const eo2 = composeEo(ep1, eo1, ep1, eo1);
  const cp3 = composePerm(cp1, cp2);
  const co3 = composeCo(cp1, co1, cp2, co2);
  const ep3 = composePerm(ep1, ep2);
  const eo3 = composeEo(ep1, eo1, ep2, eo2);
  MOVE_CP.push(cp1, cp2, cp3);
  MOVE_CO.push(co1, co2, co3);
  MOVE_EP.push(ep1, ep2, ep3);
  MOVE_EO.push(eo1, eo2, eo3);
}

                        
               
               
               
               
 

export function solvedCubie()        {
  return {
    cp: [0, 1, 2, 3, 4, 5, 6, 7],
    co: [0, 0, 0, 0, 0, 0, 0, 0],
    ep: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11],
    eo: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
  };
}

export function applyMove(c       , m        )        {
  const pC = MOVE_CP[m], dC = MOVE_CO[m], pE = MOVE_EP[m], dE = MOVE_EO[m];
  const cp = new Array(8), co = new Array(8), ep = new Array(12), eo = new Array(12);
  for (let i = 0; i < 8; i++) { cp[i] = c.cp[pC[i]]; co[i] = (c.co[pC[i]] + dC[i]) % 3; }
  for (let i = 0; i < 12; i++) { ep[i] = c.ep[pE[i]]; eo[i] = c.eo[pE[i]] ^ dE[i]; }
  return { cp, co, ep, eo };
}

export function applyMoves(c       , moves          )        {
  let cur = c;
  for (const m of moves) cur = applyMove(cur, m);
  return cur;
}

export function isSolved(c       )          {
  for (let i = 0; i < 8; i++) if (c.cp[i] !== i || c.co[i] !== 0) return false;
  for (let i = 0; i < 12; i++) if (c.ep[i] !== i || c.eo[i] !== 0) return false;
  return true;
}

// ---- Facelets ----
// Order: U1..U9, R1..R9, F1..F9, D1..D9, L1..L9, B1..B9 (row-major, outside view).
// Corner facelets in twist order [UD face, next, next]; twist = index of U/D color.
const CORNER_FACELETS             = [
  [8, 9, 20],   // URF: U9, R1, F3
  [6, 18, 38],  // UFL: U7, F1, L3
  [0, 36, 47],  // ULB: U1, L1, B3
  [2, 45, 11],  // UBR: U3, B1, R3
  [29, 26, 15], // DFR: D3, F9, R7
  [27, 44, 24], // DLF: D1, L9, F7
  [33, 53, 42], // DBL: D7, B9, L7
  [35, 17, 51], // DRB: D9, R9, B7
];
// Edge facelets: [primary facelet, secondary facelet]. Primary is the U/D face
// for U/D edges, the F/B face for middle edges.
const EDGE_FACELETS             = [
  [5, 10],  // UR: U6, R2
  [7, 19],  // UF: U8, F2
  [3, 37],  // UL: U4, L2
  [1, 46],  // UB: U2, B2
  [32, 16], // DR: D6, R8
  [28, 25], // DF: D2, F8
  [30, 43], // DL: D4, L8
  [34, 52], // DB: D8, B8
  [23, 12], // FR: F6, R4
  [21, 41], // FL: F4, L6
  [50, 39], // BL: B6, L4
  [48, 14], // BR: B4, R6
];

const CORNER_COLORS             = [
  ['U', 'R', 'F'], ['U', 'F', 'L'], ['U', 'L', 'B'], ['U', 'B', 'R'],
  ['D', 'F', 'R'], ['D', 'L', 'F'], ['D', 'B', 'L'], ['D', 'R', 'B'],
];
const EDGE_COLORS             = [
  ['U', 'R'], ['U', 'F'], ['U', 'L'], ['U', 'B'],
  ['D', 'R'], ['D', 'F'], ['D', 'L'], ['D', 'B'],
  ['F', 'R'], ['F', 'L'], ['B', 'L'], ['B', 'R'],
];

function sortedKey(colors          )         {
  return [...colors].sort().join('');
}
const CORNER_BY_COLORS = new Map                ();
const EDGE_BY_COLORS = new Map                ();
for (let i = 0; i < 8; i++) CORNER_BY_COLORS.set(sortedKey(CORNER_COLORS[i]), i);
for (let i = 0; i < 12; i++) EDGE_BY_COLORS.set(sortedKey(EDGE_COLORS[i]), i);

export function fromFacelets(s        )               {
  if (s.length !== 54) return null;
  const f = s.split('');
  const cp = new Array(8), co = new Array(8), ep = new Array(12), eo = new Array(12);
  for (let p = 0; p < 8; p++) {
    const fl = CORNER_FACELETS[p];
    const colors = [f[fl[0]], f[fl[1]], f[fl[2]]];
    const id = CORNER_BY_COLORS.get(sortedKey(colors));
    if (id === undefined) return null;
    cp[p] = id;
    // Twist: index of the U/D-colored sticker in twist order.
    let tw = -1;
    for (let k = 0; k < 3; k++) if (colors[k] === 'U' || colors[k] === 'D') { tw = k; break; }
    if (tw < 0) return null;
    co[p] = tw;
  }
  for (let p = 0; p < 12; p++) {
    const fl = EDGE_FACELETS[p];
    const colors = [f[fl[0]], f[fl[1]]];
    const id = EDGE_BY_COLORS.get(sortedKey(colors));
    if (id === undefined) return null;
    ep[p] = id;
    // Orientation: the cubie's primary color (U/D if present, else F/B) must be
    // on the primary facelet for eo 0.
    const primary = EDGE_COLORS[id][0];
    eo[p] = colors[0] === primary ? 0 : 1;
  }
  // Parity / orientation-sum sanity: corners sum 0 mod 3, edges sum even.
  let cs = 0, es = 0;
  for (let i = 0; i < 8; i++) cs += co[i];
  for (let i = 0; i < 12; i++) es += eo[i];
  if (cs % 3 !== 0 || es % 2 !== 0) return null;
  return { cp, co, ep, eo };
}

// ---- Coordinates ----
const FACT = [1, 1, 2, 6, 24, 120, 720, 5040, 40320];
const BINOM             = [];
for (let n = 0; n <= 12; n++) {
  BINOM.push([]);
  for (let k = 0; k <= 4; k++) {
    if (k === 0) BINOM[n][k] = 1;
    else if (k > n) BINOM[n][k] = 0;
    else BINOM[n][k] = BINOM[n - 1][k - 1] + BINOM[n - 1][k];
  }
}

export function twistIndex(c       )         {
  let t = 0;
  for (let i = 6; i >= 0; i--) t = t * 3 + c.co[i];
  return t;
}
export function flipIndex(c       )         {
  let t = 0;
  for (let i = 10; i >= 0; i--) t = t * 2 + c.eo[i];
  return t;
}
// Positions of the 4 middle edges (8..11) among the 12 edge slots, ranked so
// that the solved arrangement (positions 8,9,10,11) is index 0.
export function sliceIndex(c       )         {
  const pos           = [];
  for (let i = 0; i < 12; i++) if (c.ep[i] >= 8) pos.push(i);
  let raw = 0;
  for (let k = 0; k < 4; k++) raw += BINOM[pos[k]][k + 1];
  return 494 - raw;
}
export function cpIndex(c       )         {
  let idx = 0;
  for (let i = 0; i < 8; i++) {
    let smaller = 0;
    for (let j = i + 1; j < 8; j++) if (c.cp[j] < c.cp[i]) smaller++;
    idx += smaller * FACT[7 - i];
  }
  return idx;
}
// Permutation of the 8 U/D edges within the 8 U/D slots (valid in G1 states).
export function epUDIndex(c       )         {
  let idx = 0;
  for (let i = 0; i < 8; i++) {
    let smaller = 0;
    for (let j = i + 1; j < 8; j++) if (c.ep[j] < c.ep[i]) smaller++;
    idx += smaller * FACT[7 - i];
  }
  return idx;
}
// Permutation of the 4 middle edges within the 4 middle slots (valid in G1).
export function epMIndex(c       )         {
  let idx = 0;
  for (let i = 0; i < 4; i++) {
    let smaller = 0;
    for (let j = i + 1; j < 4; j++) if (c.ep[8 + j] < c.ep[8 + i]) smaller++;
    idx += smaller * FACT[3 - i];
  }
  return idx;
}

export function decodeTwist(t        )           {
  const co = new Array(8).fill(0);
  let sum = 0;
  for (let i = 0; i < 7; i++) { co[i] = t % 3; sum += co[i]; t = (t / 3) | 0; }
  co[7] = (3 - (sum % 3)) % 3;
  return co;
}
export function decodeFlip(t        )           {
  const eo = new Array(12).fill(0);
  let sum = 0;
  for (let i = 0; i < 11; i++) { eo[i] = t % 2; sum += eo[i]; t = (t / 2) | 0; }
  eo[11] = sum % 2;
  return eo;
}
export function decodeSlice(t        )           {
  // Invert the combinatorial ranking (solved = 0, i.e. raw rank 494 - t).
  const pos           = [];
  let rem = 494 - t;
  for (let k = 4; k >= 1; k--) {
    let n = k - 1;
    while (BINOM[n + 1][k] <= rem) n++;
    pos.unshift(n);
    rem -= BINOM[n][k];
  }
  const ep = new Array(12).fill(-1);
  const mid = [8, 9, 10, 11];
  for (let i = 0; i < 4; i++) ep[pos[i]] = mid[i];
  return ep;
}
export function decodeCp(t        )           {
  const avail = [0, 1, 2, 3, 4, 5, 6, 7];
  const cp = new Array(8);
  for (let i = 0; i < 8; i++) {
    const f = FACT[7 - i];
    const k = (t / f) | 0;
    cp[i] = avail.splice(k, 1)[0];
    t -= k * f;
  }
  return cp;
}
export function decodeEpUD(t        )           {
  const avail = [0, 1, 2, 3, 4, 5, 6, 7];
  const ep = new Array(8);
  for (let i = 0; i < 8; i++) {
    const f = FACT[7 - i];
    const k = (t / f) | 0;
    ep[i] = avail.splice(k, 1)[0];
    t -= k * f;
  }
  return ep;
}
export function decodeEpM(t        )           {
  const avail = [8, 9, 10, 11];
  const ep = new Array(4);
  for (let i = 0; i < 4; i++) {
    const f = FACT[3 - i];
    const k = (t / f) | 0;
    ep[i] = avail.splice(k, 1)[0];
    t -= k * f;
  }
  return ep;
}
