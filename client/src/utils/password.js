// The rules for a new password. The server enforces the same ones (server/utils/validate.js).
export const passwordRules = [
  ["At least 8 characters", (value) => value.length >= 8],
  ["An uppercase letter", (value) => /[A-Z]/.test(value)],
  ["A lowercase letter", (value) => /[a-z]/.test(value)],
  ["A number", (value) => /[0-9]/.test(value)],
  ["A symbol, such as ! or #", (value) => /[^A-Za-z0-9]/.test(value)],
];

// For inputs that set a password, so the browser holds the form back until the rules are met.
export const newPasswordProps = {
  required: true,
  minLength: 8,
  maxLength: 72,
  pattern: "(?=.*[a-z])(?=.*[A-Z])(?=.*[0-9])(?=.*[^A-Za-z0-9]).{8,72}",
  title: "8 or more characters, with an uppercase letter, a lowercase letter, a number and a symbol",
  autoComplete: "new-password",
};
