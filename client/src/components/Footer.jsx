import { Link } from "react-router-dom";
import { Github } from "lucide-react";
import { AllToolsData } from "../assets/assets";

const Footer = () => (
  <footer className="border-t border-line bg-surface px-4 pt-16 sm:px-12">
    <div className="mx-auto max-w-6xl">
      <div className="grid gap-12 pb-16 md:grid-cols-12">
        <div className="md:col-span-6">
          <h2 className="text-base font-semibold">Zenith AI</h2>
          <p className="mt-2 text-sm text-muted">A workspace for writing, designing and publishing.</p>
          <a
            href="https://github.com/riddhi191203/Zenith-AI"
            target="_blank"
            rel="noreferrer"
            className="btn btn-secondary mt-6"
          >
            <Github className="h-4 w-4" />
            Source code
          </a>
        </div>

        <nav aria-label="Footer tools" className="md:col-span-3">
          <h2 className="text-sm font-semibold">Tools</h2>
          <ul className="mt-2 text-sm text-muted">
            {AllToolsData.map((tool) => (
              <li key={tool.path}>
                <Link to={tool.path} className="inline-flex min-h-11 items-center hover:text-ink lg:min-h-9">
                  {tool.title}
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        <nav aria-label="Account" className="md:col-span-3">
          <h2 className="text-sm font-semibold">Account</h2>
          <ul className="mt-2 text-sm text-muted">
            <li>
              <Link to="/login" className="inline-flex min-h-11 items-center hover:text-ink lg:min-h-9">Sign in</Link>
            </li>
            <li>
              <Link to="/ai" className="inline-flex min-h-11 items-center hover:text-ink lg:min-h-9">Dashboard</Link>
            </li>
          </ul>
        </nav>
      </div>

      <p className="meta border-t border-line py-6">© {new Date().getFullYear()} Zenith AI</p>
    </div>
  </footer>
);

export default Footer;
