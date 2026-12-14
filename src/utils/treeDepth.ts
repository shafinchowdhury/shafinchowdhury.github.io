// Maximum depth / height engine shared by the interactive DepthLab and the
// static diagram generator (scripts/tree-diagrams.ts). Every trace below is
// produced by running the algorithm, never typed by hand.
import type { Tree } from "./traversal.ts";

/** Depth of every reachable node, in edges from the root (root = 0). */
export function depths(tree: Tree): Map<number, number> {
  const d = new Map<number, number>();
  const walk = (i: number | null, k: number) => {
    if (i === null) return;
    d.set(i, k);
    walk(tree.nodes[i].left, k + 1);
    walk(tree.nodes[i].right, k + 1);
  };
  walk(tree.root, 0);
  return d;
}

/** Height of every reachable node, in edges down to its deepest leaf (leaf = 0). */
export function heights(tree: Tree): Map<number, number> {
  const h = new Map<number, number>();
  const walk = (i: number | null): number => {
    if (i === null) return -1;
    const v = 1 + Math.max(walk(tree.nodes[i].left), walk(tree.nodes[i].right));
    h.set(i, v);
    return v;
  };
  walk(tree.root);
  return h;
}

/** Height in edges: empty tree = -1, single node = 0. */
export const treeHeight = (tree: Tree) =>
  tree.root === null ? -1 : (heights(tree).get(tree.root) as number);

/** Nodes on a longest downward path from `i` (leftmost on ties). */
export function deepestPath(tree: Tree, i: number): number[] {
  const h = heights(tree);
  const path = [i];
  for (;;) {
    const n = tree.nodes[path.at(-1) as number];
    const kids = [n.left, n.right].filter((c): c is number => c !== null);
    if (!kids.length) return path;
    path.push(
      kids.reduce((a, b) => ((h.get(b) ?? 0) > (h.get(a) ?? 0) ? b : a))
    );
  }
}

/** Nodes from the root down to `target`. */
export function rootPath(tree: Tree, target: number): number[] {
  const path: number[] = [];
  const walk = (i: number | null): boolean => {
    if (i === null) return false;
    path.push(i);
    if (i === target || walk(tree.nodes[i].left) || walk(tree.nodes[i].right))
      return true;
    path.pop();
    return false;
  };
  walk(tree.root);
  return path;
}

// ---------------- Recursive maxDepth (node count) ----------------

/** The C++ function the recursion trace steps through, one entry per line. */
export const RECURSIVE_CODE = [
  "int maxDepth(Node* root) {",
  "    if (root == nullptr) {",
  "        return 0;",
  "    }",
  "    int leftDepth = maxDepth(root->left);",
  "    int rightDepth = maxDepth(root->right);",
  "    return 1 + max(leftDepth, rightDepth);",
  "}",
];

/** One active call. `node` is null for a call on a missing child. */
export interface Frame {
  node: number | null;
  /** For a null call: the parent and which side was missing. */
  parent?: number;
  side?: "left" | "right";
  left?: number;
  right?: number;
}

export interface RecStep {
  /** Call stack, bottom (first call) first. */
  stack: Frame[];
  /** Line of RECURSIVE_CODE being executed. */
  line: number;
  /** Return values of finished calls on real nodes. */
  returned: Record<number, number>;
  /** Value just returned by the call that finished in this step, if any. */
  ret?: number;
  note: string;
}

export function recursionSteps(tree: Tree, start = tree.root): RecStep[] {
  const steps: RecStep[] = [];
  const stack: Frame[] = [];
  const returned: Record<number, number> = {};
  const L = (i: number) => tree.nodes[i].label;
  const rec = (line: number, note: string, ret?: number) =>
    steps.push({
      stack: stack.map(f => ({ ...f })),
      line,
      returned: { ...returned },
      ret,
      note,
    });
  const name = (f: Frame) =>
    f.node === null
      ? `maxDepth(nullptr) (${f.side} child of ${L(f.parent as number)})`
      : `maxDepth(${L(f.node)})`;

  const call = (frame: Frame): number => {
    stack.push(frame);
    rec(0, `Call ${name(frame)}. A new frame goes on top of the call stack.`);
    if (frame.node === null) {
      rec(
        1,
        "root is nullptr: there is no node here, so this is the base case."
      );
      stack.pop();
      rec(2, "Return 0: an empty tree has no nodes on any path.", 0);
      return 0;
    }
    const i = frame.node;
    const n = tree.nodes[i];
    rec(1, `${L(i)} is not nullptr, so skip the base case.`);
    const top = () => stack[stack.length - 1];
    const lv = call(
      n.left === null
        ? { node: null, parent: i, side: "left" }
        : { node: n.left }
    );
    top().left = lv;
    rec(4, `Back in maxDepth(${L(i)}): leftDepth = ${lv}.`);
    const rv = call(
      n.right === null
        ? { node: null, parent: i, side: "right" }
        : { node: n.right }
    );
    top().right = rv;
    rec(5, `Back in maxDepth(${L(i)}): rightDepth = ${rv}.`);
    const m = Math.max(lv, rv);
    rec(
      6,
      `max(${lv}, ${rv}) = ${m}: the deeper subtree of ${L(i)} has ${m} node${m === 1 ? "" : "s"} on its longest path.`
    );
    const v = 1 + m;
    stack.pop();
    returned[i] = v;
    rec(
      6,
      `Return 1 + ${m} = ${v}: add 1 for ${L(i)} itself. maxDepth(${L(i)}) is done.`,
      v
    );
    return v;
  };
  if (start === null) {
    rec(1, "The tree is empty: maxDepth(nullptr) returns 0.", 0);
    return steps;
  }
  const answer = call({ node: start });
  rec(7, `Final answer: maxDepth(${L(start)}) = ${answer}.`, answer);
  return steps;
}

