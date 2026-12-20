import { sample, newer, validatePlugin } from "./plugins.js";

const tool = (id, name, steps) => ({
  format: 1, author: "Quire", version: "1.0.0", id: "quire." + id, name, steps,
});
const replace = (find, value) => ({ kind: "rx", find, replace: value, rx: true });
export const catalog = [
  [sample, "tail", "빈 줄과 중복 행, 줄 끝의 공백을 제거합니다."],
  [tool("list", "목록 정렬", [{kind:"unique"}, {kind:"sort"}]), "down", "중복 행을 제거하고 문자 코드순으로 정렬합니다."],
  [tool("trim", "줄 끝 공백 제거", [{kind:"trim"}]), "fmt", "들여쓰기는 유지하고 줄 끝의 공백과 탭을 지웁니다."],
  [tool("tabs", "탭을 공백으로", [replace("\\t", "    ")]), "col", "탭 하나를 공백 네 칸으로 바꿉니다."],
  [tool("quote", "Markdown 인용문", [replace("^(.+)$", "> $1")]), "book", "내용이 있는 줄 앞에 인용 기호를 붙입니다."],
  [tool("lines", "쉼표 목록 펼치기", [replace(",[ \\t]*", "\n")]), "replace", "쉼표마다 줄을 나눕니다. 따옴표 안도 포함합니다."],
].map(([item, icon, description]) => ({ item: validatePlugin(item), icon, description }));

export function rows(installed, tab, query, available = catalog) {
  const source = tab === "installed" ? installed.map(item => {
    const entry=available.find(({item:x})=>x.id===item.id&&x.author===item.author&&x.version===item.version&&x.name===item.name);
    return {item,icon:entry?.icon||"plugins",description:entry?.description||""};
  }) : available;
  return source.map(entry => {
    const index = installed.findIndex(x => x.id === entry.item.id);
    const local = installed[index];
    const update = local && local.author === entry.item.author && newer(entry.item.version, local.version);
    return { ...entry, index, local, update };
  }).filter(({item,description,update}) =>
    (tab !== "updates" || update) &&
    [item.name, item.id, item.author, description].join(" ").toLowerCase().includes(query.trim().toLowerCase()));
}
