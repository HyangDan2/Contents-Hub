# ARCHITECTURE — HD²LAB Contents Hub

- 워크오더: `WO-CONTENTS-HUB-01` §2·§4·§8·§9·§10·§12 (Phase 01 — Audit & Architecture)
- 상태: **Phase 01 산출물 (Checkpoint — PO Architecture Review 제출본)**
- 작성일: 2026-12-10 (Asia/Seoul)
- 대상 저장소: `HyangDan2/Contents-Hub` (원격 미생성 — §9 참조)
- 기준 브랜드 원본: `HyangDan2/HyangDan2.github.io` @ `9ae4fd942b54000d1a978d208b5abe973d32fbbe`

---

## 1. 한 줄 요약

Contents Hub는 **서버 없는 정적 SPA**이며, 창작 자산의 원본은 **GitHub 저장소의 `content/` 디렉터리(Markdown + JSON + 이미지)** 하나뿐입니다. 브라우저는 사전에 빌드된 `web/public/data/index.json`만 읽고, 어떤 화면에서도 GitHub API를 직접 호출하지 않습니다. 이로써 새 백엔드·DB·인증 서버 없이, 사람과 AI 에이전트가 같은 원본을 같은 규칙으로 읽습니다.

```text
content/ (SSoT: md + json + assets)
   │
   ├─ build-content-index.mjs ──▶ web/public/data/{index.json, items/*.json, projects/*.json}
   │        │                        │
   │        ├─ validate-content.mjs  │ (schema / ID / reference / asset / publication)
   │        │                        ▼
   │        └─ audit-public.mjs ───▶ dist/  (공개 아티팩트 유출 검사)
   │                                 │
   ▼                                 ▼
production/ (WO·prompt·storyboard·QA·release)      GitHub Pages  /Contents-Hub/  (Public)
                                                   로컬 프리뷰 · 서버 프리뷰            (Private 전체)
```

## 2. 불변 원칙과 그 구현

| 원칙 (§2) | 구현 방식 | 검증 지점 |
| --- | --- | --- |
| Static Web First | Vite 6 정적 빌드. 런타임 API 호출 0건 | `tests/unit/` + `scripts/audit-public.mjs` |
| GitHub 기반 버전 관리 | `content/`가 유일 원본. 파일 경로·커밋 SHA를 화면에 노출 | 인덱서가 `source.path`/`source.sha` 기록 |
| Markdown/JSON/Image 관리 | 본문은 `.md`, 메타데이터는 `.json`, 자산은 같은 폴더 `assets/` | `validate-content.mjs` |
| 기존 HD²LAB 디자인 재사용 | Web-HQ 토큰 재선언(`tokens.css`), 공식 `.mark`, 공식 파비콘·테마 스크립트 바이트 복사 | `docs/BRAND_PROVENANCE.md` |
| 콘텐츠/UI 분리 | 작품 목록·수치를 HTML·TSX에 하드코딩 금지. 전부 `index.json`에서 | 인덱스 스키마가 유일 공급원 |
| 원작 IP ↔ 파생 관계 | `relations[]`의 `{rel, target_id}` ID 그래프 | 참조 무결성 검사 |
| AI Agent Readable | `AGENTS.md` + JSON Schema + 결정적 인덱스 + 파일 명명 규칙 | 스키마·인덱서 단일 계약 |
| Desktop/Mobile | 3-panel(≥1180px) → 2-panel(≥930px) → 단일 패널 + Drawer/Tab | Playwright 4종 뷰포트 |
| 불필요한 백엔드 금지 | 신규 서버·DB·인증 0. 열람은 정적, 쓰기는 사람의 커밋 | 배포 대상 목록에 서버 없음 |
| 하드코딩·가짜 데이터 금지 | `content/`가 비면 빈 상태를 표시. 추정 수치 생성 금지 | `EmptyState` + 인덱스 검증 |
| 기존 서비스 무영향 | 별도 저장소·별도 Pages 경로(`/Contents-Hub/`). 기존 6대 허브 파일 수정 0 | 배포 전후 기존 URL 200 확인 |

