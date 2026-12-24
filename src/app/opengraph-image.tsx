import { readFileSync } from "node:fs";
import { join } from "node:path";
import { ImageResponse } from "next/og";

export const alt = "A printed sheet with the words “Your name” above the hinge of a press, and the same words upside down in wood type below it.";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

// Read when the file loads, so that the picture is made once during the build and not for every visitor.
const rozha = readFileSync(join(process.cwd(), "src/app/fonts/rozha-one-poster.ttf"));

const NAME = "Your name";
const NAME_SIZE = 196;

/** The first screen of the site: sheet, hinge, type. */
export default function OpengraphImage() {
  return new ImageResponse(
    <div style={{ display: "flex", flexDirection: "column", alignItems: "center", width: "100%", height: "100%", background: "#c9b8ff", fontFamily: "Rozha", color: "#1f1030" }}>
      <div style={{ display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "flex-end", width: 1088, height: 344, marginTop: 36, paddingBottom: 20, background: "#ffffff" }}>
        <div style={{ display: "flex", fontSize: NAME_SIZE, lineHeight: 1, color: "#ff5233", textShadow: "5px 6px 0 #d3c5ff" }}>{NAME}</div>
        <div style={{ display: "flex", fontSize: 43, marginTop: 14 }}>A portfolio website you own, in about ten minutes.</div>
      </div>
      <div style={{ display: "flex", alignItems: "center", width: "100%", height: 54, padding: "0 56px", background: "#ff5233", fontSize: 32 }}>Onesheet</div>
      <div style={{ display: "flex", justifyContent: "center", width: "100%", height: 196, background: "#1a0d29" }}>
        <div style={{ display: "flex", height: 156, marginTop: 20, color: "#ff5233", fontSize: NAME_SIZE, lineHeight: 1, transform: "scale(1, -1)" }}>
          {[...NAME].map((letter, index) => (
            <div key={index} style={{ display: "flex", width: letter === " " ? 48 : undefined, height: 156, marginRight: 3, background: letter === " " ? "#4b3570" : "#bdabf6" }}>
              {/* Puts the letter in the middle of its block. */}
              <span style={{ marginTop: -23 }}>{letter}</span>
            </div>
          ))}
        </div>
      </div>
    </div>,
    { ...size, fonts: [{ name: "Rozha", data: rozha, weight: 400 }] },
  );
}
