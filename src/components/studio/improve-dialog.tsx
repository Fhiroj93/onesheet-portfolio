"use client";

import { useEffect, useRef, useState } from "react";
import { PROVIDERS } from "@/lib/ai/providers";
import { useAiConnect } from "@/lib/ai/session";
import { toAiError } from "@/lib/ai/types";
import { applySuggestion, improve, passagesOf, type Suggestion } from "@/lib/assistant/improve";
import { changeDraft } from "@/lib/draft/store";
import type { Draft } from "@/lib/draft/types";
import { AiConnect } from "./ai-connect";

type State =
  | { kind: "ready"; trouble?: string }
  | { kind: "busy"; count: number }
  | { kind: "done"; items: (Suggestion & { answer?: "yes" | "no" })[]; invented: number };

export function ImproveDialog({ draft, onClose }: { draft: Draft; onClose: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const work = useRef<AbortController | null>(null);
  const connect = useAiConnect();
  const { session } = connect;
  const [state, setState] = useState<State>({ kind: "ready" });
  const provider = session && PROVIDERS[session.provider].label;
  const passages = passagesOf(draft);

  useEffect(() => {
    dialog.current?.showModal();
    return () => work.current?.abort();
  }, []);

  const run = async () => {
    if (!session) return;
    const controller = new AbortController();
    work.current = controller;
    setState({ kind: "busy", count: 0 });
    try {
      const { found, invented } = await improve(session, draft, { signal: controller.signal, onFound: (count) => setState((now) => (now.kind === "busy" ? { kind: "busy", count } : now)) });
      setState({ kind: "done", items: found, invented });
    } catch (error) {
      if (!controller.signal.aborted) setState({ kind: "ready", trouble: toAiError(error).message });
    }
  };
  const stop = () => {
    work.current?.abort();
    setState({ kind: "ready" });
  };
  const answer = (index: number, given: "yes" | "no" | undefined) => {
    if (state.kind !== "done") return;
    const item = state.items[index];
    if (given === "yes") changeDraft((now) => applySuggestion(now, item));
    if (given === undefined && item.answer === "yes") changeDraft((now) => applySuggestion(now, { passage: item.passage, text: item.passage.text }));
    setState({ ...state, items: state.items.map((other, place) => (place === index ? { ...other, answer: given } : other)) });
  };

  return (
    <dialog ref={dialog} className="improve" onClose={onClose} aria-labelledby="improve-title">
      <header>
        <h2 id="improve-title">Improve my texts</h2>
        <button type="button" className="button-text" onClick={() => dialog.current?.close()}>
          Close
        </button>
      </header>
      {!session ? (
        <>
          <p>An AI of your choice reads your sentences and suggests clearer ones. You need your own key for it. Google gives one for free.</p>
          <AiConnect connect={connect} />
        </>
      ) : state.kind === "busy" ? (
        <div className="improve-wait">
          <p role="status">
            {provider} is reading. {state.count > 0 && `${state.count} ${state.count === 1 ? "suggestion" : "suggestions"} so far.`}
          </p>
          <button type="button" className="button-line" onClick={stop}>
            Stop
          </button>
        </div>
      ) : state.kind === "done" ? (
        <>
          <p role="status">
            {state.items.length ? "Your words stay unless you take the new ones." : "Your texts read well. There is nothing to suggest."}
            {state.invented > 0 && ` ${state.invented === 1 ? "One suggestion was" : `${state.invented} suggestions were`} thrown away because it added something you did not write.`}
          </p>
          <ol className="suggestions">
            {state.items.map((item, index) => (
              <li key={item.passage.id} data-answer={item.answer}>
                <h3>{item.passage.label}</h3>
                <p className="old">
                  <span className="sr-only">Now: </span>
                  {item.passage.text}
                </p>
                <p className="new">
                  <span className="sr-only">Suggestion: </span>
                  {item.text}
                </p>
                <p className="help">{item.reason}</p>
                {item.answer ? (
                  <p>
                    {item.answer === "yes" ? "Taken. " : "Kept as it was. "}
                    <button type="button" className="button-text" onClick={() => answer(index, undefined)}>
                      Undo
                    </button>
                  </p>
                ) : (
                  <p className="answers">
                    <button type="button" className="button-main" onClick={() => answer(index, "yes")}>
                      Take the new words
                    </button>
                    <button type="button" className="button-line" onClick={() => answer(index, "no")}>
                      Keep mine
                    </button>
                  </p>
                )}
              </li>
            ))}
          </ol>
        </>
      ) : (
        <>
          <p>
            Your browser will send {passages.length} {passages.length === 1 ? "text" : "texts"} straight to {provider}: the line under your name, About, projects, jobs and extras. Your name, email, phone, links and schools are not sent.
          </p>
          <div className="field">
            <label htmlFor="improve-model">Model</label>
            <select id="improve-model" value={session.model} onChange={(event) => connect.chooseModel(event.target.value)}>
              {(connect.models.length ? connect.models : [{ id: session.model, label: session.model }]).map((model) => (
                <option key={model.id} value={model.id}>
                  {model.label}
                </option>
              ))}
            </select>
          </div>
          {state.trouble && <p role="alert">{state.trouble} Your texts are unchanged.</p>}
          <p className="answers">
            <button type="button" className="button-main" onClick={run} disabled={!passages.length}>
              {passages.length ? "Read my texts" : "Write a few sentences first"}
            </button>
            <button type="button" className="button-text" onClick={connect.disconnect}>
              Forget key
            </button>
          </p>
          <p className="help">Connected to {provider}. An AI can be wrong, so read every suggestion before you take it.</p>
        </>
      )}
    </dialog>
  );
}