## 3. 계층 구조

| 계층 | 위치 | 책임 |
| --- | --- | --- |
| Content (SSoT) | `content/{projects,novels,characters,worlds,stories,music,motion}/<id>/` | 원문·메타·자산. 사람과 AI가 직접 쓰는 유일한 곳 |
| Production | `production/{workorders,prompts,storyboards,qa,releases}/` | 제작 산출물. 공개 대상 아님(§8) |
| Contract | `schemas/*.schema.json` (JSON Schema 2020-12) | 공통 필드·상태·공개범위·유형별 확장 필드 |
| Pipeline | `scripts/` | 인덱스 생성, 스키마·참조·자산·공개 경계 검증 |
| App | `web/` (Vite + React 19 + TS) | 라우팅, 데이터 로딩, 테마 브리지 |
| UI | `web/src/components/`, `web/src/workspaces/` | Library, Detail 3-panel, Reader, Viewer, Production |
| Tests | `tests/` | 단위(Zod/인덱스), E2E(Playwright 4종 뷰포트), 픽스처 |

### 3.1 왜 스키마를 JSON Schema로 두는가

- 에이전트가 **추론 없이** 읽을 수 있는 기계 계약이 필요합니다. Phase 02의 `web/`는 같은 계약을 Zod로 1회 파생(`zod-to-json-schema` 대신 수동 동기)하고, CI에서 두 표현의 불일치를 검사합니다.
- 검증기(`scripts/validate-content.mjs`)는 Node에서 스키마 파일을 직접 읽어 검증하므로, 브라우저 번들 없이도 동일 규칙이 적용됩니다.

## 4. 기술 스택 (WD-1 · 기존 스택 정합)

| 항목 | 선택 | 근거 |
| --- | --- | --- |
| 빌드 | Vite 6 | `Research-Hub`(2026-12-05, `main` `a070b8e`)와 동일. HD²LAB 최신 정적 스택 |
| 프레임워크 | React 19 + TypeScript | 동일 |
| 라우팅 | `HashRouter`, base `/Contents-Hub/` | 하위 경로 새로고침·딥링크에 서버 rewrite 불필요 |
| 데이터 | 빌드 산출 JSON + Zod 검증 | Research-Hub `public/data` 패턴 |
| 마크다운 | `marked` + `DOMPurify` (+ `katex`는 소설 주석에만 선택) | 동일 |
| 미디어 | `<img>`, `<audio>`, `<video>` 네이티브 | 플레이어 라이브러리 신규 도입 없음 |
| 테스트 | Vitest + Playwright | 동일 |
| 배포 | GitHub Actions → GitHub Pages | 기존 정책(§9) |

## 5. 디렉터리 계약 (실제 트리)

