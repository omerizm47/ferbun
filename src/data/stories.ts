// Interactive stories with word-level and sentence-level translations
// All stories are original, written for learners at different levels

import type { Lang } from '../i18n/types';

/** What a whole sentence says, in both bridge languages. */
export interface StoryTranslation {
  en: string;
  tr: string;
}

/**
 * One tappable word. In the Turkish glosses a leading "…" is a suffix, spelled
 * the way it sounds in the Turkish sentence ("…dır", "…ten"), and the noun next
 * to it is given bare, so li + malê reads "…de" + "ev". Brackets mark a word that
 * adds nothing of its own because a neighbour already carries the meaning.
 */
export interface StoryWord {
  ku: string;
  en: string;
  isPunctuation?: boolean;
  /** Optional Turkish bridge-language gloss (falls back to English when absent). */
  tr?: string;
  /**
   * Set on the last word of a sentence only: the translation of the sentence
   * that ends here. It sits in the word list rather than in a list of its own,
   * so the text and its translation cannot drift apart when one of them changes.
   */
  sentence?: StoryTranslation;
}

export interface ComprehensionQuestion {
  question: string;
  options: string[];
  correctAnswer: string;
  // Optional Turkish bridge-language fields, resolved together so the answer never desyncs.
  questionTr?: string;
  optionsTr?: string[];
  correctAnswerTr?: string;
}

export interface Story {
  id: string;
  title: string;
  titleEn: string;
  /**
   * beginner: main clauses in the present tense. intermediate: also needs a past
   * tense, a passive, a "when" clause or quoted speech. No story is advanced yet.
   */
  level: 'beginner' | 'intermediate' | 'advanced';
  /** Ionicons name for the story emblem (distinct per story). */
  icon: string;
  /** Earthy Kurdish accent colour for the emblem tile. */
  accent: string;
  description: string;
  paragraphs: StoryWord[][];
  comprehensionQuestions: ComprehensionQuestion[];
  // Optional Turkish bridge-language title/description (fall back to English when absent).
  titleTr?: string;
  descriptionTr?: string;
}

