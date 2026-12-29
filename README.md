# 자율주행 사고 책임 시뮬레이션

## 1. 내 컴퓨터에서 실행 (먼저)
`index.html`을 더블클릭하면 동작하지 않습니다(브라우저 보안 제한). 로컬 서버가 필요합니다.

1. zip 압축 풀기
2. 터미널(Windows는 PowerShell)에서 `index.html`이 있는 폴더로 이동: `cd av-sim`
3. `python -m http.server 8000` (Mac은 `python3`)
4. 브라우저에서 http://localhost:8000

## 2. 배포
1. GitHub 저장소에 `av-sim` 폴더 **안의 내용**을 올리기 (`index.html`이 최상위)
2. Vercel에서 저장소 Import → Framework Preset `Other`, Build Command 비움 → Deploy

## 3. 구조
- `js/main.js` 화면 전환
- `js/game/scenarios.js` 오류 조건·가용시간 (수치 조정은 여기)
- `js/game/judge.js` 반응 시간·충돌 판정
- `js/game/road.js` 3D 도로·운전석
- `js/game/controls.js` 키보드·터치
- `js/game/sim.js` 주행 진행
- `js/cases/` 사례 내용·책임 판단
- `js/report.js`, `js/storage.js` 분석·기록 저장
- `vendor/` Three.js (MIT 라이선스)

## 발표 전 확인
- 사례 B 항소 결과 (`js/cases/data.js`)
- 오류 조건·휴대폰 내려놓는 시간은 가정값이라고 밝히기
