import { test } from "node:test";
import assert from "node:assert/strict";
import {
  bstDelete,
  bstSearchPath,
  EXAMPLE_BST,
  EXAMPLE_GRAPH,
  EXAMPLE_TREE,
  graphSteps,
  labelsOf,
  order,
} from "./traversal.ts";

// These orders are quoted verbatim in the articles; if this fails, fix both.
test("example tree orders", () => {
  const t = EXAMPLE_TREE();
  assert.deepEqual(
    labelsOf(t, order(t, "preorder")).join(" "),
    "1 2 4 5 7 3 6"
  );
  assert.deepEqual(labelsOf(t, order(t, "inorder")).join(" "), "4 2 7 5 1 3 6");
  assert.deepEqual(
    labelsOf(t, order(t, "postorder")).join(" "),
    "4 7 5 2 6 3 1"
  );
  assert.deepEqual(
    labelsOf(t, order(t, "levelorder")).join(" "),
    "1 2 3 4 5 6 7"
  );
});

test("example BST: sorted inorder, search, three delete cases", () => {
  const t = EXAMPLE_BST();
  assert.equal(
    labelsOf(t, order(t, "inorder")).join(" "),
    "20 30 40 50 60 65 70 80"
  );
  assert.equal(
    labelsOf(t, order(t, "preorder")).join(" "),
    "50 30 20 40 70 60 65 80"
  );
  assert.equal(
    labelsOf(t, order(t, "postorder")).join(" "),
    "20 40 30 65 60 80 70 50"
  );
  assert.equal(labelsOf(t, bstSearchPath(t, 65)).join(" "), "50 70 60 65");
  const lvl = (x: ReturnType<typeof EXAMPLE_BST>) =>
    labelsOf(x, order(x, "levelorder")).join(" ");
  assert.equal(lvl(bstDelete(t, 20)), "50 30 70 40 60 80 65");
  assert.equal(lvl(bstDelete(t, 60)), "50 30 70 20 40 65 80");
  assert.equal(lvl(bstDelete(t, 50)), "60 30 70 20 40 65 80");
});

test("example graph DFS/BFS", () => {
  const g = EXAMPLE_GRAPH();
  const out = (k: "dfs" | "bfs" | "dfs-stack") =>
    graphSteps(g, k).at(-1)?.output.join(" ");
  assert.equal(out("dfs"), "0 1 3 4 2 5 6");
  assert.equal(out("dfs-stack"), "0 1 3 4 2 5 6");
  assert.equal(out("bfs"), "0 1 2 3 4 5 6");
});
