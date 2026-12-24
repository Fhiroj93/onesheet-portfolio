import { VERB_GROUPS } from "./data/verbs";
import { ROLE_WORDS } from "./words";

/** Tells a line that says what someone did from a line that is a title. */

type VerbForm = "base" | "past" | "ing" | "third";

/** Applies an ending to the first word, so "set up" gives "setting up". */
function onFirstWord(base: string, change: (word: string) => string): string {
  const [first, ...rest] = base.split(" ");
  return [change(first), ...rest].join(" ");
}

function addEd(word: string): string {
  if (word.endsWith("e")) return `${word}d`;
  if (/[^aeiou]y$/.test(word)) return `${word.slice(0, -1)}ied`;
  return `${word}ed`;
}

function addIng(word: string): string {
  if (/ie$/.test(word)) return `${word.slice(0, -2)}ying`;
  if (/[^eoy]e$/.test(word)) return `${word.slice(0, -1)}ing`;
  // Short verbs double the last letter: cut, run, set, get, put, win, split.
  if (/^(?:out|up|re)?(?:cut|run|set|get|put|win|hit|bid|split|let|shut|swim|begin)$/.test(word)) return `${word}${word.at(-1)}ing`;
  return `${word}ing`;
}

function addS(word: string): string {
  if (/(?:s|x|z|ch|sh|o)$/.test(word)) return `${word}es`;
  return /[^aeiou]y$/.test(word) ? `${word.slice(0, -1)}ies` : `${word}s`;
}

const FORMS = new Map<string, Set<VerbForm>>();

function register(word: string, form: VerbForm) {
  const forms = FORMS.get(word) ?? new Set<VerbForm>();
  FORMS.set(word, forms.add(form));
}

for (const entry of Object.values(VERB_GROUPS).flatMap((list) => list.split(",")).map((item) => item.trim())) {
  const [raw, past, participle] = entry.split("/");
  const base = raw.replace(/[*^]$/, "");
  const doubled = /[*^]$/.test(raw) ? base + base.at(-1) : null;
  register(base, "base");
  register(onFirstWord(base, addS), "third");
  register(past ?? (doubled ? `${doubled}ed` : onFirstWord(base, addEd)), "past");
  if (participle) register(participle, "past");
  register(doubled ? `${doubled}ing` : onFirstWord(base, addIng), "ing");
  if (raw.endsWith("^")) {
    register(addEd(base), "past");
    register(addIng(base), "ing");
  }
}

/** Words that start a line as a noun just as often as a verb: "Report generation", "Marketing campaigns", "Open source". */
const OFTEN_NOUNS = new Set(
  "accounting advertising audit banking billing blog book brand branding budget campaign card chart coaching code consulting contact control cook counselling counseling design draft editing engineer engineering file film forecast fund guide hiring host invoice label lead learning lift link list log machine manufacturing map mark market marketing measure model network nursing open order pack paint partner patrol pilot plan planning price pricing process processing program programming project range rank record report reporting research review sample schedule scheduling search service share source sponsor stock store study support survey target teaching test testing trade trading training transport travel treat trim welding work".split(" "),
);
/** After one of those, only a word like "the" or a number shows that it is a verb. */
const AFTER_VERB = /^(?:of|the|a|an|and|&|all|our|new|their|its|up|daily|weekly|monthly|customers?|clients?|patients?|students?|staff|\d)\b/i;

/** The first word of a line, or the first two for verbs such as "set up". */
function firstVerb(text: string): { word: string; forms: Set<VerbForm>; end: number } | undefined {
  const match = text.match(/^(?:successfully\s+|also\s+|independently\s+|personally\s+|effectively\s+|efficiently\s+|actively\s+|proactively\s+)?([A-Za-z-]+)(\s+up\b)?/i);
  if (!match) return undefined;
  const start = match[0].length - match[1].length - (match[2]?.length ?? 0);
  for (const word of match[2] ? [`${match[1]} up`, match[1]] : [match[1]]) {
    const forms = FORMS.get(word.toLowerCase());
    if (forms) return { word, forms, end: start + word.length };
  }
  return undefined;
}

/** True for lines that say what someone did: "Sold food products", "We increased sales", "I handle a team". */
export function isActionLine(text: string): boolean {
  if (/^(?:I|we)(?:'ve| have| had| am| was| were)?\s/i.test(text)) return true;
  if (/^(?:responsible|worked|involved|in charge|responsibilities|duties)\b/i.test(text)) return true;
  const words = text.split(/\s+/).length;
  const verb = firstVerb(text);
  if (!verb || words < 3) return Boolean(verb && /\.$/.test(text));
  const next = text.slice(verb.end).trimStart();
  if (OFTEN_NOUNS.has(verb.word.toLowerCase()) && !AFTER_VERB.test(next)) return false;
  // A base form such as "Design" or "Support" can also start a job title: "Support Engineer".
  return verb.forms.has("past") || verb.forms.has("ing") || (words > 5 && !ROLE_WORDS.test(next.split(/\s+/)[0]));
}
