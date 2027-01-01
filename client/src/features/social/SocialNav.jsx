import { NavLink } from "react-router-dom";

const views = [
  ["/ai/social", "Create"],
  ["/ai/social/drafts", "Drafts"],
  ["/ai/social/calendar", "Calendar"],
];

const SocialNav = () => (
  <nav aria-label="Social Studio" className="tabs mt-4">
    {views.map(([to, label]) => (
      <NavLink key={to} to={to} end className="tab">
        {label}
      </NavLink>
    ))}
  </nav>
);

export default SocialNav;
