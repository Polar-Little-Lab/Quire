// Fixed guide content, never interpolated with a document or search string.
export function regexGuide() {
  const table = (caption, heads, rows, extraClass = "") =>
    '<table class="syntaxTable' + extraClass + '"><caption>' +
    caption +
    "</caption><thead><tr>" +
    heads.map((h) => '<th scope="col">' + h + "</th>").join("") +
    "</tr></thead><tbody>" +
    rows
      .map(
        ([token, ...parts]) =>
          '<tr><th scope="row"><code>' +
          token +
          "</code></th>" +
          parts.map((x) => "<td>" + x + "</td>").join("") +
          "</tr>",
      )
      .join("") +
    "</tbody></table>";
  return (
    '<p class="guideIntro">찾기에서 <b>.* 정규식</b>을 켜고 패턴을 입력하세요. 양쪽에 슬래시를 붙이지 않습니다.</p>' +
    '<table class="syntaxTable dateGuide"><caption>날짜 순서 바꾸기</caption><tbody>' +
    [
      ["원문", "2026-12-20"],
      ["찾기", "([0-9]{4})-([0-9]{2})-([0-9]{2})"],
      ["바꾸기", "$3/$2/$1"],
      ["결과", "20/12/2026"],
    ]
      .map(
        ([a, b]) =>
          '<tr><th scope="row">' +
          a +
          "</th><td><code>" +
          b +
          "</code></td></tr>",
      )
      .join("") +
    '</tbody></table><p class="guideIntro">괄호로 묶은 값에 왼쪽부터 번호가 붙습니다. <code>$1</code>은 연도(2026), <code>$2</code>는 월(12), <code>$3</code>은 일(20)입니다.</p>' +
    table(
      "찾기 기호",
      ["기호", "뜻", "예시"],
      [
        ["\\d", "숫자 한 개", "\\d+ → 2048"],
        ["[가-힣]", "한글 음절 한 개", "[가-힣]+ → 서울"],
        [".", "줄바꿈을 제외한 한 문자", "a.c → abc"],
        ["\\.", "마침표 자체", "a\\.b → a.b"],
        ["\\s", "공백 문자 한 개", "a\\sb → a b"],
        ["\\n", "줄바꿈", "\\n\\n → 연속된 개행"],
        ["^", "줄 시작", "^INFO → 줄 첫머리의 INFO"],
        ["$", "줄 끝", "원$ → 줄 끝의 원"],
        ["+", "앞의 패턴을 한 번 이상", "a+ → a, aaa"],
        ["*", "앞의 패턴을 0번 이상", "ab* → a, abb"],
        ["?", "앞의 패턴을 0번 또는 한 번", "colou?r → color, colour"],
        ["{3}", "앞의 패턴을 세 번", "\\d{3} → 123"],
        ["A|B", "둘 중 하나", "성공|실패 → 실패"],
        ["(…)", "일치한 부분을 기억", "ID=(\\d+) → ID=42에서 42를 기억"],
      ],
    ) +
    table(
      "바꾸기 기호",
      ["기호", "뜻", "예시"],
      [
        ["$1 … $99", "괄호 번호에 해당하는 값", "ID=(\\d+)를 #$1로 → #42"],
        ["$&amp;", "일치한 전체 문자열", "[$&amp;] → [ID=42]"],
        ["$$", "달러 기호 한 개", "$$10 → $10"],
        ["\\n", "새 줄", "가\\n나 → 두 줄"],
        ["\\t", "탭 한 칸", "이름\\t금액"],
        ["\\\\", "역슬래시 한 개", "C:\\\\문서"],
      ],
    ) +
    table(
      "검색 방식",
      ["설정", "동작"],
      [
        [
          "기본",
          "숫자, 날짜, 단어처럼 규칙이 있는 내용을 찾을 때 씁니다. ^와 $는 각 줄의 시작과 끝입니다. 바꾸기에는 실제로 묶은 괄호 번호만 쓰세요.",
        ],
        ["Aa", "끄면 영문 대소문자를 구분하지 않습니다."],
        ["(?s)", "점이 줄바꿈에도 일치합니다."],
        [
          "고급 정규식",
          "괄호 안에 또 괄호가 있을 때처럼 같은 규칙이 반복되는 구조를 찾습니다. Mac 앱의 기본 창에서 정규식을 켠 뒤 선택하세요.",
        ],
      ],
    ) +
    table(
      "괄호 안에 괄호가 있을 때 · A(a(b)c)D",
      ["검색 방식", "찾기 패턴", "찾은 내용"],
      [
        ["기본 정규식", "<code>[(][^()]*[)]</code>", "<code>(b)</code> · 안쪽 괄호"],
        ["고급 정규식", "<code>\\((?:[^()]++|(?R))*\\)</code>", "<code>(a(b)c)</code> · 바깥 괄호까지"],
      ], " regexComparison",
    ) +
    '<details class="regexDetails"><summary>검색 방식 자세히 보기</summary><p class="guideIntro">기본 정규식은 JavaScript 문법을 사용합니다. 고급 정규식은 Notepad++에서도 쓰는 Boost.Regex를 사용하며 일부 문법과 바꾸기 결과가 다를 수 있습니다. 대용량 파일의 전체 검색은 기본 방식으로 한 줄씩 처리합니다.</p></details>' +
    table(
      "Notepad++ 호환 예시",
      ["패턴", "용도"],
      [
        ["[[:digit:]]", "0부터 9까지 숫자"],
        ["\\R", "개행"],
        ["\\h", "가로 공백"],
        ["\\x{AC00}", "문자 가"],
        ["(?'key'[a-z]+)\\k'key'", "영문 소문자 그룹의 값을 다시 참조"],
        [
          "tx=\\K\\d+",
          "tx= 뒤 숫자만 선택합니다. 기본 정규식에서는 단순한 접두사 뒤에 한 번만 쓸 수 있습니다.",
        ],
      ],
    ) +
    '<p class="guideIntro">일반 검색은 3초 또는 30,000건을 넘으면 중단됩니다. 범위를 줄이거나 패턴을 단순하게 바꿔 보세요.</p>'
  );
}
