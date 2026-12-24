import type { Metadata } from "next";
import { ViewTransition } from "react";
import { Studio } from "@/components/studio/studio";

export const metadata: Metadata = {
  title: "Make your site",
  description: "Write your texts, choose one of four designs and download your portfolio website. Everything stays in your browser.",
  alternates: { canonical: "/make" },
};

export default function MakePage() {
  return (
    <ViewTransition enter="page" exit="page" default="none">
      <div>
        <noscript>
          <p className="p-8">This page needs JavaScript, because your site is made by your own browser and not by a server.</p>
        </noscript>
        <Studio />
      </div>
    </ViewTransition>
  );
}
