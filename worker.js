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
      return Response.json(
        { error: "Use POST to chat with JIBO." },
        { headers: cors }
      );
    }

    try {
      if (!env.OPENAI_API_KEY) {
        throw new Error("Missing OpenAI API key.");
      }

      const { message } = await request.json();

      if (!message || typeof message !== "string") {
        return Response.json(
          { error: "Please provide a message." },
          { status: 400, headers: cors }
        );
      }

      const response = await fetch(
        "https://api.openai.com/v1/responses",
        {
          method: "POST",
          headers: {
            "Authorization": `Bearer ${env.OPENAI_API_KEY}`,
            "Content-Type": "application/json"
          },
          body: JSON.stringify({
            model: "gpt-6.3-astra",
            instructions: "You are JIBO, a helpful, intelligent personal AI assistant. Be conversational, thoughtful, capable, and direct.",
            input: message,
            max_output_tokens: 1200
          })
        }
      );

      const data = await response.json();

      if (!response.ok) {
        return Response.json(
          { error: data.error?.message || "AI request failed." },
          { status: response.status, headers: cors }
        );
      }

      const reply = (data.output || [])
        .filter(item => item.type === "message")
        .flatMap(item => item.content || [])
        .filter(item => item.type === "output_text")
        .map(item => item.text)
        .join("");

      return Response.json(
        { reply },
        { headers: cors }
      );

    } catch (error) {
      return Response.json(
        { error: error.message || "Something went wrong." },
        { status: 500, headers: cors }
      );
    }
  }
};
