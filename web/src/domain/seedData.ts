import { VocabDeck, VocabItem } from './models';

const now = Date.now();

export const INITIAL_DECKS: VocabDeck[] = [
  {
    id: 'deck-core-vocab',
    name: 'Kotonoha Core Vocabulary',
    jpSubtitle: '段階別・必須語彙コース',
    description: 'WaniKani-style leveled Japanese vocabulary: Guru 90% of a level to unlock the next.',
    source: 'built-in',
    createdAt: now,
  },
];

export const INITIAL_ITEMS: VocabItem[] = [
  // --- LEVEL 1 (Unlocked into Lessons & sample Reviews) ---
  {
    id: 'vocab-101',
    deckId: 'deck-core-vocab',
    level: 1,
    word: '大学生',
    readings: ['だいがくせい'],
    meanings: ['University Student', 'College Student'],
    userSynonyms: [],
    partOfSpeech: 'Noun',
    pitchAccent: '[4] だいがくせ↓い',
    meaningMnemonic: 'Big (大) learning (学) life/person (生) — someone living the university student life.',
    readingMnemonic: 'Think of a "dai-gaku-sei" campus ID card.',
    contextSentences: [
      { ja: '私は日本の大学生です。', en: 'I am a university student in Japan.' },
    ],
    unlocked: true,
    srsStage: 1, // Ready in Reviews right away for demo!
    nextReviewAt: now - 60_000,
    correctStreak: 1,
    createdAt: now,
  },
  {
    id: 'vocab-102',
    deckId: 'deck-core-vocab',
    level: 1,
    word: '図書館',
    readings: ['としょかん'],
    meanings: ['Library'],
    userSynonyms: [],
    partOfSpeech: 'Noun',
    pitchAccent: '[2] としょ↓かん',
    meaningMnemonic: 'Diagram (図) + writing (書) + building (館) = a building full of books: a library.',
    readingMnemonic: 'Walk on tip-"toes" ("to-sho-kan") so you stay quiet in the library.',
    contextSentences: [
      { ja: '毎日、図書館で勉強します。', en: 'I study at the library every day.' },
    ],
    unlocked: true,
    srsStage: 4, // Apprentice IV (1 correct review away from Guru I!)
    nextReviewAt: now - 60_000,
    correctStreak: 4,
    createdAt: now,
  },
  {
    id: 'vocab-103',
    deckId: 'deck-core-vocab',
    level: 1,
    word: '食べる',
    readings: ['たべる'],
    meanings: ['To Eat'],
    userSynonyms: ['Eat'],
    partOfSpeech: 'Ichidan Verb',
    pitchAccent: '[2] たべ↓る',
    meaningMnemonic: 'Food/eat kanji (食) + べる ending makes the core verb "to eat".',
    readingMnemonic: 'Sit at the "ta-ble" (たべる) to eat!',
    contextSentences: [
      { ja: '朝ごはんを食べました。', en: 'I ate breakfast.' },
    ],
    unlocked: true,
    srsStage: 0, // In Lessons queue!
    nextReviewAt: null,
    correctStreak: 0,
    createdAt: now,
  },
  {
    id: 'vocab-104',
    deckId: 'deck-core-vocab',
    level: 1,
    word: '電車',
    readings: ['でんしゃ'],
    meanings: ['Train', 'Electric Train'],
    userSynonyms: [],
    partOfSpeech: 'Noun',
    pitchAccent: '[0] でんしゃ',
    meaningMnemonic: 'Electricity (電) + vehicle/car (車) = electric train.',
    readingMnemonic: 'Packed inside the commuter train like a lion’s "den" (でんしゃ).',
    contextSentences: [
      { ja: '電車で大学に行きます。', en: 'I go to university by train.' },
    ],
    unlocked: true,
    srsStage: 0, // In Lessons queue!
    nextReviewAt: null,
    correctStreak: 0,
    createdAt: now,
  },

  // --- LEVEL 2 (Locked until 90% of Level 1 reaches Guru I!) ---
  {
    id: 'vocab-201',
    deckId: 'deck-core-vocab',
    level: 2,
    word: '約束',
    readings: ['やくそく'],
    meanings: ['Promise', 'Appointment'],
    userSynonyms: [],
    partOfSpeech: 'Noun / Suru Verb',
    pitchAccent: '[0] やくそく',
    meaningMnemonic: 'Bundling (束) an agreement (約) together forms a binding promise.',
    contextSentences: [
      { ja: '友達と約束があります。', en: 'I have plans/a promise with a friend.' },
    ],
    unlocked: false,
    srsStage: 0,
    nextReviewAt: null,
    correctStreak: 0,
    createdAt: now,
  },
  {
    id: 'vocab-202',
    deckId: 'deck-core-vocab',
    level: 2,
    word: '準備',
    readings: ['じゅんび'],
    meanings: ['Preparation', 'Setup'],
    userSynonyms: ['Preparations'],
    partOfSpeech: 'Noun / Suru Verb',
    pitchAccent: '[1] じゅ↓んび',
    meaningMnemonic: 'Standardize (準) and equip (備) everything ahead of time: preparation.',
    contextSentences: [
      { ja: '旅行の準備をしています。', en: 'I am preparing for the trip.' },
    ],
    unlocked: false,
    srsStage: 0,
    nextReviewAt: null,
    correctStreak: 0,
    createdAt: now,
  },
];
