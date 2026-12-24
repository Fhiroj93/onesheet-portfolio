import { DocumentError } from "../documents/read-document";
import type { FromResume } from "./from-resume";

/** Opens a résumé and explains in plain words what went wrong when that does not work. The heavy readers load on demand. */

class ScanError extends Error {}
class TooShortError extends Error {}

export async function openResume(file: File): Promise<FromResume> {
  const [{ readDocument }, { draftFromResume }] = await Promise.all([import("../documents/read-document"), import("./from-resume")]);
  const document = await readDocument(file);
  if (!document.signals.hasTextLayer) throw new ScanError();
  if (document.text.split(/\s+/).length < 8) throw new TooShortError();
  return draftFromResume(document, new Date());
}

export function explainFile(error: unknown, name: string): string {
  if (error instanceof ScanError) return "This PDF is a photo of a page, so there is no text in it to read. Open the original in Word or Google Docs and save it as a PDF again.";
  if (error instanceof TooShortError) return "There are only a few words in this file. Try the whole résumé, or start with your name.";
  if (error instanceof DocumentError) {
    if (error.kind !== "unsupported") return error.message;
    return /\.doc$/i.test(name) ? "This is an old Word file. Open it in Word or Google Docs, save it as .docx or PDF, and try that one." : "I can read PDF, Word (.docx) and plain text. If it is a photo or a design, export it as a PDF first.";
  }
  return "Something went wrong while opening the file. Try again, or start with your name.";
}
