// Generates the tree/BST/graph article diagrams as static SVGs:
//   node scripts/tree-diagrams.ts
// Every structure and order comes from src/utils/traversal.ts, and the asserts
// below stop the script if a diagram would disagree with the article text.
import { mkdirSync, writeFileSync } from "node:fs";
import assert from "node:assert/strict";
import {
  bstDelete,
  bstFromInsertions,
  bstSearchPath,
  EXAMPLE_BST,
  EXAMPLE_GRAPH,
  EXAMPLE_TREE,
  fromLevelOrder,
  graphSteps,
  labelsOf,
  layoutTree,
  order,
  reachable,
  type Graph,
  type Tree,
  type TreeOrder,
} from "../src/utils/traversal.ts";
import { bfsSteps, deepestPath, depths, dfsSteps, heights, recursionSteps, treeHeight } from "../src/utils/treeDepth.ts";
import { buildSteps, extractSteps, finalArray, insertSteps, leftOf, parentOf, rightOf, sortSteps, violation, type HeapStep } from "../src/utils/heap.ts";
import { nameOf, parseGraph, runGraph, type GraphAlgo, type WGraph } from "../src/utils/graphAlgo.ts";
import * as GX from "../src/utils/graphExamples.ts";

const C = {
  ink: "#1a1a1a",
  muted: "#6b7280",
  edge: "#9ca3af",
  accent: "#16a34a",
  accentDark: "#15803d",
  soft: "#dcfce7",
  red: "#dc2626",
  redSoft: "#fee2e2",
  paper: "#fffdf7",
};
const FONT = "Inter, ui-sans-serif, system-ui, -apple-system, Segoe UI, sans-serif";
const HAND = "'Segoe Print', 'Chalkboard SE', 'Comic Sans MS', cursive";
const R = 19;

type Style = "normal" | "current" | "visited" | "faded" | "removed" | "new";
interface SNode {
  x: number;
  y: number;
  label: string;
  style?: Style;
  badge?: string;
}
interface SEdge {
  a: [number, number];
  b: [number, number];
  style?: "normal" | "path" | "faded" | "removed";
}
interface Panel {
  w: number;
  h: number;
  body: string;
  caption?: string;
}

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const text = (x: number, y: number, s: string, o: { size?: number; fill?: string; weight?: number; anchor?: string; italic?: boolean } = {}) =>
  `<text x="${x}" y="${y}" font-size="${o.size ?? 14}" fill="${o.fill ?? C.ink}" font-weight="${o.weight ?? 400}" text-anchor="${o.anchor ?? "middle"}"${o.italic ? ' font-style="italic"' : ""}>${esc(s)}</text>`;

function scene(nodes: SNode[], edges: SEdge[], extra = ""): string {
  const shorten = (e: SEdge) => {
    const [x1, y1] = e.a;
    const [x2, y2] = e.b;
    const d = Math.hypot(x2 - x1, y2 - y1);
    const k = R / d;
    return [x1 + (x2 - x1) * k, y1 + (y2 - y1) * k, x2 - (x2 - x1) * k, y2 - (y2 - y1) * k];
  };
  const es = edges
    .map(e => {
      const [x1, y1, x2, y2] = shorten(e);
      const s = e.style ?? "normal";
      const stroke = s === "path" ? C.accent : s === "removed" ? C.red : s === "faded" ? "#d1d5db" : C.edge;
      const dash = s === "removed" || s === "faded" ? ' stroke-dasharray="5 4"' : "";
      return `<line x1="${x1.toFixed(1)}" y1="${y1.toFixed(1)}" x2="${x2.toFixed(1)}" y2="${y2.toFixed(1)}" stroke="${stroke}" stroke-width="${s === "path" ? 4 : 2}"${dash}/>`;
    })
    .join("");
  const ns = nodes
    .map(n => {
      const s = n.style ?? "normal";
      const fill = { normal: "#fff", current: C.accent, visited: C.soft, faded: "#f9fafb", removed: C.redSoft, new: C.soft }[s];
      const stroke = { normal: C.ink, current: C.accentDark, visited: C.accent, faded: "#d1d5db", removed: C.red, new: C.accent }[s];
      const tf = s === "current" ? "#fff" : s === "faded" ? "#9ca3af" : C.ink;
      const dash = s === "new" ? ' stroke-dasharray="5 3"' : "";
      const badge = n.badge
        ? `<circle cx="${n.x + R}" cy="${n.y - R}" r="10" fill="${C.ink}"/>${text(n.x + R, n.y - R + 4, n.badge, { size: 11, fill: "#fff", weight: 700 })}`
        : "";
      return `<circle cx="${n.x}" cy="${n.y}" r="${R}" fill="${fill}" stroke="${stroke}" stroke-width="2.5"${dash}/>${text(n.x, n.y + 5, n.label, { size: n.label.length > 2 ? 12 : 15, fill: tf, weight: 600 })}${badge}`;
    })
    .join("");
  return es + ns + extra;
}

interface TreeOpts {
  style?: (i: number) => Style | undefined;
  badge?: (i: number) => string | undefined;
  edge?: (parent: number, child: number) => SEdge["style"];
  gapX?: number;
  gapY?: number;
  pad?: number;
  extraH?: number;
}
function treePanel(t: Tree, caption: string | undefined, o: TreeOpts = {}, extra?: (p: Map<number, [number, number]>) => string): Panel {
  const gx = o.gapX ?? 50;
  const gy = o.gapY ?? 66;
  const pad = o.pad ?? 34;
  const lay = layoutTree(t);
  const P = new Map<number, [number, number]>();
  lay.forEach(([x, y], i) => P.set(i, [pad + x * gx, pad + 6 + y * gy]));
  const ids = reachable(t);
  const nodes = ids.map(i => ({ x: P.get(i)![0], y: P.get(i)![1], label: t.nodes[i].label, style: o.style?.(i), badge: o.badge?.(i) }));
  const edges: SEdge[] = [];
  for (const i of ids)
    for (const c of [t.nodes[i].left, t.nodes[i].right])
      if (c !== null) edges.push({ a: P.get(i)!, b: P.get(c)!, style: o.edge?.(i, c) });
  const maxX = Math.max(...ids.map(i => P.get(i)![0]), pad);
  const maxY = Math.max(...ids.map(i => P.get(i)![1]), pad);
  return { w: maxX + pad, h: maxY + pad + (o.extraH ?? 0), body: scene(nodes, edges, extra?.(P) ?? ""), caption };
}

function graphPanel(g: Graph, caption: string | undefined, o: { style?: (i: number) => Style | undefined; badge?: (i: number) => string | undefined; path?: Set<string>; scale?: number; bands?: string[] } = {}): Panel {
  const s = o.scale ?? 78;
  const pad = 40;
  const P = g.pos.map(([x, y]) => [pad + x * s, pad + y * s] as [number, number]);
  const edges: SEdge[] = [];
  g.adj.forEach((list, a) => list.forEach(b => a < b && edges.push({ a: P[a], b: P[b], style: o.path ? (o.path.has(`${a}-${b}`) ? "path" : "faded") : "normal" })));
  const nodes = g.labels.map((label, i) => ({ x: P[i][0], y: P[i][1], label, style: o.style?.(i), badge: o.badge?.(i) }));
  const w = Math.max(...P.map(p => p[0])) + pad + (o.bands ? 70 : 0);
  const h = Math.max(...P.map(p => p[1])) + pad;
  const bands = (o.bands ?? [])
    .map((b, lvl) => {
      const y = pad + lvl * s;
      return `<rect x="8" y="${y - 26}" width="${w - 16}" height="52" rx="10" fill="${lvl % 2 ? "#f0fdf4" : "#f9fafb"}"/>${text(w - 14, y + 5, b, { size: 12, fill: C.accentDark, weight: 600, anchor: "end" })}`;
    })
    .join("");
  return { w, h, body: bands + scene(nodes, edges), caption };
}

/** A row of labelled boxes (array, output sequence, stack or queue). */
function boxes(x: number, y: number, items: string[], o: { title?: string; highlight?: number[]; size?: number; indices?: boolean } = {}): string {
  const sz = o.size ?? 34;
  let out = o.title ? text(x, y - 8, o.title, { size: 12, fill: C.muted, weight: 600, anchor: "start" }) : "";
  items.forEach((it, i) => {
    const hi = o.highlight?.includes(i);
    out += `<rect x="${x + i * sz}" y="${y}" width="${sz}" height="${sz}" fill="${hi ? C.soft : "#fff"}" stroke="${hi ? C.accent : C.ink}" stroke-width="1.6"/>`;
    out += text(x + i * sz + sz / 2, y + sz / 2 + 5, it, { size: it.length > 2 ? 11 : 14, weight: 600 });
    if (o.indices) out += text(x + i * sz + sz / 2, y + sz + 14, String(i), { size: 10, fill: C.muted });
  });
  return out;
}
const boxesWidth = (n: number, sz = 34) => n * sz;

function compose(panels: Panel[], o: { cols?: number; title?: string; sketch?: boolean } = {}): string {
  const cols = o.cols ?? panels.length;
  const gap = 18;
  const top = o.title ? 44 : 14;
  const capH = 30;
  const rows: Panel[][] = [];
  for (let i = 0; i < panels.length; i += cols) rows.push(panels.slice(i, i + cols));
  const colW = Math.max(...panels.map(p => p.w));
  const W = Math.max(cols * colW + (cols - 1) * gap + 28, o.title ? o.title.length * 9 + 40 : 0);
  let y = top;
  let body = "";
  for (const row of rows) {
    const rowH = Math.max(...row.map(p => p.h)) + (row.some(p => p.caption) ? capH : 0);
    const rowW = row.length * colW + (row.length - 1) * gap;
    let x = (W - rowW) / 2;
    for (const p of row) {
      const ox = x + (colW - p.w) / 2;
      body += `<g transform="translate(${ox.toFixed(1)},${y})">${p.body}</g>`;
      if (p.caption) body += text(x + colW / 2, y + rowH - 10, p.caption, { size: 13, fill: C.ink, weight: 600 });
      if (row.length > 1 && p !== row.at(-1)) body += `<line x1="${x + colW + gap / 2}" y1="${y + 6}" x2="${x + colW + gap / 2}" y2="${y + rowH - 6}" stroke="#e5e7eb" stroke-width="1"/>`;
      x += colW + gap;
    }
    y += rowH + gap;
  }
  const H = Math.round(y - gap + 14);
  const Wr = Math.round(W);
  const bg = o.sketch
    ? `<rect width="${Wr}" height="${H}" rx="10" fill="${C.paper}" stroke="#e7e2d3"/>` +
      Array.from({ length: Math.floor(H / 28) }, (_, i) => `<line x1="0" x2="${Wr}" y1="${(i + 1) * 28}" y2="${(i + 1) * 28}" stroke="#e8eef8" stroke-width="1"/>`).join("") +
      `<line x1="36" x2="36" y1="0" y2="${H}" stroke="#f5c2c2" stroke-width="1"/>`
    : `<rect width="${Wr}" height="${H}" rx="12" fill="#ffffff" stroke="#e5e7eb"/>`;
  const title = o.title ? text(Wr / 2, 30, o.title, { size: 17, weight: 700 }) : "";
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${Wr}" height="${H}" viewBox="0 0 ${Wr} ${H}" font-family="${o.sketch ? HAND : FONT}">${bg}${title}${body}</svg>\n`;
}

