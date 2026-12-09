WO-CONTENTS-HUB-01

HD²LAB Contents Hub — Creative Asset Management Platform

* Assignee: PickleAI
* Owner: HD²LAB
* Repository: HyangDan2/Contents-Hub
* Target Release: v0.1.0
* Execution: Implementation → QA → Deployment → Final Report
* Brand Identity: HD²LAB — Beyond Dimensions

1. Objective

HD²LAB에서 제작하는 원작 소설, 캐릭터 원화, 세계관, 웹툰, 음악, 영상 및 관련 제작 산출물을 통합 관리하고 열람할 수 있는 Contents Hub를 구축한다.

GitHub Repository를 창작 자산의 SSoT(Single Source of Truth)로 사용하며, 인간과 AI 에이전트가 동일한 콘텐츠 및 제작 설정을 참조할 수 있도록 한다.

본 프로젝트는 단순 콘텐츠 감상 사이트가 아닌 Creative Asset Management Platform을 지향한다.

2. Mandatory Principles

* Static Web First.
* GitHub 기반 버전 관리.
* Markdown / JSON / Image 기반 콘텐츠 관리.
* 기존 HD²LAB 디자인 시스템 재사용.
* 콘텐츠와 UI 소스코드 분리.
* 원작 IP와 파생 콘텐츠 간 관계 관리.
* AI Agent Readable Architecture.
* Desktop / Mobile Responsive.
* 불필요한 백엔드, DB, 인증 서버 신규 개발 금지.
* 하드코딩된 작품 목록 및 가짜 운영 데이터 금지.
* 기존 HD²LAB 운영 서비스에 영향 금지.

3. Reference Audit

구현 전 기존 HD²LAB 관련 저장소 및 서비스를 조사한다.

필수 조사 대상:

* HD²LAB Main Portal
* HD2 Stories
* Research Hub
* Flow Music
* LJÓMA
* 기존 공통 로고 및 디자인 리소스
* 기존 GitHub Pages 및 서버 배포 정책

확인 항목:

* Logo 및 Favicon
* Typography
* Color Token
* Navigation
* Card / Button / Modal
* Dark / Light Theme 지원 여부
* OG Metadata 및 Thumbnail
* 실제 콘텐츠 저장 및 배포 구조

기존 디자인 자산을 최대한 재사용하고 임의의 신규 브랜드 스타일을 만들지 않는다.

4. Repository Architecture

신규 Repository를 생성하되 기존 동명의 저장소가 존재하면 해당 저장소를 우선 검토한다.

초기 생성 시 Private Repository를 기본으로 한다.

Contents-Hub/
├── README.md
├── AGENTS.md
├── catalog.json
├── contents/
│   ├── projects/
│   ├── novels/
│   ├── characters/
│   ├── worlds/
│   ├── stories/
│   ├── music/
│   └── motion/
├── production/
│   ├── workorders/
│   ├── prompts/
│   ├── storyboards/
│   ├── qa/
│   └── releases/
├── schemas/
├── scripts/
├── web/
├── tests/
├── docs/
└── .github/
    └── workflows/

상기 구조는 논리적 기준이다. 기존 HD²LAB 기술 스택과 빌드 환경을 조사한 후 실제 구현 구조를 결정한다.

5. Information Architecture

5.1 Overview

* 전체 콘텐츠 현황
* Original IP 목록
* 최근 수정 콘텐츠
* 제작 중인 프로젝트
* 승인 및 발행 상태
* 프로젝트별 연관 콘텐츠

5.2 Novels

* 원작 소설 목록
* 작품 표지
* 작품 소개
* 챕터별 Markdown 열람
* 챕터 Navigation
* 원작 버전 정보
* 연관 캐릭터 및 파생 콘텐츠

소설을 읽기 편한 Reader Mode를 제공한다.

5.3 Characters

* 캐릭터 카드
* 대표 원화
* Character Sheet
* Expression Sheet
* Costume Sheet
* Pose Reference
* 캐릭터 프로필
* 이미지 생성 프롬프트
* 승인된 원화 버전
* 소속 세계관 및 등장 작품

