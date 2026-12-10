# QA REPORT — HD²LAB Contents Hub (Phase 03)

- 워크오더: `WO-CONTENTS-HUB-01` §13 (QA Requirements) · §14 (Visual QA & Evidence)
- 검증 대상: Phase 02 구현물 (`content/` 23문서 · `web/` Vite 6 + React 19 SPA · 파이프라인 스크립트)
- 검증일: 2026-12-10 (Asia/Seoul)
- 환경: Node v22.14.0 · Chromium (Playwright 1.65.2, headless) · Linux 컨테이너
- 판정: **PASS** (아래 `UNVERIFIED` 항목 제외)

## 1. 게이트 결과

| # | 게이트 | 명령 | 결과 |
| --- | --- | --- | --- |
| 1 | 스키마·참조·자산 검증 | `npm run validate:content` | **PASS** — 23문서 / 0 error |
| 2 | 단위·계약 테스트 | `npm test` | **PASS** — 8/8 |
| 3 | 타입 검사 | `cd web && npx tsc --noEmit` | **PASS** — 0 error |
| 4 | 공개 인덱스 생성 | `node scripts/build-content-index.mjs --public-only` | **PASS** — public 16 items / 5 projects |
| 5 | 프로덕션 빌드 | `cd web && npm run build` | **PASS** — dist 49 files |
| 6 | E2E 공개 빌드 | `node scripts/qa-browser.mjs --audience public` | **PASS** — 33/33, 콘솔 오류 0 |
| 7 | E2E 내부 프리뷰 | `node scripts/qa-browser.mjs --audience internal` | **PASS** — 33/33, 콘솔 오류 0 |
| 8 | 아티팩트 유출 검사 | `node scripts/audit-public.mjs --strict` | **PASS** — A-1~A-9 0 findings |

원시 결과: `docs/qa/e2e-public.json`, `docs/qa/e2e-internal.json`, `docs/qa/audit-2026-12-10.md`, `docs/qa/index-report.md`.

## 2. 콘텐츠 인덱스 (Phase 02 등록분)

| 구분 | 항목 | 공개 빌드 |
| --- | --- | --- |
| Novel | `nvl-7th-republic` (4장) · `nvl-hyangdan-baksa` (4장) | ✅ 포함 |
| Story | `sty-entaverse` (9화, 9화 컷 30장) · `sty-valkyrie` (1화, 컷 6장) | ✅ 포함 |
| Music | Firstflow 5곡 · Masan Gulf 싱글 1곡 · VALKYRIE EIRA 트레일러 1곡 | ✅ 포함 |
| Character | `chr-hyangdani` (Approved) | ⛔ 제외 (Published 아님 → C-1) |
| World | `wld-entaverse` (Approved) | ⛔ 제외 (C-1) |
| Motion | `mot-masan-bay-winter` (Approved, **Private**) | ⛔ 제외 (P-1) |
| Production | 워크오더·QA·릴리스 3건 (Private) | ⛔ 제외 (P-6) |
| Project | 6건 중 5건 공개 (플랫폼 프로젝트 제외) | ✅ 5건 |

- 공개 카운트: `{"music":7,"novel":2,"story":2}` · 16 items (프로젝트 5 포함).
- Private 4건 + 미발행 3건이 공개 빌드에 **한 파일도** 들어가지 않았고, Private ID 문자열도 아티팩트 전체에서 0건입니다.

## 3. 브라우저 E2E (Playwright)

| 뷰포트 | 테마 | 확인 항목 | 결과 |
| --- | --- | --- | --- |
| 1440×900 | Light | Overview 카드 11, 8개 내비 이동, 검색 11→1, 빈 결과 EmptyState, 가로 오버플로 0 | PASS |
| 1440×900 | Dark | 저장된 테마 적용, 스위치 라이트↔다크 왕복 | PASS |
| 1920×1080 | Light | Overview, 가로 오버플로 0 | PASS |
| 390×844 | Light | 하단 탭 5개, 데스크톱 내비 숨김, 드로어 열림, 단일 패널 리더 + Back bar, 가로 오버플로 0 | PASS |
| 1440×900 | Light (internal) | 캐릭터 워크스페이스·이미지 뷰어(키보드), 세계관 요약, 모션 미공개 상태, 제작 대시보드 | PASS |

