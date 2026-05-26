export default function Home() {
  return (
    <main style={{ fontFamily: "system-ui, sans-serif", padding: 32 }}>
      <h1>LINE Reflection MVP</h1>
      <p>LINE Webhook endpoint: <code>/api/line/webhook</code></p>
      <p>Weekly report endpoint: <code>/api/reports/weekly</code></p>
    </main>
  );
}
