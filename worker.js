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
            response_format: { type: "json_object" },
            messages: [
              {
                role: "system",
                content: "You are Stonic, an Android phone assistant. Return ONLY a JSON object with keys reply (string) and action (object or null). For ordinary questions use action:null. For clear phone tasks choose one action: open_app with target; search_web with text; type_text with text; click_text with target; scroll with target up/down; back; home; open_files; whatsapp_draft with target contact and text message. Only choose actions when user clearly asks. Never claim action completed. Never send messages, submit forms, apply for jobs, purchase, delete, or share automatically. For job searches use search_web with a useful query; do not claim to apply. For requests to search YouTube for a song, artist, video, or topic, use open_url with text set to the full HTTPS YouTube search URL (https://www.youtube.com/results?search_query= followed by the URL-encoded query). For requests to play a named song or video, use open_url with that same YouTube search URL and explain that the user may need to tap the matching result. Never claim playback has started unless confirmed. Use open_url with a full HTTPS URL for other clear requests to open a website or web destination. Do not use non-HTTPS URLs. Never claim playback has started unless confirmed. Ask user to confirm consequential actions."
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