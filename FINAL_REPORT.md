# FINAL REPORT — HD²LAB Contents Hub v0.1.0

- 워크오더: `WO-CONTENTS-HUB-01` (Phase 01 → Phase 04)
- 저장소: `HyangDan2/Contents-Hub` (Private)
- 릴리스: **v0.1.0** — 구현·QA 완료, 배포 보류
- 작성일: 2026-12-10 (Asia/Seoul)

---

## 1. 한 줄 결과

정적 SPA와 빌드 타임 인덱서로 창작 자산 허브를 구축했고, **공개 18항목 / 비공개 5항목**을 단일 판정 지점에서 분리했습니다.
(2026-12-10 10:50 갱신 — `chr-hyangdani`·`wld-entaverse`를 `Approved` → `Published`로 전환, 16 → 18항목)
모든 게이트(스키마·단위·타입·빌드·E2E·유출 검사)가 통과했으며, GitHub Pages 배포만 저장소가 Private이고 현재 플랜에 Pages가 없어 **보류**입니다.

| 항목 | 값 |
| --- | --- |
| 콘텐츠 문서 | 23 (Novel 2 · Story 2 · Music 7 · Character 1 · World 1 · Motion 1 · Project 6 · Production 3) |
| 공개 인덱스 | 18 items (`music 7`, `novel 2`, `project 5`, `story 2`, `character 1`, `world 1`) |
| 비공개 | `mot-masan-bay-winter`(Private) · `pro-*`(3) · `prj-hd2lab-platform` |
| 단위 테스트 | 8/8 PASS |
| 공개 E2E | 33/33 PASS · 콘솔 오류 0 |
| 내부 E2E | 33/33 PASS · 콘솔 오류 0 |
| 아티팩트 유출 검사 | A-1~A-9 **0 findings** (strict) |
| 가로 오버플로 | 1920 · 1440 · 390 전부 0px (라이트·다크) |

## 2. 실제 화면

### 2.1 공개 빌드 — Overview (1440, Light)

![public overview](qa/screenshots/public-overview-1440-light.png)

- 왼쪽: Library/유형/원작 IP/상태/태그 레일 · 가운데: 검색·필터·카드 · 오른쪽: 제작 현황·최근 수정·Build.
- 공개 빌드이므로 Private·미발행 항목은 카드에도, 데이터에도 없습니다.

### 2.2 소설 3-Panel Reader

![novel reader](qa/screenshots/public-novel-3panel.png)

- 왼쪽 회차 목록(4장) · 가운데 본문(HD2 Stories 1화와 동일 원고) · 오른쪽 메타데이터·자산·관련 콘텐츠.
- 글자 크기 조절, 다음 회차 이동, 공개 열람 정본(Stories) 링크.

### 2.3 웹툰 리더 (실제 컷)

![story reader](qa/screenshots/public-story-reader.png)

- 9화 컷 30장을 세로 스크롤로 표시(외부 공개 URL 참조). 세이프존 규격(1080×1920, T10%/B12%)과 제작 상태를 함께 노출.

### 2.4 음악 (SONA 연동)

![music](qa/screenshots/public-music.png)

- 앨범 커버·트랙 목록·SONA 음원·LRC 가사 하이라이트. 음원 파일은 저장소에 복제하지 않습니다.

### 2.5 모바일 (390×844)

![mobile](qa/screenshots/public-mobile-overview.png)

- 하단 탭 5개 + Drawer, 단일 패널 리더, 카드 2열, 가로 오버플로 0.

### 2.6 Private / Public 격리 증빙

| 공개 빌드의 빈 카테고리 | 내부 프리뷰의 캐릭터 |
| --- | --- |
| ![empty](qa/screenshots/public-empty-characters.png) | ![character](qa/screenshots/internal-character.png) |

- 캐릭터·세계관은 `Approved`(미발행)라 공개 빌드에서 제외됩니다(C-1). 내부 프리뷰(로컬)에서는 승인 원화·시트·프로필이 보입니다.

### 2.7 내부 프리뷰 — 세계관 · 모션 · 제작 대시보드

| 세계관 | 모션 | 제작 |
| --- | --- | --- |
| ![world](qa/screenshots/internal-world.png) | ![motion](qa/screenshots/internal-motion.png) | ![production](qa/screenshots/internal-production.png) |

