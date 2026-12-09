# BRAND PROVENANCE — HD²LAB Contents Hub

- 워크오더: `WO-CONTENTS-HUB-01` §3 (Reference Audit) · §7.5 (Branding)
- 감사일: 2026-12-10 (Asia/Seoul)
- 감사자: Pickle (개발 대행) / 커밋 작성자 규격 `HD2 <chunxiang2022@gmail.com>`
- 목적: Contents Hub가 **무엇을 어디서 가져오고, 어떤 값을 그대로 써야 하며, 무엇을 하면 안 되는지**를 추측 없이 고정합니다.

---

## 1. 원본 기준 (Source of Truth)

| 항목 | 값 |
| --- | --- |
| 저장소 | `HyangDan2/HyangDan2.github.io` (public, HD²Lab Main Portal = Web-HQ) |
| 배포 URL | `https://hyangdan2.github.io/` |
| 브랜치 | `main` |
| **기준 Commit SHA** | **`9ae4fd942b54000d1a978d208b5abe973d32fbbe`** |
| 커밋 시각 | 2026-12-09 01:21:17 +0000 (2026-12-09 10:21 KST) |
| 커밋 메시지 | `chore(data): refresh the latest updates snapshot` |
| 확인 방법 | `gh repo list`, `git clone --depth 1`, `sha256sum` |

### 1.1 로컬 `main` = 라이브 확인

| 파일 | 로컬 SHA-256(앞 16) | 라이브 | 판정 |
| --- | --- | --- | --- |
| `assets/hd2-theme.css` | `d040e9a4efcead31` | 동일 | ✅ |
| `assets/favicon.svg` | `5bef6e8ebe6f54d1` | 동일 | ✅ |
| `og-image.png` | `00db5abbdbf94334` | 동일 | ✅ |

→ 아래 값들은 **라이브 화면과 같은 상태**에서 측정했습니다.

## 2. 공식 정적 자산 (바이트 단위 복사 대상)

Phase 02의 `web/public/assets/hd2lab/`에 그대로 복사합니다. 값을 새로 만들지 않습니다.

| 원본 경로 (`9ae4fd9`) | 크기 | SHA-256(앞 16) | 용도 |
| --- | --- | --- | --- |
| `assets/favicon.svg` | 256 B | `5bef6e8ebe6f54d1` | 주 파비콘 (벡터 Skew Mark, 64×64 viewBox) |
| `assets/favicon-32x32.png` | 713 B | `005a29feb2d4af1e` | 32×32 PNG |
| `favicon.ico` (루트) | 5,485 B | `55007328d3660baa` | 브라우저 호환 ICO (16·32·48·64) |
| `assets/apple-touch-icon.png` | 3,620 B | `89df25b739653018` | iOS 180×180 |
| `assets/hd2-theme.css` | 3,135 B | `d040e9a4efcead31` | Light/Dark 슬라이드 스위치 |
| `assets/hd2-theme.js` | 6,200 B | `1a2fb1a70c710f45` | 테마 런타임 |
| `assets/hd2-share.css` | 2,799 B | `21d394c93740ec25` | 공유 버튼·토스트 |
| `assets/hd2-share.js` | 2,803 B | `f27bbd05603e6684` | 공유 동작 |
| `og-image.png` | 846,475 B | `00db5abbdbf94334` | OG 카드 1200×630 |

주의: 루트 `favicon.ico`(4종)와 `assets/favicon.ico`(구버전 2종)는 다른 파일입니다. **루트 것을 씁니다**(Research Hub와 동일 판단).

## 3. 디자인 토큰 (실측)

### 3.1 색 — Soft Iris (라이트, 기본)

| 토큰 | 값 | 용도 |
| --- | --- | --- |
| `--bg` / `--background` | `#FAFAFD` | 페이지 바탕 |
| `--surface` | `#FFFFFF` | 카드·패널 |
| `--panel-soft` / `--panel-raised` | `#F4F1FC` | 보조 면 |
| `--border` | `#E8E4F2` | 경계 |
| `--line-soft` | `#EFEBF7` | 약한 구분선 |
| `--text` | `#1D192B` | 제목 |
| `--text-body` | `#544E68` | 본문 |
| `--muted` | `#68627A` | 보조 텍스트 |
| `--text-secondary` | `#7C7690` | 캡션 |
| `--accent` | `#8B6CE8` | 주 강조 |
| `--accent-hover` | `#7655D9` | hover |
| `--accent-text` | `#6B4CD6` | 강조 텍스트 |
| `--accent-soft` | `#F1ECFE` | 강조 배경 |

