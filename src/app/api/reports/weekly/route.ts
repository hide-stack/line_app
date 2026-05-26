import { NextRequest, NextResponse } from "next/server";
import { getEnv } from "@/lib/env";
import { generateAndSaveWeeklyReport } from "@/lib/reports";
import { supabase } from "@/lib/supabase";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: NextRequest) {
  const env = getEnv();
  const auth = request.headers.get("authorization");
  const secret = request.headers.get("x-cron-secret");

  if (auth !== `Bearer ${env.cronSecret}` && secret !== env.cronSecret) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = (await request.json().catch(() => ({}))) as { line_user_id?: string; user_id?: string };

  if (body.user_id) {
    const report = await generateAndSaveWeeklyReport(body.user_id);
    return NextResponse.json({ ok: true, report });
  }

  if (body.line_user_id) {
    const { data: user, error } = await supabase
      .from("users")
      .select("id")
      .eq("line_user_id", body.line_user_id)
      .single();

    if (error) {
      throw error;
    }

    const report = await generateAndSaveWeeklyReport(user.id);
    return NextResponse.json({ ok: true, report });
  }

  const { data: users, error } = await supabase.from("users").select("id");
  if (error) {
    throw error;
  }

  const reports = await Promise.all((users ?? []).map((user) => generateAndSaveWeeklyReport(user.id)));
  return NextResponse.json({ ok: true, count: reports.length, reports });
}
