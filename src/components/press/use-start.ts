"use client";

import { useRouter } from "next/navigation";
import { startTransition, useCallback, useRef, useState } from "react";
import { emptyDraft } from "@/lib/draft/empty";
import { draftFromGitHub, GitHubError, tellAllowance } from "@/lib/draft/from-github";
import { explainFile, openResume } from "@/lib/draft/open";
import { dropOtherPictures, keepPicture } from "@/lib/draft/pictures";
import { sampleDraft } from "@/lib/draft/sample";
import { changeDraft, putDraft, setTyped } from "@/lib/draft/store";
import type { Draft } from "@/lib/draft/types";

/** The ways to begin: a name, a résumé, a GitHub username or a sample. Whatever arrives is printed first and then opened. */

export type StartStep =
  | { kind: "ready" }
  | { kind: "github"; trouble?: string }
  | { kind: "working"; text: string }
  | { kind: "trouble"; text: string }
  | { kind: "ask"; name: string; replace: () => void };

const READY: StartStep = { kind: "ready" };

/** Fetches the profile photo from GitHub. A site without it is fine, so nothing is said when it fails. */
async function photoFrom(url: string, name: string, signal: AbortSignal) {
  try {
    const answer = await fetch(`${url}${url.includes("?") ? "&" : "?"}s=640`, { credentials: "omit", referrerPolicy: "no-referrer", signal });
    return answer.ok ? await keepPicture(await answer.blob(), name ? `Photo of ${name}` : "") : null;
  } catch {
    return null;
  }
}

export function useStart(own: Draft | null, print: (name: string) => Promise<void>) {
  const router = useRouter();
  const [step, setStep] = useState<StartStep>(READY);
  const work = useRef<AbortController | null>(null);

  // This page stays alive behind the next one, so its bar has to be ready for the way back.
  const open = useCallback(
    () =>
      startTransition(() => {
        router.push("/make");
        setStep(READY);
      }),
    [router],
  );

  const arrive = useCallback(
    async (draft: Draft, news: string[]) => {
      setTyped(draft.name);
      setStep({ kind: "working", text: `Printing ${draft.name || "your page"}` });
      await print(draft.name);
      putDraft(draft, news);
      void dropOtherPictures(draft);
      open();
    },
    [open, print],
  );

  /** Nobody should lose their work because they clicked a second time. */
  const offer = useCallback(
    (draft: Draft, news: string[]) => {
      if (!own) return void arrive(draft, news);
      const replace = () => void arrive(draft, news);
      setStep({ kind: "ask", name: own.name.trim(), replace });
    },
    [arrive, own],
  );

  const cancel = useCallback(() => {
    work.current?.abort();
    work.current = null;
    setStep(READY);
  }, []);

  const begin = useCallback(() => {
    work.current?.abort();
    work.current = new AbortController();
    return work.current.signal;
  }, []);

  const byHand = useCallback(
    async (name: string) => {
      const plain = name.trim();
      setStep({ kind: "working", text: plain ? `Printing ${plain}` : "Setting up your page" });
      await print(plain);
      if (own) changeDraft((draft) => ({ ...draft, name: plain || draft.name }));
      else {
        const draft = { ...emptyDraft(), name: plain };
        putDraft(draft);
        void dropOtherPictures(draft);
      }
      open();
    },
    [open, own, print],
  );

  const fromFile = useCallback(
    async (file: File) => {
      const signal = begin();
      setStep({ kind: "working", text: `Reading ${file.name}` });
      try {
        const { draft, leftOut } = await openResume(file);
        if (signal.aborted) return;
        const news = ["We read your résumé. Please check every part, because a machine can put a line in the wrong place."];
        if (leftOut.length) news.push(`Left out on purpose, because a public page is the wrong place for it: ${leftOut.join(", ")}.`);
        offer(draft, news);
      } catch (error) {
        if (!signal.aborted) setStep({ kind: "trouble", text: explainFile(error, file.name) });
      }
    },
    [begin, offer],
  );

  const fromGitHub = useCallback(
    async (username: string) => {
      const signal = begin();
      setStep({ kind: "working", text: "Asking GitHub" });
      try {
        const { draft, avatar, allowance } = await draftFromGitHub(username, new Date(), signal);
        const photo = await photoFrom(avatar, draft.name, signal);
        if (signal.aborted) return;
        offer({ ...draft, photo }, [`We took your public profile and ${draft.projects.length === 1 ? "one project" : `${draft.projects.length} projects`} from GitHub. ${tellAllowance(allowance)}`]);
      } catch (error) {
        if (!signal.aborted) setStep({ kind: "github", trouble: error instanceof GitHubError ? error.message : "Something went wrong while reading from GitHub. Try again." });
      }
    },
    [begin, offer],
  );

  const withSample = useCallback(() => {
    offer(sampleDraft(), ["This is Asha Namuna, an invented person. Look around, change what you like, and delete it when you want to start with your own name."]);
  }, [offer]);

  return { step, setStep, cancel, byHand, fromFile, fromGitHub, withSample };
}