### 3.2 색 — Navy & Lavender (다크, `[data-theme="dark"]`)

`#0B1020` 바탕 · `#12192E` 서피스 · `#1A2340` 패널 · `#253154` 경계 · `#EEF2FF` 텍스트 · `#C6D0E9` 본문 · `#94A3C4` muted · `#A78BFA` 강조 · `rgba(167,139,250,.14)` 강조 배경.

### 3.3 타이포·형태

| 항목 | 값 |
| --- | --- |
| 본문 폰트 | `system-ui, -apple-system, BlinkMacSystemFont, "Pretendard", "Segoe UI", Roboto, "Apple SD Gothic Neo", "Malgun Gothic", sans-serif` |
| 코드 | `ui-monospace, SFMono-Regular, "JetBrains Mono", Menlo, Consolas, monospace` |
| 워드마크 | 25px / 800 / `letter-spacing: -1.5px` (`HD2Lab`) |
| 헤더 높이 | 88px · `rgb(250 250 253 / 88%)` + `backdrop-filter: blur(14px)` + 하단 1px 경계 |
| radius | pill `999px` · panel `14px` · card `12px` · control `10px` · item `9px` · small `8px` |
| shadow | card `0 1px 2px rgb(29 25 43 / 4%)` · pop `0 20px 46px rgb(29 25 43 / 16%)` |
| 상태색 | ok `#15803D` on `#E8F8EE` |

> Research Hub `src/styles/tokens.css`가 같은 값을 "재선언"으로 보관하고 있고, Web-HQ `style.css`와 값이 완전히 일치함을 확인했습니다. Contents Hub도 전체 복사 대신 필요한 값만 재선언합니다.

## 4. 공식 로고 = CSS `.mark`

래스터 `LOGO.png`·`about-logo.jpg`는 **로고로 쓰지 않습니다**(원형 뱃지 금지, 11-15 정정). 헤더 로고는 CSS 도형입니다.

```css
.mark{display:inline-block;width:17px;height:22px;border:3px solid var(--accent);transform:skewY(-23deg);position:relative;flex-shrink:0}
.mark:after{content:'';position:absolute;inset:4px -8px -7px 4px;border:2px solid var(--accent)}
.mark-sm{width:12px;height:15px;border-width:2px}
.mark-sm:after{inset:3px -6px -5px 3px;border-width:1.5px}
```

- 헤더에 인라인 `<svg>` 로고를 넣지 않습니다. 파비콘은 SVG 허용.
- 로크업: `<span class="mark"></span><span class="brand-name">HD2Lab</span><em>Contents Hub</em>` (`em` 앞 1px 세로 구분선).
- 파비콘·심볼은 **순수 투명** 배경. 스플래시 사각 크롭·다크 플레이트 타일 금지(`apple-touch-icon`·maskable만 불투명 허용).

## 5. 테마 계약

| 항목 | GitHub Pages 계열(우리 대상) | 개인 서버 계열(참고) |
| --- | --- | --- |
| 저장 키 | `localStorage['hd2-theme']` = `"light"` \| `"dark"` | `localStorage['hd2lab-theme']` |
| 적용 대상 | `documentElement[data-theme]` | `documentElement.dataset.theme` |
| 이벤트 | `hd2-theme-change` | — |
| 컨트롤 | 헤더 우측 58×30 캡슐 슬라이드 스위치(`.hd2-theme-switch`) | `theme-toggle.js` |
| 무깜빡임 | `<head>` 최상단 인라인 스크립트가 CSS 전에 `data-theme` 설정 | 동일 |

**Contents Hub는 Pages 계열 계약(`hd2-theme`)을 따릅니다.** 서버 서비스와 키가 다르므로 서버 프리뷰에 올릴 때는 `hd2-theme.js`의 저장 키를 바꾸지 않고, 프리뷰 래퍼에서 별도 처리합니다(§`ARCHITECTURE.md` §9.2).

## 6. 내비게이션 규격

