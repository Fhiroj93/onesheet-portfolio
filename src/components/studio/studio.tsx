"use client";

import dynamic from "next/dynamic";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { emptyDraft } from "@/lib/draft/empty";
import { dropAllPictures } from "@/lib/draft/pictures";
import { deleteDraft, putDraft, useDraft, useIsReady, useSaveState } from "@/lib/draft/store";
import type { Part, Side } from "@/lib/site/frame";
import { useTheme } from "@/lib/theme";
import { DesignPanel } from "./design-panel";
import { HomePanel } from "./home-panel";
import { Preview } from "./preview";
import { StudioBar, type Step } from "./studio-bar";
import { WritePanel } from "./write-panel";

const ImproveDialog = dynamic(() => import("./improve-dialog").then((module) => module.ImproveDialog), { ssr: false });

/** The place where a site is made: the words on the left, the page itself on the right. */
export function Studio() {
  const router = useRouter();
  const isReady = useIsReady();
  const draft = useDraft();
  const saveState = useSaveState();
  const { theme } = useTheme();
  const [step, setStep] = useState<Step>("write");
  const [open, setOpen] = useState<Part | null>("top");
  const [chosenSide, setSide] = useState<Side | null>(null);
  // On a phone there is room for one of the two.
  const [isLooking, setLooking] = useState(false);
  const [isImproving, setImproving] = useState(false);
  const [isLeaving, setLeaving] = useState(false);

  if (!isReady || isLeaving) return <main id="main" className="studio is-waiting" aria-busy="true" />;
  if (!draft) {
    return (
      <main id="main" className="studio-empty">
        <h1>There is no site in this browser yet</h1>
        <p>Drafts are kept only in the browser they were made in. If you started on another device, continue there.</p>
        <p>
          <button type="button" className="button-main" onClick={() => router.push("/")}>
            Choose how to start
          </button>{" "}
          <button type="button" className="button-line" onClick={() => putDraft(emptyDraft())}>
            Start with an empty page
          </button>
        </p>
      </main>
    );
  }

  const openDrawer = (part: Part | null) => {
    setOpen(part);
    // Another drawer closes at the same moment, so the new one may have moved out of sight.
    if (part) requestAnimationFrame(() => document.querySelector(`[data-part="${part}"] h2`)?.scrollIntoView({ block: "nearest" }));
  };
  const goTo = (part: Part) => {
    setStep("write");
    setLooking(false);
    openDrawer(part);
  };
  const remove = () => {
    setLeaving(true);
    void dropAllPictures();
    deleteDraft();
    router.push("/");
  };
  return (
    <div className={isLooking ? "studio is-looking" : "studio"}>
      <StudioBar step={step} onStep={(next) => (setStep(next), setLooking(false))} saveState={saveState} onDelete={remove} name={draft.name.trim()} />
      <main id="main" className="panel">
        <h1 className="sr-only">Make your site</h1>
        {step === "write" ? <WritePanel draft={draft} open={open} onOpen={openDrawer} onImprove={() => setImproving(true)} /> : step === "design" ? <DesignPanel draft={draft} /> : <HomePanel draft={draft} onOpen={goTo} />}
      </main>
      <Preview draft={draft} side={chosenSide ?? theme} onSide={setSide} part={step === "write" ? open : null} onPick={goTo} />
      <div className="phone-switch" role="group" aria-label="What to show">
        <button type="button" aria-pressed={!isLooking} onClick={() => setLooking(false)}>
          Edit
        </button>
        <button type="button" aria-pressed={isLooking} onClick={() => setLooking(true)}>
          See the page
        </button>
      </div>
      {isImproving && <ImproveDialog draft={draft} onClose={() => setImproving(false)} />}
    </div>
  );
}
