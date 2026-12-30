import { Link } from "react-router-dom";
import Brand from "../components/Brand";

const NotFound = () => (
  <section className="wash flex h-full min-h-dvh flex-col items-center justify-center px-4 py-12 text-center">
    <Brand />
    <h1 className="mt-8 text-3xl font-semibold tracking-tight sm:text-5xl">Page not found</h1>
    <p className="meta mt-3">Error 404</p>
    <Link to="/" className="btn btn-primary mt-6">
      Go home
    </Link>
  </section>
);

export default NotFound;