| 뷰포트 | 규칙 |
| --- | --- |
| ≥1181px | 7개 탭 한 줄(`Web-HQ · Apps · Play · Tech · Diary · Info · About`) + 우측 테마 스위치 |
| ≤1180px | 내비가 둘째 줄로 분리 |
| ≤930px | 탭 숨김 + 44×44 메뉴 버튼 → Drawer `min(320px, 84vw)` |
| 공식 브레이크포인트 | 900px(허브 공통), 1180px·930px(Research Hub 실측) |

- Contents Hub의 탭은 서비스 메뉴가 아니라 **콘텐츠 유형**입니다: `Overview · Novels · Characters · Worlds · Stories · Music · Motion · Production`.
- 다른 허브로 가는 링크는 푸터의 `HD2Lab ↗` 하나만 둡니다(중복 내비 금지, WO §7.1).

## 7. 카드·버튼·모달 패턴

| 요소 | 규격 |
| --- | --- |
| 카드 | `--surface` + 1px `--border` + radius 12 + `--shadow-card`. 커버는 3:4(작품) / 1:1(음악) |
| 버튼(주) | `--accent` 배경 + 흰 글자, radius 10, 44px 높이(모바일 터치) |
| 버튼(보조) | `--surface` + 1px `--border`, hover 시 `--accent` 경계 |
| 칩·필터 | radius 999, 13px, 선택 시 `--accent-soft` + `--accent-text` |
| 모달·드로워 | `--surface`, radius 14, `--shadow-pop`/`--shadow-drawer`, 배경 스크림 `rgb(29 25 43 / 34%)` |
| 포커스 | `outline: 3px solid var(--accent); outline-offset: 3px` |
| 공유 버튼 | 우하단 44~48px `#7C5CFF` 원형, `navigator.share` → 클립보드+토스트 |

## 7.1 푸터 · About · 연락처 (추출값)

| 항목 | 값 | 출처 (`9ae4fd9`) |
| --- | --- | --- |
| 푸터 | `© 2026 HD2Lab` · `Today n · Total n`(GoatCounter) · `GitHub ↗ · About · Analysis` | `index.html` L230~239 |
| About | `https://hyangdan2.github.io/about/` — `HYPER DIMENSIONAL DESIGN LAB` / `Hello, World !` / `Explore ideas. Build systems. Expand possibilities.` | `about/index.html` |
| 문의 메일 | `hyperdimensionaldesignlab@gmail.com` (`mailto:`) — 공용 문의용. 버튼에 노출하지 않고 링크만 둡니다 | `about/index.html` |
| 방문자 | `GoatCounter` (`hd2lab.goatcounter.com`) — 허브 사이트에만 | `index.html` `<head>` |
| 외부 링크 | `https://github.com/HyangDan2` | 푸터 |

Contents Hub 푸터는 `© 2026 HD2Lab · Beyond Dimensions` + `HD2Lab ↗`(Web-HQ) + `About` 3요소로 단순하게 둡니다(중복 내비 금지, WO §7.1).

## 8. OG 메타데이터

- 표준: `og:site_name=HD2Lab`, `og:title=HD2Lab | <name>`, `og:type=website`, `og:locale=ko_KR`, `og:url`, 1200×630 PNG, `twitter:card=summary_large_image`, `?v=` 캐시 버스터.
- Web-HQ 실제 값: `og:image=https://hyangdan2.github.io/og-image.png?v=20261202-og`, `og:image:width=1200`, `og:image:height=630`, `og:image:alt` 포함.
- **관찰**: `Research-Hub/index.html`에는 `og:image`가 없고 `twitter:card`가 `summary`입니다. Contents Hub는 **`og:image` 1200×630 + `summary_large_image`를 필수**로 넣습니다(WO §7.5 OG Thumbnail). OG 이미지는 HTML/CSS + 공식 벡터를 Chromium으로 합성하고 **생성형 AI 이미지를 쓰지 않습니다**.
- 발행 HTML의 OG는 호별로 갱신합니다(`news`·`humor` 사례: `tools/Code.gs`가 매 발행 시 head 메타 재주입, 개별 호 `og:url`·`[날짜 시간]` 제목).

## 9. 콘텐츠 발행 서비스 (GitHub 밖)

### 9.1 HD2 Stories — 웹소설·웹툰 공개 열람

