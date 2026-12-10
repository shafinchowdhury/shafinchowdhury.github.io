import { test } from "node:test";
import assert from "node:assert/strict";
import {
  buildSteps,
  extractSteps,
  finalArray,
  insertSteps,
  sortSteps,
  violation,
  type HeapKind,
} from "./heap.ts";

// Deterministic pseudo-random arrays with duplicates and negatives.
function* arrays() {
  let seed = 7;
  const rnd = () => (seed = (seed * 1103515245 + 12345) % 2 ** 31) / 2 ** 31;
  for (let n = 0; n <= 15; n++)
    for (let k = 0; k < 20; k++)
      yield Array.from({ length: n }, () => Math.floor(rnd() * 21) - 10);
  yield [1, 2, 3, 4, 5, 6, 7];
  yield [7, 6, 5, 4, 3, 2, 1];
  yield [5, 5, 5, 5];
}

for (const kind of ["min", "max"] as HeapKind[]) {
  test(`${kind}: build, insert and extract keep the heap property`, () => {
    for (const input of arrays()) {
      const heap = finalArray(buildSteps(input, kind), input);
      assert.equal(violation(heap, kind), -1, `build ${input}`);
      assert.deepEqual(
        [...heap].sort((x, y) => x - y),
        [...input].sort((x, y) => x - y)
      );

      const ins = finalArray(insertSteps(heap, 3, kind), heap);
      assert.equal(violation(ins, kind), -1);
      assert.equal(ins.length, heap.length + 1);

      // Extracting repeatedly yields sorted order (asc for min, desc for max).
      let h = heap;
      const out: number[] = [];
      while (h.length) {
        out.push(h[0]);
        h = finalArray(extractSteps(h, kind), []);
        assert.equal(violation(h, kind), -1);
      }
      const sorted = [...input].sort((x, y) =>
        kind === "min" ? x - y : y - x
      );
      assert.deepEqual(out, sorted);
    }
  });
}

test("heap sort sorts ascending, including duplicates and negatives", () => {
  for (const input of arrays())
    assert.deepEqual(
      finalArray(sortSteps(input), input),
      [...input].sort((x, y) => x - y)
    );
});

test("edge cases", () => {
  assert.deepEqual(extractSteps([], "min"), []);
  assert.deepEqual(finalArray(extractSteps([4], "min"), [4]), []);
  assert.deepEqual(finalArray(insertSteps([], 9, "max"), []), [9]);
  assert.deepEqual(finalArray(sortSteps([]), []), []);
});

// These states are quoted verbatim in the heap article; if this fails, fix both.
test("article examples", () => {
  assert.deepEqual(
    finalArray(buildSteps([4, 10, 3, 5, 1], "min"), []),
    [1, 4, 3, 5, 10]
  );
  assert.deepEqual(
    finalArray(buildSteps([4, 10, 3, 5, 1], "max"), []),
    [10, 5, 3, 4, 1]
  );
  const minHeap = [10, 20, 15, 30, 40, 50, 100];
  assert.equal(violation(minHeap, "min"), -1);
  assert.deepEqual(
    finalArray(insertSteps(minHeap, 5, "min"), []),
    [5, 10, 15, 20, 40, 50, 100, 30]
  );
  assert.deepEqual(
    finalArray(extractSteps(minHeap, "min"), []),
    [15, 20, 50, 30, 40, 100]
  );
  const maxHeap = [100, 40, 50, 10, 30, 20, 15];
  assert.equal(violation(maxHeap, "max"), -1);
  assert.deepEqual(
    finalArray(extractSteps(maxHeap, "max"), []),
    [50, 40, 20, 10, 30, 15]
  );
  // Swap counts quoted in the article.
  assert.equal(insertSteps(minHeap, 5, "min").filter(s => s.swap).length, 3);
  assert.equal(extractSteps(minHeap, "min").filter(s => s.swap).length, 2);
});
