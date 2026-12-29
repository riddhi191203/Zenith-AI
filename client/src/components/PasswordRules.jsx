import { Check, Circle } from "lucide-react";
import { passwordRules } from "../utils/password";

// Ticks off each rule as the password is typed.
const PasswordRules = ({ value }) => (
  <ul aria-label="Password rules" className="mt-2 grid gap-1 text-sm sm:grid-cols-2">
    {passwordRules.map(([label, met]) => {
      const done = met(value);
      const Icon = done ? Check : Circle;
      return (
        <li key={label} className={`flex items-center gap-2 ${done ? "text-success" : "text-muted"}`}>
          <Icon aria-hidden="true" className="h-3.5 w-3.5 shrink-0" />
          {label}
          <span className="sr-only">{done ? ", met" : ", not met"}</span>
        </li>
      );
    })}
  </ul>
);

export default PasswordRules;