| 항목 | 값 |
| --- | --- |
| URL | `https://hd2lab.duckdns.org/stories/` (HTTP 200, 2026-12-10 확인) |
| 작품 | `/stories/works/{slug}/` · 회차 `/stories/works/{slug}/episodes/{n}/` |
| 미디어 | `/stories/media/{mediaId}/{uuid}-cover-1200.webp`(1024×1536), `-cover-600.webp`, `-thumb-640.webp`(640×853), `-episode-thumb-640.webp`(640×360) |
| 작품 상태 | `data-status="ongoing\|completed"` |
| 인증 | `data-auth-mode="sso"`, 관리자 `/admin/stories` |
| 현재 작품 | 웹소설: 향단이와 변사또(4화) · 제7성간공화국(4화) / 웹툰: Valkyrie ~ Ashen Gate ~(1화) · 놀러와요 엔타버스(9화, 2026-12-07까지) |

호환 규칙: Contents Hub는 **회차 목록·표지·공개 상태를 Stories에서 가져오고 중복 입력하지 않습니다.** `story.external.work_slug`로만 연결합니다.

### 9.2 SONA (구 HD2Music — 워크오더의 "Flow Music")

| 항목 | 값 |
| --- | --- |
| URL | `https://hd2lab.duckdns.org/sona/` (200). `/hd2music/` → 308 |
| 공개 카탈로그 | `GET /sona/api/v1/catalog` → `{version:1, workspaces:[{id,path,tracks:[{id,fileName,title,artist,album,duration,audio,cover,lyrics}]}]}` |
| 자산 | `/sona/api/v1/tracks/{24hex}/audio` · `/covers/{id}` · `/lyrics` |
| 현재 앨범 | Firstflow(`/music/hyangdani-firstflow/`, 5곡, 커버 있는 곡 LRC 제공), Special Single Masan Gulf(`마산만 겨울 풍경` 178.997초), VALKYRIE EIRA Trailer Theme(`/music/samples/`) |
| 소스 | `PKPilot0016` `fe9d58a` 포팅 + `Server-HQ/services/hd2music/` |

### 9.3 LJÓMA — 음악 비주얼라이저 영상

공개 앱 `https://hyangdan2.github.io/PKPilot0021/` (`main` `125cdff`). 실제 산출물 예: `마산만 겨울 풍경` 179.033초 · 1920×1080 30fps H.264/AAC(`masan-bay-floating-frame-1080p.mp4`).

## 10. 배포 정책

| 대상 | 정책 |
| --- | --- |
| GitHub Pages | 하위 경로(`https://hyangdan2.github.io/<Repo>/`). 신규 앱은 개별 PUBLIC 레포 + 자체 Pages |
| 빌드 | `Research-Hub`는 Actions(`deploy.yml`), 일부 레거시는 `main/` 직배포 |
| 개인 서버 | `hd2lab.duckdns.org` — Nginx, SSO(`admin-auth`), 서비스별 경로. **GitHub 레포와 별개 산출물** |
| 권한 | Pickle GitHub App에 `administration`·`pages`·`workflows` 없음 → 레포 생성·Pages 활성화·워크플로 푸시는 PO가 수행 |
| 커밋 작성자 | `HD2 <chunxiang2022@gmail.com>` |
| 방문자 추적 | `GoatCounter`는 허브 사이트에만. 콘텐츠 앱에는 넣지 않음 |

- 조사 시점 `https://hyangdan2.github.io/Contents-Hub/` → **404** (충돌 없음).
- `Research-Hub` `a070b8e`, `PKPilot0021` `125cdff`, `diary` `6bf4b61` 모두 HTTP 200으로 정상.

## 11. 금지 사항 (요약)

1. 신규 브랜드 스타일 창작 금지 — 위 토큰·`.mark`·문구(`Beyond Dimensions`)만 사용.
2. 로고·OG·랜딩에 생성형 AI 이미지 금지.
3. 원형 뱃지 `LOGO.png`·헤더 인라인 SVG 로고 금지.
4. 카탈로그·작품 목록 하드코딩 금지(정본 JSON/인덱스만).
5. 기존 6대 허브·앱 파일 수정 금지(별도 레포·별도 경로).
6. 브라우저에 GitHub PAT 저장 금지.