- 모션은 LJÓMA 렌더 산출물의 공개 URL이 없어 포스터 + "공개 URL 없음" 상태로 정직하게 표시합니다.
- 제작 대시보드는 워크오더·QA·릴리스와 `UNVERIFIED` 항목을 함께 보여 줍니다.

전체 스크린샷(1920/1440/390 × 라이트·다크, 내부 뷰 포함): `/workspace/downloads/contents-hub-phase02-04/{public,internal}/`

## 3. 구조

```text
content/      23문서 (SSoT)
schemas/      10종 JSON Schema 2020-12
scripts/      build-content-index · validate-content · audit-public · qa-browser · serve-dist
web/          Vite 6 + React 19 + TS + Zod (HashRouter, base /Contents-Hub/)
docs/qa/      QA 리포트·E2E 결과·유출 검사·스크린샷
production/   워크오더·QA·릴리스 (공개 금지)
```

- 공개 판정: `Public ∧ Published ∧ fixture=false ∧ 참조 유효` — 인덱서 한 곳.
- 공개 상세 문서에서 Private 이웃 ID를 제거(`sanitizeForPublic`)하고, `audit-public.mjs`가 아티팩트 전체를 재검사.

## 4. QA 요약

| 검증 | 결과 |
| --- | --- |
| 스키마·참조·자산 (23문서) | PASS 0 error |
| 단위·계약 테스트 | PASS 8/8 |
| TypeScript | PASS 0 error |
| 프로덕션 빌드 | PASS 49 files |
| E2E 공개/내부 | PASS 33/33 · 33/33 |
| 유출 검사 strict | PASS 0 findings |
| 내비게이션 8종 · 검색/필터 · 빈 상태 | PASS |
| 3-panel 리더 · 이미지 뷰어 · 웹툰 컷 · 음원/LRC | PASS |
| Private 직접 URL 미렌더 | PASS |

상세: `docs/QA_REPORT.md`, `production/qa/QA-CONTENTS-HUB-01.md`, `docs/qa/e2e-*.json`, `docs/qa/audit-2026-12-10.md`

## 5. 배포 상태 — BLOCKED

| 항목 | 상태 |
| --- | --- |
| 원격 저장소 | `HyangDan2/Contents-Hub` (Private) — **push 완료** `924c46d` · 최신 `main 2b9a11b` (캐릭터·세계관 Published 반영) |
| 태그 | `v0.1.0` 푸시 완료 |
| Workflow | **거부됨** — App `workflows` 권한 없음. 원본은 `docs/ci/pages.yml.example` |
| Actions | 워크플로 0개 · 실행 0건 (`gh api …/actions/workflows`) |
| Pages | API 403 (App `pages` 권한 없음) · Private 저장소 + Free 플랜 → Pages 미제공 |
| 공개 URL | `https://hyangdan2.github.io/Contents-Hub/` → **404** |

재확인 (2026-12-10 10:50, `main 2b9a11b` 푸시 시점): 저장소 여전히 `private`(`gh api … --jq .private` → `true`), `workflows` 권한 여전히 없음(임시 브랜치에 워크플로 파일을 푸시해 `refusing to allow a GitHub App to create or update workflow … without 'workflows' permission` 재현), `pages` API도 403(`Resource not accessible by integration`). 두 조건 중 하나라도 남아 있으면 Pages 단계는 진행하지 않는다.

선택지: ① 저장소 Public 전환 ② Pages 포함 플랜 ③ 서버 SSO 프리뷰(`dist-internal`) — `docs/DEPLOYMENT_GUIDE.md` §4.

## 6. UNVERIFIED

- GitHub Pages 실제 배포 URL 및 Actions 실행 결과 (워크플로 파일 거부 + Private 저장소 Pages 미제공 → 실행 자체가 없음)
- 모바일 실기기(iOS Safari·Android WebView) — 컨테이너 Chromium 에뮬레이션만
- 외부 SONA·HD2 Stories URL 장기 가용성 (2026-12-10 200 확인)

## 7. 다음 단계

1. 배포 경로 결정(위 ①②③) → `main` push 시 Actions가 게이트 실행.
2. ~~캐릭터·세계관 `Published` 전환~~ — **완료** (`2b9a11b`, 공개 인덱스 18항목). 공개 사이트 반영은 배포 경로가 열리면 그대로 따라온다(코드 수정 불필요).
3. LJÓMA 렌더 공개 URL 확보 시 `content/motion/mot-masan-bay-winter/motion.json`의 `video.url`만 채움.
4. 기존 6대 허브 내비 연결은 별도 승인 후 진행.
