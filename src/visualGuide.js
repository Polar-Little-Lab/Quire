import shots from "./guideShots.json";

const more = ["more", "오른쪽 위의 ··· 버튼을 누르세요. ⇧⌘P로도 모든 명령을 열 수 있어요."];
const paths = {
  "기본과 단축키": ["단축키 지정 방법", [
    ["settings", "상단의 설정 버튼을 누르세요."],
    ["keys", "단축키 지정을 누르고 원하는 명령을 검색해 클릭하세요."],
    [null, "⌘, ⌥, ⌃ 중 하나 이상과 다른 키를 함께 누르면 저장됩니다. Backspace나 Delete로 지우고 Esc로 취소할 수 있어요."],
  ]],
  "문서 미리보기": ["문서 미리보기 열기", [["preview", "Markdown이나 JSON 파일을 열고 상단의 미리보기를 누르세요. 닫은 뒤에도 같은 버튼으로 다시 열 수 있어요."]]],
  "프로젝트와 설정": ["프로젝트 패널 열기", [more, ["project1", "‘프로젝트 패널 1’을 검색하고 결과를 누르세요."]]],
  "정규식 기준": ["정규식 검색 켜기", [
    ["find", "상단 돋보기를 누르세요. 바꾸기까지 하려면 ⌥⌘F를 누르세요."],
    ["regex", "찾기 입력란 옆의 정규식을 켜세요."],
    ["advanced", "Mac 기본 창에서 중첩 괄호까지 찾으려면 고급 정규식을 체크하세요."],
  ]],
  "열 편집": ["열 편집 열기", [more, ["col", "‘열 편집’을 검색하고 결과를 누르세요. ⌥⌘C로 바로 열 수 있어요."]]],
  "파일과 검색": ["파일 열기와 여러 파일 검색", [
    ["open", "파일 하나를 열려면 상단의 열기 버튼을 누르세요. 여러 파일에서 찾으려면 다음 단계를 따르세요."],
    more, ["folder", "‘여러 파일 검색’을 검색하고 결과를 누르세요."],
  ]],
  "반복 작업": ["매크로 열기", [more, ["macro", "‘매크로’를 검색하고 결과를 누르세요."]]],
  "세션과 분할": ["화면 분할하기", [["split", "상단의 분할 버튼을 누르고 함께 볼 문서를 고르세요."]]],
  "대용량과 로그": ["로그 모니터링 열기", [more, ["tailmenu", "‘로그 모니터링’을 검색하고 결과를 누른 뒤 ‘현재 파일 추적’을 선택하세요."]]],
  "확장과 실행": ["확장 관리 열기", [["plugins", "상단에서 퍼즐 조각 모양의 버튼을 누르세요."]]],
  "도구와 FAQ": ["편집 도구 열기", [more, ["extras", "‘편집 도구’를 검색하고 결과를 누르세요."]]],
};
export function steps(items) {
  return '<ol class="guideSteps">'+items.map(([id,caption])=>{
    const [w,h,data]=shots[id] || [];
    const img=id ? `<img width="${w}" height="${h}" src="data:image/png;base64,${data}" alt="">` : "";
    return `<li><figure><figcaption>${caption}</figcaption>${img}</figure></li>`;
  }).join("")+"</ol>";
}
export function illustratedPath(page) {
  const [title,items]=paths[page];
  return `<details class="guidePath"><summary>${title} · 화면으로 보기</summary>${steps(items)}</details>`;
}
export function multiGuide(shortcutLink) {
  return '<p class="guideIntro">원하는 위치마다 ⌘를 누른 채 클릭한 뒤 입력하세요. 같은 글자를 찾아 바꾸려면 아래 예시를 따라가세요.</p>'+shortcutLink+
    '<h4>세 곳의 USER를 CUSTOMER로 바꾸기</h4>'+
    steps([
      ["first", "문서에서 USER_ID의 USER만 드래그해 선택하세요. 밑줄은 빼세요."],
      more,
      ["multiSelect", "‘다중 선택 옵션’을 검색하고 빨간 테두리 안의 결과를 누르세요."],
      ["all", "‘단어 단위’를 끄고 ‘모두 선택’을 누르세요. 대소문자까지 같아야 한다면 ‘대소문자 구분’을 먼저 켜세요."],
      ["selection", "바꿀 부분만 선택되었는지 확인하세요. 하단에 ‘커서 3개’가 보이면 CUSTOMER를 한 번만 입력하세요."],
    ])+
    '<p class="note">결과는 CUSTOMER_ID, CUSTOMER_NAME, CUSTOMER_EMAIL입니다. ⌘Z로 한 번에 되돌릴 수 있어요.</p>'+
    '<p class="note">일치하는 곳이 1,000개를 넘으면 단축키 대신 이 메뉴를 사용하세요. 최대 10,000곳까지 선택할 수 있습니다.</p>';
}
