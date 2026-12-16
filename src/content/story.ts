// Everything the page says below the opening screen, in the order it is said. Change the words here.
import { MAX_HELPERS } from '../jelly/engine';
import type { FlavourName } from '../jelly/flavours';
import { PARADE, type Role } from './roles';

const role = (word: string): Role => PARADE.find((r) => r.word === word)!;

/** Who made this, and since when. */
export const MAKER = '7frames_aryan', SINCE = 2026;

/** One Tuesday with him. The hour goes on the wall behind him. */
export const DAY = [
  {
    hour: '9 am', role: role('Lawyer'), ask: 'Read this lease before I sign it.',
    does: 'He reads all 14 pages, marks the two lines that could cost you, and writes down what to ask for instead.',
    gets: 'one page of notes in plain words.',
  },
  {
    hour: '11 am', role: role('Accountant'), ask: 'Did we make money in March?',
    does: 'He sorts the receipts, adds it all up, and finds the supplier who charged you twice.',
    gets: 'one number, and the three things that moved it.',
  },
  {
    hour: '2 pm', role: role('Support'), ask: 'People keep asking if we do gluten-free.',
    does: 'He answers the easy messages the way you would, and keeps the ones that need a person for you.',
    gets: 'two messages to read instead of forty.',
  },
  {
    hour: '6 pm', role: role('Teacher'), ask: 'Help my son with his fractions.',
    does: 'He explains it with slices of cake, then again another way, for as long as it takes.',
    gets: 'finished homework and a quiet evening.',
  },
].map((d, i) => ({ ...d, stop: `day-${i + 1}` }));

/** The big job: who he splits into for it, and what each of them does. */
export const JOB = 'Get my bakery online by Friday.', JOB_DONE = 'Done! Your bakery is open online.';
export const TEAM = [['Designer', 'draws the pages'], ['Writer', 'writes the menu'], ['Coder', 'builds the site'], ['Marketer', 'tells the town']]
  .map(([word, doing], i) => ({ id: `t${i}`, doing, role: role(word) }));
export const STEPS = [
  ['Give him the whole job.', 'Say it in one line, the way you would to a friend.'],
  ['He splits into a team.', 'A designer, a writer, a coder and a marketer come off him, and all work at the same time.'],
  ['They melt back into one.', 'You get one finished job from one agent. There is nobody to chase.'],
];

/** How he behaves. */
export const VOWS = [
  ['He asks first.', 'Anything that sends, spends or deletes waits for your yes. Try it with him.'],
  ['He shows his work.', 'Every answer says where it came from, so you can check it.'],
  ['He owns up.', 'When he isn’t sure, he says so instead of guessing.'],
  ['He forgets when you ask.', 'Tell him to drop something, and it’s gone.'],
];
/** What he asks you, and the two things you can say: the button, his answer, and the shape he takes with it. */
export const WISHES = [
  { ask: 'The newsletter is ready for 214 people. Shall I send it?', yes: ['Yes, send it', 'Sent. I’ll tell you when people write back.', 'tick'], no: ['Not yet', 'Okay. It stays here until you say so.', 'clock'] },
  { ask: 'The flour bill is due on Friday. Shall I pay it?', yes: ['Yes, pay it', 'Paid. The receipt is with the others.', 'tick'], no: ['Not yet', 'Okay. I’ll ask you again on Thursday.', 'clock'] },
  { ask: 'I found 1,200 blurry photos. Shall I delete them?', yes: ['Yes, delete', 'Gone. You can have them back for 30 days.', 'tick'], no: ['Keep them', 'Kept. Every last blurry one.', 'heart'] },
];

export const QUESTIONS = [
  ['Can I use him today?', `No. Jellico is a concept design by ${MAKER}. There is no app behind this page yet. If you want one, press Get Jellico and say what for.`],
  ['Why is he made of jelly?', 'Jelly can take any shape and still be the same jelly. You get to know one character, and he changes to suit the work.'],
  ['Why one agent instead of sixteen?', 'Sixteen agents are sixteen things to set up, and you have to know which one to ask. With one, you just say what you need.'],
  ['How many can he split into?', `As many as the job has parts. On this page you can pull off ${MAX_HELPERS} pieces and change each one.`],
  ['What can I do with him here?', 'Poke him, pull him, and drag a piece off. Swipe through everybody he can be, or type any job at the top of the page and he turns into it.'],
  ['How is the page made?', 'With React, TypeScript, GSAP and WebGL 2. He is drawn live in your browser while you watch, so nothing here is a video.'],
];

export interface Look { flavour: FlavourName; word: string; mold: string }
/** What he looks like further down the page. At the top he is whoever you want him to be. */
export const LOOKS: Record<string, Look> = {
  ...Object.fromEntries(DAY.map((d) => [d.stop, { flavour: d.role.flavour, word: d.hour, mold: d.role.mold }])),
  team: { flavour: 'ice', word: '', mold: 'ball' },
  boss: { flavour: 'grape', word: '', mold: 'ball' },
  questions: { flavour: 'orange', word: 'Hmm', mold: 'question' },
  get: { flavour: 'strawberry', word: 'Jellico', mold: 'ball' },
};
