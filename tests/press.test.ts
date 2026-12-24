import { describe, expect, it } from "vitest";
import { Forme, keptLetters } from "@/lib/press/blocks";
import { closing, flapping, lying, peeling, stripsOf } from "@/lib/press/paper";
import { piecesOf, setName, type Measure } from "@/lib/press/setting";

/** A pretend typeface: every letter is half as wide as it is tall. */
const measure: Measure = (text) => ({ width: [...text].length * 0.5, ascent: 0.7, descent: /[gjpqy]/.test(text) ? 0.2 : 0 });
const wide = { width: 1300, height: 230 };
const phone = { width: 330, height: 240 };

describe("setting a name in type", () => {
  it("fills the width with one line on a wide screen and breaks it on a phone", () => {
    expect(setName("Asha Rao", wide, measure).lines.map((line) => line.text)).toEqual(["Asha Rao"]);
    expect(setName("Asha Rao", phone, measure).lines.map((line) => line.text)).toEqual(["Asha", "Rao"]);
  });

  it("never leaves the space it was given", () => {
    const names = ["Li", "Asha Rao", "Venkata Naga Sai Krishna Chaitanya Subrahmanyam", "Wolfeschlegelsteinhausenbergerdorff", "A B C D E F G H I J K L", "आशा राव", "محمد عبد الله", "<script>alert(1)</script>"];
    for (const name of names) {
      for (const box of [wide, phone]) {
        const setting = setName(name, box, measure);
        expect(setting.width, name).toBeLessThanOrEqual(box.width + 1);
        expect(setting.height, name).toBeLessThanOrEqual(box.height + 8);
        expect(setting.lines.map((line) => line.text).join(" ")).toBe(name);
        for (const line of setting.lines) expect(line.blocks.map((block) => block.text).join("")).toBe(line.text);
      }
    }
  });

  it("copes with no name at all", () => {
    expect(setName("   ", wide, measure).lines).toEqual([]);
  });

  it("keeps signs that belong together on one block", () => {
    expect(piecesOf("Zoë")).toEqual(["Z", "o", "ë"]);
    expect(piecesOf("क्षमा")).toEqual(["क्ष", "मा"]);
    expect(piecesOf("محمد علي")).toEqual(["محمد", " ", "علي"]);
  });

  it("reads right to left when the name does", () => {
    const [line] = setName("محمد علي", { width: 1300, height: 100 }, measure).lines;
    expect(line.blocks[0].x).toBeGreaterThan(line.blocks[2].x);
  });
});

describe("the blocks", () => {
  const settle = (forme: Forme) => {
    let steps = 0;
    while (forme.step(16) && steps < 600) steps++;
    return steps;
  };

  it("only moves the letters that changed", () => {
    expect([...keptLetters([..."Asha"], [..."Asha"])].length).toBe(4);
    expect([...keptLetters([..."Asha"], [..."Usha"])]).toEqual([[1, 1], [2, 2], [3, 3]]);
    expect([...keptLetters([], [..."A"])]).toEqual([]);
  });

  it("come to rest exactly where they belong, and then sleep", () => {
    const forme = new Forme();
    forme.arrange(setName("Asha Rao", wide, measure), 80, 400, false);
    expect(settle(forme)).toBeLessThan(180);
    for (const block of forme.blocks) expect([block.x, block.y, block.turn]).toEqual([block.homeX, block.homeY, 0]);
    expect(forme.step(16)).toBe(false);
  });

  it("swap one block when one letter changes, and drop the old one", () => {
    const forme = new Forme();
    forme.arrange(setName("Asha", wide, measure), 80, 400, true);
    const before = forme.blocks.map((block) => block.id);
    forme.arrange(setName("Usha", wide, measure), 80, 400, false);
    expect(forme.blocks.filter((block) => block.state === "leaving").map((block) => block.text)).toEqual(["A"]);
    settle(forme);
    expect(forme.blocks.map((block) => block.text).join("")).toBe("Usha");
    expect(forme.blocks.slice(1).map((block) => block.id)).toEqual(before.slice(1));
  });

  it("jump when poked and find their way back", () => {
    const forme = new Forme();
    forme.arrange(setName("Asha", wide, measure), 80, 400, true);
    const [first] = forme.blocks;
    expect(forme.poke(first.x, first.y)).toBe(true);
    expect(forme.poke(9999, 0)).toBe(false);
    settle(forme);
    expect(first.y).toBe(first.homeY);
  });
});

describe("the paper", () => {
  const sheet = { inner: 40, length: 340, eye: 1500 };

  it("lies flat as one strip above the hinge", () => {
    const { strips } = stripsOf(lying, sheet);
    expect(strips).toHaveLength(1);
    expect(strips[0]).toMatchObject({ isFront: true, zoom: 1 });
    expect(strips[0].top).toBeCloseTo(-380);
    expect(strips[0].height).toBeCloseTo(340);
  });

  it("ends face down exactly on the type", () => {
    for (const pose of [closing(1), peeling(0)]) {
      const { strips } = stripsOf(pose, sheet);
      expect(strips.every((strip) => !strip.isFront)).toBe(true);
      expect(strips[0].top).toBeCloseTo(40, 0);
      expect(strips.reduce((sum, strip) => sum + strip.height, 0)).toBeCloseTo(340, 0);
    }
  });

  it("is never pushed through the table and never torn", () => {
    for (const make of [closing, peeling, flapping]) {
      for (let time = 0; time <= 1; time += 0.05) {
        const { strips, highest } = stripsOf(make(time), sheet);
        expect(highest).toBeLessThan(400);
        expect(strips[0].from).toBe(0);
        expect(strips.at(-1)?.to).toBeCloseTo(1);
        strips.slice(1).forEach((strip, index) => expect(strip.from).toBeCloseTo(strips[index].to));
      }
    }
  });

  it("shows the print again when it is peeled off", () => {
    const { strips } = stripsOf(peeling(0.5), sheet);
    expect(strips.some((strip) => strip.isFront)).toBe(true);
    expect(strips.some((strip) => !strip.isFront)).toBe(true);
    const done = stripsOf(peeling(1), sheet).strips;
    expect(done.reduce((sum, strip) => sum + (strip.isFront ? strip.height : 0), 0)).toBeGreaterThan(335);
  });
});
