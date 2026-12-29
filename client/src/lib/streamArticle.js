import { reportSessionExpired } from "./session";

// Uses fetch because axios can't read a response as it arrives in the browser.
export const streamArticle = async (body, onText) => {
  const token = localStorage.getItem("token");
  const response = await fetch(`${import.meta.env.VITE_API_URL}/api/ai/generate-article`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({ ...body, stream: true }),
  });

  if (response.status === 401) reportSessionExpired(token);

  // Errors (and a server without streaming) reply with JSON.
  if (response.headers.get("content-type")?.includes("application/json")) {
    const data = await response.json();
    if (!data.success) throw new Error(data.message);
    onText(data.content);
    return;
  }

  if (!response.ok) throw new Error(`Request failed (${response.status})`);

  const reader = response.body.pipeThrough(new TextDecoderStream()).getReader();
  let content = "";

  for (;;) {
    // The server drops the connection if the article can't be completed.
    const { done, value } = await reader.read().catch(() => {
      throw new Error("The article was cut off. Please try again.");
    });
    if (done) break;
    content += value;
    onText(content);
  }

  if (!content) throw new Error("No content was generated. Please try again.");
};
