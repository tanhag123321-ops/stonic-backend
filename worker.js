export default {
  async fetch(request, env) {
    const cors = {
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Methods": "POST, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type"
    };

    if (request.method === "OPTIONS") {
      return new Response(null, { headers: cors });
    }

    if (request.method !== "POST") {
      return new Response("Stonic AI is ready!", { headers: cors });
    }

    try {
      if (!env.GROQ_API_KEY) {
        return new Response(JSON.stringify({
          reply: "Server setup error: GROQ_API_KEY secret is missing."
        }), {
          status: 500,
          headers: { ...cors, "Content-Type": "application/json" }
        });
      }

      const body = await request.json();
      const message = body?.message;

      if (typeof message !== "string" || !message.trim()) {
        return new Response(JSON.stringify({ reply: "Please enter a message." }), {
          status: 400,
          headers: { ...cors, "Content-Type": "application/json" }
        });
      }

      const response = await fetch(
        "https://api.groq.com/openai/v1/chat/completions",
        {
          method: "POST",
          headers: {
            "Authorization": `Bearer ${env.GROQ_API_KEY}`,
            "Content-Type": "application/json"
          },
          body: JSON.stringify({
            model: "openai/gpt-oss-120b",
            messages: [{ role: "user", content: message.trim() }]
          })
        }
      );

      const data = await response.json();

      if (!response.ok) {
        const detail = data?.error?.message || "Please check the Groq API key and account limits.";
        return new Response(JSON.stringify({
          reply: `AI provider error (${response.status}): ${detail}`
        }), {
          status: 502,
          headers: { ...cors, "Content-Type": "application/json" }
        });
      }

      const reply = data.choices?.[0]?.message?.content;
      return new Response(JSON.stringify({
        reply: reply || "The AI returned an empty reply. Please try again."
      }), {
        headers: { ...cors, "Content-Type": "application/json" }
      });
    } catch (error) {
      return new Response(JSON.stringify({ reply: "Connection error. Please try again." }), {
        status: 500,
        headers: { ...cors, "Content-Type": "application/json" }
      });
    }
  }
};