```text
Contents-Hub/
├── README.md
├── AGENTS.md                    # AI 에이전트 계약 (Phase 02 완성, 지금은 골격)
├── catalog.json                 # 인덱서가 만드는 공개 카탈로그 스냅샷(생성물)
├── content/
│   ├── projects/<project_id>/project.json
│   ├── novels/<id>/{novel.json, chapters/01-*.md, assets/}
│   ├── characters/<id>/{character.json, assets/{sheet,expression,costume,pose}/}
│   ├── worlds/<id>/{world.json, places.md, timeline.json}
│   ├── stories/<id>/{story.json, episodes/001/{episode.json, cuts/*.webp}}
│   ├── music/<id>/{music.json, lyrics.lrc, assets/cover.webp}
│   └── motion/<id>/{motion.json, assets/poster.webp}
├── production/
│   ├── workorders/WO-*.md
│   ├── prompts/<id>.prompt.md
│   ├── storyboards/<id>/<episode>.md
│   ├── qa/QA-*.md
│   └── releases/<version>/{manifest.json, notes.md}
├── schemas/
│   ├── common.schema.json
│   ├── project.schema.json
│   ├── novel.schema.json  character.schema.json  world.schema.json
│   ├── story.schema.json  music.schema.json      motion.schema.json
│   ├── production.schema.json
│   └── catalog.schema.json
├── scripts/
│   ├── build-content-index.mjs   # content/ → web/public/data/ + catalog.json
│   ├── validate-content.mjs      # 스키마·중복 ID·깨진 참조·누락 자산·공개 경계
│   └── audit-public.mjs          # dist/ 유출 검사 (PAT·내부 URL·private 경로)
├── web/
│   ├── index.html                # 공식 head 메타·파비콘·무깜빡임 테마 스니펫
│   ├── public/assets/hd2lab/     # Web-HQ 원본과 바이트 동일 7종
│   ├── public/data/              # 인덱서 산출물(커밋 대상)
│   └── src/{app,domain,components,workspaces,styles}/
├── tests/{unit,e2e,fixtures}/
├── docs/                         # 본 문서 계열 + ui-mockup/
└── .github/workflows/            # Pages 배포 (§9.3 — 권한 이슈로 docs/ci에 예시본)
```

워크오더 §4가 제시한 `contents/`·`production/`·`schemas/`·`scripts/`·`web/`·`tests/`·`docs/`·`.github/` 구조를 그대로 따르되, `contents/`만 `content/`(복수형 오독 방지·경로 단순화)로 확정합니다. 나머지 이름은 변경하지 않습니다.

## 6. 콘텐츠 인덱스 파이프라인 (빌드 타임)

```text
node scripts/build-content-index.mjs
  1. content/**/{*.json} 수집 (결정적 정렬: type → id)
  2. schemas/*.schema.json 으로 각 문서 검증 (실패 시 빌드 중단)
  3. 교차 검사
     - 중복 id / 중복 slug
     - relations[].target_id 실재 여부, 관계 유형 화이트리스트
     - assets[].path 실재·확장자·용량 상한
     - visibility/status 조합 규칙(§7)
     - 순환 관계 허용하되 자기 참조(self relation) 금지
  4. 산출
     - web/public/data/index.json          (목록·필터용 경량 레코드)
     - web/public/data/items/<id>.json      (상세 1건: 메타 + 본문 경로 + relations)
     - web/public/data/projects/<id>.json   (프로젝트 집계)
     - catalog.json                         (저장소 루트 스냅샷: 공개 항목만)
  5. 종료 코드 0/1. 경고는 `docs/qa/index-report.md`에 기록
```

- **공개 필터는 인덱서의 단일 지점**에서 수행합니다. `visibility === "Public"` **그리고** `status === "Published"` 이고 자산 URL이 공개 조건을 만족할 때만 `web/public/data/`에 포함합니다. 그 밖의 항목은 로컬 프리뷰 전용 인덱스(`web/public/data/_private/`, `.gitignore`)로만 나갑니다.
- 본문 `.md`는 공개 항목만 `web/public/content/`로 복사합니다. 복사 후 `audit-public.mjs`가 `dist/` 전체를 다시 훑습니다(2중 검사).

## 7. 데이터 로딩과 실패 처리

```text
loadCatalog(base) → GET data/index.json → Zod CatalogSchema
  ├─ 성공: Library / Overview 렌더
  └─ 실패: "Data contract error" 화면 (파일·경로·원인·`npm run validate:content` 안내)
```

- 어떤 경우에도 **수치를 대신 만들어 넣지 않습니다.** 비어 있으면 빈 상태(`EmptyState`)를 보여 줍니다.
- 항목 상세는 `items/<id>.json` 1회 fetch. 없는 ID는 404 Workspace(앱은 살아 있음).
- 외부 자산(HD2 Stories·SONA)은 **URL만** 참조하고, 실패 시 "외부 자산 연결 실패" 상태를 표시합니다(카드 자체는 남김).

