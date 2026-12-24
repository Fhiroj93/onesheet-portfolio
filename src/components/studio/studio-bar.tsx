"use client";

import Link from "next/link";
import { useState } from "react";
import { site } from "@/config/site";
import type { SaveState } from "@/lib/draft/store";
import { ThemeFlip } from "../theme-flip";

export type Step = "write" | "design" | "home";
const STEPS: { id: Step; name: string }[] = [
  { id: "write", name: "Write" },
  { id: "design", name: "Design" },
  { id: "home", name: "Take it home" },
];
const SAVED: Record<SaveState, string> = { saved: "Saved in this browser only", saving: "Saving", refused: "This browser does not save. Download before you leave." };

interface StudioBarProps {
  step: Step;
  onStep: (step: Step) => void;
  saveState: SaveState;
  onDelete: () => void;
  name: string;
}

export function StudioBar({ step, onStep, saveState, onDelete, name }: StudioBarProps) {
  const [isAsking, setAsking] = useState(false);
  return (
    <header className="studio-bar">
      <Link href="/" className="studio-home">
        {site.name}
      </Link>
      <nav aria-label="Steps">
        {STEPS.map((item) => (
          <button key={item.id} type="button" aria-current={item.id === step ? "step" : undefined} onClick={() => onStep(item.id)}>
            {item.name}
          </button>
        ))}
      </nav>
      <div className="studio-state">
        {isAsking ? (
          <>
            <span role="alert">Delete the site{name && ` of ${name}`} and its pictures?</span>
            <button type="button" className="button-text" onClick={onDelete}>
              Delete
            </button>
            <button type="button" className="button-text" onClick={() => setAsking(false)} autoFocus>
              Keep
            </button>
          </>
        ) : (
          <>
            <span role="status">{SAVED[saveState]}</span>
            <button type="button" className="button-text" onClick={() => setAsking(true)}>
              Delete my draft
            </button>
          </>
        )}
        <ThemeFlip />
      </div>
    </header>
  );
}
