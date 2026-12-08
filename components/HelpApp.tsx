"use client";

import { useCallback, useEffect, useState } from "react";
import HelpForm from "@/components/HelpForm";
import HelpBoard from "@/components/HelpBoard";
import { fetchRequests } from "@/lib/api-client";
import type { HelpRequest } from "@/lib/supabase";

const REFRESH_MS = 10_000;

/** 요청 목록 상태를 관리하고 GET /api/requests로 10초마다 새로 고침 */
export default function HelpApp() {
  const [requests, setRequests] = useState<HelpRequest[] | null>(null); // null = 첫 로딩 중
  const [loadError, setLoadError] = useState("");
  const [now, setNow] = useState(0);

  const load = useCallback(async () => {
    const result = await fetchRequests();
    if (result.ok) {
      setRequests(result.data.requests);
      setLoadError("");
    } else {
      setLoadError(result.error);
    }
    setNow(Date.now());
  }, []);

  useEffect(() => {
    let cancelled = false;
    const tick = () => {
      if (!cancelled && document.visibilityState === "visible") void load();
    };
    tick();
    const id = setInterval(tick, REFRESH_MS);
    return () => {
      cancelled = true;
      clearInterval(id);
    };
  }, [load]);

  const handleCreated = useCallback((created: HelpRequest) => {
    setRequests((prev) => [created, ...(prev ?? []).filter((r) => r.id !== created.id)]);
    setNow(Date.now());
  }, []);

  const handleResolved = useCallback((updated: HelpRequest) => {
    setRequests((prev) => prev?.map((r) => (r.id === updated.id ? updated : r)) ?? prev);
  }, []);

  const handleDeleted = useCallback((id: string) => {
    setRequests((prev) => prev?.filter((r) => r.id !== id) ?? prev);
  }, []);

  return (
    <>
      <HelpForm onCreated={handleCreated} />

      <section className="mt-10" aria-labelledby="board-title">
        <h2 id="board-title" className="mb-3 text-xl font-bold text-slate-800">
          📋 실시간 도움 요청 현황
        </h2>
        <HelpBoard
          requests={requests}
          error={loadError}
          now={now}
          onRetry={load}
          onResolved={handleResolved}
          onDeleted={handleDeleted}
        />
      </section>
    </>
  );
}