// In reading order, easiest first: by level, then roughly by sentence length and
// by how much grammar a sentence asks for. The ids are older than this order and
// key saved progress, so they are not renumbered to match it.
export const stories: Story[] = [
  {
    id: 's9',
    title: 'Azad Nexweş e',
    titleEn: 'Azad is Sick',
    level: 'beginner',
    description: 'A short story about a child, some medicine, and getting well again.',
    titleTr: 'Azad Hasta',
    descriptionTr: 'Bir çocuk, biraz ilaç ve yeniden iyileşme hakkında kısa bir hikâye.',
    icon: 'medkit',
    accent: '#3E7D5A',
    paragraphs: [
      [
        { ku: 'Azad', en: 'Azad', tr: 'Azad' }, { ku: 'zarokekî', en: 'a child', tr: 'bir çocuk' },
        { ku: 'biçûk', en: 'small', tr: 'küçük' }, { ku: 'e.', en: 'is.', tr: '…tur.',
          sentence: { en: 'Azad is a small child.', tr: 'Azad küçük bir çocuktur.' } },
      ],
      [
        { ku: 'Lê', en: 'But', tr: 'Ama' }, { ku: 'ew', en: 'he', tr: 'o' },
        { ku: 'nexweş', en: 'sick', tr: 'hasta' }, { ku: 'e.', en: 'is.', tr: '…dır.',
          sentence: { en: 'But he is sick.', tr: 'Ama o hasta.' } },
      ],
      [
        { ku: 'Azad', en: 'Azad', tr: 'Azad' }, { ku: 'li', en: 'at', tr: '…de' },
        { ku: 'malê', en: 'home', tr: 'ev' }, { ku: 'ye.', en: 'is.', tr: '…dir.',
          sentence: { en: 'Azad is at home.', tr: 'Azad evde.' } },
      ],
      [
        { ku: 'Diya', en: 'mother (of)', tr: 'anne (…in)' }, { ku: 'wî', en: 'his', tr: 'onun' },
        { ku: 'derman', en: 'medicine', tr: 'ilaç' }, { ku: 'dide.', en: 'gives.', tr: 'verir.',
          sentence: { en: 'His mother gives him medicine.', tr: 'Annesi ona ilaç verir.' } },
      ],
      [
        { ku: 'Bavê', en: 'father (of)', tr: 'baba (…in)' }, { ku: 'wî', en: 'his', tr: 'onun' },
        { ku: 'jî', en: 'also', tr: 'da' }, { ku: 'li', en: 'at', tr: '…de' },
        { ku: 'malê', en: 'home', tr: 'ev' }, { ku: 'ye.', en: 'is.', tr: '…dir.',
          sentence: { en: 'His father is at home too.', tr: 'Babası da evde.' } },
      ],
      [
        { ku: 'Piştî', en: 'After', tr: 'sonra' }, { ku: 'rojekê,', en: 'a day,', tr: 'bir gün,' },
        { ku: 'Azad', en: 'Azad', tr: 'Azad' }, { ku: 'sax', en: 'well', tr: 'iyi' }, { ku: 'e.', en: 'is.', tr: '…dir.',
          sentence: { en: 'After a day, Azad is well.', tr: 'Bir gün sonra Azad iyi.' } },
        { ku: 'Ew', en: 'He', tr: 'O' }, { ku: 'pir', en: 'very', tr: 'çok' },
        { ku: 'şa', en: 'happy', tr: 'mutlu' }, { ku: 'ye.', en: 'is.', tr: '…dur.',
          sentence: { en: 'He is very happy.', tr: 'Çok mutlu.' } },
      ],
    ],
    comprehensionQuestions: [
      { question: 'How does Azad feel at first?', options: ['Sick', 'Happy', 'Hungry', 'Sleepy'], correctAnswer: 'Sick', questionTr: 'Azad başta nasıl hissediyor?', optionsTr: ['Hasta', 'Mutlu', 'Aç', 'Uykulu'], correctAnswerTr: 'Hasta' },
      { question: 'What does his mother give him?', options: ['Medicine', 'Bread', 'Water', 'A book'], correctAnswer: 'Medicine', questionTr: 'Annesi ona ne verir?', optionsTr: ['İlaç', 'Ekmek', 'Su', 'Kitap'], correctAnswerTr: 'İlaç' },
      { question: 'How is Azad after a day?', options: ['Well and happy', 'Still sick', 'Very tired', 'At school'], correctAnswer: 'Well and happy', questionTr: 'Bir gün sonra Azad nasıl?', optionsTr: ['İyi ve mutlu', 'Hâlâ hasta', 'Çok yorgun', 'Okulda'], correctAnswerTr: 'İyi ve mutlu' },
    ],
  },
  {
    id: 's5',
    title: 'Roja Min',
    titleEn: 'My Day',
    level: 'beginner',
    description: 'A simple story about an everyday routine.',
    titleTr: 'Benim Günüm',
    descriptionTr: 'Gündelik bir rutin hakkında basit bir hikâye.',
    icon: 'sunny',
    accent: '#D99A1C',
    paragraphs: [
      [
        { ku: 'Ez', en: 'I', tr: 'Ben' }, { ku: 'her', en: 'every', tr: 'her' }, { ku: 'sibe', en: 'morning', tr: 'sabah' },
        { ku: 'zû', en: 'early', tr: 'erken' }, { ku: 'radibim.', en: 'get up.', tr: 'kalkarım.',
          sentence: { en: 'I get up early every morning.', tr: 'Her sabah erken kalkarım.' } },
      ],
      [
        { ku: 'Pêşî,', en: 'First,', tr: 'Önce,' }, { ku: 'ez', en: 'I', tr: 'ben' }, { ku: 'taştê', en: 'breakfast', tr: 'kahvaltı' },
        { ku: 'dixwim.', en: 'eat.', tr: 'yerim.',
          sentence: { en: 'First, I eat breakfast.', tr: 'Önce kahvaltımı yerim.' } },
      ],
      [
        { ku: 'Piştre', en: 'Then', tr: 'Sonra' }, { ku: 'ez', en: 'I', tr: 'ben' }, { ku: 'diçim', en: 'go', tr: 'giderim' },
        { ku: 'dibistanê.', en: '(to) school.', tr: 'okula.',
          sentence: { en: 'Then I go to school.', tr: 'Sonra okula giderim.' } },
      ],
      [
        { ku: 'Li', en: 'At', tr: '…da' }, { ku: 'dibistanê,', en: 'school,', tr: 'okul,' }, { ku: 'ez', en: 'I', tr: 'ben' },
        { ku: 'kurdî', en: 'Kurdish', tr: 'Kürtçe' }, { ku: 'fêr', en: 'learn', tr: 'öğrenmek' }, { ku: 'dibim.', en: '(become).', tr: '(…irim).',
          sentence: { en: 'At school, I learn Kurdish.', tr: 'Okulda Kürtçe öğrenirim.' } },
      ],
      [
        { ku: 'Êvarê,', en: 'In the evening,', tr: 'Akşam,' }, { ku: 'ez', en: 'I', tr: 'ben' }, { ku: 'bi', en: 'with', tr: 'ile' },
        { ku: 'malbata', en: 'family (of)', tr: 'aile' }, { ku: 'xwe', en: 'my', tr: 'kendi' }, { ku: 're', en: '(with)', tr: '(ile)' },
        { ku: 'çay', en: 'tea', tr: 'çay' }, { ku: 'vedixwim.', en: 'drink.', tr: 'içerim.',
          sentence: { en: 'In the evening, I drink tea with my family.', tr: 'Akşam ailemle çay içerim.' } },
      ],
      [
        { ku: 'Şevê,', en: 'At night,', tr: 'Gece,' }, { ku: 'ez', en: 'I', tr: 'ben' }, { ku: 'kitêbekê', en: 'a book', tr: 'bir kitap' },
        { ku: 'dixwînim.', en: 'read.', tr: 'okurum.',
          sentence: { en: 'At night, I read a book.', tr: 'Gece bir kitap okurum.' } },
      ],
      [
        { ku: 'Jiyana', en: 'life (of)', tr: 'hayat (…in)' }, { ku: 'min', en: 'my', tr: 'benim' }, { ku: 'xweş', en: 'nice', tr: 'güzel' },
        { ku: 'e.', en: 'is.', tr: '…dir.',
          sentence: { en: 'My life is nice.', tr: 'Hayatım güzel.' } },
      ],
    ],
    comprehensionQuestions: [
      { question: 'When does the narrator get up?', options: ['Early every morning', 'Late at night', 'At noon', 'In the afternoon'], correctAnswer: 'Early every morning', questionTr: 'Anlatıcı ne zaman kalkar?', optionsTr: ['Her sabah erken', 'Gece geç', 'Öğlen', 'Öğleden sonra'], correctAnswerTr: 'Her sabah erken' },
      { question: 'What does the narrator learn at school?', options: ['Kurdish', 'English', 'Math', 'Music'], correctAnswer: 'Kurdish', questionTr: 'Anlatıcı okulda ne öğrenir?', optionsTr: ['Kürtçe', 'İngilizce', 'Matematik', 'Müzik'], correctAnswerTr: 'Kürtçe' },
      { question: 'What does the narrator drink in the evening?', options: ['Tea', 'Water', 'Milk', 'Coffee'], correctAnswer: 'Tea', questionTr: 'Anlatıcı akşam ne içer?', optionsTr: ['Çay', 'Su', 'Süt', 'Kahve'], correctAnswerTr: 'Çay' },
    ],
  },
  {
    id: 's6',
    title: 'Li Bazarê',
    titleEn: 'At the Market',
    level: 'beginner',
    description: 'A short story about a trip to the market.',
    titleTr: 'Pazarda',
    descriptionTr: 'Pazara yapılan bir gezi hakkında kısa bir hikâye.',
    icon: 'basket',
    accent: '#D2693E',
    paragraphs: [
      [
        { ku: 'Îro', en: 'Today', tr: 'Bugün' }, { ku: 'ez', en: 'I', tr: 'ben' }, { ku: 'diçim', en: 'am going', tr: 'gidiyorum' },
        { ku: 'bazarê.', en: '(to) the market.', tr: 'pazara.',
          sentence: { en: 'Today I am going to the market.', tr: 'Bugün pazara gidiyorum.' } },
      ],
      [
        { ku: 'Bazar', en: 'The market', tr: 'Pazar' }, { ku: 'mezin', en: 'big', tr: 'büyük' }, { ku: 'e.', en: 'is.', tr: '…tür.',
          sentence: { en: 'The market is big.', tr: 'Pazar büyük.' } },
        { ku: 'Pir', en: 'Many', tr: 'Çok' }, { ku: 'mirov', en: 'people', tr: 'insan' }, { ku: 'hene.', en: 'there are.', tr: 'var.',
          sentence: { en: 'There are many people.', tr: 'Çok insan var.' } },
      ],
      [
        { ku: 'Ez', en: 'I', tr: 'Ben' }, { ku: 'nan', en: 'bread', tr: 'ekmek' }, { ku: 'û', en: 'and', tr: 've' },
        { ku: 'hêkan', en: 'eggs', tr: 'yumurta' }, { ku: 'dikirim.', en: 'buy.', tr: 'alıyorum.',
          sentence: { en: 'I buy bread and eggs.', tr: 'Ekmek ve yumurta alıyorum.' } },
      ],
      [
        { ku: 'Dûre', en: 'Then', tr: 'Sonra' }, { ku: 'ez', en: 'I', tr: 'ben' }, { ku: 'li', en: 'for', tr: '(…i)' },
        { ku: 'kirasekî', en: 'a shirt', tr: 'bir gömlek' }, { ku: 'nû', en: 'new', tr: 'yeni' }, { ku: 'digerim.', en: 'look.', tr: 'arıyorum.',
          sentence: { en: 'Then I look for a new shirt.', tr: 'Sonra yeni bir gömlek arıyorum.' } },
      ],
      [
        { ku: 'Dengbêjek', en: 'A bard', tr: 'Bir dengbêj' }, { ku: 'li', en: 'in', tr: '…de' }, { ku: 'quncikekî', en: 'a corner', tr: 'bir köşe' },
        { ku: 'stranan', en: 'songs', tr: 'şarkılar' }, { ku: 'dibêje.', en: 'sings.', tr: 'söylüyor.',
          sentence: { en: 'A bard sings songs in a corner.', tr: 'Bir dengbêj bir köşede şarkılar söylüyor.' } },
      ],
      [
        { ku: 'Ez', en: 'I', tr: 'Ben' }, { ku: 'gelek', en: 'very', tr: 'çok' }, { ku: 'kêfxweş', en: 'happy', tr: 'mutlu' },
        { ku: 'im.', en: 'am.', tr: '…yum.',
          sentence: { en: 'I am very happy.', tr: 'Çok mutluyum.' } },
      ],
    ],
    comprehensionQuestions: [
      { question: 'Where does the narrator go today?', options: ['To the market', 'To school', 'To the village', 'To the sea'], correctAnswer: 'To the market', questionTr: 'Anlatıcı bugün nereye gidiyor?', optionsTr: ['Pazara', 'Okula', 'Köye', 'Denize'], correctAnswerTr: 'Pazara' },
      { question: 'What does the narrator buy?', options: ['Bread and eggs', 'Tea and sugar', 'Meat and cheese', 'Fruit and milk'], correctAnswer: 'Bread and eggs', questionTr: 'Anlatıcı ne satın alıyor?', optionsTr: ['Ekmek ve yumurta', 'Çay ve şeker', 'Et ve peynir', 'Meyve ve süt'], correctAnswerTr: 'Ekmek ve yumurta' },
      { question: 'Who sings songs in the market?', options: ['A bard (dengbêj)', 'A teacher', 'A child', 'A shepherd'], correctAnswer: 'A bard (dengbêj)', questionTr: 'Pazarda kim şarkı söylüyor?', optionsTr: ['Bir dengbêj (ozan)', 'Bir öğretmen', 'Bir çocuk', 'Bir çoban'], correctAnswerTr: 'Bir dengbêj (ozan)' },
    ],
  },
  {
    id: 's14',
    title: 'Avahîsaz Evîn',
    titleEn: 'Evîn the Architect',
    level: 'beginner',
    description: 'A short, warm story about Evîn, a kind architect.',
    titleTr: 'Mimar Evîn',
    descriptionTr: 'Nazik bir mimar olan Evîn hakkında kısa, sıcak bir hikâye.',
    icon: 'business',
    accent: '#9C5D7C',
    paragraphs: [
      [
        { ku: 'Evîn', en: 'Evîn', tr: 'Evîn' }, { ku: 'avahîsazek', en: 'an architect', tr: 'bir mimar' },
        { ku: 'e.', en: 'is.', tr: '…dır.',
          sentence: { en: 'Evîn is an architect.', tr: 'Evîn bir mimardır.' } },
      ],
      [
        { ku: 'Ew', en: 'She', tr: 'O' }, { ku: 'jineke', en: 'a woman', tr: 'bir kadın' }, { ku: 'jîr', en: 'clever', tr: 'akıllı' },
        { ku: 'û', en: 'and', tr: 've' }, { ku: 'dilovan', en: 'kind', tr: 'iyi kalpli' }, { ku: 'e.', en: 'is.', tr: '…dır.',
          sentence: { en: 'She is a clever and kind woman.', tr: 'Akıllı ve iyi kalpli bir kadındır.' } },
      ],
      [
        { ku: 'Ew', en: 'She', tr: 'O' }, { ku: 'xaniyên', en: 'houses', tr: 'evler' }, { ku: 'spehî', en: 'beautiful', tr: 'güzel' },
        { ku: 'çêdike.', en: 'builds.', tr: 'yapar.',
          sentence: { en: 'She builds beautiful houses.', tr: 'Güzel evler yapar.' } },
      ],
      [
        { ku: 'Ji', en: 'For', tr: '…için' }, { ku: 'bo', en: '(for)', tr: '(için)' }, { ku: 'wê,', en: 'her,', tr: 'onun,' },
        { ku: 'her', en: 'every', tr: 'her' }, { ku: 'avahî', en: 'building', tr: 'bina' }, { ku: 'çîrokek', en: 'a story', tr: 'bir hikâye' },
        { ku: 'e.', en: 'is.', tr: '…dir.',
          sentence: { en: 'For her, every building is a story.', tr: 'Onun için her bina bir hikâyedir.' } },
      ],
      [
        { ku: 'Ew', en: 'She', tr: 'O' }, { ku: 'ji', en: 'from', tr: '…dan' }, { ku: 'çiyayên', en: 'the mountains of', tr: 'dağları (…in)' },
        { ku: 'Kurdistanê', en: 'Kurdistan', tr: 'Kürdistan' }, { ku: 'îlham', en: 'inspiration', tr: 'ilham' },
        { ku: 'digire.', en: 'takes.', tr: 'alır.',
          sentence: { en: 'She takes inspiration from the mountains of Kurdistan.', tr: 'Kürdistan’ın dağlarından ilham alır.' } },
      ],
      [
        { ku: 'Evîn', en: 'Evîn', tr: 'Evîn' }, { ku: 'hertim', en: 'always', tr: 'her zaman' }, { ku: 'alîkariya', en: 'the help of', tr: 'yardım' },
        { ku: 'me', en: 'us', tr: 'bize' }, { ku: 'dike.', en: 'does.', tr: 'eder.',
          sentence: { en: 'Evîn always helps us.', tr: 'Evîn bize her zaman yardım eder.' } },
      ],
      [
        { ku: 'Spas', en: 'Thank you', tr: 'Teşekkürler' }, { ku: 'ji', en: 'to', tr: '(…e)' }, { ku: 'te', en: 'you', tr: 'sana' },
        { ku: 're,', en: '(to),', tr: '(…e),' }, { ku: 'Evîn!', en: 'Evîn!', tr: 'Evîn!',
          sentence: { en: 'Thank you, Evîn!', tr: 'Sana teşekkürler, Evîn!' } },
      ],
    ],
    comprehensionQuestions: [
      { question: "What is Evîn's job?", options: ['Architect', 'Doctor', 'Teacher', 'Singer'], correctAnswer: 'Architect', questionTr: 'Evîn’in mesleği nedir?', optionsTr: ['Mimar', 'Doktor', 'Öğretmen', 'Şarkıcı'], correctAnswerTr: 'Mimar' },
      { question: 'What does Evîn build?', options: ['Beautiful houses', 'Cars', 'Songs', 'Food'], correctAnswer: 'Beautiful houses', questionTr: 'Evîn ne inşa eder?', optionsTr: ['Güzel evler', 'Arabalar', 'Şarkılar', 'Yemek'], correctAnswerTr: 'Güzel evler' },
      { question: 'Where does Evîn get her inspiration?', options: ['The mountains of Kurdistan', 'The sea', 'Books', 'The city'], correctAnswer: 'The mountains of Kurdistan', questionTr: 'Evîn nereden ilham alır?', optionsTr: ['Kürdistan’ın dağlarından', 'Denizden', 'Kitaplardan', 'Şehirden'], correctAnswerTr: 'Kürdistan’ın dağlarından' },
    ],
  },
  {
    id: 's1',
    title: 'Mala Me',
    titleEn: 'Our Home',
    level: 'beginner',
    description: 'A simple story about a family and their home.',
    titleTr: 'Bizim Evimiz',
    descriptionTr: 'Bir aile ve evleri hakkında basit bir hikâye.',
    icon: 'home',
    accent: '#8A5A38',
    paragraphs: [
      [
        { ku: 'Mala', en: 'home (of)', tr: 'ev (…in)' }, { ku: 'me', en: 'our', tr: 'bizim' }, { ku: 'li', en: 'in', tr: '…de' },
        { ku: 'gundekî', en: 'a village', tr: 'bir köy' }, { ku: 'biçûk', en: 'small', tr: 'küçük' }, { ku: 'e.', en: 'is.', isPunctuation: false, tr: '…dir.',
          sentence: { en: 'Our home is in a small village.', tr: 'Evimiz küçük bir köydedir.' } },
      ],
      [
        { ku: 'Bavê', en: 'father (of)', tr: 'baba (…in)' }, { ku: 'min', en: 'my', tr: 'benim' }, { ku: 'mamoste', en: 'teacher', tr: 'öğretmen' },
        { ku: 'ye.', en: 'is.', tr: '…dir.',
          sentence: { en: 'My father is a teacher.', tr: 'Babam öğretmendir.' } },
        { ku: 'Ew', en: 'He', tr: 'O' }, { ku: 'her', en: 'every', tr: 'her' },
        { ku: 'roj', en: 'day', tr: 'gün' }, { ku: 'diçe', en: 'goes', tr: 'gider' }, { ku: 'dibistanê.', en: 'school.', tr: 'okula.',
          sentence: { en: 'He goes to school every day.', tr: 'Her gün okula gider.' } },
      ],
      [
        { ku: 'Diya', en: 'mother (of)', tr: 'anne (…in)' }, { ku: 'min', en: 'my', tr: 'benim' }, { ku: 'nan', en: 'bread', tr: 'ekmek' },
        { ku: 'çêdike.', en: 'makes.', tr: 'yapar.',
          sentence: { en: 'My mother makes bread.', tr: 'Annem ekmek yapar.' } },
        { ku: 'Nanê', en: 'bread (of)', tr: 'ekmeği (…in)' }, { ku: 'wê', en: 'her', tr: 'onun' },
        { ku: 'pir', en: 'very', tr: 'çok' }, { ku: 'xweş', en: 'nice', tr: 'güzel' }, { ku: 'e.', en: 'is.', tr: '…dir.',
          sentence: { en: 'Her bread is very nice.', tr: 'Ekmeği çok güzeldir.' } },
      ],
      [
        { ku: 'Du', en: 'Two', tr: 'İki' }, { ku: 'bira', en: 'brothers', tr: 'erkek kardeş' },
        { ku: 'û', en: 'and', tr: 've' }, { ku: 'xwişkeke', en: 'a sister', tr: 'bir kız kardeş' },
        { ku: 'min', en: 'of mine', tr: 'benim' }, { ku: 'hene.', en: 'there are. (= I have)', tr: 'var.',
          sentence: { en: 'I have two brothers and a sister.', tr: 'İki erkek kardeşim ve bir kız kardeşim var.' } },
      ],
      [
        { ku: 'Birayê', en: 'brother (of)', tr: 'erkek kardeş (…in)' }, { ku: 'min', en: 'my', tr: 'benim' }, { ku: 'ê', en: '(the)', tr: '(olan)' },
        { ku: 'mezin', en: 'big', tr: 'büyük' }, { ku: 'li', en: 'in', tr: '…de' }, { ku: 'bajarê', en: 'city (of)', tr: 'şehri (…in)' },
        { ku: 'Diyarbekirê', en: 'Diyarbakir', tr: 'Diyarbakır' }, { ku: 'dixwîne.', en: 'studies.', tr: 'okuyor.',
          sentence: { en: 'My big brother studies in the city of Diyarbakir.', tr: 'Büyük erkek kardeşim Diyarbakır şehrinde okuyor.' } },
      ],
      [
        { ku: 'Xwişka', en: 'sister (of)', tr: 'kız kardeş (…in)' }, { ku: 'min', en: 'my', tr: 'benim' }, { ku: 'hê', en: 'still', tr: 'hâlâ' },
        { ku: 'biçûk', en: 'small', tr: 'küçük' }, { ku: 'e.', en: 'is.', tr: '…tür.',
          sentence: { en: 'My sister is still small.', tr: 'Kız kardeşim hâlâ küçüktür.' } },
        { ku: 'Ew', en: 'She', tr: 'O' },
        { ku: 'pir', en: 'very', tr: 'çok' }, { ku: 'delal', en: 'lovely', tr: 'sevimli' }, { ku: 'e.', en: 'is.', tr: '…dir.',
          sentence: { en: 'She is very lovely.', tr: 'Çok sevimlidir.' } },
      ],
      [
        { ku: 'Em', en: 'We', tr: 'Biz' }, { ku: 'li', en: 'at', tr: '…de' }, { ku: 'malê', en: 'home', tr: 'ev' },
        { ku: 'bi', en: 'with', tr: 'ile' }, { ku: 'hev', en: 'each other', tr: 'birbiri' }, { ku: 're', en: 'together', tr: 'birlikte' },
        { ku: 'çay', en: 'tea', tr: 'çay' }, { ku: 'vedixwin.', en: 'drink.', tr: 'içeriz.',
          sentence: { en: 'We drink tea together at home.', tr: 'Evde birlikte çay içeriz.' } },
        { ku: 'Jiyana', en: 'life (of)', tr: 'hayat (…in)' }, { ku: 'me', en: 'our', tr: 'bizim' }, { ku: 'xweş', en: 'nice', tr: 'güzel' },
        { ku: 'e.', en: 'is.', tr: '…dir.',
          sentence: { en: 'Our life is nice.', tr: 'Hayatımız güzeldir.' } },
      ],
    ],
    comprehensionQuestions: [
      { question: 'Where is their home?', options: ['In a small village', 'In a big city', 'Near the sea', 'In the mountains'], correctAnswer: 'In a small village', questionTr: 'Evleri nerede?', optionsTr: ['Küçük bir köyde', 'Büyük bir şehirde', 'Deniz kenarında', 'Dağlarda'], correctAnswerTr: 'Küçük bir köyde' },
      { question: 'What does the father do?', options: ['He is a teacher', 'He is a farmer', 'He is a doctor', 'He is a shopkeeper'], correctAnswer: 'He is a teacher', questionTr: 'Baba ne iş yapar?', optionsTr: ['Öğretmendir', 'Çiftçidir', 'Doktordur', 'Dükkâncıdır'], correctAnswerTr: 'Öğretmendir' },
      { question: 'What does the mother make?', options: ['Bread', 'Tea', 'Cheese', 'Soup'], correctAnswer: 'Bread', questionTr: 'Anne ne yapar?', optionsTr: ['Ekmek', 'Çay', 'Peynir', 'Çorba'], correctAnswerTr: 'Ekmek' },
    ],
  },
  {
    id: 's12',
    title: 'Firoşkar Alî',
    titleEn: 'Ali the Seller',
    level: 'beginner',
    description: 'A story about Ali, a cheerful seller in the market.',
    titleTr: 'Satıcı Ali',
    descriptionTr: 'Çarşıdaki neşeli satıcı Ali hakkında bir hikâye.',
    icon: 'storefront',
    accent: '#C0862E',
    paragraphs: [
      [
        { ku: 'Alî', en: 'Ali', tr: 'Ali' }, { ku: 'firoşkarekî', en: 'a seller', tr: 'bir satıcı' },
        { ku: 'dilgeş', en: 'cheerful', tr: 'neşeli' }, { ku: 'e.', en: 'is.', tr: '…dır.',
          sentence: { en: 'Ali is a cheerful seller.', tr: 'Ali neşeli bir satıcıdır.' } },
      ],
      [
        { ku: 'Dikaneke', en: 'A shop', tr: 'Bir dükkân' }, { ku: 'wî', en: 'of his', tr: 'onun' }, { ku: 'li', en: 'in', tr: '…da' },
        { ku: 'sûkê', en: 'the market', tr: 'çarşı' }, { ku: 'heye.', en: 'there is.', tr: 'var.',
          sentence: { en: 'He has a shop in the market.', tr: 'Çarşıda bir dükkânı var.' } },
      ],
      [
        { ku: 'Ew', en: 'He', tr: 'O' }, { ku: 'fêkî', en: 'fruit', tr: 'meyve' }, { ku: 'û', en: 'and', tr: 've' },
        { ku: 'sebzeyan', en: 'vegetables', tr: 'sebzeler' }, { ku: 'difiroşe.', en: 'sells.', tr: 'satar.',
          sentence: { en: 'He sells fruit and vegetables.', tr: 'Meyve ve sebze satar.' } },
      ],
      [
        { ku: 'Sêv,', en: 'Apples,', tr: 'Elmalar,' }, { ku: 'tirî', en: 'grapes', tr: 'üzümler' }, { ku: 'û', en: 'and', tr: 've' },
        { ku: 'firingiyên', en: 'tomatoes (of)', tr: 'domatesleri (…in)' }, { ku: 'wî', en: 'his', tr: 'onun' },
        { ku: 'pir', en: 'very', tr: 'çok' }, { ku: 'taze', en: 'fresh', tr: 'taze' }, { ku: 'ne.', en: 'are.', tr: '…dir.',
          sentence: { en: 'His apples, grapes and tomatoes are very fresh.', tr: 'Elmaları, üzümleri ve domatesleri çok tazedir.' } },
      ],
      [
        { ku: 'Mişterî', en: 'Customers', tr: 'Müşteriler' }, { ku: 'her', en: 'every', tr: 'her' }, { ku: 'roj', en: 'day', tr: 'gün' },
        { ku: 'tên', en: 'come', tr: 'gelir' }, { ku: 'dikana', en: 'shop (of)', tr: 'dükkânına (…in)' }, { ku: 'wî.', en: 'his.', tr: 'onun.',
          sentence: { en: 'Customers come to his shop every day.', tr: 'Müşteriler her gün onun dükkânına gelir.' } },
      ],
      [
        { ku: 'Alî', en: 'Ali', tr: 'Ali' }, { ku: 'bi', en: 'with', tr: 'ile' }, { ku: 'kêfxweşî', en: 'joy', tr: 'neşe' },
        { ku: 'bi', en: 'with', tr: 'ile' }, { ku: 'wan', en: 'them', tr: 'onlar' }, { ku: 're', en: '(with)', tr: '(ile)' },
        { ku: 'diaxive.', en: 'talks.', tr: 'konuşur.',
          sentence: { en: 'Ali talks with them joyfully.', tr: 'Ali onlarla neşeyle konuşur.' } },
      ],
      [
        { ku: 'Bazara', en: 'business, trade (of)', tr: 'ticareti (…in)' }, { ku: 'wî', en: 'his', tr: 'onun' }, { ku: 'her', en: 'every', tr: 'her' },
        { ku: 'tim', en: 'time', tr: 'zaman' }, { ku: 'baş', en: 'good', tr: 'iyi' }, { ku: 'e.', en: 'is.', tr: '…dir.',
          sentence: { en: 'His business is always good.', tr: 'Ticareti her zaman iyidir.' } },
      ],
    ],
    comprehensionQuestions: [
      { question: "What is Ali's job?", options: ['He is a seller', 'He is a doctor', 'He is a teacher', 'He is a driver'], correctAnswer: 'He is a seller', questionTr: 'Ali’nin mesleği nedir?', optionsTr: ['Satıcıdır', 'Doktordur', 'Öğretmendir', 'Şofördür'], correctAnswerTr: 'Satıcıdır' },
      { question: 'What does Ali sell?', options: ['Fruit and vegetables', 'Cars', 'Clothes', 'Books'], correctAnswer: 'Fruit and vegetables', questionTr: 'Ali ne satar?', optionsTr: ['Meyve ve sebze', 'Araba', 'Giysi', 'Kitap'], correctAnswerTr: 'Meyve ve sebze' },
      { question: "Where is Ali's shop?", options: ['In the market', 'By the sea', 'In a school', 'In a village'], correctAnswer: 'In the market', questionTr: 'Ali’nin dükkânı nerede?', optionsTr: ['Çarşıda', 'Deniz kenarında', 'Okulda', 'Köyde'], correctAnswerTr: 'Çarşıda' },
    ],
  },
  {
    id: 's11',
    title: 'Bijîşk Kanî',
    titleEn: 'Kani the Doctor',
    level: 'beginner',
    description: 'A story about Kani, a kind and skilled Kurdish doctor.',
    titleTr: 'Doktor Kanî',
    descriptionTr: 'İyi kalpli ve yetenekli Kürt doktor Kanî hakkında bir hikâye.',
    icon: 'pulse',
    accent: '#2E7D6E',
    paragraphs: [
      [
        { ku: 'Kanî', en: 'Kani', tr: 'Kanî' }, { ku: 'bijîşkeke', en: 'a doctor', tr: 'bir doktor' },
        { ku: 'jêhatî', en: 'skilled', tr: 'yetenekli' }, { ku: 'ye.', en: 'is.', tr: '…dur.',
          sentence: { en: 'Kani is a skilled doctor.', tr: 'Kanî yetenekli bir doktordur.' } },
      ],
      [
        { ku: 'Ew', en: 'She', tr: 'O' }, { ku: 'li', en: 'at', tr: '…de' },
        { ku: 'nexweşxaneyê', en: 'the hospital', tr: 'hastane' }, { ku: 'kar', en: 'work', tr: 'iş' }, { ku: 'dike.', en: 'does.', tr: 'yapar.',
          sentence: { en: 'She works at the hospital.', tr: 'Hastanede çalışır.' } },
      ],
      [
        { ku: 'Her', en: 'Every', tr: 'Her' }, { ku: 'roj', en: 'day', tr: 'gün' }, { ku: 'gelek', en: 'many', tr: 'birçok' },
        { ku: 'nexweş', en: 'patients', tr: 'hasta' }, { ku: 'tên', en: 'come', tr: 'gelir' }, { ku: 'cem', en: 'to', tr: 'yanına' },
        { ku: 'wê.', en: 'her.', tr: 'onun.',
          sentence: { en: 'Every day many patients come to her.', tr: 'Her gün birçok hasta onun yanına gelir.' } },
      ],
      [
        { ku: 'Kanî', en: 'Kani', tr: 'Kanî' }, { ku: 'bi', en: 'with', tr: 'ile' }, { ku: 'dilovanî', en: 'kindness', tr: 'şefkat' },
        { ku: 'li', en: 'at', tr: '…a' }, { ku: 'wan', en: 'them', tr: 'onlar' }, { ku: 'dinêre.', en: 'looks.', tr: 'bakar.',
          sentence: { en: 'Kani looks at them with kindness.', tr: 'Kanî onlara şefkatle bakar.' } },
      ],
      [
        { ku: 'Ew', en: 'She', tr: 'O' }, { ku: 'derman', en: 'medicine', tr: 'ilaç' }, { ku: 'dide', en: 'gives', tr: 'verir' },
        { ku: 'nexweşan.', en: 'to the patients.', tr: 'hastalara.',
          sentence: { en: 'She gives medicine to the patients.', tr: 'Hastalara ilaç verir.' } },
      ],
      [
        { ku: 'Nexweş', en: 'The patients', tr: 'Hastalar' }, { ku: 'sax', en: 'healthy', tr: 'sağlıklı' }, { ku: 'dibin', en: 'become', tr: 'olur' },
        { ku: 'û', en: 'and', tr: 've' }, { ku: 'vedigerin', en: 'return', tr: 'döner' }, { ku: 'malê.', en: 'home.', tr: 'eve.',
          sentence: { en: 'The patients get well and return home.', tr: 'Hastalar iyileşir ve eve döner.' } },
      ],
      [
        { ku: 'Herkes', en: 'Everyone', tr: 'Herkes' }, { ku: 'ji', en: 'with', tr: '…den' }, { ku: 'Kaniyê', en: 'Kani', tr: 'Kanî' },
        { ku: 'razî', en: 'pleased', tr: 'memnun' }, { ku: 'ye.', en: 'is.', tr: '…dur.',
          sentence: { en: 'Everyone is pleased with Kani.', tr: 'Herkes Kanî’den memnundur.' } },
      ],
    ],
    comprehensionQuestions: [
      { question: "What is Kani's job?", options: ['She is a doctor', 'She is a teacher', 'She is an artist', 'She is a seller'], correctAnswer: 'She is a doctor', questionTr: 'Kanî’nin mesleği nedir?', optionsTr: ['Doktordur', 'Öğretmendir', 'Sanatçıdır', 'Satıcıdır'], correctAnswerTr: 'Doktordur' },
      { question: 'Where does Kani work?', options: ['At the hospital', 'At a school', 'In a shop', 'At home'], correctAnswer: 'At the hospital', questionTr: 'Kanî nerede çalışır?', optionsTr: ['Hastanede', 'Okulda', 'Dükkânda', 'Evde'], correctAnswerTr: 'Hastanede' },
      { question: 'What does Kani give the patients?', options: ['Medicine', 'Bread', 'Money', 'Books'], correctAnswer: 'Medicine', questionTr: 'Kanî hastalara ne verir?', optionsTr: ['İlaç', 'Ekmek', 'Para', 'Kitap'], correctAnswerTr: 'İlaç' },
    ],
  },
  {
    id: 's10',
    title: 'Hunermend Adem',
    titleEn: 'Adem the Artist',
    level: 'beginner',
    description: 'A short story about Adem, a young Kurdish painter.',
    titleTr: 'Ressam Adem',
    descriptionTr: 'Genç Kürt ressam Adem hakkında kısa bir hikâye.',
    icon: 'color-palette',
    accent: '#A65C4A',
    paragraphs: [
      [
        { ku: 'Adem', en: 'Adem', tr: 'Adem' }, { ku: 'hunermendekî', en: 'an artist', tr: 'bir sanatçı' },
        { ku: 'ciwan', en: 'young', tr: 'genç' }, { ku: 'e.', en: 'is.', tr: '…dır.',
          sentence: { en: 'Adem is a young artist.', tr: 'Adem genç bir sanatçıdır.' } },
      ],
      [
        { ku: 'Ew', en: 'He', tr: 'O' }, { ku: 'li', en: 'in', tr: '…de' }, { ku: 'bajarê', en: 'city (of)', tr: 'şehri (…in)' },
        { ku: 'Amedê', en: 'Amed (Diyarbakir)', tr: 'Amed (Diyarbakır)' }, { ku: 'dijî.', en: 'lives.', tr: 'yaşar.',
          sentence: { en: 'He lives in the city of Amed (Diyarbakir).', tr: 'Amed (Diyarbakır) şehrinde yaşar.' } },
      ],
      [
        { ku: 'Adem', en: 'Adem', tr: 'Adem' }, { ku: 'her', en: 'every', tr: 'her' }, { ku: 'roj', en: 'day', tr: 'gün' },
        { ku: 'wêneyan', en: 'paintings', tr: 'resimler' }, { ku: 'çêdike.', en: 'makes.', tr: 'yapar.',
          sentence: { en: 'Adem makes paintings every day.', tr: 'Adem her gün resim yapar.' } },
      ],
      [
        { ku: 'Ew', en: 'He', tr: 'O' }, { ku: 'ji', en: 'of', tr: '…ı' }, { ku: 'çiyayan', en: 'mountains', tr: 'dağlar' },
        { ku: 'û', en: 'and', tr: 've' }, { ku: 'gulan', en: 'flowers', tr: 'çiçekler' },
        { ku: 'hez', en: 'loves', tr: 'sever' }, { ku: 'dike.', en: '(does).', tr: '(eder).',
          sentence: { en: 'He loves mountains and flowers.', tr: 'Dağları ve çiçekleri sever.' } },
      ],
      [
        { ku: 'Rengên', en: 'colors (of)', tr: 'renkleri (…in)' }, { ku: 'wî', en: 'his', tr: 'onun' },
        { ku: 'sor,', en: 'red,', tr: 'kırmızı,' }, { ku: 'kesk', en: 'green', tr: 'yeşil' }, { ku: 'û', en: 'and', tr: 've' },
        { ku: 'zer', en: 'yellow', tr: 'sarı' }, { ku: 'in.', en: 'are.', tr: '…dır.',
          sentence: { en: 'His colors are red, green and yellow.', tr: 'Renkleri kırmızı, yeşil ve sarıdır.' } },
      ],
      [
        { ku: 'Mirov', en: 'People', tr: 'İnsanlar' }, { ku: 'ji', en: 'from', tr: '…den' }, { ku: 'gelek', en: 'many', tr: 'birçok' },
        { ku: 'deran', en: 'places', tr: 'yerler' }, { ku: 'tên', en: 'come', tr: 'gelir' }, { ku: 'û', en: 'and', tr: 've' },
        { ku: 'wêneyên', en: 'paintings (of)', tr: 'resimleri (…in)' }, { ku: 'wî', en: 'his', tr: 'onun' },
        { ku: 'dibînin.', en: 'see.', tr: 'görür.',
          sentence: { en: 'People come from many places and see his paintings.', tr: 'İnsanlar birçok yerden gelir ve onun resimlerini görür.' } },
      ],
      [
        { ku: 'Adem', en: 'Adem', tr: 'Adem' }, { ku: 'bi', en: 'with', tr: 'ile' }, { ku: 'hunera', en: 'art (of)', tr: 'sanatı (…in)' },
        { ku: 'xwe', en: 'his own', tr: 'kendi' }, { ku: 'pir', en: 'very', tr: 'çok' },
        { ku: 'kêfxweş', en: 'happy', tr: 'mutlu' }, { ku: 'e.', en: 'is.', tr: '…dur.',
          sentence: { en: 'Adem is very happy with his art.', tr: 'Adem kendi sanatıyla çok mutludur.' } },
      ],
    ],
    comprehensionQuestions: [
      { question: "What is Adem's job?", options: ['He is an artist', 'He is a doctor', 'He is a teacher', 'He is a farmer'], correctAnswer: 'He is an artist', questionTr: 'Adem’in mesleği nedir?', optionsTr: ['Sanatçıdır', 'Doktordur', 'Öğretmendir', 'Çiftçidir'], correctAnswerTr: 'Sanatçıdır' },
      { question: 'Where does Adem live?', options: ['In Amed', 'In Istanbul', 'In a village', 'By the sea'], correctAnswer: 'In Amed', questionTr: 'Adem nerede yaşar?', optionsTr: ['Amed’de', 'İstanbul’da', 'Bir köyde', 'Deniz kenarında'], correctAnswerTr: 'Amed’de' },
      { question: 'What does Adem love?', options: ['Mountains and flowers', 'The sea', 'Cars', 'Music'], correctAnswer: 'Mountains and flowers', questionTr: 'Adem neyi sever?', optionsTr: ['Dağları ve çiçekleri', 'Denizi', 'Arabaları', 'Müziği'], correctAnswerTr: 'Dağları ve çiçekleri' },
    ],
  },
  {
    id: 's8',
    title: 'Çar Demsalên Salê',
    titleEn: 'The Four Seasons',
    level: 'beginner',
    description: 'How the year turns through the four seasons.',
    titleTr: 'Dört Mevsim',
    descriptionTr: 'Yılın dört mevsim boyunca nasıl döndüğü.',
    icon: 'partly-sunny',
    accent: '#3E7C8C',
    paragraphs: [
      [
        { ku: 'Di', en: 'In', tr: '…da' }, { ku: 'salê', en: 'the year', tr: 'yıl' }, { ku: 'de', en: '(in)', tr: '(…da)' },
        { ku: 'çar', en: 'four', tr: 'dört' }, { ku: 'demsal', en: 'seasons', tr: 'mevsim' },
        { ku: 'hene.', en: 'there are.', tr: 'vardır.',
          sentence: { en: 'There are four seasons in the year.', tr: 'Yılda dört mevsim vardır.' } },
      ],
      [
        { ku: 'Di', en: 'In', tr: '…da' }, { ku: 'biharê', en: 'spring', tr: 'ilkbahar' }, { ku: 'de,', en: '(in),', tr: '(…da),' },
        { ku: 'gul', en: 'flowers', tr: 'çiçekler' }, { ku: 'vedibin', en: 'bloom', tr: 'açar' }, { ku: 'û', en: 'and', tr: 've' },
        { ku: 'erd', en: 'the earth', tr: 'yeryüzü' }, { ku: 'kesk', en: 'green', tr: 'yeşil' }, { ku: 'dibe.', en: 'becomes.', tr: 'olur.',
          sentence: { en: 'In spring, flowers bloom and the earth turns green.', tr: 'İlkbaharda çiçekler açar ve yeryüzü yeşerir.' } },
      ],
      [
        { ku: 'Havîn', en: 'Summer', tr: 'Yaz' }, { ku: 'germ', en: 'hot', tr: 'sıcak' }, { ku: 'e;', en: 'is;', tr: '…tır;' },
        { ku: 'roj', en: 'the days', tr: 'günler' }, { ku: 'dirêj', en: 'long', tr: 'uzun' }, { ku: 'dibin.', en: 'become.', tr: 'olur.',
          sentence: { en: 'Summer is hot; the days get long.', tr: 'Yaz sıcaktır; günler uzar.' } },
      ],
      [
        { ku: 'Di', en: 'In', tr: '…da' }, { ku: 'payîzê', en: 'autumn', tr: 'sonbahar' }, { ku: 'de,', en: '(in),', tr: '(…da),' },
        { ku: 'pelên', en: 'the leaves (of)', tr: 'yaprakları' }, { ku: 'daran', en: 'the trees', tr: 'ağaçların' },
        { ku: 'zer', en: 'yellow', tr: 'sarı' }, { ku: 'dibin.', en: 'become.', tr: 'olur.',
          sentence: { en: 'In autumn, the leaves of the trees turn yellow.', tr: 'Sonbaharda ağaçların yaprakları sararır.' } },
      ],
      [
        { ku: 'Zivistan', en: 'Winter', tr: 'Kış' }, { ku: 'sar', en: 'cold', tr: 'soğuk' }, { ku: 'e', en: 'is', tr: '…tur' },
        { ku: 'û', en: 'and', tr: 've' }, { ku: 'berf', en: 'snow', tr: 'kar' }, { ku: 'dibare.', en: 'falls.', tr: 'yağar.',
          sentence: { en: 'Winter is cold and snow falls.', tr: 'Kış soğuktur ve kar yağar.' } },
      ],
      [
        { ku: 'Her', en: 'Each', tr: 'Her' }, { ku: 'demsal', en: 'season', tr: 'mevsim' }, { ku: 'rengek', en: 'a color', tr: 'bir renk' },
        { ku: 'û', en: 'and', tr: 've' }, { ku: 'xweşiyekê', en: 'a beauty', tr: 'bir güzellik' }, { ku: 'tîne.', en: 'brings.', tr: 'getirir.',
          sentence: { en: 'Each season brings a color and a beauty.', tr: 'Her mevsim bir renk ve bir güzellik getirir.' } },
      ],
    ],
    comprehensionQuestions: [
      { question: 'How many seasons does the year have?', options: ['Four', 'Two', 'Three', 'Five'], correctAnswer: 'Four', questionTr: 'Yılın kaç mevsimi vardır?', optionsTr: ['Dört', 'İki', 'Üç', 'Beş'], correctAnswerTr: 'Dört' },
      { question: 'What happens in autumn?', options: ['The leaves turn yellow', 'Flowers bloom', 'Snow falls', 'The days get longer'], correctAnswer: 'The leaves turn yellow', questionTr: 'Sonbaharda ne olur?', optionsTr: ['Yapraklar sararır', 'Çiçekler açar', 'Kar yağar', 'Günler uzar'], correctAnswerTr: 'Yapraklar sararır' },
      { question: 'What falls in winter?', options: ['Snow', 'Rain', 'Leaves', 'Flowers'], correctAnswer: 'Snow', questionTr: 'Kışın ne yağar?', optionsTr: ['Kar', 'Yağmur', 'Yapraklar', 'Çiçekler'], correctAnswerTr: 'Kar' },
    ],
  },
  {
    id: 's7',
    title: 'Şivan û Pez',
    titleEn: 'The Shepherd and the Flock',
    level: 'intermediate',
    description: 'A day in the life of a shepherd in the highlands.',
    titleTr: 'Çoban ile Sürü',
    descriptionTr: 'Yaylalardaki bir çobanın günlük yaşamı.',
    icon: 'leaf',
    accent: '#6B8E4E',
    paragraphs: [
      [
        { ku: 'Şivan', en: 'The shepherd', tr: 'Çoban' }, { ku: 'her', en: 'every', tr: 'her' }, { ku: 'sibe', en: 'morning', tr: 'sabah' },
        { ku: 'pezê', en: 'the flock (of)', tr: 'sürü' }, { ku: 'xwe', en: 'his', tr: 'kendi' }, { ku: 'dibe', en: 'takes', tr: 'götürür' },
        { ku: 'çolê.', en: '(to) the pasture.', tr: 'otlağa.',
          sentence: { en: 'Every morning the shepherd takes his flock to the pasture.', tr: 'Çoban her sabah sürüsünü otlağa götürür.' } },
      ],
      [
        { ku: 'Pez', en: 'The sheep', tr: 'Koyunlar' }, { ku: 'li', en: 'on', tr: '…de' }, { ku: 'ser', en: 'top (of)', tr: 'üstü' },
        { ku: 'çiyan', en: 'the mountains', tr: 'dağların' }, { ku: 'diçêrin.', en: 'graze.', tr: 'otlar.',
          sentence: { en: 'The sheep graze on top of the mountains.', tr: 'Koyunlar dağların üstünde otlar.' } },
      ],
      [
        { ku: 'Kûçikê', en: 'The dog (of)', tr: 'Köpeği' }, { ku: 'şivan', en: 'the shepherd', tr: 'çobanın' },
        { ku: 'li', en: 'over', tr: '…ye' }, { ku: 'pez', en: 'the flock', tr: 'sürü' }, { ku: 'dinêre.', en: 'watches.', tr: 'bakar.',
          sentence: { en: 'The shepherd’s dog watches over the flock.', tr: 'Çobanın köpeği sürüye bakar.' } },
      ],
      [
        { ku: 'Dema', en: 'When', tr: 'Ne zaman' }, { ku: 'ku', en: 'that', tr: 'ki' }, { ku: 'gur', en: 'a wolf', tr: 'bir kurt' },
        { ku: 'tê,', en: 'comes,', tr: 'gelir,' }, { ku: 'kûçik', en: 'the dog', tr: 'köpek' }, { ku: 'direye.', en: 'barks.', tr: 'havlar.',
          sentence: { en: 'When a wolf comes, the dog barks.', tr: 'Bir kurt geldiğinde köpek havlar.' } },
      ],
      [
        { ku: 'Êvarê,', en: 'In the evening,', tr: 'Akşam,' }, { ku: 'şivan', en: 'the shepherd', tr: 'çoban' },
        { ku: 'vedigere', en: 'returns', tr: 'döner' }, { ku: 'gund.', en: '(to) the village.', tr: 'köye.',
          sentence: { en: 'In the evening, the shepherd returns to the village.', tr: 'Akşam çoban köye döner.' } },
      ],
      [
        { ku: 'Jiyana', en: 'The life (of)', tr: 'hayat (…in)' }, { ku: 'şivan', en: 'a shepherd', tr: 'çoban' },
        { ku: 'zehmet', en: 'hard', tr: 'zor' }, { ku: 'e,', en: 'is,', tr: '…dur,' }, { ku: 'lê', en: 'but', tr: 'ama' },
        { ku: 'azad', en: 'free', tr: 'özgür' }, { ku: 'e.', en: 'is.', tr: '…dür.',
          sentence: { en: 'The life of a shepherd is hard, but it is free.', tr: 'Çobanın hayatı zordur ama özgürdür.' } },
      ],
    ],
    comprehensionQuestions: [
      { question: 'Where does the shepherd take the flock?', options: ['To the pasture', 'To the market', 'To the river', 'To the city'], correctAnswer: 'To the pasture', questionTr: 'Çoban sürüyü nereye götürür?', optionsTr: ['Otlağa', 'Pazara', 'Nehre', 'Şehre'], correctAnswerTr: 'Otlağa' },
      { question: 'What does the dog do when a wolf comes?', options: ['It barks', 'It runs away', 'It sleeps', 'It eats'], correctAnswer: 'It barks', questionTr: 'Bir kurt geldiğinde köpek ne yapar?', optionsTr: ['Havlar', 'Kaçar', 'Uyur', 'Yer'], correctAnswerTr: 'Havlar' },
      { question: 'How is the life of a shepherd described?', options: ['Hard but free', 'Easy and rich', 'Short and sad', 'Quiet and lonely'], correctAnswer: 'Hard but free', questionTr: 'Bir çobanın hayatı nasıl betimlenir?', optionsTr: ['Zor ama özgür', 'Kolay ve zengin', 'Kısa ve üzücü', 'Sessiz ve yalnız'], correctAnswerTr: 'Zor ama özgür' },
    ],
  },
  {
    id: 's4',
    title: 'Çiyayên Kurdistanê',
    titleEn: 'The Mountains of Kurdistan',
    level: 'intermediate',
    description: 'A descriptive passage about the landscape of Kurdistan.',
    titleTr: 'Kürdistan’ın Dağları',
    descriptionTr: 'Kürdistan’ın doğası hakkında betimleyici bir metin.',
    icon: 'triangle',
    accent: '#2F6E4F',
    paragraphs: [
      [
        { ku: 'Çiyayên', en: 'mountains (of)', tr: 'dağları (…in)' }, { ku: 'Kurdistanê', en: 'Kurdistan', tr: 'Kürdistan' },
        { ku: 'pir', en: 'very', tr: 'çok' }, { ku: 'bilind', en: 'high', tr: 'yüksek' }, { ku: 'in.', en: 'are.', tr: '…tir.',
          sentence: { en: 'The mountains of Kurdistan are very high.', tr: 'Kürdistan’ın dağları çok yüksektir.' } },
      ],
      [
        { ku: 'Di', en: 'In', tr: '…da' }, { ku: 'biharê', en: 'spring', tr: 'ilkbahar' }, { ku: 'de,', en: '(in),', tr: '(…da),' },
        { ku: 'gul', en: 'flowers', tr: 'çiçekler' }, { ku: 'û', en: 'and', tr: 've' }, { ku: 'giya', en: 'grass', tr: 'çimen' },
        { ku: 'kesk', en: 'green', tr: 'yeşil' }, { ku: 'dibin.', en: 'become.', tr: 'olur.',
          sentence: { en: 'In spring, flowers and grass turn green.', tr: 'İlkbaharda çiçekler ve çimenler yeşerir.' } },
        { ku: 'Av', en: 'Water', tr: 'Su' }, { ku: 'ji', en: 'from', tr: '…dan' }, { ku: 'çiyan', en: 'mountains', tr: 'dağlar' },
        { ku: 'diherike.', en: 'flows.', tr: 'akar.',
          sentence: { en: 'Water flows from the mountains.', tr: 'Dağlardan su akar.' } },
      ],
      [
        { ku: 'Şivan', en: 'Shepherds', tr: 'Çobanlar' },
        { ku: 'pezê', en: 'the sheep (of)', tr: 'koyunlarını' }, { ku: 'xwe', en: 'their (own)', tr: 'kendi' },
        { ku: 'li', en: 'on', tr: '…da' }, { ku: 'zozanan', en: 'meadows', tr: 'yaylalar' },
        { ku: 'diçêrînin.', en: 'graze.', tr: 'otlatır.',
          sentence: { en: 'Shepherds graze their sheep on the meadows.', tr: 'Çobanlar koyunlarını yaylalarda otlatır.' } },
      ],
      [
        { ku: 'Di', en: 'In', tr: '…ın' }, { ku: 'havînê', en: 'summer', tr: 'yaz' }, { ku: 'de,', en: '(in),', tr: '(…ın),' },
        { ku: 'roj', en: 'the sun', tr: 'güneş' }, { ku: 'germ', en: 'warm', tr: 'sıcak' }, { ku: 'e.', en: 'is.', tr: '…tır.',
          sentence: { en: 'In summer, the sun is warm.', tr: 'Yazın güneş sıcaktır.' } },
        { ku: 'Lê', en: 'But', tr: 'Ama' }, { ku: 'li', en: 'on', tr: '…de' }, { ku: 'ser', en: 'top (of)', tr: 'üstü' },
        { ku: 'çiyan', en: 'mountains', tr: 'dağların' }, { ku: 'ba', en: 'wind', tr: 'rüzgâr' },
        { ku: 'hênik', en: 'cool', tr: 'serin' }, { ku: 'e.', en: 'is.', tr: '…dir.',
          sentence: { en: 'But on top of the mountains the wind is cool.', tr: 'Ama dağların üstünde rüzgâr serindir.' } },
      ],
      [
        { ku: 'Di', en: 'In', tr: '…ın' }, { ku: 'zivistanê', en: 'winter', tr: 'kış' }, { ku: 'de,', en: '(in),', tr: '(…ın),' },
        { ku: 'berf', en: 'snow', tr: 'kar' }, { ku: 'dibare.', en: 'falls.', tr: 'yağar.',
          sentence: { en: 'In winter, snow falls.', tr: 'Kışın kar yağar.' } },
        { ku: 'Çiya', en: 'Mountains', tr: 'Dağlar' }, { ku: 'spî', en: 'white', tr: 'beyaz' },
        { ku: 'dibin.', en: 'become.', tr: 'olur.',
          sentence: { en: 'The mountains turn white.', tr: 'Dağlar beyaz olur.' } },
      ],
      [
        { ku: 'Kurd', en: 'Kurds', tr: 'Kürtler' }, { ku: 'dibêjin:', en: 'say:', tr: 'der:' },
        { ku: '"Çiya', en: '"Mountains', tr: '"Dağlar' }, { ku: 'dostên', en: 'friends (of)', tr: 'dostları' },
        { ku: 'kurdan', en: 'Kurds', tr: 'Kürtlerin' }, { ku: 'in."', en: 'are."', tr: '…dur."',
          sentence: { en: 'Kurds say: “Mountains are the friends of the Kurds.”', tr: 'Kürtler der ki: “Dağlar Kürtlerin dostudur.”' } },
      ],
    ],
    comprehensionQuestions: [
      { question: 'What happens in spring?', options: ['Flowers and grass turn green', 'Snow falls', 'It gets very hot', 'The rivers dry up'], correctAnswer: 'Flowers and grass turn green', questionTr: 'İlkbaharda ne olur?', optionsTr: ['Çiçekler ve çimenler yeşerir', 'Kar yağar', 'Hava çok ısınır', 'Nehirler kurur'], correctAnswerTr: 'Çiçekler ve çimenler yeşerir' },
      { question: 'What do shepherds do on the meadows?', options: ['Graze their sheep', 'Plant trees', 'Build houses', 'Hunt wolves'], correctAnswer: 'Graze their sheep', questionTr: 'Çobanlar yaylalarda ne yapar?', optionsTr: ['Koyunlarını otlatır', 'Ağaç diker', 'Ev yapar', 'Kurt avlar'], correctAnswerTr: 'Koyunlarını otlatır' },
      { question: 'What do Kurds say about mountains?', options: ['Mountains are the friends of the Kurds', 'Mountains are dangerous', 'Mountains are cold', 'Mountains are far away'], correctAnswer: 'Mountains are the friends of the Kurds', questionTr: 'Kürtler dağlar hakkında ne der?', optionsTr: ['Dağlar Kürtlerin dostudur', 'Dağlar tehlikelidir', 'Dağlar soğuktur', 'Dağlar uzaktır'], correctAnswerTr: 'Dağlar Kürtlerin dostudur' },
    ],
  },
  {
    id: 's2',
    title: 'Newroz',
    titleEn: 'Newroz — Kurdish New Year',
    level: 'intermediate',
    description: 'A story about the Kurdish celebration of Newroz.',
    titleTr: 'Newroz — Kürt Yeni Yılı',
    descriptionTr: 'Kürtlerin Newroz kutlaması hakkında bir hikâye.',
    icon: 'flame',
    accent: '#E85D00',
    paragraphs: [
      [
        { ku: 'Newroz', en: 'Newroz (Kurdish New Year)', tr: 'Newroz (Kürt Yeni Yılı)' }, { ku: 'cejna', en: 'celebration (of)', tr: 'bayramı (…in)' },
        { ku: 'gelê', en: 'people (of)', tr: 'halkı (…in)' }, { ku: 'kurd', en: 'Kurdish', tr: 'Kürt' }, { ku: 'e.', en: 'is.', tr: '…dır.',
          sentence: { en: 'Newroz is the celebration of the Kurdish people.', tr: 'Newroz, Kürt halkının bayramıdır.' } },
      ],
      [
        { ku: 'Ew', en: 'It', tr: 'O' }, { ku: 'di', en: 'in', tr: '…ta' }, { ku: 'bîst', en: 'twenty', tr: 'yirmi' },
        { ku: 'û', en: 'and', tr: 've' }, { ku: 'yekê', en: 'first (of)', tr: 'bir' }, { ku: 'adarê', en: 'March', tr: 'Mart' },
        { ku: 'de', en: '(in)', tr: '(…ta)' }, { ku: 'tê', en: 'is (literally: comes)', tr: '(edilgen yapar; asıl anlamı: gelir)' }, { ku: 'pîrozkirin.', en: 'celebrated.', tr: 'kutlanır.',
          sentence: { en: 'It is celebrated on the twenty-first of March.', tr: 'Yirmi bir Mart’ta kutlanır.' } },
      ],
      [
        { ku: 'Xelk', en: 'People', tr: 'İnsanlar' }, { ku: 'agir', en: 'fire', tr: 'ateş' }, { ku: 'vêdixin.', en: 'light.', tr: 'yakar.',
          sentence: { en: 'People light a fire.', tr: 'İnsanlar ateş yakar.' } },
        { ku: 'Agir', en: 'Fire', tr: 'Ateş' }, { ku: 'sembola', en: 'symbol (of)', tr: 'sembolü (…in)' },
        { ku: 'ronahiyê', en: 'light', tr: 'aydınlık' }, { ku: 'û', en: 'and', tr: 've' }, { ku: 'azadiyê', en: 'freedom', tr: 'özgürlük' },
        { ku: 'ye.', en: 'is.', tr: '…dür.',
          sentence: { en: 'Fire is the symbol of light and freedom.', tr: 'Ateş, aydınlığın ve özgürlüğün sembolüdür.' } },
      ],
      [
        { ku: 'Keç', en: 'Girls', tr: 'Kızlar' }, { ku: 'û', en: 'and', tr: 've' }, { ku: 'xort', en: 'young men', tr: 'delikanlılar' },
        { ku: 'cil', en: 'clothes', tr: 'giysi' }, { ku: 'û', en: 'and', tr: 've' }, { ku: 'bergên', en: 'garments', tr: 'giysiler' },
        { ku: 'bi', en: 'with', tr: 'ile' }, { ku: 'reng', en: 'color', tr: 'renk' }, { ku: 'li', en: 'on', tr: '(…e)' },
        { ku: 'xwe', en: 'themselves', tr: 'kendilerine' }, { ku: 'dikin.', en: 'put.', tr: 'giyer.',
          sentence: { en: 'Girls and young men put on colorful clothes.', tr: 'Kızlar ve delikanlılar renkli giysiler giyer.' } },
      ],
      [
        { ku: 'Ew', en: 'They', tr: 'Onlar' }, { ku: 'direqisin', en: 'dance', tr: 'dans eder' }, { ku: 'û', en: 'and', tr: 've' },
        { ku: 'stran', en: 'songs', tr: 'şarkılar' }, { ku: 'dibêjin.', en: 'sing.', tr: 'söyler.',
          sentence: { en: 'They dance and sing songs.', tr: 'Dans eder ve şarkı söylerler.' } },
      ],
      [
        { ku: 'Bihar', en: 'Spring', tr: 'Bahar' }, { ku: 'tê', en: 'comes', tr: 'gelir' }, { ku: 'û', en: 'and', tr: 've' },
        { ku: 'dinya', en: 'the world', tr: 'dünya' }, { ku: 'ji', en: 'from', tr: '…den' }, { ku: 'nû', en: 'new', tr: 'yeni' },
        { ku: 've', en: '(anew)', tr: '(yeniden)' }, { ku: 'şîn', en: 'green', tr: 'yeşil' }, { ku: 'dibe.', en: 'becomes.', tr: 'olur.',
          sentence: { en: 'Spring comes and the world turns green again.', tr: 'Bahar gelir ve dünya yeniden yeşerir.' } },
      ],
      [
        { ku: 'Newroz', en: 'Newroz', tr: 'Newroz' }, { ku: 'pîroz', en: 'holy, blessed', tr: 'kutlu, mübarek' },
        { ku: 'be!', en: 'may it be!', tr: 'olsun!',
          sentence: { en: 'Happy Newroz!', tr: 'Newroz kutlu olsun!' } },
      ],
    ],
    comprehensionQuestions: [
      { question: 'When is Newroz celebrated?', options: ['March 21', 'January 1', 'December 25', 'June 15'], correctAnswer: 'March 21', questionTr: 'Newroz ne zaman kutlanır?', optionsTr: ['21 Mart', '1 Ocak', '25 Aralık', '15 Haziran'], correctAnswerTr: '21 Mart' },
      { question: 'What do people light during Newroz?', options: ['Fire', 'Candles', 'Fireworks', 'Lanterns'], correctAnswer: 'Fire', questionTr: 'Newroz’da insanlar ne yakar?', optionsTr: ['Ateş', 'Mum', 'Havai fişek', 'Fener'], correctAnswerTr: 'Ateş' },
      { question: 'What does fire symbolize?', options: ['Light and freedom', 'Warmth and food', 'War and peace', 'Love and family'], correctAnswer: 'Light and freedom', questionTr: 'Ateş neyi simgeler?', optionsTr: ['Aydınlık ve özgürlük', 'Sıcaklık ve yemek', 'Savaş ve barış', 'Sevgi ve aile'], correctAnswerTr: 'Aydınlık ve özgürlük' },
    ],
  },
  {
    id: 's13',
    title: 'Messi û Futbol',
    titleEn: 'Messi and Football',
    level: 'intermediate',
    description: 'A short story about Lionel Messi, the football star.',
    titleTr: 'Messi ve Futbol',
    descriptionTr: 'Futbol yıldızı Lionel Messi hakkında kısa bir hikâye.',
    icon: 'football',
    accent: '#3F6FB0',
    paragraphs: [
      [
        { ku: 'Messi', en: 'Messi', tr: 'Messi' }, { ku: 'yek', en: 'one', tr: 'biri' }, { ku: 'ji', en: 'of', tr: '…dan' },
        { ku: 'baştirîn', en: 'the best', tr: 'en iyi' }, { ku: 'futbolîstên', en: 'footballers (of)', tr: 'futbolcuları (…in)' },
        { ku: 'dinyayê', en: 'the world', tr: 'dünya' }, { ku: 'ye.', en: 'is.', tr: '…dir.',
          sentence: { en: 'Messi is one of the best footballers in the world.', tr: 'Messi, dünyanın en iyi futbolcularından biridir.' } },
      ],
      [
        { ku: 'Ew', en: 'He', tr: 'O' }, { ku: 'ji', en: 'from', tr: '…den' }, { ku: 'welatê', en: 'country (of)', tr: 'ülkesi (…in)' },
        { ku: 'Arjantînê', en: 'Argentina', tr: 'Arjantin' }, { ku: 'ye.', en: 'is.', tr: '…dir.',
          sentence: { en: 'He is from Argentina.', tr: 'O, Arjantin’dendir.' } },
      ],
      [
        { ku: 'Messi', en: 'Messi', tr: 'Messi' }, { ku: 'ji', en: 'from', tr: '…dan' }, { ku: 'zaroktiya', en: 'childhood (of)', tr: 'çocukluğu (…in)' },
        { ku: 'xwe', en: 'his own', tr: 'kendi' }, { ku: 've', en: '(since)', tr: '(beri)' }, { ku: 'bi', en: 'with', tr: 'ile' },
        { ku: 'topê', en: 'the ball', tr: 'top' }, { ku: 'dilîze.', en: 'plays.', tr: 'oynuyor.',
          sentence: { en: 'Messi has played with the ball since his childhood.', tr: 'Messi çocukluğundan beri topla oynuyor.' } },
      ],
      [
        { ku: 'Ew', en: 'He', tr: 'O' }, { ku: 'pir', en: 'very', tr: 'çok' }, { ku: 'bilez', en: 'fast', tr: 'hızlı' },
        { ku: 'e', en: 'is', tr: '…dır' }, { ku: 'û', en: 'and', tr: 've' }, { ku: 'gelek', en: 'many', tr: 'birçok' },
        { ku: 'golan', en: 'goals', tr: 'gol' }, { ku: 'dike.', en: 'scores.', tr: 'atar.',
          sentence: { en: 'He is very fast and scores many goals.', tr: 'Çok hızlıdır ve birçok gol atar.' } },
      ],
      [
        { ku: 'Bi', en: 'By', tr: '…ca' }, { ku: 'milyonan', en: 'millions', tr: 'milyonlar' }, { ku: 'mirov', en: 'people', tr: 'insan' },
        { ku: 'jê', en: 'him', tr: 'onu' }, { ku: 'hez', en: 'love', tr: 'sever' }, { ku: 'dikin.', en: '(do).', tr: '(eder).',
          sentence: { en: 'Millions of people love him.', tr: 'Milyonlarca insan onu sever.' } },
      ],
      [
        { ku: 'Di', en: 'In', tr: '…da' }, { ku: 'sala', en: 'year (of)', tr: 'yılı (…in)' }, { ku: '2022’an', en: '2022', tr: '2022' },
        { ku: 'de,', en: '(in),', tr: '(…da),' }, { ku: 'wî', en: 'he', tr: 'o' }, { ku: 'bi', en: 'with', tr: 'ile' },
        { ku: 'Arjantînê', en: 'Argentina', tr: 'Arjantin' }, { ku: 're', en: '(with)', tr: '(ile)' }, { ku: 'Kûpaya', en: 'Cup (of)', tr: 'Kupası (…in)' },
        { ku: 'Cîhanê', en: 'the World', tr: 'Dünya' }, { ku: 'bi', en: '(to)', tr: '(…e)' }, { ku: 'dest', en: 'hand', tr: 'el' },
        { ku: 'xist.', en: 'won.', tr: 'kazandı.',
          sentence: { en: 'In 2022, he won the World Cup with Argentina.', tr: '2022 yılında Arjantin ile Dünya Kupası’nı kazandı.' } },
      ],
      [
        { ku: 'Messi', en: 'Messi', tr: 'Messi' }, { ku: 'ji', en: 'for', tr: '…için' }, { ku: 'bo', en: '(for)', tr: '(için)' },
        { ku: 'gelek', en: 'many', tr: 'birçok' }, { ku: 'zarokan', en: 'children', tr: 'çocuk' },
        { ku: 'mînakek', en: 'an example', tr: 'bir örnek' }, { ku: 'e.', en: 'is.', tr: '…tir.',
          sentence: { en: 'Messi is an example for many children.', tr: 'Messi birçok çocuk için bir örnektir.' } },
      ],
    ],
    comprehensionQuestions: [
      { question: 'Where is Messi from?', options: ['Argentina', 'Brazil', 'Spain', 'France'], correctAnswer: 'Argentina', questionTr: 'Messi’nin ülkesi neresi?', optionsTr: ['Arjantin', 'Brezilya', 'İspanya', 'Fransa'], correctAnswerTr: 'Arjantin' },
      { question: 'What does Messi play?', options: ['Football', 'Basketball', 'Tennis', 'Music'], correctAnswer: 'Football', questionTr: 'Messi ne oynar?', optionsTr: ['Futbol', 'Basketbol', 'Tenis', 'Müzik'], correctAnswerTr: 'Futbol' },
      { question: 'What did Messi win in 2022?', options: ['The World Cup', 'An Oscar', 'A race', 'Nothing'], correctAnswer: 'The World Cup', questionTr: '2022’de Messi ne kazandı?', optionsTr: ['Dünya Kupası’nı', 'Bir Oscar', 'Bir yarış', 'Hiçbir şey'], correctAnswerTr: 'Dünya Kupası’nı' },
    ],
  },
  {
    id: 's3',
    title: 'Gur û Rovî',
    titleEn: 'The Wolf and the Fox',
    level: 'intermediate',
    description: 'A short fable about a wolf and a fox in the mountains.',
    titleTr: 'Kurt ile Tilki',
    descriptionTr: 'Dağlardaki bir kurt ile tilki hakkında kısa bir fabl.',
    icon: 'paw',
    accent: '#B06A3B',
    paragraphs: [
      [
        { ku: 'Rojekê', en: 'One day', tr: 'Bir gün' }, { ku: 'gurekî', en: 'a wolf', tr: 'bir kurt' },
        { ku: 'birçî', en: 'hungry', tr: 'aç' }, { ku: 'li', en: 'on', tr: '…da' }, { ku: 'çiyê', en: 'the mountain', tr: 'dağ' },
        { ku: 'digeriya.', en: 'was wandering.', tr: 'dolaşıyordu.',
          sentence: { en: 'One day a hungry wolf was wandering on the mountain.', tr: 'Bir gün aç bir kurt dağda dolaşıyordu.' } },
      ],
      [
        { ku: 'Wî', en: 'He', tr: 'O' }, { ku: 'roviyek', en: 'a fox', tr: 'bir tilki' }, { ku: 'dît', en: 'saw', tr: 'gördü' },
        { ku: 'û', en: 'and', tr: 've' }, { ku: 'jê', en: 'to it', tr: 'ona' }, { ku: 're', en: '(to)', tr: '(…e)' },
        { ku: 'got:', en: 'said:', tr: 'dedi:',
          sentence: { en: 'He saw a fox and said to it:', tr: 'Bir tilki gördü ve ona dedi ki:' } },
      ],
      [
        { ku: '"Rovî,', en: '"Fox,', tr: '"Tilki,' }, { ku: 'ez', en: 'I', tr: 'ben' }, { ku: 'pir', en: 'very', tr: 'çok' },
        { ku: 'birçî', en: 'hungry', tr: 'aç' }, { ku: 'me.', en: 'am.', tr: '…ım.',
          sentence: { en: '“Fox, I am very hungry.”', tr: '“Tilki, ben çok açım.”' } },
        { ku: 'Tu', en: 'You', tr: 'Sen' }, { ku: 'dizanî', en: 'know', tr: 'biliyorsun' },
        { ku: 'xwarin', en: 'food', tr: 'yemek' }, { ku: 'li', en: 'at', tr: '…de' }, { ku: 'ku', en: 'where', tr: 'nere' },
        { ku: 'derê', en: 'place', tr: 'yer' }, { ku: 'ye?"', en: 'is?"', tr: '…dir?"',
          sentence: { en: '“Do you know where the food is?”', tr: '“Yemek nerede, biliyor musun?”' } },
      ],
      [
        { ku: 'Rovî', en: 'The fox', tr: 'Tilki' }, { ku: 'got:', en: 'said:', tr: 'dedi:' },
        { ku: '"Erê,', en: '"Yes,', tr: '"Evet,' }, { ku: 'ez', en: 'I', tr: 'ben' }, { ku: 'dizanim.', en: 'know.', tr: 'biliyorum.',
          sentence: { en: 'The fox said: “Yes, I know.”', tr: 'Tilki dedi ki: “Evet, biliyorum.”' } },
        { ku: 'Lê', en: 'But', tr: 'Ama' }, { ku: 'divê', en: 'it is necessary', tr: 'gerekir' },
        { ku: 'tu', en: 'you', tr: 'senin' }, { ku: 'zîrek', en: 'clever', tr: 'zeki' }, { ku: 'bî."', en: 'be."', tr: 'olman."',
          sentence: { en: '“But you have to be clever.”', tr: '“Ama zeki olman gerekir.”' } },
      ],
      [
        { ku: 'Gur', en: 'The wolf', tr: 'Kurt' }, { ku: 'got:', en: 'said:', tr: 'dedi:' },
        { ku: '"Ez', en: '"I', tr: '"Ben' }, { ku: 'ne', en: 'not', tr: 'değil' }, { ku: 'zîrek', en: 'clever', tr: 'zeki' },
        { ku: 'im,', en: 'am,', tr: '…im,' }, { ku: 'lê', en: 'but', tr: 'ama' }, { ku: 'ez', en: 'I', tr: 'ben' },
        { ku: 'xurt', en: 'strong', tr: 'güçlü' }, { ku: 'im."', en: 'am."', tr: '…yüm."',
          sentence: { en: 'The wolf said: “I am not clever, but I am strong.”', tr: 'Kurt dedi ki: “Ben zeki değilim ama güçlüyüm.”' } },
      ],
      [
        { ku: 'Rovî', en: 'The fox', tr: 'Tilki' }, { ku: 'keniya', en: 'laughed', tr: 'güldü' },
        { ku: 'û', en: 'and', tr: 've' }, { ku: 'got:', en: 'said:', tr: 'dedi:' },
        { ku: '"Di', en: '"In', tr: '"…ta' }, { ku: 'jiyanê', en: 'life', tr: 'hayat' },
        { ku: 'de,', en: '(in),', tr: '(…ta),' }, { ku: 'zîrekî', en: 'cleverness', tr: 'zekâ' },
        { ku: 'ji', en: 'than', tr: '…ten' }, { ku: 'xurtiyê', en: 'strength', tr: 'güç' },
        { ku: 'çêtir', en: 'better', tr: 'daha iyi' }, { ku: 'e."', en: 'is."', tr: '…dir."',
          sentence: { en: 'The fox laughed and said: “In life, cleverness is better than strength.”', tr: 'Tilki güldü ve dedi ki: “Hayatta zekâ güçten daha iyidir.”' } },
      ],
    ],
    comprehensionQuestions: [
      { question: 'Who was hungry?', options: ['The wolf', 'The fox', 'Both', 'Neither'], correctAnswer: 'The wolf', questionTr: 'Kim açtı?', optionsTr: ['Kurt', 'Tilki', 'İkisi de', 'Hiçbiri'], correctAnswerTr: 'Kurt' },
      { question: 'What did the wolf say about himself?', options: ['He is strong', 'He is clever', 'He is fast', 'He is tired'], correctAnswer: 'He is strong', questionTr: 'Kurt kendisi hakkında ne dedi?', optionsTr: ['Güçlü olduğunu', 'Zeki olduğunu', 'Hızlı olduğunu', 'Yorgun olduğunu'], correctAnswerTr: 'Güçlü olduğunu' },
      { question: 'What is the fox\'s lesson?', options: ['Cleverness is better than strength', 'Strength is everything', 'Food is important', 'Friends help each other'], correctAnswer: 'Cleverness is better than strength', questionTr: 'Tilkinin verdiği ders nedir?', optionsTr: ['Zekâ güçten daha iyidir', 'Güç her şeydir', 'Yemek önemlidir', 'Arkadaşlar birbirine yardım eder'], correctAnswerTr: 'Zekâ güçten daha iyidir' },
    ],
  },
];

