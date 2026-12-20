import { Logo } from "./brand";
import { Motion } from "./motion";

export function Gate({ children }: { children: React.ReactNode }) {
  return (
    <main className="relative isolate grid min-h-dvh overflow-hidden lg:grid-cols-2">
      <div aria-hidden className="ribbon">
        <picture>
          <source media="(min-width: 64rem)" srcSet="/ribbon.webp" />
          <img src="/ribbon-strip.webp" alt="" />
        </picture>
      </div>
      <div className="mx-auto flex w-full max-w-md flex-col justify-center px-5 pt-56 pb-16 lg:pt-16">
        <Logo className="mb-8 size-10" />
        <Motion>{children}</Motion>
      </div>
    </main>
  );
}
