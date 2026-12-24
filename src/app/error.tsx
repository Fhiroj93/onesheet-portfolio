"use client";

import { SiteHeader } from "@/components/site-header";
import { site } from "@/config/site";

/** Shown when a part of the site stops working. The draft is still saved in the browser. */
export default function ErrorPage({ retry }: { error: Error; retry: () => void }) {
  return (
    <>
      <SiteHeader />
      <main id="main" className="small-page">
        <div className="hanging">
          <h1>The press is jammed</h1>
          <p>Something here stopped working. Your draft is still saved in this browser. Trying again often helps. If it does not, please tell us what you did just before.</p>
          <p className="buttons">
            <button type="button" className="button-main" onClick={retry}>
              Try again
            </button>
            <a className="button-line !no-underline" href={`${site.repo}/issues`}>
              Report a problem
            </a>
          </p>
        </div>
      </main>
    </>
  );
}
