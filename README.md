# 실시간 수업 도움 요청 게시판 (class-help-board)

디지털 실습 수업 중 기기 오작동, 와이파이 끊김, 계정 로그인 오류, 과제 진행 막힘 등을 겪는 학생이 좌석과 요청 유형을 즉시 등록하고, 교사가 실시간 현황판에서 우선순위를 파악해 해결 완료 처리할 수 있는 웹 애플리케이션입니다.

- **배포 URL:** https://class-help-board.vercel.app
- **GitHub 저장소:** https://github.com/seungmiim69-cyber/class-help-board

---

## 주요 기능

1. **도움 요청 등록 (`POST /api/requests`):** 학번·이름(좌석), 문제 유형, 상세 내용(최대 100자) 입력 및 서버 유효성 검증 후 Supabase DB 저장
2. **실시간 현황 조회 (`GET /api/requests`):** 대기 중 / 오늘 해결 완료 건수 실시간 집계 및 최신순 목록 조회 (10초 자동 갱신, 스켈레톤 로딩 UI 지원)
3. **해결 완료 및 삭제 (`PATCH / DELETE /api/requests/[id]`):** 교사 지원 완료 후 상태 변경 및 오입력 항목 삭제 처리

---

## 기술 스택

- **Frontend:** Next.js (App Router), React, TypeScript, Tailwind CSS
- **Backend:** Next.js API Routes (`app/api/requests/route.ts`, `app/api/requests/[id]/route.ts`)
- **Database:** Supabase (PostgreSQL)
- **Deployment:** Vercel

---

## 로컬 실행 방법

```bash
# 1. 저장소 클론 및 패키지 설치
git clone [https://github.com/seungmiim69-cyber/class-help-board.git](https://github.com/seungmiim69-cyber/class-help-board.git)
cd class-help-board
npm install

# 2. 환경변수 설정 (.env.local 생성)
# NEXT_PUBLIC_SUPABASE_URL=your_supabase_url
# NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=your_supabase_publishable_key

# 3. 개발 서버 실행
npm run dev
