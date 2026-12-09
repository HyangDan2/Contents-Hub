# CHECKPOINT — PO Architecture Review (Phase 01)

- 워크오더: `WO-CONTENTS-HUB-01`
- 제출일: 2026-12-10 (Asia/Seoul)
- 범위: Phase 01 — Audit & Architecture **완료 / Phase 02 착수 전 승인 대기**
- 저장소: 로컬 `/workspace/repos/Contents-Hub` (원격 `HyangDan2/Contents-Hub` **미생성**)

---

## 1. 승인 요청 5항목

| # | 항목 | 산출물 | 한 줄 요약 |
| --- | --- | --- | --- |
| 1 | Architecture | `docs/ARCHITECTURE.md` | Vite6+React19+TS 정적 SPA, `content/` 단일 정본, 빌드 타임 인덱서·검증기, 신규 백엔드/DB/인증 0 |
| 2 | Repository Structure | `docs/ARCHITECTURE.md` §5 + 저장소 실물 | WO §4 트리 유지(`contents/`→`content/`만 변경), `web/`·`schemas/`·`scripts/`·`tests/`·`docs/` |
| 3 | Metadata Contract | `docs/CONTENT_SCHEMA.md` + `schemas/*.schema.json` (10종) | 공통 14필드, 상태 6종, 공개 2종, 유형 확장 7종, ID 관계 그래프, 픽스처 8/8 PASS |
| 4 | HD²LAB 테마 UI Mockup | `docs/ui-mockup/` + 스크린샷 + `assets/og-contents-hub.png` | 실측 토큰·공식 `.mark`·실제 공개 콘텐츠로 Overview/3-panel 5종/Mobile, OG 카드 1200×630 |
| 5 | Private/Public 배포 구조 | `docs/PUBLICATION_POLICY.md` + `ARCHITECTURE.md` §9 | 공개 = Public ∧ Published ∧ 유효 자산, 인덱서 단일 판정, `dist/` 2차 유출 검사 |

## 2. 스크린샷 (실제 렌더, 생성형 목업 아님)

| 파일 | 뷰포트 | 내용 |
| --- | --- | --- |
| `downloads/contents-hub-phase01/desktop-overview.png` | 1920×1080 @2x | Library·필터·카드·제작 현황 |
| `downloads/contents-hub-phase01/desktop-detail-3panel.png` | 1920×1080 @2x | 소설 3-panel Reader |
| `downloads/contents-hub-phase01/mobile-view.png` | 390×844 @3x | 모바일 Library + 하단 탭바 |
| `…/desktop-detail-character.png` | 1920×1080 @2x | 캐릭터 시트(승인 1 / 미제작 3 슬롯) |
| `…/desktop-detail-story.png` | 1920×1080 @2x | 웹툰 리더(1080×1920·세이프존) |
| `…/desktop-detail-music.png` | 1920×1080 @2x | 음악 플레이어(SONA 연동) |
| `…/desktop-detail-motion.png` | 1920×1080 @2x | 영상 뷰어(LJÓMA 렌더) |
| `…/overview-dark.png` | 1920×1080 @2x | Navy & Lavender 다크 |
| `…/laptop-overview-1366.png` / `tablet-overview-768.png` | | 반응형 |

- 필수 3종은 `docs/ui-mockup/screenshots/`에도 보관했습니다.
- 가로 오버플로 0건(1920/1366/768/390 × 6개 뷰 측정), 콘솔 오류 0건.

## 3. 조사 결과 요약

| 대상 | 실제 | 근거 |
| --- | --- | --- |
| Main Portal | `HyangDan2/HyangDan2.github.io` @ `9ae4fd9` | 라이브 = 로컬 파일 해시 일치 |
| HD2 Stories | GitHub 레포 아님 → `hd2lab.duckdns.org/stories/` 라이브(200) | 작품 4·회차·미디어 URL 구조 확인 |
| Flow Music | GitHub 레포 아님 → **SONA** `hd2lab.duckdns.org/sona/`(200) | `/sona/api/v1/catalog` 실데이터 확인 |
| LJÓMA | `PKPilot0021` @ `125cdff` | 179.033s 렌더 산출물 확인 |
| 디자인 자산 | Web-HQ `assets/*` 9종 + `style.css` 토큰 | SHA-256 기록(`docs/BRAND_PROVENANCE.md`) |
| 기존 배포 정책 | Pages(Actions) + 개인 서버(SSO) 이원 | `/Contents-Hub/` 현재 404로 충돌 없음 |

## 4. PO 결정 필요 (Phase 02 착수 전)

1. **저장소 생성**: `HyangDan2/Contents-Hub` **Private** 생성 + Pickle 앱 접근 추가 (권한 없음 → PO 수행)
2. **워크플로**: `workflows` 권한 부여 또는 Pages Source를 `GitHub Actions`로 설정 (`docs/ci/pages.yml.example` 사용)
3. **초기 콘텐츠 범위**: Stories 4작품 + SONA Firstflow 앨범/마산만 싱글 + 향단이 캐릭터를 1호 등록 대상으로 제안
4. **Private 전체 열람**: 로컬 프리뷰(기본) / 서버 SSO 프리뷰(Phase 04 별도 승인) 중 선택
5. **공개 배포 시점**: 공개 대상이 0건이면 빈 사이트가 배포됩니다. 콘텐츠 등록 후 배포를 권합니다.

## 5. 승인 시 다음 단계 (One-Shot)

Phase 02 구현 → Phase 03 QA(E2E 4 뷰포트·유출 검사) → Phase 04 배포·릴리스(v0.1.0) → `FINAL_REPORT.md`.
