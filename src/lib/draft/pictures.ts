import { newId } from "./empty";
import { SAMPLE_PICTURES } from "./sample";
import type { Draft, PictureRef } from "./types";

/** Pictures are too large for the normal storage, so they have a small database in this browser. */

const LONGEST = 1600;
const DATABASE = "onesheet";
const STORE = "pictures";
/** Also used alone when the browser has no database for us, for example in some private windows. */
const memory = new Map<string, Blob>();

export class PictureError extends Error {}

function open(): Promise<IDBDatabase | null> {
  return new Promise((resolve) => {
    try {
      const request = indexedDB.open(DATABASE, 1);
      request.onupgradeneeded = () => request.result.createObjectStore(STORE);
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => resolve(null);
      request.onblocked = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

async function run<T>(mode: IDBTransactionMode, work: (store: IDBObjectStore) => IDBRequest<T>): Promise<T | null> {
  const database = await open();
  if (!database) return null;
  try {
    return await new Promise<T | null>((resolve) => {
      const request = work(database.transaction(STORE, mode).objectStore(STORE));
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => resolve(null);
    });
  } catch {
    return null;
  } finally {
    database.close();
  }
}

/**
 * Makes a picture small enough for a website. Drawing it again also removes hidden data,
 * such as the place where a photo was taken.
 */
export async function keepPicture(file: Blob, alt = ""): Promise<PictureRef> {
  const url = URL.createObjectURL(file);
  try {
    const image = new Image();
    image.src = url;
    try {
      await image.decode();
    } catch {
      throw new PictureError("This browser cannot open that picture. Save it as JPG or PNG and try again.");
    }
    const scale = Math.min(1, LONGEST / Math.max(image.naturalWidth, image.naturalHeight, 1));
    const width = Math.max(1, Math.round(image.naturalWidth * scale));
    const height = Math.max(1, Math.round(image.naturalHeight * scale));
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    canvas.getContext("2d")?.drawImage(image, 0, 0, width, height);
    const make = (type: string) => new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, type, 0.84));
    let blob = await make("image/webp");
    // Browsers that cannot write WebP hand back a PNG without a word, which is very large for photos.
    if (blob && blob.type !== "image/webp" && blob.size > 400_000) blob = (await make("image/jpeg")) ?? blob;
    if (!blob) throw new PictureError("This picture is too large for the browser. Try a smaller one.");
    const id = newId();
    memory.set(id, blob);
    await run("readwrite", (store) => store.put(blob, id));
    return { id, width, height, alt };
  } finally {
    URL.revokeObjectURL(url);
  }
}

export async function pictureBlob(id: string): Promise<Blob | null> {
  const known = memory.get(id);
  if (known) return known;
  const sample = SAMPLE_PICTURES[id];
  const blob = sample ? await fetch(sample).then((response) => (response.ok ? response.blob() : null), () => null) : await run("readonly", (store) => store.get(id) as IDBRequest<Blob>);
  if (blob) memory.set(id, blob);
  return blob ?? null;
}

export const picturesIn = (draft: Draft): PictureRef[] => [draft.photo, ...draft.projects.map((project) => project.picture)].filter((picture) => picture !== null);

async function dropPicture(id: string) {
  memory.delete(id);
  await run("readwrite", (store) => store.delete(id));
}

/** A new draft takes the place of the old one, so the pictures of the old one go. */
export async function dropOtherPictures(draft: Draft) {
  const wanted = new Set<IDBValidKey>(picturesIn(draft).map((picture) => picture.id));
  const known = (await run("readonly", (store) => store.getAllKeys())) ?? [];
  for (const id of known) if (!wanted.has(id)) await dropPicture(String(id));
}

export async function dropAllPictures() {
  memory.clear();
  await run("readwrite", (store) => store.clear());
}
