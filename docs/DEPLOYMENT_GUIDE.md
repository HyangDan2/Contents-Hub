# DEPLOYMENT GUIDE — HD²LAB Contents Hub

- 대상: 로컬 프리뷰, 릴리스 빌드, GitHub Pages 배포
- 현재 상태(2026-12-10): 저장소 `HyangDan2/Contents-Hub` = **Private**, GitHub 플랜 = Free → **Private 저장소 Pages 미제공**
- 원격 `main` = `924c46d`, 태그 `v0.1.0` 푸시 완료. Actions 워크플로 0개, 공개 URL `404`.
- `.github/workflows/pages.yml` 푸시는 App 권한 때문에 거부됨:
  `remote rejected … refusing to allow a GitHub App to create or update workflow '.github/workflows/pages.yml' without 'workflows' permission`
  → 워크플로 원본은 `docs/ci/pages.yml.example`에 있습니다.
- 따라서 v0.1.0의 배포는 **보류(BLOCKED)** 상태이며, 아래 3가지 경로 중 하나가 필요합니다.

---

## 1. 로컬 프리뷰 (전체 자산, 인증 불필요)

```bash
npm ci && (cd web && npm ci)
npm run dev
# → http://localhost:5180/Contents-Hub/  (Private 항목까지 모두 보임)
```

- `npm run dev`는 먼저 `node scripts/build-content-index.mjs`를 실행해 `web/public/data/_private/`까지 만듭니다.
- 헤더에 `내부 프리뷰` 배지가 표시됩니다.
- 공개 사이트와 같은 화면을 보되, Private 항목은 카드에 잠금 아이콘으로 표시됩니다.

## 2. 릴리스 빌드 (공개 산출물)

```bash
npm run build
# 1) node scripts/build-content-index.mjs --public-only   (Public ∧ Published만)
# 2) cd web && npm run build                              (dist/)
# 3) node scripts/audit-public.mjs --strict                (A-1~A-9)
npm run preview       # http://localhost:8081/Contents-Hub/
```

- `--public-only`는 `web/public/data/`·`web/public/content/`를 매번 새로 씁니다. 이전 빌드의 Private 파일이 남지 않습니다.
- `audit-public.mjs`가 하나라도 실패하면 배포하지 않습니다(2중 게이트).
- 배포 대상은 `web/dist/` 하나입니다.

## 3. 내부 프리뷰 빌드

```bash
npm run build:internal     # dist-internal/ — Private 포함, 공개 경로로 복사 금지
```

- 서버 SSO(`hd2lab.duckdns.org` 기존 인증) 뒤에 올릴 때 쓰는 산출물입니다.
- 공개 Pages 빌드(`dist/`)와 **다른 폴더**이며, 서로 대체하지 않습니다.

## 4. GitHub Pages 배포 경로

### 4-A. 저장소를 Public으로 전환 (가장 단순)

1. GitHub → `HyangDan2/Contents-Hub` → Settings → General → Danger Zone → **Change visibility → Public**
2. Settings → Pages → **Source: GitHub Actions**
3. `main`에 push → `.github/workflows/pages.yml`의 `qualify` → `deploy` 실행
4. `https://hyangdan2.github.io/Contents-Hub/` 확인

> 콘텐츠 경계는 저장소 공개 여부와 무관하게 `content/`의 `visibility`·`status`로 지켜집니다.
> 다만 저장소가 Public이 되면 `production/`·Private 원고 파일 자체가 GitHub에서 읽힙니다.
> Private 원본을 GitHub에 두지 않으려면 4-B를 선택하세요.

### 4-B. Pages가 포함된 플랜으로 전환

- GitHub **Pro** 이상이면 Private 저장소에서도 Pages를 켤 수 있습니다(Settings → Pages → GitHub Actions).
- 이 경우 저장소는 Private로 유지되고, 배포 산출물(`dist/`)만 공개됩니다. 권장 경로입니다.

### 4-C. 개인 서버 SSO 프리뷰 (배포 대신)

- 기존 `hd2lab.duckdns.org` 인증 뒤에 `dist-internal/`을 `/contents/`로 붙입니다.
- 신규 인증 서버를 만들지 않으며, 공개 URL은 만들지 않습니다.
- 서버 작업은 별도 승인 사항입니다(Phase 01 §9.2).

## 5. Actions 실행 조건

| 항목 | 요구 |
| --- | --- |
| Workflow 파일 | `.github/workflows/pages.yml` (커밋됨) |
| App 권한 | `workflows` 권한이 없으면 워크플로 파일 푸시가 403 — 이 경우 PO가 웹에서 파일을 추가 |
| Pages Source | **GitHub Actions** (Branch 배포 아님) |
| Environment | `github-pages` (자동 생성) |
| Node | 22 (`actions/setup-node`) |
| Playwright | 워크플로에서 `npx playwright-core install --with-deps chromium` |

## 6. 배포 전 체크리스트

- [ ] `npm run validate:content` → `PASS — 0 error(s)`
- [ ] `npm test` → 8/8
- [ ] `(cd web && npm run typecheck)` → 0 error
- [ ] `npm run build` 성공, `dist/data/index.json`의 `counts.total` = 공개 대상 수
- [ ] `node scripts/audit-public.mjs --strict` → `PASS`
- [ ] `dist/` 안에 `production/` 문자열 0건, `data/_private` 부재
- [ ] 공개 사이트에서 Private 항목 직접 URL → 미렌더
- [ ] 외부 자산(Stories·SONA) URL 200
- [ ] `catalog.json`의 `source.commit` = 배포 커밋
- [ ] 기존 HD²LAB 서비스(6대 허브·앱) HTTP 200 유지

## 7. 롤백

1. `main`에서 직전 정상 커밋으로 revert PR을 만들고 머지합니다(히스토리 보존).
2. Pages는 마지막 성공 배포를 유지하므로, revert 머지 후 Actions가 다시 배포합니다.
3. 유출 사고라면 `docs/PUBLICATION_POLICY.md` §6 절차(배포 중단 → 범위 기록 → 회귀 테스트 추가)를 따릅니다.
