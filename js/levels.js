// Each page is a list of [row, column, text] on a 64 x 22 grid. Notation: see parseLevel() in engine.js.
const page = items => {
  const g = Array.from({ length: 22 }, () => Array(64).fill(' '));
  for (const [r, c, t] of items) {
    if (c + t.length > 64) throw new Error(`"${t}" runs off the page by ${c + t.length - 64}`);
    [...t].forEach((ch, i) => { if (g[r][c + i] !== ' ' && ch !== ' ') throw new Error(`"${t}" overlaps at ${r},${c + i}`); if (ch !== ' ') g[r][c + i] = ch; });
  }
  return g.map(r => r.join(''));
};
const col = (c, r0, r1, t) => Array.from({ length: r1 - r0 + 1 }, (_, i) => [r0 + i, c, t]);
const fees = n => '$'.repeat(n);

const NOT = '[ NOT ]', NOT_ = '[     ]';

export const LEVELS = [
{ title: 'Definitions', copy: 'white', acts: 1,
  note: 'Arrows walk, Space jumps, E strikes a boxed word from the agreement. Please do not strike anything.',
  map: page([
    [15, 3, '@'], [16, 2, `§1 HEREINAFTER THE SIGNATORY, I SHALL ${NOT} JUMP.`],
    [18, 24, 'any attempt to leave this page will be'],
    [20, 2, 'noted, regretted, and billed to the undersigned at our rate.'],
    [14, 54, 'in steps'], [12, 40, 'and thereafter'], [10, 54, 'upwards'], [8, 40, 'to proceed'],
    [6, 50, 'the way out'], [5, 57, '%'],
  ]) },
{ title: 'Fees', copy: 'white', acts: 1,
  note: 'All fees are clearly displayed. They are the red pointy things.',
  map: page([
    [19, 3, '@'], [20, 2, 'There is a fee for each fee, and a small fee for this fee.'],
    [18, 9, 'where'], [16, 2, '§2.1 I MAY JUMP.'], [14, 6, '§2.2 FEES SHALL BE [ FATAL ].'],
    [19, 17, fees(39)], [19, 58, '%'], [6, 40, 'fees are waived on'], [7, 40, 'days not ending in y'],
  ]) },
{ title: 'Confidentiality', copy: 'white', acts: 2,
  note: 'A stolen word can be swapped for the word in any other box. The law will read whatever it is told to read.',
  map: page([
    [19, 3, '@'], [20, 2, 'nothing to see in this part'], [20, 29, fees(21)], [20, 50, 'or this part.'],
    [18, 16, 'subject to'], [16, 2, '§3.1 FEES SHALL BE [ FATAL ].'], [14, 8, 'and also to'],
    [12, 2, '§3.2 REDACTIONS SHALL BE [ SOLID ].'], [10, 9, 'and frankly'], [8, 2, '§3.3 I MAY JUMP.'],
    ...col(53, 1, 19, '##'), [19, 60, '%'],
  ]) },
{ title: 'Double Negatives', copy: 'white', acts: 2,
  note: 'It is not the case that this page is not without a solution.',
  map: page([
    [19, 3, '@'], [20, 2, 'It is not untrue that this floor is, in no small part, words.'],
    [18, 2, `§4.1 FEES MAY ${NOT} BE FATAL.`], [18, 35, `§4.2 I MAY NOT ${NOT_} JUMP.`],
    [16, 36, 'not unlike a staircase'], [15, 44, fees(3)],
    [14, 16, 'and not, we must stress,'], [13, 26, fees(3)],
    [12, 6, 'a denial'], [10, 16, 'nor an admission of it'], [9, 32, '%'],
  ]) },
{ title: 'Force Majeure', copy: 'white', acts: 2,
  note: 'Gravity is provided as a courtesy and may be withdrawn.',
  map: page([
    [19, 3, '@'], [20, 2, `§5.1 GRAVITY SHALL ${NOT} BE REVERSED.`],
    [14, 2, 'the Client looks down on us'], [9, 18, 'what goes up'],
    [3, 2, 'kindly read:'], [3, 15, `§5.2 GRAVITY SHALL ${NOT_} BE REVERSED. Mind the`],
    [11, 44, 'must come down'], [20, 47, 'terms may settle'], [19, 60, '%'],
  ]) },
{ title: 'Right to Counsel', copy: 'canary', acts: 2,
  note: 'Our attorneys may jump. You may not. This is what the retainer is for.',
  map: page([
    [5, 3, '@'], [6, 2, 'an agreement between the COMPANY and [ I ]'],
    [8, 24, 'being of sound mind'], [11, 38, 'or neither,'],
    [14, 22, '§6.1 [ LAWYERS ] MAY JUMP.'],
    [16, 2, '§6.2 LAWYERS SHALL BE FATAL.'],
    [20, 2, 'our offices'], [20, 14, '¶are open to the public¶'], [20, 44, '¶by appointment¶'],
    [19, 22, '&'], [19, 34, '&'], [19, 50, '&'], [18, 61, 'ok'], [17, 62, '%'],
  ]) },
{ title: 'Cookie Policy', copy: 'canary', acts: 2, cookies: true, cookieDelay: 40,
  note: 'This page uses cookies. The cookies are coming up through the floor.',
  map: page([
    [19, 3, '@'], [20, 2, 'By standing here you consent to the storage of cookies.'],
    [18, 24, 'essential'], [16, 2, '§7.1 COOKIES SHALL BE [ FATAL ].'], [14, 36, 'non-essential'],
    [12, 14, '§7.2 REDACTIONS SHALL BE [ SOLID ].'],
    [18, 40, '§7.3 COOKIES SHALL RISE.'], [14, 2, '§7.4 I MAY JUMP.'],
    [6, 0, '#'.repeat(64)], [2, 58, '%'], [3, 54, 'accept.'],
  ]) },
{ title: 'Escalation', copy: 'canary', acts: 2,
  note: 'Fees cannot rise. Legal checked. The word is simply going to waste.',
  map: page([
    [19, 3, '@'], [20, 2, 'For complaints, go over our heads.'], [20, 38, '§8.2 I MAY [ JUMP ].'],
    [18, 10, '§8.1 FEES SHALL [ RISE ].'],
    [12, 0, '#'.repeat(8)], [12, 12, '#'.repeat(52)],
    [8, 16, fees(9)], [10, 28, '§8.3 FEES SHALL BE FATAL.'], [8, 30, '§8.4 REDACTIONS SHALL BE SOLID.'],
    [5, 0, '#'.repeat(55)], [5, 58, '#'.repeat(6)], [3, 56, '%'],
  ]) },
{ title: 'Termination', copy: 'canary', acts: 4,
  note: 'You may leave at any time, except by the exit.',
  map: page([
    [19, 3, '@'], [20, 2, 'The Client may end this agreement in writing, or by dying.'],
    [18, 9, 'whereas'], [16, 2, `§9.1 FEES SHALL ${NOT} BE [ FATAL ].`], [14, 18, 'moreover'],
    [12, 2, 'left blank:'], [12, 14, '[         ]'], [10, 3, '§9.2 I MAY JUMP.'],
    ...col(41, 1, 19, '$$'), [16, 45, '§9.3 THE EXIT SHALL'], [18, 45, `…${NOT_} BE LOCKED.`], [19, 61, '%'],
  ]) },
{ title: 'Indemnity', copy: 'pink', acts: 2,
  note: 'The Client shall hold our attorneys harmless. Nobody has checked the reverse.',
  map: page([
    [19, 3, '@'], [20, 2, 'a duly appointed representative will ¶ stand here¶ forever.'],
    [18, 20, 'escalate'], [16, 2, '§10.1 [ FEES ] SHALL BE FATAL.'], [14, 22, 'further'],
    [12, 2, '§10.2 [ I ] MAY JUMP.'], [6, 2, '§10.3 LAWYERS SHALL BE SOLID.'], [8, 2, '§10.4 REDACTIONS SHALL BE SOLID.'],
    [18, 36, '#'.repeat(17)], ...col(36, 1, 17, '##'), [19, 42, '&'], [19, 30, '$$$'], [19, 59, '%'],
  ]) },
{ title: 'Power of Attorney', copy: 'pink', acts: 2,
  note: 'Our attorneys are here to support you. Please stand clear of the attorneys.',
  map: page([
    [19, 3, '@'], [20, 2, 'your matter is being handled on'], [20, 37, '¶this¶'], [20, 44, 'floor, for now.'],
    [18, 2, '§11.2 LAWYERS SHALL BE'], [18, 26, '[           ]'], [19, 40, '&'],
    [14, 2, '§11.1 GRAVITY SHALL'], [16, 4, '…NOT BE [ REVERSED ].'],
    [10, 2, '§11.3 LAWYERS SHALL BE SOLID.'], [8, 2, '§11.4 I MAY JUMP.'],
    [6, 33, 'a higher level of discussion'], [5, 58, '%'],
  ]) },
{ title: 'Amendments', copy: 'pink', acts: 2, amendEvery: 1.1,
  note: 'These terms may change at any time. Watch them do it.',
  map: page([
    [19, 3, '@'], [20, 2, 'We may revise anything, including this, including you, twice.'],
    [18, 12, 'whenever'], [16, 1, '§12.1 COMPANY MAY [ AMEND ].'],
    [19, 24, fees(29)], [10, 4, '§12.2 I MAY JUMP.'], [7, 4, '§12.3 FEES SHALL BE FATAL.'],
    [18, 39, '§12.4 COMPANY MAY[      ]'],
    [16, 54, 'or not'], [14, 46, 'or maybe'], [12, 55, 'or so'], [11, 58, '%'],
  ]) },
{ title: 'Unilateral Changes', copy: 'pink', acts: 2,
  note: 'Any movement by the Client may be construed as a revision of everything.',
  map: page([
    [19, 3, '@'], [20, 2, 'You may be heard exactly once.'],
    [18, 5, '§13.2 I MAY [       ].'], [16, 2, '§13.1 LAWYERS MAY [ AMEND ].'], [14, 2, '§13.3 I MAY JUMP.'],
    [10, 20, '§13.4 REDACTIONS SHALL BE SOLID.'], [8, 20, '§13.5 THE EXIT SHALL BE LOCKED.'],
    [20, 32, '#'.repeat(13)], [20, 45, 'pause here'], ...col(55, 1, 19, '##'), [20, 56, 'thanks.'], [19, 61, '%'],
  ]) },
{ title: 'Signature', copy: 'goldenrod', acts: 1, cookies: true, cookieDelay: 90,
  note: 'Sign in the blank. You will notice someone has already agreed on your behalf.',
  map: page([
    [19, 3, '@'], [20, 2, '§14.1 I MAY JUMP. §14.2 COOKIES SHALL RISE.'],
    [18, 36, 'in witness whereof'], [16, 18, '¶the parties herein¶'], [15, 26, '&'],
    [14, 34, '§14.3 COOKIES SHALL BE FATAL.'], [18, 2, '§14.5 LAWYERS SHALL BE FATAL.'],
    [12, 24, 'do set their hands'], [10, 6, '§14.4 [ I ] AGREE TO ALL OF THE ABOVE.'],
    [8, 46, 'and seals,'], [6, 36, 'or do they'], [4, 14, '<   > DO NOT AGREE.'],
  ]) },
];

