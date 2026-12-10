# AGENTS.md — HD²LAB Contents Hub 작업 계약

> 이 문서는 이 저장소에서 일하는 **AI 에이전트와 사람**이 같은 규칙을 따르게 하기 위한 계약입니다.
> 워크오더 `WO-CONTENTS-HUB-01` §10. v0.1.0 기준 (Phase 02 구현 완료 · Phase 03 QA PASS).

## 0. 3줄 요약

1. 원본은 `content/` 하나다. UI 코드·HTML에 작품 목록·수치를 쓰지 않는다.
2. 모든 문서는 `schemas/*.schema.json`을 통과해야 한다. 통과 못 하면 커밋하지 않는다.
3. 승인된 것만 참조하고, 승인은 `production/qa` 기록 + PO 승인으로만 얻는다.

## 1. 저장소 지도

| 경로 | 무엇 | 수정 주체 |
| --- | --- | --- |
| `content/` | 원작·캐릭터·세계관·웹툰·음악·모션·프로젝트 | 사람 + 에이전트 |
| `production/` | 워크오더·프롬프트·콘티·QA·릴리스 | 사람 + 에이전트 (**공개 금지**) |
| `schemas/` | 계약 | PO 승인 후 변경 |
| `scripts/` | 인덱서·검증기 | 개발 |
| `web/` | 정적 앱 | 개발 |
| `tests/` | 단위·E2E·픽스처 | 개발 |

## 2. 콘텐츠 등록 절차

```text
1) ID 결정        type 접두사 + kebab (nvl-, chr-, wld-, sty-, mus-, mot-, prj-, pro-)
2) 폴더 생성      content/<type>s/<id>/
3) 메타 작성      <type>.json  (필수 공통 필드 + 유형 확장 필드)
4) 본문·자산      chapters/*.md, assets/*.webp ...
5) relations      원본은 derived_from/original_of로 잇는다 (양방향 중복 금지)
6) status         Draft → In Production → Review
7) 검증           npm run validate:content
8) PR             리뷰 → Review → Approved(승인 기록) → Published(공개 URL 존재 시)
```

## 3. 참조 규칙

- **원작 참조**: 파생 콘텐츠는 `relations[].rel = "derived_from"`에 원작 ID와 `version`을 적는다. 원작 파일은 절대 수정하지 않는다.
- **캐릭터 원화 참조**: `character.approved_asset_ids`에 있는 자산만 사용한다. `status: "experimental"` 자산은 파생의 기준이 될 수 없다.
- **캐릭터 일관성**: `character.consistency_rules`와 `profile`을 프롬프트에 그대로 넣는다. 임의 변경 금지.
- **승인 버전 우선**: `approved_version`이 비어 있으면 그 캐릭터로 파생 작업을 시작하지 않는다.
- **원작 무단 변경 금지**: 원작 문장·설정을 고쳐야 하면 `Review` 상태의 새 버전 문서를 만들고 PO 승인을 받는다.
- **외부 서비스**: HD2 Stories(공개 열람)·SONA(음원)·LJÓMA(영상)는 URL로만 참조한다. 그쪽 데이터를 이 저장소로 복제하지 않는다.

## 4. 파생 콘텐츠·워크오더·QA 규격

- 작업 1건 = 워크오더 1건: `production/workorders/WO-<주제>-<번호>.md` (범위·금지·검증·산출물 명시).
- 프롬프트: `production/prompts/<id>.prompt.md` — 모델·시드·참조 자산 ID·부정 프롬프트 포함.
- 콘티: `production/storyboards/<story-id>/<episode>.md` — 컷 번호·구도·대사·말풍선 화자.
- QA: `production/qa/QA-<대상>-<번호>.md` — 검증 항목·결과(PASS/FAIL/UNVERIFIED)·증빙 경로.
- **미검증은 `UNVERIFIED`로 남긴다.** PASS로 쓰지 않는다. 배포 전 실패 항목이 있으면 릴리스하지 않는다.

## 5. 웹툰 제작 기준 (WO §10 고정값)

| 항목 | 값 |
| --- | --- |
| 캔버스 | 1080 × 1920 (portrait) |
| 상단 Safe Zone | 10% (192px) |
| 하단 Safe Zone | 12% (230px) |
| 컷 | 개별 고해상도(최소 1920px 높이), 필요한 만큼 이어 붙임 |
| 말풍선 | 화자별 모양·꼬리 방향 구분, 한 컷 3개 이하 |
| 연출 | 씬 전환마다 카메라 구도(원경→근경 등)를 바꾼다 |
| 커버 | 별도 자산(1024×1536)으로 관리 |
| 일관성 | 승인 원화·복장·소품을 유지 |