const written: string[] = [];
function save(slug: string, name: string, svg: string) {
  const dir = `public/assets/posts/${slug}`;
  mkdirSync(dir, { recursive: true });
  writeFileSync(`${dir}/${name}.svg`, svg);
  written.push(`${slug}/${name}.svg`);
}

// Helpers used by several diagrams.
const L = (t: Tree, ids: number[]) => labelsOf(t, ids);
const byLabel = (t: Tree, label: string | number) => reachable(t).find(i => t.nodes[i].label === String(label)) as number;
const rankBadge = (t: Tree, kind: TreeOrder) => {
  const ord = order(t, kind);
  return (i: number) => String(ord.indexOf(i) + 1);
};
function traversalPanel(t: Tree, kind: TreeOrder, title: string, sketch = false) {
  const ord = order(t, kind);
  const p = treePanel(t, undefined, { badge: rankBadge(t, kind), extraH: 70 });
  const seq = L(t, ord);
  const bx = (p.w - boxesWidth(seq.length)) / 2;
  p.body += boxes(bx, p.h - 50, seq, { title: `${title} output` });
  return compose([p], { title, sketch });
}
/** Rebuild a tree from preorder + inorder (unique labels). */
function fromPreIn(pre: string[], ino: string[]): Tree {
  const t: Tree = { root: null, nodes: [] };
  let k = 0;
  const build = (lo: number, hi: number): number | null => {
    if (lo > hi) return null;
    const label = pre[k++];
    const i = t.nodes.push({ label, left: null, right: null }) - 1;
    const m = ino.indexOf(label);
    t.nodes[i].left = build(lo, m - 1);
    t.nodes[i].right = build(m + 1, hi);
    return i;
  };
  t.root = build(0, ino.length - 1);
  return t;
}
function fromPostIn(post: string[], ino: string[]): Tree {
  const t: Tree = { root: null, nodes: [] };
  let k = post.length - 1;
  const build = (lo: number, hi: number): number | null => {
    if (lo > hi) return null;
    const label = post[k--];
    const i = t.nodes.push({ label, left: null, right: null }) - 1;
    const m = ino.indexOf(label);
    t.nodes[i].right = build(m + 1, hi);
    t.nodes[i].left = build(lo, m - 1);
    return i;
  };
  t.root = build(0, ino.length - 1);
  return t;
}
const height = (t: Tree, i: number | null): number => (i === null ? -1 : 1 + Math.max(height(t, t.nodes[i].left), height(t, t.nodes[i].right)));
const mirror = (t: Tree): Tree => {
  const m = structuredClone(t);
  m.nodes.forEach(n => ([n.left, n.right] = [n.right, n.left]));
  return m;
};
const pathKey = (ids: number[]) => {
  const s = new Set<string>();
  for (let i = 1; i < ids.length; i++) s.add([ids[i - 1], ids[i]].sort((a, b) => a - b).join("-"));
  return s;
};
const onPath = (s: Set<string>) => (a: number, b: number) => (s.has([a, b].sort((x, y) => x - y).join("-")) ? "path" : undefined) as SEdge["style"];

// ---------- Article 1: trees, binary trees, traversals ----------
{
  const slug = "tree-binary-tree-traversals";
  // General (non-binary) tree with hand-placed nodes.
  const P: Record<string, [number, number]> = {
    A: [300, 50], B: [130, 140], C: [300, 140], D: [470, 140],
    E: [70, 230], F: [190, 230], G: [410, 230], H: [530, 230], I: [530, 320],
  };
  const E: [string, string][] = [["A", "B"], ["A", "C"], ["A", "D"], ["B", "E"], ["B", "F"], ["D", "G"], ["D", "H"], ["H", "I"]];
  const nodes: SNode[] = Object.entries(P).map(([label, [x, y]]) => ({ x, y, label, style: label === "A" ? "current" : ["E", "F", "C", "G", "I"].includes(label) ? "visited" : "normal" }));
  const note = (x: number, y: number, s: string, anchor = "start") => text(x, y, s, { size: 12.5, fill: C.accentDark, weight: 600, anchor });
  const extra =
    `<rect x="380" y="105" width="225" height="245" rx="14" fill="none" stroke="${C.accent}" stroke-dasharray="6 4"/>` +
    note(492, 368, "subtree rooted at D", "middle") +
    note(330, 46, "root (depth 0)") +
    note(25, 140, "parent of E, F") +
    note(130, 275, "E, F: siblings (leaves)") +
    note(300, 185, "C: leaf") +
    note(205, 88, "edge A–B", "end") +
    note(497, 132, "internal node,") +
    note(497, 148, "degree 2") +
    note(505, 324, "I: depth 3", "end") +
    text(300, 410, "Height of tree = 3 (longest root-to-leaf path A → D → H → I has 3 edges)", { size: 12.5, fill: C.ink });
  const body = scene(nodes, E.map(([a, b]) => ({ a: P[a], b: P[b], style: a === "A" && b === "B" ? "path" : "normal" })), extra);
  save(slug, "tree-terminology", compose([{ w: 640, h: 420, body }], { title: "Tree terminology on one example" }));

  const t = EXAMPLE_TREE();
  const nullStub = (x: number, y: number, dir: number, s: string) =>
    `<line x1="${x + dir * 13}" y1="${y + 14}" x2="${x + dir * 30}" y2="${y + 40}" stroke="${C.red}" stroke-width="1.6" stroke-dasharray="4 3"/>` +
    text(x + dir * 34, y + 54, s, { size: 11, fill: C.red, anchor: dir < 0 ? "end" : "start" });
  const bt = treePanel(t, undefined, { gapX: 62, extraH: 30 }, Pm => {
    const [x1, y1] = Pm.get(byLabel(t, 1))!;
    const [x3, y3] = Pm.get(byLabel(t, 3))!;
    const [x5, y5] = Pm.get(byLabel(t, 5))!;
    return (
      text(x1 + 30, y1 - 4, "root", { size: 12, fill: C.accentDark, weight: 600, anchor: "start" }) +
      text((x1 + Pm.get(byLabel(t, 2))![0]) / 2 - 14, (y1 + Pm.get(byLabel(t, 2))![1]) / 2, "left", { size: 11.5, fill: C.muted, anchor: "end" }) +
      text((x1 + x3) / 2 + 14, (y1 + y3) / 2, "right", { size: 11.5, fill: C.muted, anchor: "start" }) +
      nullStub(x3, y3, -1, "left = nullptr") +
      nullStub(x5, y5, 1, "right = nullptr") +
      text((Math.min(...[...Pm.values()].map(p => p[0])) + Math.max(...[...Pm.values()].map(p => p[0]))) / 2, Math.max(...[...Pm.values()].map(p => p[1])) + 40, "Every node has at most two children: left and right", { size: 12.5 })
    );
  });
  save(slug, "binary-tree-structure", compose([bt], { title: "A binary tree (the example used in every traversal)" }));

  const types: [string, Tree][] = [
    ["Full (not complete)", fromLevelOrder([1, 2, 3, null, null, 4, 5])],
    ["Complete (not full)", fromLevelOrder([1, 2, 3, 4, 5, 6])],
    ["Perfect", fromLevelOrder([1, 2, 3, 4, 5, 6, 7])],
    ["Balanced (not complete)", fromLevelOrder([1, 2, 3, 4, null, null, 5])],
    ["Skewed (degenerate)", fromLevelOrder([1, null, 2, null, 3, null, 4])],
  ];
  save(slug, "binary-tree-types", compose(types.map(([c, tt]) => treePanel(tt, c, { gapX: 44, gapY: 58 })), { cols: 3, title: "Types of binary trees" }));

  for (const [kind, title] of [["inorder", "Inorder (Left, Root, Right)"], ["preorder", "Preorder (Root, Left, Right)"], ["postorder", "Postorder (Left, Right, Root)"], ["levelorder", "Level order (top to bottom, left to right)"]] as const)
    save(slug, `${kind}-traversal`, traversalPanel(t, kind, title));
}

