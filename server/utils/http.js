// Every failure reaches the client as { success: false, message } with a real status code.
export class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

export const notFound = (req, res) => res.status(404).json({ success: false, message: "Not found" });

export const errorHandler = (error, req, res, next) => {
  const badJson = error.type === "entity.parse.failed";
  const tooLarge = error.type === "entity.too.large";
  const status = badJson ? 400 : tooLarge ? 413 : error instanceof HttpError ? error.status : 500;

  // Never log request bodies; they can hold passwords or resumes.
  if (status >= 500) console.error(`${req.method} ${req.path} -> ${status}: ${error.stack || error.message}`);

  // Mid-stream failure: cut the connection so the client sees an error.
  if (res.headersSent) return res.destroy();

  const message = badJson
    ? "Invalid request."
    : tooLarge
      ? "That request is too large."
      : error instanceof HttpError
        ? error.message
        : "Something went wrong. Please try again.";

  res.status(status).json({ success: false, message });
};
