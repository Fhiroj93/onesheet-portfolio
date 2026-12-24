import { pictureBlob } from "../draft/pictures";
import type { Draft } from "../draft/types";
import { filesOf, oneFile, siteName, zipOf, type Sources } from "./bundle";
import { sharePicture } from "./share";

/** Builds the files in this browser and hands them over as a download. */

const sources: Sources = {
  async font(file) {
    const answer = await fetch(`/fonts/${file}`);
    if (!answer.ok) throw new Error(`The typeface ${file} did not load.`);
    return new Uint8Array(await answer.arrayBuffer());
  },
  async picture(id) {
    const blob = await pictureBlob(id);
    return blob && { data: new Uint8Array(await blob.arrayBuffer()), type: blob.type.split(";")[0] };
  },
  share: sharePicture,
};

export function handOver(file: Blob, name: string) {
  const url = URL.createObjectURL(file);
  const link = document.createElement("a");
  link.href = url;
  link.download = name;
  link.click();
  // Some browsers start the download a moment later.
  setTimeout(() => URL.revokeObjectURL(url), 30_000);
}

export async function downloadSite(draft: Draft, kind: "zip" | "html"): Promise<{ name: string; count: number }> {
  const result = await filesOf(draft, sources, new Date());
  const name = `${siteName(result.page.view)}.${kind}`;
  handOver(kind === "zip" ? await zipOf(result.files) : new Blob([oneFile(result)], { type: "text/html" }), name);
  return { name, count: kind === "zip" ? result.files.length : 1 };
}