// ---------- Article 2: tree interview questions ----------
{
  const slug = "tree-interview-questions";
  const t = fromLevelOrder([1, 2, 3, 4, 5, null, null, 6, null, null, 7, 8, null, null, 9]);
  const n = (v: number) => byLabel(t, v);
  const hPath = [1, 2, 4, 6, 8].map(n);
  const dPath = [8, 6, 4, 2, 5, 7, 9].map(n);
  assert.equal(height(t, t.root), hPath.length - 1);
  // Diameter brute force: max over nodes of (h(left) + h(right) + 2).
  const dia = Math.max(...reachable(t).map(i => height(t, t.nodes[i].left) + height(t, t.nodes[i].right) + 2));
  assert.equal(dia, dPath.length - 1);
  const hp = pathKey(hPath);
  const dp = pathKey(dPath);
  save(slug, "height-and-diameter", compose([
    treePanel(t, "Height = 4 edges (1 → 2 → 4 → 6 → 8)", { edge: onPath(hp), style: i => (hPath.includes(i) ? "visited" : undefined) }),
    treePanel(t, "Diameter = 6 edges (8 … 9), not through the root", { edge: onPath(dp), style: i => (dPath.includes(i) ? "visited" : i === n(2) ? undefined : undefined) }),
  ], { title: "Height vs diameter of a binary tree" }));

  const e = EXAMPLE_TREE();
  const m = (v: number) => byLabel(e, v);
  const lcaPath = pathKey([m(4), m(2), m(5), m(7)]);
  save(slug, "lowest-common-ancestor", compose([
    treePanel(e, "LCA(4, 7) = 2: the deepest node with 4 and 7 in its subtrees", {
      edge: onPath(lcaPath),
      style: i => (i === m(2) ? "current" : [m(4), m(7)].includes(i) ? "visited" : [m(1), m(3), m(6)].includes(i) ? "faded" : undefined),
      gapX: 60,
    }),
  ], { title: "Lowest common ancestor (LCA)" }));

  const sym = fromLevelOrder([1, 2, 2, 3, 4, 4, 3]);
  const asym = fromLevelOrder([1, 2, 2, null, 3, null, 3]);
  const mirrorLine = (p: Panel) => ({ ...p, body: `<line x1="${p.w / 2}" y1="8" x2="${p.w / 2}" y2="${p.h - 6}" stroke="${C.accent}" stroke-dasharray="6 5" stroke-width="1.5"/>` + p.body });
  save(slug, "symmetric-tree", compose([
    mirrorLine(treePanel(sym, "Symmetric: left half mirrors right half")),
    mirrorLine(treePanel(asym, "Not symmetric: both 3s are right children", { style: i => (asym.nodes[i].label === "3" ? "removed" : undefined) })),
  ], { title: "Symmetric (mirror) tree check" }));

  const inv = fromLevelOrder([4, 2, 7, 1, 3, 6, 9]);
  const inverted = mirror(inv);
  assert.equal(L(inverted, order(inverted, "levelorder")).join(" "), "4 7 2 9 6 3 1");
  save(slug, "invert-binary-tree", compose([treePanel(inv, "Before"), treePanel(inverted, "After invertTree(root)")], { title: "Inverting a binary tree: swap left and right at every node" }));
}

// ---------- Article 3: tree questions for university exams ----------
{
  const slug = "tree-questions-university-exams-bangladesh";
  const q = fromLevelOrder(["A", "B", "C", "D", "E", "F", null, null, "G", null, null, "H", "I"]);
  const ord = (k: TreeOrder) => L(q, order(q, k)).join(" ");
  assert.equal(ord("preorder"), "A B D G E C F H I");
  assert.equal(ord("inorder"), "D G B E A H F I C");
  assert.equal(ord("postorder"), "G D E B H I F C A");
  save(slug, "exam-tree-question", compose([treePanel(q, "Q. Write the preorder, inorder and postorder of this tree.", { gapX: 48 })], { sketch: true }));

  const pre = "A B D E C F G".split(" ");
  const ino = "D B E A F C G".split(" ");
  const built = fromPreIn(pre, ino);
  assert.deepEqual(L(built, order(built, "preorder")), pre);
  assert.deepEqual(L(built, order(built, "inorder")), ino);
  const step1: Panel = { w: 300, h: 150, body: "" };
  step1.body =
    text(150, 24, "Preorder: A is the first → root", { size: 13 }) +
    boxes(31, 40, ino, { title: "", highlight: [3] }) +
    text(31 + 51, 100, "left subtree", { size: 12, fill: C.accentDark }) +
    text(31 + 51, 116, "{ D B E }", { size: 12 }) +
    text(31 + 187, 100, "right subtree", { size: 12, fill: C.accentDark }) +
    text(31 + 187, 116, "{ F C G }", { size: 12 }) +
    text(150, 142, "Split the inorder sequence at A", { size: 12, fill: C.muted });
  save(slug, "construct-from-preorder-inorder", compose([
    { ...step1, caption: "Step 1: find the root, split inorder" },
    treePanel(built, "Result (check: inorder D B E A F C G)"),
  ], { sketch: true, title: "Preorder A B D E C F G + Inorder D B E A F C G" }));

  const post = "D E B F G C A".split(" ");
  const built2 = fromPostIn(post, ino);
  assert.deepEqual(L(built2, order(built2, "postorder")), post);
  assert.deepEqual(L(built2, order(built2, "inorder")), ino);
  save(slug, "construct-from-postorder-inorder", compose([treePanel(built2, "Root = last in postorder (A); split inorder at A")], { sketch: true, title: "Postorder D E B F G C A + Inorder D B E A F C G" }));

  const expr = fromLevelOrder(["*", "+", "-", "a", "b", "c", "d"]);
  assert.equal(L(expr, order(expr, "postorder")).join(" "), "a b + c d - *");
  assert.equal(L(expr, order(expr, "preorder")).join(" "), "* + a b - c d");
  save(slug, "expression-tree", compose([treePanel(expr, "(a + b) * (c - d)")], { sketch: true, title: "Expression tree" }));

  const small = fromLevelOrder([1, 2, 3, 4, 5]);
  save(slug, "trace-inorder-calls", traversalPanel(small, "inorder", "Trace: inorder(1) on a 5-node tree", true));
}

// ---------- Article 4: BST guide ----------
{
  const slug = "binary-search-tree-bst";
  const t = EXAMPLE_BST();
  const root = t.root as number;
  const leftIds = order({ ...t, root: t.nodes[root].left }, "levelorder");
  const rightIds = order({ ...t, root: t.nodes[root].right }, "levelorder");
  save(slug, "bst-property", compose([
    treePanel(t, "Every key in the left subtree < 50 < every key in the right subtree", {
 gapX: 56,
      extraH: 26,
      style: i => (i === root ? "current" : leftIds.includes(i) ? "visited" : undefined),
    }, Pm => {
      const lx = Math.min(...leftIds.map(i => Pm.get(i)![0])) - 26;
      const lw = Math.max(...leftIds.map(i => Pm.get(i)![0])) + 26 - lx;
      const rx = Math.min(...rightIds.map(i => Pm.get(i)![0])) - 26;
      const rw = Math.max(...rightIds.map(i => Pm.get(i)![0])) + 26 - rx;
      const y = Pm.get(t.nodes[root].left as number)![1] - 26;
      const h = Math.max(...[...Pm.values()].map(p => p[1])) + 26 - y;
      return `<rect x="${lx}" y="${y}" width="${lw}" height="${h}" rx="12" fill="none" stroke="${C.accent}" stroke-dasharray="6 4"/><rect x="${rx}" y="${y}" width="${rw}" height="${h}" rx="12" fill="none" stroke="${C.ink}" stroke-dasharray="6 4"/>` +
        text(lx + lw / 2, y + h + 18, "all < 50", { size: 12, fill: C.accentDark, weight: 600 }) +
        text(rx + rw / 2, y + h + 18, "all > 50", { size: 12, weight: 600 });
    }),
  ], { title: "The BST property" }));

  const hit = bstSearchPath(t, 65);
  const miss = bstSearchPath(t, 55);
  assert.equal(L(t, hit).join(" "), "50 70 60 65");
  assert.equal(L(t, miss).join(" "), "50 70 60");
  save(slug, "bst-search-path", compose([
    treePanel(t, "search(65): 65 > 50 → right, < 70 → left, > 60 → right: found", { edge: onPath(pathKey(hit)), style: i => (i === hit.at(-1) ? "current" : hit.includes(i) ? "visited" : undefined) }),
    treePanel(t, "search(55): 55 < 60 → left child is nullptr: not found", { edge: onPath(pathKey(miss)), style: i => (miss.includes(i) ? "visited" : undefined) }),
  ], { title: "Searching a BST follows one root-to-leaf path" }));

  const seq = [50, 30, 70, 20, 40, 60, 80, 65];
  const frames = seq.map((v, k) => {
    const tk = bstFromInsertions(seq.slice(0, k + 1));
    const path = bstSearchPath(tk, v);
    return treePanel(tk, `insert ${v}`, { gapX: 34, gapY: 52, pad: 26, edge: onPath(pathKey(path)), style: i => (i === path.at(-1) ? "new" : undefined) });
  });
  save(slug, "bst-insertion-steps", compose(frames, { cols: 2, title: "Inserting 50, 30, 70, 20, 40, 60, 80, 65 one by one" }));

  const lvl = (x: Tree) => L(x, order(x, "levelorder")).join(" ");
  const caseOne = bstDelete(t, 20);
  const caseTwo = bstDelete(t, 60);
  const caseThree = bstDelete(t, 50);
  assert.equal(lvl(caseThree), "60 30 70 20 40 65 80");
  save(slug, "bst-delete-leaf", compose([
    treePanel(t, "delete(20): 20 is a leaf", { style: i => (t.nodes[i].label === "20" ? "removed" : undefined), edge: (_, c) => (t.nodes[c].label === "20" ? "removed" : undefined) }),
    treePanel(caseOne, "Just unlink it (parent's left = nullptr)"),
  ], { title: "Case 1: deleting a leaf node" }));
  save(slug, "bst-delete-one-child", compose([
    treePanel(t, "delete(60): 60 has one child (65)", { style: i => (t.nodes[i].label === "60" ? "removed" : t.nodes[i].label === "65" ? "visited" : undefined) }),
    treePanel(caseTwo, "65 takes 60's place under 70", { style: i => (caseTwo.nodes[i].label === "65" ? "new" : undefined) }),
  ], { title: "Case 2: deleting a node with one child" }));
  save(slug, "bst-delete-two-children", compose([
    treePanel(t, "delete(50): two children; successor = min of right = 60", { style: i => (t.nodes[i].label === "50" ? "removed" : t.nodes[i].label === "60" ? "current" : undefined) }),
    treePanel(caseThree, "Copy 60 into the root, then delete old 60 (case 2)", { style: i => (caseThree.nodes[i].label === "60" ? "new" : undefined) }),
  ], { title: "Case 3: deleting a node with two children" }));

  const bal = bstFromInsertions([4, 2, 6, 1, 3, 5, 7]);
  const skew = bstFromInsertions([1, 2, 3, 4, 5, 6, 7]);
  assert.equal(height(bal, bal.root), 2);
  assert.equal(height(skew, skew.root), 6);
  save(slug, "balanced-vs-skewed-bst", compose([
    treePanel(bal, "Insert 4,2,6,1,3,5,7 → height 2", { gapX: 44 }),
    treePanel(skew, "Insert 1..7 sorted → height 6", { gapX: 34, gapY: 40 }),
  ], { title: "Same keys, different insertion order" }));
}

