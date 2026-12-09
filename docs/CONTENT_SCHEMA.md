# CONTENT SCHEMA — HD²LAB Contents Hub

- 워크오더: `WO-CONTENTS-HUB-01` §6·§8·§10
- 계약 형식: **JSON Schema 2020-12** (`schemas/*.schema.json`)
- 상태: Phase 01 제출본. Phase 02에서 `web/`의 Zod 스키마를 이 계약에서 1:1 파생합니다.

---

## 1. 설계 요약

| 결정 | 내용 |
| --- | --- |
| 단일 문서 단위 | 콘텐츠 1건 = 폴더 1개 = JSON 1개(`<type>.json`) + 본문(`.md`) + 자산(`assets/`) |
| ID | 타입 접두사 고정: `prj-` `nvl-` `chr-` `wld-` `sty-` `mus-` `mot-` `pro-` |
| 관계 | 제목·파일명이 아닌 **ID 참조**. 방향은 원본 → 파생 한 방향만 저장하고 역방향은 인덱서가 계산 |
| 상태 | `Draft → In Production → Review → Approved → Published → Archived` |
| 공개 | `visibility`(Private/Public) 와 `status` 는 **독립**. 공개는 둘의 AND 조건 |
| 확장 | 공통 필드는 `common.schema.json#/$defs/contentBase`, 유형별 필드는 각 스키마 |
| 미정 값 | `null` 또는 빈 배열. 추정값·0 대입 금지 |

## 2. 공통 필드 (모든 타입 필수)

| 필드 | 형식 | 규칙 |
| --- | --- | --- |
| `id` | string | 타입 접두사 + kebab. **불변**. 개명은 `slug`만 바꾼다 |
| `type` | enum | `project · novel · character · world · story · music · motion · production` |
| `slug` | string | URL 조각. 타입별 유일. `^[a-z0-9][a-z0-9-]{1,48}$` |
| `title` | string (1~120) | 표시 제목 |
| `description` | string (1~1200) | 카드·OG 설명 |
| `project_id` | `prj-*` \| null | 소속 원작 IP. 프로젝트 문서만 `null` |
| `version` | semver | 문서 내용의 버전. 자산 버전과 분리 |
| `status` | enum | §3 |
| `visibility` | enum | `Private` · `Public` |
| `created_at` / `updated_at` | date-time | ISO 8601 + 오프셋. `updated_at`은 본문·자산 변경 시 갱신 |
| `cover` | object \| null | `{path|url, alt, width?, height?, focal?}` |
| `assets` | array | §4 |
| `relations` | array | §5 |
| `tags` | array<string> | 소문자 kebab, 중복 금지 |
| `language` | enum | `ko · en · ja · zh · und` (기본 `ko`) |
| `authors` | array | `{name, role}` — `role`: author·artist·composer·producer·agent·editor |
| `source` | object | 인덱서가 채우는 저장소 경로·커밋. **작성자는 비워 둔다** |
| `fixture` | boolean | `true`인 문서는 릴리스 빌드에서 거부된다(테스트 픽스처 전용) |

## 3. 상태 정의

| 값 | 의미 | 전이 조건 |
| --- | --- | --- |
| `Draft` | 착상·초안. 본문 일부만 있어도 됨 | 최초 등록 |
| `In Production` | 제작 중(원고·원화·컷·믹스) | 작업 착수 |
| `Review` | 검수 대기. **에이전트 산출물의 기본 종착지** | 산출물 제출 |
| `Approved` | PO 승인 완료. 파생 작업이 참조해도 되는 상태 | `production/qa` 기록 + 승인 |
| `Published` | 공개 발행 완료 | 공개 URL 존재 + `visibility: Public` |
| `Archived` | 보존, 목록 기본 숨김 | 대체 버전 확정 |

- 승인 없는 `Published` 전이 금지. `Approved`인데 공개 URL이 없으면 `Published`로 올리지 않습니다.
- 공개 배포에는 `Published` + `Public`만 포함됩니다(`docs/PUBLICATION_POLICY.md`).

## 4. 자산(`assets[]`)

```json
{
  "asset_id": "sheet-front",          // 문서 내 유일
  "kind": "character_sheet",          // cover|character_sheet|expression_sheet|costume_sheet|
                                      // pose_reference|cut|poster|video|audio|lyrics|document|other
  "path": "content/characters/chr-x/assets/front.webp",   // 또는 external_url (둘 중 하나)
  "mime": "image/webp",
  "width": 1024, "height": 1536,
  "duration_sec": 179.03,
  "bytes": 35759104,
  "sha256": "…",                      // 선택. 있으면 검증기가 실제 파일과 대조
  "status": "approved",               // approved|experimental|deprecated
  "version": "1.2.0",
  "alt": "…", "caption": "…"
}
```

