---
name: deploy-audit
description: 배포 전 보안·품질 자동 점검. ① API 키 하드코딩과 .gitignore의 .env* 포함 여부 ② API Route 입력 검증·try-catch 누락 ③ 모바일 반응형·로딩/오류 UI 존재 ④ npm run build 성공 여부를 검사하고 결과표를 보여준다. "배포 점검", "deploy audit", "배포 전에 확인해 줘", Vercel 배포·main push 직전에 사용.
---

# deploy-audit — 배포 전 점검

이 프로젝트(Next.js 16 + Supabase, `app/api/requests/**` Route Handler)를 배포하기 전에 아래 4가지를 **순서대로 모두** 점검한다.
점검만 한다: 문제를 찾아도 **코드를 고치지 않고** 결과표와 수정 제안만 보여준다 (사용자가 고쳐 달라고 하면 그때 수정).
명령은 프로젝트 루트에서 Bash(Git Bash)로 실행한다. `.env.local`의 **값은 절대 출력하지 않는다** (키 이름만 확인).

판정 기호: ✅ 통과 / ⚠️ 확인 필요(규칙 위반은 아니지만 개선 권장) / ❌ 실패(배포 전 반드시 수정)

---

## ① 비밀키 하드코딩 · .gitignore

1. 추적 중인 파일과 새 파일(무시 파일 제외)에서 키·URL 하드코딩을 찾는다. `node_modules`, `.next`, `package-lock.json`은 제외된다.
   ```bash
   git grep -n -I --untracked -E \
     'sb_(publishable|secret)_[A-Za-z0-9_-]{10,}|eyJ[A-Za-z0-9_-]{20,}\.[A-Za-z0-9_-]{20,}|https://[a-z0-9]{20}\.supabase\.co|service_role|sk-[A-Za-z0-9]{20,}' \
     -- . ':!package-lock.json' ':!.claude/skills/**'
   ```
   - 결과가 있으면 ❌ (파일:줄을 보여 주되 **키 값은 앞 6자만 남기고 가린다**)
   - 단, `service_role`이 문서(`*.md`)의 규칙 설명 문장에만 나오고 실제 키 값이 없으면 오탐으로 보고 ✅ (근거에 "문서 언급만"이라고 적는다)
   - `.env.example`에 실제 값이 들어 있으면 ❌, 빈 값/예시값이면 ✅
2. `.env` 파일이 Git에 올라가 있지 않은지 확인한다.
   ```bash
   git ls-files | grep -E '(^|/)\.env' | grep -v '\.env\.example$'
   git log --all --oneline -- .env .env.local | head -5
   ```
   - 첫 명령에 결과가 있으면 ❌, 과거 커밋 이력이 있으면 ⚠️ (키 재발급 권장)
3. `.gitignore`가 `.env*`를 무시하는지 확인한다.
   ```bash
   grep -nE '^\s*\.env\*?\s*$|^\s*\.env\.local\s*$' .gitignore
   git check-ignore -q .env.local && echo "ignored" || echo "NOT ignored"
   ```
   - `.env*` 규칙이 있고 `ignored`면 ✅, 아니면 ❌
4. 환경변수 이름 확인: `.env.local`에 `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`가 있는지 **이름만** 본다.
   ```bash
   sed -E 's/=.*/=<hidden>/' .env.local 2>/dev/null || echo ".env.local 없음"
   ```
   - 둘 중 하나라도 없으면 ⚠️ (Vercel 환경변수에도 같은 이름으로 등록해야 한다고 안내)
5. 클라이언트 번들 노출 확인: `"use client"` 파일이 `@/lib/supabase`를 값으로 import 하면 ❌ (`import type`은 허용).
   ```bash
   grep -lE '^"use client"' -r app components | xargs grep -nE '^import \{[^}]*\} from "@/lib/supabase"' 
   ```

## ② API Route 입력 검증 · 예외 처리

1. Route Handler 목록을 찾는다.
   ```bash
   git ls-files --cached --others --exclude-standard 'app/**/route.ts' 'app/**/route.js'
   ```
2. 각 파일을 **직접 읽고** export된 HTTP 메서드(GET/POST/PATCH/PUT/DELETE)마다 아래를 표로 판정한다.
   | 항목 | 통과 조건 |
   |---|---|
   | 본문 파싱 | `request.json()`을 try-catch 또는 `readJson()`으로 감싸 실패 시 400 |
   | 입력 검증 | POST/PATCH/PUT은 `lib/validate.ts`의 검증 함수(`validateHelpRequest` 등)나 타입 검사 후 400 반환. `[id]` 경로는 `isValidId` 등으로 형식 검사 |
   | 예외 처리 | Supabase 호출이 `try { … } catch` 안에 있고, `error`를 확인(`if (error) throw error` 등) |
   | 오류 응답 | `{ error: "한국어 메시지" }` + 알맞은 상태 코드(400/404/409/500/503). DB 오류 원문(`error.message`)·스택을 응답에 넣으면 ❌ |
   | 없는 항목 | PATCH/DELETE가 0건 처리 시 404 반환 |
