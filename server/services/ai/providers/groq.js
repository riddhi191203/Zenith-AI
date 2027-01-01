import OpenAI from "openai";

let client;

// Made on first use. Retrying is left to aiService, which can switch models instead.
const connect = () =>
  (client ??= new OpenAI({
    apiKey: process.env.GROQ_API_KEY,
    baseURL: "https://api.groq.com/openai/v1",
    timeout: 60_000,
    maxRetries: 0,
  }));

export const groq = {
  name: "groq",
  // Each model has its own daily allowance on the free tier.
  models: {
    heavy: () => process.env.GROQ_MODEL || "openai/gpt-oss-120b",
    light: () => process.env.GROQ_LIGHT_MODEL || "openai/gpt-oss-20b",
  },
  create: (params) => connect().chat.completions.create({ reasoning_effort: "low", ...params }),
};
