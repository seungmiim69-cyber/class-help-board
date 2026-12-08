@AGENTS.md

# 디지털 수업 실시간 도움 요청 보드 — 프로젝트 규칙

중학교 디지털 활용 수업에서 학생이 막힌 점(기기 오류·로그인·사용법)을 올리면 교사/튜터가 현황을 보고 해결 처리하는 웹앱. (TIL Board에서 개조)

## 스택
- Next.js 16 (App Router, `cacheComponents: true`) + TypeScript + Tailwind CSS v4
- Supabase (`@supabase/supabase-js`, publishable(anon) key + RLS), 테이블 `help_requests` (`supabase/schema.sql`)
- Vercel 배포 (GitHub `main` push → 자동 배포)

## 구조 — 프런트엔드 / 백엔드(API Route) 분리
```
[브라우저: components/*]  --fetch-->  [app/api/requests/** Route Handler]  -->  [Supabase]
      lib/api-client.ts                 lib/validate.ts · lib/api.ts · lib/supabase.ts
```

### 백엔드 (서버에서만 실행)
| 메서드 | 경로 | 역할 | 성공 응답 |
|---|---|---|---|
| GET | `/api/requests` | 목록 조회, `created_at` 최신순 (미해결 전체 + 오늘 해결 완료) | 200 `{ requests }` |
| POST | `/api/requests` | 좌석(학번·이름)·유형·내용 검증 → 10분 내 동일 미해결 요청 거부 → 저장 | 201 `{ request, message }` |
| PATCH | `/api/requests/[id]` | 해결 상태 변경 (`{ is_resolved: true }`만 허용) | 200 `{ request }` |
| DELETE | `/api/requests/[id]` | 항목 삭제 | 200 `{ id, message }` |

- `app/api/requests/route.ts` — GET, POST
- `app/api/requests/[id]/route.ts` — PATCH, DELETE (`ctx: RouteContext<"/api/requests/[id]">`, `await ctx.params`)
- `lib/supabase.ts` — Supabase 클라이언트, `HelpRequest` 타입 (**API Route에서만 import**)
- `lib/api.ts` — `jsonError`, `ERRORS`(한국어 공통 오류 문구), `requireSupabase`, `readJson`
- `lib/validate.ts` — 입력 검증 (학번·이름 ≤20자, 내용 ≤100자, 유형 4종 중 하나, trim 후 빈 값 거부, id는 UUID 형식)

### 프런트엔드 (클라이언트 컴포넌트)
- `app/page.tsx` — 정적 셸(헤더) + `<HelpApp />`
- `components/HelpApp.tsx` — 목록 상태 보유, `GET /api/requests` 10초 자동 갱신(탭이 보일 때만)
- `components/HelpForm.tsx` — 화면에서 1차 검증 후 `POST`
- `components/HelpBoard.tsx` — 로딩 스켈레톤 / 오류+다시 불러오기 / 빈 목록 / "대기 중 N건 / 해결 완료 M건"
- `components/RequestCard.tsx` — "해결 완료"(`PATCH`, 낙관적 표시) · "삭제"(`confirm` 후 `DELETE`)
- `lib/api-client.ts` — 위 API를 부르는 `fetchRequests / createRequest / resolveRequest / deleteRequest`

## 규칙

### 프런트/백엔드 분리
- 화면(`"use client"` 컴포넌트)은 **Supabase를 직접 호출하지 않는다**. 데이터 읽기·쓰기는 반드시 `lib/api-client.ts` → `/api/requests/**`를 거친다
- `lib/supabase.ts`는 클라이언트 컴포넌트에서 `import type`만 허용 (값 import 금지)
- Server Actions로 데이터 변경을 하지 않는다 (CRUD는 API Route로 일원화)
- GET Route Handler는 첫 줄에서 `await connection()` 호출 (cacheComponents에서 빌드 시 프리렌더 방지)

### 입력값 검증과 오류 응답
- 모든 API는 **서버에서 다시 검증**한다 (화면 검증은 편의용일 뿐 신뢰하지 않음). 검증 로직은 `lib/validate.ts` 한 곳에서 관리
- JSON 파싱 실패·형식 오류 → 400, 존재하지 않는 id → 404, 중복 요청 → 409, Supabase 미설정 → 503, DB/예상 못한 오류 → 500
- 오류 응답 형식은 항상 `{ "error": "한국어 메시지" }`. 학생이 읽고 바로 이해할 수 있는 친절한 문장으로 쓴다
- DB 호출은 `try-catch`로 감싸고, 상세 오류는 `console.error`로 서버 로그에만 남긴다 (DB 오류 원문·스택을 응답에 노출 금지)
- 화면은 네트워크 실패도 한국어로 안내하고(`lib/api-client.ts`), 실패 시 낙관적 표시를 되돌린다

### 환경변수·보안
- `.env.local`에 `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` 두 값만 둔다. 배포 시 같은 이름으로 Vercel 환경변수에 등록
- `.env.local`은 커밋 금지 (`.gitignore`의 `.env*` 유지, 예시는 값 없이 `.env.example`에만)
- 코드·문서·커밋 메시지에 URL/키 값을 **하드코딩하지 않는다**. 반드시 `process.env`로 읽는다
- `service_role`(secret) 키는 사용하지 않는다. 권한 제어는 `supabase/schema.sql`의 RLS·GRANT로 한다
- DB 권한을 바꾸면 `supabase/schema.sql`도 함께 수정하고, Supabase SQL Editor에서 재실행이 필요하다고 사용자에게 알린다

### UI
- 사용자에게 보이는 문구는 한국어, 밝은 톤 UI (교탁 큰 화면·태블릿 가독성)
- 데이터를 불러오는 화면에는 로딩 상태와 오류 상태(다시 시도 버튼)를 함께 만든다
- 범위 밖(로그인·검색·수정 등)은 요청 전까지 추가하지 않는다

## 완료 기준
- `npm run lint`, `npm run build` 통과 (배포 전에는 `/deploy-audit` 스킬로 점검)
- 요청 등록 → 미해결이 위, 해결 완료가 아래로 정렬되어 반영 / "대기 중 N건 / 해결 완료 M건" 표시
- "해결 완료" 버튼 → 즉시 상태 변경 / "삭제" 버튼 → 확인 후 목록에서 제거
- 검증 메시지(빈 값·길이 초과·유형 미선택·10분 내 동일 요청)가 화면과 API 응답 모두에서 한국어로 동작
- 모바일 폭(375px)에서 레이아웃 정상
