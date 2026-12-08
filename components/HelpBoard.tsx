"use client";

import RequestCard from "@/components/RequestCard";
import type { HelpRequest } from "@/lib/supabase";

type Props = {
  requests: HelpRequest[] | null;
  error: string;
  now: number;
  onRetry: () => void;
  onResolved: (updated: HelpRequest) => void;
  onDeleted: (id: string) => void;
};

function formatTime(iso: string, now: number): string {
  const date = new Date(iso);
  const clock = date.toLocaleTimeString("ko-KR", {
    timeZone: "Asia/Seoul",
    hour: "numeric",
    minute: "2-digit",
  });
  const diffSec = Math.max(0, Math.floor((now - date.getTime()) / 1000));
  if (diffSec < 60) return `${clock} · 방금 전`;
  if (diffSec < 3600) return `${clock} · ${Math.floor(diffSec / 60)}분 전`;
  if (diffSec < 86400) return `${clock} · ${Math.floor(diffSec / 3600)}시간 전`;
  return date.toLocaleString("ko-KR", {
    timeZone: "Asia/Seoul",
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

function Notice({ children, tone = "muted" }: { children: React.ReactNode; tone?: "muted" | "error" }) {
  return (
    <div
      role={tone === "error" ? "alert" : undefined}
      className={`rounded-2xl border-2 border-dashed p-8 text-center text-lg ${
        tone === "error" ? "border-red-300 bg-red-50 text-red-700" : "border-slate-300 text-slate-500"
      }`}
    >
      {children}
    </div>
  );
}

function BoardSkeleton() {
  return (
    <div className="space-y-3" aria-busy="true" aria-label="요청 목록을 불러오는 중">
      <div className="h-16 animate-pulse rounded-2xl bg-slate-200/70" />
      {Array.from({ length: 3 }).map((_, i) => (
        <div key={i} className="h-28 animate-pulse rounded-2xl bg-slate-200/70" />
      ))}
    </div>
  );
}

export default function HelpBoard({ requests, error, now, onRetry, onResolved, onDeleted }: Props) {
  // 첫 로딩 실패
  if (requests === null && error) {
    return (
      <Notice tone="error">
        <p>{error}</p>
        <button
          type="button"
          onClick={onRetry}
          className="mt-4 rounded-xl bg-red-600 px-5 py-2 font-bold text-white hover:bg-red-700"
        >
          다시 불러오기
        </button>
      </Notice>
    );
  }
  // 첫 로딩 중
  if (requests === null) return <BoardSkeleton />;

  // 미해결이 위, 해결 완료가 아래 (각 그룹 안에서는 API가 준 최신순 유지)
  const pending = requests.filter((r) => !r.is_resolved);
  const resolved = requests.filter((r) => r.is_resolved);
  const sorted = [...pending, ...resolved];

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-slate-200 bg-white p-4 text-lg font-bold shadow-sm sm:text-xl">
        <span className="flex items-center gap-2 text-orange-600">
          <span className="relative flex size-3">
            {pending.length > 0 && (
              <span className="absolute inline-flex size-full animate-ping rounded-full bg-orange-400 opacity-75" />
            )}
            <span className="relative inline-flex size-3 rounded-full bg-orange-500" />
          </span>
          대기 중 {pending.length}건
        </span>
        <span className="text-slate-300" aria-hidden>
          /
        </span>
        <span className="text-emerald-600">해결 완료 {resolved.length}건</span>
        <span className="ml-auto text-sm font-normal text-slate-400">해결 완료는 오늘 기준 · 10초마다 자동 갱신</span>
      </div>

      {/* 목록은 있는데 자동 갱신이 실패한 경우: 기존 목록은 유지하고 안내만 표시 */}
      {error && (
        <p role="alert" className="rounded-xl bg-red-50 px-4 py-3 text-center font-medium text-red-700">
          {error}{" "}
          <button type="button" onClick={onRetry} className="underline underline-offset-2">
            다시 시도
          </button>
        </p>
      )}

      {sorted.length === 0 ? (
        <Notice>아직 도움 요청이 없어요. 모두 잘하고 있네요! 👍</Notice>
      ) : (
        <ul className="space-y-3">
          {sorted.map((r) => (
            <RequestCard
              key={r.id}
              request={r}
              displayTime={formatTime(r.created_at, now)}
              onResolved={onResolved}
              onDeleted={onDeleted}
            />
          ))}
        </ul>
      )}
    </div>
  );
}
