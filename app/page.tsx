import HelpApp from "@/components/HelpApp";

export default function Home() {
  return (
    <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-8 sm:py-12">
      <header className="mb-8 text-center">
        <h1 className="text-2xl font-extrabold tracking-tight text-slate-900 sm:text-4xl">
          디지털 수업 실시간 도움 요청 보드
        </h1>
        <p className="mt-3 text-base text-slate-600 sm:text-lg">
          기기 오류나 사용법이 막힐 때 남겨주세요. 선생님과 디지털 튜터가 바로 찾아갑니다!
        </p>
      </header>

      {/* 등록·조회·해결·삭제 모두 /api/requests Route Handler를 통해 처리 */}
      <HelpApp />
    </main>
  );
}
