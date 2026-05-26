import OpenAI from "openai";
import { getEnv } from "./env";
import type { ReflectionResult, WeeklyReportResult } from "./types";

const env = getEnv();
const openai = new OpenAI({ apiKey: env.openaiApiKey });

const reflectionSchema = {
  name: "daily_reflection",
  schema: {
    type: "object",
    additionalProperties: false,
    required: ["ai_reply", "analysis"],
    properties: {
      ai_reply: { type: "string" },
      analysis: {
        type: "object",
        additionalProperties: false,
        required: [
          "emotion",
          "energy_up",
          "discomfort",
          "likes",
          "dislikes",
          "strengths",
          "values",
          "keywords",
          "scene",
          "people",
          "summary"
        ],
        properties: {
          emotion: { type: "string" },
          energy_up: { type: "string" },
          discomfort: { type: "string" },
          likes: { type: "array", items: { type: "string" } },
          dislikes: { type: "array", items: { type: "string" } },
          strengths: { type: "array", items: { type: "string" } },
          values: { type: "array", items: { type: "string" } },
          keywords: { type: "array", items: { type: "string" } },
          scene: { type: "string" },
          people: { type: "array", items: { type: "string" } },
          summary: { type: "string" }
        }
      }
    }
  },
  strict: true
} as const;

const weeklySchema = {
  name: "weekly_report",
  schema: {
    type: "object",
    additionalProperties: false,
    required: ["report_text", "analysis"],
    properties: {
      report_text: { type: "string" },
      analysis: {
        type: "object",
        additionalProperties: false,
        required: [
          "energy_up_patterns",
          "discomfort_patterns",
          "frequent_keywords",
          "characteristic_actions",
          "next_week_experiments",
          "summary"
        ],
        properties: {
          energy_up_patterns: { type: "array", items: { type: "string" } },
          discomfort_patterns: { type: "array", items: { type: "string" } },
          frequent_keywords: { type: "array", items: { type: "string" } },
          characteristic_actions: { type: "array", items: { type: "string" } },
          next_week_experiments: { type: "array", items: { type: "string" } },
          summary: { type: "string" }
        }
      }
    }
  },
  strict: true
} as const;

export async function transcribeAudio(arrayBuffer: ArrayBuffer, contentType: string) {
  const file = new File([arrayBuffer], "line-audio.m4a", { type: contentType });
  const transcription = await openai.audio.transcriptions.create({
    file,
    model: env.openaiTranscribeModel,
    language: "ja"
  });

  return transcription.text;
}

export async function createDailyReflection(text: string): Promise<ReflectionResult> {
  const response = await openai.responses.create({
    model: env.openaiTextModel,
    input: [
      {
        role: "system",
        content:
          "You are a gentle self-understanding mirror for short daily reflections. Reply in Japanese. Do not over-analyze, do not sound like fortune telling, and avoid definitive judgments."
      },
      {
        role: "user",
        content:
          "Create a Japanese reply under 300 characters and a structured analysis JSON for this user input.\n\nUser input:\n" +
          text
      }
    ],
    text: {
      format: {
        type: "json_schema",
        ...reflectionSchema
      }
    }
  });

  return JSON.parse(response.output_text) as ReflectionResult;
}

export async function createRecentTrend(logs: Array<{ raw_text: string; analysis: unknown; created_at: string }>) {
  if (logs.length === 0) {
    return "\u307e\u3060\u5341\u5206\u306a\u8a18\u9332\u304c\u3042\u308a\u307e\u305b\u3093\u3002\u4eca\u65e5\u306e\u51fa\u6765\u4e8b\u3084\u3001\u5c11\u3057\u5fc3\u304c\u52d5\u3044\u305f\u77ac\u9593\u3092\u4e00\u8a00\u3060\u3051\u9001\u3063\u3066\u307f\u3066\u304f\u3060\u3055\u3044\u3002";
  }

  const response = await openai.responses.create({
    model: env.openaiTextModel,
    input: [
      {
        role: "system",
        content:
          "You summarize recent personal reflection logs gently. Reply in Japanese within 300 characters. Phrase patterns as possibilities, not conclusions."
      },
      {
        role: "user",
        content:
          'From these logs from the last 14 days, write a short "recent me" trend in Japanese.\n\n' +
          JSON.stringify(logs)
      }
    ]
  });

  return response.output_text.trim();
}

export async function createWeeklyReport(
  logs: Array<{ raw_text: string; ai_reply: string | null; analysis: unknown; created_at: string }>
): Promise<WeeklyReportResult> {
  const response = await openai.responses.create({
    model: env.openaiTextModel,
    input: [
      {
        role: "system",
        content:
          "You create gentle Japanese weekly reports from daily reflection logs. Avoid overconfidence and turn insights into small experiments for next week."
      },
      {
        role: "user",
        content:
          "Create a Japanese weekly report from these daily_logs. report_text must include these exact headings: \u4eca\u9031\u30c6\u30f3\u30b7\u30e7\u30f3\u304c\u4e0a\u304c\u3063\u305f\u77ac\u9593, \u4eca\u9031\u306e\u9055\u548c\u611f, \u3088\u304f\u51fa\u305f\u30ad\u30fc\u30ef\u30fc\u30c9, \u3042\u306a\u305f\u3089\u3057\u3044\u884c\u52d5, \u6765\u9031\u8a66\u3059\u3068\u3088\u3055\u305d\u3046\u306a\u3053\u3068.\n\n" +
          JSON.stringify(logs)
      }
    ],
    text: {
      format: {
        type: "json_schema",
        ...weeklySchema
      }
    }
  });

  return JSON.parse(response.output_text) as WeeklyReportResult;
}