- **에이전트 참조 규칙**: `status: "approved"` 자산만 참조합니다. `experimental`은 비교·시안용이며 파생 콘텐츠의 기준이 될 수 없습니다(§5.3 "승인된 원화와 실험용 원화 구분").
- `path`는 `content/`·`production/` 기준 상대 경로만. 절대 URL·`..` 탈출·프로토콜 문자열은 스키마가 거부합니다(Phase 01 음성 테스트 통과).
- 외부 자산은 `external_url`(https만)로 두고, 공개 여부를 `PUBLICATION_POLICY` P-4로 재검사합니다.

## 5. 관계 그래프(`relations[]`)

```json
{ "rel": "derived_from", "target_id": "nvl-7th-republic", "version": "1.0.0", "note": "웹툰 각색 기준" }
```

| `rel` | 의미 | 예 |
| --- | --- | --- |
| `original_of` | 이 문서가 원작이다 | 원작 소설 → 웹툰 |
| `derived_from` | 원작·상위 문서에서 파생 | 웹툰 → 원작 소설 |
| `features` | 등장·포함한다 | 소설 → 캐릭터 |
| `set_in` | 배경 세계 | 웹툰 → 세계관 |
| `sound_of` | 음악이 특정 작품의 사운드트랙 | OST → 소설 |
| `animated_from` | 영상이 원본에서 파생 | 모션 → 웹툰 |
| `sequel_of` / `prequel_of` | 연속 작 | — |
| `related_to` | 느슨한 연관 | — |
| `uses_asset` | 자산 재사용 관계 | 리더 아바타 |

- 역방향 엣지(`derived_from`의 반대 등)는 인덱서가 `index.json`에 계산해 넣습니다. 양쪽에 중복 기입하지 않습니다.
- 검증 규칙: ① `target_id` 실재 ② 자기 참조 금지 ③ `derived_from`은 `original_of`의 역방향과 모순되지 않아야 함 ④ 순환은 허용(세계관↔작품)하되 자기 참조는 불가.

## 6. 유형별 확장 필드

### 6.1 `project` — 원작 IP (`prj-*`)

| 필드 | 필수 | 설명 |
| --- | --- | --- |
| `kind` | ✔ | `series · single · universe · anthology` |
| `synopsis`, `started_at`, `canon_version` | | |
| `works[]` | ✔ | `{work_id, role}` — `original · adaptation · soundtrack · motion · side-story · art-book` |
| `leads[]`, `world_id` | | 대표 캐릭터, 기반 세계관 |
| `roadmap[]` | | `{phase, status(planned·active·done·hold), note}` |

### 6.2 `novel` — 원작 소설 (`nvl-*`)

| 필드 | 필수 | 설명 |
| --- | --- | --- |
| `chapters[]` | ✔ | `{number, title, path(.md), words?, status, published_at?, published_url?}` |
| `reader` | | `{mode: prose·vertical, font_scale}` — Reader Mode 기본값 |
| `serialization` | | `{state: planned·ongoing·hiatus·completed, started_at?, completed_at?}` |
| `canon` | | `{pov, timeline_note, canonical_version}` — 파생 작업이 지켜야 할 기준 |
| `genre`, `word_count` | | |

### 6.3 `character` — 캐릭터 (`chr-*`)

| 필드 | 필수 | 설명 |
| --- | --- | --- |
| `profile` | ✔ | `{name, name_en?, role, age?, gender?, height_cm?, affiliation?, appearance?, personality?, speech_style?}` |
| `appears_in[]` | | `{work_id, billing(lead·major·minor·cameo)}` |
| `sheets` | | `{character_sheet[], expression_sheet[], costume_sheet[], pose_reference[]}` — 자산 ID 목록. **빈 배열 = 아직 미제작**(오류 아님) |
| `approved_version`, `approved_asset_ids[]` | | 현재 기준 원화. 파생 작업은 이 ID만 사용 |
| `prompt_ref`, `consistency_rules[]` | | 생성 프롬프트 경로, 외형 고정 규칙 |

### 6.4 `world` — 세계관 (`wld-*`)

`summary_path`(필수), `era`, `rules[]`, `places[]`, `timeline[]`, `cast[]`.

### 6.5 `story` — 웹툰 (`sty-*`)

| 필드 | 필수 | 설명 |
| --- | --- | --- |
| `format` | ✔ | `webtoon · webnovel · motion-comic` |
| `production_spec` | ✔ | 1080×1920 · safe_top **0.10** · safe_bottom **0.12** 고정(스키마 `const`) |
| `episodes[]` | ✔ | `{number, title, status, cut_count?, cuts[], storyboard_ref?, qa_ref?, prompt_refs[], published_url?, published_at?}` |
| `external` | | `{provider:"hd2-stories", work_slug, work_url?, status}` — 공개 열람의 정본 |
| `publishing_cadence` | | |

