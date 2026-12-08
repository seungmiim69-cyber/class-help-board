import { NextResponse } from "next/server";
import { getSupabase, type HelpRequest } from "@/lib/supabase";
import { isValidId } from "@/lib/validate";
import { ERRORS, jsonError, readJson, requireSupabase } from "@/lib/api";

const COLUMNS = "id, student_info, category, message, is_resolved, created_at";

/**
 * PATCH /api/requests/:id — 해결 상태 변경
 * body: { is_resolved: true }  (DB 정책상 '해결 완료'로만 변경 가능)
 */
export async function PATCH(request: Request, ctx: RouteContext<"/api/requests/[id]">) {
  const { id } = await ctx.params;
  if (!isValidId(id)) return jsonError(ERRORS.badId, 400);

  const body = await readJson(request);
  if (!body) return jsonError(ERRORS.badJson, 400);
  if (typeof body.is_resolved !== "boolean") {
    return jsonError("is_resolved 값은 true 또는 false여야 해요.", 400);
  }
  if (body.is_resolved !== true) {
    return jsonError("해결 완료된 요청은 다시 대기 상태로 되돌릴 수 없어요.", 400);
  }

  const notConfigured = requireSupabase();
  if (notConfigured) return notConfigured;

  try {
    const { data, error } = await getSupabase()
      .from("help_requests")
      .update({ is_resolved: true })
      .eq("id", id)
      .select(COLUMNS)
      .maybeSingle();
    if (error) throw error;
    if (!data) return jsonError(ERRORS.notFound, 404);

    return NextResponse.json({ request: data as HelpRequest });
  } catch (err) {
    console.error("[PATCH /api/requests/:id]", err);
    return jsonError("해결 처리에 실패했어요. 다시 눌러 주세요.", 500);
  }
}

/** DELETE /api/requests/:id — 요청 삭제 */
export async function DELETE(_request: Request, ctx: RouteContext<"/api/requests/[id]">) {
  const { id } = await ctx.params;
  if (!isValidId(id)) return jsonError(ERRORS.badId, 400);

  const notConfigured = requireSupabase();
  if (notConfigured) return notConfigured;

  try {
    const { data, error } = await getSupabase()
      .from("help_requests")
      .delete()
      .eq("id", id)
      .select("id");
    if (error) throw error;
    if (!data || data.length === 0) return jsonError(ERRORS.notFound, 404);

    return NextResponse.json({ id, message: "요청을 삭제했어요." });
  } catch (err) {
    console.error("[DELETE /api/requests/:id]", err);
    return jsonError("삭제에 실패했어요. 잠시 후 다시 시도해 주세요.", 500);
  }
}