이미지 확대 및 원본 확인 기능을 제공한다.

승인된 원화와 실험용 원화를 명확히 구분한다.

5.4 Worlds

* 세계관 소개
* 주요 장소
* 사건 및 타임라인
* 등장인물 관계
* 세계관 설정 문서
* 관련 작품 연결

5.5 Stories

* 웹툰 작품 목록
* 작품 표지
* 회차별 목록
* 개별 컷 갤러리
* 웹툰 Reader Mode
* 콘티 및 대사
* 원작 소설 연결
* 제작 및 QA 상태

기존 HD2 Stories 운영 콘텐츠의 구조를 조사하고 호환성을 확보한다.

5.6 Music

* Album / Track 목록
* Album Cover
* Audio Player
* Lyrics
* LRC Lyrics
* 음악 생성 프롬프트
* 작곡 및 제작 도구 정보
* 관련 원작 및 캐릭터

음원 파일은 기존 Flow Music 및 저장소 URL 참조를 지원한다.

5.7 Motion

* 영상 및 애니메이션 목록
* Thumbnail
* Video Player
* 제작 프롬프트
* 관련 음악 및 원작
* 외부 콘텐츠 URL

5.8 Production

* 프로젝트별 제작 현황
* Work Order
* Storyboard
* Generation Prompt
* QA Report
* Approval History
* Release History

v0.1.0에서는 열람 중심으로 구현하며, 실제 에이전트 실행 및 생성 기능은 구현하지 않는다.

6. Content Metadata Contract

모든 콘텐츠는 고유 ID를 가진다.

필수 공통 필드:

* id
* type
* title
* description
* project_id
* version
* status
* visibility
* created_at
* updated_at
* cover
* assets
* relations
* tags

상태 정의:

* Draft
* In Production
* Review
* Approved
* Published
* Archived

공개 범위:

* Private
* Public

각 콘텐츠 유형에 필요한 확장 필드는 JSON Schema로 정의한다.

콘텐츠 간 관계는 파일명이나 제목이 아닌 고유 ID를 기준으로 연결한다.

예시 관계:

Original Novel
 ├── Character
 ├── World
 ├── Webtoon
 ├── Original Soundtrack
 ├── Motion
 └── Visual Novel

원작 및 승인된 캐릭터 리소스의 참조 버전을 추적할 수 있어야 한다.

7. UI / UX Specification

7.1 Global Layout

* 기존 HD²LAB 로고 및 디자인 테마 적용.
* 상단 Global Navigation.
* 메인 콘텐츠 영역 최대화.
* Desktop 기준 전체 페이지 스크롤 최소화.
* 콘텐츠 패널 내부 독립 스크롤.
* 모바일 화면 대응.
* 과도한 Hero 영역 금지.
* 불필요한 설명 문구 및 장식용 Badge 남발 금지.
* 중복 Navigation 금지.

7.2 Library View

* Grid / List View
* Search
* Content Type Filter
* Project Filter
* Status Filter
* Tag Filter
* Sort
* Empty State

7.3 Detail View

Desktop 기준 필요 시 3-Panel Layout 적용.

* Left: 콘텐츠 목록 및 Navigation
* Center: 원문 / 이미지 / 미디어 열람
* Right: Metadata 및 Related Contents

모바일에서는 단일 패널과 적절한 Drawer 또는 Tab 구조로 전환한다.

7.4 Media Viewer

* 이미지 확대 및 축소
* 원본 해상도 확인
* 갤러리 이전 / 다음
* Fullscreen Viewer
* 키보드 Navigation
* 모바일 터치 지원

7.5 Branding

* Site Title: HD²LAB Contents Hub
* Tagline: Beyond Dimensions
* HD²LAB Logo
* Favicon
* OG Title
* OG Description
* OG Thumbnail

8. GitHub Integration

GitHub Repository를 콘텐츠 원본 관리의 기준으로 사용한다.

