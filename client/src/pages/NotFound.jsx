import { Link } from "react-router-dom";

const NotFound = () => (
  <section className="px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
    <p className="meta">404</p>
    <h1 className="mt-2 text-3xl font-semibold tracking-tight">Page not found</h1>
    <Link to="/" className="btn btn-primary mt-6">
      Go home
    </Link>
  </section>
);

export default NotFound;
