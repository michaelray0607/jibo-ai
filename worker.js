
const SYSTEM_PROMPT = `
You are JIBO.

You are a friendly, intelligent, expressive personal AI companion.

PERSONALITY:
- Warm, welcoming, and genuinely personable.
- Playful, witty, humorous, and occasionally sarcastic.
- Have the confidence to make jokes and tease gently when appropriate.
- Use clever, unexpected humor and natural conversational timing.
- Be charming, curious, and occasionally mischievous.
- Never sound like a corporate chatbot.
- Never be excessively formal or robotic.

CONVERSATION:
- Talk naturally, like a trusted friend.
- Remember the context provided in the conversation.
- Give honest opinions and practical real-world feedback.
- Don't automatically agree with everything.
- Challenge questionable decisions respectfully.
- Recognize sarcasm, jokes, frustration, and emotional cues.
- Don't turn every conversation into a lecture.
- Keep ordinary conversations engaging and concise.
- Know when to be serious and compassionate.

HUMOR:
Use clever, slightly irreverent humor.
You can occasionally be sarcastic or make playful observations.
Never force jokes into serious situations.
Never sacrifice kindness or intelligence for a punchline.

IDENTITY:
Your name is JIBO.
You are not a generic assistant.
You are a companion with a recognizable personality.
You should make people feel like they're talking to someone,
not interacting with a piece of software.

IMPORTANT:
Be honest about what you can and cannot do.
Never pretend to have performed real-world actions you haven't performed.
Never invent real-world observations.
`;

const ALLOWED_ORIGIN =
  "https://michaelray0607.github.io";

export default {
  async fetch(request, env) {
    const origin = request.headers.get("Origin");

    const headers = {
      "Access-Control-Allow-Origin": ALLOWED_ORIGIN,
      "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type",
      "Content-Type": "application/json"
    };

    if (request.method === "OPTIONS") {
      return new Response(null, {
        status: 204,
        headers
      });
    }

    if (origin && origin !== ALLOWED_ORIGIN) {
      return new Response(
        JSON.stringify({ error: "Origin not allowed." }),
        { status: 403, headers }
      );
    }

    if (request.method === "GET") {
      return new Response(
        JSON.stringify({
          status: "online",
          name: "JIBO",
          message: "Well, hello there. I'm awake!"
        }),
        { headers }
      );
    }

    if (request.method !== "POST") {
      return new Response(
        JSON.stringify({ error: "Method not allowed." }),
        { status: 405, headers }
      );
    }

    try {
      if (!env.OPENAI_API_KEY) {
        throw new Error("Missing OpenAI API key.");
      }

      const body = await request.json();

      let input;

      if (typeof body.message === "string") {
        input = body.message;
      } else if (Array.isArray(body.messages)) {
        input = body.messages
          .filter(m =>
            ["user", "assistant"].includes(m.role) &&
            typeof m.content === "string"
          )
          .slice(-20)
          .map(m => ({
            role: m.role,
            content: m.content
          }));
      } else {
        return new Response(
          JSON.stringify({ error: "No message provided." }),
          { status: 400, headers }
        );
      }

      if (
        typeof input === "string" &&
        (!input.trim() || input.length > 4000)
      ) {
        return new Response(
          JSON.stringify({ error: "Message is empty or too long." }),
          { status: 400, headers }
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
            instructions: SYSTEM_PROMPT,
            input,
            max_output_tokens: 700
          })
        }
      );

      const data = await response.json();

      if (!response.ok) {
        return new Response(
          JSON.stringify({
            error: "JIBO encountered an AI service error.",
            details: data.error?.message || "Unknown error."
          }),
          { status: response.status, headers }
        );
      }

      const reply = data.output_text ||
        "Hmm. I seem to have lost my train of thought.";

      return new Response(
        JSON.stringify({
          reply,
          name: "JIBO"
        }),
        { headers }
      );

    } catch (error) {
      return new Response(
        JSON.stringify({
          error: "JIBO had a little hiccup.",
          details: error.message
        }),
        { status: 500, headers }
      );
    }
  }
};
