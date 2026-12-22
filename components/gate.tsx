import { getSettings } from "@/lib/queries";
import { Brand } from "./brand";
import { SkipLink } from "./site-shell";

export async function Gate({ children }: { children: React.ReactNode }) {
  const { name, logoUrl } = await getSettings();
  return (
    <>
      <SkipLink />
      <div className="relative isolate grid min-h-dvh overflow-hidden lg:grid-cols-2">
        <div aria-hidden className="ribbon max-lg:top-15">
          <picture>
            <source media="(min-width: 64rem)" srcSet="/ribbon.webp" />
            <img src="/ribbon-strip.webp" alt="" />
          </picture>
        </div>
        <div className="mx-auto flex w-full max-w-md flex-col px-5 pb-14 lg:pt-8">
          <header className="flex">
            <Brand href="/" name={name} logoUrl={logoUrl} className="max-lg:min-h-15" />
          </header>
          <main id="main" tabIndex={-1} className="flex flex-1 flex-col justify-center pt-40 outline-none lg:py-10">
            {children}
          </main>
        </div>
      </div>
    </>
  );
}
