## macOS 14 이상 · Apple Silicon 및 Intel

**Quire-v1.0.0-rc.1-macOS.zip**을 내려받아 압축을 풀고 Quire.app을 응용 프로그램으로 옮기세요. Developer ID 서명과 Apple 공증을 거친 앱입니다. 터미널에서 ZIP과 SHA256SUMS.txt를 같은 폴더에 두고 `shasum -a 256 -c SHA256SUMS.txt`로 확인할 수 있습니다.

### 먼저 써 볼 기능

- 가이드에서 정규식 예제를 실습하고 기능 대조표에서 Notepad++ 명령 이름을 검색하세요.
- 모든 명령에서 프로젝트 패널 1~3을 열어 검색 범위를 나누세요.
- 편집 환경에서 토큰별 글자색·배경·글꼴을 바꾸고 설정을 JSON으로 옮길 수 있습니다.

### 검증 범위

출시 후보판입니다. comparison.json은 Windows용 Notepad++ 8.9.9.1과 대조한 67개 입력의 결과입니다. language-results.json은 94개 언어 메뉴 전환을 기록합니다. 강조 색상과 접기 규칙은 원본과 다를 수 있습니다. coverage.csv에서 부분 지원과 미검증 항목을 확인하세요.

정규식은 ECMAScript에 일부 호환 문법을 더했습니다. Boost 재귀식과 Windows DLL 플러그인은 지원하지 않습니다. 32 MiB를 초과하는 파일은 UTF-8 구간 편집만 지원합니다. 중요한 원본에는 먼저 사본으로 시험하세요. 작업 공간의 일괄 저장은 파일별로 처리하므로 일부만 성공할 수 있습니다. 백업과 프로젝트 경로는 로컬에 평문으로 남습니다.
