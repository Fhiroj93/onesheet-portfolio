import { ViewTransition } from "react";
import { PressStage } from "@/components/press/press-stage";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { Wall } from "@/components/wall/wall";

export default function Home() {
  return (
    <ViewTransition enter="page" exit="page" default="none">
      <div>
        <SiteHeader isOverPress />
        <main id="main">
          <PressStage />
          <Wall />
        </main>
        <SiteFooter />
      </div>
    </ViewTransition>
  );
}
