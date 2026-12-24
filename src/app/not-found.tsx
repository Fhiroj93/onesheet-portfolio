import type { Metadata } from "next";
import Link from "next/link";
import { SiteHeader } from "@/components/site-header";

export const metadata: Metadata = { title: "This sheet is blank" };

export default function NotFound() {
  return (
    <>
      <SiteHeader />
      <main id="main" className="small-page">
        <div className="hanging">
          <p className="blind" aria-hidden="true">
            404
          </p>
          <h1>Somebody forgot the ink</h1>
          <p>There is no page at this address. It may have a typing mistake, or the page has moved.</p>
          <p className="buttons">
            <Link href="/" className="button-main !no-underline">
              Back to the press
            </Link>
          </p>
        </div>
      </main>
    </>
  );
}
