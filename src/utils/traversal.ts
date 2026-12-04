// Tree/graph traversal engine shared by the interactive TraversalPlayer and the
// static diagram generator (scripts/tree-diagrams.ts), so every order shown on
// the site is computed, never typed by hand.

export interface TreeNode {
  label: string;
  left: number | null;
  right: number | null;
}
export interface Tree {
  root: number | null;
  nodes: TreeNode[];
}
export interface Graph {
  labels: string[];
  adj: number[][]; // neighbours in visiting order
  pos: [number, number][]; // layout units, any scale
}

/** LeetCode-style level order with nulls: [1, 2, 3, null, 4]. */
export function fromLevelOrder(values: (string | number | null)[]): Tree {
  const nodes: TreeNode[] = [];
  const make = (v: string | number | null) =>
    v === null
      ? null
      : nodes.push({ label: String(v), left: null, right: null }) - 1;
  if (values.length === 0 || values[0] === null) return { root: null, nodes };
  const root = make(values[0]);
  const queue: number[] = [root as number];
  let i = 1;
  while (queue.length && i < values.length) {
    const n = nodes[queue.shift() as number];
    n.left = make(values[i++] ?? null);
    if (n.left !== null) queue.push(n.left);
    if (i >= values.length) break;
    n.right = make(values[i++] ?? null);
    if (n.right !== null) queue.push(n.right);
  }
  return { root, nodes };
}

/** Plain (unbalanced) BST insertion; duplicates are ignored. */
export function bstFromInsertions(values: number[]): Tree {
  const tree: Tree = { root: null, nodes: [] };
  for (const v of values) bstInsert(tree, v);
  return tree;
}

export function bstInsert(tree: Tree, v: number): number[] {
  const path: number[] = [];
  const add = () =>
    tree.nodes.push({ label: String(v), left: null, right: null }) - 1;
  if (tree.root === null) {
    tree.root = add();
    return [tree.root];
  }
  let cur = tree.root;
  for (;;) {
    path.push(cur);
    const n = tree.nodes[cur];
    const key = Number(n.label);
    if (v === key) return path;
    const side = v < key ? "left" : "right";
    if (n[side] === null) {
      n[side] = add();
      path.push(n[side] as number);
      return path;
    }
    cur = n[side] as number;
  }
}

/** Node indices visited while searching a BST for v (last one is the hit, if any). */
export function bstSearchPath(tree: Tree, v: number): number[] {
  const path: number[] = [];
  let cur = tree.root;
  while (cur !== null) {
    path.push(cur);
    const key = Number(tree.nodes[cur].label);
    if (v === key) break;
    cur = v < key ? tree.nodes[cur].left : tree.nodes[cur].right;
  }
  return path;
}

/** Standard BST delete (two children: copy inorder successor). Returns a new tree. */
export function bstDelete(tree: Tree, v: number): Tree {
  const t: Tree = structuredClone(tree);
  const del = (i: number | null, key: number): number | null => {
    if (i === null) return null;
    const n = t.nodes[i];
    const k = Number(n.label);
    if (key < k) n.left = del(n.left, key);
    else if (key > k) n.right = del(n.right, key);
    else {
      if (n.left === null) return n.right;
      if (n.right === null) return n.left;
      let s = n.right;
      while (t.nodes[s].left !== null) s = t.nodes[s].left as number;
      n.label = t.nodes[s].label;
      n.right = del(n.right, Number(n.label));
    }
    return i;
  };
  t.root = del(t.root, v);
  return t;
}

/** Reachable nodes only (deleted nodes stay in the array but are unreachable). */
export function reachable(tree: Tree): number[] {
  return order(tree, "levelorder");
}

/** x = inorder rank, y = depth: no overlaps and children sit left/right of the parent. */
export function layoutTree(tree: Tree): Map<number, [number, number]> {
  const pos = new Map<number, [number, number]>();
  let rank = 0;
  const walk = (i: number | null, depth: number) => {
    if (i === null) return;
    walk(tree.nodes[i].left, depth + 1);
    pos.set(i, [rank++, depth]);
    walk(tree.nodes[i].right, depth + 1);
  };
  walk(tree.root, 0);
  return pos;
}

export type TreeOrder = "preorder" | "inorder" | "postorder" | "levelorder";
export type GraphOrder = "dfs" | "bfs" | "dfs-stack";

export interface Step {
  /** Node being processed in this step. */
  current: number;
  /** Nodes already output, in order. */
  output: number[];
  /** Call stack / stack / queue contents, bottom/front first. */
  frontier: number[];
  /** Edge just used to reach `current`, if any. */
  edge?: [number, number];
  note: string;
}

