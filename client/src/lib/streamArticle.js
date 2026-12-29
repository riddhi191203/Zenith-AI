// Uses fetch because axios can't read a response as it arrives in the browser.
export const streamArticle = async (body, onText) => {
  const response = await fetch(`${import.meta.env.VITE_API_URL}/api/ai/generate-article`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${localStorage.getItem("token")}`,
    },
    body: JSON.stringify({ ...body, stream: true }),
  });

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
    const { done, value } = await reader.read();
    if (done) break;
    content += value;
    onText(content);
  }

  if (!content) throw new Error("No content was generated. Please try again.");
};
