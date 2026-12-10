# CONTENT AUTHORING GUIDE — HD²LAB Contents Hub

- 대상: 콘텐츠를 등록·수정하는 사람과 AI 에이전트
- 계약: `schemas/*.schema.json` (JSON Schema 2020-12) · 규칙: `docs/CONTENT_SCHEMA.md`
- 경계: `docs/PUBLICATION_POLICY.md` — 공개되지 않아야 할 것이 공개 빌드에 한 바이트도 들어가지 않습니다.

---

## 1. 3줄 요약

1. 콘텐츠 1건 = 폴더 1개 = `<type>.json` 1개 + 본문 `.md` + `assets/`.
2. 모든 경로는 저장소 기준 상대 경로(`content/...`)이며, 외부 자산은 `https` URL만 씁니다.
3. `status: "Published"` + `visibility: "Public"` 이고 참조가 모두 유효할 때만 공개됩니다.

## 2. 폴더 규칙

```text
content/
  projects/<prj-id>/project.json
  novels/<nvl-id>/{novel.json, chapters/001.md, assets/}
  characters/<chr-id>/{character.json, assets/}
  worlds/<wld-id>/{world.json, world.md}
  stories/<sty-id>/{story.json, assets/}
  music/<mus-id>/{music.json, lyrics.lrc, assets/}
  motion/<mot-id>/{motion.json, assets/}
  production/<pro-id>.json        # Private 전용 (워크오더·QA·릴리스)
```

- 폴더 이름 = 문서 `id` (타입 접두사 포함). 예: `content/novels/nvl-7th-republic/novel.json`.
- 파일 이름은 타입별 고정(`novel.json`, `music.json` …). 인덱서는 `id` 폴더 안의 `<type>.json`을 읽습니다.
- `slug`는 URL 조각이며 타입 안에서 유일합니다. `id`는 바꾸지 않습니다(개명은 `slug`만).

## 3. 새 작품 등록 (예: 소설)

```bash
mkdir -p content/novels/nvl-example/chapters content/novels/nvl-example/assets
```

`content/novels/nvl-example/novel.json`:

```json
{
  "id": "nvl-example",
  "type": "novel",
  "slug": "example",
  "title": "예시 작품",
  "description": "한 줄 소개 (1~1200자).",
  "project_id": "prj-example",
  "version": "0.1.0",
  "status": "Draft",
  "visibility": "Private",
  "created_at": "2026-12-10T09:00:00+09:00",
  "updated_at": "2026-12-10T09:00:00+09:00",
  "cover": { "path": "content/novels/nvl-example/assets/cover.webp", "alt": "표지", "width": 1024, "height": 1536 },
  "assets": [],
  "relations": [{ "rel": "set_in", "target_id": "wld-example" }],
  "tags": ["fantasy", "original"],
  "chapters": [
    { "number": 1, "title": "1화 제목", "path": "content/novels/nvl-example/chapters/001.md", "status": "Draft" }
  ]
}
```

- `status`는 `Draft → In Production → Review → Approved → Published` 순서로만 올립니다.
- `Published`로 올리려면 공개 URL(`published_url`) 또는 공개 자산이 있어야 합니다(규칙 C-3).
- `source` 필드는 인덱서가 채우므로 작성하지 않습니다.
- `fixture: true`는 테스트 픽스처 전용이며 릴리스 빌드에서 거부됩니다.

## 4. 자산 규칙

| 종류 | 위치 | 비고 |
| --- | --- | --- |
| 표지·원화·포스터 | `content/<type>/<id>/assets/` | webp/png/jpeg/svg |
| 본문 삽화 | 같은 `assets/` | Markdown에서 `content/...` 경로로 참조 |
| 음원·영상 | SONA·LJÓMA 등 공개 URL | 저장소에 복제하지 않음 |
| 웹툰 컷 | 외부 공개 URL(`external_url`) | HD2 Stories가 정본 |

- `assets[].status`는 `approved | experimental | deprecated`. 에이전트 파생 작업은 `approved`만 참조합니다.
- `sha256`을 적으면 검증기가 실제 파일과 대조합니다(권장).
- 서명 URL·만료 URL·토큰 포함 URL은 거부됩니다(P-4).

## 5. 외부 서비스 연결

| 서비스 | 필드 | 정본 |
| --- | --- | --- |
| HD2 Stories (웹소설·웹툰 열람) | `story.external.work_slug` · `episodes[].published_url` | `https://hd2lab.duckdns.org/stories/works/<slug>/` |
| SONA (음원) | `music.external.{workspace_id,track_id,audio_url,cover_url,lyrics_url}` | `https://hd2lab.duckdns.org/sona/api/v1/catalog` |
| LJÓMA (영상) | `motion.video.{provider,url,project_ref}` | 공개된 렌더 산출물 URL |

- 외부 데이터(회차 목록·음원)를 이 저장소로 복제하지 않습니다. 표지·가사처럼 열람에 필요한 최소 자산만 둡니다.

## 6. 검증과 공개

```bash
npm run validate:content                 # 스키마·ID·참조·자산·공개 조합
node scripts/build-content-index.mjs     # 공개 인덱스 + 내부 프리뷰 인덱스
node scripts/build-content-index.mjs --public-only   # 공개 인덱스만 (릴리스)
npm run build                            # 위 + vite build + audit:public --strict
```

- 공개 판정은 인덱서 한 곳에서만 합니다(P-2). 화면에서 조건 분기로 숨기지 않습니다.
- 공개 빌드에는 `Public ∧ Published ∧ 유효 자산`만 들어가고, Private 이웃 ID는 문서에서도 제거됩니다.
- 배포 전에는 반드시 `audit-public.mjs --strict`가 PASS여야 합니다.

## 7. 자주 나는 오류

| 메시지 | 원인 | 해결 |
| --- | --- | --- |
| `C-7 … path not found` | 자산·본문 경로 오타 | 경로를 `content/...` 기준으로 수정 |
| `C-5 duplicate id/slug` | 복사한 문서의 id 미변경 | `id`·`slug` 변경 |
| `C-6 … target not found` | 관계 대상 ID 오타·미등록 | 먼저 대상 문서 등록 |
| `P-4 … signed parameter` | 서명 URL 사용 | 공개 URL로 교체 |
| `P-1 … marked public but not publishable` | Public+Published인데 자산/URL 없음 | 자산 등록 또는 상태 조정 |
| `C-2 Published but visibility=Private` | 상태 조합 모순 | `Archived` 또는 Public 전환 |
