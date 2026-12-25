import { test } from "node:test";
import assert from "node:assert/strict";
import {
  parseGraph,
  runGraph,
  type GraphAlgo,
  type WGraph,
} from "./graphAlgo.ts";
import { EXAMPLE_GRAPH, graphSteps } from "./traversal.ts";

const parse = (s: string, directed = false, weighted = false) => {
  const g = parseGraph(s, directed, weighted);
  assert.equal(typeof g, "object", String(g));
  return g as WGraph;
};
const last = (g: WGraph, a: GraphAlgo, s = 0, t = g.n - 1) =>
  runGraph(g, a, s, t).at(-1)!;

// Deterministic random graphs, compared with brute force.
function* graphs(directed: boolean, weighted: boolean) {
  let seed = 11;
  const rnd = () => (seed = (seed * 1103515245 + 12345) % 2 ** 31) / 2 ** 31;
  for (let k = 0; k < 300; k++) {
    const n = 1 + Math.floor(rnd() * 7);
    const p = rnd();
    const edges: [number, number, number][] = [];
    for (let u = 0; u < n; u++)
      for (let v = directed ? 0 : u + 1; v < n; v++)
        if (u !== v && rnd() < p * 0.7)
          edges.push([u, v, weighted ? Math.floor(rnd() * 9) : 1]);
    yield { n, directed, weighted, letters: false, edges } as WGraph;
  }
}
function floyd(g: WGraph) {
  const d = Array.from({ length: g.n }, (_, i) =>
    Array.from({ length: g.n }, (_, j) => (i === j ? 0 : Infinity))
  );
  for (const [u, v, w] of g.edges) {
    d[u][v] = Math.min(d[u][v], w);
    if (!g.directed) d[v][u] = Math.min(d[v][u], w);
  }
  for (let k = 0; k < g.n; k++)
    for (let i = 0; i < g.n; i++)
      for (let j = 0; j < g.n; j++)
        d[i][j] = Math.min(d[i][j], d[i][k] + d[k][j]);
  return d;
}

test("BFS and DFS agree with the traversal engine used by older articles", () => {
  const g = parse("0-1, 0-2, 1-3, 1-4, 2-4, 2-5, 4-6, 5-6");
  assert.deepEqual(
    last(g, "bfs").done,
    graphSteps(EXAMPLE_GRAPH(), "bfs").at(-1)?.output
  );
  assert.match(last(g, "dfs").note, /0 1 3 4 2 5 6/);
});

test("BFS path and Dijkstra distances match Floyd-Warshall", () => {
  for (const directed of [false, true]) {
    for (const g of graphs(directed, false)) {
      const d = floyd(g)[0][g.n - 1];
      const s = last(g, "path");
      if (d === Infinity) assert.match(s.note, /no path/);
      else assert.equal(s.used.length, d);
    }
    for (const g of graphs(directed, true))
      assert.deepEqual(
        last(g, "dijkstra").badges,
        floyd(g)[0].map(x => (x === Infinity ? "∞" : String(x)))
      );
  }
});

test("components, undirected cycle, Kruskal and Prim", () => {
  for (const g of graphs(false, true)) {
    const reach = floyd(g).map(r => r.map(x => x < Infinity));
    const comps = new Set(reach.map(r => r.join())).size;
    assert.match(
      last(g, "components").note,
      new RegExp(`has ${comps} connected`)
    );
    // A forest has exactly n - components edges; any extra edge makes a cycle.
    const cyclic = g.edges.length > g.n - comps;
    const c = last(g, "cycle");
    assert.equal(/Cycle found/.test(c.note), cyclic);
    if (cyclic) assert.ok(c.used.length >= 3);
    const weight = (e: number[]) => e.reduce((s, i) => s + g.edges[i][2], 0);
    const k = last(g, "kruskal").used;
    assert.equal(k.length, g.n - comps);
    if (comps === 1) assert.equal(weight(last(g, "prim").used), weight(k));
  }
});

test("topological order and directed cycle detection agree", () => {
  for (const g of graphs(true, false)) {
    const reach = floyd(g);
    const cyclic = g.edges.some(([u, v]) => reach[v][u] < Infinity);
    assert.equal(/Cycle found/.test(last(g, "cycle").note), cyclic);
    const order = last(g, "topo").done;
    assert.equal(order.length === g.n, !cyclic);
    if (!cyclic)
      for (const [u, v] of g.edges)
        assert.ok(order.indexOf(u) < order.indexOf(v));
  }
});

test("degree sums and representations", () => {
  const g = parse("A-B, A-D, B-C, B-E, C-E, D-E, E-F");
  assert.deepEqual(last(g, "degree").badges, [
    "deg 2",
    "deg 3",
    "deg 2",
    "deg 2",
    "deg 4",
    "deg 1",
  ]);
  const m = last(g, "matrix").table!.rows;
  assert.equal(m.flat().filter(x => x === "1").length, 14);
  assert.equal(last(g, "list").table!.rows[4][1], "B → C → D → F");
});

test("parser accepts the documented forms and rejects the rest", () => {
  assert.deepEqual(parse("0 1 4; 1->2:7", true, true).edges, [
    [0, 1, 4],
    [1, 2, 7],
  ]);
  assert.equal(parse("0-1, 5").n, 6);
  assert.equal(parse("a-b").letters, true);
  for (const mixed of ["0-1, A-B", "0-1, C", "A-B, 3"])
    assert.match(String(parseGraph(mixed, false, false)), /not both/);
  for (const [s, w] of [
    ["", false],
    ["0-0", false],
    ["0-1, 1-0", false],
    ["0-A", false],
    ["0-10", false],
    ["0-1:3", false],
    ["0-1", true],
    ["0-1:-3", true],
    ["hello", false],
  ] as [string, boolean][])
    assert.equal(typeof parseGraph(s, false, w), "string", s);
});
