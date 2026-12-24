"use client";

import { useId, type ReactNode } from "react";
import type { Part } from "@/lib/site/frame";

interface DrawerProps {
  part: Part;
  title: string;
  status: string;
  isOpen: boolean;
  isHidden?: boolean;
  hasHints: boolean;
  onToggle: () => void;
  onHide?: () => void;
  /** Null at the end of the list, missing when the drawer cannot be moved at all. */
  onUp?: (() => void) | null;
  onDown?: (() => void) | null;
  children: ReactNode;
}

export function Drawer({ part, title, status, isOpen, isHidden = false, hasHints, onToggle, onHide, onUp, onDown, children }: DrawerProps) {
  const id = useId();
  return (
    <section className={isOpen ? "drawer is-open" : "drawer"} data-part={part}>
      <h2>
        <button type="button" id={`${id}-head`} aria-expanded={isOpen} aria-controls={`${id}-body`} onClick={onToggle}>
          <span dir="auto">{title}</span>
          <small>
            {status}
            {hasHints && !isOpen && !isHidden && <i className="dot" title="There is a hint inside" />}
          </small>
        </button>
      </h2>
      {isOpen && (
        <div id={`${id}-body`} role="group" aria-labelledby={`${id}-head`} className="drawer-body">
          {onHide && (
            <div className="drawer-tools">
              <button type="button" className="button-text" onClick={onHide}>
                {isHidden ? "Show it on the page" : "Hide it"}
              </button>
              <span>
                <button type="button" className="button-text" disabled={!onUp} onClick={onUp ?? undefined}>
                  Move up
                </button>
                <button type="button" className="button-text" disabled={!onDown} onClick={onDown ?? undefined}>
                  Move down
                </button>
              </span>
            </div>
          )}
          <div className="fields">{children}</div>
        </div>
      )}
    </section>
  );
}
