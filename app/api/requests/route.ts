import { NextResponse, connection } from "next/server";
import { getSupabase, type HelpRequest } from "@/lib/supabase";
import { validateHelpRequest } from "@/lib/validate";
import { ERRORS, jsonError, readJson, requireSupabase } from "@/lib/api";

const COLUMNS = "id, student_info, category, message, is_resolved, created_at";
const LIST_LIMIT = 200;
const DUPLICATE_WINDOW_MS = 10 * 60 * 1000; // 10분

/** 오늘 0시(한국 시간)의 ISO 문자열 */
function startOfTodayKST(now: number): string {
  const kstDate = new Date(now + 9 * 3600 * 1000).toISOString().slice(0, 10);
  return new Date(`${kstDate}T00:00:00+09:00`).toISOString();
}

/**
 * GET /api/requests — 도움 요청 목록 (최신순)
 * 미해결 요청은 날짜와 상관없이 모두, 해결 완료는 오늘 것만 포함
 */
export async function GET() {
  await connection(); // 항상 요청 시점에 조회 (빌드 시 프리렌더 방지)
  const notConfigured = requireSupabase();
  if (notConfigured) return notConfigured;

  try {
    const todayStart = startOfTodayKST(Date.now());
    const { data, error } = await getSupabase()
      .from("help_requests")
      .select(COLUMNS)
      .or(`is_resolved.eq.false,created_at.gte.${todayStart}`)
      .order("created_at", { ascending: false })
      .limit(LIST_LIMIT);

    if (error) throw error;
    return NextResponse.json({ requests: (data ?? []) as HelpRequest[] });
  } catch (err) {
    console.error("[GET /api/requests]", err);
    return jsonError("요청 목록을 불러오지 못했어요. 잠시 후 다시 시도해 주세요.", 500);
  }
}

/**
 * POST /api/requests — 새 도움 요청 등록
 * body: { student_info, category, message }
 */
export async function POST(request: Request) {
  const body = await readJson(request);
  if (!body) return jsonError(ERRORS.badJson, 400);

  const result = validateHelpRequest(body.student_info, body.category, body.message);
  if (!result.ok) return jsonError(result.error, 400);

  const notConfigured = requireSupabase();
  if (notConfigured) return notConfigured;

  try {
    const supabase = getSupabase();
    const { studentInfo, category, message } = result;

    // 중복 방지: 10분 내 같은 학생이 같은 내용으로 올린 미해결 요청이 있으면 거부
    const since = new Date(Date.now() - DUPLICATE_WINDOW_MS).toISOString();
    const { count, error: dupError } = await supabase
      .from("help_requests")
      .select("id", { count: "exact", head: true })
      .eq("student_info", studentInfo)
      .eq("message", message)
      .eq("is_resolved", false)
      .gte("created_at", since);
    if (dupError) throw dupError;

    if ((count ?? 0) > 0) {
      return jsonError(
        "같은 요청이 이미 접수되어 있어요. 선생님이 곧 찾아갈 테니 조금만 기다려 주세요.",
        409,
      );
    }

    const { data, error } = await supabase
      .from("help_requests")
      .insert({ student_info: studentInfo, category, message })
      .select(COLUMNS)
      .single();
    if (error) throw error;

    return NextResponse.json(
      {
        request: data as HelpRequest,
        message: "도움 요청이 접수됐어요! 자리에서 손을 들고 기다려 주세요.",
      },
      { status: 201 },
    );
  } catch (err) {
    console.error("[POST /api/requests]", err);
    return jsonError("요청을 보내지 못했어요. 잠시 후 다시 시도해 주세요.", 500);
  }
}
