import Link from "next/link";
import { site } from "@/config/site";
import { ThemeFlip } from "./theme-flip";

/** On the first page it lies over the press, so that a sheet can fly up behind it. */
export function SiteHeader({ isOverPress = false }: { isOverPress?: boolean }) {
  return (
    <header className={`${isOverPress ? "absolute inset-x-0 top-0" : "relative"} z-10 flex h-14 items-center justify-between gap-3 px-4 sm:h-16 sm:px-8`}>
      <Link href="/" className="flex min-h-11 items-center font-display text-[1.75rem] leading-none">
        {site.name}
      </Link>
      <nav aria-label="Main" className="flex items-center gap-1 whitespace-nowrap font-semibold sm:gap-3">
        <Link href="/#designs" className="hidden min-h-11 items-center px-2 underline-offset-4 hover:underline sm:flex">
          Designs
        </Link>
        <a href={site.repo} className="flex min-h-11 items-center px-2 underline-offset-4 hover:underline">
          Source code
        </a>
        <ThemeFlip />
      </nav>
    </header>
  );
}
