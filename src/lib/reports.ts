import { createWeeklyReport } from "./openai";
import { supabase } from "./supabase";

function yyyyMmDd(date: Date) {
  return date.toISOString().slice(0, 10);
}

export async function generateAndSaveWeeklyReport(userId: string) {
  const now = new Date();
  const start = new Date(now);
  start.setDate(now.getDate() - 6);
  start.setHours(0, 0, 0, 0);

  const { data: logs, error: logsError } = await supabase
    .from("daily_logs")
    .select("raw_text, ai_reply, analysis, created_at")
    .eq("user_id", userId)
    .gte("created_at", start.toISOString())
    .order("created_at", { ascending: true });

  if (logsError) {
    throw logsError;
  }

  if (!logs || logs.length === 0) {
    return {
      report_text:
        "\u76f4\u8fd17\u65e5\u5206\u306e\u8a18\u9332\u304c\u307e\u3060\u3042\u308a\u307e\u305b\u3093\u3002\u307e\u305a\u306f\u4eca\u65e5\u306e\u3075\u308a\u304b\u3048\u308a\u3092\u4e00\u8a00\u9001\u3063\u3066\u307f\u3066\u304f\u3060\u3055\u3044\u3002",
      analysis: {
        energy_up_patterns: [],
        discomfort_patterns: [],
        frequent_keywords: [],
        characteristic_actions: [],
        next_week_experiments: [],
        summary: ""
      }
    };
  }

  const report = await createWeeklyReport(logs);
  const { data, error } = await supabase
    .from("weekly_reports")
    .insert({
      user_id: userId,
      week_start: yyyyMmDd(start),
      week_end: yyyyMmDd(now),
      report_text: report.report_text,
      analysis: report.analysis
    })
    .select("id, report_text, analysis")
    .single();

  if (error) {
    throw error;
  }

  return data;
}

export async function getLatestOrCreateWeeklyReport(userId: string) {
  const { data, error } = await supabase
    .from("weekly_reports")
    .select("id, report_text, analysis, created_at")
    .eq("user_id", userId)
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  if (error) {
    throw error;
  }

  return data ?? generateAndSaveWeeklyReport(userId);
}
