"use client";

import { advise } from "@/lib/draft/advice";
import { moveSection, toggleSection } from "@/lib/draft/change";
import { changeDraft, setNews, useNews } from "@/lib/draft/store";
import { SECTION_NAMES, type Draft, type ListId, type SectionId } from "@/lib/draft/types";
import type { Part } from "@/lib/site/frame";
import { Drawer } from "./drawer";
import { EntryList } from "./entry-list";
import { Field, PictureField } from "./field";
import { CONTACT_FIELDS, LIST_WORDS, PROMPTS, TOP_FIELDS } from "./fields";
import { Hints } from "./hints";

const isList = (section: SectionId): section is SectionId & ListId => section !== "about" && section !== "more";

function statusOf(section: SectionId, draft: Draft): string {
  if (draft.hidden.includes(section)) return "Hidden";
  if (!isList(section)) return (section === "about" ? draft.about : draft.more.text).trim() ? "Written" : "Empty";
  const count = draft[section].length;
  return count ? `${count} ${count === 1 ? LIST_WORDS[section].one : LIST_WORDS[section].many}` : "Empty";
}

interface WritePanelProps {
  draft: Draft;
  open: Part | null;
  onOpen: (part: Part | null) => void;
  onImprove: () => void;
}

/** All texts of the site, in drawers. The order of the drawers is the order of the page. */
export function WritePanel({ draft, open, onOpen, onImprove }: WritePanelProps) {
  const news = useNews();
  const hints = advise(draft);
  const set = (key: string) => (value: string) => changeDraft((now) => ({ ...now, [key]: value }));
  const about = (part: Part) => hints.filter((hint) => hint.where === part && !hint.entry);
  const drawer = (part: Part) => ({ part, isOpen: open === part, onToggle: () => onOpen(open === part ? null : part), hasHints: hints.some((hint) => hint.where === part) });
  return (
    <div className="panel-inner">
      {news.length > 0 && (
        <div className="news" role="status">
          {news.map((text) => (
            <p key={text}>{text}</p>
          ))}
          <button type="button" className="button-text" onClick={() => setNews([])}>
            All right
          </button>
        </div>
      )}
      <Drawer {...drawer("top")} title="Name and first line" status={draft.name.trim() ? "Written" : "Empty"}>
        <Hints hints={about("top")} />
        {TOP_FIELDS.map((spec) => (
          <Field key={spec.key} spec={spec} value={String(draft[spec.key as "name"])} onChange={set(spec.key)} />
        ))}
        <PictureField label="A photo of you, if you like" picture={draft.photo} onChange={(photo) => changeDraft((now) => ({ ...now, photo }))} />
      </Drawer>
      {draft.order.map((section, index) => (
        <Drawer
          key={section}
          {...drawer(section)}
          title={section === "more" ? draft.more.title.trim() || SECTION_NAMES.more : SECTION_NAMES[section]}
          status={statusOf(section, draft)}
          isHidden={draft.hidden.includes(section)}
          onHide={() => changeDraft((now) => toggleSection(now, section))}
          onUp={index ? () => changeDraft((now) => moveSection(now, section, -1)) : null}
          onDown={index < draft.order.length - 1 ? () => changeDraft((now) => moveSection(now, section, 1)) : null}
        >
          <p className="help">{PROMPTS[section]}</p>
          <Hints hints={about(section)} />
          {section === "about" ? (
            <Field spec={{ key: "about", label: "About you", help: "An empty line starts a new paragraph.", rows: 9 }} value={draft.about} onChange={set("about")} />
          ) : section === "more" ? (
            <>
              <Field spec={{ key: "title", label: "Name of this part", placeholder: "Languages" }} value={draft.more.title} onChange={(title) => changeDraft((now) => ({ ...now, more: { ...now.more, title } }))} />
              <Field spec={{ key: "text", label: "Text", rows: 5 }} value={draft.more.text} onChange={(text) => changeDraft((now) => ({ ...now, more: { ...now.more, text } }))} />
            </>
          ) : (
            <EntryList draft={draft} list={section} hints={hints} />
          )}
        </Drawer>
      ))}
      <Drawer {...drawer("contact")} title="Contact" status={draft.email.trim() || draft.links.length ? "Written" : "Empty"}>
        <p className="help">{PROMPTS.contact}</p>
        <Hints hints={about("contact")} />
        {CONTACT_FIELDS.map((spec) => (
          <Field key={spec.key} spec={spec} value={String(draft[spec.key as "email"])} onChange={set(spec.key)} />
        ))}
        <EntryList draft={draft} list="links" hints={[]} />
      </Drawer>
      <div className="panel-note">
        <p>Do your sentences need a second pair of eyes? Your own AI can suggest better words. You decide on each one.</p>
        <button type="button" className="button-line" onClick={onImprove}>
          Improve my texts
        </button>
      </div>
    </div>
  );
}
