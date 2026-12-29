const Block = ({ className }) => <div className={`animate-pulse rounded bg-line ${className}`} />;

export const RowsSkeleton = ({ rows = 4 }) => (
  <div role="status" aria-label="Loading">
    {Array.from({ length: rows }, (_, index) => (
      <div key={index} className="flex items-center justify-between gap-4 border-b border-line py-5">
        <Block className="h-4 w-1/2" />
        <Block className="h-4 w-16" />
      </div>
    ))}
  </div>
);

export const CardsSkeleton = ({ cards = 6 }) => (
  <div role="status" aria-label="Loading" className="mt-8 grid grid-cols-1 gap-x-6 gap-y-12 sm:grid-cols-2 xl:grid-cols-3">
    {Array.from({ length: cards }, (_, index) => (
      <div key={index}>
        <Block className="h-80 w-full rounded-lg" />
        <Block className="mt-3 h-4 w-2/3" />
      </div>
    ))}
  </div>
);

export const PageSkeleton = () => (
  <div className="mx-auto w-full max-w-5xl px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
    <Block className="mb-8 h-8 w-48" />
    <RowsSkeleton />
  </div>
);
