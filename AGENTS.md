# AGENTS.md — HD²LAB Contents Hub 작업 계약

> 이 문서는 이 저장소에서 일하는 **AI 에이전트와 사람**이 같은 규칙을 따르게 하기 위한 계약입니다.
> 워크오더 `WO-CONTENTS-HUB-01` §10. Phase 01 골격(v0.1) — Phase 02에서 절차 상세를 채웁니다.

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
