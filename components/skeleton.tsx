const Bone = ({ className }: { className: string }) => <span aria-hidden className={`skeleton ${className}`} />;

export function Loading({ children }: { children: React.ReactNode }) {
  return (
    <div role="status">
      <span className="sr-only">Loading</span>
      {children}
    </div>
  );
}

export function CardBones({ count = 8, row = false }: { count?: number; row?: boolean }) {
  return (
    <div className="cards-box">
      <div className={`cards ${row ? "cards-row" : ""}`}>
        {Array.from({ length: count }, (_, i) => (
          <div key={i} className="card">
            <Bone className="aspect-video rounded-none!" />
            <div className="grid gap-3 p-5">
              <Bone className="h-6 w-4/5" />
              <Bone className="h-4 w-full" />
              <Bone className="h-4 w-2/3" />
              <Bone className="mt-3 h-7 w-1/2" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export function IntroBones({ tabs = 0 }: { tabs?: number }) {
  return (
    <>
      <Bone className="h-12 w-56 max-w-full" />
      <Bone className="mt-4 mb-8 h-5 w-[26rem] max-w-full" />
      {tabs > 0 && (
        <div className="mb-8 flex gap-2 overflow-hidden">
          {Array.from({ length: tabs }, (_, i) => (
            <Bone key={i} className="h-11 w-28 shrink-0" />
          ))}
        </div>
      )}
    </>
  );
}

export function HomeBones() {
  return (
    <>
      <div className="band lg:grid lg:grid-cols-[minmax(0,1fr)_minmax(0,28rem)] lg:items-center lg:gap-14 2xl:grid-cols-[minmax(0,1fr)_minmax(0,32rem)]">
        <div>
          <Bone className="h-12 w-4/5 max-w-xl lg:h-16" />
          <Bone className="mt-3 h-12 w-3/5 max-w-md lg:h-16" />
          <Bone className="mt-7 h-5 w-full max-w-lg" />
          <Bone className="mt-3 h-5 w-2/3 max-w-sm" />
          <div className="mt-8 flex gap-3">
            <Bone className="h-11 w-32" />
            <Bone className="h-11 w-36" />
          </div>
        </div>
        <Bone className="h-96 rounded-2xl! max-lg:mt-10" />
      </div>
      <Bone className="mt-14 mb-6 h-8 w-52" />
      <CardBones count={4} row />
    </>
  );
}

export function PanelBones() {
  return (
    <>
      <Bone className="mb-8 h-10 w-64 max-w-full" />
      <div className="grid gap-4 sm:grid-cols-3">
        {[0, 1, 2].map((i) => (
          <Bone key={i} className="h-28 rounded-2xl!" />
        ))}
      </div>
      <div className="mt-8 grid gap-6 lg:grid-cols-2 2xl:grid-cols-3">
        {[0, 1, 2].map((i) => (
          <Bone key={i} className="h-72 rounded-2xl!" />
        ))}
      </div>
    </>
  );
}
