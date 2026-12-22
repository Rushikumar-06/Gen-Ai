import { ViewTransition } from "react";

const Bone = ({ className }: { className: string }) => <span aria-hidden className={`skeleton ${className}`} />;
const times = (count: number) => Array.from({ length: count }, (_, i) => i);

export function Loading({ children }: { children: React.ReactNode }) {
  return (
    <ViewTransition enter="page" exit="page" default="none">
      <div role="status" className="min-h-svh">
        <span className="sr-only">Loading</span>
        {children}
      </div>
    </ViewTransition>
  );
}

const TitleBones = () => (
  <div className="head">
    <Bone className="h-10 w-56 max-w-full" />
    <Bone className="mt-3 h-5 w-[28rem] max-w-full" />
  </div>
);

const TabBones = () => (
  <div className="mb-8 flex gap-2 overflow-hidden">
    {times(4).map((i) => (
      <Bone key={i} className="h-11 w-24 shrink-0" />
    ))}
    <Bone className="ml-auto h-11 w-36 shrink-0" />
  </div>
);

export function CardsLoading({ lead = false }: { lead?: boolean }) {
  return (
    <Loading>
      <TitleBones />
      <TabBones />
      <div className="cards-box">
        <div className={`cards ${lead ? "cards-lead" : ""}`}>
          {times(lead ? 7 : 6).map((i) => (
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

export function RowsLoading({ start }: { start?: string }) {
  return (
    <Loading>
      <TitleBones />
      <TabBones />
      {times(6).map((i) => (
        <div key={i} className="flex items-start gap-4 border-t py-5 first-of-type:border-0">
          {start && <Bone className={`shrink-0 ${start}`} />}
          <div className="grid flex-1 gap-2.5">
            <Bone className="h-5 w-3/5" />
            <Bone className="h-4 w-2/5" />
          </div>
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
      <div className="list">
        {times(5).map((i) => (
          <div key={i} className="grid gap-3 border-t px-6 py-6 first:border-0">
            <Bone className="h-5 w-3/5" />
            <Bone className="h-4 w-2/5" />
          </div>
        ))}
      </div>
    </Loading>
  );
}

export function PeopleLoading() {
  return (
    <Loading>
      <TitleBones />
      <TabBones />
      <div className="people">
        {times(9).map((i) => (
          <div key={i} className="flex gap-4">
            <Bone className="size-14 shrink-0 rounded-full!" />
            <div className="grid flex-1 content-start gap-2.5 pt-1">
              <Bone className="h-5 w-3/5" />
              <Bone className="h-4 w-4/5" />
            </div>
          </div>
        ))}
      </div>
    </Loading>
  );
}

export function HomeLoading() {
  return (
    <Loading>
      <div className="head mb-0!">
        <Bone className="h-12 w-4/5 max-w-xl lg:h-14" />
        <Bone className="mt-4 h-5 w-full max-w-md" />
        <div className="mt-7 flex flex-wrap gap-3">
          <Bone className="h-11 w-40" />
          <Bone className="h-11 w-36" />
        </div>
      </div>
      {times(3).map((i) => (
        <div key={i} className="flex items-start gap-5 border-t py-6 first-of-type:border-0">
          <Bone className="size-14 shrink-0" />
          <div className="grid flex-1 gap-2.5">
            <Bone className="h-5 w-3/5" />
            <Bone className="h-4 w-2/5" />
          </div>
        </div>
      ))}
    </Loading>
  );
}

export function DashboardLoading() {
  return (
    <Loading>
      <TitleBones />
      <div className="columns">
        <div className="grid gap-4">
          {times(6).map((i) => (
            <Bone key={i} className="h-12" />
          ))}
        </div>
        <Bone className="h-64 rounded-[0.875rem]!" />
      </div>
    </Loading>
  );
}
