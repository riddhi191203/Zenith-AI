import { NavLink } from "react-router-dom";

const views = [
  ["/ai/social", "Create"],
  ["/ai/social/drafts", "Drafts"],
  ["/ai/social/calendar", "Calendar"],
];

const SocialNav = () => (
  <nav aria-label="Social Studio" className="mt-4 flex flex-wrap gap-2">
    {views.map(([to, label]) => (
      <NavLink key={to} to={to} end className={({ isActive }) => `btn ${isActive ? "btn-primary" : "btn-secondary"}`}>
        {label}
      </NavLink>
    ))}
  </nav>
);

export default SocialNav;
