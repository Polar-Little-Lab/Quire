# RC2 동작 대조 범위

기준은 Notepad++ 8.9.9.1 Windows x64 portable과 Quire RC2다. 입력마다 합성 문서를 새로 만든다. 사용자 파일이나 실제 검색어를 보내지 않는다.

| RC1 검토 대상 | 결과·상태 표본 | 화면 진입 | 해시 교차 | Mac 연동 모의 | 자체 시험 | 실기기 대기 | 합계 |
|---|---:|---:|---:|---:|---:|---:|---:|
| P0 | 54 | 4 | 0 | 0 | 5 | 1 | 64 |
| P1 | 135 | 12 | 0 | 4 | 5 | 0 | 156 |
| P2 | 16 | 4 | 8 | 0 | 12 | 0 | 40 |
| 전체 | 205 | 20 | 8 | 4 | 22 | 1 | 260 |

## 재현 절차

1. [Actions](https://github.com/Polar-Little-Lab/Quire/actions/workflows/mac.yml)에서 같은 커밋의 Notepad-plus-plus-comparison 및 Extended-comparison 결과를 받는다.
2. Windows 작업의 [reference.py](../tests/reference.py)는 임시 파일, Windows 메뉴 명령과 Scintilla 메시지로 본문·선택·상태·대화상자를 기록한다. 원본 관찰값은 reference.json에 저장한다.
3. Node 22 환경에서 `npm ci && npm run build && node build.js --audit`를 실행한다. 테스트용 audit.html은 앱에 포함되지 않는다.
4. Python Playwright와 Chromium 또는 WebKit을 설치하고 `python tests/audit.py reference.json`을 실행한다. WebKit은 환경변수 WEBKIT=1로 지정한다. [audit.js](../tests/audit.js)는 편집기 명령과 UI 제어를 직접 호출한다. 저장 및 클립보드는 시험용 객체를 사용한다. 결과는 dist/extended-comparison.json에 남는다.
5. [기능 대조표](coverage.csv) 증빙 열에서 명령 번호를 찾는다. 메뉴 밖 E19는 OVERWRITE로 측정한다. 이전 67개 본문·탭 표본과 94개 언어 전환은 별도 파일로 제공한다.

## 결과 해석

- 위치는 0부터 센다. 파일 경로는 ROOT와 슬래시로 통일하고 클립보드 CRLF를 LF로 맞춘다. 인코딩 7개는 ASCII 예제에서 메뉴와 본문을 확인했다. 실제 인코딩 바이트는 별도 자체 시험에 포함된다.
- 무작위 대소문자는 원래 문자가 남는지, 행 섞기는 같은 행들이 보존되는지 확인한다. 날짜 삽입은 숫자 포함 여부만 검사한다. 날짜 형식이나 난수 분포는 판정하지 않는다.
- 매크로는 빈 선택에서 메뉴 삭제를 녹화해 한 번 재생한다. 이 버전의 원본은 녹화할 때 한 글자, 재생할 때 두 글자를 지운다. abc와 abcdef, 문자 x 입력을 각각 시험한다. 일반 Delete 키는 이 메뉴 명령과 구분한다.
- 함수 자동 완성은 C++·PHP·Python 후보 유무, 매개변수 안내는 C++·PHP 표시 여부를 확인한다. JS parseInt와 Python print는 원본 시험 환경에서 안내창이 나타나지 않았고 Quire는 내장 안내를 제공한다. 원본의 모든 API 목록과 오버로드가 동일하다고 볼 수 없다.
- 쓰기 방향은 DirectWrite를 끈 별도 Windows 설정에서 확인한다. 집중·메모 창은 메뉴, 탭 및 상태 표시줄의 가시성만 본다. 독립 창은 Windows의 실제 프로세스와 Quire의 실행 요청 및 성공 응답 처리만 비교한다.
- 단축키 XML은 실행하지 않는다. 로컬 기준을 등록한 경우 해당 기기에서 파일이 바뀌었는지 확인한다. Windows 설정 서명과 호환되지 않는다. UDL의 여러 키워드 그룹은 합쳐지며 다중 문자열 경계 및 블록 주석은 제한된다.

## 정식 배포 전 확인할 동작

- 실제 Mac 두벌식 입력기에서 받침을 추가·수정하고 한자 후보와 한영 전환을 시험한다. 검색 입력 중 Enter를 눌러 추가 줄바꿈이 없는지 확인한다.
- 공증된 앱에서 독립 창 실행 성공·취소와 동시 수정, 백업 디렉터리 쓰기 실패, 원본이 외부에서 변경된 경우를 검사한다. 실패 시 원래 탭과 파일이 남아야 한다.
- 화면 진입만 확인한 명령은 적용과 취소 후의 본문 및 디스크 상태를 대조한다. 웹 검색, 업데이트 및 폴더 열기는 전송 대상과 요청만 확인했다.
- 정규식은 ECMAScript 기반이다. Boost 재귀식, 전체 매크로 명령, Windows DLL, 모든 렉서의 동일 동작은 지원하지 않는다. 32 MiB 초과 파일은 UTF-8 구간 편집을 지원한다.
