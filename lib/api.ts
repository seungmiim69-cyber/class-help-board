import { NextResponse } from "next/server";
import { isSupabaseConfigured } from "@/lib/supabase";

/** 모든 API 오류 응답은 { error: "한국어 메시지" } 형태로 통일 */
export function jsonError(message: string, status: number) {
  return NextResponse.json({ error: message }, { status });
}

export const ERRORS = {
  notConfigured: "서버에 Supabase 설정이 없습니다. 선생님께 알려 주세요.",
  badJson: "요청 형식이 올바르지 않아요. 다시 시도해 주세요.",
  badId: "잘못된 요청 번호입니다.",
  notFound: "요청을 찾을 수 없어요. 이미 삭제되었을 수 있어요.",
  server: "서버에 문제가 생겼어요. 잠시 후 다시 시도해 주세요.",
} as const;

/** Supabase 환경변수가 없으면 503 응답을, 있으면 null을 반환 */
export function requireSupabase() {
  return isSupabaseConfigured() ? null : jsonError(ERRORS.notConfigured, 503);
}

/** JSON 본문을 안전하게 파싱 (실패 시 null) */
export async function readJson(request: Request): Promise<Record<string, unknown> | null> {
  try {
    const body: unknown = await request.json();
    return body && typeof body === "object" && !Array.isArray(body)
      ? (body as Record<string, unknown>)
      : null;
  } catch {
    return null;
  }
}
