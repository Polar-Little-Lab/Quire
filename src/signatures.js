const catalog = {
  "C++": [
    "printf(const char *format, ...)",
    "fprintf(FILE *stream, const char *format, ...)",
    "strlen(const char *str)",
    "malloc(size_t size)",
    "memcpy(void *dest, const void *src, size_t count)",
    "scanf(const char *format, ...)",
  ],
  Python: [
    "print(*objects, sep=' ', end='\\n', file=None, flush=False)",
    "len(obj)",
    "sorted(iterable, key=None, reverse=False)",
    "range(stop)",
    "range(start, stop, step=1)",
    "enumerate(iterable, start=0)",
    "open(file, mode='r', encoding=None)",
    "isinstance(object, classinfo)",
  ],
  JavaScript: [
    "setTimeout(callback, delay, ...args)",
    "setInterval(callback, delay, ...args)",
    "fetch(resource, options)",
    "stringify(value, replacer, space)",
    "parse(text, reviver)",
    "map(callback, thisArg)",
    "filter(callback, thisArg)",
    "reduce(callback, initialValue)",
    "slice(start, end)",
    "parseInt(string, radix)",
  ],
  Java: [
    "println(Object value)",
    "println(String value)",
    "substring(int beginIndex)",
    "substring(int beginIndex, int endIndex)",
    "valueOf(Object obj)",
    "valueOf(int i)",
    "parseInt(String s)",
    "parseInt(String s, int radix)",
  ],
  SQL: [
    "COUNT(expression)",
    "SUM(expression)",
    "SUBSTRING(string, start, length)",
    "COALESCE(value, ...)",
    "CONCAT(string, ...)",
    "ROUND(number, decimals)",
    "REPLACE(string, from, to)",
    "IFNULL(expression, fallback)",
  ],
  PHP: [
    "strlen(string $string)",
    "strpos(string $haystack, string $needle, int $offset = 0)",
    "strtolower(string $string)",
    "strtoupper(string $string)",
    "count(Countable|array $value)",
  ],
};
catalog.C = catalog["C++"];
catalog.TypeScript = catalog.JavaScript;
export function functionList(lang, doc, prefix, imported = []) {
  const result = new Set(
    [...imported, ...(catalog[lang] || [])]
      .filter((s) => s.toLowerCase().startsWith(prefix.toLowerCase()))
      .slice(0, 200),
  );
  for (let i = 1; i <= Math.min(doc.lines, 30000) && result.size < 200; i++) {
    const line = doc.line(i).text.slice(0, 500);
    const sig = line.match(
      /^\s*(?:(?:export|public|private|static|final|async|protected|override|inline)\s+)*(?:def|fn|function|func|fun|[a-zA-Z_$][\w$<>[\]]*)\s+([\p{L}_$][\p{L}\p{N}_$]*\s*\([^()]*\))/u,
    );
    if (
      sig &&
      !/^\s*(?:return|throw|new)\b/.test(line) &&
      sig[1].toLowerCase().startsWith(prefix.toLowerCase())
    )
      result.add(sig[1].replace(/\s+\(/, "("));
  }
  return [...result];
}
export function callContext(s) {
  const stack = [];
  let quote = "";
  for (let i = 0; i < s.length; i++) {
    const ch = s[i];
    if (quote) {
      if (ch === "\\") i++;
      else if (ch === quote) quote = "";
      continue;
    }
    if (ch === "'" || ch === '"' || ch === "`") quote = ch;
    else if (ch === "(")
      stack.push(
        s
          .slice(0, i)
          .match(/[\p{L}\p{N}_$]+\s*$/u)?.[0]
          .trim(),
      );
    else if (ch === ")") stack.pop();
  }
  return stack.at(-1) || s.match(/[\p{L}\p{N}_$]+$/u)?.[0];
}
