import { getImageProps } from "next/image";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";

const collections = [
  { href: "/wedding-invitation-maker", title: "Wedding Studio", art: "/wedding/previews/ivory-lotus.webp", surface: "bg-[#e6ebe1]", description: "Invitations, welcome posters and wedding itineraries." },
  { href: "/christmas-card-maker", title: "Christmas cards", art: "/design-studio/previews/emerald-christmas.webp", surface: "bg-[#e9e3d5]", description: "Illustrated greetings and family photo cards." },
  { href: "/new-year-card-maker", title: "New Year cards", art: "/design-studio/previews/golden-celebration.webp", surface: "bg-[#eee2da]", description: "Greetings, party invitations and business cards." },
];

export function StudioDiscovery() {
  return (
    <section className="mx-auto my-12 max-w-[1152px] px-4 sm:my-16 sm:px-6" aria-labelledby="discover-design-studio">
      <div className="mb-5 flex flex-wrap items-end justify-between gap-x-5 gap-y-2 sm:mb-6">
        <div>
          <h2 id="discover-design-studio" className="t-h2">Design Studio</h2>
          <p className="t-body-sm mt-2 text-ink-2">Personalise a template in Hindi or English, then download an image or print-size PDF.</p>
        </div>
        <Link href="/design-studio" className="inline-flex min-h-11 items-center gap-2 rounded-md font-medium text-accent-ink hover:underline hover:underline-offset-4">
          Browse collections <ArrowUpRight aria-hidden className="size-4" />
        </Link>
      </div>
      <ul className="grid gap-3 sm:grid-cols-3 sm:gap-4">
        {collections.map(collection => {
          const { props } = getImageProps({
            src: collection.art, alt: "", width: 480, height: 672, sizes: "(max-width: 639px) 72px, 120px",
          });
          return (
            <li key={collection.href}>
              <Link href={collection.href} prefetch={false} className="grid h-full grid-cols-[6rem_minmax(0,1fr)] overflow-hidden rounded-xl border border-line bg-surface hover:border-accent-line sm:grid-cols-1 sm:grid-rows-[auto_1fr]">
                <span className={`grid place-items-center p-3 sm:p-5 ${collection.surface}`}>
                  {/* eslint-disable-next-line @next/next/no-img-element -- getImageProps generates responsive, optimised sources. */}
                  <img {...props} alt="" className="h-auto w-full max-w-[120px] rounded-xs shadow-md" />
                </span>
                <span className="flex items-start justify-between gap-2 self-center p-3.5 sm:self-start sm:p-4">
                  <span>
                    <span className="block font-display text-lg leading-snug">{collection.title}</span>
                    <span className="mt-1 block text-sm leading-snug text-ink-2">{collection.description}</span>
                  </span>
                  <ArrowUpRight aria-hidden className="mt-1 size-4 shrink-0 text-accent-ink" />
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