- 콘솔 오류 0건(공개·내부 모두), 페이지 오류 0건.
- 소설 3-panel: 회차 4개, 본문 5,130자 렌더, 다음 회차 이동, 글자 크기 110% 동작.
- 웹툰 리더: 9화 컷 30장(외부 공개 URL) 표시, 세이프존 규격 표기.
- 음악: SONA 음원 URL 연결, LRC 27줄 렌더, 앨범·트랙 순서 정렬.
- 이미지 뷰어: 확대/축소, 좌우 이동, Esc 닫기.

## 4. Private / Public 경계

| 검사 | 방법 | 결과 |
| --- | --- | --- |
| 공개 DOM에 Private ID 없음 | 공개 빌드에서 빠진 ID(`mot-masan-bay-winter` · `pro-*` · `prj-hd2lab-platform`) 문자열 검색 — `content/` 판정에서 유도 | 0건 |
| Private 직접 URL | 비공개 항목의 직접 URL 접근 → 미렌더 (`mot-masan-bay-winter`로 검증) | PASS |
| 게시된 캐릭터·세계관 상세 | `#/characters/chr-hyangdani` · `#/worlds/wld-entaverse` 직접 접근 → 제목 렌더 · `contract-error` 0 | PASS |
| `data/_private` 미요청 | 공개 빌드 네트워크 요청 검사 | PASS |
| `dist/data/_private` 부재 | 아티팩트 파일 목록 | PASS |
| 항목 상세 JSON 누출 | 공개 detail의 `relations`·`project_id`·`world_id`·`works`·`appears_in`·`cast`에서 Private 참조 제거 | PASS (인덱서 수정 후 재검증) |
| 아티팩트 유출 A-1~A-9 | `audit-public.mjs --strict` | 0 findings |

> 초기 실행에서 공개 detail 문서가 Private 이웃 ID를 그대로 담고 있어 audit A-6이 **8건 실패**했습니다.
> `build-content-index.mjs`에 `sanitizeForPublic()`을 추가해 문서 수준에서 참조를 제거한 뒤 재검증했고,
> 같은 유형이 다시 새지 않도록 audit A-6(문서 내 Private ID)과 단위 테스트(공개 인덱스 검사)를 회귀 게이트로 남겼습니다.

## 5. 스크린샷 증빙

`/workspace/downloads/contents-hub-phase02-04/` (공개: `public/`, 내부: `internal/`)

| 파일 | 내용 |
| --- | --- |
| `public/desktop-1920-overview-light.png` | 1920 Overview |
| `public/desktop-1440-overview-light.png` / `-dark.png` | 1440 Overview 라이트·다크 |
| `public/desktop-1440-novel-3panel.png` | 소설 3-panel 리더 |
| `public/desktop-1440-story.png` | 웹툰 리더(실제 컷) |
| `public/desktop-1440-music.png` | 음악 플레이어·LRC |
| `public/desktop-1440-empty-motion.png` | 공개 빌드의 빈 카테고리(Motion — 비공개 격리 증빙) |
| `public/desktop-1440-empty-production.png` | 공개 빌드의 Production 차단 |
| `public/mobile-390-overview-light.png` / `-drawer.png` / `-novel.png` / `-music.png` | 모바일 |
| `internal/desktop-1440-character.png` | 캐릭터(승인 원화·시트) |
| `internal/desktop-1440-world.png` | 세계관 |
| `internal/desktop-1440-motion.png` | 모션(공개 URL 없음 상태) |
| `internal/desktop-1440-production.png` | 제작 대시보드 |

## 6. 발견·수정한 결함