* Markdown 원문 관리.
* JSON Metadata 관리.
* 원화 및 제작 프롬프트 관리.
* Commit History를 활용한 변경 추적.
* 콘텐츠별 Repository 원본 경로 제공.
* 콘텐츠 인덱스 자동 생성.
* JSON Schema Validation.
* Broken Reference Detection.
* Duplicate ID Detection.
* Missing Asset Detection.
* GitHub Actions 기반 Build 및 QA.

웹 브라우저에 GitHub PAT를 포함하거나 저장하지 않는다.

대용량 이미지, 음악 및 영상은 기존 HD²LAB 저장 인프라 또는 외부 Asset URL을 참조할 수 있도록 한다.

초기 버전에서는 GitHub 기반 읽기 및 버전 관리를 구현하며, 웹 UI에서의 직접 Commit 및 Push 기능은 제외한다.

9. Publication Boundary

미공개 원작 및 원화를 보호한다.

Private Repository와 공개 웹 배포 데이터의 경계를 분리한다.

* Private 콘텐츠를 공개 빌드에 포함하지 않는다.
* Draft 및 미승인 콘텐츠를 공개하지 않는다.
* Private 원화 및 원작 소설 URL 유출 방지.
* 생성된 공개 Artifact 내부까지 검사.
* 미승인 콘텐츠의 직접 URL 접근 차단.
* 외부 공개 Asset URL의 접근 권한 검증.

공개 Artifact에는 Public 및 Published 조건을 모두 만족하고 유효한 공개 참조만 가진 콘텐츠를 포함한다.

전체 창작 자산의 내부 열람은 로컬 Preview 또는 기존 HD²LAB 인증 인프라를 활용한다.

기존 인증 인프라가 확인되지 않을 경우 임의로 공개 배포하지 않는다.

10. AI Agent Integration

AI 에이전트가 Repository를 읽고 콘텐츠 제작에 참여할 수 있도록 AGENTS.md를 작성한다.

포함 사항:

* Repository 구조
* 콘텐츠 등록 절차
* 원작 참조 규칙
* 캐릭터 원화 참조 규칙
* 캐릭터 일관성 유지
* 승인 버전 우선 사용
* 원작 무단 변경 금지
* 파생 콘텐츠 등록 절차
* Work Order 및 QA 작성 규격
* 이미지 생성 모델에 실제 원화를 전달하는 절차
* 제작 완료 및 승인 절차

기존 HD2 Stories 제작 규격을 확인하여 반영한다.

기본 웹툰 제작 기준:

* 1080 × 1920 Portrait
* 상단 Safe Zone 10%
* 하단 Safe Zone 12%
* 개별 고해상도 컷
* 화자별 말풍선 구분
* 적절한 씬 전환 및 카메라 구도 변화
* 커버 별도 관리
* 캐릭터 외형 및 복장 일관성

11. Development Scope

In-Scope

* 정적 웹 UI
* 콘텐츠 스키마
* Markdown Reader
* 이미지 갤러리
* Audio / Video Viewer
* 검색 및 필터
* 콘텐츠 관계 표시
* GitHub 기반 콘텐츠 관리
* 자동 인덱스 생성
* 공개 콘텐츠 필터링
* Responsive UI
* CI/CD
* QA 및 운영 문서

Out-of-Scope

* AI 이미지 생성 엔진
* AI 음악 생성 엔진
* Agent Runtime
* 신규 DB
* 신규 인증 서버
* 웹 기반 소설 편집기
* 브라우저 기반 GitHub 쓰기 기능
* 대규모 기존 콘텐츠 마이그레이션

12. Execution Plan

Phase 01 — Audit & Architecture

* 기존 서비스 및 Repository 조사.
* 디자인 토큰 및 로고 확보.
* 콘텐츠 스키마 정의.
* Publication Boundary 정의.
* Architecture Document 작성.

Checkpoint — PO Architecture Review

다음 항목을 제출하고 PO 승인을 받는다.

* Architecture
* Repository Structure
* Metadata Contract
* 실제 HD²LAB 테마를 적용한 UI Mockup
* Private / Public 배포 구조

승인 이후 나머지 단계는 One-Shot으로 진행한다.

Phase 02 — Implementation