// ---------- Article 5: BST interview questions ----------
{
  const slug = "bst-interview-questions";
  const t = EXAMPLE_BST();
  const ino = order(t, "inorder");
  const k3 = ino[2];
  assert.equal(t.nodes[k3].label, "40");
  save(slug, "kth-smallest", compose([
    treePanel(t, "Badges = inorder position. k = 3 → 40", { gapX: 54, badge: i => String(ino.indexOf(i) + 1), style: i => (i === k3 ? "current" : ino.indexOf(i) < 2 ? "visited" : undefined) }),
  ], { title: "Kth smallest element = kth node in inorder" }));

  const lca = (a: number, b: number) => {
    let cur = t.root;
    const path: number[] = [];
    while (cur !== null) {
      path.push(cur);
      const v = Number(t.nodes[cur].label);
      if (a < v && b < v) cur = t.nodes[cur].left;
      else if (a > v && b > v) cur = t.nodes[cur].right;
      else return path;
    }
    return path;
  };
  const p1 = lca(20, 40);
  const p2 = lca(65, 80);
  assert.equal(t.nodes[p1.at(-1)!].label, "30");
  assert.equal(t.nodes[p2.at(-1)!].label, "70");
  save(slug, "lca-in-bst", compose([
    treePanel(t, "LCA(20, 40): both < 50 → go left; 30 splits them", { edge: onPath(pathKey(p1)), style: i => (i === p1.at(-1) ? "current" : ["20", "40"].includes(t.nodes[i].label) ? "visited" : undefined) }),
    treePanel(t, "LCA(65, 80): both > 50 → go right; 70 splits them", { edge: onPath(pathKey(p2)), style: i => (i === p2.at(-1) ? "current" : ["65", "80"].includes(t.nodes[i].label) ? "visited" : undefined) }),
  ], { title: "LCA in a BST: walk down until the two keys split" }));

  const bad = fromLevelOrder([10, 5, 15, null, null, 6, 20]);
  save(slug, "validate-bst", compose([
    treePanel(fromLevelOrder([10, 5, 15, null, null, 12, 20]), "Valid: every node within its (min, max) range"),
    treePanel(bad, "Invalid: 6 < 15 is fine locally, but 6 < 10 breaks the root's range", { style: i => (bad.nodes[i].label === "6" ? "removed" : undefined) }),
  ], { title: "Validate BST: checking only parent and child is not enough" }));

  const arr = ["1", "2", "3", "4", "5", "6", "7"];
  const balanced = bstFromInsertions([4, 2, 6, 1, 3, 5, 7]);
  const arrPanel: Panel = {
    w: 290,
    h: 160,
    body:
      boxes(26, 30, arr, { highlight: [3], indices: true, title: "sorted array" }) +
      text(145, 104, "mid = 3 → root 4", { size: 13, fill: C.accentDark, weight: 600 }) +
      text(145, 124, "left half [1, 2, 3] → left subtree (mid 2)", { size: 12 }) +
      text(145, 142, "right half [5, 6, 7] → right subtree (mid 6)", { size: 12 }),
  };
  save(slug, "sorted-array-to-bst", compose([{ ...arrPanel, caption: "Pick the middle element as root" }, treePanel(balanced, "Height-balanced BST", { gapX: 44 })], { title: "Sorted array → balanced BST" }));

  const n50 = t.root as number;
  save(slug, "predecessor-successor", compose([
    treePanel(t, "pred(50) = max of left subtree = 40 · succ(50) = min of right subtree = 60", {
      gapX: 60,
      style: i => (i === n50 ? "current" : ["40", "60"].includes(t.nodes[i].label) ? "visited" : undefined),
      edge: onPath(pathKey([byLabel(t, 30), byLabel(t, 50), byLabel(t, 70), byLabel(t, 60)]).add([byLabel(t, 30), byLabel(t, 40)].sort((a, b) => a - b).join("-"))),
    }),
  ], { title: "Inorder predecessor and successor" }));
}

// ---------- Article 6: BST questions for university exams ----------
{
  const slug = "bst-questions-university-exams-bangladesh";
  const seq = [45, 15, 79, 90, 10, 55, 12, 20, 50];
  const t = bstFromInsertions(seq);
  const ord = (x: Tree, k: TreeOrder) => L(x, order(x, k)).join(" ");
  assert.equal(ord(t, "inorder"), "10 12 15 20 45 50 55 79 90");
  assert.equal(ord(t, "preorder"), "45 15 10 12 20 79 55 50 90");
  assert.equal(ord(t, "postorder"), "12 10 20 15 50 55 90 79 45");
  save(slug, "exam-bst-construction", compose([treePanel(t, "Insert: 45, 15, 79, 90, 10, 55, 12, 20, 50", { gapX: 46 })], { sketch: true, title: "Q. Construct a BST from the given sequence" }));

  const d1 = bstDelete(t, 20);
  const d2 = bstDelete(d1, 10);
  const d3 = bstDelete(d2, 45);
  assert.equal(ord(d3, "levelorder"), "50 15 79 12 55 90");
  save(slug, "exam-bst-deletion-trace", compose([
    treePanel(d1, "(a) delete 20: leaf", { gapX: 40, gapY: 56 }),
    treePanel(d2, "(b) delete 10: one child (12)", { gapX: 40, gapY: 56, style: i => (d2.nodes[i].label === "12" ? "new" : undefined) }),
    treePanel(d3, "(c) delete 45: successor 50", { gapX: 40, gapY: 56, style: i => (d3.nodes[i].label === "50" ? "new" : undefined) }),
  ], { sketch: true, title: "Delete 20, then 10, then 45 (inorder successor method)" }));

  const p = treePanel(t, undefined, { gapX: 46, extraH: 92 });
  const lines = [`Inorder:    ${ord(t, "inorder")}`, `Preorder:   ${ord(t, "preorder")}`, `Postorder:  ${ord(t, "postorder")}`];
  p.body += lines.map((s, i) => text(16, p.h - 70 + i * 24, s, { size: 13, anchor: "start" })).join("");
  p.w = Math.max(p.w, 360);
  save(slug, "exam-bst-traversals", compose([p], { sketch: true, title: "Traversals of the constructed BST" }));

  const worst = bstFromInsertions([10, 20, 30, 40, 50]);
  save(slug, "exam-worst-case-bst", compose([treePanel(worst, "Sorted input 10, 20, 30, 40, 50 → height 4 (n − 1)", { gapX: 40, gapY: 46 })], { sketch: true, title: "Worst case: a skewed BST" }));
}

// ---------- Articles 7 and 8: DFS and BFS ----------
{
  const g = EXAMPLE_GRAPH();
  const dfs = graphSteps(g, "dfs");
  const bfs = graphSteps(g, "bfs");
  const dOrder = dfs.at(-1)!.output;
  const bOrder = bfs.at(-1)!.output;
  const treeEdges = (steps: typeof dfs) => new Set(steps.filter(s => s.edge).map(s => [...s.edge!].sort((a, b) => a - b).join("-")));
  const levels = ["level 0", "level 1", "level 2", "level 3"];

  const slug7 = "dfs-vs-bfs";
  save(slug7, "dfs-vs-bfs-order", compose([
    graphPanel(g, `DFS from 0: ${dOrder.join(" → ")}`, { badge: i => String(dOrder.indexOf(i) + 1), path: treeEdges(dfs) }),
    graphPanel(g, `BFS from 0: ${bOrder.join(" → ")}`, { badge: i => String(bOrder.indexOf(i) + 1), path: treeEdges(bfs), bands: levels }),
  ], { title: "Same graph, same start: DFS vs BFS (badges = visit order)" }));

  // Frontier snapshots: one row per step, stack vs queue.
  const snap = (steps: typeof dfs, title: string, kind: string): Panel => {
    const rows = steps.map((s, k) => text(8, 40 + k * 26, `${k + 1}.`, { size: 12, fill: C.muted, anchor: "start" }) + text(34, 40 + k * 26, `${s.current}`, { size: 13, weight: 700, anchor: "start", fill: C.accentDark }) + text(64, 40 + k * 26, `[ ${s.frontier.join(", ")} ]`, { size: 13, anchor: "start" }));
    return { w: 250, h: 40 + steps.length * 26, body: text(8, 18, `step  node  ${kind}`, { size: 12, fill: C.muted, weight: 600, anchor: "start" }) + rows.join(""), caption: title };
  };
  save(slug7, "stack-vs-queue-state", compose([
    snap(graphSteps(g, "dfs-stack"), "DFS: stack (top is rightmost)", "stack after step"),
    snap(bfs, "BFS: queue (front is leftmost)", "queue after step"),
  ], { title: "What the frontier holds while each traversal runs" }));

  const dist = new Map<number, number>([[0, 0]]);
  for (const u of bOrder) for (const v of g.adj[u]) if (!dist.has(v)) dist.set(v, dist.get(u)! + 1);
  assert.deepEqual([...Array(7).keys()].map(i => dist.get(i)), [0, 1, 1, 2, 2, 2, 3]);
  save(slug7, "bfs-shortest-path", compose([
    graphPanel(g, "BFS distance from 0 (edges): 0:0 · 1:1 · 2:1 · 3:2 · 4:2 · 5:2 · 6:3", { badge: i => String(dist.get(i)), bands: levels, path: pathKey([0, 1, 4, 6]), style: i => ([0, 1, 4, 6].includes(i) ? "visited" : undefined) }),
  ], { title: "Shortest path 0 → 6 in an unweighted graph: 0 → 1 → 4 → 6" }));

  const slug8 = "what-is-dfs-and-bfs";
  const basics = graphPanel(g, undefined, { scale: 82, style: i => (i === 4 ? "current" : g.adj[4].includes(i) ? "visited" : undefined) });
  basics.body +=
    text(40 + 3 * 82 + 28, 44, "node (vertex)", { size: 12.5, fill: C.accentDark, weight: 600, anchor: "start" }) +
    text((40 + 3 * 82 + 40 + 1.5 * 82) / 2 - 10, (40 + 40 + 82) / 2 - 6, "edge", { size: 12.5, fill: C.accentDark, weight: 600, anchor: "end" }) +
    text(basics.w / 2, basics.h + 6, "Neighbours of 4: 1, 2, 6   ·   7 nodes, 8 edges, undirected", { size: 12.5 });
  basics.h += 16;
  save(slug8, "graph-basics", compose([basics], { title: "A graph is nodes connected by edges" }));

  const frames = (steps: typeof dfs, name: string) =>
    steps
      .filter(s => s.note.startsWith(name === "DFS" ? "Visit" : "Dequeue"))
      .map((s, k) =>
        graphPanel(g, `${k + 1}. visit ${s.current}`, {
          scale: 44,
          style: i => (i === s.current ? "current" : s.output.includes(i) ? "visited" : s.frontier.includes(i) ? "new" : undefined),
        })
      );
  save(slug8, "dfs-step-by-step", compose(frames(dfs, "DFS"), { cols: 2, title: `DFS from 0, one visit per frame: ${dOrder.join(" → ")}` }));
  save(slug8, "bfs-step-by-step", compose(frames(bfs, "BFS"), { cols: 2, title: `BFS from 0, one visit per frame: ${bOrder.join(" → ")}` }));

  const stackP: Panel = { w: 220, h: 230, body: "" };
  ["A", "B", "C"].forEach((v, k) => {
    stackP.body += `<rect x="60" y="${170 - k * 44}" width="100" height="40" rx="4" fill="${k === 2 ? C.soft : "#fff"}" stroke="${k === 2 ? C.accent : C.ink}" stroke-width="1.8"/>` + text(110, 195 - k * 44, `${v}`, { size: 15, weight: 700 });
  });
  stackP.body += `<path d="M60 70 V214 H160 V70" fill="none" stroke="${C.ink}" stroke-width="2"/>` + text(110, 60, "push / pop here (top)", { size: 12, fill: C.accentDark, weight: 600 }) + text(110, 34, "pushed A, B, C → pop gives C", { size: 12 });
  const queueP: Panel = { w: 300, h: 230, body: "" };
  ["A", "B", "C"].forEach((v, k) => {
    queueP.body += `<rect x="${60 + k * 60}" y="100" width="56" height="44" rx="4" fill="${k === 0 ? C.soft : "#fff"}" stroke="${k === 0 ? C.accent : C.ink}" stroke-width="1.8"/>` + text(88 + k * 60, 127, v, { size: 15, weight: 700 });
  });
  queueP.body += text(88, 170, "front", { size: 12, fill: C.accentDark, weight: 600 }) + text(88, 188, "(dequeue)", { size: 12, fill: C.muted }) + text(208, 170, "back", { size: 12, fill: C.accentDark, weight: 600 }) + text(208, 188, "(enqueue)", { size: 12, fill: C.muted }) + text(150, 60, "enqueued A, B, C → dequeue gives A", { size: 12 });
  save(slug8, "stack-and-queue", compose([{ ...stackP, caption: "Stack: Last In, First Out (DFS)" }, { ...queueP, caption: "Queue: First In, First Out (BFS)" }], { title: "The two containers behind DFS and BFS" }));
}