3. 빠른 교차 확인:
   ```bash
   for f in $(git ls-files --cached --others --exclude-standard 'app/**/route.ts'); do
     echo "== $f"; grep -cE '\btry\b' "$f"; grep -cE 'catch' "$f"; grep -nE 'validate|isValidId|readJson|jsonError' "$f" | head
     grep -nE 'error\.message|err\.message|\.stack' "$f"
   done
   ```
   - 메서드 하나라도 try-catch가 없으면 ❌, 검증 없이 body 값을 DB에 넣으면 ❌

## ③ 모바일 반응형 · 로딩/오류 UI

1. 뷰포트: Next.js App Router는 기본 viewport 메타를 넣어 준다. `app/layout.tsx`에서 `export const viewport`로 `width`를 고정값으로 바꾸지 않았는지 확인.
2. 반응형 클래스: `app/`, `components/`의 `.tsx`에서 Tailwind 반응형 접두사 사용을 센다.
   ```bash
   grep -rhoE '\b(sm|md|lg|xl):[a-z-]+' app components --include=*.tsx | sort | uniq -c | sort -rn | head -15
   grep -rnE 'w-\[[0-9]{4,}px\]|min-w-\[[0-9]{3,}px\]' app components --include=*.tsx
   ```
   - 반응형 접두사가 없으면 ⚠️, 375px보다 넓은 고정 폭(`w-[1000px]` 등)이 있으면 ❌
   - 긴 텍스트에 `break-words`/`min-w-0`, 버튼 줄은 `flex-wrap` 또는 `flex-col sm:flex-row` 인지 눈으로 확인
3. 로딩 UI: 아래 중 하나 이상 있으면 ✅ — `app/**/loading.tsx`, `<Suspense fallback`, `animate-pulse`/스켈레톤, `aria-busy`, 버튼의 `disabled={pending}` + "…중" 문구
   ```bash
   git ls-files --others --cached --exclude-standard 'app/**/loading.tsx' 'app/**/error.tsx'
   grep -rnE 'Suspense|animate-pulse|aria-busy|disabled=\{(pending|busy)' app components --include=*.tsx | head
   ```
4. 오류 UI: `app/**/error.tsx` 또는 화면 내 오류 표시(`role="alert"`, 오류 메시지 state, "다시 시도" 버튼)가 있으면 ✅
   ```bash
   grep -rnE 'role="alert"|다시 (시도|불러오기)|setError|loadError' app components --include=*.tsx | head
   ```
   - 데이터 fetch는 있는데 실패 시 표시가 없으면 ❌. `error.tsx`가 없으면 ⚠️(권장)로만 표시

## ④ 빌드

```bash
npm run lint
npm run build
```
- 둘 다 종료 코드 0이면 ✅. 실패하면 ❌와 함께 **오류 메시지 마지막 20~30줄**을 그대로 보여 준다
- 빌드 결과의 Route 표(`○ Static`, `ƒ Dynamic`)를 요약해서 보여 준다 (`/api/requests`, `/api/requests/[id]`가 `ƒ`인지 확인)
- 빌드 경고(`⚠`)가 있으면 ⚠️로 기록

---

## 결과 보고 형식

마지막에 아래 형식으로 한국어 요약을 출력한다.

```
## 🚀 배포 전 점검 결과 (YYYY-MM-DD)

| # | 점검 항목 | 결과 | 근거 |
|---|---|---|---|
| ① | 비밀키 하드코딩 없음 | ✅ | git grep 0건 |
| ① | .gitignore에 .env* 포함 | ✅ | .gitignore:NN `.env*`, .env.local ignored |
| ② | GET /api/requests 예외 처리 | ✅ | try-catch, 한국어 500 |
| … | … | … | … |
| ④ | npm run build | ✅ | ƒ /api/requests, ƒ /api/requests/[id] |

**종합: 배포 가능 / 수정 후 배포 (❌ N건, ⚠️ M건)**

### 수정 제안
- ❌/⚠️ 항목별로 파일:줄과 고치는 방법 한두 줄
```

❌가 하나라도 있으면 종합 판정은 "수정 후 배포"다.