export function treeSteps(tree: Tree, kind: TreeOrder): Step[] {
  const steps: Step[] = [];
  const out: number[] = [];
  const L = (i: number) => tree.nodes[i].label;
  if (tree.root === null) return steps;
  if (kind === "levelorder") {
    const q = [tree.root];
    steps.push({
      current: tree.root,
      output: [],
      frontier: [...q],
      note: `Enqueue the root ${L(tree.root)}.`,
    });
    while (q.length) {
      const i = q.shift() as number;
      out.push(i);
      const kids = [tree.nodes[i].left, tree.nodes[i].right].filter(
        (c): c is number => c !== null
      );
      q.push(...kids);
      steps.push({
        current: i,
        output: [...out],
        frontier: [...q],
        note:
          `Dequeue ${L(i)} and visit it.` +
          (kids.length
            ? ` Enqueue its children ${kids.map(L).join(", ")}.`
            : " It has no children."),
      });
    }
    return steps;
  }
  const stack: number[] = [];
  const walk = (i: number | null, parent: number | null) => {
    if (i === null) return;
    stack.push(i);
    const edge: [number, number] | undefined =
      parent === null ? undefined : [parent, i];
    const visit = (why: string) => {
      out.push(i);
      steps.push({
        current: i,
        output: [...out],
        frontier: [...stack],
        edge,
        note: `Visit ${L(i)} ${why}.`,
      });
    };
    steps.push({
      current: i,
      output: [...out],
      frontier: [...stack],
      edge,
      note: `Call on ${L(i)}.`,
    });
    if (kind === "preorder") visit("before its subtrees (Root, Left, Right)");
    walk(tree.nodes[i].left, i);
    if (kind === "inorder")
      visit("after its left subtree is done (Left, Root, Right)");
    walk(tree.nodes[i].right, i);
    if (kind === "postorder")
      visit("after both subtrees are done (Left, Right, Root)");
    stack.pop();
  };
  walk(tree.root, null);
  return steps;
}

export function graphSteps(g: Graph, kind: GraphOrder, start = 0): Step[] {
  const steps: Step[] = [];
  const out: number[] = [];
  const seen = new Array(g.labels.length).fill(false);
  const L = (i: number) => g.labels[i];
  if (kind === "bfs") {
    const q = [start];
    seen[start] = true;
    steps.push({
      current: start,
      output: [],
      frontier: [...q],
      note: `Mark ${L(start)} visited and enqueue it.`,
    });
    const from = new Map<number, number>();
    while (q.length) {
      const u = q.shift() as number;
      out.push(u);
      const added = g.adj[u].filter(v => !seen[v]);
      for (const v of added) {
        seen[v] = true;
        from.set(v, u);
        q.push(v);
      }
      const p = from.get(u);
      steps.push({
        current: u,
        output: [...out],
        frontier: [...q],
        edge: p === undefined ? undefined : [p, u],
        note:
          `Dequeue ${L(u)}.` +
          (added.length
            ? ` Mark and enqueue unvisited neighbours ${added.map(L).join(", ")}.`
            : " No unvisited neighbours."),
      });
    }
    return steps;
  }
  if (kind === "dfs-stack") {
    // Mark on pop; push neighbours in reverse so the smallest is explored first,
    // which reproduces the recursive order.
    const st: { v: number; p: number | null }[] = [{ v: start, p: null }];
    steps.push({
      current: start,
      output: [],
      frontier: [start],
      note: `Push ${L(start)}.`,
    });
    while (st.length) {
      const { v: u, p } = st.pop() as { v: number; p: number | null };
      if (seen[u]) {
        steps.push({
          current: u,
          output: [...out],
          frontier: st.map(s => s.v),
          note: `Pop ${L(u)}: already visited, skip it.`,
        });
        continue;
      }
      seen[u] = true;
      out.push(u);
      const pushed = [...g.adj[u]].reverse().filter(v => !seen[v]);
      for (const v of pushed) st.push({ v, p: u });
      steps.push({
        current: u,
        output: [...out],
        frontier: st.map(s => s.v),
        edge: p === null ? undefined : [p, u],
        note:
          `Pop ${L(u)} and visit it.` +
          (pushed.length
            ? ` Push unvisited neighbours ${pushed.map(L).join(", ")}.`
            : ""),
      });
    }
    return steps;
  }
  const stack: number[] = [];
  const dfs = (u: number, p: number | null) => {
    seen[u] = true;
    stack.push(u);
    out.push(u);
    steps.push({
      current: u,
      output: [...out],
      frontier: [...stack],
      edge: p === null ? undefined : [p, u],
      note: `Visit ${L(u)} and mark it.`,
    });
    for (const v of g.adj[u]) if (!seen[v]) dfs(v, u);
    stack.pop();
    if (p !== null)
      steps.push({
        current: p,
        output: [...out],
        frontier: [...stack],
        note: `${L(u)} has no unvisited neighbours left: backtrack to ${L(p)}.`,
      });
  };
  dfs(start, null);
  return steps;
}

export function order(tree: Tree, kind: TreeOrder): number[] {
  return treeSteps(tree, kind).at(-1)?.output ?? [];
}
export const labelsOf = (tree: Tree, ids: number[]) =>
  ids.map(i => tree.nodes[i].label);

/** Undirected graph from an edge list; neighbours sorted ascending by index. */
export function graphFromEdges(
  labels: string[],
  edges: [number, number][],
  pos: [number, number][]
): Graph {
  const adj: number[][] = labels.map(() => []);
  for (const [a, b] of edges) {
    adj[a].push(b);
    adj[b].push(a);
  }
  adj.forEach(list => list.sort((x, y) => x - y));
  return { labels, adj, pos };
}

// Shared example data so every article and diagram use identical structures.
export const EXAMPLE_TREE = () =>
  fromLevelOrder([1, 2, 3, 4, 5, null, 6, null, null, 7]);
export const EXAMPLE_BST = () =>
  bstFromInsertions([50, 30, 70, 20, 40, 60, 80, 65]);
export const EXAMPLE_GRAPH = () =>
  graphFromEdges(
    ["0", "1", "2", "3", "4", "5", "6"],
    [
      [0, 1],
      [0, 2],
      [1, 3],
      [1, 4],
      [2, 4],
      [2, 5],
      [4, 6],
      [5, 6],
    ],
    [
      [3, 0],
      [1.5, 1],
      [4.5, 1],
      [0.5, 2],
      [3, 2],
      [5.5, 2],
      [4.25, 3],
    ]
  );
