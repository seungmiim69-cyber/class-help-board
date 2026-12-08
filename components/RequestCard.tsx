"use client";

import { useState } from "react";
import { deleteRequest, resolveRequest } from "@/lib/api-client";
import type { HelpRequest } from "@/lib/supabase";

const CATEGORY_STYLES: Record<string, string> = {
  "기기/와이파이 오류": "bg-rose-100 text-rose-800",
  "계정 로그인(@g.cnees.kr 등)": "bg-violet-100 text-violet-800",
  "사이트/도구 사용법": "bg-sky-100 text-sky-800",
  "기타 질문": "bg-slate-100 text-slate-700",
};

type Props = {
  request: HelpRequest;
  displayTime: string;
  onResolved: (updated: HelpRequest) => void;
  onDeleted: (id: string) => void;
};

export default function RequestCard({ request, displayTime, onResolved, onDeleted }: Props) {
  const [busy, setBusy] = useState<"resolve" | "delete" | null>(null);
  const [error, setError] = useState("");

  // 낙관적 표시: PATCH 응답을 기다리는 동안 바로 '해결 완료'로 보여줌
  const resolved = request.is_resolved || busy === "resolve";

  async function handleResolve() {
    setError("");
    setBusy("resolve");
    const result = await resolveRequest(request.id);
    setBusy(null);
    if (result.ok) onResolved(result.data.request);
    else setError(result.error);
  }

  async function handleDelete() {
    if (!window.confirm(`'${request.student_info}' 학생의 요청을 삭제할까요?`)) return;
    setError("");
    setBusy("delete");
    const result = await deleteRequest(request.id);
    if (result.ok) {
      onDeleted(request.id);
    } else {
      setBusy(null);
      setError(result.error);
    }
  }

  return (
    <li
      className={`flex flex-col gap-3 rounded-2xl border-2 p-4 transition sm:flex-row sm:items-center sm:gap-4 sm:p-5 ${
        resolved ? "border-slate-200 bg-slate-50 opacity-75" : "border-orange-200 bg-white shadow-sm"
      } ${busy === "delete" ? "opacity-40" : ""}`}
    >
      <div className="min-w-0 flex-1">
        <div className="mb-2 flex flex-wrap items-center gap-2">
          {resolved ? (
            <span className="rounded-full bg-emerald-100 px-3 py-1 text-sm font-bold text-emerald-700">
              ✓ 해결 완료
            </span>
          ) : (
            <span className="rounded-full bg-orange-100 px-3 py-1 text-sm font-bold text-orange-700">
              🙋 도움 필요
            </span>
          )}
          <span
            className={`rounded-full px-3 py-1 text-sm font-semibold ${
              CATEGORY_STYLES[request.category] ?? CATEGORY_STYLES["기타 질문"]
            }`}
          >
            {request.category}
          </span>
        </div>
        <div className="mb-1 flex flex-wrap items-baseline gap-x-2">
          <span className="text-lg font-bold text-slate-900">{request.student_info}</span>
          <time dateTime={request.created_at} className="text-sm text-slate-500">
            {displayTime}
          </time>
        </div>
        <p className="text-lg break-words text-slate-700">{request.message}</p>
        {error && (
          <p role="alert" className="mt-2 text-sm font-medium text-red-600">
            {error}
          </p>
        )}
      </div>

      <div className="flex shrink-0 gap-2 sm:self-center">
        {!resolved && (
          <button
            type="button"
            onClick={handleResolve}
            disabled={busy !== null}
            className="flex-1 rounded-xl bg-emerald-600 px-5 py-3 font-bold text-white shadow-sm transition hover:bg-emerald-700 active:scale-[0.98] disabled:opacity-60 sm:flex-none"
          >
            해결 완료
          </button>
        )}
        <button
          type="button"
          onClick={handleDelete}
          disabled={busy !== null}
          aria-label={`${request.student_info} 요청 삭제`}
          className="rounded-xl border-2 border-slate-200 bg-white px-4 py-3 font-semibold text-slate-500 transition hover:border-red-300 hover:bg-red-50 hover:text-red-600 disabled:opacity-60"
        >
          {busy === "delete" ? "삭제 중…" : "삭제"}
        </button>
      </div>
    </li>
  );
}
