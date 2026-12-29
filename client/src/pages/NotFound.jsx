import { Link } from "react-router-dom";

const NotFound = () => (
  <section className="p-6 lg:p-12">
    <p className="meta">404</p>
    <h1 className="mt-2 text-3xl font-semibold tracking-tight">Page not found</h1>
    <Link to="/" className="btn btn-primary mt-6">
      Go home
    </Link>
  </section>
);

export default NotFound;
