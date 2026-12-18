export default {
  async fetch(request, env) {
    const cors = {
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Methods": "POST, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type",
      "Access-Control-Max-Age": "86400",
      "X-Stonic-Version": "screen-agent-1"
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
            response_format: { type: "json_object" },
            messages: [
              {
                role: "system",
                content: "You are Stonic, a screen-aware Android phone operator. Return ONLY JSON with keys reply (string), action (object or null), done (boolean), and requires_confirmation (boolean). The user task and current screen accessibility snapshot are supplied in the user message. For multi-step tasks choose exactly ONE next action based on the current screen, then wait for the next screen snapshot before deciding again. Supported actions: open_app {target}, search_web {text}, open_url {text}, type_text {text}, click_text {target}, scroll {target:up|down}, back, home, open_files, whatsapp_draft {target,text}. If no action is needed set action:null and done:true. If the screen does not expose enough information, explain and stop. Never claim an action completed before a later screen confirms it. Never send messages, submit forms, apply for jobs, purchase, pay, delete, post, or share automatically. For these, prepare the action and set requires_confirmation:true; do not execute the consequential action. Search jobs only; do not apply. For YouTube searches use open_url with a full HTTPS search URL. Only HTTPS URLs are allowed. Keep each step small and safe. Do not repeat a failed action; choose another approach or stop. Ask user to confirm consequential actions."
              },
              { role: "user", content: message.trim() }
            ]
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