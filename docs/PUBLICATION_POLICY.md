# PUBLICATION POLICY — HD²LAB Contents Hub

- 워크오더: `WO-CONTENTS-HUB-01` §9 (Publication Boundary) · §8 (GitHub Integration)
- 대상: Contents-Hub 저장소·빌드·배포에 관여하는 사람과 AI 에이전트
- 상태: Phase 01 제출본. Phase 02에서 `scripts/validate-content.mjs`·`scripts/audit-public.mjs`로 구현합니다.

---

## 0. 원칙

> **비공개 원작·원화가 공개 빌드에 한 바이트도 섞이지 않는다.**

| # | 원칙 |
| --- | --- |
| P-0 | 기존 인증 인프라가 확인되지 않으면 Private 자산을 **공개 배포하지 않는다.** 열람은 로컬 프리뷰로만. |
| P-1 | 공개 대상은 `visibility === "Public"` **그리고** `status === "Published"` **그리고** 모든 공개 참조가 유효한 항목뿐이다. 셋 중 하나라도 아니면 공개 인덱스에 들어가지 않는다. |
| P-2 | 공개 여부 판정은 **인덱서 한 곳**에서만 한다. 화면(React)에서 조건 분기로 숨기는 방식은 금지한다(숨김 ≠ 미포함). |
| P-3 | 공개 빌드는 `content/`·`production/` 원본을 **복사하지 않고**, 공개 판정을 통과한 파생물만 `web/public/data/`·`web/public/content/`에 쓴다. |
| P-4 | 외부 자산 URL은 공개 접근이 확인된 https만 쓴다. 서명 URL·만료 URL·토큰 포함 URL 금지. |
| P-5 | 브라우저 번들·HTML·JSON 어디에도 GitHub PAT·토큰·쿠키·SSO 세션이 들어가지 않는다. 웹 UI의 GitHub 쓰기 기능은 범위 밖이다(§8). |
| P-6 | `production/`(워크오더·프롬프트·콘티·QA·릴리스 노트)는 **어떤 경우에도 공개 배포하지 않는다.** |
| P-7 | 배포 전 `dist/` 전체를 다시 검사한다. 원본 검사와 아티팩트 검사는 서로를 대체하지 않는다(2중 게이트). |
| P-8 | 미검증 항목은 `UNVERIFIED`로 보고한다. "아마 안전하다"는 통과 사유가 아니다. |

## 1. 경계 지도

| 자산 | 저장 위치 | 공개 빌드 | 전체 열람 |
| --- | --- | --- | --- |
| 원작 소설 본문 `.md` | `content/novels/**` | Public ∧ Published 챕터만 | 로컬 프리뷰 |
| 캐릭터 원화(승인/실험) | `content/characters/**` | 승인 + 공개 항목만 | 로컬 프리뷰 |
| 웹툰 컷·콘티 | `content/stories/**`, `production/storyboards/**` | 공개 회차의 컷만 | 로컬 프리뷰 |
| 외부 공개 자산 | HD2 Stories·SONA URL | URL 참조만 | 동일 |
| 제작 프롬프트 | `production/prompts/**` | **절대 불포함** | 로컬 프리뷰 |
| QA·워크오더·릴리스 | `production/**` | **절대 불포함** | 로컬 프리뷰 |
| 인덱스 | `catalog.json`, `web/public/data/` | 공개 판정 통과분만 | `_private/`(gitignore) |

## 2. 파이프라인 게이트

```text
① validate-content.mjs  ── 스키마·ID·참조·자산·공개 조합(C-1~C-8) ── 실패 시 중단
② build-content-index.mjs ── 공개/내부 인덱스 분리 생성
③ vite build             ── dist/ 생성 (web/public/data, web/public/content 포함)
④ audit-public.mjs       ── dist/ + public/ + src/ 유출 스캔 ── 실패 시 중단
⑤ smoke (Playwright)     ── 공개 URL에서 Private 항목 부재 확인
⑥ deploy                 ── GitHub Pages
```

- ①~④ 중 하나라도 실패하면 **배포하지 않는다.** 단계 건너뛰기 금지.
- ④의 검사 항목은 아래 §4.

## 3. 공개 판정 상세

### 3.1 항목 단위

```text
공개 가능 = visibility=="Public"
          ∧ status=="Published"
          ∧ cover/path 자산이 공개 조건 충족
          ∧ relations[].target_id 중 공개 대상이 아닌 항목을 노출하지 않음
          ∧ fixture != true
```

- `relations`에 Private 항목이 걸려 있으면, 공개 화면에는 그 관계를 **표시하지 않는다**(제목·ID·개수도 노출 금지 — 존재 유추 방지). 관계 자체는 내부 인덱스에 남긴다.
- `Published`로 바꾸면 공개, `Archived`로 바꾸면 목록에서 빠지지만 URL이 남아 있으면 404/410 응답을 명확히 한다(직접 URL 접근 차단, P-1).

