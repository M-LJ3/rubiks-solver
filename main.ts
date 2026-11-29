// Driver: reads $MAKEFUN_INPUT_DIR/<id>/cube.txt, writes
// $MAKEFUN_OUTPUT_DIR/<id>/solution.txt (space-separated moves + newline).
// An unsolved cube gets an empty solution (valid format, 0 points).
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fromFacelets, applyMoves, isSolved, MOVE_NAMES } from './cube.mjs';
import { buildTables } from './tables.mjs';
import { createSearcher, DEFAULT_BUDGETS } from './search.mjs';

// Fresh post-hoc audit: re-read every solution file just written, re-apply
// its moves to the input cube with the cubie model, and count how many
// actually reach the solved state. Purely diagnostic; never changes output.
function auditSolutions(inputDir, outputDir, ids) {
  let solved = 0;
  for (const id of ids) {
    const cube = fromFacelets(readFileSync(join(inputDir, id, 'cube.txt'), 'utf8').trim());
    const text = readFileSync(join(outputDir, id, 'solution.txt'), 'utf8').trim();
    const moves = text === '' ? [] : text.split(/\s+/).map((s) => MOVE_NAMES.indexOf(s));
    if (cube !== null && moves.every((m) => m >= 0) && isSolved(applyMoves(cube, moves))) solved++;
  }
  console.error(`audit: ${solved}/${ids.length} written solutions reach the solved state`);
  return solved;
}

const I = process.env.MAKEFUN_INPUT_DIR ?? '/input';
const O = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';
const T = buildTables();
const { solveOne } = createSearcher(T);
const ids = readdirSync(I).sort();
for (const id of ids) {
  const cube = fromFacelets(readFileSync(join(I, id, 'cube.txt'), 'utf8').trim());
  if (cube === null) throw new Error(`${id}/cube.txt names no cube`);
  const res = solveOne(cube, DEFAULT_BUDGETS);
  const moves = res ? res.moves : [];
  console.error(`${id}: ${moves.length} moves${res ? ` (${res.nodes} nodes)` : ' (unsolved)'}`);
  mkdirSync(join(O, id), { recursive: true });
  writeFileSync(join(O, id, 'solution.txt'), moves.map((m) => MOVE_NAMES[m]).join(' ') + '\n');
}
auditSolutions(I, O, ids);
