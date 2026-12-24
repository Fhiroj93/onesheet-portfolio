/** The inks, papers and woods of the press. Only lilac, tomato and ink, in lighter and darker shades. */
export interface Tone {
  name: "light" | "dark";
  paper: string;
  /** The big letters on the sheet. */
  print: string;
  /** The same ink where it is squeezed out at the edge of a letter. */
  printEdge: string;
  /** The small line on the sheet. */
  text: string;
  /** An older colour under the big letters, printed a little beside them. */
  under: string;
  bed: string;
  furniture: string[];
  furnitureLight: string;
  furnitureDark: string;
  wood: string;
  woodLight: string;
  woodDark: string;
  woodGrain: string;
  /** The raised letter before and after the roller. */
  face: string;
  side: string;
  ink: string;
  inkLight: string;
  inkDeep: string;
  /** How much ink stays on the type after a print, 0 to 1. */
  residue: number;
  metal: string;
  metalLight: string;
  /** For shadows, as "r, g, b". */
  shadow: string;
}

export const LIGHT: Tone = {
  name: "light",
  paper: "#ffffff",
  print: "#ff5233",
  printEdge: "#e23c1d",
  text: "#1f1030",
  under: "#c9b8ff",
  bed: "#1a0d29",
  furniture: ["#2a1842", "#2f1b4a", "#27163d", "#342051", "#2c1946"],
  furnitureLight: "#553d80",
  furnitureDark: "#150a22",
  wood: "#bdabf6",
  woodLight: "#e0d6ff",
  woodDark: "#8a74d2",
  woodGrain: "#a48fe8",
  face: "#ebe4ff",
  side: "#6d57b8",
  ink: "#ff5233",
  inkLight: "#ff8c76",
  inkDeep: "#c5361a",
  residue: 0.8,
  metal: "#5b4588",
  metalLight: "#a28fdc",
  shadow: "31, 16, 48",
};

export const DARK: Tone = {
  name: "dark",
  paper: "#ff5233",
  print: "#1f1030",
  printEdge: "#12071e",
  text: "#1f1030",
  under: "#ff7f67",
  bed: "#12071d",
  furniture: ["#1d0f2e", "#231337", "#190c28", "#2a1841", "#201133"],
  furnitureLight: "#392354",
  furnitureDark: "#0d0516",
  wood: "#7f69c6",
  woodLight: "#ab99ec",
  woodDark: "#4d3a86",
  woodGrain: "#6d57b4",
  face: "#c9b8ff",
  side: "#36266a",
  ink: "#1f1030",
  inkLight: "#5a4287",
  inkDeep: "#0d0516",
  residue: 0.86,
  metal: "#4b3773",
  metalLight: "#8f7bcb",
  shadow: "8, 2, 14",
};
