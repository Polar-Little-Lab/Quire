// Only command controls opt in. File names retain their full native titles.
const descriptions = {
  side: "왼쪽 문서 목록을 열거나 닫습니다.",
  tabOptions: "탭을 찾거나 고정합니다. 목록에서 탭 막대로 끌면 이동하고 본문으로 끌면 분할됩니다.",
  new: "빈 문서를 새 탭에서 엽니다.",
  open: "Mac에서 편집할 파일을 선택합니다.",
  save: "현재 문서의 변경 사항을 저장합니다.",
  find: "현재 문서에서 글자나 정규식을 찾습니다.",
  split: "편집 영역을 나누는 방향과 방법을 고릅니다.",
  help: "단축키와 정규식 예시, 자주 묻는 질문을 봅니다.",
  plugins: "설치한 확장을 실행하거나 새 확장을 찾습니다.",
  settings: "테마와 글자 크기, 화면 구성을 바꿉니다.",
  more: "기능 이름으로 명령을 찾아 실행합니다.",
  col: "여러 줄의 같은 열에 문자나 숫자를 넣습니다.",
  complete: "커서 위치에서 자동 완성 후보를 봅니다.",
  outline: "함수 이름을 선택해 해당 위치로 이동합니다.",
  language: "문서의 언어와 구문 강조 방식을 설정합니다.",
  replace: "현재 문서에서 일치하는 내용을 바꿉니다.",
  folder: "여러 파일의 본문에서 단어나 문장을 찾습니다.",
  macro: "반복할 편집 동작을 녹화하거나 재생합니다.",
  marks: "북마크가 있는 행으로 이동하거나 해당 행을 편집합니다.",
  compare: "두 문서의 차이를 확인하고 변경 사항을 합칩니다.",
  extras: "문서 언어를 선택하고 코드를 정렬합니다.",
  regexGuide: "기호별 예시와 날짜 순서를 바꾸는 방법을 봅니다.",
  regex: "패턴으로 검색합니다. 켜면 고급 정규식을 선택할 수 있습니다.",
  boost: "Notepad++ 호환 문법으로 중첩 괄호 등 복잡한 패턴을 찾습니다.",
  findExtended: "\\n은 줄바꿈으로, \\t는 탭으로 해석합니다. 정규식은 꺼집니다.",
  findWhole: "단어 일부만 일치하는 결과를 제외합니다. 정규식은 꺼집니다.",
  findWrap: "마지막 결과 다음에는 첫 결과로 돌아갑니다. 이전 찾기는 반대로 이동합니다.",
  incremental: "검색어를 입력할 때마다 일치하는 위치를 찾습니다.",
  inSelection: "선택한 범위 안에서만 찾고 바꿉니다.",
  case: "영문 대문자와 소문자를 구분해 찾습니다.",
  prev: "이전 검색 결과로 이동합니다.",
  next: "다음 검색 결과로 이동합니다.",
  reveal: "바꿀 내용을 입력하는 칸을 열거나 닫습니다.",
  closePreview: "문서를 계속 편집하면서 미리보기만 닫습니다.",
  merge: "분할된 편집 영역을 다시 합칩니다.",
  projectRemove: "프로젝트에서 참조만 제거합니다.",
};
const keys = {new:"⌘N",open:"⌘O",save:"⌘S",find:"⌘F",settings:"⌘,",
  more:"⇧⌘P",replace:"⌥⌘F",folder:"⇧⌘F",col:"⌥⌘C",help:"F1",next:"⌘G"};

export function installTooltips(getKeys) {
  const selector = "button[data-hint], #tools button, #nav button, #findbar .regexGuide, #findbar .search-options label";
  let target, owner, timer, tip, last = -Infinity;
  const observer = new MutationObserver(() => {
    if (target && (!target.isConnected || !tip?.isConnected || !target.getClientRects().length)) hide();
  });
  function hide() {
    clearTimeout(timer);
    observer.disconnect();
    if (tip) {
      owner.removeAttribute("aria-describedby");
      tip.remove();
      last = performance.now();
    }
    target = owner = tip = null;
  }
  function show(button) {
    if (!button.isConnected || !button.getClientRects().length || button.disabled) return hide();
    owner = button.control || button;
    const [op,arg] = (button.dataset.op || owner.id).split(":");
    const label = button.getAttribute("aria-label") || button.textContent;
    const preview = op === "togglePreview";
    const title = preview ? (button.getAttribute("aria-pressed")==="true" ? "미리보기 닫기" : "미리보기 열기")
      : op === "close" ? "탭 닫기" : label;
    const detail = button.getAttribute("aria-expanded")==="true"&&["drawer","findbar"].includes(button.getAttribute("aria-controls"))
      ? "다시 누르면 닫고 편집기로 돌아갑니다."
      : preview ? (button.getAttribute("aria-pressed")==="true" ? descriptions.closePreview : "Markdown이나 JSON을 읽기 편한 형태로 봅니다.")
      : op === "help" && arg ? "현재 기능의 사용법을 봅니다." : descriptions[op];
    const custom = getKeys();
    const key = arg || button.closest("dialog") ? "" : custom[op] || keys[op];
    tip = document.createElement("div");
    tip.id = "commandHint";
    tip.setAttribute("role","tooltip");
    function add(tag, value) {
      const el = document.createElement(tag);
      el.textContent = value;
      tip.append(el);
    }
    add("strong",title);
    if (key) add("kbd",key);
    if (detail) add("span",detail);
    (button.closest("dialog") || document.body).append(tip);
    owner.setAttribute("aria-describedby",tip.id);
    const r = button.getBoundingClientRect();
    const x = (r.left+r.right-tip.offsetWidth)/2;
    const y = r.bottom+9+tip.offsetHeight <= innerHeight-8 ? r.bottom+9 : r.top-tip.offsetHeight-9;
    tip.style.left = Math.max(8,Math.min(x,innerWidth-tip.offsetWidth-8))+"px";
    tip.style.top = Math.max(8,y)+"px";
    observer.observe(document.body,{childList:true,subtree:true});
  }
  function start(event, keyboard) {
    const button = event.target.closest?.(selector);
    if (!button || button===target || event.buttons || event.pointerType==="touch") return;
    if (keyboard && !event.target.matches(":focus-visible")) return;
    hide();
    target = button;
    timer = setTimeout(()=>show(button),keyboard ? 120 : performance.now()-last<450 ? 90 : 450);
  }
  document.addEventListener("pointerover",e=>start(e,false));
  document.addEventListener("focusin",e=>start(e,true));
  for (const name of ["pointerout","focusout"]) document.addEventListener(name,e=>{
    if (target?.contains(e.target) && !target.contains(e.relatedTarget)) hide();
  });
  for (const name of ["pointerdown","click","scroll","resize","blur","dragstart","close"])
    window.addEventListener(name,hide,true);
  window.addEventListener("keydown",e=>{
    if (tip && e.key==="Escape") {
      e.preventDefault();
      e.stopImmediatePropagation();
    }
    hide();
  },true);
}