### 6.6 `music` — 음악 (`mus-*`)

| 필드 | 필수 | 설명 |
| --- | --- | --- |
| `album`, `duration_sec` | ✔ | |
| `album_id`, `track_number`, `bpm`, `musical_key` | | |
| `lyrics` | | `{path, lrc_path, language}` — LRC 지원 |
| `credits[]`, `tools[]`, `prompt_ref` | | 제작 도구·프롬프트 기록 |
| `external` | | `{provider: sona·repository, workspace_id, track_id, audio_url, cover_url, lyrics_url, player_url}` |

### 6.7 `motion` — 영상·애니메이션 (`mot-*`)

`duration_sec` ✔, `video{provider, asset_id|url, project_ref}` ✔, `fps`, `resolution`, `poster_asset_id`, `captions_path`, `prompt_ref`.

### 6.8 `production` — 제작 산출물 (`pro-*`)

`doc_type` ✔(`workorder · prompt · storyboard · qa · release`), `project_id` ✔, `work_id`, `episode`, `phase` ✔, `result(pass·fail·hold·pending·not-run)`, `gate`, `evidence[]`, `approvals[]`, `unverified[]`.

- `unverified[]`는 "검증하지 못한 항목"을 남기는 자리입니다. 미검증을 PASS로 보고하지 않는다는 기존 규칙을 스키마 수준에서 강제합니다.

## 7. 발행(Publication) 조합 규칙

스키마만으로는 표현할 수 없는 교차 규칙은 `scripts/validate-content.mjs`가 검사합니다.

| # | 규칙 |
| --- | --- |
| C-1 | `visibility: Public` + `status ∈ {Draft, In Production, Review}` → **공개 빌드 제외**(경고 아님, 조용히 private 인덱스로) |
| C-2 | `status: Published` 인데 `visibility: Private` → 내부 모순. 빌드 실패 |
| C-3 | `Published` 인데 공개 URL·자산이 없음 → 빌드 실패 |
| C-4 | `fixture: true`가 릴리스 빌드에 존재 → 빌드 실패 |
| C-5 | 중복 `id`, 중복 `slug`(타입 내) → 빌드 실패 |
| C-6 | `relations[].target_id` 미존재 → 빌드 실패 |
| C-7 | `assets[].path` 파일 없음 / `sha256` 불일치 → 빌드 실패 |
| C-8 | `project_id`가 `prj-` 문서로 존재하지 않음 → 빌드 실패 |

## 8. 인덱스 산출물 (`catalog.json` / `web/public/data/index.json`)

`schemas/catalog.schema.json`을 따릅니다.

```json
{
  "schema_version": 1,
  "generated_at": "2026-12-10T00:00:00+09:00",
  "audience": "public",
  "source": { "repo": "HyangDan2/Contents-Hub", "branch": "main", "commit": "<sha>", "generator": "build-content-index/1" },
  "counts": { "total": 0, "by_type": {}, "by_status": {} },
  "items": [
    { "id": "sty-entaverse", "type": "story", "slug": "welcome-to-entaverse", "title": "…",
      "project_id": "prj-entaverse", "status": "Published", "visibility": "Public",
      "updated_at": "…", "cover": {…}, "tags": ["…"], "detail": "data/items/sty-entaverse.json" }
  ],
  "projects": [ { "id": "prj-entaverse", "title": "…", "kind": "single", "counts": {"story": 1}, "works": [ … ] } ]
}
```

- `catalog.json`(저장소 루트)은 사람·에이전트용 스냅샷이고, `web/public/data/index.json`은 앱용입니다. 내용 규칙은 같습니다.
- Phase 01 시점의 `catalog.json`은 **항목 0건**입니다. 실제 콘텐츠는 Phase 02에서 workspace에 등록한 뒤 인덱서가 채웁니다(가짜 목록 선주입 금지).

## 9. Phase 01 검증 기록

- 픽스처 8종(`tests/fixtures/content/**`)을 JSON Schema 2020-12 검증기(jsonschema 4.26, `Draft202012Validator` + `referencing.Registry`)로 검증 → **8/8 PASS**.
- 음성 테스트 7종 → **7/7 REJECTED**: 필수 필드 누락, enum 위반, 절대 URL 경로, `..` 탈출, `http://` 커버, 미정의 필드, 접두사 불일치 ID.
- 이 기록은 계약이 문장이 아니라 **실행 가능한 규칙**임을 보이기 위한 것이며, Node 기반 `scripts/validate-content.mjs`는 Phase 02에서 같은 규칙으로 구현합니다.
