import type { Metadata } from "next";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { site } from "@/config/site";

export const metadata: Metadata = {
  title: "Privacy",
  description: "Your site is made in your own browser. What stays there, what leaves it only when you ask, and what we never see.",
  alternates: { canonical: "/privacy" },
};

export default function Privacy() {
  return (
    <>
      <SiteHeader />
      <main id="main" className="small-page">
        <article className="hanging">
          <h1>It stays on your side</h1>
          <p>There is no account and no database here. Your page is written, designed and packed by your own browser. We could not read it even if we wanted to.</p>
          <h2>What your browser keeps</h2>
          <p>Your draft, your pictures and your choice of light or dark. They are saved only in this browser, so nobody finds them on your other devices. “Delete my draft” removes the draft and the pictures at once.</p>
          <p>Pictures are made smaller before they are saved. This also removes hidden data in them, such as the place where a photo was taken.</p>
          <h2>What leaves it, only when you ask</h2>
          <p>
            <b>GitHub.</b> If you type a username, your browser asks GitHub for the public profile and its public projects. GitHub sees your IP address, as it does when you visit its website.
          </p>
          <p>
            <b>Your own AI.</b> If you connect one and press “Read my texts”, your browser sends those texts straight to the provider you chose. Your name, email, phone, links and schools are left out. From there on, the rules of that provider count.
          </p>
          <p>Your API key never reaches our server. It is gone when you reload the page. If you tick “Remember until I close this tab”, it is gone when you close the tab, and “Forget key” removes it at once.</p>
          <h2>What we do not do</h2>
          <p>No cookies, no analytics, no adverts. The websites you download contain nothing that reports back to us or to anybody else.</p>
          <h2>Who runs the server</h2>
          <p>
            This site is hosted by Vercel. Like every web host, it sees technical data such as your IP address when your browser asks for a page. We do not use it. You can <a href={site.repo}>read the code</a>, and if something is unclear, <a href={`mailto:${site.author.email}`}>write to us</a>.
          </p>
        </article>
      </main>
      <SiteFooter />
    </>
  );
}
