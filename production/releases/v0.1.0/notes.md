# v0.1.0 — HD²LAB Contents Hub

- 날짜: 2026-12-10
- 워크오더: `WO-CONTENTS-HUB-01` (Phase 01 → Phase 02 → Phase 03 → Phase 04)
- 범위: Phase 02 구현 · Phase 03 QA · Phase 04 문서·릴리스 준비

## 이번 릴리스에 들어간 것

### 콘텐츠 (23문서)

| 유형 | 문서 | 상태 |
| --- | --- | --- |
| Novel | `nvl-7th-republic` (4장, HD2 Stories 1~4화 대조) · `nvl-hyangdan-baksa` (4장) | Published · Public |
| Story | `sty-entaverse` (9화, 9화 컷 30장 외부 참조) · `sty-valkyrie` (1화, 컷 6장) | Published · Public |
| Music | Firstflow 5곡 · Masan Gulf 싱글 · VALKYRIE EIRA 트레일러 | Published · Public (SONA 연동) |
| Character | `chr-hyangdani` (승인 아바타 v1.2) | Approved · Public |
| World | `wld-entaverse` | Approved · Public |
| Motion | `mot-masan-bay-winter` (LJÓMA 렌더, 공개 URL 없음) | Approved · **Private** |
| Project | 6건 (플랫폼 프로젝트 1건 포함) | 5건 Published |
| Production | 워크오더 · QA · 릴리스 기록 | Private |

- 공개 인덱스: **16 items** (music 7 · novel 2 · story 2 · project 5), `by_status` 전부 Published.
- Private·미발행 7건은 공개 빌드에서 완전히 제외(문서 ID 문자열까지 0건).

### 앱 (`web/`)

- Vite 6 + React 19 + TypeScript + Zod, `HashRouter`, base `/Contents-Hub/`.
- 화면: Overview/Library(검색·유형·프로젝트·상태·태그·정렬·그리드/리스트), 소설 3-panel 리더(회차·글자 크기),
  캐릭터 시트·이미지 뷰어(확대·키보드·전체화면), 세계관(장소·타임라인·등장인물), 웹툰 리더(컷·세이프존),
  음악 플레이어(SONA·LRC 하이라이트), 모션 뷰어, 제작 대시보드(워크오더·QA·UNVERIFIED).
- 반응형: ≥1180 3-panel → 930~1180 2-panel → ≤930 단일 패널 + Drawer + 하단 탭.
- 브랜드: 공식 `.mark`·Soft Iris/Navy & Lavender 토큰·Web-HQ 파비콘·OG 1200×630, `localStorage['hd2-theme']` 무깜빡임.

### 파이프라인

- `scripts/build-content-index.mjs`: 공개/내부 인덱스 분리, 공개 상세에서 Private 참조 제거.
- `scripts/validate-content.mjs`: C-1~C-8 + P-4/P-6.
- `scripts/audit-public.mjs`: A-1~A-9, strict 모드.
- `scripts/qa-browser.mjs`: Playwright 1440/1920/390 · 라이트/다크 · 콘솔·오버플로·경계 검사 + 스크린샷.
- `.github/workflows/pages.yml`: 8단계 게이트 후 Pages 배포.

### 검증

- 단위 8/8 · 공개 E2E 33/33 · 내부 E2E 33/33 · audit strict 0 findings · 콘솔 오류 0.
- 스크린샷: `/workspace/downloads/contents-hub-phase02-04/{public,internal}/`

## 배포 기록

| 항목 | 값 |
| --- | --- |
| 원격 저장소 | `HyangDan2/Contents-Hub` (Private) |
| main | `924c46d` (구현 릴리스) — 이후 문서 정정 커밋이 뒤따름 |
| 태그 | `v0.1.0` → `924c46d` (구현 커밋) |
| 워크플로 파일 | 커밋 불가 — App `workflows` 권한 없음(거부됨). `docs/ci/pages.yml.example`로 보관 |
| Actions | 워크플로 0개 · 실행 0건 |
| 공개 URL | `https://hyangdan2.github.io/Contents-Hub/` → **404** |

## 알려진 제약

| 항목 | 상태 |
| --- | --- |
| 공개 배포 URL | **보류** — 저장소가 Private이고 GitHub Free 플랜은 Private 저장소 Pages를 제공하지 않음 |
| LJÓMA 렌더 영상 | 공개 URL 없음 → 모션은 Private 기록 + "공개 URL 없음" 상태 |
| 기존 6대 허브 내비 연결 | 하지 않음(별도 승인 사항, `HD2Lab ↗` 푸터/드로어 링크만) |

## 다음 단계 (PO 결정)

1. 배포 경로 선택: 저장소 Public 전환 / Pages 포함 플랜 / 서버 SSO 프리뷰 (`docs/DEPLOYMENT_GUIDE.md` §4).
2. 캐릭터·세계관 `Approved → Published` 전환 승인 시 공개 사이트에 자동 반영.
3. LJÓMA 렌더 공개 위치가 정해지면 `motion.json`의 `video.url`만 채우면 재생됩니다.
