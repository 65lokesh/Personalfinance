export default async function handler(req, res) {
  if (req.method !== "POST") return res.status(405).end();
  const body = JSON.stringify(req.body);
  if (body.length > 20000) return res.status(413).json({ error: { message: "Question too long" } });
  let message = "Gemini is unavailable";
  for (const model of ["gemini-flash-lite-latest", "gemini-flash-latest"]) {
    try {
      const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-goog-api-key": process.env.GEMINI_API_KEY },
        body, signal: AbortSignal.timeout(30000)
      });
      const data = await r.json();
      if (r.ok) return res.status(200).json(data);
      message = data.error?.message || message;
    } catch (e) { message = e.message; }
  }
  res.status(502).json({ error: { message } });
}
