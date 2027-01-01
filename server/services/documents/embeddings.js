// Turns text into vectors with Cloudflare Workers AI. Optional: without it, questions match by words.
const MODEL = "@cf/baai/bge-m3";
const BATCH = 50;

export const embed = async (texts) => {
  const { CLOUDFLARE_ACCOUNT_ID: account, CLOUDFLARE_API_TOKEN: token } = process.env;
  if (!account || !token) return null;

  try {
    const vectors = [];
    for (let start = 0; start < texts.length; start += BATCH) {
      const res = await fetch(`https://api.cloudflare.com/client/v4/accounts/${account}/ai/run/${MODEL}`, {
        method: "POST",
        headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
        body: JSON.stringify({ text: texts.slice(start, start + BATCH) }),
        signal: AbortSignal.timeout(15_000),
      });
      const data = await res.json();
      if (!res.ok || !data.success) throw new Error(`${res.status} ${data.errors?.[0]?.message || ""}`);
      vectors.push(...data.result.data);
    }
    return vectors.length === texts.length ? vectors : null;
  } catch (error) {
    console.error("Embedding failed:", error.message);
    return null;
  }
};
