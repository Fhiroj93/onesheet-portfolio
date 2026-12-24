import { emptyDraft, entry } from "./empty";
import type { Draft, PictureRef } from "./types";

/**
 * An invented person. "Namuna" is the Hindi word for "sample". The companies and numbers do not exist.
 * The pictures are drawings in public/sample.
 */

const picture = (id: string, alt: string): PictureRef => ({ id, width: 1200, height: 800, alt });

export const SAMPLE_PICTURES: Record<string, string> = {
  "sample-bus": "/sample/next-bus.svg",
  "sample-kolam": "/sample/kolam.svg",
  "sample-tank": "/sample/water-watch.svg",
};

export function sampleDraft(): Draft {
  return {
    ...emptyDraft(),
    isSample: true,
    name: "Asha Namuna",
    role: "Software engineer in training",
    place: "Visakhapatnam, India",
    intro: "I build small, useful things for the places I live in: buses, hostels and a very busy library.",
    about:
      "I am in my last year of computer science. I started to write code when our hostel ran out of water three times in one week and nobody knew why. A sensor, a phone number and forty lines of Python fixed it.\n\nSince then I look for problems I can see from my window. I like the part where a stranger uses the thing and does not ask me how it works.",
    projects: [
      entry("projects", {
        title: "Next Bus",
        summary: "A live map of the campus buses. The drivers share their position from an old phone on the dashboard, and the page works on a slow connection.",
        result: "300 students used it in the first month.",
        tags: "TypeScript, React, Node.js, PostgreSQL",
        link: "https://example.com/next-bus",
        code: "https://example.com/code/next-bus",
        date: "2026",
        picture: picture("sample-bus", "A map with four bus routes that meet at the main gate"),
      }),
      entry("projects", {
        title: "Kolam Maker",
        summary: "Draws kolam patterns from a grid of dots. My grandmother drew them on the floor every morning, so I asked her for the rules and turned them into code.",
        result: "She approved 41 of the first 50 patterns.",
        tags: "TypeScript, Canvas, Mathematics",
        link: "https://example.com/kolam",
        code: "",
        date: "2025",
        picture: picture("sample-kolam", "A kolam: one long line that loops around a grid of dots"),
      }),
      entry("projects", {
        title: "Water Watch",
        summary: "A sensor in the hostel tank that sends a message to the caretaker before the water runs out.",
        result: "No dry morning since August 2024.",
        tags: "Python, Arduino, SQLite",
        link: "",
        code: "https://example.com/code/water-watch",
        date: "2024",
        picture: picture("sample-tank", "A chart of the water level that rises and falls over one week"),
      }),
      entry("projects", {
        title: "Quiet Seat",
        summary: "Counts free seats in the library from the wifi load of each floor. No cameras and no names.",
        result: "Right within five seats on most days.",
        tags: "Python, pandas, scikit-learn",
        link: "",
        code: "https://example.com/code/quiet-seat",
        date: "2024",
      }),
    ],
    work: [
      entry("work", {
        role: "Software intern",
        company: "Lotus Lane Software",
        place: "Hyderabad",
        dates: "May 2026 – Jul 2026",
        points: "Rebuilt the booking form so that it works with a keyboard and on old phones\nWrote 60 tests for a part of the code that everyone was afraid to touch",
      }),
      entry("work", {
        role: "Teaching assistant, data structures",
        company: "Bayview College of Engineering",
        place: "Visakhapatnam",
        dates: "Aug 2025 – Present",
        points: "Help 45 second-year students in the weekly lab\nWrote a set of small puzzles that replaced the old printed sheet",
      }),
    ],
    skills: [
      entry("skills", { name: "Every day", items: "Python, TypeScript, React, Git" }),
      entry("skills", { name: "Often", items: "PostgreSQL, Node.js, pandas, Linux" }),
      entry("skills", { name: "Learning now", items: "Rust, Map design" }),
    ],
    education: [
      entry("education", { degree: "B.Tech in Computer Science", school: "Bayview College of Engineering", dates: "2023 – 2027", note: "CGPA 8.7 / 10" }),
      entry("education", { degree: "Intermediate (Maths, Physics, Chemistry)", school: "Seaside Junior College", dates: "2021 – 2023", note: "" }),
    ],
    awards: [
      entry("awards", { title: "First prize, Bayview Hack Day", note: "for Next Bus, with a team of three", date: "2026" }),
      entry("awards", { title: "Python for Data Analysis", note: "online course, 40 hours", date: "2025" }),
    ],
    writing: [entry("writing", { title: "What my grandmother taught me about loops", link: "https://example.com/loops", note: "An essay about kolam and code" })],
    email: "asha@example.com",
    links: [
      entry("links", { label: "GitHub", url: "https://example.com/github" }),
      entry("links", { label: "LinkedIn", url: "https://example.com/linkedin" }),
    ],
  };
}
