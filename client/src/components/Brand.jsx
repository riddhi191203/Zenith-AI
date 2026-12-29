import { Link } from "react-router-dom";
import { assets } from "../assets/assets";

// A white mark on the accent, the same in both themes.
const Brand = ({ to = "/", hideName = "" }) => (
  <Link to={to} aria-label="Zenith AI home" className="flex min-h-11 items-center gap-3">
    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-accent-solid">
      <img src={assets.logo} alt="" className="h-5 w-5 object-contain brightness-0 invert" />
    </span>
    <span className={`text-base font-semibold tracking-tight ${hideName}`}>Zenith AI</span>
  </Link>
);

export default Brand;
