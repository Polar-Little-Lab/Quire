# Quire RC4 · 남은 55개 항목 대조

Notepad++ 8.9.9.1 휴대용 x64와 Quire RC4의 지정 입력을 비교했다. [자동화 기록](https://github.com/Polar-Little-Lab/Quire/actions/runs/50471254188)에서 원본의 reference.json과 Quire의 rc3-comparison.json을 확인할 수 있다. 기존 237개 확인과 일부 대상이 겹치므로 합산하지 않는다.

연동 모의 4개 · 화면 진입 10개 · 결과 일치 21개 · 소스 대조 18개 · 실기기 필요 1개 · 외부 확장 1개

결과 일치는 표에 기재한 입력과 관찰값에 한정한다. 화면 진입은 창이나 입력란이 열리는지, 연동 모의는 Mac 요청과 응답 처리를 검사한다. 소스 대조는 구현 차이를 기록한다. PC와 Mac에서 동일한 전체 사용자 동작을 보장하지 않는다. [실기기 확인 목록](Quire-Mac-checklist.md)

## P0

| 식별자 | 확인 범위 | 관찰 결과 또는 차이 | 근거 |
| --- | --- | --- | --- |
| `IDM_SEARCH_FIND` | 결과 일치 | cat dog cat에서 처음 찾은 cat의 시작과 끝 · `[[0, 3]]` | [원본 1556행](https://github.com/notepad-plus-plus/notepad-plus-plus/blob/v8.9.9.1/PowerEditor/src/NppCommands.cpp#L1556) |
| `IDM_SEARCH_REPLACE` | 결과 일치 | cat 두 곳을 fox로 모두 바꾼 본문 · `fox dog fox` | [원본 1557행](https://github.com/notepad-plus-plus/notepad-plus-plus/blob/v8.9.9.1/PowerEditor/src/NppCommands.cpp#L1557) |
| `IDM_SEARCH_FINDINCREMENT` | 결과 일치 | dog 입력 후 선택 범위 · `[[4, 7]]` | [원본 1584행](https://github.com/notepad-plus-plus/notepad-plus-plus/blob/v8.9.9.1/PowerEditor/src/NppCommands.cpp#L1584) |
| `IDM_SEARCH_GOTOLINE` | 결과 일치 | aaa, bbb, ccc 각 한 행에서 3행 첫 위치 · `[[8, 8]]` | [원본 1899행](https://github.com/notepad-plus-plus/notepad-plus-plus/blob/v8.9.9.1/PowerEditor/src/NppCommands.cpp#L1899) |
| `IDM_DROPLIST_LIST` | 소스 대조 | 원본 리소스상 비활성 Recent Window 메뉴 제목. Quire에서는 최근 사용 순서로 접근 | [원본 1369행](https://github.com/notepad-plus-plus/notepad-plus-plus/blob/v8.9.9.1/PowerEditor/src/Notepad_plus.rc#L1369) |
| `F10` | 소스 대조 | 시작 시 복구. 원본은 경로와 백업을 함께 참조하며 Quire는 사본 복구 | [원본 2483행](https://github.com/notepad-plus-plus/notepad-plus-plus/blob/v8.9.9.1/PowerEditor/src/NppIO.cpp#L2483) |
| `F11` | 소스 대조 | 누락된 복구 파일 처리와 정상 탭 유지. Quire는 이전 스냅샷도 제공 | [원본 2494행](https://github.com/notepad-plus-plus/notepad-plus-plus/blob/v8.9.9.1/PowerEditor/src/NppIO.cpp#L2494) |
| `F12` | 소스 대조 | 최근 파일 목록 추가와 제거. Quire의 원본 경로 보관은 선택 사항 | [원본 953행](https://github.com/notepad-plus-plus/notepad-plus-plus/blob/v8.9.9.1/PowerEditor/src/NppIO.cpp#L953) |
| `E18` | 실기기 필요 | Windows IME 메시지와 WebKit 조합 이벤트는 경로가 다름. 실제 두벌식 시험 필요 | [원본 602행](https://github.com/notepad-plus-plus/notepad-plus-plus/blob/v8.9.9.1/PowerEditor/src/ScintillaComponent/ScintillaEditView.cpp#L602) |
| `C04` | 결과 일치 | UTF-8 BOM 뒤 hello 읽기. 손실이 있는 저장 거부는 Quire 자체 검사 · `hello` | [원본 950행](https://github.com/notepad-plus-plus/notepad-plus-plus/blob/v8.9.9.1/PowerEditor/src/ScintillaComponent/Buffer.cpp#L950) |

## P1

| 식별자 | 확인 범위 | 관찰 결과 또는 차이 | 근거 |
| --- | --- | --- | --- |
| `IDM_FILE_CONTAININGFOLDERASWORKSPACE` | 연동 모의 | 파일의 상위 폴더를 트리로 표시. Windows 트리와 모의 Mac 응답 사용 · `True` | [원본 273행](https://github.com/notepad-plus-plus/notepad-plus-plus/blob/v8.9.9.1/PowerEditor/src/NppCommands.cpp#L273) |
| `IDM_FILE_OPENFOLDERASWORKSPACE` | 화면 진입 | 폴더 선택기 진입. macOS 권한과 실제 디렉터리 열기는 별도 확인 | [원본 325행](https://github.com/notepad-plus-plus/notepad-plus-plus/blob/v8.9.9.1/PowerEditor/src/NppCommands.cpp#L325) |
| `IDM_FILE_LOADSESSION` | 결과 일치 | 기존 문서 1개에 저장한 문서 2개를 추가한 후 개수. Quire는 분리된 사본 · `3` | [원본 457행](https://github.com/notepad-plus-plus/notepad-plus-plus/blob/v8.9.9.1/PowerEditor/src/NppCommands.cpp#L457) |
| `IDM_FILE_SAVESESSION` | 결과 일치 | example.txt와 other.txt의 저장 순서. XML과 Quire JSON은 서로 다른 형식 · `['example.txt', 'other.txt']` | [원본 461행](https://github.com/notepad-plus-plus/notepad-plus-plus/blob/v8.9.9.1/PowerEditor/src/NppCommands.cpp#L461) |
| `IDM_SEARCH_FINDINFILES` | 화면 진입 | 여러 파일 검색 화면. 경로와 필터의 모든 조합은 미검증 | [원본 1578행](https://github.com/notepad-plus-plus/notepad-plus-plus/blob/v8.9.9.1/PowerEditor/src/NppCommands.cpp#L1578) |
| `IDM_SEARCH_MARK` | 결과 일치 | cat 두 곳을 표시하고 복사한 문자열 및 마지막 개행 · `cat↵cat↵` | [원본 1558행](https://github.com/notepad-plus-plus/notepad-plus-plus/blob/v8.9.9.1/PowerEditor/src/NppCommands.cpp#L1558) |
| `IDM_VIEW_ALWAYSONTOP` | 연동 모의 | 메뉴 상태와 창 수준 전환 요청. 실제 창 순서는 Mac 확인 | [원본 2412행](https://github.com/notepad-plus-plus/notepad-plus-plus/blob/v8.9.9.1/PowerEditor/src/NppCommands.cpp#L2412) |
| `IDM_VIEW_GOTO_NEW_INSTANCE` | 연동 모의 | 독립 창 이동 성공 응답 후 원래 탭 닫기. 실제 프로세스는 Mac 확인 | [원본 3555행](https://github.com/notepad-plus-plus/notepad-plus-plus/blob/v8.9.9.1/PowerEditor/src/NppCommands.cpp#L3555) |
| `IDM_VIEW_LOAD_IN_NEW_INSTANCE` | 연동 모의 | 독립 창 열기 성공 응답 후 원래 탭 유지. 실제 프로세스는 Mac 확인 | [원본 3559행](https://github.com/notepad-plus-plus/notepad-plus-plus/blob/v8.9.9.1/PowerEditor/src/NppCommands.cpp#L3559) |
| `IDM_VIEW_SUMMARY` | 결과 일치 | abc와 xyz 두 행의 행·단어·개행 제외 글자·바이트 수. 파일 시각 제외 · `[2, 2, 6, 7]` | [원본 2831행](https://github.com/notepad-plus-plus/notepad-plus-plus/blob/v8.9.9.1/PowerEditor/src/NppCommands.cpp#L2831) |
| `IDM_LANGSTYLE_CONFIG_DLG` | 화면 진입 | 토큰 스타일 편집 진입. 테마 속성 일부만 매핑 | [원본 3898행](https://github.com/notepad-plus-plus/notepad-plus-plus/blob/v8.9.9.1/PowerEditor/src/NppCommands.cpp#L3898) |
| `IDM_SETTING_SHORTCUT_MAPPER` | 화면 진입 | 단축키 지정 화면. macOS 예약 키와 충돌 가능 | [원본 3498행](https://github.com/notepad-plus-plus/notepad-plus-plus/blob/v8.9.9.1/PowerEditor/src/NppCommands.cpp#L3498) |
| `IDM_SETTING_IMPORTSTYLETHEMES` | 화면 진입 | 테마 XML 선택기와 일부 색상·스타일 적용. 소스 테마 전체 복제 미지원 | [원본 3449행](https://github.com/notepad-plus-plus/notepad-plus-plus/blob/v8.9.9.1/PowerEditor/src/NppCommands.cpp#L3449) |
| `IDM_MACRO_SAVECURRENTMACRO` | 화면 진입 | 기록 이름 저장 화면 진입. Quire에 이름 저장 확인 | [원본 1500행](https://github.com/notepad-plus-plus/notepad-plus-plus/blob/v8.9.9.1/PowerEditor/src/NppCommands.cpp#L1500) |
| `IDM_MACRO_RUNMULTIMACRODLG` | 결과 일치 | abcdefghijkl 앞에서 문자 삭제를 기록한 뒤 세 번 추가 재생 · `hijkl` | [원본 1483행](https://github.com/notepad-plus-plus/notepad-plus-plus/blob/v8.9.9.1/PowerEditor/src/NppCommands.cpp#L1483) |
| `IDM_WINDOW_WINDOWS` | 화면 진입 | 열린 탭 관리 화면 진입. 탭 검색·정렬은 자체 시험 | [원본 4120행](https://github.com/notepad-plus-plus/notepad-plus-plus/blob/v8.9.9.1/PowerEditor/src/NppCommands.cpp#L4120) |
| `F13` | 소스 대조 | 백업 끄기·한 개·버전별. 원본은 대용량 제외. Quire는 구간 원본 저장에도 정책 적용 | [원본 1768행](https://github.com/notepad-plus-plus/notepad-plus-plus/blob/v8.9.9.1/PowerEditor/src/NppIO.cpp#L1768) |
| `S10` | 결과 일치 | 열린 문서 두 개의 cat 세 곳을 fox로 변경 · `['fox dog fox', 'dog fox']` | [원본 1321행](https://github.com/notepad-plus-plus/notepad-plus-plus/blob/v8.9.9.1/PowerEditor/src/Notepad_plus.cpp#L1321) |
| `S11` | 소스 대조 | 원본은 여러 파일 치환. Quire는 변경 미리보기와 닫힌 파일 백업 후 저장 | [원본 2049행](https://github.com/notepad-plus-plus/notepad-plus-plus/blob/v8.9.9.1/PowerEditor/src/Notepad_plus.cpp#L2049) |
| `L06` | 소스 대조 | 원본 Lexilla와 Quire 언어 모드의 강조·접기 규칙은 일부 다름 | [원본 1223행](https://github.com/notepad-plus-plus/notepad-plus-plus/blob/v8.9.9.1/PowerEditor/src/ScintillaComponent/ScintillaEditView.cpp#L1223) |
| `P05` | 결과 일치 | 기본 탭 폭만 비교. 나머지 보기·경로·알림은 별도 검사 · `4` | [원본 4451행](https://github.com/notepad-plus-plus/notepad-plus-plus/blob/v8.9.9.1/PowerEditor/src/ScintillaComponent/ScintillaEditView.cpp#L4451) |

## P2

| 식별자 | 확인 범위 | 관찰 결과 또는 차이 | 근거 |
| --- | --- | --- | --- |
| `IDM_EDIT_SEARCHONINTERNET` | 소스 대조 | 단일 선택 검사 추가. 웹 요청의 대상과 인코딩만 확인하며 외부 전송 생략 | [원본 845행](https://github.com/notepad-plus-plus/notepad-plus-plus/blob/v8.9.9.1/PowerEditor/src/NppCommands.cpp#L845) |
| `IDM_EDIT_CHANGESEARCHENGINE` | 화면 진입 | 검색 사이트 설정 화면. Quire는 Google·Naver·DuckDuckGo | [원본 888행](https://github.com/notepad-plus-plus/notepad-plus-plus/blob/v8.9.9.1/PowerEditor/src/NppCommands.cpp#L888) |
| `IDM_SEARCH_FINDCHARINRANGE` | 결과 일치 | A~Z에서 U+007E의 선택 위치. Quire는 16진수 입력 · `[[1, 2]]` | [원본 1908행](https://github.com/notepad-plus-plus/notepad-plus-plus/blob/v8.9.9.1/PowerEditor/src/NppCommands.cpp#L1908) |
| `IDM_LANG_USER_DLG` | 화면 진입 | 사용자 언어 편집 진입. 복합 주석과 문자열 경계 미지원 | [원본 1990행](https://github.com/notepad-plus-plus/notepad-plus-plus/blob/v8.9.9.1/PowerEditor/src/NppCommands.cpp#L1990) |
| `IDM_LANG_OPENUDLDIR` | 소스 대조 | 언어 폴더 열기 요청. Quire 전용 디렉터리 사용 | [원본 4024행](https://github.com/notepad-plus-plus/notepad-plus-plus/blob/v8.9.9.1/PowerEditor/src/NppCommands.cpp#L4024) |
| `IDM_LANG_UDLCOLLECTION_PROJECT_SITE` | 소스 대조 | 공식 사용자 언어 모음 URL 확인. 외부 접속 생략 | [원본 4031행](https://github.com/notepad-plus-plus/notepad-plus-plus/blob/v8.9.9.1/PowerEditor/src/NppCommands.cpp#L4031) |
| `IDM_LANG_USER` | 소스 대조 | 언어를 수동 선택해 강조 적용. 전체 UDL 문법 미지원 | [원본 4008행](https://github.com/notepad-plus-plus/notepad-plus-plus/blob/v8.9.9.1/PowerEditor/src/NppCommands.cpp#L4008) |
| `IDM_SETTING_IMPORTPLUGIN` | 화면 진입 | 설치 파일 선택 화면. Quire JSON 확장 전용이고 DLL 불가 | [원본 3429행](https://github.com/notepad-plus-plus/notepad-plus-plus/blob/v8.9.9.1/PowerEditor/src/NppCommands.cpp#L3429) |
| `IDM_SETTING_EDITCONTEXTMENU` | 소스 대조 | 원본은 contextMenu.xml 편집. Quire는 설정에서 명령 목록 선택 | [원본 3521행](https://github.com/notepad-plus-plus/notepad-plus-plus/blob/v8.9.9.1/PowerEditor/src/NppCommands.cpp#L3521) |
| `IDM_TOOL_MD5_GENERATE` | 결과 일치 | MD5 텍스트 abc · `900150983cd24fb0d6963f7d28e17f72` | [원본 3580행](https://github.com/notepad-plus-plus/notepad-plus-plus/blob/v8.9.9.1/PowerEditor/src/NppCommands.cpp#L3580) |
| `IDM_TOOL_MD5_GENERATEFROMFILE` | 결과 일치 | MD5 파일 abc · `900150983cd24fb0d6963f7d28e17f72` | [원본 3589행](https://github.com/notepad-plus-plus/notepad-plus-plus/blob/v8.9.9.1/PowerEditor/src/NppCommands.cpp#L3589) |
| `IDM_TOOL_SHA1_GENERATE` | 결과 일치 | SHA-1 텍스트 abc · `a9993e364706816aba3e25717850c26c9cd0d89d` | [원본 3623행](https://github.com/notepad-plus-plus/notepad-plus-plus/blob/v8.9.9.1/PowerEditor/src/NppCommands.cpp#L3623) |
| `IDM_TOOL_SHA1_GENERATEFROMFILE` | 결과 일치 | SHA-1 파일 abc · `a9993e364706816aba3e25717850c26c9cd0d89d` | [원본 3632행](https://github.com/notepad-plus-plus/notepad-plus-plus/blob/v8.9.9.1/PowerEditor/src/NppCommands.cpp#L3632) |
| `IDM_TOOL_SHA256_GENERATE` | 결과 일치 | SHA-256 텍스트 abc · `ba7816bf8f01cfea…f20015ad` | [원본 3641행](https://github.com/notepad-plus-plus/notepad-plus-plus/blob/v8.9.9.1/PowerEditor/src/NppCommands.cpp#L3641) |
| `IDM_TOOL_SHA256_GENERATEFROMFILE` | 결과 일치 | SHA-256 파일 abc · `ba7816bf8f01cfea…f20015ad` | [원본 3650행](https://github.com/notepad-plus-plus/notepad-plus-plus/blob/v8.9.9.1/PowerEditor/src/NppCommands.cpp#L3650) |
| `IDM_TOOL_SHA512_GENERATE` | 결과 일치 | SHA-512 텍스트 abc · `ddaf35a193617aba…a54ca49f` | [원본 3659행](https://github.com/notepad-plus-plus/notepad-plus-plus/blob/v8.9.9.1/PowerEditor/src/NppCommands.cpp#L3659) |
| `IDM_TOOL_SHA512_GENERATEFROMFILE` | 결과 일치 | SHA-512 파일 abc · `ddaf35a193617aba…a54ca49f` | [원본 3668행](https://github.com/notepad-plus-plus/notepad-plus-plus/blob/v8.9.9.1/PowerEditor/src/NppCommands.cpp#L3668) |
| `IDM_EXECUTE_VALIDATE_SHORTCUTSXML` | 소스 대조 | shortcuts.xml 구조·중복과 로컬 변경 검사. 원본 서명 검증과 다름 | [원본 2958행](https://github.com/notepad-plus-plus/notepad-plus-plus/blob/v8.9.9.1/PowerEditor/src/NppCommands.cpp#L2958) |
| `IDM_SETTING_OPENPLUGINSDIR` | 소스 대조 | 확장 폴더 열기 요청. DLL 설치 폴더와 다름 | [원본 3488행](https://github.com/notepad-plus-plus/notepad-plus-plus/blob/v8.9.9.1/PowerEditor/src/NppCommands.cpp#L3488) |
| `IDM_UPDATE_NPP` | 소스 대조 | 원본은 WinGUp 실행. Mac은 Releases 링크 열기 | [원본 3816행](https://github.com/notepad-plus-plus/notepad-plus-plus/blob/v8.9.9.1/PowerEditor/src/NppCommands.cpp#L3816) |
| `IDM_CONFUPDATERPROXY` | 소스 대조 | 원본은 업데이트 프록시 설정. Mac은 시스템 설정 사용 | [원본 3817행](https://github.com/notepad-plus-plus/notepad-plus-plus/blob/v8.9.9.1/PowerEditor/src/NppCommands.cpp#L3817) |
| `S12` | 소스 대조 | 프로젝트별 치환 범위. Quire는 연결이 끊긴 참조를 다시 지정 | [원본 2065행](https://github.com/notepad-plus-plus/notepad-plus-plus/blob/v8.9.9.1/PowerEditor/src/Notepad_plus.cpp#L2065) |
| `P06` | 소스 대조 | 원본 XML 환경 파일과 Quire 설정 JSON. XML 테마와 사용자 언어 일부만 이전 | [원본 1298행](https://github.com/notepad-plus-plus/notepad-plus-plus/blob/v8.9.9.1/PowerEditor/src/Parameters.cpp#L1298) |
| `A02` | 외부 확장 | 비교 및 JSON·XML 도구는 원본 외부 플러그인 영역. 내장 도구 자체 시험만 수행 | 플러그인 별도 |

