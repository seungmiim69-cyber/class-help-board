// 브라우저에서 /api/requests Route Handler를 호출하는 함수 모음 (Supabase를 직접 부르지 않음)
import type { HelpRequest } from "@/lib/supabase";

export type ApiResult<T> = { ok: true; data: T } | { ok: false; error: string };

const NETWORK_ERROR = "서버와 연결하지 못했어요. 와이파이를 확인하고 다시 시도해 주세요.";

async function call<T>(url: string, init?: RequestInit): Promise<ApiResult<T>> {
  try {
    const res = await fetch(url, {
      cache: "no-store",
      ...init,
      headers: init?.body ? { "Content-Type": "application/json" } : undefined,
    });
    const body = await res.json().catch(() => null);
    if (!res.ok) {
      return { ok: false, error: body?.error ?? `요청 처리에 실패했어요. (오류 ${res.status})` };
    }
    return { ok: true, data: body as T };
  } catch {
    return { ok: false, error: NETWORK_ERROR };
  }
}

export function fetchRequests() {
  return call<{ requests: HelpRequest[] }>("/api/requests");
}

export function createRequest(input: { student_info: string; category: string; message: string }) {
  return call<{ request: HelpRequest; message: string }>("/api/requests", {
    method: "POST",
    body: JSON.stringify(input),
  });
}

export function resolveRequest(id: string) {
  return call<{ request: HelpRequest }>(`/api/requests/${encodeURIComponent(id)}`, {
    method: "PATCH",
    body: JSON.stringify({ is_resolved: true }),
  });
}

export function deleteRequest(id: string) {
  return call<{ id: string }>(`/api/requests/${encodeURIComponent(id)}`, { method: "DELETE" });
}
