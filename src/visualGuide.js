import shots from "./guideShots.json";

const more = ["more", "오른쪽 위의 ··· 버튼을 누르세요. ⇧⌘P로도 모든 명령을 열 수 있어요."];
const paths = {
  "기본과 단축키": ["단축키 지정 방법", [
    ["settings", "상단의 설정 버튼을 누르세요."],
    ["keys", "단축키 지정을 누르고 원하는 명령을 검색해 클릭하세요."],
    [null, "⌘, ⌥, ⌃ 중 하나 이상과 다른 키를 함께 누르면 저장됩니다. Backspace나 Delete로 지우고 Esc로 취소할 수 있어요."],
  ]],
  "문서 미리보기": ["문서 미리보기 열기", [["preview", "Markdown이나 JSON 문서에서 미리보기가 닫혀 있을 때만 상단의 ‘미리보기’를 누르세요. 다시 누르면 닫힙니다."],
    ["jsonApply", "JSON 문서에서 정렬한 결과를 편집기에 옮기려면 ‘본문에 적용’을 누르세요."],
  ]],
  "프로젝트와 설정": ["프로젝트 패널 열기", [more, ["project1", "‘프로젝트 패널 1’을 검색하고 결과를 누르세요."],
    ["projectAdd", "검색할 파일을 열어 둔 상태에서 ‘현재 탭 추가’를 누르세요."],
    ["projectScope", "‘이 프로젝트에서 찾기’를 누르면 검색 범위에 프로젝트 이름과 파일 수가 표시됩니다."],
  ]],
  "정규식 기준": ["기본 검색과 고급 정규식 켜기", [
    ["find", "상단 돋보기를 누르세요. 바꾸기까지 하려면 ⌥⌘F를 누르세요."],
    ["regex", "찾기 입력란 옆의 정규식을 켜세요."],
    ["advanced", "중첩 괄호처럼 고급 문법이 필요한 경우에만 Mac 기본 창에서 고급 정규식을 체크하세요."],
  ]],
  "열 편집": ["열 편집 열기", [more, ["col", "‘열 편집’을 검색하고 결과를 누르세요. ⌥⌘C로 바로 열 수 있어요."],
    ["columnMode", "‘작업’을 눌러 원하는 방식을 고르세요. 처음에는 ‘앞에 추가’가 선택돼 있어요."],
  ]],
  "파일과 검색": ["파일 열기와 여러 파일 검색", [
    ["open", "파일 하나를 열려면 상단의 열기 버튼을 누르세요. 여러 파일에서 찾으려면 다음 단계를 따르세요."],
    more, ["folder", "‘여러 파일 검색’을 검색하고 결과를 누르세요."],
    ["fileQuery","‘찾을 내용’에 단어나 문장을 입력하세요. 검색 범위를 고르고 검색을 누르세요."],
    ["fileHit","파일 이름 아래에서 강조된 줄을 누르면 해당 위치로 이동합니다."],
  ]],
  "반복 작업": ["매크로 열기", [more, ["macro", "‘매크로’를 검색하고 결과를 누르세요."],
    ["record", "‘새 기록 시작’을 누르고 ‘행 끝 공백 제거’를 실행한 뒤 ‘기록 종료’를 누르세요."],
    ["macroPlay", "대상 문서에서 매크로를 열고 반복 횟수를 확인한 뒤 ‘재생’을 누르세요."],
  ]],
  "세션과 분할": ["화면 분할하기", [["split", "상단의 분할 버튼을 누르세요."],
    ["addRight", "‘오른쪽에 새 문서’를 누르세요. 같은 문서를 두 곳에서 보려면 ‘현재 문서 복제 · 오른쪽’을 고르세요."],
  ]],
  "대용량과 로그": ["로그 추적 열기", [more, ["tailmenu", "저장된 로그 파일에서 ‘로그 추적’을 검색하고 결과를 누르세요."],
    ["follow", "‘현재 파일 추적’을 누르면 파일에 추가되는 내용을 읽기 전용으로 볼 수 있어요."],
  ]],
  "확장과 실행": ["설치한 확장 실행하기", [
    ["plugins", "상단의 퍼즐 버튼을 누르세요. 처음이라면 ‘탐색’에서 원하는 확장을 설치하세요."],
    ["extResume", "일시 중지 안내가 보이면 ‘확장 실행 재개’를 누르세요. 안내가 없으면 다음 단계로 넘어가세요."],
    ["extRun", "‘설치됨’에서 원하는 확장의 ‘실행’을 누르세요. 예시의 ‘로그 정리’는 행 끝 공백과 빈 줄, 중복 행을 제거합니다."],
    ["extApply", "변경 전후를 확인하고 ‘변경 적용’을 누르세요. 취소하면 문서는 그대로 유지됩니다."],
  ]],
  "도구와 FAQ": ["문서 언어를 선택하고 코드 정렬하기", [
    more, ["extras", "‘편집 도구’를 검색하고 결과를 누르세요."],
    ["formatLanguage","‘문서 언어’에서 붙여 넣은 코드의 언어를 선택하세요. 파일을 열면 확장자에 따라 언어가 미리 선택될 수 있어요."],
    ["formatSQL","SQL을 선택한 경우에만 ‘SQL 종류’가 나타납니다. 종류는 현재 문서에만 적용됩니다. 새 문서에도 쓰려면 ‘새 SQL 문서의 기본값으로 지정’을 누른 뒤 ‘코드 정렬’을 누르세요."],
  ]],
};
export function steps(items) {
  return '<ol class="guideSteps">'+items.map(([id,caption])=>{
    const [w,h,data]=id ? shots[id] : [];
    const img=id ? `<img width="${w}" height="${h}" src="data:image/png;base64,${data}" alt="">` : "";
    return `<li><figure><figcaption>${caption}</figcaption>${img}</figure></li>`;
  }).join("")+"</ol>";
}
export function illustratedPath(page) {
  const [title,items]=paths[page];
  return pictured(title,items);
}
function pictured(title,items) {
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
      ["selection", "세 줄 모두 USER만 선택됐는지 확인하세요."],
      ["replaced", "CUSTOMER를 한 번 입력하세요. 밑줄과 그 뒤의 글자는 그대로 남습니다. ⌘Z로 함께 되돌릴 수 있어요."],
    ])+
    '<h4>일부만 바꾸려면?</h4><p class="note">첫 내용을 선택하고 ⌘D로 다음 항목을 하나씩 추가한 뒤 입력하세요. 모두 선택하려면 처음 한 곳만 선택한 상태에서 ⇧⌘L을 누르세요. 1,000곳을 넘으면 위 메뉴에서 최대 10,000곳까지 선택할 수 있어요.</p>'+
    '<h4>규칙으로 바꾸려면?</h4><p class="note">⌥⌘F로 바꾸기를 열고 정규식을 켜세요. 찾을 패턴과 바꿀 내용을 입력하고 범위를 확인한 뒤 ‘모두 바꾸기’를 누르세요.</p>';
}

