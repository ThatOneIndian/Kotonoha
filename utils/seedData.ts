import { Flashcard } from './sm2';

export interface Deck {
  id: string;
  name: string;
  jpSubtitle: string;
  description: string;
  category: string; // e.g., "Genki I", "JLPT N5", "Verbs", "Class Phrases"
  createdAt: number;
}

const now = Date.now();

export const INITIAL_DECKS: Deck[] = [
  {
    id: 'deck-genki-ch1',
    name: 'Genki I: Core Vocab',
    jpSubtitle: '第1課・第2課の基本単語',
    description: 'Essential campus, time, people, and daily life vocabulary for beginner Japanese class.',
    category: 'Genki I',
    createdAt: now - 86400000 * 5,
  },
  {
    id: 'deck-jlpt-n5-kanji',
    name: 'JLPT N5 Kanji',
    jpSubtitle: '必修漢字と熟語',
    description: 'Foundational kanji readings (On/Kun), core compound words, and contextual sentences.',
    category: 'JLPT N5',
    createdAt: now - 86400000 * 4,
  },
  {
    id: 'deck-verbs-core',
    name: 'Core Japanese Verbs',
    jpSubtitle: '動詞の活用（ます形・辞書形）',
    description: 'High-frequency Ichidan (る), Godan (う), and Irregular verbs with particle notes.',
    category: 'Verbs',
    createdAt: now - 86400000 * 3,
  },
  {
    id: 'deck-classroom',
    name: 'Classroom Expressions',
    jpSubtitle: '教室の言葉・あいさつ',
    description: 'Survival phrases for Japanese class, asking questions to sensei, and daily greetings.',
    category: 'Class Phrases',
    createdAt: now - 86400000 * 2,
  },
];

const createSeedCard = (
  id: string,
  deckId: string,
  kanji: string,
  furigana: string,
  romaji: string,
  meaning: string,
  partOfSpeech: string,
  pitchAccent: string,
  exampleJa: string,
  exampleReading: string,
  exampleEn: string
): Flashcard => ({
  id,
  deckId,
  kanji,
  furigana,
  romaji,
  meaning,
  partOfSpeech,
  pitchAccent,
  exampleJa,
  exampleReading,
  exampleEn,
  status: 'new',
  interval: 0,
  repetition: 0,
  easeFactor: 2.5,
  dueDate: now,
  lapses: 0,
  createdAt: now,
});

