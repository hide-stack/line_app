import { NextRequest, NextResponse } from "next/server";
import { createDailyReflection, createRecentTrend, transcribeAudio } from "@/lib/openai";
import { getLatestOrCreateWeeklyReport } from "@/lib/reports";
import { fetchLineMessageContent, replyLineMessage, verifyLineSignature } from "@/lib/line";
import { supabase, upsertLineUser } from "@/lib/supabase";
import type { LineWebhookBody, LineWebhookEvent, SourceType } from "@/lib/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const COMMAND_HELP = "\u30d8\u30eb\u30d7";
const COMMAND_REPORT = "\u30ec\u30dd\u30fc\u30c8";
const COMMAND_RECENT = "\u6700\u8fd1\u306e\u81ea\u5206";

const helpText = [
  "\u4f7f\u3044\u65b9:",
  "\u30fb\u4eca\u65e5\u306e\u51fa\u6765\u4e8b\u3001\u6c17\u6301\u3061\u3001\u5fc3\u304c\u52d5\u3044\u305f\u77ac\u9593\u3092\u30c6\u30ad\u30b9\u30c8\u304b\u97f3\u58f0\u3067\u9001\u3063\u3066\u304f\u3060\u3055\u3044\u3002",
  "\u30fb\u300c\u30ec\u30dd\u30fc\u30c8\u300d: \u6700\u65b0\u306e\u9031\u6b21\u30ec\u30dd\u30fc\u30c8\u3092\u8fd4\u3057\u307e\u3059\u3002",
  "\u30fb\u300c\u6700\u8fd1\u306e\u81ea\u5206\u300d: \u76f4\u8fd114\u65e5\u5206\u306e\u50be\u5411\u3092\u77ed\u304f\u8fd4\u3057\u307e\u3059\u3002",
  "\u30fb\u300c\u30d8\u30eb\u30d7\u300d: \u3053\u306e\u6848\u5185\u3092\u8fd4\u3057\u307e\u3059\u3002",
  "",
  "\u4fdd\u5b58\u3059\u308b\u306e\u306f\u3001\u3042\u306a\u305f\u304c\u3053\u306eBot\u306b\u9001\u3063\u305f\u5185\u5bb9\u3060\u3051\u3067\u3059\u3002"
].join("\n");

export async function POST(request: NextRequest) {
  const rawBody = await request.text();
  const signature = request.headers.get("x-line-signature");

  if (!verifyLineSignature(rawBody, signature)) {
    return NextResponse.json({ error: "Invalid LINE signature" }, { status: 401 });
  }

  const body = JSON.parse(rawBody) as LineWebhookBody;
  await Promise.all(body.events.map(handleEvent));

  return NextResponse.json({ ok: true });
}

async function handleEvent(event: LineWebhookEvent) {
  if (event.type !== "message" || !event.replyToken || !event.source?.userId || !event.message) {
    return;
  }

  const user = await upsertLineUser(event.source.userId);

  if (event.message.type === "text") {
    const command = event.message.text.trim();
    if (command === COMMAND_HELP) {
      await replyLineMessage(event.replyToken, helpText);
      return;
    }

    if (command === COMMAND_REPORT) {
      const report = await getLatestOrCreateWeeklyReport(user.id);
      await replyLineMessage(event.replyToken, report.report_text);
      return;
    }

    if (command === COMMAND_RECENT) {
      const trend = await getRecentTrend(user.id);
      await replyLineMessage(event.replyToken, trend);
      return;
    }

    await reflectAndSave({
      replyToken: event.replyToken,
      userId: user.id,
      rawText: event.message.text,
      source: "text"
    });
    return;
  }

  if (event.message.type === "audio") {
    const { arrayBuffer, contentType } = await fetchLineMessageContent(event.message.id);
    const transcript = await transcribeAudio(arrayBuffer, contentType);
    await reflectAndSave({
      replyToken: event.replyToken,
      userId: user.id,
      rawText: transcript,
      transcriptText: transcript,
      source: "audio"
    });
    return;
  }

  await replyLineMessage(
    event.replyToken,
    "\u4eca\u306f\u30c6\u30ad\u30b9\u30c8\u3068\u97f3\u58f0\u306b\u5bfe\u5fdc\u3057\u3066\u3044\u307e\u3059\u3002\u4eca\u65e5\u306e\u3075\u308a\u304b\u3048\u308a\u3092\u4e00\u8a00\u9001\u3063\u3066\u307f\u3066\u304f\u3060\u3055\u3044\u3002"
  );
}

async function reflectAndSave(input: {
  replyToken: string;
  userId: string;
  rawText: string;
  transcriptText?: string;
  source: SourceType;
}) {
  const reflection = await createDailyReflection(input.rawText);

  const { error } = await supabase.from("daily_logs").insert({
    user_id: input.userId,
    raw_text: input.rawText,
    transcript_text: input.transcriptText ?? null,
    ai_reply: reflection.ai_reply,
    analysis: reflection.analysis,
    source: input.source
  });

  if (error) {
    throw error;
  }

  await replyLineMessage(input.replyToken, reflection.ai_reply);
}

async function getRecentTrend(userId: string) {
  const start = new Date();
  start.setDate(start.getDate() - 13);
  start.setHours(0, 0, 0, 0);

  const { data, error } = await supabase
    .from("daily_logs")
    .select("raw_text, analysis, created_at")
    .eq("user_id", userId)
    .gte("created_at", start.toISOString())
    .order("created_at", { ascending: true });

  if (error) {
    throw error;
  }

  return createRecentTrend(data ?? []);
}
