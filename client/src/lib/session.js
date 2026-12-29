// Lets any request tell the app that the saved sign-in no longer works.
export const SESSION_EXPIRED = "session-expired";

export const reportSessionExpired = (sentToken) => {
  // Ignore late replies from a session that has already been replaced.
  if (sentToken && sentToken === localStorage.getItem("token")) {
    window.dispatchEvent(new Event(SESSION_EXPIRED));
  }
};
