// A key the server uses to recognise a repeated request, so a double press saves once.
export const newKey = (prefix) => `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
