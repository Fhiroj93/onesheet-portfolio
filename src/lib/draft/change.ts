import { entry } from "./empty";
import type { Draft, EntryOf, ListId, SectionId } from "./types";

/** Small steps from one draft to the next. Nothing is changed in place. */

const withList = <L extends ListId>(draft: Draft, list: L, items: EntryOf<L>[]): Draft => ({ ...draft, [list]: items });
const listOf = <L extends ListId>(draft: Draft, list: L) => draft[list] as EntryOf<L>[];

export function addEntry<L extends ListId>(draft: Draft, list: L, known?: Partial<EntryOf<L>>): Draft {
  return withList(draft, list, [...listOf(draft, list), entry(list, known)]);
}

export function changeEntry<L extends ListId>(draft: Draft, list: L, id: string, change: Partial<EntryOf<L>>): Draft {
  return withList(draft, list, listOf(draft, list).map((item) => (item.id === id ? { ...item, ...change } : item)));
}

export function removeEntry(draft: Draft, list: ListId, id: string): Draft {
  return withList(draft, list, listOf(draft, list).filter((item) => item.id !== id));
}

/** Moves one step up or down. At the end of the list nothing happens. */
function moved<T>(items: T[], from: number, step: -1 | 1): T[] {
  const to = from + step;
  if (from < 0 || to < 0 || to >= items.length) return items;
  const next = [...items];
  [next[from], next[to]] = [next[to], next[from]];
  return next;
}

export function moveEntry(draft: Draft, list: ListId, id: string, step: -1 | 1): Draft {
  const items = listOf(draft, list);
  return withList(draft, list, moved(items, items.findIndex((item) => item.id === id), step));
}

export function moveSection(draft: Draft, section: SectionId, step: -1 | 1): Draft {
  return { ...draft, order: moved(draft.order, draft.order.indexOf(section), step) };
}

export function toggleSection(draft: Draft, section: SectionId): Draft {
  const { hidden } = draft;
  return { ...draft, hidden: hidden.includes(section) ? hidden.filter((item) => item !== section) : [...hidden, section] };
}
