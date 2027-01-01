import { NavLink } from "react-router-dom";

const views = [
  ["/ai/projects", "Library"],
  ["/ai/projects/all", "All work"],
];

const ProjectsNav = () => (
  <nav aria-label="Projects views" className="mt-4 flex flex-wrap gap-2">
    {views.map(([to, label]) => (
      <NavLink key={to} to={to} end className={({ isActive }) => `btn ${isActive ? "btn-primary" : "btn-secondary"}`}>
        {label}
      </NavLink>
    ))}
  </nav>
);

export default ProjectsNav;
