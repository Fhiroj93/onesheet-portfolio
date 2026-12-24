"use client";

import { useEffect, useRef, useState } from "react";
import { advise } from "@/lib/draft/advice";
import { changeDraft } from "@/lib/draft/store";
import type { Draft } from "@/lib/draft/types";
import type { Part } from "@/lib/site/frame";
import { safeUrl } from "@/lib/site/html";
import { viewOf } from "@/lib/site/view";
import { Field } from "./field";
import { PublishGuide } from "./publish-guide";

/** The picture that chat apps show for the link. It is drawn like everything else, in this browser. */
function SharePicture({ draft }: { draft: Draft }) {
  const place = useRef<HTMLDivElement>(null);
  const { name, role, email, design } = draft;
  const key = JSON.stringify([name, role, email, design]);
  useEffect(() => {
    let isGone = false;
    const wait = setTimeout(async () => {
      const { drawShare } = await import("@/lib/site/share");
      const canvas = await drawShare(draft, viewOf(draft, new Date()));
      if (!isGone) place.current?.replaceChildren(canvas);
    }, 150);
    return () => {
      isGone = true;
      clearTimeout(wait);
    };
    // Only these parts of the draft are in the picture.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);
  return <div ref={place} className="share" role="img" aria-label={`Picture for link previews, with the name ${name.trim() || "Your name"}`} />;
}

export function HomePanel({ draft, onOpen }: { draft: Draft; onOpen: (part: Part) => void }) {
  const [state, setState] = useState<{ kind: "ready" } | { kind: "busy"; what: "zip" | "html" } | { kind: "done"; name: string } | { kind: "trouble" }>({ kind: "ready" });
  const hints = advise(draft);
  const isWrong = draft.address.trim() !== "" && !safeUrl(draft.address);
  const take = async (what: "zip" | "html") => {
    setState({ kind: "busy", what });
    try {
      const { downloadSite } = await import("@/lib/site/download");
      const { name } = await downloadSite(draft, what);
      setState({ kind: "done", name });
    } catch {
      setState({ kind: "trouble" });
    }
  };
  return (
    <div className="panel-inner">
      <h2 className="panel-title">Your site is ready to take home</h2>
      <SharePicture draft={draft} />
      <p className="help">People see this picture when somebody shares your link.</p>
      {draft.isSample && (
        <p className="news">
          This is still the site of Asha Namuna, an invented person. Change it to your own story before you publish it.
        </p>
      )}
      {hints.length > 0 && (
        <details className="look-again">
          <summary>
            {hints.length === 1 ? "One thing" : `${hints.length} things`} you may want to look at first
          </summary>
          <ul className="hints">
            {hints.map((hint) => (
              <li key={hint.where + hint.text}>
                {hint.text}{" "}
                <button type="button" className="button-text" onClick={() => onOpen(hint.where)}>
                  Go there
                </button>
              </li>
            ))}
          </ul>
        </details>
      )}
      <div className="fields">
        <Field
          spec={{ key: "address", label: "Address of your site, if you know it", type: "url", placeholder: "https://you.github.io/portfolio", help: "Link previews need it. You can also publish first and download again later." }}
          value={draft.address}
          onChange={(address) => changeDraft((now) => ({ ...now, address }))}
        />
        {isWrong && <p role="alert">This does not look like a web address. It starts with https:// and has a dot in it.</p>}
        <label className="check">
          <input type="checkbox" checked={draft.credit} onChange={(event) => changeDraft((now) => ({ ...now, credit: event.target.checked }))} />
          Add a small “Made with Onesheet” line at the end. Nobody has to.
        </label>
      </div>
      <div className="take">
        <button type="button" className="button-main" disabled={state.kind === "busy"} onClick={() => take("zip")}>
          {state.kind === "busy" && state.what === "zip" ? "Packing" : "Download the site as a ZIP"}
        </button>
        <button type="button" className="button-line" disabled={state.kind === "busy"} onClick={() => take("html")}>
          {state.kind === "busy" && state.what === "html" ? "Packing" : "Everything in one HTML file"}
        </button>
      </div>
      <p role="status" className="take-note">
        {state.kind === "done" && `${state.name} is in your downloads. It belongs to you, with every file in it.`}
        {state.kind === "trouble" && "That did not work. Check your internet connection, because the typefaces are loaded for the download. Then try again."}
      </p>
      <PublishGuide />
    </div>
  );
}
