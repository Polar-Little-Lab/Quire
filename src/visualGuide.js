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
    ["fileQuery","‘찾을 내용’에 단어나 문장을 입력하세요. 검색 범위를 고르고 검색을 누르세요."],
    ["fileHit","파일 이름 아래에서 강조된 줄을 누르면 해당 위치로 이동합니다."],
  ]],
  "반복 작업": ["매크로 열기", [more, ["macro", "‘매크로’를 검색하고 결과를 누르세요."]]],
  "세션과 분할": ["화면 분할하기", [["split", "상단의 분할 버튼을 누르고 함께 볼 문서를 고르세요."]]],
  "대용량과 로그": ["로그 추적 열기", [more, ["tailmenu", "‘로그 추적’을 검색하고 결과를 누른 뒤 ‘현재 파일 추적’을 선택하세요."]]],
  "확장과 실행": ["설치한 확장 실행하기", [
    ["plugins", "상단의 퍼즐 버튼을 누르세요. 처음이라면 ‘탐색’에서 원하는 확장을 설치하세요."],
    ["extResume", "일시 중지 안내가 보이면 ‘확장 실행 재개’를 누르세요. 안내가 없으면 다음 단계로 넘어가세요."],
    ["extRun", "‘설치됨’에서 원하는 확장의 ‘실행’을 누르세요. 예시의 ‘로그 정리’는 빈 줄과 중복 행을 제거합니다."],
    ["extApply", "변경 전후를 확인하고 ‘변경 적용’을 누르세요. 취소하면 문서는 그대로 유지됩니다."],
  ]],
  "도구와 FAQ": ["문서 언어를 선택하고 코드 정렬하기", [
    more, ["extras", "‘편집 도구’를 검색하고 결과를 누르세요."],
    ["formatLanguage","‘문서 언어’에서 붙여 넣은 코드의 언어를 선택하세요. 파일을 열면 확장자에 따라 언어가 미리 선택될 수 있어요."],
    ["formatSQL","SQL을 선택한 경우에만 ‘SQL 종류’가 나타납니다. 필요하면 MySQL 등으로 바꾼 뒤 ‘코드 정렬’을 누르세요."],
  ]],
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
export function cursorGuide(shortcutLink) {
  return '<p class="guideIntro">서로 다른 위치에 커서를 놓으면 한 번에 입력하거나 지울 수 있어요. 줄마다 길이가 달라도 괜찮아요.</p>'+shortcutLink+
    '<h4>세 줄 끝에 등호 넣기</h4>'+
    steps([
      ["cursorStart", "첫 줄의 id 바로 뒤를 클릭하세요. 빨간 테두리 안의 세로선이 커서예요."],
      ["cursorAdd", "⌘를 누른 채 두 번째 줄의 user_name 뒤와 세 번째 줄의 email 뒤를 차례로 클릭하세요."],
      ["cursorCount", "창 아래에 ‘커서 3개’가 보이면 ⌘에서 손을 떼세요."],
      ["cursorInput", "스페이스, 등호(=), 스페이스를 한 번씩 누르세요. 세 줄 끝에 동시에 입력됩니다."],
      ["cursorEnd", "Esc를 누르면 커서 하나만 남아요. 자동 완성이나 패널이 먼저 닫히면 Esc를 한 번 더 누르세요."],
    ])+
    '<p class="note">커서가 여러 개일 때 ← 또는 →를 누르면 함께 이동합니다. 같은 열에 커서를 더하려면 ⌥⌘↑ 또는 ⌥⌘↓를 누르세요.</p>';
}
export function changeGuide(shortcutLink) {
  return '<p class="guideIntro">같은 문자열을 찾아 한꺼번에 바꾸거나 원하는 항목만 골라 바꿀 수 있어요.</p>'+shortcutLink+
    '<h4>세 곳의 USER를 CUSTOMER로 바꾸기</h4>'+
    steps([
      ["first", "USER_ID에서 USER만 드래그해 선택하세요. 밑줄은 빼세요."],
      more,
      ["multiSelect", "‘같은 내용 찾아 선택’을 검색한 뒤 해당 명령을 누르세요."],
      ["all", "‘단어 단위’를 끄고 ‘일치 항목 모두 선택’을 누르세요. 대소문자까지 같아야 한다면 ‘대소문자 구분’을 먼저 켜세요."],
      ["selection", "아래에 ‘3곳 선택’이 보이고 세 줄 모두 USER만 선택됐는지 확인하세요."],
      ["replaced", "CUSTOMER를 한 번 입력하세요. 밑줄과 그 뒤의 글자는 그대로 남습니다. ⌘Z로 함께 되돌릴 수 있어요."],
    ])+
    '<h4>일부만 바꾸려면?</h4><p class="note">첫 내용을 선택하고 ⌘D로 다음 항목을 하나씩 추가한 뒤 입력하세요. 모두 선택하려면 처음 한 곳만 선택한 상태에서 ⇧⌘L을 누르세요. 1,000곳을 넘으면 위 메뉴에서 최대 10,000곳까지 선택할 수 있어요.</p>'+
    '<h4>규칙으로 바꾸려면?</h4><p class="note">⌥⌘F로 바꾸기를 열고 정규식을 켜세요. 찾을 패턴과 바꿀 내용을 입력하고 범위를 확인한 뒤 ‘모두 바꾸기’를 누르세요.</p>';
}
