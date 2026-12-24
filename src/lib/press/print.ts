import type { NameSetting } from "./setting";
import { SHOULDER } from "./setting";
import { fontFor, surface, type Surface } from "./surface";
import type { Tone } from "./tones";

/** Draws the printed sheet. Every print is a little different: pressure, dry spots and the angle change. */

export interface SheetText {
  name: NameSetting;
  /** Distance from the lower edge of the sheet to the last line of the name. */
  nameNear: number;
  slogan: { lines: string[]; size: number; near: number; leading: number };
}

function paper(width: number, height: number, scale: number, colour: string): Surface {
  const sheet = surface(width, height, scale);
  sheet.pen.fillStyle = colour;
  sheet.pen.fillRect(0, 0, width, height);
  return sheet;
}

export const blankSheet = (width: number, height: number, scale: number, tone: Tone) => paper(width, height, scale, tone.paper);

export function printSheet(width: number, height: number, scale: number, tone: Tone, text: SheetText, grain: HTMLCanvasElement, random: () => number): Surface {
  const sheet = paper(width, height, scale, tone.paper);
  const letters = (colour: string, moveX: number, moveY: number, edge?: string) => {
    const layer = surface(width, height, scale);
    const { pen } = layer;
    let foot = height - text.nameNear;
    pen.translate(width / 2 + moveX, moveY);
    for (let index = text.name.lines.length - 1; index >= 0; index--) {
      const line = text.name.lines[index];
      const shoulder = line.size * SHOULDER;
      foot -= line.descent + shoulder;
      for (const block of line.blocks) {
        const x = block.x - line.width / 2;
        pen.font = fontFor(block.text, line.size);
        pen.fillStyle = colour;
        pen.fillText(block.text, x, foot);
        if (edge) {
          // Ink gathers at the edge of a letter, where the wood squeezes it out.
          pen.save();
          pen.globalCompositeOperation = "source-atop";
          pen.strokeStyle = edge;
          pen.lineWidth = Math.max(1.4, line.size * 0.012);
          pen.globalAlpha = 0.75;
          pen.strokeText(block.text, x, foot);
          pen.restore();
        }
      }
      foot -= line.ascent + shoulder + text.name.gap;
    }
    // Dry spots: the grain takes ink away again.
    pen.setTransform(1, 0, 0, 1, 0, 0);
    pen.globalCompositeOperation = "destination-out";
    const pattern = pen.createPattern(grain, "repeat");
    if (pattern) {
      pen.scale(scale * 1.25, scale * 1.25);
      pen.translate(-random() * 256, -random() * 256);
      pen.fillStyle = pattern;
      pen.globalAlpha = 0.7 + random() * 0.3;
      pen.fillRect(0, 0, width + 512, height + 512);
    }
    return layer;
  };

  const { pen } = sheet;
  const size = text.name.lines[0]?.size ?? 0;
  if (size) {
    pen.save();
    // No sheet is ever laid down perfectly straight.
    pen.translate(width / 2, height / 2);
    pen.rotate((random() - 0.5) * 0.009);
    pen.translate(-width / 2, -height / 2);
    const under = letters(tone.under, size * 0.03, size * 0.034);
    pen.drawImage(under.canvas, 0, 0, width, height);
    const top = letters(tone.print, 0, 0, tone.printEdge);
    pen.drawImage(top.canvas, 0, 0, width, height);
    pen.restore();
  }

  pen.textAlign = "center";
  pen.fillStyle = tone.text;
  pen.font = fontFor("a", text.slogan.size);
  text.slogan.lines.forEach((line, index) => pen.fillText(line, width / 2, height - text.slogan.near - (text.slogan.lines.length - 1 - index) * text.slogan.leading - text.slogan.leading * 0.27));
  return sheet;
}

/** The back of the sheet, as it lies on the type: the letters press through and stand upside down. */
export function backOf(front: Surface, scale: number, tone: Tone, strength: number): Surface {
  const back = paper(front.width, front.height, scale, tone.paper);
  back.pen.fillStyle = `rgba(${tone.shadow}, 0.05)`;
  back.pen.fillRect(0, 0, front.width, front.height);
  if (!strength) return back;
  back.pen.save();
  back.pen.translate(0, front.height);
  back.pen.scale(1, -1);
  back.pen.globalAlpha = strength;
  back.pen.drawImage(front.canvas, 0, 0, front.width, front.height);
  back.pen.restore();
  return back;
}