### 3.2 자산 단위

| 자산 | 공개 조건 |
| --- | --- |
| `content/` 내부 이미지 | 소속 문서가 공개 가능 + `asset.status != "deprecated"` |
| 외부 URL(SONA·Stories) | `https` + 공개 접근 200 확인 + 토큰·서명 파라미터 없음 |
| 영상 | 공개 URL이거나 공개 문서의 `assets/` 안에 있는 파일만 |

## 4. 아티팩트 유출 검사 (`audit-public.mjs`)

`dist/` 전체(텍스트·JSON·SVG·소스맵)를 대상으로 다음 패턴을 스캔합니다.

| 코드 | 검사 |
| --- | --- |
| A-1 | GitHub 토큰 형태(`ghp_`, `github_pat_`, `gho_`, `ghu_`), Bearer 헤더 문자열 |
| A-2 | 내부 호스트·사설 주소(`localhost`, `127.0.0.1`, `10.*`, `192.168.*`, `*.local`, `duckdns` 중 비공개 경로) |
| A-3 | `file://`, 절대 파일 경로(`/home/`, `/mnt/`, `C:\`) |
| A-4 | `.env`, `secret`, `password`, `private_key`, `Authorization:` 문자열 |
| A-5 | `production/` 경로 문자열(워크오더 파일명·프롬프트 경로) |
| A-6 | 공개 인덱스에 `visibility:"Private"` 또는 `status` 가 Published가 아닌 항목 ID |
| A-7 | `fixture: true` 항목 |
| A-8 | 소스맵(`*.map`) 포함 여부 — 포함 시 경고 |
| A-9 | 외부 스크립트/링크 호스트 목록(허용 목록: `hyangdan2.github.io`, `hd2lab.duckdns.org`, `gc.zgo.at` 등) |

- A-1·A-3·A-5·A-6·A-7은 **실패(exit 1)**, A-2·A-4·A-8·A-9는 strict 모드에서 실패.
- 검사 결과는 `docs/qa/audit-<date>.md`에 남긴다.

## 5. 전체 자산 열람 (Private 포함)

| 방식 | 범위 | 준비 | 상태 |
| --- | --- | --- | --- |
| 로컬 프리뷰(`npm run dev`) | 전체 | 저장소 clone + `npm ci` | **기본** |
| 서버 SSO 프리뷰 | 전체 | 개인 서버 `admin-auth` SSO 뒤 `/contents/` 경로. 신규 인증 서버 금지 | Phase 04 승인 사항 |
| 공개 Pages | 공개분 | GitHub Actions | Phase 04 |

- 서버 프리뷰는 기존 인증(`hd2lab.duckdns.org` SSO, `data-auth-mode="sso"` 계열)을 재사용합니다. 새 로그인 체계를 만들지 않습니다.
- 서버에 올리는 경우에도 공개 Pages 빌드와 **다른 산출물**(`dist-internal/`)을 쓰고, 공개 경로로 복사하지 않습니다.

## 6. 사고 대응

1. 유출 발견 즉시 배포 중단(워크플로 비활성) → 공개 URL에서 해당 아티팩트 삭제.
2. 유출 범위 기록: 어떤 파일·어떤 항목·언제부터(커밋 SHA).
3. 원인 수정 후 A-6/A-7 검사에 **회귀 테스트**를 추가한다(같은 유형 재발 방지).
4. PO 보고. 토큰이 섞였다면 해당 토큰 폐기·재발급.

## 7. 배포 전 체크리스트

- [ ] `npm run validate:content` → `PASS — 0 error(s)`
- [ ] `npm run build` 성공, `dist/data/index.json`의 `counts.total`이 공개 대상 수와 일치
- [ ] `npm run audit:public -- --strict` → `PASS`
- [ ] `dist/` 안에 `production/` 문자열 0건
- [ ] 공개 사이트에서 Private 항목 ID 직접 URL 접근 → 404
- [ ] 외부 자산(Stories·SONA) URL 200 확인
- [ ] `catalog.json`의 `source.commit`이 배포 커밋과 일치
- [ ] 기존 HD²LAB 서비스(6대 허브·앱) HTTP 200 유지

## 8. 현재 상태 (Phase 01)

| 항목 | 값 |
| --- | --- |
| 공개 배포 | **없음** (`https://hyangdan2.github.io/Contents-Hub/` → 404) |
| 원격 저장소 | **미생성** (`HyangDan2/Contents-Hub`) |
| 공개 대상 콘텐츠 | 0건 (Phase 02에서 등록) |
| Private 열람 | 로컬 프리뷰만 |
| 서버 프리뷰 | 미구성 |

→ Phase 02~04에서도 이 표가 "미구성"으로 남아 있으면 배포하지 않습니다.
