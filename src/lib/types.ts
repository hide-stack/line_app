export type SourceType = "text" | "audio";

export type ReflectionAnalysis = {
  emotion: string;
  energy_up: string;
  discomfort: string;
  likes: string[];
  dislikes: string[];
  strengths: string[];
  values: string[];
  keywords: string[];
  scene: string;
  people: string[];
  summary: string;
};

export type ReflectionResult = {
  ai_reply: string;
  analysis: ReflectionAnalysis;
};

export type WeeklyReportResult = {
  report_text: string;
  analysis: {
    energy_up_patterns: string[];
    discomfort_patterns: string[];
    frequent_keywords: string[];
    characteristic_actions: string[];
    next_week_experiments: string[];
    summary: string;
  };
};

export type LineTextMessage = {
  id: string;
  type: "text";
  text: string;
};

export type LineAudioMessage = {
  id: string;
  type: "audio";
  duration?: number;
  contentProvider?: unknown;
};

export type LineWebhookEvent = {
  type: string;
  replyToken?: string;
  source?: {
    type: string;
    userId?: string;
  };
  message?: LineTextMessage | LineAudioMessage | { id: string; type: string };
};

export type LineWebhookBody = {
  destination?: string;
  events: LineWebhookEvent[];
};
