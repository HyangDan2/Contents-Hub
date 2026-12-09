# HD²LAB Contents Hub

HD²LAB의 원작 소설·캐릭터 원화·세계관·웹툰·음악·영상과 제작 산출물을 **한 저장소에서 관리하고 열람**하는 Creative Asset Management Platform입니다.

- 브랜드: HD²LAB — *Beyond Dimensions*
- 기준 워크오더: `WO-CONTENTS-HUB-01` (Phase 01 완료 → **Checkpoint — PO Architecture Review**)
- 원본 정본: 이 저장소의 `content/` (Markdown + JSON + 자산). GitHub가 SSoT입니다.
- 배포: GitHub Pages `https://hyangdan2.github.io/Contents-Hub/` (아직 미배포 — 404)
- 서버·DB·인증: **새로 만들지 않습니다.**

## 지금 상태 (Phase 01)

| 항목 | 상태 |
| --- | --- |
| 원격 저장소 | ❌ 미생성 (`HyangDan2/Contents-Hub`) |
| 문서·스키마·시안 | ✅ 완료 |
| 웹 앱(`web/`) | ⏳ Phase 02 |
| 인덱서·검증 스크립트 | ⏳ Phase 02 (`schemas/` 계약과 픽스처는 완료) |
| 배포 | ⏳ Phase 04 |

## 문서

| 문서 | 내용 |
| --- | --- |
| [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md) | 시스템 구조·스택·디렉터리 계약·외부 연동·배포 |
| [`docs/CONTENT_SCHEMA.md`](docs/CONTENT_SCHEMA.md) | 메타데이터 계약·상태·관계·발행 조합 규칙 |
| [`docs/PUBLICATION_POLICY.md`](docs/PUBLICATION_POLICY.md) | Private/Public 경계·유출 검사·사고 대응 |
| [`docs/BRAND_PROVENANCE.md`](docs/BRAND_PROVENANCE.md) | 브랜드 자산 출처·SHA·토큰 실측값 |
| [`docs/ui-mockup/index.html`](docs/ui-mockup/index.html) | HD²LAB 테마 UI 시안 (Overview·3-panel·Mobile) |

## 구조

```text
content/      원본 (novels · characters · worlds · stories · music · motion · projects)
production/   제작 산출물 (workorders · prompts · storyboards · qa · releases) — 공개 금지
schemas/      JSON Schema 2020-12 계약
scripts/      인덱서·검증기 (Phase 02)
web/          Vite 6 + React 19 + TS 정적 앱 (Phase 02)
tests/        단위·E2E·픽스처
docs/         설계 문서·시안
```

## 콘텐츠 추가 (Phase 02 이후)

1. `content/<type>/<id>/` 폴더를 만들고 `<type>.json`·본문 `.md`·`assets/`를 넣습니다.
2. `npm run validate:content`로 스키마·참조·자산을 검증합니다.
3. `npm run build`가 인덱스를 만들고, `npm run audit:public`이 공개 유출을 검사합니다.
4. PR → 리뷰 → `main` 머지 → Pages 배포. (Private/Public 경계는 `docs/PUBLICATION_POLICY.md`)

## 브랜드

헤더 로고는 CSS `.mark`(듀얼 스큐), 테마는 Soft Iris 라이트 + Navy & Lavender 다크(`localStorage['hd2-theme']`), 파비콘은 Web-HQ 원본 그대로입니다. 새 스타일을 만들지 않습니다.

---

© 2026 HD²Lab. Beyond Dimensions.
