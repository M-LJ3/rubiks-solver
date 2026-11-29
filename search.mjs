// Two-phase solver: IDA* phase 1 (all 18 moves) + IDA* phase 2 (G1 moves),
// with counted node budgets (deterministic, no clock) and a beam fallback for
// hard cubes. From-scratch implementation; no kit solver code used.

import {
  MOVE_NAMES, G1_MOVES, solvedCubie, applyMove, applyMoves, isSolved,
  twistIndex, flipIndex, sliceIndex, cpIndex, epUDIndex, epMIndex,
} from './cube.mjs';

// Same-axis rule: within one axis (U/D, R/L, F/B) only increasing face order
// is explored (moves on one axis commute, so the reverse order is redundant);
// this also skips repeating the same face.
function faceOf(m) { return (m / 3) | 0; }
function axisOk(prevFace, m) {
  if (prevFace < 0) return true;
  const f = faceOf(m);
  return (f % 3) !== (prevFace % 3) || f > prevFace;
}

export function createSearcher(T) {
  const { twistMove, flipMove, sliceMove, cpMove, epUDMove, epMMove } = T;
  const { twistDist, flipSliceDist, cpDist, epUDDist, epMDist } = T;

  function h1(twist, fs) {
    const a = twistDist[twist];
    const b = flipSliceDist[fs];
    return a > b ? a : b;
  }
  function h2(cp, epUD, epM) {
    let h = cpDist[cp];
    const b = epUDDist[epUD];
    if (b > h) h = b;
    const c = epMDist[epM];
    if (c > h) h = c;
    return h;
  }

  // Phase-2 IDA*: shortest G1 completion of a G1 state, up to maxDepth.
  // Moves are tried in greedy order (lowest child heuristic first): this is
  // what makes completions short — a 1-move state is found in 1 move, not 16.
  // Returns the move list or null. budget = { limit, used } (shared counter).
  // Note: no same-axis rule is carried across the phase boundary — the
  // completion is searched fresh from the G1 state.
  function phase2(cp, epUD, epM, maxDepth, budget) {
    const path = new Int8Array(24);
    const startH = h2(cp, epUD, epM);
    for (let limit = startH; limit <= maxDepth; limit++) {
      const found = dfs2(cp, epUD, epM, 0, limit, -1, path, budget);
      if (found !== null) return found;
      if (budget.used >= budget.limit) return null;
    }
    return null;
  }
  function dfs2(cp, epUD, epM, depth, limit, prevFace, path, budget) {
    if (++budget.used > budget.limit) return null;
    if (cp === 0 && epUD === 0 && epM === 0) return Array.from(path.slice(0, depth));
    if (depth === limit) return null;
    if (depth + h2(cp, epUD, epM) > limit) return null;
    // Greedy order: rank the 10 G1 moves by the child's heuristic.
    const scored = [];
    for (const m of G1_MOVES) {
      if (!axisOk(prevFace, m)) continue;
      const ncp = cpMove[cp * 18 + m];
      const nepUD = epUDMove[epUD * 18 + m];
      const nepM = epMMove[epM * 18 + m];
      scored.push([h2(ncp, nepUD, nepM), m, ncp, nepUD, nepM]);
    }
    scored.sort((a, b) => (a[0] - b[0]) || (a[1] - b[1]));
    for (const [, m, ncp, nepUD, nepM] of scored) {
      path[depth] = m;
      const r = dfs2(ncp, nepUD, nepM, depth + 1, limit, faceOf(m), path, budget);
      if (r !== null) return r;
      if (budget.used >= budget.limit) return null;
    }
    return null;
  }

  // Phase-1 DFS to an exact depth; at each solved leaf, tryPhase2 decides.
  // Returns true when the whole search should stop (solution found or budget out).
  function dfs1(twist, fs, depth, maxDepth, prevFace, path, budget, tryPhase2) {
    if (++budget.used > budget.limit) return true;
    if (depth === maxDepth) {
      if (twist === 0 && fs === 0) return tryPhase2(path.slice(0, depth));
      return false;
    }
    if (depth + h1(twist, fs) > maxDepth) return false;
    const f = (fs / 495) | 0;
    const sl = fs % 495;
    for (let m = 0; m < 18; m++) {
      if (!axisOk(prevFace, m)) continue;
      path[depth] = m;
      const nfs = flipMove[f * 18 + m] * 495 + sliceMove[sl * 18 + m];
      if (dfs1(twistMove[twist * 18 + m], nfs, depth + 1, maxDepth, faceOf(m), path, budget, tryPhase2)) return true;
      if (budget.used >= budget.limit) return true;
    }
    return false;
  }

  // One target-length attempt: phase-1 depth d1 from h0..d1Cap, phase-2 fills
  // the rest up to maxLen. Returns the move list or null.
  function searchTarget(cube, maxLen, d1Cap, budget, phase2Cap) {
    const twist0 = twistIndex(cube);
    const fs0 = flipIndex(cube) * 495 + sliceIndex(cube);
    const h0 = h1(twist0, fs0);
    const path = new Int8Array(24);
    for (let d1 = h0; d1 <= Math.min(d1Cap, maxLen); d1++) {
      const stop = dfs1(twist0, fs0, 0, d1, -1, path, budget, (seq1) => {
        if (budget.used >= budget.limit) return true;
        const g1 = applyMoves(cube, seq1);
        const cp = cpIndex(g1), epUD = epUDIndex(g1), epM = epMIndex(g1);
        const remain = maxLen - d1;
        if (remain < h2(cp, epUD, epM)) return false;
        const sub = { limit: phase2Cap, used: 0 };
        const seq2 = phase2(cp, epUD, epM, remain, sub);
        budget.used += sub.used;
        if (seq2 !== null) {
          searchTarget.found = [...seq1, ...seq2];
          return true;
        }
        return budget.used >= budget.limit;
      });
      if (searchTarget.found) return searchTarget.found;
      if (stop || budget.used >= budget.limit) break;
    }
    return null;
  }

  // Beam fallback over phase-1 states (deterministic: fixed width, sort by
  // (heuristic, key)). Tries phase 2 on every phase-1-solved beam state.
  function beamFallback(cube, maxLen, width, maxDepth, budget) {
    let beam = [{ twist: twistIndex(cube), fs: flipIndex(cube) * 495 + sliceIndex(cube), seq: [] }];
    for (let depth = 1; depth <= maxDepth; depth++) {
      const next = new Map();
      for (const st of beam) {
        const prevFace = st.seq.length ? faceOf(st.seq[st.seq.length - 1]) : -1;
        const f = (st.fs / 495) | 0;
        const sl = st.fs % 495;
        for (let m = 0; m < 18; m++) {
          if (!axisOk(prevFace, m)) continue;
          if (++budget.used > budget.limit) return null;
          const nt = twistMove[st.twist * 18 + m];
          const nfs = flipMove[f * 18 + m] * 495 + sliceMove[sl * 18 + m];
          const key = nt * 1013760 + nfs;
          if (!next.has(key)) next.set(key, { twist: nt, fs: nfs, seq: [...st.seq, m] });
        }
      }
      const arr = [...next.values()];
      arr.sort((a, b) => {
        const ha = h1(a.twist, a.fs), hb = h1(b.twist, b.fs);
        if (ha !== hb) return ha - hb;
        return (a.twist * 1013760 + a.fs) - (b.twist * 1013760 + b.fs);
      });
      beam = arr.slice(0, width);
      for (const st of beam) {
        if (st.twist === 0 && st.fs === 0) {
          const g1 = applyMoves(cube, st.seq);
          const remain = maxLen - depth;
          if (remain < 0) continue;
          const sub = { limit: 400000, used: 0 };
          const seq2 = phase2(cpIndex(g1), epUDIndex(g1), epMIndex(g1), remain, sub);
          budget.used += sub.used;
          if (seq2 !== null) return [...st.seq, ...seq2];
          if (budget.used >= budget.limit) return null;
        }
      }
      if (beam.length === 0) return null;
    }
    return null;
  }

  // Solve one cube. Pass 1 finds ANY solution of length <= 22 (cheap: the
  // search stops at the first completing leaf, it never has to prove that no
  // shorter solution exists). Improvement then walks the target down one
  // move at a time until a target fails, so the result is the shortest
  // length the budgets allow. Deep + beam fallbacks cover hard cubes.
  function solveOne(cube, budgets) {
    if (isSolved(cube)) return { moves: [], nodes: 0 };
    let nodes = 0;
    let best = null;
    {
      searchTarget.found = null;
      const budget = { limit: budgets.pass1, used: 0 };
      const s = searchTarget(cube, 22, 12, budget, budgets.phase2Cap);
      nodes += budget.used;
      if (s) best = s;
    }
    if (!best) {
      searchTarget.found = null;
      const b2 = { limit: budgets.deep, used: 0 };
      const s2 = searchTarget(cube, 22, 14, b2, budgets.phase2Cap);
      nodes += b2.used;
      if (s2) best = s2;
    }
    if (!best) {
      const b3 = { limit: budgets.beam, used: 0 };
      const s3 = beamFallback(cube, 22, budgets.beamWidth, 15, b3);
      nodes += b3.used;
      if (s3) best = s3;
    }
    if (!best) return null;
    let target = best.length - 1;
    while (target >= 16) {
      searchTarget.found = null;
      const budget = { limit: budgets.improve, used: 0 };
      const s = searchTarget(cube, target, 12, budget, budgets.phase2Cap);
      nodes += budget.used;
      if (!s) break;
      best = s;
      target = best.length - 1;
    }
    return { moves: best, nodes };
  }

  return { solveOne, searchTarget, beamFallback, phase2 };
}

export const DEFAULT_BUDGETS = {
  pass1: 10000000,
  phase2Cap: 30000,
  improve: 12000000,
  deep: 20000000,
  beam: 6000000,
  beamWidth: 8000,
};
