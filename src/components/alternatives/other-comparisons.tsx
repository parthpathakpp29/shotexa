import Link from "next/link";
import { ALTERNATIVES } from "@/config/alternatives";

/** Links each comparison to the others. Without it, only the /alternatives page links to them. */
export function OtherComparisons({ current }: { current: string }) {
  return (
    <nav aria-label="Other comparisons" className="mt-10 border-t border-line pt-6">
      <h2 className="t-h3">Other comparisons</h2>
      <ul className="mt-3 flex flex-wrap gap-x-5 gap-y-1">
        {ALTERNATIVES.filter((item) => item.name !== current).map((item) => (
          <li key={item.id}>
            <Link href={item.route} prefetch={false} className="t-body-sm inline-flex min-h-10 items-center text-accent-ink underline underline-offset-4">Shotexa vs {item.name}</Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
