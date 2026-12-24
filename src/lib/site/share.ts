import { setName, type NameSetting } from "../press/setting";
import type { Draft } from "../draft/types";
import { coloursOf, DESIGNS } from "./designs";
import type { SiteView } from "./view";

/** Draws the picture that people see when somebody shares the link: the name, the way the chosen design sets it. */

const [WIDTH, HEIGHT] = [1200, 630];

async function loadFaces(draft: Draft) {
  await Promise.all(
    DESIGNS[draft.design.template].faces.map(async ({ file, family, weight }) => {
      try {
        const face = new FontFace(family, `url("/fonts/${file}")`, { weight });
        document.fonts.add(await face.load());
      } catch {
        // The picture is then drawn with a typeface of this device.
      }
    }),
  );
}

export async function drawShare(draft: Draft, view: SiteView): Promise<HTMLCanvasElement> {
  await loadFaces(draft);
  const canvas = document.createElement("canvas");
  canvas.width = WIDTH;
  canvas.height = HEIGHT;
  const pen = canvas.getContext("2d");
  if (!pen) return canvas;
  const { template, mode } = draft.design;
  const colour = (name: string) => coloursOf(draft.design).values[name]?.[mode === "dark" ? 1 : 0] ?? "#000000";
  const [display, text] = {
    broadsheet: ['700 SIZE "Libre Caslon Condensed", Georgia, serif', '400 SIZE "Libre Caslon Condensed", Georgia, serif'],
    timetable: ['800 SIZE Archivo, Arial, sans-serif', '700 SIZE Archivo, Arial, sans-serif'],
    ledger: ['800 SIZE "Sofia Sans Extra Condensed", "Arial Narrow", sans-serif', '700 SIZE "Sofia Sans Semi Condensed", "Arial Narrow", sans-serif'],
    flyer: ['400 SIZE "Gasoek One", "Arial Black", sans-serif', '800 SIZE Gabarito, sans-serif'],
  }[template];
  const font = (face: string, size: number) => face.replace("SIZE", `${size}px`);
  const measure = (value: string) => {
    pen.font = font(display, 100);
    const size = pen.measureText(value);
    return { width: size.width / 100, ascent: size.actualBoundingBoxAscent / 100, descent: size.actualBoundingBoxDescent / 100 };
  };

  pen.fillStyle = colour("paper");
  pen.fillRect(0, 0, WIDTH, HEIGHT);
  const isCut = template === "flyer";
  const box = { x: template === "ledger" ? 96 : 56, y: template === "timetable" ? 56 : 116, width: template === "ledger" ? 1008 : 1088, height: template === "timetable" ? 400 : 360 };
  const setting: NameSetting = setName(view.name, isCut ? { width: box.width * 0.86, height: box.height * 0.8 } : box, measure);

  if (template === "ledger") {
    for (let row = 0; row * 56 < HEIGHT; row++) {
      pen.fillStyle = colour(row % 2 ? "band" : "paper");
      pen.fillRect(0, row * 56, WIDTH, 56);
      pen.fillStyle = colour("desk");
      for (const x of [28, WIDTH - 28]) {
        pen.beginPath();
        pen.arc(x, row * 56 + 28, 9, 0, Math.PI * 2);
        pen.fill();
      }
    }
  }
  pen.fillStyle = colour("ink");
  if (template === "broadsheet") {
    pen.fillRect(56, 62, 1088, 9);
    pen.fillRect(56, 76, 1088, 2);
    pen.fillRect(56, 520, 1088, 2);
  }
  if (template === "timetable") pen.fillRect(56, 494, 1088, 14);

  const free = Math.max(0, box.height - setting.height);
  let y = box.y + (template === "timetable" ? free : free / 2);
  let count = 0;
  for (const line of setting.lines) {
    const shoulder = line.size * 0.045;
    y += shoulder + line.ascent;
    const isCentred = template === "broadsheet" || isCut;
    const left = isCentred ? (WIDTH - line.width * (isCut ? 1.14 : 1)) / 2 : box.x;
    line.blocks.forEach((block, index) => {
      pen.font = font(display, line.size);
      const spread = isCut ? 1.14 : 1;
      const x = left + block.x * spread + (block.width * (spread - 1)) / 2;
      if (!isCut) return pen.fillText(block.text, x, y);
      if (!block.text.trim()) return;
      const [piece, letter] = [["a", "black"], ["b", "black"], ["a", "black"], ["c", "on"], ["black", "a"]][count++ % 5];
      pen.save();
      pen.translate(x + block.width / 2, y - line.ascent / 2);
      pen.rotate((index % 2 ? 1 : -1) * 0.035);
      const [wide, tall] = [block.width / 2 + line.size * 0.06, (line.ascent + line.descent) / 2 + line.size * 0.08];
      pen.fillStyle = colour(piece);
      pen.beginPath();
      pen.moveTo(-wide, -tall + 5);
      pen.lineTo(wide - 3, -tall);
      pen.lineTo(wide, tall - 4);
      pen.lineTo(-wide + 4, tall);
      pen.fill();
      pen.fillStyle = colour(letter);
      pen.fillText(block.text, -block.width / 2, line.ascent / 2);
      pen.restore();
    });
    y += line.descent + shoulder + setting.gap;
  }

  const below = view.role || view.email?.text || "";
  let size = 44;
  do pen.font = font(text, size--);
  while (pen.measureText(below).width > box.width && size > 20);
  pen.fillStyle = colour("ink");
  pen.textAlign = template === "broadsheet" || isCut ? "center" : "left";
  pen.fillText(below, template === "broadsheet" || isCut ? WIDTH / 2 : box.x, 572);
  return canvas;
}

export async function sharePicture(draft: Draft, view: SiteView): Promise<Uint8Array | null> {
  const canvas = await drawShare(draft, view);
  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/png"));
  return blob && new Uint8Array(await blob.arrayBuffer());
}
