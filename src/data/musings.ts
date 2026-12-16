/**
 * Thought-bubble musings for the host character in the bedroom.
 * Grouped by where she is; `any` can show up anywhere. Edit freely.
 */
export const MUSINGS = {
  desk: [
    'Hmm... what should I build next?',
    'Is it a bug or a feature? ...Feature.',
    'Note to self: commit more often.',
    'One more pixel. Okay, two more.',
    'This palette is so soft. I love it.',
  ],
  window: [
    'The sakura should be blooming soon...',
    'Spring in Japan would be perfect.',
    'Petals everywhere. Good.',
  ],
  books: [
    'Shin Kanzen Master N3... later. Probably.',
    'I should rewatch that pixel art guide.',
    'So many books, so little time.',
  ],
  cat: [
    'Yuumi, you are perfect.',
    'Do bengals ever stop zooming?',
    '...she is judging me again.',
  ],
  any: [
    'Konbini onigiri sounds really good right now.',
    'Need more tea.',
    'Ooh, someone is visiting!',
  ],
} as const;

export type MusingSpot = keyof typeof MUSINGS;

/**
 * Mitchy's thought-bubble musings. `bun` is his name for Hannah.
 * Pokémon facts are from the official Pokédex entries and type chart.
 */
export const MITCHY_MUSINGS = {
  gym: [
    'Should I do chest day today?',
    'Leg day... tomorrow. Probably.',
    'Gym, then a protein shake, then Pokémon.',
  ],
  bun: [
    "I should ask bun on a cafe date. Maybe Nana's Green Tea!",
    "Bun's been coding for ages... snack delivery?",
    'Matcha parfait with bun. That\'s the plan.',
  ],
  pokemon: [
    'Dragonite can fly around the whole world in just 16 hours.',
    'Dragonite guides ships lost in storms back to land. What a legend.',
    'Dratini keeps shedding its skin as it grows.',
    'Ice is 4× effective against Dragonite. ...Don\'t tell anyone.',
    'Dragon moves are super effective on Dragon types. Dragons vs dragons.',
    'Fairy types arrived in Gen 6 and are immune to Dragon moves. Rude.',
    'Rhydon was the very first Pokémon ever designed.',
    'Dragonite is #149. Right before Mewtwo.',
    'Shuckle stores berries in its shell until they turn into juice.',
    'Dragon type is the best type. Not up for debate.',
  ],
  play: [
    'One more battle. Just one.',
    'Come on... evolve already.',
  ],
} as const;

export type MitchySpot = keyof typeof MITCHY_MUSINGS;

/** What each character says when the visitor talks to them: first meeting, then after. */
export const GREETINGS = {
  hannah: {
    first: [
      'Oh! Hi there, welcome in!',
      'Make yourself at home. My projects are on the computer, and my notes are growing out in the garden.',
      'Yuumi might stare at you a little. It means she likes you.',
    ],
    again: [
      "Back again? I'm really glad you're here.",
      'Take your time, there\'s no rush. ♡',
    ],
  },
  mitchy: {
    first: [
      'Oh, hi... You must be visiting.',
      "Don't mind me, I'm always around.",
      '...Um. Do you like Pokémon? ...Never mind.',
    ],
    again: [
      'Oh. Hi again.',
      'Did you know Dragonite can fly around the world in 16 hours? ...Sorry. Random.',
    ],
  },
} as const;

/** What they say when the visitor ends a chat early with B. */
export const FAREWELLS = {
  hannah: ['Enjoy looking around! ♡', 'See you soon!', 'Have fun exploring!'],
  mitchy: ['Cya.', 'Oh— okay. Bye...', '...Enjoy looking around.'],
} as const;

/** What the visitor reads when they look at things in the bedroom. */
export const ROOM_LINES = {
  cat: ['Mrow.', '...she stares at you judgementally.', '(adorable)'],
  bed: ['Zzz... not right now.', 'There are things to explore first.'],
  window: ['Sunlight filters through the curtains.', 'A good day to make something.'],
  dresser: [
    'Some well-worn books and a few trinkets.',
    'I want to go to Japan again... spring would be perfect.',
    'Cherry blossoms and konbini onigiri. A girl can dream.',
  ],
  /** One book per visit to the shelf, then round again. */
  books: [
    ['Currently reading: The Pragmatic Programmer.'],
    [
      "A stack of things I'm into right now...",
      "Pixel art: 'The ONLY Pixel Art Guide You Need' by Juniper Dev.",
      "I've watched it three times. Don't judge me.",
    ],
    ['Also grinding through Shin Kanzen Master N3.'],
  ],
  notes: ['Notes, doodles, and a few too many sticky notes.', 'The organised chaos of a developer.'],
  tea: ['Need more tea. Always.', "That cushion's for you, by the way."],
  matcha: 'Matcha next time?',
};

/** What the visitor reads when they look at things in the garden behind the house. */
export const YARD_LINES: Record<string, string[]> = {
  roses: ['The roses climb a bit higher every year.'],
  patch: ['Cabbages, carrots and strawberries.', 'Yuumi guards the strawberries. Badly.'],
  pots: ['Tiny seedlings. They could use some water.', '*splish splash*'],
  swing: ['The best seat in the garden.', 'Stay as long as you like.'],
  pond: ['The koi come up to say hello.'],
  tree: ['Give it a little shake?'],
};
