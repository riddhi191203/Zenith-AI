import { NavLink } from "react-router-dom";

const views = [
  ["/ai/projects", "Library"],
  ["/ai/projects/all", "All work"],
];

const ProjectsNav = () => (
  <nav aria-label="Projects views" className="tabs mt-4">
    {views.map(([to, label]) => (
      <NavLink key={to} to={to} end className="tab">
        {label}
      </NavLink>
    ))}
  </nav>
);

export default ProjectsNav;
