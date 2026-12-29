import { createElement } from "react";
import { Link } from "react-router-dom";
import { ArrowLeft } from "lucide-react";

const widths = { narrow: "max-w-3xl", default: "max-w-5xl", wide: "max-w-6xl" };

// Every signed-in page scrolls here and shares these margins.
export const Page = ({ width = "default", children }) => (
  <section className="h-full overflow-y-auto">
    <div className={`mx-auto w-full px-4 py-6 sm:px-6 lg:px-8 lg:py-8 ${widths[width]}`}>{children}</div>
  </section>
);

export const BackLink = ({ to, children }) => (
  <Link to={to} className="mb-2 inline-flex min-h-11 items-center gap-2 text-sm text-muted hover:text-ink lg:min-h-10">
    <ArrowLeft className="h-4 w-4" />
    {children}
  </Link>
);

export const PageHeader = ({ title, description, actions, children }) => (
  <header className="flex flex-wrap items-center justify-between gap-4">
    <div className="min-w-0">
      <h1 className="text-3xl font-semibold tracking-tight break-words">{title}</h1>
      {description && <p className="mt-1 text-sm text-muted">{description}</p>}
      {children}
    </div>
    {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
  </header>
);

export const SectionHeader = ({ title, action, className = "" }) => (
  <div className={`flex min-h-10 items-end justify-between gap-4 border-b border-line pb-2 ${className}`}>
    <h2 className="text-sm font-semibold">{title}</h2>
    {action}
  </div>
);

export const EmptyState = ({ icon, title, description, as = "h2", children }) => {
  const Heading = as;
  return (
    <div className="py-12">
      {icon && createElement(icon, { "aria-hidden": true, className: "mb-4 h-5 w-5 text-muted" })}
      <Heading className="text-base font-semibold">{title}</Heading>
      {description && <p className="mt-2 max-w-sm text-sm leading-6 text-muted">{description}</p>}
      {children && <div className="mt-4 flex flex-wrap gap-2">{children}</div>}
    </div>
  );
};
