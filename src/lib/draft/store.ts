"use client";

import { useSyncExternalStore } from "react";
import { readDraft } from "./read";
import type { Draft } from "./types";

/** The site in progress. It lives in the storage of this browser and nowhere else. */

const KEY = "onesheet-draft";
const WAIT = 350;
export type SaveState = "saved" | "saving" | "refused";

let draft: Draft | null = null;
let hasRead = false;
let saveState: SaveState = "saved";
let timer: ReturnType<typeof setTimeout> | undefined;
/** What the visitor has typed on the first page so far. The posters show it too. */
let typed: string | null = null;
/** Things to say when somebody arrives in the studio, for example what we left out of a résumé. */
let news: string[] = [];
const NO_NEWS: string[] = [];

const listeners = new Set<() => void>();
const tell = () => listeners.forEach((listener) => listener());

function read() {
  try {
    draft = readDraft(JSON.parse(localStorage.getItem(KEY) ?? "null"));
  } catch {
    draft = null;
  }
}

function save() {
  clearTimeout(timer);
  timer = undefined;
  try {
    if (draft) localStorage.setItem(KEY, JSON.stringify(draft));
    else localStorage.removeItem(KEY);
    saveState = "saved";
  } catch {
    // Private windows and full disks refuse. The visitor is told, so they can download before they close the tab.
    saveState = "refused";
  }
  tell();
}

/** Another tab changed the draft. Follow it, unless there are changes here that are not saved yet. */
function follow(event: StorageEvent) {
  if ((event.key === KEY || event.key === null) && timer === undefined) {
    read();
    tell();
  }
}
const saveNow = () => void (timer !== undefined && save());

function subscribe(listener: () => void) {
  listeners.add(listener);
  if (listeners.size === 1) {
    addEventListener("storage", follow);
    addEventListener("pagehide", saveNow);
  }
  return () => {
    listeners.delete(listener);
    if (listeners.size) return;
    removeEventListener("storage", follow);
    removeEventListener("pagehide", saveNow);
    saveNow();
  };
}

export function currentDraft(): Draft | null {
  if (!hasRead) {
    hasRead = true;
    read();
  }
  return draft;
}

export function putDraft(next: Draft, tellThem: string[] = NO_NEWS) {
  hasRead = true;
  draft = next;
  typed = null;
  news = tellThem;
  save();
}

export function changeDraft(change: (draft: Draft) => Draft) {
  const now = currentDraft();
  if (!now) return;
  draft = change(now);
  saveState = "saving";
  clearTimeout(timer);
  timer = setTimeout(save, WAIT);
  tell();
}

export function deleteDraft() {
  draft = null;
  typed = null;
  news = NO_NEWS;
  save();
}

export function setTyped(text: string | null) {
  typed = text;
  tell();
}

export function setNews(texts: string[]) {
  news = texts;
  tell();
}

export const useDraft = () => useSyncExternalStore(subscribe, currentDraft, () => null);
export const useSaveState = () => useSyncExternalStore<SaveState>(subscribe, () => saveState, () => "saved");
export const useTyped = () => useSyncExternalStore(subscribe, () => typed, () => null);
export const useNews = () => useSyncExternalStore(subscribe, () => news, () => NO_NEWS);

const never = () => () => {};
/** False on the server and during the first render, when the storage cannot be read yet. */
export const useIsReady = () => useSyncExternalStore(never, () => true, () => false);
