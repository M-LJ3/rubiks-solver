// Pruning tables for the two-phase search. All built from scratch by BFS over
// the coordinate move tables (derived from cube.ts). No kit tables are used.
//
// Phase 1 heuristic: max(twistDist, flipSliceDist) — the joint flip+slice
// table is much stronger than the two separate tables.
// Phase 2 heuristic (G1 moves only): max(cpDist, epUDDist, epMDist).

import {
  MOVE_CP, MOVE_CO, MOVE_EP, MOVE_EO, G1_MOVES,
  solvedCubie, applyMove, twistIndex, flipIndex, sliceIndex,
  cpIndex, epUDIndex, epMIndex,
  decodeTwist, decodeFlip, decodeSlice, decodeCp, decodeEpUD, decodeEpM,
} from './cube.mjs';

                         
                         
                        
                         
                      
                        
                      
                       
                           
                    
                      
                     
 

function bfs(n        , move                                  , moves          )            {
  const dist = new Int8Array(n).fill(-1);
  const queue = new Int32Array(n);
  let head = 0, tail = 0;
  dist[0] = 0;
  queue[tail++] = 0;
  while (head < tail) {
    const s = queue[head++];
    const d = dist[s] + 1;
    for (const m of moves) {
      const ns = move(s, m);
      if (dist[ns] === -1) { dist[ns] = d; queue[tail++] = ns; }
    }
  }
  return dist;
}

const ALL_MOVES = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17];

export function buildTables()         {
  // --- Coordinate move tables (decode -> apply move -> encode). ---
  const twistMove = new Uint16Array(2187 * 18);
  for (let t = 0; t < 2187; t++) {
    const base = { ...solvedCubie(), co: decodeTwist(t) };
    for (let m = 0; m < 18; m++) twistMove[t * 18 + m] = twistIndex(applyMove(base, m));
  }
  const flipMove = new Uint16Array(2048 * 18);
  for (let t = 0; t < 2048; t++) {
    const base = { ...solvedCubie(), eo: decodeFlip(t) };
    for (let m = 0; m < 18; m++) flipMove[t * 18 + m] = flipIndex(applyMove(base, m));
  }
  const sliceMove = new Uint16Array(495 * 18);
  for (let t = 0; t < 495; t++) {
    const ep = decodeSlice(t);
    const ud = [0, 1, 2, 3, 4, 5, 6, 7];
    for (let i = 0; i < 12; i++) if (ep[i] === -1) ep[i] = ud.shift() ;
    const base = { ...solvedCubie(), ep };
    for (let m = 0; m < 18; m++) sliceMove[t * 18 + m] = sliceIndex(applyMove(base, m));
  }
  const cpMove = new Uint16Array(40320 * 18);
  for (let t = 0; t < 40320; t++) {
    const base = { ...solvedCubie(), cp: decodeCp(t) };
    for (let m = 0; m < 18; m++) cpMove[t * 18 + m] = cpIndex(applyMove(base, m));
  }
  const epUDMove = new Uint16Array(40320 * 18);
  for (let t = 0; t < 40320; t++) {
    const base = { ...solvedCubie(), ep: [...decodeEpUD(t), 8, 9, 10, 11] };
    for (let m = 0; m < 18; m++) epUDMove[t * 18 + m] = epUDIndex(applyMove(base, m));
  }
  const epMMove = new Uint8Array(24 * 18);
  for (let t = 0; t < 24; t++) {
    const base = { ...solvedCubie(), ep: [0, 1, 2, 3, 4, 5, 6, 7, ...decodeEpM(t)] };
    for (let m = 0; m < 18; m++) epMMove[t * 18 + m] = epMIndex(applyMove(base, m));
  }

  // --- Distance tables. ---
  const twistDist = bfs(2187, (s, m) => twistMove[s * 18 + m], ALL_MOVES);
  // Joint flip+slice BFS on the product space (no full move table stored).
  const N_FS = 2048 * 495;
  const flipSliceDist = new Int8Array(N_FS).fill(-1);
  {
    const queue = new Int32Array(N_FS);
    let head = 0, tail = 0;
    flipSliceDist[0] = 0;
    queue[tail++] = 0;
    while (head < tail) {
      const s = queue[head++];
      const d = flipSliceDist[s] + 1;
      const f = (s / 495) | 0;
      const sl = s % 495;
      for (let m = 0; m < 18; m++) {
        const ns = flipMove[f * 18 + m] * 495 + sliceMove[sl * 18 + m];
        if (flipSliceDist[ns] === -1) { flipSliceDist[ns] = d; queue[tail++] = ns; }
      }
    }
  }
  // Phase-2 distances use G1 moves only.
  const cpDist = bfs(40320, (s, m) => cpMove[s * 18 + m], G1_MOVES);
  const epUDDist = bfs(40320, (s, m) => epUDMove[s * 18 + m], G1_MOVES);
  const epMDist = bfs(24, (s, m) => epMMove[s * 18 + m], G1_MOVES);

  return {
    twistMove, flipMove, sliceMove, cpMove, epUDMove, epMMove,
    twistDist, flipSliceDist, cpDist, epUDDist, epMDist,
  };
}

// Keep the unused imports referenced so the module stays honest about its deps.
void MOVE_CP; void MOVE_CO; void MOVE_EP; void MOVE_EO;
