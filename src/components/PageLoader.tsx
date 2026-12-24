export default function PageLoader() {
  return (
    <div className="min-h-screen bg-black px-5 pt-5 safe-top" aria-label="Loading">
      <div className="animate-pulse bg-neutral-800 h-7 w-28 rounded-lg" />
      <div className="animate-pulse bg-neutral-800 mt-5 h-12 w-full rounded-2xl" />
      <div className="mt-5 space-y-3">
        {[0, 1, 2, 3, 4, 5].map((i) => (
          <div key={i} className="flex items-center gap-3">
            <div className="animate-pulse bg-neutral-800 h-12 w-12 shrink-0 rounded-full" />
            <div className="flex-1 space-y-2">
              <div className="animate-pulse bg-neutral-800 h-3 w-1/3 rounded" />
              <div className="animate-pulse bg-neutral-800 h-3 w-3/4 rounded" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