export const getStoryById = (id: string) => stories.find((s) => s.id === id);

// --- Sentences ---------------------------------------------------------------

/** A sentence of a story, with its place in the text so a tapped word can find it. */
export interface StorySentence {
  /** Index of the paragraph the sentence stands in. */
  paragraph: number;
  /** Index of its first word within that paragraph. */
  start: number;
  words: StoryWord[];
  /** The Kurdish sentence as it is shown. */
  text: string;
  translation?: StoryTranslation;
}

/** The words as the reader sees them, one space apart. */
export const storyText = (words: StoryWord[]): string => words.map((w) => w.ku).join(' ');

/** The sentences of a story, in order. A sentence ends at the word carrying its translation. */
export function storySentences(story: Story): StorySentence[] {
  const sentences: StorySentence[] = [];
  story.paragraphs.forEach((words, paragraph) => {
    let start = 0;
    words.forEach((word, i) => {
      // The end of a paragraph closes a sentence even without a translation, so
      // no word is ever left out of the list.
      if (!word.sentence && i < words.length - 1) return;
      const own = words.slice(start, i + 1);
      sentences.push({ paragraph, start, words: own, text: storyText(own), translation: word.sentence });
      start = i + 1;
    });
  });
  return sentences;
}

/** The sentence a tapped word belongs to, by paragraph index and word index. */
export const sentenceAt = (story: Story, paragraph: number, word: number): StorySentence | undefined =>
  storySentences(story).find(
    (s) => s.paragraph === paragraph && word >= s.start && word < s.start + s.words.length,
  );

/** The sentence in the learner's bridge language; undefined when it has no translation. */
export const sentenceTranslation = (sentence: StorySentence, lang: Lang): string | undefined =>
  sentence.translation?.[lang];

// --- Length ------------------------------------------------------------------

/**
 * Two seconds a word: one to read it and one for the glosses opened on the way.
 * This is a chosen pace, not a measured one, so show the word count next to any
 * time worked out from it.
 */
export const LEARNER_WORDS_PER_MINUTE = 30;

export const storyWordCount = (story: Story): number =>
  story.paragraphs.reduce((n, words) => n + words.length, 0);

/** Whole minutes to read the story once, never less than one. */
export const storyReadMinutes = (story: Story): number =>
  Math.max(1, Math.round(storyWordCount(story) / LEARNER_WORDS_PER_MINUTE));