export const INITIAL_CARDS: Flashcard[] = [
  // --- DECK 1: GENKI I CORE VOCAB ---
  createSeedCard(
    'card-101',
    'deck-genki-ch1',
    '大学生',
    'だいがくせい',
    'daigakusei',
    'College / University student',
    'Noun',
    '[4] だいがくせ↓い • 大学 (university) + 生 (student)',
    '私は日本の大学生です。',
    'わたしは にほんの だいがくせいです。',
    'I am a university student in Japan.'
  ),
  createSeedCard(
    'card-102',
    'deck-genki-ch1',
    '専攻',
    'せんこう',
    'senkou',
    'Major / Academic specialization',
    'Noun',
    '[0] せんこう (Heiban)',
    '専攻は何ですか。',
    'せんこうは なんですか。',
    'What is your major?'
  ),
  createSeedCard(
    'card-103',
    'deck-genki-ch1',
    '図書館',
    'としょかん',
    'toshokan',
    'Library',
    'Noun',
    '[2] としょ↓かん',
    '毎日、図書館で日本語を勉強します。',
    'まいにち、としょかんで にほんごを べんきょうします。',
    'Every day, I study Japanese at the library.'
  ),
  createSeedCard(
    'card-104',
    'deck-genki-ch1',
    '先生',
    'せんせい',
    'sensei',
    'Teacher / Professor',
    'Noun',
    '[3] せんせ↓い • Never used to refer to oneself',
    '山下先生はとても優しいです。',
    'やましたせんせいは とても やさしいです。',
    'Professor Yamashita is very kind.'
  ),
  createSeedCard(
    'card-105',
    'deck-genki-ch1',
    '今',
    'いま',
    'ima',
    'Now',
    'Noun / Time',
    '[1] い↓ま (Atamadaka)',
    '今、何時ですか。',
    'いま、なんじですか。',
    'What time is it right now?'
  ),
  createSeedCard(
    'card-106',
    'deck-genki-ch1',
    '友達',
    'ともだち',
    'tomodachi',
    'Friend',
    'Noun',
    '[0] ともだち (Heiban)',
    '週末に友達と映画を見ます。',
    'しゅうまつに ともだちと えいがを みます。',
    'I will watch a movie with my friend on the weekend.'
  ),
  createSeedCard(
    'card-107',
    'deck-genki-ch1',
    '美味しい',
    'おいしい',
    'oishii',
    'Delicious / Tasty',
    'i-Adjective',
    '[3] おいし↓い • Past: 美味しかった',
    'このラーメンは本当に美味しいですね。',
    'このラーメンは ほんとうに おいしいですね。',
    'This ramen is really delicious, isn’t it?'
  ),
  createSeedCard(
    'card-108',
    'deck-genki-ch1',
    '静か',
    'しずか',
    'shizuka',
    'Quiet / Peaceful',
    'na-Adjective',
    '[1] し↓ずか • Takes な before nouns (静かな部屋)',
    'このカフェはとても静かです。',
    'このカフェは とても しずかです。',
    'This cafe is very quiet.'
  ),

  // --- DECK 2: JLPT N5 KANJI ---
  createSeedCard(
    'card-201',
    'deck-jlpt-n5-kanji',
    '日本語',
    'にほんご',
    'nihongo',
    'Japanese language',
    'Kanji Compound',
    '日 (sun/Japan) + 本 (origin) + 語 (language)',
    '日本語のクラスは楽しいです。',
    'にほんごの クラスは たのしいです。',
    'Japanese class is fun.'
  ),
  createSeedCard(
    'card-202',
    'deck-jlpt-n5-kanji',
    '毎日',
    'まいにち',
    'mainichi',
    'Every day',
    'Kanji Compound',
    '毎 (every) + 日 (day)',
    '毎日漢字を十個覚えます。',
    'まいにち かんじを じゅっこ おぼえます。',
    'I memorize ten kanji every day.'
  ),
  createSeedCard(
    'card-203',
    'deck-jlpt-n5-kanji',
    '電車',
    'でんしゃ',
    'densha',
    'Train (electric train)',
    'Kanji Compound',
    '電 (electricity) + 車 (vehicle)',
    '毎朝、電車で大学に行きます。',
    'まいあさ、でんしゃで だいがくに いきます。',
    'Every morning, I go to university by train.'
  ),
  createSeedCard(
    'card-204',
    'deck-jlpt-n5-kanji',
    '天気',
    'てんき',
    'tenki',
    'Weather',
    'Kanji Compound',
    '[1] て↓んき • 天 (heavens/sky) + 気 (spirit/atmosphere)',
    '今日はいい天気ですね。',
    'きょうは いい てんきですね。',
    'It is nice weather today, isn’t it?'
  ),
  createSeedCard(
    'card-205',
    'deck-jlpt-n5-kanji',
    '来週',
    'らいしゅう',
    'raishuu',
    'Next week',
    'Kanji Compound',
    '来 (come/next) + 週 (week)',
    '来週、日本語のテストがあります。',
    'らいしゅう、にほんごの テストが あります。',
    'Next week, there is a Japanese test.'
  ),
  createSeedCard(
    'card-206',
    'deck-jlpt-n5-kanji',
    '時間',
    'じかん',
    'jikan',
    'Time / Hours',
    'Kanji Compound',
    '時 (time/hour) + 間 (interval)',
    'ちょっと時間がありますか。',
    'ちょっと じかんが ありますか。',
    'Do you have a little time?'
  ),

  // --- DECK 3: CORE JAPANESE VERBS ---
  createSeedCard(
    'card-301',
    'deck-verbs-core',
    '食べる',
    'たべる',
    'taberu',
    'To eat',
    'Ichidan Verb (る)',
    '[2] たべ↓る • ます-form: 食べます • て-form: 食べて',
    '朝ごはんに卵とご飯を食べました。',
    'あさごはんに たまごと ごはんを たべました。',
    'I ate eggs and rice for breakfast.'
  ),
  createSeedCard(
    'card-302',
    'deck-verbs-core',
    '飲む',
    'のむ',
    'nomu',
    'To drink',
    'Godan Verb (う)',
    '[1] の↓む • ます-form: 飲みます • て-form: 飲んで',
    '毎朝コーヒーを飲みます。',
    'まいあさ コーヒーを のみます。',
    'I drink coffee every morning.'
  ),
  createSeedCard(
    'card-303',
    'deck-verbs-core',
    '行く',
    'いく',
    'iku',
    'To go',
    'Godan Verb (う)',
    '[0] いく • Irregular て-form: 行って (いって)',
    '来年、京都に行きたいです。',
    'らいねん、きょうとに いきたいです。',
    'Next year, I want to go to Kyoto.'
  ),
  createSeedCard(
    'card-304',
    'deck-verbs-core',
    '見る',
    'みる',
    'miru',
    'To see / To look / To watch',
    'Ichidan Verb (る)',
    '[1] み↓る • ます-form: 見ます • て-form: 見て',
    '昨日、日本のアニメを見ました。',
    'きのう、にほんの アニメを みました。',
    'Yesterday, I watched Japanese anime.'
  ),
  createSeedCard(
    'card-305',
    'deck-verbs-core',
    '話す',
    'はなす',
    'hanasu',
    'To speak / To talk',
    'Godan Verb (う)',
    '[2] はな↓す • ます-form: 話します • て-form: 話して',
    '先生と日本語で話しました。',
    'せんせいと にほんごで はなしました。',
    'I spoke in Japanese with my teacher.'
  ),
  createSeedCard(
    'card-306',
    'deck-verbs-core',
    '勉強する',
    'べんきょうする',
    'benkyou suru',
    'To study',
    'Irregular Verb (する)',
    '[0] べんきょうする • ます-form: 勉強します • て-form: 勉強して',
    'テストのために一生懸命勉強しています。',
    'テストのために いっしょうけんめい べんきょうしています。',
    'I am studying hard for the test.'
  ),

  // --- DECK 4: CLASSROOM EXPRESSIONS ---
  createSeedCard(
    'card-401',
    'deck-classroom',
    'もう一度お願いします',
    'もういちどおねがいします',
    'mou ichido onegaishimasu',
    'One more time, please',
    'Phrase',
    'Polite classroom request when you missed what the teacher said',
    'すみません、もう一度お願いします。',
    'すみません、もういちど おねがいします。',
    'Excuse me, could you say that one more time please?'
  ),
  createSeedCard(
    'card-402',
    'deck-classroom',
    'どういう意味ですか',
    'どういういみですか',
    'dou iu imi desu ka',
    'What does it mean?',
    'Phrase',
    '意味 (いみ) = meaning • Essential for asking about new words',
    '「木漏れ日」はどういう意味ですか。',
    '「こもれび」は どういういみですか。',
    'What does "komorebi" mean?'
  ),
  createSeedCard(
    'card-403',
    'deck-classroom',
    '質問があります',
    'しつもんがあります',
    'shitsumon ga arimasu',
    'I have a question',
    'Phrase',
    '質問 (しつもん) = question',
    '先生、質問があります。',
    'せんせい、しつもんが あります。',
    'Professor, I have a question.'
  ),
  createSeedCard(
    'card-404',
    'deck-classroom',
    'よろしくお願いします',
    'よろしくおねがいします',
    'yoroshiku onegaishimasu',
    'Nice to meet you / Looking forward to working with you',
    'Phrase',
    'Used at introductions or when asking for someone’s goodwill',
    'はじめまして。よろしくお願いします。',
    'はじめまして。よろしくおねがいします。',
    'Nice to meet you. Please treat me well.'
  ),
];
