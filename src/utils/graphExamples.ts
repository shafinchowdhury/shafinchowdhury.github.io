// Example graphs for the graph articles. The labs, the generated diagrams and
// the article text all describe these exact structures.
type Example = {
  edges: string;
  directed?: boolean;
  weighted?: boolean;
  start?: number;
  target?: number;
  pos: [number, number][];
};

// ---- Graph interview questions ----
/** Undirected, 9 vertices, 8 edges, 3 components, one cycle-rich component. */
export const GRAPH_A: Example = {
  edges: "0-1, 0-2, 1-3, 2-3, 2-4, 3-5, 4-5, 6-7, 8",
  target: 5,
  pos: [
    [0, 1],
    [1, 0],
    [1, 2],
    [2, 0],
    [2, 2],
    [3, 1],
    [4, 0],
    [4, 2],
    [5, 1],
  ],
};
/** Directed, contains the cycle 2 → 4 → 5 → 2. */
export const GRAPH_CYCLE: Example = {
  edges: "0->1, 0->2, 1->3, 2->3, 2->4, 4->5, 5->2",
  directed: true,
  pos: [
    [0, 1],
    [1, 0],
    [1, 1.7],
    [2.3, 0],
    [2.6, 1.1],
    [2.3, 2.4],
  ],
};
export const GRAPH_DAG: Example = {
  edges: "2->0, 5->0, 5->3, 0->4, 3->4, 4->1",
  directed: true,
  pos: [
    [1.2, 0.3],
    [3.4, 1],
    [0, 0],
    [1.2, 2],
    [2.3, 1],
    [0, 1.7],
  ],
};
export const GRAPH_WEIGHTED: Example = {
  edges: "0-1:4, 0-2:1, 1-2:2, 1-3:5, 2-3:8, 2-4:12, 3-4:3, 3-5:7, 4-5:6",
  weighted: true,
  target: 5,
  pos: [
    [0, 1],
    [1, 0],
    [1, 2],
    [2.4, 0],
    [2.4, 2],
    [3.4, 1],
  ],
};
export const GRAPH_BRIDGES: Example = {
  edges: "0-1, 0-2, 1-2, 1-3, 3-4, 3-5, 4-5, 5-6",
  pos: [
    [0, 0],
    [1, 1],
    [0, 2],
    [2, 1],
    [3, 0],
    [3, 2],
    [4, 2],
  ],
};
export const GRAPH_SCC: Example = {
  edges: "0->1, 1->2, 2->0, 2->3, 3->4, 4->5, 5->3, 5->6",
  directed: true,
  pos: [
    [0, 0],
    [0, 2],
    [1, 1],
    [2.1, 1],
    [3.1, 0],
    [3.1, 2],
    [4.2, 2],
  ],
};

// ---- University exam questions ----
export const EXAM_GRAPH: Example = {
  edges: "A-B, A-D, B-C, B-E, C-E, D-E, E-F",
  target: 5,
  pos: [
    [0, 0],
    [1.3, 0],
    [2.6, 0],
    [0, 1.4],
    [1.3, 1.4],
    [2.6, 1.4],
  ],
};
export const EXAM_DIGRAPH: Example = {
  edges: "A->C, A->F, B->C, C->D, E->A, E->B, F->D",
  directed: true,
  start: 4,
  pos: [
    [1, 0],
    [1, 2],
    [2, 1.8],
    [3, 1],
    [0, 1],
    [2, 0],
  ],
};
export const EXAM_FOREST: Example = {
  edges: "A-B, A-C, B-C, D-E, F-G, G-H",
  pos: [
    [0, 0],
    [1, 0],
    [0.5, 1],
    [1.9, 0],
    [1.9, 1],
    [2.8, 0],
    [3.8, 0],
    [3.3, 1],
  ],
};
export const EXAM_WEIGHTED: Example = {
  edges: "A-B:2, A-C:4, B-C:3, B-D:6, C-D:5, C-E:7, D-E:1",
  weighted: true,
  target: 4,
  pos: [
    [0, 1],
    [1, 0],
    [1, 2],
    [2.4, 0],
    [2.4, 2],
  ],
};
