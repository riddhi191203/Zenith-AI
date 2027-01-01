// What each kind of request needs. `light` work goes to the smaller model.
export const tasks = {
  titles: { tier: "light", max_tokens: 1500, temperature: 0.8 },
  enhance: { tier: "light", max_tokens: 800, temperature: 0.8 },
  captions: { tier: "light", max_tokens: 2500, temperature: 0.8, response_format: { type: "json_object" } },
  section: { tier: "light", max_tokens: 2500, temperature: 0.7 },
  document: { tier: "heavy", max_tokens: 3500, temperature: 0.2, response_format: { type: "json_object" } },
  documentAnswer: { tier: "heavy", max_tokens: 2500, temperature: 0.1, response_format: { type: "json_object" } },
  documentCompare: { tier: "heavy", max_tokens: 3500, temperature: 0.2, response_format: { type: "json_object" } },
  deck: { tier: "heavy", max_tokens: 4500, temperature: 0.5, response_format: { type: "json_object" } },
  brand: { tier: "heavy", max_tokens: 3000, temperature: 0.9, response_format: { type: "json_object" } },
  // The article's budget depends on the length asked for, so the caller sets it.
  article: { tier: "heavy", max_tokens: 4500, temperature: 0.7 },
  prompt: { tier: "heavy", max_tokens: 3500, temperature: 0.4 },
  // Low temperature: the meaning must not drift. Room for the longest prompt plus reasoning.
  optimize: { tier: "heavy", max_tokens: 4000, temperature: 0.2 },
  resume: { tier: "heavy", max_tokens: 3500, temperature: 0.3, response_format: { type: "json_object" } },
};
