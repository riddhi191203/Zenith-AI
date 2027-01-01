// The one way to reach a text model: limits, model choice, fallback and cut-off checks.
import { HttpError } from "../../utils/http.js";
import { groq } from "./providers/groq.js";
import { tasks } from "./registry.js";
import { reserve, settle } from "./usage.js";

const CUT_OFF_MESSAGE = "The response was cut off. Please try again.";
// Busy, broken or missing model. A bad request would fail the same way on any model.
const TRY_ANOTHER = new Set([404, 429, 500, 502, 503]);

const shouldSwitch = (error) =>
  TRY_ANOTHER.has(error.status) ||
  // No reply at all. A timeout is left alone: waiting twice is too long.
  (!error.status && error.constructor.name !== "APIConnectionTimeoutError");

// Falls back to the other model at the same provider, so text never goes to a second company.
const request = async (tier, params) => {
  const models = [...new Set([groq.models[tier](), groq.models[tier === "heavy" ? "light" : "heavy"]()])];

  for (const [index, model] of models.entries()) {
    try {
      return { model, completion: await groq.create({ ...params, model }) };
    } catch (error) {
      console.error(`AI request failed (${groq.name}, ${model}):`, error.status, error.message);
      if (index < models.length - 1 && shouldSwitch(error)) continue;
      throw new HttpError(
        error.status === 429 ? 429 : 502,
        error.status === 429 ? "The AI service is busy. Wait a few minutes and try again." : "The AI service didn't respond. Try again."
      );
    }
  }
};

// Returns the whole reply. With `onText`, it is also handed over piece by piece as it arrives.
export const generate = async ({ userId, task, messages, maxTokens, onText }) => {
  const { tier, ...settings } = tasks[task];
  const id = await reserve(userId, task, messages);
  let used;
  let tokens;

  try {
    const { model, completion } = await request(tier, {
      ...settings,
      ...(maxTokens && { max_tokens: maxTokens }),
      messages,
      stream: Boolean(onText),
    });
    used = model;

    let content = "";
    let finishReason;
    if (onText) {
      for await (const chunk of completion) {
        finishReason = chunk.choices[0]?.finish_reason || finishReason;
        tokens = (chunk.x_groq?.usage || chunk.usage)?.total_tokens ?? tokens;
        const text = chunk.choices[0]?.delta?.content;
        if (!text) continue;
        content += text;
        onText(text);
      }
    } else {
      const [choice] = completion.choices;
      finishReason = choice.finish_reason;
      content = choice.message.content || "";
      tokens = completion.usage?.total_tokens;
    }

    // Never pass off half a reply as a finished one.
    if (finishReason === "length" || (onText && finishReason !== "stop") || !content) {
      throw new HttpError(502, CUT_OFF_MESSAGE);
    }
    await settle(id, "ok", used, tokens);
    return content;
  } catch (error) {
    // Once a model has replied, the allowance is spent.
    await settle(id, used ? "cut_off" : "failed", used, tokens);
    throw error;
  }
};
