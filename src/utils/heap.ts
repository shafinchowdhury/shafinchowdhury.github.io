// Binary heap engine shared by the interactive HeapLab and the static diagram
// generator (scripts/tree-diagrams.ts). Every operation records one Step per
// comparison or swap, so the visualisations replay the real algorithm state.

export type HeapKind = "min" | "max";

export interface HeapStep {
  /** Array snapshot after this step. */
  a: number[];
  /** Heap size: a[0..size) is the heap; a[size..] is the sorted part (heap sort). */
  size: number;
  /** Indices being compared or inspected. */
  hi: number[];
  /** Indices swapped in this step (already swapped in `a`). */
  swap?: [number, number];
  note: string;
}

export const parentOf = (i: number) => Math.floor((i - 1) / 2);
export const leftOf = (i: number) => 2 * i + 1;
export const rightOf = (i: number) => 2 * i + 2;

/** True when x belongs above y: smaller for a min heap, larger for a max heap. */
const above = (kind: HeapKind, x: number, y: number) =>
  kind === "min" ? x < y : x > y;
const cmp = (kind: HeapKind) => (kind === "min" ? "<" : ">");
const notCmp = (kind: HeapKind) => (kind === "min" ? "≥" : "≤");

/** Index of the first child that breaks the heap property, or -1 if a[0..n) is a heap. */
export function violation(a: number[], kind: HeapKind, n = a.length): number {
  for (let i = 1; i < n; i++) if (above(kind, a[i], a[parentOf(i)])) return i;
  return -1;
}

type Rec = (s: Omit<HeapStep, "a" | "size">) => void;
const recorder =
  (steps: HeapStep[], a: number[], size: () => number): Rec =>
  s =>
    steps.push({ a: [...a], size: size(), ...s });

function siftUp(a: number[], i: number, kind: HeapKind, rec: Rec) {
  while (i > 0) {
    const p = parentOf(i);
    if (!above(kind, a[i], a[p])) {
      rec({
        hi: [i, p],
        note: `Compare ${a[i]} (index ${i}) with its parent ${a[p]} (index ${p}): ${a[i]} ${notCmp(kind)} ${a[p]}, so the heap property holds. Stop.`,
      });
      return;
    }
    const msg = `Compare ${a[i]} (index ${i}) with its parent ${a[p]} (index ${p}): ${a[i]} ${cmp(kind)} ${a[p]}, so swap them.`;
    [a[i], a[p]] = [a[p], a[i]];
    rec({ hi: [p], swap: [i, p], note: msg });
    i = p;
  }
  rec({
    hi: [0],
    note: `${a[0]} reached the root (index 0). Heapify up is done.`,
  });
}

function siftDown(a: number[], i: number, n: number, kind: HeapKind, rec: Rec) {
  for (;;) {
    const l = leftOf(i);
    const r = rightOf(i);
    if (l >= n) {
      rec({
        hi: [i],
        note: `Index ${i} has no children inside the heap (2·${i}+1 = ${l} ≥ size ${n}). Heapify down is done.`,
      });
      return;
    }
    let best = l;
    if (r < n && above(kind, a[r], a[l])) best = r;
    const kids =
      r < n
        ? `children ${a[l]} (index ${l}) and ${a[r]} (index ${r})`
        : `only child ${a[l]} (index ${l})`;
    const pick =
      r < n
        ? ` The ${kind === "min" ? "smaller" : "larger"} child is ${a[best]}.`
        : "";
    if (!above(kind, a[best], a[i])) {
      rec({
        hi: [i, l, ...(r < n ? [r] : [])],
        note: `${a[i]} (index ${i}) vs ${kids}.${pick} ${a[i]} ${kind === "min" ? "≤" : "≥"} ${a[best]}, so the heap property holds. Stop.`,
      });
      return;
    }
    const msg = `${a[i]} (index ${i}) vs ${kids}.${pick} ${a[best]} ${cmp(kind)} ${a[i]}, so swap them.`;
    [a[i], a[best]] = [a[best], a[i]];
    rec({ hi: [best], swap: [i, best], note: msg });
    i = best;
  }
}

/** Insert v at the end, then heapify up. `a` must already be a heap. */
export function insertSteps(
  heap: number[],
  v: number,
  kind: HeapKind
): HeapStep[] {
  const a = [...heap, v];
  const steps: HeapStep[] = [];
  const rec = recorder(steps, a, () => a.length);
  rec({
    hi: [a.length - 1],
    note: `Place ${v} at the end of the array (index ${a.length - 1}), the next free spot in the bottom level.`,
  });
  siftUp(a, a.length - 1, kind, rec);
  return steps;
}

/** Remove the root, move the last element to the root, then heapify down. */
export function extractSteps(heap: number[], kind: HeapKind): HeapStep[] {
  if (heap.length === 0) return [];
  const a = [...heap];
  const steps: HeapStep[] = [];
  const rec = recorder(steps, a, () => a.length);
  const top = a[0];
  const last = a.pop() as number;
  if (a.length === 0) {
    rec({
      hi: [],
      note: `Remove the root ${top}. It was the only element, so the heap is now empty.`,
    });
    return steps;
  }
  a[0] = last;
  rec({
    hi: [0],
    note: `Remove the root ${top} (the ${kind}). Move the last element ${last} into the root so the tree stays complete.`,
  });
  siftDown(a, 0, a.length, kind, rec);
  return steps;
}

/** Bottom-up build heap: heapify down every internal node from the last one to the root. */
export function buildSteps(input: number[], kind: HeapKind): HeapStep[] {
  const a = [...input];
  const n = a.length;
  const steps: HeapStep[] = [];
  const rec = recorder(steps, a, () => n);
  const lastParent = Math.floor(n / 2) - 1;
  rec({
    hi: [],
    note:
      n < 2
        ? `With ${n} element${n ? "" : "s"} the array is already a heap.`
        : `Leaves (indices ${lastParent + 1} to ${n - 1}) are already heaps. Start at the last internal node, index ${lastParent} = ⌊${n}/2⌋ − 1.`,
  });
  for (let i = lastParent; i >= 0; i--) {
    rec({ hi: [i], note: `Heapify down from index ${i} (value ${a[i]}).` });
    siftDown(a, i, n, kind, rec);
  }
  if (n >= 2)
    rec({
      hi: [0],
      note: `Done. Every parent is ${kind === "min" ? "≤" : "≥"} its children, and the ${kind} ${a[0]} is at the root.`,
    });
  return steps;
}

/** In-place ascending heap sort with a max heap. */
export function sortSteps(input: number[]): HeapStep[] {
  const a = [...input];
  let size = a.length;
  const steps: HeapStep[] = [];
  const rec = recorder(steps, a, () => size);
  for (const s of buildSteps(a, "max")) steps.push(s);
  if (a.length) a.splice(0, a.length, ...steps.at(-1)!.a);
  while (size > 1) {
    const last = size - 1;
    const msg = `Swap the root ${a[0]} (the largest left) with the last heap element ${a[last]} (index ${last}). ${a[0]} is now in its final sorted place.`;
    [a[0], a[last]] = [a[last], a[0]];
    size--;
    rec({ hi: [last], swap: [0, last], note: msg });
    siftDown(a, 0, size, "max", rec);
  }
  if (a.length) {
    size = 0;
    rec({
      hi: [],
      note: `One element is left in the heap, and it is the smallest, so it is already in place. Sorted: ${a.join(", ")}.`,
    });
  }
  return steps;
}

/** Final array of the last step, or the input when there are no steps. */
export const finalArray = (steps: HeapStep[], fallback: number[]) =>
  steps.at(-1)?.a ?? fallback;
