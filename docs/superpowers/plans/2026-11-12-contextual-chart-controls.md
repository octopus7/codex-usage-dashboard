# Contextual Chart Controls Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 데이터가 있는 시리즈만 표시하는 차트 UI, 재배치된 기간 정보, 주간 기본 수동 입력과 정확한 자동 보간을 구현한다.

**Architecture:** 브라우저용 순수 상태 도우미가 시리즈 가용성을 결정하고, Worker의 관리자 전용 보간 API가 D1의 원본 이웃값을 조회한다. 기존 `app.js`는 이 두 경계를 소비하면서 DOM 가시성과 수동 입력값을 동기화한다.

**Tech Stack:** Vanilla JavaScript ES modules, Node.js test runner, Cloudflare Workers, D1, HTML/CSS

**Spec:** `docs/superpowers/specs/2026-11-12-contextual-chart-controls-design.md`

## Global Constraints

- 날짜를 하드코딩하지 않고 조회 응답의 실제 5시간 데이터 건수를 사용한다.
- 보간은 같은 사용량 종류의 직전·직후 원본값으로 수행하고, 직후 값이 없으면 마지막 값을 유지하며, 리셋 구간은 제외한다.
- 관리자 세션과 동일 출처 검사를 유지한다.
- 미추적 `demo/`는 수정하거나 커밋하지 않는다.

## Review Focus

- `counts`가 없거나 문자열 숫자인 응답에서도 5시간 가용성이 올바르게 판정되는가.
- 5시간 데이터가 없는 구간에서 범례·현재값·차트·툴팁이 함께 사라지는가.
- 정확한 측정 시각, 범위 밖 시각, 리셋 구간에서 보간 결과가 안전한가.
- 빠르게 종류/시각을 바꿀 때 오래된 비동기 응답이 최신 입력을 덮지 않는가.
- 작은 화면에서 기간 제목과 하단 컨트롤이 겹치지 않는가.

---

### Task 1: Series Availability

**Files:**
- Create: `public/dashboard-state.js`
- Create: `test/dashboard-state.test.js`
- Modify: `public/app.js`

**Interfaces:**
- Produces: `hasUsageDataInRange(data, usageType)` and `availableUsageTypes(data, usageTypes)`
- Consumes: API response fields `counts` and `series`

- [x] Write failing tests for count-based visibility, fallback series visibility, and no-data hiding.
- [x] Run `node --test test/dashboard-state.test.js` and verify the missing-module failure.
- [x] Implement the pure helpers and wire them into legend visibility, selected chart types, current values, and tooltip behavior.
- [x] Run the focused test and full suite.

### Task 2: Chart Layout and Manual Form Defaults

**Files:**
- Modify: `public/index.html`
- Modify: `public/app.js`
- Modify: `public/styles.css`

**Interfaces:**
- Produces: static `#chart-applied-range` and chart-header `#range-title` elements.
- Consumes: existing `renderRange`, `updateAppliedRangeLabel`, and scale state.

- [x] Move the range title into the chart header and the applied scale into the lower controls.
- [x] Remove chart title/info construction and its unused styles.
- [x] Make the range navigation arrow-only, set weekly first/default, and apply readable native option colors.
- [x] Run syntax checks and the full test suite.

### Task 3: Administrator Interpolation

**Files:**
- Create: `src/usage-interpolation.js`
- Create: `test/usage-interpolation.test.js`
- Modify: `src/worker.js`
- Modify: `public/app.js`
- Modify: `docs/API.md`
- Modify: `docs/API.KO.md`
- Modify: `docs/API.JA.md`
- Test: `test/rss.test.js`

**Interfaces:**
- Produces: `estimateUsagePercent(previous, next, timestamp)` and `GET /api/usage/interpolation?usageType=&recordedAt=`.
- Consumes: administrator session cookie, same-origin request, D1 `codex_usage` rows.

- [x] Write failing pure interpolation tests for midpoint, exact point, missing previous neighbor, carry-forward after the latest point, numeric reset, and reset note.
- [x] Run the focused test and verify failure before implementation.
- [x] Implement the pure calculation.
- [x] Write a failing route test for authenticated interpolation and authorization rejection.
- [x] Implement the route with prepared statements for nearest previous and next rows.
- [x] Wire dialog open/type/time changes to the endpoint with stale-response protection.
- [x] Document the endpoint and run focused plus full verification.

### Task 4: Final Verification and Delivery

**Files:** all modified files above

- [x] Run `npm run check`, `npm test`, and `git diff --check` from a clean command invocation.
- [x] Review the diff against every requirement and confirm `demo/` is excluded.
- [x] Commit only the planned files and push the current `main` branch to `origin/main` as explicitly authorized.
