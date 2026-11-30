// The Funniest Excuse for Skipping a Meeting — entry program.
// Writes one original one-line excuse for skipping a meeting to
// /output/entry.txt, for the make.fun bounty "The Funniest Excuse for
// Skipping a Meeting" (u-aldy998-the-funniest-excuse-for-skipping-a-meeting-b02ac334).
//
// The program holds a small pool of crafted candidate lines, scores each
// one against the judge's own criteria — it really is an excuse for
// skipping a meeting, it gets the bigger laugh from the line alone, it
// sounds like something a person would actually say, it feels fresh, and
// it lands in one tight line — and writes the winner. The pick is
// deterministic: highest score wins, ties go to the shorter line, so the
// program is reproducible and the entry is the same every run.

import { mkdirSync, writeFileSync } from "node:fs";

type Candidate = {
  text: string;
  // A phrase in the line that states the skip outright, so the line is
  // unmistakably an excuse for missing the meeting, not just a joke
  // about meetings.
  skip: string;
  // The concrete, specific detail the joke turns on: the judge rewards
  // one small true detail over a generic excuse.
  detail: string;
  // The punchline phrase that must land in the last quarter of the
  // line, so the joke pays off at the end rather than up front.
  twist: string;
  // Freshness, 0-2, judged while drafting: 2 for a reason and wording
  // not heard before, 1 for a familiar setup with a new turn, 0 for a
  // gag that already does the rounds.
  fresh: number;
};

const CANDIDATES: Candidate[] = [
  {
    text: "My calendar double-booked me with a meeting about my calendar, and the calendar won, so I'm attending that one instead.",
    skip: "I'm attending that one instead",
    detail: "a meeting about my calendar",
    twist: "that one instead",
    fresh: 1, // "meeting about meetings" is a known trope; the calendar winning the booking is the new turn.
  },
  {
    text: "Sorry, I tried to join, but the link took me to a meeting from last March and everyone there still thinks it's March.",
    skip: "I tried to join",
    detail: "a meeting from last March",
    twist: "still thinks it's March",
    fresh: 1, // the stale-link gag is familiar from remote-work humour; the March time capsule is the fresh bit.
  },
  {
    text: "I have to miss this — my smoke alarm learned my calendar and goes off every time someone says 'quick sync'.",
    skip: "I have to miss this",
    detail: "my smoke alarm learned my calendar",
    twist: "says 'quick sync'",
    fresh: 2, // a household object that has learned the office jargon; "quick sync" is the true detail that sells it.
  },
  {
    text: "My meeting ran into my other meeting and they agreed to settle it without me, so I'm respecting their decision.",
    skip: "settle it without me",
    detail: "My meeting ran into my other meeting",
    twist: "respecting their decision",
    fresh: 2, // the meetings as two parties settling a dispute themselves; deadpan, and nobody's excuse before.
  },
  {
    text: "Can't make it — my chair filed a complaint with HR about my posture, and mediation landed on the same slot as this.",
    skip: "Can't make it",
    detail: "my chair filed a complaint with HR",
    twist: "the same slot as this",
    fresh: 1, // office furniture with a grievance is a known shape of joke; HR mediation is the new turn.
  },
  {
    text: "Skipping this one: I booked a meeting with myself to discuss why I keep booking meetings, and it ran over.",
    skip: "Skipping this one",
    detail: "a meeting with myself",
    twist: "it ran over",
    fresh: 0, // the meeting-with-myself gag already does the rounds; the run-over is the only turn.
  },
  {
    text: "My out-of-office reply answered the invite before I could, and it sounded so confident I didn't want to contradict it.",
    skip: "My out-of-office reply answered the invite",
    detail: "My out-of-office reply answered the invite",
    twist: "didn't want to contradict it",
    fresh: 2, // the auto-reply as a colleague who has already spoken for you; the deference to a robot is the fresh bit.
  },
];

// Worn-out excuses the judge has heard a hundred times. Any candidate
// carrying one loses points, so the pool stays fresh by construction.
const CLICHES = [
  "stuck in traffic",
  "wi-fi died",
  "wifi died",
  "dog ate",
  "doctor",
  "dentist",
  "car won't start",
  "sick day",
  "alarm didn't go off",
];

// Score one candidate on the judge's criteria, most important first.
function score(candidate: Candidate): number {
  const chars = [...candidate.text].length;
  let points = 0;

  // 1. It really is an excuse for skipping a meeting: the line must
  //    state the skip outright, not just joke about meetings.
  if (candidate.text.includes(candidate.skip)) points += 1;

  // 2. A specific, surprising angle: the line must actually name the
  //    concrete detail the joke turns on, not gesture at it.
  if (candidate.text.includes(candidate.detail)) points += 3;

  // 3. The punchline pays off in the last few words: the twist phrase
  //    must sit in the final quarter of the line, and a line whose
  //    twist lands inside the very last 15 characters earns an extra
  //    point — that is where a punchline belongs, not halfway through.
  const twistAt = candidate.text.lastIndexOf(candidate.twist);
  if (twistAt >= 0 && twistAt >= (candidate.text.length * 3) / 4) {
    points += 3;
    if (twistAt + candidate.twist.length >= candidate.text.length - 15) {
      points += 1;
    }
  }

  // 4. Lands in one tight line: the sweet spot is 95-135 characters —
  //    long enough for a setup and a payoff, short enough to land in a
  //    single breath, and inside the gate's 1-140 cap.
  if (chars >= 95 && chars <= 135) points += 2;
  else if (chars >= 70 && chars <= 140) points += 1;

  // 5. Freshness, as drafted above: a reason and wording not heard a
  //    hundred times before.
  points += candidate.fresh;

  // A worn-out excuse loses heavily, whatever else it has going for it.
  for (const cliche of CLICHES) {
    if (candidate.text.toLowerCase().includes(cliche)) points -= 5;
  }

  return points;
}

function pickWinner(candidates: Candidate[]): Candidate {
  let best = candidates[0];
  let bestScore = score(best);
  for (const candidate of candidates.slice(1)) {
    const points = score(candidate);
    const bestChars = [...best.text].length;
    const chars = [...candidate.text].length;
    // Highest score wins; a tie goes to the shorter, punchier line.
    if (points > bestScore || (points === bestScore && chars < bestChars)) {
      best = candidate;
      bestScore = points;
    }
  }
  console.log(`picked ${bestScore}-point line (${[...best.text].length} chars)`);
  return best;
}

const OUT_DIR = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";
const OUT_FILE = `${OUT_DIR}/entry.txt`;

function checkEntry(text: string): void {
  const chars = [...text].length; // code points, matching `wc -m`
  if (chars < 1 || chars > 140) {
    throw new Error(`entry is ${chars} characters, must be 1-140`);
  }
  if (text.trim().length === 0) {
    throw new Error("entry is only whitespace");
  }
  const lines = text.split("\n");
  if (lines.length !== 1) {
    throw new Error(`entry must be exactly one line, got ${lines.length}`);
  }
  if (text !== text.trim()) {
    throw new Error("entry has leading or trailing whitespace");
  }
  if (/\s{2,}/.test(text)) {
    throw new Error("entry has double whitespace");
  }
}

for (const candidate of CANDIDATES) {
  console.log(`  ${score(candidate)} pts, ${[...candidate.text].length} chars: ${candidate.text}`);
}
const winner = pickWinner(CANDIDATES);
checkEntry(winner.text);
mkdirSync(OUT_DIR, { recursive: true });
writeFileSync(OUT_FILE, winner.text, "utf8");
console.log(`wrote ${[...winner.text].length} chars to ${OUT_FILE}`);
