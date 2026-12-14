import { test } from "node:test";
import assert from "node:assert/strict";
import { fromLevelOrder, reachable } from "./traversal.ts";
import {
  bfsSteps,
  deepestPath,
  depths,
  dfsSteps,
  heights,
  maxDepthBfs,
  maxDepthDfs,
  maxDepthRecursive,
  recursionSteps,
  rootPath,
  treeHeight,
} from "./treeDepth.ts";

const T = (s: (number | null)[]) => fromLevelOrder(s);

// Random level-order arrays with gaps and duplicate values.
function* trees() {
  let seed = 11;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let n = 0; n <= 20; n++)
    for (let k = 0; k < 25; k++)
      yield Array.from({ length: n }, (_, i) =>
        i > 0 && rnd() < 0.3 ? null : Math.floor(rnd() * 5)
      );
}

test("recursive, iterative DFS, BFS and edge height + 1 agree", () => {
  for (const arr of trees()) {
    const t = T(arr);
    const r = maxDepthRecursive(t);
    assert.equal(maxDepthDfs(t), r, String(arr));
    assert.equal(maxDepthBfs(t), r, String(arr));
    assert.equal(treeHeight(t) + 1, r, String(arr));
    // depth(node) + height(node) <= tree height, with equality on the deepest path
    const d = depths(t);
    const h = heights(t);
    for (const i of reachable(t))
      assert.ok(d.get(i)! + h.get(i)! <= treeHeight(t));
    if (t.root !== null) assert.equal(deepestPath(t, t.root).length, r);
  }
});

test("recursion trace is balanced and returns from the bottom up", () => {
  for (const arr of trees()) {
    const t = T(arr);
    const steps = recursionSteps(t);
    assert.equal(steps.at(-1)!.stack.length, 0);
    // Every real node returns exactly once, after both of its children.
    const order = steps.filter(s => s.ret !== undefined && s.line === 6);
    assert.equal(order.length, reachable(t).length);
    for (const i of reachable(t)) {
      const v = steps.at(-1)!.returned[i];
      assert.equal(v, h1(t, i));
    }
  }
  function h1(t: ReturnType<typeof T>, i: number) {
    return heights(t).get(i)! + 1;
  }
});

test("edge cases", () => {
  const empty = T([]);
  assert.equal(maxDepthRecursive(empty), 0);
  assert.equal(maxDepthDfs(empty), 0);
  assert.equal(maxDepthBfs(empty), 0);
  assert.equal(treeHeight(empty), -1);
  const one = T([7]);
  assert.equal(maxDepthRecursive(one), 1);
  assert.equal(treeHeight(one), 0);
});

// Values quoted in the article; if this fails, fix both.
test("article examples", () => {
  const intro = T([1, 2, 3, 4, null, null, null, 5]);
  assert.equal(maxDepthRecursive(intro), 4);
  assert.equal(treeHeight(intro), 3);
  const lab = (t: ReturnType<typeof T>, ids: number[]) =>
    ids.map(i => t.nodes[i].label).join(" ");
  assert.equal(lab(intro, deepestPath(intro, intro.root!)), "1 2 4 5");
  const two = reachable(intro).find(i => intro.nodes[i].label === "2")!;
  assert.equal(depths(intro).get(two), 1);
  assert.equal(heights(intro).get(two), 2);
  assert.equal(lab(intro, rootPath(intro, 3)), "1 2 4");

  const examples: [(number | null)[], number][] = [
    [[], 0],
    [[1], 1],
    [[1, 2, 3, 4, 5, 6, 7], 3],
    [[1, 2, null, 3, null, 4], 4],
    [[1, null, 2, null, 3, null, 4], 4],
    [[1, 2, 3, null, 4, 5, null, null, 6], 4],
  ];
  for (const [arr, want] of examples)
    assert.equal(maxDepthRecursive(T(arr)), want, String(arr));

  // Dry-run tree from the recursion section.
  const dry = T([1, 2, 3, 4]);
  const steps = recursionSteps(dry);
  const rets = steps
    .filter(s => s.ret !== undefined && s.line === 6)
    .map(s => s.note.match(/maxDepth\((\d)\)/)![1] + "=" + s.ret);
  assert.deepEqual(rets, ["4=1", "2=2", "3=1", "1=3"]);
  assert.equal(Math.max(...steps.map(s => s.stack.length)), 4);
  assert.equal(steps.length, 40); // 6 per real node, 3 per nullptr call, 1 final

  const dfs = dfsSteps(dry);
  assert.deepEqual(
    dfs.map(s =>
      s.stack.map(([i, d]) => `${dry.nodes[i].label}:${d}`).join(" ")
    ),
    ["1:1", "3:2 2:2", "3:2 4:3", "3:2", "", ""]
  );
  const bfs = bfsSteps(dry);
  assert.equal(bfs.at(-1)!.depth, 3);
  assert.equal(bfs.filter(s => s.note.startsWith("Level finished")).length, 3);
});
