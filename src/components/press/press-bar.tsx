"use client";

import { useId, useRef, type FormEvent, type Ref } from "react";
import type { useStart } from "./use-start";

interface PressBarProps {
  start: ReturnType<typeof useStart>;
  name: string;
  onName: (name: string) => void;
  hasDraft: boolean;
  isDropping: boolean;
  ref: Ref<HTMLDivElement>;
}

/** The hinge of the press. All ways to begin are on it. */
export function PressBar({ start, name, onName, hasDraft, isDropping, ref }: PressBarProps) {
  const { step } = start;
  return (
    <div className="press-bar" ref={ref}>
      {isDropping ? (
        <p className="press-message">Let go, and I will read it. PDF, Word and plain text work.</p>
      ) : step.kind === "github" ? (
        <GitHubForm start={start} trouble={step.trouble} />
      ) : step.kind === "ready" ? (
        <NameForm start={start} name={name} onName={onName} hasDraft={hasDraft} />
      ) : (
        <div className="press-message">
          <p role={step.kind === "trouble" ? "alert" : "status"}>
            {step.kind === "ask" ? `You already have a site in progress${step.name ? ` for ${step.name}` : ""}. Replace it with this one?` : step.kind === "working" ? `${step.text}…` : step.text}
          </p>
          {step.kind === "ask" ? (
            <span className="press-others">
              <button type="button" className="press-other" onClick={start.cancel} autoFocus>
                Keep mine
              </button>
              <button type="button" className="press-other" onClick={step.replace}>
                Replace it
              </button>
            </span>
          ) : (
            <button type="button" className="press-other" onClick={start.cancel}>
              {step.kind === "working" ? "Stop" : "Back"}
            </button>
          )}
        </div>
      )}
    </div>
  );
}

function NameForm({ start, name, onName, hasDraft }: Pick<PressBarProps, "start" | "name" | "onName" | "hasDraft">) {
  const id = useId();
  const file = useRef<HTMLInputElement>(null);
  const submit = (event: FormEvent) => {
    event.preventDefault();
    void start.byHand(name);
  };
  return (
    <>
      <form className="press-form" onSubmit={submit}>
        <label htmlFor={id} className="sr-only">
          Your name
        </label>
        <input id={id} value={name} onChange={(event) => onName(event.target.value)} placeholder="Type your name" autoComplete="name" maxLength={80} enterKeyHint="go" dir="auto" />
        <button type="submit" className="press-main">
          {hasDraft ? "Continue my site" : "Start my site"}
        </button>
      </form>
      <div className="press-others" role="group" aria-label="Other ways to start">
        <button type="button" className="press-other" onClick={() => file.current?.click()}>
          My résumé
        </button>
        <input
          ref={file}
          type="file"
          accept=".pdf,.docx,.txt,.md"
          className="hidden"
          aria-label="Choose your résumé"
          onChange={(event) => {
            const chosen = event.target.files?.[0];
            event.target.value = "";
            if (chosen) void start.fromFile(chosen);
          }}
        />
        <button type="button" className="press-other" onClick={() => start.setStep({ kind: "github" })}>
          My GitHub
        </button>
        <button type="button" className="press-other" onClick={start.withSample}>
          A sample
        </button>
      </div>
      <p className="press-note">Free, without an account. Nothing you add is uploaded.</p>
    </>
  );
}

function GitHubForm({ start, trouble }: { start: PressBarProps["start"]; trouble?: string }) {
  const id = useId();
  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    void start.fromGitHub(String(new FormData(event.currentTarget).get("username") ?? ""));
  };
  return (
    <>
      <form className="press-form" onSubmit={submit}>
        <label htmlFor={id} className="sr-only">
          Your GitHub username
        </label>
        <input id={id} name="username" placeholder="GitHub username" autoComplete="off" autoCapitalize="none" spellCheck={false} maxLength={120} aria-describedby={`${id}-note`} autoFocus />
        <button type="submit" className="press-main">
          Get my projects
        </button>
      </form>
      <button type="button" className="press-other" onClick={start.cancel}>
        Back
      </button>
      <p id={`${id}-note`} className="press-note max-w-md" role={trouble ? "alert" : undefined}>
        {trouble ?? "Your browser asks GitHub directly for your public profile. We never see it."}
      </p>
    </>
  );
}