| # | 증상 | 원인 | 수정 |
| --- | --- | --- | --- |
| 1 | 검증기가 `cover_url: null`·한글 태그에서 스키마 실패 | 생성 스크립트가 null 키와 비-kebab 태그를 기록 | null 키 제거, 태그 영문 kebab화 |
| 2 | 상세 화면이 "Data contract error" | 상세 Zod 스키마가 인덱스 전용 `detail` 필드를 요구 | `contentDocSchema` 분리 |
| 3 | 내부 프리뷰에서 상세 404 | 상세 URL이 `data/` 고정 | `data/_private/` 기준으로 계산 |
| 4 | 공개 아티팩트에 Private ID 8건 | 공개 detail의 원본 문서 필드가 Private 참조 유지 | `sanitizeForPublic()` + A-6 회귀 게이트 |
| 5 | 라벨 `Musics`/`Productions` | 복수형 규칙 `+s` | 유형별 복수형 맵 |
| 6 | 공개 빌드가 이전 `_private`를 포함할 수 있음 | 빌드 전 인덱스 정리 미실행 | `--public-only`가 `data/`·`content/`를 매번 새로 씀 + audit 이중 게이트 |

## 7. UNVERIFIED

- **GitHub Pages 실제 배포 URL**: 원격 `main` push는 성공했지만(커밋 `924c46d`, 태그 `v0.1.0`), Pickle GitHub App에 `workflows` 권한이 없어 `.github/workflows/pages.yml` 푸시가 거부되었습니다. 워크플로 파일은 `docs/ci/pages.yml.example`로 보관했고, Actions 워크플로 0개·실행 0건(`gh api …/actions/workflows`), Pages API 403(권한 없음), 공개 URL은 **404**입니다. 또한 저장소가 Private이고 현재 플랜에 Private 저장소 Pages가 없어, 소유자가 Pages를 켜기 전까지 배포할 수 없습니다.
- **모바일 실기기**: 컨테이너 Chromium 에뮬레이션만 수행(iOS Safari·Android WebView 실측 아님).
- **외부 자산 장기 가용성**: SONA·HD2 Stories URL은 2026-12-10 시점 200 확인. 서명·만료 URL은 사용하지 않았습니다.

## 8. 재현 명령

```bash
npm ci && (cd web && npm ci)
npm run validate:content
npm test
(cd web && npm run typecheck)
npm run build                       # --public-only index + vite build + audit
npm run build:internal              # 내부 프리뷰(전체)
node scripts/qa-browser.mjs --audience public
node scripts/qa-browser.mjs --audience internal
node scripts/audit-public.mjs --strict
```

## 9. 2026-12-10 10:52 갱신 — 캐릭터·세계관 `Published` 전환 후 재검증

`chr-hyangdani`(향단이)·`wld-entaverse`(엔타버스)를 `Approved` → `Published`로 올린 뒤 게이트를 다시 돌렸습니다.

| 게이트 | 결과 |
| --- | --- |
| `npm run build:index` | public 18 items / 5 projects, internal 23 |
| `npm run validate:content` | PASS — 0 error(s), 공개 제외 5건(모션 1·제작 3·비공개 프로젝트 1) |
| `npm test` | 8/8 PASS |
| `npm run build` | tsc 0 error · vite build 성공 · audit strict 0 findings |
| `npm run audit:public -- --strict` | 53 files · public 18 · 0 fail / 0 strict findings |
| `node scripts/qa-browser.mjs --audience public` | **35/35 PASS**, console error 0 |

**회귀 결함 1건 수정** — `scripts/qa-browser.mjs`가 `chr-hyangdani`와 빈 `#/characters`를 게시 경계 증빙으로 하드코딩하고 있어,
게시 직후 `direct URL of a private record does not render it`·`public empty category shows the empty state` 2건이 실패했습니다(31/33).
경계 판정을 `content/`의 `publicationCheck()`에서 유도하도록 바꿔(비공개 프로브 `mot-masan-bay-winter`, 빈 카테고리 `motion`) 수정 후 35/35로 통과했습니다.
게시된 캐릭터·세계관이 실제로 렌더되는지 확인하는 검사 2건(`character detail renders when published` · `world detail renders when published`)을 함께 추가했습니다.

새 증빙: `docs/qa/screenshots/public-character-hyangdani.png` · `public-world-entaverse.png` · `public-empty-motion.png`, `docs/qa/e2e-public.json`.