## 6. 이미지 모델에 원화를 전달하는 절차

1. `character.approved_asset_ids`에서 승인 자산을 고른다.
2. `assets[].path`의 실제 파일을 모델에 첨부한다(경로만 말하지 않는다).
3. `prompt_ref`의 프롬프트 + `consistency_rules`를 함께 넣는다.
4. 산출물은 `status: "experimental"` 자산으로 등록하고 `Review`로 올린다.
5. PO 승인 후 `approved`로 전환하고 `approved_version`·`approved_asset_ids`를 갱신한다.

## 7. 금지

- 작품 목록·개수·상태를 코드에 하드코딩
- Private/비승인 자산을 공개 빌드에 포함
- 브라우저 번들에 PAT·토큰
- `production/` 문서를 공개 배포
- 추정 수치·가짜 운영 데이터 생성
- 승인 없이 `Published` 전이

---

## 8. 실행 파이프라인 (에이전트가 직접 돌리는 명령)

```bash
npm run validate:content                 # 스키마·ID·참조·자산·공개 조합 (C-1~C-8)
npm test                                 # 단위·계약 테스트 (node:test, 8건)
(cd web && npm run typecheck)            # TypeScript
node scripts/build-content-index.mjs     # 공개 인덱스 + 내부 프리뷰(_private)
npm run build                            # --public-only 인덱스 + vite build + audit --strict
npm run build:internal                   # 내부 프리뷰(dist-internal)
node scripts/qa-browser.mjs --audience public|internal
node scripts/audit-public.mjs --strict
```

- 순서를 바꾸지 않습니다. 하나라도 실패하면 다음 단계로 가지 않습니다.
- `npm run build`는 `--public-only`로 `web/public/data/`·`web/public/content/`를 **새로 씁니다**. 손으로 공개 인덱스를 편집하지 않습니다(생성물).

## 9. 생성물 지도

| 파일 | 생성 주체 | 커밋 |
| --- | --- | --- |
| `catalog.json` | `build-content-index.mjs` | ✅ (에이전트용 스냅샷) |
| `web/public/data/index.json` · `items/*.json` · `summaries.json` | 인덱서 | ✅ (앱 데이터) |
| `web/public/data/_private/**` | 인덱서 (내부 프리뷰 전용) | ⛔ gitignore |
| `web/public/content/**` | 인덱서 (공개 항목 자산 복사본) | ⛔ gitignore |
| `web/dist/**`, `web/dist-internal/**` | Vite | ⛔ gitignore |
| `docs/qa/index-report.md` · `audit-<date>.md` · `e2e-<audience>.json` | 스크립트 | ✅ (QA 증빙) |

## 10. 공개 경계 — 에이전트가 지켜야 할 것

- 공개 판정은 **인덱서 한 곳**에서만: `Public ∧ Published ∧ fixture=false ∧ 모든 참조 유효`.
- 공개 상세 문서에서는 Private 이웃의 **ID 자체를 지웁니다**(`sanitizeForPublic`): `relations`, `project_id`, `world_id`, `leads`, `works`, `appears_in`, `cast`, `timeline[].work_id`.
- `production/` 문서는 항상 `Private`입니다(검증기가 강제). 공개 빌드에 경로 문자열도 남기지 않습니다.
- 외부 URL은 https만, 서명·토큰 파라미터 금지(P-4).
- 렌더링 실패·데이터 없음은 빈 상태로 표시합니다. 수치를 추정해 채우지 않습니다.
- QA 결과는 실행 로그 그대로 보고하고, 확인하지 못한 항목은 `UNVERIFIED`로 남깁니다.

## 11. 앱 데이터 계약 (web/)

| 파일 | 내용 |
| --- | --- |
| `web/src/domain/schema.ts` | Zod 미러(인덱스·상세). 계약 위반 시 "Data contract 오류" 화면 |
| `web/src/domain/data.ts` | `data/`(공개) 또는 `data/_private/`(내부) 로더, 자산 URL 해석 |
| `web/src/domain/format.ts` | 라벨·기간·LRC 파서·필터/정렬 (순수 함수) |
| `web/src/workspaces/*` | Overview/Library, Novel(3-panel), Character, World, Story, Music, Motion, Production |