// ---------- Heap & binary heap ----------
{
  const slug = "binary-heap";
  const conceptSlug = "heap-data-structure";
  const MIN = [10, 20, 15, 30, 40, 50, 100];
  const MAX = [100, 40, 50, 10, 30, 20, 15];
  assert.equal(violation(MIN, "min"), -1);
  assert.equal(violation(MAX, "max"), -1);
  const idx = (i: number) => String(i);
  /** Heap array as a tree (index badges) with the array drawn underneath. */
  const heapPanel = (a: number[], caption: string | undefined, o: { hi?: number[]; rel?: number[]; size?: number; gapX?: number; gapY?: number } = {}): Panel => {
    const size = o.size ?? a.length;
    const t = fromLevelOrder(a.slice(0, size));
    const p = size
      ? treePanel(t, caption, { badge: idx, gapX: o.gapX, gapY: o.gapY, extraH: 72, style: i => (o.hi?.includes(i) ? "current" : o.rel?.includes(i) ? "visited" : undefined) })
      : { w: 200, h: 90, body: text(100, 20, "(heap empty)", { size: 12, fill: C.muted }), caption };
    const w = Math.max(p.w, boxesWidth(a.length) + 20);
    const bx = (w - boxesWidth(a.length)) / 2;
    const sorted = a.map((_, i) => i).filter(i => i >= size);
    const body = `<g transform="translate(${(w - p.w) / 2},0)">${p.body}</g>` + boxes(bx, p.h - 50, a.map(String), { indices: true, highlight: o.hi?.length ? o.hi : sorted });
    return { w, h: p.h, body, caption };
  };

  // 1. Binary tree vs BST vs binary heap: same seven keys, three rules.
  const keys = [30, 100, 15, 10, 50, 40, 20];
  const bst = bstFromInsertions([30, 15, 50, 10, 20, 40, 100]);
  save(conceptSlug, "binary-tree-vs-bst-vs-heap", compose([
    treePanel(fromLevelOrder(keys), "Binary tree: no ordering rule", { gapX: 44 }),
    treePanel(bst, "BST: left < node < right", { gapX: 44 }),
    treePanel(fromLevelOrder(MIN), "Min heap: parent ≤ children", { gapX: 44 }),
  ], { title: "Same keys, three different rules" }));

  // 2-3. Min heap and max heap.
  save(conceptSlug, "min-heap", compose([heapPanel(MIN, "Root 10 is the minimum; siblings 20 and 15 are not sorted", { hi: [0] })], { title: "Min heap: every parent ≤ its children" }));
  save(conceptSlug, "max-heap", compose([heapPanel(MAX, "Root 100 is the maximum; siblings 40 and 50 are not sorted", { hi: [0] })], { title: "Max heap: every parent ≥ its children" }));

  // 4. Array representation: levels fill the array left to right with no gaps.
  const rep = heapPanel(MIN, undefined, { gapX: 56 });
  rep.body += text(rep.w / 2, rep.h + 18, "level 0 → index 0   ·   level 1 → indices 1–2   ·   level 2 → indices 3–6", { size: 12.5, fill: C.accentDark, weight: 600 });
  rep.h += 30;
  save(slug, "array-representation", compose([rep], { title: "A complete binary tree stored level by level in an array (badges = index)" }));

  // 5. Parent / child index formulas for i = 1.
  const i = 1;
  assert.deepEqual([parentOf(i), leftOf(i), rightOf(i)], [0, 3, 4]);
  const pc = heapPanel(MIN, undefined, { hi: [i], rel: [0, 3, 4], gapX: 56 });
  pc.body += text(pc.w / 2, pc.h + 18, `i = 1 (value 20): parent (1 − 1) / 2 = 0 → 10 · left 2·1 + 1 = 3 → 30 · right 2·1 + 2 = 4 → 40`, { size: 12.5, fill: C.accentDark, weight: 600 });
  pc.h += 30;
  save(slug, "parent-child-index", compose([pc], { title: "Zero-based index formulas: parent (i − 1) / 2, children 2i + 1 and 2i + 2" }));

  // 6-7. Insert and extract, one frame per recorded step.
  const frames = (steps: HeapStep[], first: string) =>
    steps.map((s, k) => {
      const cap = k === 0 ? first : s.swap ? `swap ${s.a[s.swap[1]]} ↔ ${s.a[s.swap[0]]} (indices ${s.swap[1]}, ${s.swap[0]})` : "heap property holds: stop";
      return heapPanel(s.a, `${k + 1}. ${cap}`, { hi: s.hi, gapX: 40, gapY: 54 });
    });
  const ins = insertSteps(MIN, 5, "min");
  assert.deepEqual(finalArray(ins, []), [5, 10, 15, 20, 40, 50, 100, 30]);
  save(slug, "heap-insertion", compose(frames(ins, "append 5 at index 7"), { cols: 2, title: "Insert 5 into a min heap: heapify up (3 swaps)" }));
  const ext = extractSteps(MIN, "min");
  assert.deepEqual(finalArray(ext, []), [15, 20, 50, 30, 40, 100]);
  save(slug, "heap-extract-min", compose(frames(ext, "remove 10, move 100 to the root"), { cols: 2, title: "Extract min: heapify down (2 swaps)" }));

  // 8. Build heap bottom-up from [4, 10, 3, 5, 1].
  const bs = buildSteps([4, 10, 3, 5, 1], "min");
  assert.deepEqual(finalArray(bs, []), [1, 4, 3, 5, 10]);
  const bf = [heapPanel([4, 10, 3, 5, 1], "1. input as a complete tree; start at index 1", { hi: [1], gapX: 46 })];
  bs.filter(s => s.swap).forEach(s => bf.push(heapPanel(s.a, `${bf.length + 1}. swap ${s.a[s.swap![1]]} ↔ ${s.a[s.swap![0]]} (indices ${s.swap![1]}, ${s.swap![0]})`, { hi: s.hi, gapX: 46 })));
  bf.push(heapPanel(bs.at(-1)!.a, `${bf.length + 1}. min heap: [1, 4, 3, 5, 10]`, { hi: [0], gapX: 46 }));
  save(slug, "build-heap", compose(bf, { cols: 2, title: "Build a min heap bottom-up from [4, 10, 3, 5, 1]" }));

  // 9. Heap sort: state after building the max heap and after each extraction.
  const ss = sortSteps([4, 10, 3, 5, 1]);
  assert.deepEqual(finalArray(ss, []), [1, 3, 4, 5, 10]);
  const marks = ss.map((_, k) => k).filter(k => k + 1 === ss.length || (ss[k + 1].swap?.[0] === 0 && ss[k + 1].size < ss[k].size));
  const sf = marks.map((k, n) => {
    const s = ss[k];
    const cap = n === 0 ? "max heap built" : s.size === 0 ? "sorted" : `${s.a[s.size]} placed; heap size ${s.size}`;
    return heapPanel(s.a, `${n + 1}. ${cap}`, { size: s.size, gapX: 46 });
  });
  save(slug, "heap-sort", compose(sf, { cols: 3, title: "Heap sort [4, 10, 3, 5, 1]: green cells are the sorted part" }));
}