// Fixed examples only. Never insert document text into guide markup.
function comparison(title, rows) {
  return '<table class="syntaxTable guideComparison"><caption>'+title+'</caption>'+
    '<thead><tr><th scope="col">작업</th><th scope="col">변경 전</th><th scope="col">변경 후</th></tr></thead><tbody>'+
    rows.map(([label,before,after])=>'<tr><th scope="row">'+label+'</th><td>'+before+'</td><td>'+after+'</td></tr>').join("")+
    '</tbody></table>';
}
const columnExamples = [
  ["앞에 추가","KR-서울\nKR-부산\nKR-대구","‘삽입할 값’에 KR-를 입력하세요."],
  ["뒤에 추가","서울시\n부산시\n대구시","‘삽입할 값’에 시를 입력하세요."],
  ["번호 매기기","001 서울\n002 부산\n003 대구","시작 번호 1, 증가량 1, 반복 행 1, 진법 10을 두고 ‘최소 자릿수’를 3으로 바꾸세요. 빈 자리는 0으로 채워집니다."],
  ["내용 교체","확인\n확인\n확인","‘바꿀 내용’에 확인을 입력하세요. 기존 도시 이름은 사라집니다."],
];
export function guideExamples(page) {
  switch(page) {
    case "열 편집":
      return '<p class="guideIntro">세 줄을 드래그하고 ⌥⌘C를 누르세요. 오른쪽 <strong>작업 → 번호 매기기</strong>를 선택해야 ‘삽입할 값’이 ‘시작 번호’로 바뀌고 숫자 설정이 나타납니다.</p>'+
        comparison("같은 세 줄에 작업을 하나씩 적용한 결과",columnExamples.map(([label,result])=>[label,"서울\n부산\n대구",result]))+
        columnExamples.map(([label,,hint],i)=>pictured(label,[["column"+i,hint+" 결과 미리보기를 확인한 뒤 ‘1–3행에 적용’을 누르세요."]])).join("");
    case "세션과 분할":
      return pictured("이전 작업 복원", [["recovery","설정에서 ‘저장 및 복구’를 누르세요."],["restore","‘이전 작업 복원’을 누르고 복원할 시점과 문서를 고르세요."]]);
    case "정규식 기준":
      return pictured("날짜 순서 바꾸기", [["dateApply","⌥⌘F를 누르고 정규식을 켜세요. 아래 표의 찾기와 바꾸기 값을 입력한 뒤 ‘모두 바꾸기’를 누르세요. 고급 정규식은 필요 없어요."]]);
    case "다중 커서":
      return comparison("세 줄 끝에 동시에 입력", [["등호와 양쪽 공백","id\nuser_name\nemail","id = \nuser_name = \nemail = "]]);
    case "다중 변경":
      return comparison("선택한 부분만 변경", [["USER 교체","USER_ID\nUSER_NAME\nUSER_EMAIL","CUSTOMER_ID\nCUSTOMER_NAME\nCUSTOMER_EMAIL"]]);
    case "문서 미리보기":
      return comparison("JSON 미리보기에서 본문에 적용", [["들여쓰기",'{"id":1}','{\n  "id": 1\n}']]);
    case "프로젝트와 설정":
      return comparison("파일을 추가하면 검색 범위에 표시됩니다", [["현재 탭 추가","빈 프로젝트는 숨김","지역 자료 · 1개 파일"]]);
    case "파일과 검색":
      return comparison("두 파일에서 Quire를 노트로 바꾸는 경우", [["가.md","Quire 시작","노트 시작"],["나.md","내 Quire","내 노트"]]);
    case "반복 작업":
      return comparison("매크로 재생 결과 · 가운데점은 공백 한 칸", [["행 끝 공백 제거","첫 줄··\n둘째 줄·","첫 줄\n둘째 줄"]]);
    case "확장과 실행":
      return comparison("확장 적용 결과 · 가운데점은 공백 한 칸", [["로그 정리","회의\n회의\n기록","회의\n기록"],["연속 공백 줄이기","서울···부산\n대구","서울·부산\n대구"]]);
    case "도구와 FAQ":
      return comparison("각 숫자가 한 줄씩 있을 때", [["정수 오름차순","10\n2\n3","2\n3\n10"]]);
    default: return "";
  }
}
