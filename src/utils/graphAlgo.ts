// Graph algorithm engine shared by the interactive GraphLab and the static
// diagram generator (scripts/tree-diagrams.ts). Each function runs the real
// algorithm and records a snapshot per decision, so pictures never drift from it.
// Neighbours are always visited in increasing order.

export interface WGraph {
  n: number;
  directed: boolean;
  weighted: boolean;
  /** Show vertices as A, B, C… instead of 0, 1, 2… */
  letters: boolean;
  /** [from, to, weight]; weight is 1 when unweighted. */
  edges: [number, number, number][];
}

export interface GraphStep {
  note: string;
  current?: number;
  /** Index of the edge being examined. */
  edge?: number;
  /** Finished vertices. */
  done: number[];
  /** Discovered but unfinished vertices (queue, stack or priority queue). */
  waiting: number[];
  /** Edges kept by the algorithm: traversal tree, path, cycle or MST. */
  used: number[];
  /** Edges rejected by the algorithm. */
  dropped: number[];
  /** Small label above each vertex: distance, degree, colour… */
  badges: string[];
  /** Named data structures, e.g. ["Queue", "[1, 2]"]. */
  state: [string, string][];
  table?: { head: string[]; rows: string[][]; hot: [number, number][] };
}

export type GraphAlgo =
  | "bfs"
  | "dfs"
  | "path"
  | "components"
  | "cycle"
  | "topo"
  | "dijkstra"
  | "kruskal"
  | "prim"
  | "degree"
  | "matrix"
  | "list";

export const MAX_VERTICES = 10;
export const MAX_EDGES = 20;

export const nameOf = (g: WGraph, i: number) =>
  g.letters ? String.fromCharCode(65 + i) : String(i);

const vertexId = (s: string) =>
  /^\d+$/.test(s) ? Number(s) : s.toUpperCase().charCodeAt(0) - 65;

/** Vertex typed by a reader ("3" or "D"), or an error message. */
export function parseVertex(g: WGraph, raw: string): number | string {
  const s = raw.trim();
  const ok = g.letters ? /^[A-Za-z]$/.test(s) : /^\d+$/.test(s);
  return ok && vertexId(s) < g.n
    ? vertexId(s)
    : `Vertex must be between ${nameOf(g, 0)} and ${nameOf(g, g.n - 1)}.`;
}

/**
 * "0-1, 1-2" / "A->B" / "0 1 4" / "0-1:4"; a lone vertex ("7") adds it with no
 * edge. Returns an error message for anything this demo cannot draw.
 */
export function parseGraph(
  text: string,
  directed: boolean,
  weighted: boolean
): WGraph | string {
  const letters = /^\s*[A-Za-z]/.test(text);
  const parts = text
    .split(/[,;\n]+/)
    .map(s => s.trim())
    .filter(Boolean);
  if (parts.length === 0) return "Enter at least one edge.";
  const edges: [number, number, number][] = [];
  const seen = new Set<string>();
  const names: string[] = [];
  for (const p of parts) {
    const m = p.match(
      /^([A-Za-z]|\d+)(?:(?:\s*(?:->|→|-|–)\s*|\s+)([A-Za-z]|\d+)(?:(?:\s*:\s*|\s+)(\d+))?)?$/
    );
    if (!m)
      return `"${p}" is not an edge. Write ${weighted ? "0-1:4 (weights are whole numbers, 0 or more)" : "0-1"}.`;
    const [, a, b, w] = m;
    if ([a, b].some(s => s !== undefined && /[A-Za-z]/.test(s) !== letters))
      return "Use either numbers or letters for vertices, not both.";
    names.push(a);
    if (b === undefined) continue;
    names.push(b);
    if (weighted && w === undefined)
      return `Edge "${p}" needs a weight, for example ${a}-${b}:4.`;
    if (!weighted && w !== undefined)
      return `This graph is unweighted, so write "${a}-${b}" without a weight.`;
    if (Number(w ?? 1) > 999) return "Keep weights at 999 or less.";
    const [u, v] = [vertexId(a), vertexId(b)];
    if (u === v) return `"${p}" is a self-loop; this demo uses simple graphs.`;
    const key = directed || u < v ? `${u}-${v}` : `${v}-${u}`;
    if (seen.has(key)) return `Edge "${p}" appears twice.`;
    seen.add(key);
    edges.push([u, v, Number(w ?? 1)]);
  }
  const n = Math.max(...names.map(vertexId)) + 1;
  if (n > MAX_VERTICES)
    return `Use at most ${MAX_VERTICES} vertices (${letters ? "A to J" : "0 to 9"}) so the drawing stays readable.`;
  if (edges.length > MAX_EDGES) return `Use at most ${MAX_EDGES} edges.`;
  return { n, directed, weighted, letters, edges };
}