* Repository 구축.
* UI 및 Reader 구현.
* Metadata Pipeline 구현.
* 기존 콘텐츠 연동.
* AGENTS.md 작성.

Phase 03 — Integration & QA

* 실제 콘텐츠 기반 기능 검증.
* Desktop / Mobile E2E.
* 공개 배포 Artifact 보안 검증.
* 오류 교정 및 Regression Test.

Phase 04 — Release & Deployment

* Release Build.
* GitHub Actions 구성.
* 안전한 배포 대상에 배포.
* 실제 접근 URL 검증.
* Release Tag 생성.
* 최종 보고서 작성.

13. QA Requirements

필수 검증:

1. Build 및 Schema Validation.
2. 모든 상단 메뉴 Navigation.
3. 콘텐츠 간 Reference 연결.
4. 소설 챕터 열람.
5. 이미지 갤러리 및 확대.
6. Audio / Video Playback.
7. 검색 및 필터.
8. 빈 콘텐츠 및 누락 리소스 처리.
9. Desktop / Mobile Responsive.
10. Horizontal Overflow 및 화면 잘림.
11. Private 콘텐츠 유출 여부.
12. GitHub Actions 및 배포 검증.
13. Favicon 및 OG Metadata.
14. 기존 HD²LAB 서비스 Regression.

Playwright 기반 E2E Test를 우선 적용한다.

실제 콘텐츠가 없는 유형은 명확하게 구분된 Test Fixture를 사용한다.

Fixture를 실제 운영 콘텐츠로 발행하지 않는다.

14. Visual QA & Evidence

다음 해상도에서 실제 브라우저 Screenshot을 확보한다.

* Desktop: 1920 × 1080
* Laptop: 1366 × 768
* Tablet: 768 × 1024
* Mobile: 390 × 844

필수 증빙 화면:

* Overview
* Novel Reader
* Character Detail
* Character Gallery
* World Detail
* Stories Reader
* Music Player
* Motion Viewer
* Production Dashboard
* Mobile Navigation
* Empty State
* Private / Public Publication 검증

스크린샷은 실제 구현 결과를 사용하며 생성형 Mockup으로 대체하지 않는다.

UI 결함 발견 시 수정 후 동일 시나리오를 재검증한다.

15. Deliverables

* Contents Hub Repository
* Working Static Web Application
* AGENTS.md
* CONTENT_SCHEMA.md
* ARCHITECTURE.md
* CONTENT_AUTHORING_GUIDE.md
* DEPLOYMENT_GUIDE.md
* PUBLICATION_POLICY.md
* QA_REPORT.md
* FINAL_REPORT.md
* Screenshot Evidence
* GitHub Actions
* Release Manifest
* v0.1.0 Release

FINAL_REPORT.md에는 실제 스크린샷을 삽입하여 웹페이지 형태와 주요 기능을 직관적으로 확인할 수 있도록 한다.

16. Acceptance Criteria

* 기존 HD²LAB 브랜드 일치성 확보.
* 모든 Navigation 정상 동작.
* GitHub 콘텐츠 수정 후 별도 UI 코드 수정 없이 반영.
* 원작 소설 및 캐릭터 원화 정상 열람.
* 콘텐츠 간 관계 정상 추적.
* Desktop / Mobile 사용성 확보.
* Private 콘텐츠 공개 유출 0건.
* 필수 E2E Test PASS.
* 실제 배포 환경 Smoke Test PASS.
* Commit SHA 및 배포 URL 제출.
* 미검증 항목을 PASS로 보고하지 않음.

17. Final Instruction

본 프로젝트의 핵심은 콘텐츠 원본 관리, 열람 편의성, AI 제작 연속성이다.

기존 HD²LAB 자산을 적극 재사용하되 불필요한 신규 시스템을 개발하지 않는다.

Architecture Checkpoint 이후 구현, 테스트, 결함 교정, 배포 및 최종 보고서 작성까지 자율적으로 수행한다.

필수 QA가 실패하거나 콘텐츠 공개 경계가 검증되지 않을 경우 Release를 중단한다.

EXECUTE.