// ---------- Maximum depth / height of a binary tree ----------
{
  const slug = "maximum-depth-of-binary-tree";
  const intro = fromLevelOrder([1, 2, 3, 4, null, null, null, 5]);
  const dry = fromLevelOrder([1, 2, 3, 4]);
  assert.equal(treeHeight(intro), 3);

  // 1. Depth and height of every node.
  {
    const d = depths(intro);
    const h = heights(intro);
    const path = deepestPath(intro, intro.root!);
    const halo = (x: number, y: number, s: string) =>
      `<text x="${x}" y="${y}" font-size="11.5" font-weight="600" fill="${C.accentDark}" text-anchor="middle" stroke="#fff" stroke-width="5" paint-order="stroke">${esc(s)}</text>`;
    const p = treePanel(intro, undefined, { gapX: 76, gapY: 84, extraH: 22, edge: onPath(pathKey(path)), style: i => (path.includes(i) ? "visited" : undefined) }, P =>
      reachable(intro).map(i => halo(P.get(i)![0], P.get(i)![1] + 36, `depth ${d.get(i)} · height ${h.get(i)}`)).join("")
    );
    p.body += text(p.w / 2, p.h + 4, "Longest root-to-leaf path 1 → 2 → 4 → 5: height 3 edges = maximum depth 4 nodes", { size: 12.5, weight: 600 });
    p.h += 16;
    save(slug, "depth-and-height", compose([p], { title: "Depth is measured from the root down; height from a node down" }));
  }

  // 2. Balanced vs skewed.
  const shapes: [string, (number | null)[]][] = [
    ["Balanced", [1, 2, 3, 4, 5, 6, 7]],
    ["Left-skewed", [1, 2, null, 3, null, 4]],
    ["Right-skewed", [1, null, 2, null, 3, null, 4]],
  ];
  save(slug, "balanced-vs-skewed", compose(shapes.map(([name, arr]) => {
    const t = fromLevelOrder(arr);
    return treePanel(t, `${name}: height ${treeHeight(t)}, max depth ${treeHeight(t) + 1}`, { gapX: 44, gapY: 58 });
  }), { title: "Same idea, different shapes: 7 nodes give depth 3, 4 nodes in a chain give depth 4" }));

  // 3. Recursive call tree with return values, nullptr calls included.
  {
    const ct = structuredClone(dry);
    const nulls = new Set<number>();
    for (const i of reachable(dry))
      for (const side of ["left", "right"] as const)
        if (dry.nodes[i][side] === null) {
          const k = ct.nodes.push({ label: "∅", left: null, right: null }) - 1;
          ct.nodes[i][side] = k;
          nulls.add(k);
        }
    const ret = recursionSteps(dry).at(-1)!.returned;
    const p = treePanel(ct, undefined, { gapX: 44, gapY: 70, badge: i => String(nulls.has(i) ? 0 : ret[i]), style: i => (nulls.has(i) ? "faded" : undefined) });
    p.body += text(p.w / 2, p.h + 4, "∅ = maxDepth(nullptr) returns 0 · badge = value returned by that call", { size: 12, fill: C.muted });
    p.h += 16;
    save(slug, "recursive-call-tree", compose([p], { title: "Every call on tree 1(2(4), 3), with the value it returns" }));
  }

  // 4. Call stack snapshots while the recursion runs and unwinds.
  {
    const steps = recursionSteps(dry);
    const L = (i: number) => dry.nodes[i].label;
    const deepest = steps.findIndex(st => st.stack.length === Math.max(...steps.map(x => x.stack.length)));
    const picks = [deepest, ...steps.map((st, k) => (st.ret !== undefined && st.line === 6 ? k : -1)).filter(k => k >= 0)];
    const frame = (f: (typeof steps)[0]["stack"][0]) => (f.node === null ? `maxDepth(∅) ← ${f.side} of ${L(f.parent!)}` : `maxDepth(${L(f.node)})  L=${f.left ?? "?"}  R=${f.right ?? "?"}`);
    const panels: Panel[] = picks.map((k, n) => {
      const st = n === 0 ? steps[k] : steps[Math.min(k + 1, steps.length - 1)]; // after the caller stores the value
      const why = steps[k];
      const fr = st.stack;
      const H = 4 * 30 + 20;
      let body = "";
      fr.forEach((f, j) => {
        const y = H - 30 * (j + 1);
        const top = j === fr.length - 1;
        body += `<rect x="6" y="${y}" width="196" height="26" rx="4" fill="${top ? C.soft : "#fff"}" stroke="${top ? C.accent : C.ink}" stroke-width="1.5"/>` + text(104, y + 17, frame(f), { size: 11.5, weight: top ? 700 : 500 });
      });
      if (!fr.length) body += text(104, H - 14, "(stack empty)", { size: 12, fill: C.muted });
      const label = n === 0 ? "deepest point: 4 calls active" : `maxDepth(${why.note.match(/maxDepth\((\d)\) is done/)![1]}) returns ${why.ret}`;
      return { w: 208, h: H + 6, body, caption: `${n + 1}. ${label}` };
    });
    save(slug, "recursion-stack", compose(panels, { cols: 5, title: "The call stack grows on the way down and returns values on the way up" }));
  }

  // 5. Iterative DFS: stack of (node, depth) after every pop.
  {
    const steps = dfsSteps(dry);
    const L = (i: number) => dry.nodes[i].label;
    const rows = steps.slice(1, -1).map((st, k) => {
      const popped = st.note.match(/Pop \((\d+), (\d+)\)/)!;
      const y = 44 + k * 28;
      return text(8, y, `${k + 1}.`, { size: 12, fill: C.muted, anchor: "start" }) +
        text(34, y, `(${popped[1]}, ${popped[2]})`, { size: 13, weight: 700, fill: C.accentDark, anchor: "start" }) +
        text(112, y, `[ ${st.stack.map(([i, d]) => `(${L(i)}, ${d})`).join(" ")} ]`, { size: 13, anchor: "start" }) +
        text(300, y, String(st.best), { size: 13, weight: 700, anchor: "start" });
    });
    const table: Panel = { w: 340, h: 50 + rows.length * 28, body: [[8, "#"], [34, "pop"], [112, "stack after (top at right)"], [300, "max"]].map(([x, h]) => text(x as number, 18, h as string, { size: 12, fill: C.muted, weight: 600, anchor: "start" })).join("") + rows.join(""), caption: "Answer: 3" };
    const tree = treePanel(dry, "Tree 1(2(4), 3)", { gapX: 50, gapY: 64, badge: i => String(depths(dry).get(i)! + 1) });
    save(slug, "dfs-stack", compose([tree, table], { title: "Iterative DFS: each stack entry carries its own depth (badges = depth in nodes)" }));
  }

  // 6. BFS: one level at a time.
  {
    const steps = bfsSteps(intro);
    const L = (i: number) => intro.nodes[i].label;
    const levels = steps.filter(st => st.note.startsWith("levelSize")).map(st => st.level);
    assert.equal(levels.length, 4);
    let P!: Map<number, [number, number]>;
    const p = treePanel(intro, undefined, { gapX: 60, gapY: 60, pad: 40 }, m => ((P = m), ""));
    const W = p.w + 250;
    const bands = levels.map((lv, k) => {
      const y = P.get(lv[0])![1];
      return `<rect x="8" y="${y - 25}" width="${W - 16}" height="50" rx="10" fill="${k % 2 ? "#f0fdf4" : "#f9fafb"}"/>` +
        text(W - 14, y - 3, `queue: [ ${lv.map(L).join(", ")} ]`, { size: 12, weight: 600, anchor: "end" }) +
        text(W - 14, y + 14, `after this level: depth = ${k + 1}`, { size: 12, fill: C.accentDark, weight: 600, anchor: "end" });
    }).join("");
    save(slug, "bfs-levels", compose([{ w: W, h: p.h, body: bands + `<g transform="translate(10,0)">${p.body}</g>` }], { title: "BFS: one full level per loop iteration, depth + 1 after each level" }));
  }
}