export interface Arc {
  v: number;
  w: number;
  e: number;
}
export function adjacency(g: WGraph): Arc[][] {
  const adj: Arc[][] = Array.from({ length: g.n }, () => []);
  g.edges.forEach(([u, v, w], e) => {
    adj[u].push({ v, w, e });
    if (!g.directed) adj[v].push({ v: u, w, e });
  });
  adj.forEach(list => list.sort((a, b) => a.v - b.v));
  return adj;
}

/** Follow parent links from v back to the source; returns the edges walked. */
const chain = (from: ({ p: number; e: number } | null)[], v: number) => {
  const vertices = [v];
  const edges: number[] = [];
  for (let x = from[v]; x; x = from[x.p]) {
    vertices.unshift(x.p);
    edges.unshift(x.e);
  }
  return { vertices, edges };
};

export function runGraph(
  g: WGraph,
  algo: GraphAlgo,
  start = 0,
  target = g.n - 1
): GraphStep[] {
  const steps: GraphStep[] = [];
  const adj = adjacency(g);
  const L = (i: number) => nameOf(g, i);
  const list = (xs: number[]) => `[${xs.map(L).join(", ")}]`;
  const all = Array.from({ length: g.n }, (_, i) => i);
  const arrow = g.directed ? "→" : "–";
  const E = (e: number) =>
    `${L(g.edges[e][0])}${arrow}${L(g.edges[e][1])}${g.weighted ? ` (${g.edges[e][2]})` : ""}`;

  // Mutable picture state; rec() snapshots it.
  const done: number[] = [];
  const used: number[] = [];
  const dropped: number[] = [];
  let waiting: number[] = [];
  let badges: string[] = all.map(() => "");
  let state: () => [string, string][] = () => [];
  const rec = (
    note: string,
    at: { current?: number; edge?: number; table?: GraphStep["table"] } = {}
  ) =>
    steps.push({
      note,
      ...at,
      done: [...done],
      waiting: [...waiting],
      used: [...used],
      dropped: [...dropped],
      badges: [...badges],
      state: state(),
    });

  if (algo === "bfs" || algo === "path") {
    const dist: number[] = all.map(() => -1);
    const from: ({ p: number; e: number } | null)[] = all.map(() => null);
    const q = [start];
    const sync = () => {
      waiting = [...q];
      badges = dist.map(d => (d < 0 ? "" : `d=${d}`));
    };
    state = () => [
      ["Queue (front → back)", list(q)],
      ["Visited order", list(done)],
    ];
    dist[start] = 0;
    sync();
    rec(`Mark ${L(start)} visited with distance 0 and enqueue it.`, {
      current: start,
    });
    let found = algo === "path" && start === target;
    while (q.length && !found) {
      const u = q.shift() as number;
      done.push(u);
      sync();
      rec(`Dequeue ${L(u)}. Check its neighbours.`, { current: u });
      for (const { v, e } of adj[u]) {
        if (dist[v] >= 0) {
          rec(`${L(v)} is already visited, so skip it.`, {
            current: u,
            edge: e,
          });
          continue;
        }
        dist[v] = dist[u] + 1;
        from[v] = { p: u, e };
        q.push(v);
        used.push(e);
        sync();
        rec(
          `${L(v)} is new: distance ${dist[u]} + 1 = ${dist[v]}, parent ${L(u)}. Mark it and enqueue it.`,
          { current: u, edge: e }
        );
        if (algo === "path" && v === target) {
          found = true;
          break;
        }
      }
    }
    if (algo === "bfs") {
      const missed = all.filter(i => dist[i] < 0);
      rec(
        `The queue is empty, so BFS is finished: ${done.map(L).join(" ")}.` +
          (missed.length
            ? ` ${missed.map(L).join(", ")} cannot be reached from ${L(start)}.`
            : "")
      );
      return steps;
    }
    if (!found) {
      rec(`The queue is empty and ${L(target)} was never reached: no path.`);
      return steps;
    }
    // Walk the parent links backwards from the target.
    const full = chain(from, target);
    used.length = 0;
    const back = [target];
    state = () => [["Path read backwards", back.map(L).join(" ← ")]];
    rec(
      `${L(target)} is reached. Now follow parent links back to the source.`,
      {
        current: target,
      }
    );
    for (let i = full.edges.length - 1; i >= 0; i--) {
      used.push(full.edges[i]);
      back.push(full.vertices[i]);
      rec(`parent[${L(full.vertices[i + 1])}] = ${L(full.vertices[i])}.`, {
        current: full.vertices[i],
        edge: full.edges[i],
      });
    }
    state = () => [
      ["Shortest path", full.vertices.map(L).join(" → ")],
      ["Length", `${full.edges.length} edges`],
    ];
    rec(
      `Reverse it: ${full.vertices.map(L).join(" → ")}, ${full.edges.length} edge${full.edges.length === 1 ? "" : "s"}.`
    );
    return steps;
  }

  if (algo === "dfs" || algo === "components") {
    const seen = all.map(() => false);
    const stack: number[] = [];
    const order: number[] = [];
    let comp = 0;
    state = () => [
      ["Call stack (bottom → top)", list(stack)],
      ["Visited order", list(order)],
      ...(algo === "components"
        ? ([["Components so far", String(comp)]] as [string, string][])
        : []),
    ];
    const visit = (u: number, e: number | undefined) => {
      seen[u] = true;
      stack.push(u);
      order.push(u);
      waiting = [...stack];
      badges[u] = algo === "components" ? `C${comp}` : `#${order.length}`;
      if (e !== undefined) used.push(e);
      rec(`Visit ${L(u)} and mark it.`, { current: u, edge: e });
      for (const arc of adj[u]) {
        if (!seen[arc.v]) visit(arc.v, arc.e);
        else if (arc.e !== e)
          rec(`From ${L(u)}: ${L(arc.v)} is already visited, so skip it.`, {
            current: u,
            edge: arc.e,
          });
      }
      stack.pop();
      waiting = [...stack];
      done.push(u);
      const p = stack.at(-1);
      rec(
        p === undefined
          ? `${L(u)} has no unvisited neighbours left and the stack is empty.`
          : `${L(u)} is finished. Backtrack to ${L(p)}.`,
        { current: p }
      );
    };
    if (algo === "dfs") {
      visit(start, undefined);
      const missed = all.filter(i => !seen[i]);
      rec(
        `DFS is finished: ${order.map(L).join(" ")}.` +
          (missed.length
            ? ` ${missed.map(L).join(", ")} cannot be reached from ${L(start)}.`
            : "")
      );
      return steps;
    }
    for (const u of all) {
      if (seen[u]) continue;
      comp++;
      rec(`${L(u)} is unvisited, so it starts component ${comp}.`, {
        current: u,
      });
      visit(u, undefined);
    }
    rec(
      `Every vertex is visited. The graph has ${comp} connected component${comp === 1 ? "" : "s"}.`
    );
    return steps;
  }

  if (algo === "cycle") {
    const color = all.map(() => 0);
    const from: ({ p: number; e: number } | null)[] = all.map(() => null);
    const stack: number[] = [];
    state = () => [["Current DFS path", list(stack)]];
    const paint = () => {
      waiting = [...stack];
      badges = color.map(c =>
        g.directed ? ["white", "gray", "black"][c] : ["", "visited", "done"][c]
      );
    };
    paint();
    const dfs = (u: number, via: number | undefined): boolean => {
      color[u] = 1;
      stack.push(u);
      paint();
      if (via !== undefined) used.push(via);
      rec(
        g.directed
          ? `Visit ${L(u)} and colour it gray: it is on the current path.`
          : `Visit ${L(u)}${via === undefined ? " (no parent)" : `, parent ${L(from[u]!.p)}`}.`,
        { current: u, edge: via }
      );
      for (const { v, e } of adj[u]) {
        if (!g.directed && e === via) {
          rec(`${L(v)} is the parent of ${L(u)}: ignore this edge.`, {
            current: u,
            edge: e,
          });
          continue;
        }
        if (color[v] === 0) {
          from[v] = { p: u, e };
          if (dfs(v, e)) return true;
          continue;
        }
        if (g.directed && color[v] === 2) {
          rec(`${L(v)} is black (finished), so ${E(e)} closes no cycle.`, {
            current: u,
            edge: e,
          });
          continue;
        }
        // Undirected: any visited non-parent. Directed: a gray vertex.
        const i = stack.indexOf(v);
        const loop = stack.slice(i);
        used.length = 0;
        for (let x = u; x !== v; x = from[x]!.p) used.push(from[x]!.e);
        used.push(e);
        rec(
          `${L(v)} is ${g.directed ? "gray, so this is a back edge" : `visited and is not the parent of ${L(u)}`}. Cycle found: ${[...loop, v].map(L).join(` ${arrow} `)}.`,
          { current: u, edge: e }
        );
        return true;
      }
      color[u] = 2;
      stack.pop();
      done.push(u);
      paint();
      rec(
        `${L(u)} is finished${g.directed ? ": colour it black" : ""}. No cycle through it.`,
        { current: stack.at(-1) }
      );
      return false;
    };
    for (const u of all) if (color[u] === 0 && dfs(u, undefined)) return steps;
    rec(
      `Every vertex is finished without ${g.directed ? "a back edge" : "a visited non-parent neighbour"}: the graph has no cycle.`
    );
    return steps;
  }

  if (algo === "topo") {
    const indeg = all.map(() => 0);
    g.edges.forEach(([, v]) => indeg[v]++);
    const q = all.filter(i => indeg[i] === 0);
    const sync = () => {
      waiting = [...q];
      badges = indeg.map(d => `in ${d}`);
    };
    state = () => [
      ["Queue (in-degree 0)", list(q)],
      ["Topological order", list(done)],
    ];
    sync();
    rec(
      q.length
        ? `Count in-degrees. ${q.map(L).join(", ")} ${q.length === 1 ? "has" : "have"} in-degree 0, so enqueue ${q.length === 1 ? "it" : "them"}.`
        : "Count in-degrees. No vertex has in-degree 0."
    );
    while (q.length) {
      const u = q.shift() as number;
      done.push(u);
      sync();
      rec(`Dequeue ${L(u)} and append it to the order.`, { current: u });
      for (const { v, e } of adj[u]) {
        indeg[v]--;
        used.push(e);
        if (indeg[v] === 0) q.push(v);
        sync();
        rec(
          `Remove edge ${E(e)}: in-degree of ${L(v)} drops to ${indeg[v]}${indeg[v] === 0 ? ", so enqueue it" : ""}.`,
          { current: u, edge: e }
        );
      }
    }
    rec(
      done.length === g.n
        ? `All ${g.n} vertices are placed: ${done.map(L).join(" → ")}.`
        : `Only ${done.length} of ${g.n} vertices were placed. The rest still wait on each other, so the graph has a cycle and no topological order.`
    );
    return steps;
  }

  if (algo === "dijkstra") {
    const dist = all.map(() => Infinity);
    const from: ({ p: number; e: number } | null)[] = all.map(() => null);
    let pq: [number, number][] = [[0, start]];
    const sync = () => {
      pq.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
      waiting = pq.map(p => p[1]);
      badges = dist.map(d => (d === Infinity ? "∞" : String(d)));
      used.length = 0;
      from.forEach(f => f && used.push(f.e));
    };
    state = () => [
      [
        "Priority queue (distance, vertex)",
        `[${pq.map(([d, v]) => `(${d}, ${L(v)})`).join(", ")}]`,
      ],
      ["Finalised", list(done)],
    ];
    dist[start] = 0;
    sync();
    rec(`Set dist[${L(start)}] = 0, every other distance to ∞.`, {
      current: start,
    });
    while (pq.length) {
      const [d, u] = pq.shift() as [number, number];
      sync();
      if (d > dist[u]) {
        rec(
          `Pop (${d}, ${L(u)}): stale, because dist[${L(u)}] is already ${dist[u]}. Skip it.`,
          { current: u }
        );
        continue;
      }
      done.push(u);
      rec(
        `Pop (${d}, ${L(u)}): the smallest entry, so ${d} is final for ${L(u)}.`,
        {
          current: u,
        }
      );
      for (const { v, w, e } of adj[u]) {
        if (done.includes(v)) continue;
        const nd = d + w;
        const old = dist[v] === Infinity ? "∞" : String(dist[v]);
        if (nd < dist[v]) {
          dist[v] = nd;
          from[v] = { p: u, e };
          pq = [...pq, [nd, v]];
          sync();
          rec(
            `Relax ${L(u)}→${L(v)}: ${d} + ${w} = ${nd} < ${old}. Update and push.`,
            {
              current: u,
              edge: e,
            }
          );
        } else
          rec(
            `Relax ${L(u)}→${L(v)}: ${d} + ${w} = ${nd} is not below ${old}. No change.`,
            {
              current: u,
              edge: e,
            }
          );
      }
    }
    if (dist[target] !== Infinity && target !== start) {
      const { vertices, edges } = chain(from, target);
      used.length = 0;
      used.push(...edges);
      rec(
        `The queue is empty. Shortest path ${L(start)} to ${L(target)}: ${vertices.map(L).join(" → ")}, total ${dist[target]}.`
      );
    } else
      rec(
        target === start
          ? "The queue is empty, so every distance is final."
          : `The queue is empty and ${L(target)} still has distance ∞: it is unreachable.`
      );
    return steps;
  }

  if (algo === "kruskal") {
    const root = [...all];
    const find = (x: number): number => (root[x] === x ? x : find(root[x]));
    const order = g.edges
      .map((_, e) => e)
      .sort((a, b) => g.edges[a][2] - g.edges[b][2] || a - b);
    let total = 0;
    let next = 0;
    const sync = () => {
      badges = all.map(i => `set ${L(find(i))}`);
    };
    state = () => [
      ["Edges left (sorted)", order.slice(next).map(E).join(", ") || "none"],
      ["MST weight", String(total)],
    ];
    sync();
    rec("Sort all edges by weight. Every vertex starts in its own set.");
    for (const e of order) {
      if (used.length === g.n - 1) break;
      const [u, v, w] = g.edges[e];
      next++;
      const [a, b] = [find(u), find(v)];
      if (a === b) {
        dropped.push(e);
        rec(
          `${E(e)}: both ends are in set ${L(a)}, so it would close a cycle. Reject.`,
          {
            edge: e,
          }
        );
        continue;
      }
      root[Math.max(a, b)] = Math.min(a, b);
      used.push(e);
      total += w;
      [u, v].forEach(x => !done.includes(x) && done.push(x));
      sync();
      rec(
        `${E(e)}: the ends are in different sets. Accept it and merge the sets.`,
        {
          edge: e,
        }
      );
    }
    rec(
      used.length === g.n - 1
        ? `${used.length} edges connect all ${g.n} vertices. MST weight = ${total}.`
        : `Only ${used.length} edges could be accepted, so the graph is disconnected: this is a minimum spanning forest of weight ${total}.`
    );
    return steps;
  }

  if (algo === "prim") {
    let pq: { w: number; v: number; e?: number }[] = [{ w: 0, v: start }];
    let total = 0;
    const sync = () => {
      pq.sort((a, b) => a.w - b.w || a.v - b.v);
      waiting = pq.map(p => p.v);
    };
    state = () => [
      [
        "Priority queue (weight, vertex)",
        `[${pq.map(p => `(${p.w}, ${L(p.v)})`).join(", ")}]`,
      ],
      ["In the tree", list(done)],
      ["MST weight", String(total)],
    ];
    sync();
    rec(`Start from ${L(start)}: push (0, ${L(start)}).`, { current: start });
    while (pq.length) {
      const { w, v: u, e } = pq.shift() as (typeof pq)[number];
      sync();
      if (done.includes(u)) {
        rec(`Pop (${w}, ${L(u)}): ${L(u)} is already in the tree. Skip it.`, {
          current: u,
          edge: e,
        });
        continue;
      }
      done.push(u);
      total += w;
      if (e !== undefined) used.push(e);
      const added = adj[u].filter(a => !done.includes(a.v));
      pq = [...pq, ...added];
      sync();
      rec(
        `Pop (${w}, ${L(u)}): cheapest edge leaving the tree. Add ${L(u)}.` +
          (added.length
            ? ` Push ${added.map(a => `(${a.w}, ${L(a.v)})`).join(", ")}.`
            : ""),
        { current: u, edge: e }
      );
    }
    rec(
      done.length === g.n
        ? `All ${g.n} vertices are in the tree. MST weight = ${total}.`
        : `Only ${done.length} of ${g.n} vertices are reachable, so no spanning tree exists.`
    );
    return steps;
  }

  if (algo === "degree") {
    const inD = all.map(() => 0);
    const outD = all.map(() => 0);
    const sum = (xs: number[]) => xs.reduce((a, b) => a + b, 0);
    const sync = () => {
      badges = all.map(i =>
        g.directed ? `in ${inD[i]} / out ${outD[i]}` : `deg ${outD[i]}`
      );
    };
    state = () =>
      g.directed
        ? [
            ["Sum of in-degrees", String(sum(inD))],
            ["Sum of out-degrees", String(sum(outD))],
          ]
        : [["Sum of degrees", String(sum(outD))]];
    sync();
    rec("Start with every degree at 0, then read the edges one at a time.");
    g.edges.forEach(([u, v], e) => {
      outD[u]++;
      if (g.directed) inD[v]++;
      else outD[v]++;
      sync();
      rec(
        g.directed
          ? `${E(e)}: out-degree of ${L(u)} + 1, in-degree of ${L(v)} + 1.`
          : `${E(e)}: degree of ${L(u)} + 1 and degree of ${L(v)} + 1.`,
        { edge: e }
      );
    });
    rec(
      g.directed
        ? `Check: sum of in-degrees = sum of out-degrees = E = ${g.edges.length}.`
        : `Check: sum of degrees = 2E = 2 × ${g.edges.length} = ${sum(outD)}.`
    );
    return steps;
  }

  // Representations: fill the matrix or the lists edge by edge.
  const cells = all.map(() => all.map(() => "0"));
  const lists: string[][] = all.map(() => []);
  const cellText = (v: number, w: number) =>
    L(v) + (g.weighted ? `(${w})` : "");
  const table = (hot: [number, number][]): GraphStep["table"] =>
    algo === "matrix"
      ? {
          head: ["", ...all.map(L)],
          rows: cells.map((r, i) => [L(i), ...r]),
          hot: hot.map(([r, c]) => [r, c + 1]),
        }
      : {
          head: ["Vertex", "Neighbours"],
          rows: lists.map((l, i) => [L(i), l.join(" → ") || "(empty)"]),
          hot: hot.map(([r]) => [r, 1]),
        };
  rec(
    algo === "matrix"
      ? `Create a ${g.n} × ${g.n} table of zeros: one row and one column per vertex.`
      : `Create ${g.n} empty lists, one per vertex.`,
    { table: table([]) }
  );
  g.edges.forEach(([u, v, w], e) => {
    cells[u][v] = String(g.weighted ? w : 1);
    lists[u].push(cellText(v, w));
    const hot: [number, number][] = [[u, v]];
    if (!g.directed) {
      cells[v][u] = cells[u][v];
      lists[v].push(cellText(u, w));
      hot.push([v, u]);
    }
    const one =
      algo === "matrix"
        ? `set M[${L(u)}][${L(v)}] = ${cells[u][v]}`
        : `append ${L(v)} to the list of ${L(u)}`;
    const two =
      algo === "matrix"
        ? `M[${L(v)}][${L(u)}] = ${cells[u][v]}`
        : `append ${L(u)} to the list of ${L(v)}`;
    rec(
      `Edge ${E(e)}: ${one}${g.directed ? ". It is directed, so nothing else changes." : ` and ${two}, because the edge works both ways.`}`,
      { edge: e, table: table(hot) }
    );
  });
  rec(
    algo === "matrix"
      ? `Done. The matrix uses V² = ${g.n * g.n} cells${g.directed ? "." : " and is symmetric."}`
      : `Done. The lists hold ${g.directed ? "E" : "2E"} = ${g.edges.length * (g.directed ? 1 : 2)} entries.`,
    { table: table([]) }
  );
  return steps;
}
