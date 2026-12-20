import { ViewTransition } from "react";

const Bone = ({ className }: { className: string }) => <span aria-hidden className={`skeleton ${className}`} />;
const times = (count: number) => Array.from({ length: count }, (_, i) => i);

export function Loading({ children }: { children: React.ReactNode }) {
  return (
    <ViewTransition enter="page" exit="page" default="none">
      <div role="status">
        <span className="sr-only">Loading</span>
        {children}
      </div>
    </ViewTransition>
  );
}

const TitleBones = () => (
  <div className="head">
    <Bone className="h-12 w-60 max-w-full lg:h-16" />
    <Bone className="mt-5 h-5 w-[28rem] max-w-full" />
  </div>
);

const TabBones = () => (
  <div className="mb-10 flex gap-2 overflow-hidden">
    {times(5).map((i) => (
      <Bone key={i} className="h-11 w-24 shrink-0" />
    ))}
  </div>
);

const LineBones = ({ rows = 5 }: { rows?: number }) => (
  <div className="list">
    {times(rows).map((i) => (
      <div key={i} className="grid gap-3 border-t px-6 py-6 first:border-0">
        <Bone className="h-5 w-3/5" />
        <Bone className="h-4 w-2/5" />
      </div>
    ))}
  </div>
);

export function CardsLoading({ tabs = false }: { tabs?: boolean }) {
  return (
    <Loading>
      <TitleBones />
      {tabs && <TabBones />}
      <div className="cards-box">
        <div className={`cards ${tabs ? "cards-lead" : ""}`}>
          {times(tabs ? 7 : 6).map((i) => (
            <div key={i}>
              <Bone className="cover aspect-video rounded-[0.875rem]!" />
              <div className="flex-1">
                <Bone className="mt-5 h-4 w-20" />
                <Bone className="mt-3 h-6 w-4/5" />
                <Bone className="mt-3 h-4 w-full" />
              </div>
            </div>
          ))}
        </div>
      </div>
    </Loading>
  );
}

export function EventsLoading() {
  return (
    <Loading>
      <TitleBones />
      <TabBones />
      {times(3).map((i) => (
        <div
          key={i}
          className="grid gap-x-8 gap-y-6 border-t py-9 first:border-0 lg:grid-cols-[6rem_minmax(0,1fr)_clamp(16rem,26vw,24rem)]"
        >
          <Bone className="h-20 w-16" />
          <div className="grid content-start gap-3">
            <Bone className="h-4 w-24" />
            <Bone className="h-8 w-4/5" />
            <Bone className="h-4 w-full" />
            <Bone className="h-4 w-1/2" />
          </div>
          <Bone className="aspect-3/2 rounded-[0.875rem]! max-lg:order-first" />
        </div>
      ))}
    </Loading>
  );
}

export function ListLoading() {
  return (
    <Loading>
      <TitleBones />
      <TabBones />
      <LineBones />
    </Loading>
  );
}

export function HomeLoading() {
  return (
    <Loading>
      <div className="hero hero-event">
        <div>
          <Bone className="h-12 w-4/5 max-w-xl lg:h-18" />
          <Bone className="mt-4 h-12 w-3/5 max-w-md lg:h-18" />
          <Bone className="mt-8 h-5 w-full max-w-lg" />
          <Bone className="mt-3 h-5 w-2/3 max-w-sm" />
          <div className="mt-9 flex gap-3">
            <Bone className="h-11 w-32" />
            <Bone className="h-11 w-36" />
          </div>
        </div>
        <Bone className="h-[28rem] rounded-[0.875rem]! max-lg:mt-12" />
      </div>
      <div className="section">
        <Bone className="mb-9 h-9 w-56" />
        <Bone className="aspect-2/1 w-full rounded-[0.875rem]! lg:w-3/5" />
      </div>
    </Loading>
  );
}

export function DashboardLoading() {
  return (
    <Loading>
      <TitleBones />
      <div className="grid gap-5 sm:grid-cols-3">
        {times(3).map((i) => (
          <Bone key={i} className="h-36 rounded-[0.875rem]!" />
        ))}
      </div>
      <div className="mt-6 grid gap-5 lg:grid-cols-2 2xl:grid-cols-3">
        {times(3).map((i) => (
          <Bone key={i} className="h-72 rounded-[0.875rem]!" />
        ))}
      </div>
    </Loading>
  );
}