// ---------- Graph interview questions & graph exam questions ----------
{
  type Ex = { edges: string; directed?: boolean; weighted?: boolean; pos: [number, number][] };
  const load = (x: Ex): WGraph => {
    const g = parseGraph(x.edges, !!x.directed, !!x.weighted);
    if (typeof g === "string") throw new Error(g);
    assert.equal(g.n, x.pos.length);
    return g;
  };
  const end = (x: Ex, a: GraphAlgo, s = 0, t = x.pos.length - 1) => runGraph(load(x), a, s, t).at(-1)!;
  interface GOpts {
    used?: number[];
    faded?: number[];
    cut?: number[];
    style?: (i: number) => Style | undefined;
    under?: (i: number) => string | undefined;
    fill?: (i: number) => string | undefined;
    sx?: number;
    sy?: number;
    behind?: (P: [number, number][]) => string;
  }
  /** Any WGraph: arrows for directed edges, numbers for weighted ones. */
  const gp = (x: Ex, caption: string | undefined, o: GOpts = {}): Panel => {
    const g = load(x);
    const P = x.pos.map(([a, b]) => [40 + a * (o.sx ?? 92), 44 + b * (o.sy ?? 74)] as [number, number]);
    let body = o.behind?.(P) ?? "";
    g.edges.forEach(([u, v, w], e) => {
      const [x1, y1] = P[u];
      const [x2, y2] = P[v];
      const d = Math.hypot(x2 - x1, y2 - y1);
      const [dx, dy] = [(x2 - x1) / d, (y2 - y1) / d];
      const on = o.used?.includes(e);
      const col = on ? C.accent : o.cut?.includes(e) ? C.red : o.faded?.includes(e) ? "#d1d5db" : C.edge;
      const tip = g.directed ? 9 : 0;
      const [ax, ay, bx, by] = [x1 + dx * R, y1 + dy * R, x2 - dx * (R + tip), y2 - dy * (R + tip)];
      body += `<line x1="${ax.toFixed(1)}" y1="${ay.toFixed(1)}" x2="${bx.toFixed(1)}" y2="${by.toFixed(1)}" stroke="${col}" stroke-width="${on || o.cut?.includes(e) ? 4 : 2}"${o.faded?.includes(e) || o.cut?.includes(e) ? ' stroke-dasharray="5 4"' : ""}/>`;
      if (g.directed) {
        const [tx, ty] = [bx + dx * 8, by + dy * 8];
        const q = (s: number) => `${(bx - dx * 3 - s * dy * 6).toFixed(1)},${(by - dy * 3 + s * dx * 6).toFixed(1)}`;
        body += `<polygon points="${tx.toFixed(1)},${ty.toFixed(1)} ${q(1)} ${q(-1)}" fill="${col}"/>`;
      }
      if (g.weighted) {
        const [mx, my] = [ax + (bx - ax) * 0.42 - dy * 16, ay + (by - ay) * 0.42 + dx * 16];
        body += `<rect x="${mx - 10}" y="${my - 9}" width="20" height="18" rx="4" fill="#fff"/>` + text(mx, my + 5, String(w), { size: 14, weight: 700, fill: on ? C.accentDark : C.ink });
      }
    });
    let ns = scene(P.map(([a, b], i) => ({ x: a, y: b, label: nameOf(g, i), style: o.style?.(i) })), []);
    if (o.fill) P.forEach(([a, b], i) => {
      const f = o.fill!(i);
      if (f) ns += `<circle cx="${a}" cy="${b}" r="${R}" fill="${f}" stroke="${C.ink}" stroke-width="2.5"/>${text(a, b + 5, nameOf(g, i), { size: 15, weight: 600 })}`;
    });
    P.forEach(([a, b], i) => {
      const u = o.under?.(i);
      if (u) ns += `<rect x="${a - u.length * 3.6 - 4}" y="${b + R + 3}" width="${u.length * 7.2 + 8}" height="16" rx="4" fill="#fff"/>` + text(a, b + R + 15, u, { size: 12, weight: 700, fill: C.accentDark });
    });
    return { w: Math.max(...P.map(p => p[0])) + 40, h: Math.max(...P.map(p => p[1])) + (o.under ? 52 : 40), body: body + ns, caption };
  };
  const rest = (x: Ex, used: number[]) => load(x).edges.map((_, i) => i).filter(i => !used.includes(i));
  const grid = (rows: string[], size: number, cell: (r: number, c: number, ch: string) => { fill: string; t?: string; col?: string }): Panel => ({
    w: rows[0].length * size + 20,
    h: rows.length * size + 20,
    body: rows.map((row, r) => [...row].map((ch, c) => {
      const k = cell(r, c, ch);
      return `<rect x="${10 + c * size}" y="${10 + r * size}" width="${size}" height="${size}" fill="${k.fill}" stroke="${C.ink}" stroke-width="1.5"/>` +
        (k.t ? text(10 + c * size + size / 2, 10 + r * size + size / 2 + 5, k.t, { size: 14, weight: 700, fill: k.col }) : "");
    }).join("")).join(""),
  });
  const tableText = (rows: string[][], colW: number[], caption?: string, hot?: (r: number, c: number) => boolean): Panel => {
    const X = colW.map((_, i) => 10 + colW.slice(0, i).reduce((a, b) => a + b, 0));
    return {
      w: colW.reduce((a, b) => a + b, 0) + 20,
      h: rows.length * 28 + 20,
      caption,
      body: rows.map((row, r) => row.map((t, c) =>
        `<rect x="${X[c]}" y="${10 + r * 28}" width="${colW[c]}" height="28" fill="${hot?.(r, c) ? C.soft : r === 0 || c === 0 ? "#f3f4f6" : "#fff"}" stroke="#9ca3af"/>` +
        text(X[c] + colW[c] / 2, 10 + r * 28 + 19, t, { size: 13.5, weight: r === 0 || c === 0 || hot?.(r, c) ? 700 : 500 })).join("")).join(""),
    };
  };
  const matrixTable = (x: Ex, caption: string) => {
    const t = end(x, "matrix").table!;
    return tableText([t.head, ...t.rows], t.head.map(() => 30), caption, (r, c) => r > 0 && c > 0 && t.rows[r - 1][c] !== "0");
  };
  const listTable = (x: Ex, caption: string) => {
    const t = end(x, "list").table!;
    return tableText(t.rows, [34, Math.max(...t.rows.map(r => r[1].length)) * 7.4 + 24], caption);
  };

  // Shared small shapes.
  const sq: [number, number][] = [[0, 0], [1.1, 0], [0, 1.1], [1.1, 1.1]];
  const small = { sx: 90, sy: 78 };
  const four = (edges: string, more: Partial<Ex> = {}): Ex => ({ edges, pos: sq, ...more });

  const iq = "graph-interview-questions";
  const ex = "graph-questions-university-exams";

  save(iq, "graph-types", compose([
    gp(four("0-1, 0-2, 1-3, 2-3"), "Undirected, cyclic", small),
    gp(four("0->1, 0->2, 1->3, 2->3", { directed: true }), "Directed, acyclic (DAG)", small),
    gp(four("0-1:5, 0-2:2, 1-3:1, 2-3:7", { weighted: true }), "Weighted", small),
    gp(four("0-1, 2-3"), "Disconnected, acyclic", small),
  ], { cols: 2, title: "Four small graphs, four sets of properties" }));

  const A = GX.GRAPH_A;
  const compFill = (x: Ex) => {
    const b = end(x, "components").badges;
    return (i: number) => ({ C1: C.soft, C2: "#dbeafe", C3: "#fef3c7" })[b[i]];
  };
  save(iq, "example-graph", compose([gp(A, undefined)], { title: "Graph A: 9 vertices, 8 edges, 3 components" }));
  save(iq, "adjacency-list-vs-matrix", compose([listTable(A, "Adjacency list: 2E = 16 entries"), matrixTable(A, "Adjacency matrix: V² = 81 cells")], { title: "Graph A stored two ways" }));
  save(iq, "connected-components", compose([gp(A, undefined, { fill: compFill(A) })], { title: "Each new DFS start colours one component" }));

  {
    const p = end(A, "path", 0, 5);
    assert.match(p.note, /0 → 1 → 3 → 5, 3 edges/);
    const b = end(A, "bfs").badges;
    save(iq, "bfs-shortest-path", compose([gp(A, undefined, { used: p.used, style: i => ([0, 1, 3, 5].includes(i) ? "visited" : undefined), under: i => (b[i] ? b[i].replace("d=", "dist ") : "unreached") })], { title: "BFS distances from 0 and the path 0 → 1 → 3 → 5" }));
  }
  {
    const u = end(A, "cycle");
    const d = end(GX.GRAPH_CYCLE, "cycle");
    assert.match(u.note, /0 – 1 – 3 – 2 – 0/);
    assert.match(d.note, /2 → 4 → 5 → 2/);
    save(iq, "cycle-detection", compose([
      gp(A, "Undirected: 2 meets visited 0, not its parent", { used: u.used, sx: 74 }),
      gp(GX.GRAPH_CYCLE, "Directed: 5 → 2 hits a gray vertex", { used: d.used, under: i => d.badges[i], sx: 96, sy: 80 }),
    ], { title: "Two different rules for finding a cycle" }));
  }
  save(iq, "bipartite-graph", compose([
    gp({ edges: "0-3, 0-4, 1-3, 1-5, 2-4, 2-5", pos: [[0, 0], [1.2, 0], [2.4, 0], [0, 1.6], [1.2, 1.6], [2.4, 1.6]] }, "Bipartite: a 6-cycle", { fill: i => (i < 3 ? C.soft : "#fef3c7") }),
    gp({ edges: "0-1, 1-2, 0-2", pos: [[0, 1.4], [0.8, 0], [1.6, 1.4]] }, "Not bipartite: odd cycle", { fill: i => [C.soft, "#fef3c7", C.redSoft][i], cut: [1] }),
  ], { title: "Two colours are enough only without odd cycles" }));

  {
    const rows = ["11000", "11001", "00100", "00011"];
    const id = rows.map(r => [...r].map(() => 0));
    let k = 0;
    const flood = (r: number, c: number): void => {
      if (rows[r]?.[c] !== "1" || id[r][c]) return;
      id[r][c] = k;
      for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) flood(r + a, c + b);
    };
    rows.forEach((row, r) => [...row].forEach((ch, c) => ch === "1" && !id[r][c] && (k++, flood(r, c))));
    assert.equal(k, 4);
    save(iq, "number-of-islands", compose([grid(rows, 46, (r, c, ch) => ({ fill: ch === "1" ? [C.soft, "#fef3c7", "#ede9fe", "#fee2e2"][id[r][c] - 1] : "#e0f2fe", t: ch === "1" ? `#${id[r][c]}` : "" }))], { title: "4 islands (diagonals do not join)" }));
  }
  {
    const rows = [".#...", ".#.#.", "...#.", ".###.", ".#..."];
    const dist = rows.map(r => [...r].map(() => -1));
    const q: [number, number][] = [[0, 0]];
    dist[0][0] = 0;
    for (const [r, c] of q)
      for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]])
        if (rows[r + a]?.[c + b] === "." && dist[r + a][c + b] < 0) {
          dist[r + a][c + b] = dist[r][c] + 1;
          q.push([r + a, c + b]);
        }
    assert.equal(dist[4][4], 12);
    const path = new Set<string>();
    let [r, c] = [4, 4];
    while (dist[r][c] > 0) {
      path.add(`${r},${c}`);
      [r, c] = [[r + 1, c], [r - 1, c], [r, c + 1], [r, c - 1]].find(([a, b]) => dist[a]?.[b] === dist[r][c] - 1) as [number, number];
    }
    path.add("0,0");
    save(iq, "grid-shortest-path", compose([grid(rows, 46, (y, x, ch) => ({ fill: ch === "#" ? "#374151" : path.has(`${y},${x}`) ? C.soft : "#fff", t: ch === "#" ? "" : String(dist[y][x]) }))], { title: "BFS distance of every open cell" }));
  }
  {
    const o = end(GX.GRAPH_DAG, "topo");
    assert.equal(o.done.join(" "), "2 5 0 3 4 1");
    save(iq, "topological-sort", compose([gp(GX.GRAPH_DAG, "One valid order: 2, 5, 0, 3, 4, 1", { under: i => `#${o.done.indexOf(i) + 1}` })], { title: "Topological order: each arrow points forward" }));
    const sem: Record<number, number> = { 2: 1, 5: 1, 0: 2, 3: 2, 4: 3, 1: 4 };
    save(iq, "course-schedule", compose([gp({ ...GX.GRAPH_DAG, pos: [[1.4, 0], [4.2, 0.8], [0, 0], [1.4, 1.6], [2.8, 0.8], [0, 1.6]] }, undefined, {
      behind: P => [1, 2, 3, 4].map(s => {
        const x = P[Number(Object.keys(sem).find(k => sem[Number(k)] === s))][0];
        return `<rect x="${x - 34}" y="4" width="68" height="216" rx="10" fill="${s % 2 ? "#f0fdf4" : "#f3f4f6"}"/>` + text(x, 208, `Sem ${s}`, { size: 12.5, weight: 700, fill: C.accentDark });
      }).join(""),
    })].map(p => ({ ...p, h: 226 })), { title: "Course plan: 4 semesters" }));
  }
  {
    const words = ["cold", "cord", "card", "word", "ward", "warm", "worm"];
    const pos: [number, number][] = [[0, 1], [1.2, 1], [2.4, 0], [2.4, 2], [3.6, 1], [4.8, 1], [3.6, 2]];
    const P = pos.map(([a, b]) => [50 + a * 92, 40 + b * 66] as [number, number]);
    const near = (a: string, b: string) => [...a].filter((ch, i) => ch !== b[i]).length === 1;
    const path = ["cold", "cord", "card", "ward", "warm"];
    let body = "";
    words.forEach((a, i) => words.forEach((b, j) => {
      if (i >= j || !near(a, b)) return;
      const on = Math.abs(path.indexOf(a) - path.indexOf(b)) === 1 && path.includes(a) && path.includes(b);
      body += `<line x1="${P[i][0]}" y1="${P[i][1]}" x2="${P[j][0]}" y2="${P[j][1]}" stroke="${on ? C.accent : C.edge}" stroke-width="${on ? 4 : 2}"/>`;
    }));
    words.forEach((w, i) => (body += `<rect x="${P[i][0] - 28}" y="${P[i][1] - 16}" width="56" height="32" rx="8" fill="${path.includes(w) ? C.soft : "#fff"}" stroke="${path.includes(w) ? C.accent : C.ink}" stroke-width="2"/>${text(P[i][0], P[i][1] + 5, w, { size: 14.5, weight: 600 })}`));
    save(iq, "word-ladder", compose([{ w: 545, h: 210, body }], { title: "Words are vertices; one-letter changes are edges" }));
  }
  {
    const W = GX.GRAPH_WEIGHTED;
    const d = runGraph(load(W), "dijkstra", 0, 0).at(-1)!;
    assert.deepEqual(d.badges, ["0", "3", "1", "8", "11", "15"]);
    assert.match(end(W, "dijkstra", 0, 5).note, /0 → 2 → 1 → 3 → 5, total 15/);
    save(iq, "dijkstra-shortest-path-tree", compose([gp(W, undefined, { used: d.used, under: i => `dist ${d.badges[i]}` })], { title: "Dijkstra from 0: shortest path tree" }));
    const k = end(W, "kruskal");
    assert.match(k.note, /MST weight = 17/);
    assert.deepEqual([...k.used].sort(), [...end(W, "prim").used].sort());
    save(iq, "minimum-spanning-tree", compose([gp(W, "MST: total weight 17", { used: k.used, faded: rest(W, k.used), sx: 84 }), gp(W, "Shortest path tree from 0", { used: d.used, faded: rest(W, d.used), sx: 84 })], { title: "An MST is not a shortest path tree" }));
  }
  {
    const B = GX.GRAPH_BRIDGES;
    const g = load(B);
    const comps = (dropV: number, dropE: number) => {
      const root = Array.from({ length: g.n }, (_, i) => i);
      const f = (x: number): number => (root[x] === x ? x : f(root[x]));
      g.edges.forEach(([u, v], i) => i !== dropE && u !== dropV && v !== dropV && (root[f(u)] = f(v)));
      return root.filter((_, i) => i !== dropV && f(i) === i).length;
    };
    const bridges = g.edges.map((_, i) => i).filter(i => comps(-1, i) > 1);
    const cuts = Array.from({ length: g.n }, (_, i) => i).filter(v => comps(v, -1) > 1);
    assert.deepEqual(bridges.map(i => g.edges[i].slice(0, 2).join("-")), ["1-3", "5-6"]);
    assert.deepEqual(cuts, [1, 3, 5]);
    save(iq, "bridges-articulation-points", compose([gp(B, "Red dashed edges: bridges. Green vertices: articulation points", { cut: bridges, style: i => (cuts.includes(i) ? "current" : undefined) })], { title: "Single points of failure" }));
  }
  save(iq, "strongly-connected-components", compose([gp(GX.GRAPH_SCC, undefined, { fill: i => (i < 3 ? C.soft : i < 6 ? "#fef3c7" : "#dbeafe") })], { title: "Three strongly connected components" }));
  {
    const nodes = (P: [number, number][], hot: number[] = []) => P.map(([x, y], i) => ({ x, y, label: String(i), style: (hot.includes(i) ? "visited" : undefined) as Style | undefined }));
    const P1: [number, number][] = [[40, 40], [40, 110], [120, 40], [120, 110], [200, 40]];
    const P2: [number, number][] = [[80, 40], [40, 110], [120, 110], [120, 180], [200, 40]];
    const e = (P: [number, number][], prs: [number, number][]): SEdge[] => prs.map(([a, b]) => ({ a: P[a], b: P[b] }));
    save(iq, "disjoint-set-union", compose([
      { w: 240, h: 210, body: scene(nodes(P1, [0, 2]), e(P1, [[0, 1], [2, 3]])), caption: "After unite(0,1), unite(2,3)" },
      { w: 240, h: 210, body: scene(nodes(P2, [0]), e(P2, [[0, 1], [0, 2], [2, 3]])), caption: "unite(1,3): root 2 joins root 0" },
    ], { title: "DSU stores each set as a tree with a root" }));
  }

  // ----- Exam article -----
  save(ex, "exam-graphs", compose([
    gp(GX.EXAM_GRAPH, "G1: undirected", { sx: 86 }),
    gp(GX.EXAM_DIGRAPH, "G2: directed", { sx: 78 }),
    gp(GX.EXAM_FOREST, "G3: undirected", { sx: 74 }),
    gp(GX.EXAM_WEIGHTED, "G4: weighted", { sx: 92 }),
  ], { cols: 2, sketch: true, title: "The four exam graphs" }));
  save(ex, "graph-types", compose([
    gp(four("A-B, A-C, B-D, C-D"), "Undirected", small),
    gp(four("A->B, A->C, B->D, C->D", { directed: true }), "Directed", small),
    gp(four("A-B:5, A-C:2, B-D:1, C-D:7", { weighted: true }), "Weighted", small),
    gp(four("A-B, A-C, B-C, C-D"), "Cyclic (A–B–C–A)", { ...small, used: [0, 1, 2] }),
    gp(four("A-B, A-C, C-D"), "Acyclic and connected: a tree", small),
    gp(four("A-B, C-D"), "Disconnected", small),
  ], { cols: 3, title: "Types of graphs" }));
  {
    const multi = gp(four("A-B, A-C, B-D"), "Multigraph (not simple)", small);
    // Parallel A–C edges and a loop at D.
    const [ax, ay, cy] = [40, 44, 44 + 1.1 * 78];
    const dx = 40 + 99;
    multi.body = `<path d="M${ax - 8} ${ay + 17}Q${ax - 34} ${(ay + cy) / 2} ${ax - 8} ${cy - 17}" fill="none" stroke="${C.accent}" stroke-width="3"/>` +
      `<path d="M${dx + 14} ${cy - 13}C${dx + 46} ${cy - 40} ${dx + 46} ${cy + 40} ${dx + 14} ${cy + 13}" fill="none" stroke="${C.accent}" stroke-width="3"/>` + multi.body;
    multi.w += 20;
    save(ex, "special-graphs", compose([
      gp(four("A-B, A-C, A-D, B-C, B-D, C-D"), "Complete graph K4: 6 edges", small),
      gp({ edges: "A-D, A-E, B-D, B-E, C-D, C-E", pos: [[0, 0], [1, 0], [2, 0], [0.5, 1.2], [1.5, 1.2]] }, "Complete bipartite K3,2", { fill: i => (i < 3 ? C.soft : "#fef3c7"), sx: 74 }),
      gp(four("A->B, A->C, B->D, C->D, A->D", { directed: true }), "DAG: no directed cycle", small),
      multi,
    ], { cols: 2, title: "Special graphs in exam definitions" }));
  }
  save(ex, "adjacency-list-vs-matrix", compose([gp(GX.EXAM_GRAPH, "G1", { sx: 74 }), listTable(GX.EXAM_GRAPH, "Adjacency list"), matrixTable(GX.EXAM_GRAPH, "Adjacency matrix")], { title: "Representing G1" }));
  {
    const b = end(GX.EXAM_GRAPH, "bfs");
    const d = end(GX.EXAM_GRAPH, "dfs");
    assert.equal(b.done.join(""), "013245"); // A B D C E F
    assert.match(d.note, /A B C E D F/);
    save(ex, "bfs-dfs-trees", compose([
      gp(GX.EXAM_GRAPH, "BFS tree: A B D C E F", { used: b.used, faded: rest(GX.EXAM_GRAPH, b.used), under: i => b.badges[i].replace("d=", "level "), sx: 86, sy: 80 }),
      gp(GX.EXAM_GRAPH, "DFS tree: A B C E D F", { used: d.used, faded: rest(GX.EXAM_GRAPH, d.used), under: i => `visit ${d.badges[i]}`, sx: 86, sy: 80 }),
    ], { title: "BFS and DFS spanning trees of G1 from A" }));
  }
  save(ex, "connected-components", compose([gp(GX.EXAM_FOREST, undefined, { fill: compFill(GX.EXAM_FOREST) })], { title: "G3 has three connected components" }));
  {
    const o = end(GX.EXAM_DIGRAPH, "topo");
    assert.equal(o.done.map(i => "ABCDEF"[i]).join(" "), "E A B F C D");
    save(ex, "topological-sort", compose([gp(GX.EXAM_DIGRAPH, "Order: E, A, B, F, C, D", { under: i => `#${o.done.indexOf(i) + 1}` })], { title: "Topological order of G2" }));
  }
  {
    const W = GX.EXAM_WEIGHTED;
    const d = runGraph(load(W), "dijkstra", 0, 0).at(-1)!;
    assert.deepEqual(d.badges, ["0", "2", "4", "8", "9"]);
    const k = end(W, "kruskal");
    assert.match(k.note, /MST weight = 11/);
    assert.deepEqual([...k.used].sort(), [...end(W, "prim").used].sort());
    save(ex, "dijkstra", compose([gp(W, "Final distances from A", { used: d.used, faded: rest(W, d.used), under: i => `dist ${d.badges[i]}` })], { title: "Dijkstra on G4" }));
    save(ex, "minimum-spanning-tree", compose([gp(W, "G4"), gp(W, "MST: 1 + 2 + 3 + 5 = 11", { used: k.used, faded: rest(W, k.used) })], { title: "A graph and its minimum spanning tree" }));
  }
}

process.stdout.write(`wrote ${written.length} diagrams\n${written.join("\n")}\n`);
