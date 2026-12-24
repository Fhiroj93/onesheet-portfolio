"use client";

import { useState } from "react";
import { addEntry, changeEntry, moveEntry, removeEntry } from "@/lib/draft/change";
import { changeDraft } from "@/lib/draft/store";
import type { Hint } from "@/lib/draft/advice";
import type { Draft, ListId } from "@/lib/draft/types";
import { ENTRY_FIELDS, LIST_WORDS, TITLE_KEYS } from "./fields";
import { Field, PictureField } from "./field";
import { Hints } from "./hints";

/** Projects, jobs, schools: a list in which one entry is open at a time. */
export function EntryList({ draft, list, hints }: { draft: Draft; list: ListId; hints: Hint[] }) {
  const items = draft[list] as (Draft[ListId][number] & Record<string, unknown>)[];
  const [chosen, setChosen] = useState<string | null>(null);
  const words = LIST_WORDS[list];
  // A single entry stays open, because there is nothing else to look at.
  const open = items.length === 1 ? items[0].id : chosen;
  const titleOf = (item: Record<string, unknown>) => TITLE_KEYS[list].map((key) => String(item[key] ?? "").trim()).find(Boolean) ?? words.blank;

  const add = () => {
    changeDraft((now) => {
      const next = addEntry(now, list);
      setChosen(next[list].at(-1)?.id ?? null);
      return next;
    });
  };
  return (
    <div className="entries">
      <ol>
        {items.map((item, index) => {
          const isOpen = item.id === open;
          const title = titleOf(item);
          const own = hints.filter((hint) => hint.entry === item.id);
          return (
            <li key={item.id}>
              <div className="entry-head">
                <button type="button" aria-expanded={isOpen} onClick={() => setChosen(isOpen ? null : item.id)}>
                  <span dir="auto">{title}</span>
                  {!isOpen && own.length > 0 && <i className="dot" title={own[0].text} />}
                </button>
                <button type="button" aria-label={`Move ${title} up`} disabled={!index} onClick={() => changeDraft((now) => moveEntry(now, list, item.id, -1))}>
                  ↑
                </button>
                <button type="button" aria-label={`Move ${title} down`} disabled={index === items.length - 1} onClick={() => changeDraft((now) => moveEntry(now, list, item.id, 1))}>
                  ↓
                </button>
              </div>
              {isOpen && (
                <div className="fields">
                  <Hints hints={own} />
                  {ENTRY_FIELDS[list].map((spec) => (
                    <Field key={spec.key} spec={spec} value={String(item[spec.key] ?? "")} onChange={(value) => changeDraft((now) => changeEntry(now, list, item.id, { [spec.key]: value }))} />
                  ))}
                  {list === "projects" && "picture" in item && (
                    <PictureField label="Picture" picture={draft.projects[index]?.picture ?? null} onChange={(picture) => changeDraft((now) => changeEntry(now, "projects", item.id, { picture }))} />
                  )}
                  <button type="button" className="button-text" onClick={() => changeDraft((now) => removeEntry(now, list, item.id))}>
                    Remove {title === words.blank ? "it" : `“${title}”`}
                  </button>
                </div>
              )}
            </li>
          );
        })}
      </ol>
      <button type="button" className="button-line" onClick={add}>
        {words.add}
      </button>
    </div>
  );
}
