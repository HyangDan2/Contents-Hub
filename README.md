# HD²LAB Contents Hub

HD²LAB의 원작 소설·캐릭터 원화·세계관·웹툰·음악·영상과 제작 산출물을 **한 저장소에서 관리하고 열람**하는 Creative Asset Management Platform입니다.

- 브랜드: HD²LAB — *Beyond Dimensions*
- 기준 워크오더: `WO-CONTENTS-HUB-01` (Phase 01 승인 → **Phase 02 구현 · Phase 03 QA · Phase 04 릴리스 준비 완료**)
- 원본 정본: 이 저장소의 `content/` (Markdown + JSON + 자산). GitHub가 SSoT입니다.
- 배포 대상: GitHub Pages `https://hyangdan2.github.io/Contents-Hub/` — **아직 라이브 아님** (Private 저장소 Pages 미제공, `docs/DEPLOYMENT_GUIDE.md`)
- 새 백엔드·DB·인증: **없습니다.** 정적 SPA + 빌드 타임 인덱서입니다.

## 지금 상태 (v0.1.0)

| 항목 | 상태 |
| --- | --- |
| 원격 저장소 | ✅ `HyangDan2/Contents-Hub` (Private) |
| 문서·스키마·시안 | ✅ Phase 01 |
| 웹 앱(`web/`) | ✅ Vite 6 · React 19 · TypeScript · Zod · HashRouter |
| 인덱서·검증·유출 검사 | ✅ `scripts/build-content-index.mjs` · `validate-content.mjs` · `audit-public.mjs` |
| 콘텐츠 등록 | ✅ 23문서 (소설 2 · 웹툰 2 · 음악 7 · 캐릭터 1 · 세계관 1 · 모션 1 · 프로젝트 6 · 제작기록 3) |
| 테스트 | ✅ 단위 8/8 · E2E 33/33 (공개·내부) · audit A-1~A-9 0 findings |
| 배포 | ⏳ 보류 — Private 저장소 Pages 가용성 미확인 |

## 문서

| 문서 | 내용 |
| --- | --- |
| [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md) | 시스템 구조·스택·디렉터리 계약·외부 연동·배포 |
| [`docs/CONTENT_SCHEMA.md`](docs/CONTENT_SCHEMA.md) | 메타데이터 계약·상태·관계·발행 조합 규칙 |
| [`docs/PUBLICATION_POLICY.md`](docs/PUBLICATION_POLICY.md) | Private/Public 경계·유출 검사·사고 대응 |
| [`docs/BRAND_PROVENANCE.md`](docs/BRAND_PROVENANCE.md) | 브랜드 자산 출처·SHA·토큰 실측값 |
| [`docs/CONTENT_AUTHORING_GUIDE.md`](docs/CONTENT_AUTHORING_GUIDE.md) | 콘텐츠 등록·수정 절차와 파일 규칙 |
| [`docs/DEPLOYMENT_GUIDE.md`](docs/DEPLOYMENT_GUIDE.md) | 로컬 프리뷰·빌드·Pages 배포 절차 |
| [`docs/QA_REPORT.md`](docs/QA_REPORT.md) | Phase 03 검증 결과·증빙·미검증 항목 |
| [`AGENTS.md`](AGENTS.md) | AI 에이전트 작업 계약 |

## 구조

```text
content/      원본 (projects · novels · characters · worlds · stories · music · motion · production)
production/   제작 산출물 (workorders · prompts · storyboards · qa · releases) — 공개 금지
schemas/      JSON Schema 2020-12 계약 (10종)
scripts/      인덱서 · 검증기 · 유출 검사 · 정적 서버 · 브라우저 QA
web/          Vite 6 + React 19 + TS 정적 앱 (src/ · public/assets/hd2lab/)
tests/        단위·계약 테스트(node:test) · 픽스처
docs/         설계 문서·시안·QA 기록
```

## 빠르게 시작

```bash
npm ci && (cd web && npm ci)

npm run dev          # index 생성 + http://localhost:5180/Contents-Hub/ (전체: Private 포함)
npm run build        # 공개 인덱스(--public-only) + 프로덕션 빌드 + audit
npm run build:internal   # 내부 프리뷰 빌드 (dist-internal)
npm run preview      # 빌드된 공개 산출물 서빙
npm test             # 스키마·참조·발행 경계 단위 테스트
npm run qa:browser   # Playwright: 1920/1440/390, 라이트·다크, 유출 검사
```

## 콘텐츠 추가

1. `content/<type>/<id>/` 폴더에 `<type>.json` · 본문 `.md` · `assets/`를 넣습니다.
2. `npm run validate:content`로 스키마·참조·자산을 검증합니다.
3. `npm run build`가 인덱스를 만들고 `audit-public.mjs`가 공개 유출을 검사합니다.
4. PR → 리뷰 → `main` 머지 → (Pages 사용 가능 시) 자동 배포.
   경계 규칙은 [`docs/PUBLICATION_POLICY.md`](docs/PUBLICATION_POLICY.md), 절차는 [`docs/CONTENT_AUTHORING_GUIDE.md`](docs/CONTENT_AUTHORING_GUIDE.md).

### 공개 조건 (한 줄)

> `visibility: "Public"` **그리고** `status: "Published"` **그리고** 모든 공개 참조가 유효할 때만 공개 빌드에 들어갑니다.
> 판정은 인덱서 한 곳에서만 하고, 화면에서 숨기는 방식은 쓰지 않습니다.

## 브랜드

헤더 로고는 CSS `.mark`(듀얼 스큐), 테마는 Soft Iris 라이트 + Navy & Lavender 다크(`localStorage['hd2-theme']`), 파비콘·OG 카드는 Web-HQ 원본 그대로입니다. 새 스타일을 만들지 않습니다.

---

© 2026 HD²Lab. Beyond Dimensions.