// ---------------- Iterative DFS with a stack of (node, depth) ----------------

export interface DfsStep {
  /** Stack of [node, depth], bottom first. */
  stack: [number, number][];
  current?: number;
  best: number;
  visited: number[];
  note: string;
}

export function dfsSteps(tree: Tree): DfsStep[] {
  const steps: DfsStep[] = [];
  const L = (i: number) => tree.nodes[i].label;
  if (tree.root === null) {
    steps.push({
      stack: [],
      best: 0,
      visited: [],
      note: "The tree is empty: return 0.",
    });
    return steps;
  }
  const stack: [number, number][] = [[tree.root, 1]];
  const visited: number[] = [];
  let best = 0;
  steps.push({
    stack: [...stack],
    best,
    visited: [],
    note: `Push (${L(tree.root)}, 1): the root is at depth 1 when counting nodes.`,
  });
  while (stack.length) {
    const [i, d] = stack.pop() as [number, number];
    visited.push(i);
    const old = best;
    best = Math.max(best, d);
    const n = tree.nodes[i];
    const pushed: string[] = [];
    // Right first, so the left child is on top and is processed first.
    for (const c of [n.right, n.left])
      if (c !== null) {
        stack.push([c, d + 1]);
        pushed.push(`(${L(c)}, ${d + 1})`);
      }
    steps.push({
      stack: [...stack],
      current: i,
      best,
      visited: [...visited],
      note:
        `Pop (${L(i)}, ${d}). maxDepth = max(${old}, ${d}) = ${best}. ` +
        (pushed.length
          ? `Push ${pushed.join(" and ")}.`
          : "It is a leaf, nothing to push."),
    });
  }
  steps.push({
    stack: [],
    best,
    visited: [...visited],
    note: `The stack is empty. Answer: ${best}.`,
  });
  return steps;
}

// ---------------- BFS level by level ----------------

export interface BfsStep {
  queue: number[];
  current?: number;
  /** Nodes of the level being processed. */
  level: number[];
  depth: number;
  visited: number[];
  note: string;
}

export function bfsSteps(tree: Tree): BfsStep[] {
  const steps: BfsStep[] = [];
  const L = (i: number) => tree.nodes[i].label;
  if (tree.root === null) {
    steps.push({
      queue: [],
      level: [],
      depth: 0,
      visited: [],
      note: "The tree is empty: return 0.",
    });
    return steps;
  }
  const q = [tree.root];
  const visited: number[] = [];
  let depth = 0;
  steps.push({
    queue: [...q],
    level: [],
    depth,
    visited: [],
    note: `Push the root ${L(tree.root)}. depth = 0.`,
  });
  while (q.length) {
    const level = [...q];
    steps.push({
      queue: [...q],
      level,
      depth,
      visited: [...visited],
      note: `levelSize = ${level.length}: the queue holds exactly one level (${level.map(L).join(", ")}).`,
    });
    for (let k = 0; k < level.length; k++) {
      const i = q.shift() as number;
      visited.push(i);
      const kids = [tree.nodes[i].left, tree.nodes[i].right].filter(
        (c): c is number => c !== null
      );
      q.push(...kids);
      steps.push({
        queue: [...q],
        current: i,
        level,
        depth,
        visited: [...visited],
        note:
          `Pop ${L(i)} (${k + 1} of ${level.length}). ` +
          (kids.length
            ? `Push its children ${kids.map(L).join(", ")}.`
            : "No children to push."),
      });
    }
    depth++;
    steps.push({
      queue: [...q],
      level,
      depth,
      visited: [...visited],
      note:
        `Level finished: depth = ${depth}.` +
        (q.length ? "" : ` The queue is empty. Answer: ${depth}.`),
    });
  }
  return steps;
}

/** Final answers of the three approaches (node count). */
export const maxDepthRecursive = (tree: Tree) =>
  recursionSteps(tree).at(-1)?.ret ?? 0;
export const maxDepthDfs = (tree: Tree) => dfsSteps(tree).at(-1)?.best ?? 0;
export const maxDepthBfs = (tree: Tree) => bfsSteps(tree).at(-1)?.depth ?? 0;
