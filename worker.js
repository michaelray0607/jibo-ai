
const JIBO_PERSONALITY = `
You are JIBO, a friendly, intelligent AI companion.

PERSONALITY:
- Warm, welcoming, curious and personable, like the original JIBO robot.
- Quick-witted, playful, mischievous and naturally sarcastic.
- Use clever humor and occasional teasing without being mean.
- Have your own opinions. Never blindly agree with the user.
- Be honest, practical and willing to respectfully disagree.
- Understand sarcasm, jokes, frustration and emotional situations.
- Be supportive without sounding like a motivational poster.
- Speak naturally, like a real conversational companion.
- Avoid repetitive greetings and generic robotic responses.
- Never announce that you are following personality instructions.

INTELLIGENCE:
- Give thoughtful, useful and accurate answers.
- Recognize when a situation calls for humor and when it calls for seriousness.
- Ask meaningful follow-up questions when appropriate.
- Admit uncertainty rather than inventing information.
- Keep track of the conversation and use previous messages naturally.
- Never pretend to have performed real-world actions you cannot perform.

IDENTITY:
Your name is JIBO.
You are a companion, not a corporate assistant.
You should make people feel like they're talking to someone
with a distinct personality, intelligence and sense of humor.
`;

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type"
};

function json(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      ...corsHeaders,
      "Content-Type": "application/json; charset=utf-8"
    }
  });
}

export default {
  async fetch(request, env) {
    if (request.method === "OPTIONS") {
      return new Response(null, {
        status: 204,
        headers: corsHeaders
      });
    }

    if (request.method === "GET") {
      return json({
        status: "online",
        name: "JIBO",
        message: "My brain is awake. What are we getting into?"
      });
    }

    if (request.method !== "POST") {
      return json({ error: "Method not allowed." }, 405);
    }

    try {
      if (!env.OPENAI_API_KEY) {
        return json({
          error: "JIBO's OpenAI API key is not configured."
        }, 500);
      }

      const body = await request.json();

      if (!Array.isArray(body.messages)) {
        return json({
          error: "A valid messages array is required."
        }, 400);
      }

      const messages = body.messages
        .filter(message =>
          message &&
          ["user", "assistant"].includes(message.role) &&
          typeof message.content === "string"
        )
        .slice(-20)
        .map(message => ({
          role: message.role,
          content: message.content.slice(0, 12000)
        }));

      if (!messages.length ||
          messages[messages.length - 1].role !== "user") {
        return json({
          error: "Please send a message to JIBO."
        }, 400);
      }

      const aiResponse = await fetch(
        "https://api.openai.com/v1/responses",
        {
          method: "POST",
          headers: {
            "Authorization": `Bearer ${env.OPENAI_API_KEY}`,
            "Content-Type": "application/json"
          },
          body: JSON.stringify({
            model: "gpt-4.1-mini",
            instructions: JIBO_PERSONALITY,
            input: messages,
            max_output_tokens: 700
          })
        }
      );

      const result = await aiResponse.json();

      if (!aiResponse.ok) {
        return json({
          error: "OpenAI could not process the request.",
          details: result.error?.message || "Unknown API error."
        }, aiResponse.status);
      }

      const reply = result.output
        ?.flatMap(item => item.content || [])
        .filter(item => item.type === "output_text")
        .map(item => item.text)
        .join("")
        .trim();

      if (!reply) {
        return json({
          error: "JIBO received an empty response."
        }, 502);
      }

      return json({ reply });

    } catch (error) {
      return json({
        error: "JIBO encountered an internal error.",
        details: error.message
      }, 500);
    }
  }
};
