"use client";

import { changeDraft } from "@/lib/draft/store";
import type { Design as Chosen, Draft, Mode } from "@/lib/draft/types";
import { coloursOf, designList, DESIGNS } from "@/lib/site/designs";
import { useTheme } from "@/lib/theme";

const MODES: { id: Mode; name: string; text: string }[] = [
  { id: "both", name: "Light and dark", text: "Follows the device of the reader, with a switch on the page." },
  { id: "light", name: "Only light", text: "" },
  { id: "dark", name: "Only dark", text: "" },
];

const choose = (design: Partial<Chosen>) => changeDraft((now) => ({ ...now, design: { ...now.design, ...design } }));

export function DesignPanel({ draft }: { draft: Draft }) {
  const { theme } = useTheme();
  const { design } = draft;
  const chosen = coloursOf(design);
  const side = design.mode === "both" ? (theme === "dark" ? 1 : 0) : design.mode === "dark" ? 1 : 0;
  return (
    <div className="panel-inner">
      <fieldset className="designs">
        <legend>Four designs. Your words stay the same.</legend>
        {designList.map((item) => {
          const { paper, ink } = (item.id === design.template ? chosen : item.colours[0]).values;
          return (
            <label key={item.id} data-design={item.id}>
              <input type="radio" name="design" className="sr-only" checked={item.id === design.template} onChange={() => choose({ template: item.id, colours: item.colours[0].id })} />
              <b style={{ background: paper[side], color: ink[side] }}>{item.name}</b>
              <span>
                {item.look}. {item.suits}
              </span>
            </label>
          );
        })}
      </fieldset>
      <fieldset className="colours">
        <legend>Colours</legend>
        {DESIGNS[design.template].colours.map((item) => {
          const shown = Object.entries(item.values).filter(([name]) => !["quiet", "plate", "black", "on", "desk"].includes(name));
          return (
            <label key={item.id}>
              <input type="radio" name="colours" className="sr-only" checked={item.id === chosen.id} onChange={() => choose({ colours: item.id })} />
              <b aria-hidden="true">
                {shown.map(([name, pair]) => (
                  <i key={name} style={{ background: pair[side] }} />
                ))}
              </b>
              <span>{item.name}</span>
            </label>
          );
        })}
      </fieldset>
      <fieldset className="modes">
        <legend>Light or dark</legend>
        {MODES.map((item) => (
          <label key={item.id}>
            <input type="radio" name="mode" checked={item.id === design.mode} onChange={() => choose({ mode: item.id })} />
            <span>
              {item.name}
              {item.text && <small>{item.text}</small>}
            </span>
          </label>
        ))}
      </fieldset>
    </div>
  );
}