## 8. 외부 콘텐츠 연동 (조사 결과 반영)

Phase 01 조사에서 워크오더가 지목한 두 서비스의 실체는 **GitHub 저장소가 아니라 개인 서버의 라이브 서비스**였습니다(§`docs/BRAND_PROVENANCE.md` §6). 따라서 마이그레이션하지 않고 **참조 어댑터**로 붙입니다.

### 8.1 HD2 Stories (웹소설·웹툰 공개 열람)

- 공개 URL: `https://hd2lab.duckdns.org/stories/`
- 작품: `/stories/works/{slug}/`, 회차: `/stories/works/{slug}/episodes/{n}/`
- 미디어: `/stories/media/{mediaId}/{uuid}-cover-1200.webp`(1024×1536), `-cover-600.webp`, `-thumb-640.webp`, `-episode-thumb-640.webp`(640×360)
- 상태: `data-status="ongoing|completed"`, `data-page="home|work"`, 인증 `data-auth-mode="sso"`

Contents Hub의 `story` 문서는 `external.public_url`과 `external.episodes[]`에 위 URL을 그대로 기록하고, 회차 목록·표지는 **Stories를 정본**으로 둡니다(중복 입력 금지). Contents Hub는 제작 상태·콘티·QA·원작 소설 연결을 얹는 관리 계층이며, 공개 열람은 Stories로 넘깁니다.

### 8.2 SONA (음악 — 워크오더의 "Flow Music")

- 공개 플레이어: `https://hd2lab.duckdns.org/sona/` (구 `/hd2music/` → 308)
- 공개 카탈로그 API: `GET /sona/api/v1/catalog`
  `{ version: 1, workspaces: [{ id, path, tracks: [{ id, fileName, title, artist, album, duration, audio, cover, lyrics }] }] }`
- 음원: `/sona/api/v1/tracks/{24hex}/audio` · 커버 `/sona/api/v1/covers/{id}` · 가사 `/sona/api/v1/tracks/{24hex}/lyrics`
- 실제 자산 예: 앨범 **Firstflow**(`Hyangdani`, `/music/hyangdani-firstflow/`), **VALKYRIE EIRA Trailer Theme**(`/music/samples/`)

`music` 문서의 `external` 블록은 `{provider:"sona", workspace_id, track_ids[], audio_url, cover_url, lyrics_url}`을 담고, 없으면 저장소 자체 자산(`assets/*.mp3|m4a`, `lyrics.lrc`)을 씁니다. 어느 쪽이든 **공개 URL만** 참조합니다(§9).

### 8.3 LJÓMA (영상·모션)

- 공개 앱: `https://hyangdan2.github.io/PKPilot0021/`
- `motion` 문서의 `external.url`은 LJÓMA 렌더 산출물의 공개 위치 또는 저장소 자산을 가리킵니다. 산출물이 아직 공개되지 않았으면 `status: "Review"` + `external.url: null`로 남기고 화면은 "외부 콘텐츠 미공개" 상태를 표시합니다.

## 9. 배포 구조

### 9.1 대상

| 대상 | URL | 내용 | 접근 |
| --- | --- | --- | --- |
| GitHub Pages (Public) | `https://hyangdan2.github.io/Contents-Hub/` | Public ∧ Published 항목만 | 누구나 |
| 로컬 프리뷰 | `npm run dev` / `npm run preview` | 전체(Private 포함) | 개발자 기기 |
| 서버 프리뷰 (선택) | 개인 서버의 SSO 뒤 경로 | 전체 | 기존 HD²LAB 인증 |

