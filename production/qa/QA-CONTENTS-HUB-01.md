# QA-CONTENTS-HUB-01 — Phase 03 검증 기록

- 대상: `WO-CONTENTS-HUB-01` Phase 02 구현물 (`content/` 23문서, `web/`, `scripts/`)
- 검증일: 2026-12-10 (Asia/Seoul)
- 실행자: Pickle (개발 대행) · 커밋 작성자 `HD2 <chunxiang2022@gmail.com>`
- 결과: **pass** (아래 `unverified` 제외)

## 게이트

| # | 항목 | 결과 | 증빙 |
| --- | --- | --- | --- |
| 1 | 스키마·참조·자산 검증 (`validate-content.mjs`) | PASS 23문서 0 error | `docs/qa/index-report.md` |
| 2 | 단위·계약 테스트 (`npm test`) | PASS 8/8 | 터미널 로그 |
| 3 | 타입 검사 (`tsc --noEmit`) | PASS | 터미널 로그 |
| 4 | 공개 인덱스 (`--public-only`) | PASS 16 items / 5 projects | `web/public/data/index.json` |
| 5 | 프로덕션 빌드 | PASS 49 files | `web/dist` |
| 6 | 공개 E2E (Playwright) | PASS 33/33, 콘솔 0 | `docs/qa/e2e-public.json` |
| 7 | 내부 E2E | PASS 33/33, 콘솔 0 | `docs/qa/e2e-internal.json` |
| 8 | 아티팩트 유출 검사 (`--strict`) | PASS 0 findings | `docs/qa/audit-2026-12-10.md` |

## 회귀 게이트 (수정 후 추가)

- 결함 #4(공개 상세 JSON의 Private ID 8건) 재발 방지:
  - `audit-public.mjs` A-6: 아티팩트 내 Private ID 검사
  - `tests/unit/content-contract.test.mjs`: 공개 인덱스에 Private 문서 부재 검사

## 직접 확인한 것

- 공개 빌드 DOM에 `chr-hyangdani`·`wld-entaverse`·`mot-masan-bay-winter`·`pro-*` 문자열 0건
- `#/characters/chr-hyangdani` 직접 접근 → 캐릭터 미렌더
- 공개 빌드가 `data/_private`를 요청하지 않음, `dist/data/_private` 부재
- 1440/1920/390, 라이트·다크에서 가로 오버플로 0px
- 소설 3-panel·회차 이동·글자 크기, 웹툰 컷 30장, SONA 음원 URL·LRC 27줄

## unverified

- GitHub Pages 실제 배포 URL — 원격 push(`924c46d`, `v0.1.0`)는 성공했으나 ① App `workflows` 권한 없음으로 워크플로 파일 거부 ② Private 저장소 + 현재 플랜에 Pages 없음 ③ Pages API 403 ④ 공개 URL 404
- 모바일 실기기(iOS Safari·Android WebView) — 컨테이너 Chromium 에뮬레이션만 수행
- 외부 SONA·Stories URL의 장기 가용성 (2026-12-10 200 확인)

## 결론

Phase 03의 필수 QA 항목(Build/Schema, 내비게이션, 참조 연결, 챕터 열람, 갤러리, 오디오, 검색·필터, 빈 상태,
반응형·오버플로, Private 유출, OG·파비콘)은 모두 통과했습니다. GitHub Actions·배포 검증(13)만 원격 저장소
Pages 가용성 문제로 `UNVERIFIED`입니다. → 릴리스 준비 완료, 배포 보류.
