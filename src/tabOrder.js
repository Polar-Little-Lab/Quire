export function tabOrder(ids, id, op, pinned = () => false) {
  const i = ids.indexOf(id),
    n = ids.length;
  if (i < 0) return { ids, id };
  const step = { forward: 1, back: -1, toStart: -1, toEnd: 1 }[op];
  if (step) {
    const ordered = ids.slice();
    let j = i;
    while (
      j + step >= 0 &&
      j + step < n &&
      !!pinned(id) === !!pinned(ids[j + step])
    ) {
      j += step;
      if (op === "forward" || op === "back") break;
    }
    ordered.splice(i, 1);
    ordered.splice(j, 0, id);
    return { ids: ordered, id };
  }
  const dest =
    { first: 0, last: n - 1, next: (i + 1) % n, prev: (i + n - 1) % n }[op] ??
    Number(op) - 1;
  return { ids, id: ids[dest] ?? id };
}