- 조사 시점 `https://hyangdan2.github.io/Contents-Hub/`는 **404**(경로 비어 있음)로, 기존 사이트와 충돌이 없습니다.
- 기존 6대 허브·앱의 파일은 **한 줄도 수정하지 않습니다.** 내비게이션 연결은 Phase 04에서 PO 승인 후 별도 변경으로 진행합니다.

### 9.2 Private 열람 (전체 자산)

워크오더 §9의 "전체 창작 자산의 내부 열람"은 다음 순서로 해결합니다.

1. **기본(승인 불필요)**: 저장소를 clone한 로컬 `npm run dev` 프리뷰. Private 항목까지 전부 보입니다.
2. **선택**: 개인 서버(`hd2lab.duckdns.org`) 기존 SSO(`admin-auth`) 뒤에 `/contents/` 프리뷰를 붙이는 방식. **신규 인증 서버를 만들지 않고** 기존 인증을 재사용합니다. 서버 작업은 Phase 04 별도 승인 사항입니다.
3. 인증 인프라가 확인되지 않는 상태에서 Private 자산을 공개 배포하지 않습니다(§`PUBLICATION_POLICY.md` P-0).

### 9.3 CI/CD

- `Research-Hub`와 동일한 8단계: `install → typecheck → unit → validate:content → build → E2E → audit:public → deploy`.
- GitHub App 권한 제약(`workflows` 없음) 때문에 **`.github/workflows/`를 첫 커밋에 넣지 않습니다**. `docs/ci/pages.yml.example`로 보관하고, PO가 웹에서 등록하거나 권한을 열어 준 뒤 옮깁니다. (`PKPilot0021`에서 같은 방식으로 처리한 전례)
- 새 저장소는 Pickle 앱 접근 목록에 추가되어야 첫 푸시가 됩니다. 미추가 시 403.

## 10. AI Agent Readable 설계 (§10)

- **결정적 구조**: 파일 경로 = ID(`content/novels/nvl-7th-republic/`). 에이전트가 검색 없이 경로를 유도할 수 있습니다.
- **명시적 계약**: `schemas/`가 타입·필수 필드·enum을 모두 담고, `AGENTS.md`가 절차(등록·참조·승인·파생)를 서술합니다.
- **승인 버전 우선**: `assets[]`의 각 항목은 `status`(`approved|experimental|deprecated`)를 가지며, 에이전트는 `approved`만 참조합니다. `character.json`의 `approved_version`이 현재 기준입니다.
- **원작 무단 변경 금지**: `relations[].rel = "derived_from"`인 파생 콘텐츠는 원작 파일을 수정하지 않고 `origin_ref`(원작 ID + `version`)만 기록합니다.
- **프롬프트 동봉**: `production/prompts/<id>.prompt.md`가 캐릭터·세계관 참조와 함께 저장되어 재현 가능합니다.
- **검증 가능한 산출**: 에이전트 산출물은 `status: "Review"`로만 등록하고, `production/qa/QA-*.md`와 PO 승인 후 `Approved`로 전이합니다. (워크오더 §10 "제작 완료 및 승인 절차")

## 11. Checkpoint 제출물 대응표

| 제출 항목 (§12) | 산출물 |
| --- | --- |
| Architecture | 이 문서 |
| Repository Structure | 이 문서 §5 + 로컬 저장소 실제 트리 |
| Metadata Contract | `docs/CONTENT_SCHEMA.md` + `schemas/*.schema.json` |
| 실제 HD²LAB 테마를 적용한 UI Mockup | `docs/ui-mockup/` + `downloads/contents-hub-phase01/*.png` |
| Private / Public 배포 구조 | `docs/PUBLICATION_POLICY.md` + 이 문서 §9 |

## 12. 미해결·확인 필요 (PO 결정)

