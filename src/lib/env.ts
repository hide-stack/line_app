function requireEnv(name: string): string {
  const value = process.env[name];
  if (!value) {
    throw new Error(`Missing required environment variable: ${name}`);
  }
  return value;
}

export function getEnv() {
  return {
    lineChannelAccessToken: requireEnv("LINE_CHANNEL_ACCESS_TOKEN"),
    lineChannelSecret: requireEnv("LINE_CHANNEL_SECRET"),
    openaiApiKey: requireEnv("OPENAI_API_KEY"),
    supabaseUrl: requireEnv("SUPABASE_URL"),
    supabaseServiceRoleKey: requireEnv("SUPABASE_SERVICE_ROLE_KEY"),
    cronSecret: requireEnv("CRON_SECRET"),
    openaiTextModel: process.env.OPENAI_TEXT_MODEL ?? "gpt-4o-mini",
    openaiTranscribeModel: process.env.OPENAI_TRANSCRIBE_MODEL ?? "gpt-4o-mini-transcribe"
  };
}