// After the last page there are no terms, so nothing is forbidden.
export const BLANK = { title: '', copy: 'white', free: true, note: '', map: page([
  [3, 30, '@'], [19, 14, 'This page intentionally left blank.'],
]) };

// Bonus pages, unlocked by finishing. Numbered §A1 and not §A.1: a full stop after a letter ends a clause.
export const APPENDIX = [
{ title: 'Appendix A: Definitions of Definitions', copy: 'white', acts: 3,
  note: 'In this Appendix, words mean what they meant when you started reading the sentence.',
  map: page([
    [19, 1, '@'], [20, 0, '§A2 [ FEES ] SHALL BE FATAL.'],
    [17, 15, '§A1 THE WORD [ REDACTIONS ] SHALL BE SOLID.'],
    [20, 28, fees(14)], [20, 42, 'see over'], [20, 50, '#'.repeat(10)], [20, 60, 'fine'], [19, 62, '%'],
    [8, 4, '§A3 I MAY JUMP.'], [10, 30, 'terms are defined where convenient'],
  ]) },
{ title: 'Appendix B: You Are Here', copy: 'white', acts: 5,
  note: 'The exit is right beside you. We are required to tell you that.',
  map: page([
    [19, 9, '@'], [19, 2, '%'], [20, 0, `§B1 THE EXIT SHALL ${NOT} BE FATAL.`],
    [20, 36, '[            ]'], [20, 50, 'you are there.'],
    [16, 40, '§B2 THE EXIT SHALL'], [17, 46, '…BE [ LOCKED ].'],
    [8, 4, '§B3 I MAY JUMP.'], [10, 24, 'most clients leave within seconds'],
  ]) },
{ title: 'Appendix C: Exceptions to Exceptions', copy: 'white', acts: 3,
  note: 'Up is down, except for you, except where stated, except for counsel.',
  map: page([
    [19, 3, '@'], [20, 0, '§C1 I SHALL BE [ REVERSED ].'], [20, 29, 'but'],
    [1, 0, '§C2 LAWYERS SHALL BE FATAL. §C3 LAWYERS'], [2, 0, '…SHALL BE [          ]'], [2, 22, '¶at rest¶'],
    [2, 31, '§C4 GRAVITY MAY BE [ REVERSED ].'], [3, 25, '&'],
    ...col(33, 7, 21, '##'), [20, 35, '§C5 REDACTIONS SHALL BE SOLID'], [19, 37, '%'],
  ]) },
{ title: 'Appendix D: Severability', copy: 'white', acts: 4,
  note: 'If any clause is found to be nonsense, the remainder shall carry on as if nothing happened.',
  map: page([
    [19, 3, '@'], [20, 0, '§D1 REDACTIONS MAY BE [ SOLID ].'], [20, 33, 'nor is this,'],
    [18, 0, '§D2 I MAY [ JUMP ].'], [16, 0, '§D3 FEES SHALL BE [ FATAL ].'],
    [19, 33, fees(15)], ...col(48, 1, 21, '##'), [20, 50, 'nor, we admit,'],
    [18, 20, '§D4 EXIT MAY BE'], [18, 50, '[LOCKED]'], [19, 62, '%'], [12, 6, 'no box may be left blank'],
  ]) },
{ title: 'Appendix E: Order of Precedence', copy: 'white', acts: 4,
  note: 'Where two clauses conflict, the one that says no shall prevail. It always has.',
  map: page([
    [19, 3, '@'], [20, 0, '§E2 I MAY [ JUMP ].'], [18, 4, '§E1 FEES SHALL [ RISE ].'], [20, 20, 'and no higher'],
    [3, 0, '#'.repeat(64)], ...col(33, 7, 21, '##'),
    [5, 5, '§E3 LAWYERS SHALL [ RISE ].'], [5, 35, '§E4 I SHALL NOT [      ].'],
    [20, 35, '§E5 REDACTIONS SHALL BE SOLID'], [19, 58, '%'],
  ]) },
];