| # | 항목 | 상태 | 영향 |
| --- | --- | --- | --- |
| Q-1 | `HyangDan2/Contents-Hub` Private 저장소 생성 | **미생성** (Pickle `administration` 권한 없음) | Phase 02 첫 푸시 차단 |
| Q-2 | 새 저장소 Pickle 앱 접근 추가 | 대기 | 동일 |
| Q-3 | `workflows` 권한 / Pages Source | 대기 | 자동 배포 단계 |
| Q-4 | Private 전체 열람 경로 | 로컬 프리뷰 기본 / 서버 SSO 프리뷰는 선택 | Phase 04 서버 작업 승인 여부 |
| Q-5 | 기존 콘텐츠 최초 등록 범위 | Stories 4작품 + SONA Firstflow 앨범을 1호 대상으로 제안 | Phase 02 초기 데이터 |
| Q-6 | 공개 배포 시점 | Public ∧ Published 항목이 0건이면 빈 사이트 공개가 됨 | 배포 여부·시점 결정 |

---

## 13. Phase 02 구현 노트 (v0.1.0)

Phase 01 계약을 그대로 구현하면서 실제 코드에서 확정한 세부입니다.

### 13.1 데이터 로딩 경로

| 대상 | 경로 | 비고 |
| --- | --- | --- |
| 공개 카탈로그 | `web/public/data/index.json` | `Public ∧ Published`만 |
| 공개 상세 | `web/public/data/items/<id>.json` | 문서 + 해석된 관계 + 역링크 |
| 카드 수치 | `web/public/data/summaries.json` | `catalog.schema.json`이 닫힌 스키마라 인덱스에 넣지 않고 분리 |
| 내부 프리뷰 | `web/public/data/_private/{index,items,summaries}.json` | gitignore · 공개 빌드에서 삭제 |
| 본문·자산 | `web/public/content/<repo path>` | 공개 항목이 참조하는 파일만 복사 |

- 앱은 `import.meta.env.VITE_AUDIENCE`(또는 dev 모드)로 `data/`와 `data/_private/`를 고릅니다.
  `dist`는 public, `dist-internal`은 internal이며 서로 대체하지 않습니다.

### 13.2 공개 상세 문서의 참조 제거

`index.json`에서 관계를 필터링하는 것만으로는 부족합니다. 상세 문서(`items/<id>.json`)가 원본 문서를
그대로 담으면 `relations`·`project_id`·`world_id`·`leads`·`works`·`appears_in`·`cast`·`timeline[].work_id`에
Private ID가 남습니다. 인덱서는 공개 산출 시 `sanitizeForPublic()`으로 이 필드를 정리하고,
`audit-public.mjs` A-6이 아티팩트 전체에서 Private ID를 다시 검사합니다.

### 13.3 생성물과 커밋

- `catalog.json`과 `web/public/data/**`(공개분)는 커밋합니다(에이전트·앱이 즉시 읽는 스냅샷).
- `web/public/content/**`(원본 자산 복사본)와 `_private/**`, `dist*`는 커밋하지 않습니다.
  빌드 파이프라인이 매번 새로 만들기 때문에 저장소에 중복 자산을 두지 않습니다.

### 13.4 테스트 구성

| 계층 | 도구 | 범위 |
| --- | --- | --- |
| 계약·단위 | `node:test` + Ajv | 23문서 스키마, ID/slug 유일성, 참조·자산·sha256, 발행 게이트, 카탈로그 스키마 |
| 브라우저 E2E | Playwright (Chromium) | 1440/1920/390 · 라이트/다크 · 내비·리더·검색·미디어·경계·오버플로·콘솔 |
| 아티팩트 | `audit-public.mjs` | A-1~A-9 (strict) |

### 13.5 배포 현황

`HyangDan2/Contents-Hub`는 Private이고 현재 GitHub 플랜에서 Private 저장소 Pages를 제공하지 않습니다.
워크플로(`.github/workflows/pages.yml`)는 8단계 게이트를 그대로 담아 커밋했고, 배포 경로 결정은
`docs/DEPLOYMENT_GUIDE.md` §4에 정리했습니다.
