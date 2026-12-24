import { VocabWord } from '../types';

/** The words the units in ./units.ts add. Words the course already teaches (çi, kî, în, duh, îro ...) are reused there, not repeated here. */
export const KMR_VOCABULARY: VocabWord[] = [
  // === GREETINGS & SOCIAL ===
  { id: 'v301', wordKu: 'nav', wordEn: 'name', partOfSpeech: 'noun', gender: 'm', theme: 'greetings', unitId: 'u12', exampleKu: 'Navê hevalê min Azad e.', exampleEn: 'My friend’s name is Azad.', wordTr: 'ad, isim', exampleTr: 'Arkadaşımın adı Azad.' },
  { id: 'v302', wordKu: 'ji kerema xwe', wordEn: 'please', partOfSpeech: 'interj', theme: 'greetings', unitId: 'u12', exampleKu: 'Ji kerema xwe, kitêbê bide min.', exampleEn: 'Please give me the book.', wordTr: 'lütfen', exampleTr: 'Lütfen kitabı bana ver.' },
  { id: 'v303', wordKu: 'bibore', wordEn: 'sorry; excuse me', partOfSpeech: 'interj', theme: 'greetings', unitId: 'u12', exampleKu: 'Bibore, navê te çi ye?', exampleEn: 'Excuse me, what is your name?', wordTr: 'özür dilerim; pardon', exampleTr: 'Pardon, adın ne?' },
  { id: 'v304', wordKu: 'bi xatirê te', wordEn: 'goodbye (when you leave)', partOfSpeech: 'interj', theme: 'greetings', unitId: 'u12', exampleKu: 'Bi xatirê te, Azad!', exampleEn: 'Goodbye, Azad!', wordTr: 'hoşça kal', exampleTr: 'Hoşça kal Azad!' },
  { id: 'v305', wordKu: 'oxir be', wordEn: 'goodbye (when the other person leaves)', partOfSpeech: 'interj', theme: 'greetings', unitId: 'u12', exampleKu: 'Oxir be, Zozan!', exampleEn: 'Goodbye, Zozan!', wordTr: 'güle güle', exampleTr: 'Güle güle Zozan!' },
  { id: 'v306', wordKu: 'şev baş', wordEn: 'good night', partOfSpeech: 'interj', theme: 'greetings', unitId: 'u12', exampleKu: 'Şev baş, Zozan!', exampleEn: 'Good night, Zozan!', wordTr: 'iyi geceler', exampleTr: 'İyi geceler Zozan!' },
  { id: 'v307', wordKu: 'êvar baş', wordEn: 'good evening', partOfSpeech: 'interj', theme: 'greetings', unitId: 'u12', exampleKu: 'Êvar baş, tu çawa yî?', exampleEn: 'Good evening, how are you?', wordTr: 'iyi akşamlar', exampleTr: 'İyi akşamlar, nasılsın?' },
  { id: 'v308', wordKu: 'bi xêr hatî', wordEn: 'welcome (to someone arriving)', partOfSpeech: 'interj', theme: 'greetings', unitId: 'u12', exampleKu: 'Azad, tu bi xêr hatî!', exampleEn: 'Welcome, Azad!', wordTr: 'hoş geldin', exampleTr: 'Hoş geldin Azad!' },
  { id: 'v309', wordKu: 'belê', wordEn: 'yes', partOfSpeech: 'particle', theme: 'greetings', unitId: 'u13', exampleKu: 'Belê, ez mamoste me.', exampleEn: 'Yes, I am a teacher.', wordTr: 'evet', exampleTr: 'Evet, ben öğretmenim.' },

  // === FUNCTION WORDS: PEOPLE ===
  { id: 'v310', wordKu: 'ez', wordEn: 'I', partOfSpeech: 'pron', theme: 'function', unitId: 'u12', exampleKu: 'Ez ji Amedê me.', exampleEn: 'I am from Amed (Diyarbakir).', wordTr: 'ben', exampleTr: 'Amedliyim (Diyarbakırlıyım).' },
  { id: 'v311', wordKu: 'tu', wordEn: 'you (one person)', partOfSpeech: 'pron', theme: 'function', unitId: 'u12', exampleKu: 'Tu çawa yî?', exampleEn: 'How are you?', wordTr: 'sen', exampleTr: 'Nasılsın?' },
  { id: 'v312', wordKu: 'em', wordEn: 'we', partOfSpeech: 'pron', theme: 'function', unitId: 'u12', exampleKu: 'Em baş in, spas.', exampleEn: 'We are fine, thanks.', wordTr: 'biz', exampleTr: 'İyiyiz, teşekkürler.' },
  { id: 'v313', wordKu: 'hûn', wordEn: 'you (plural or polite)', partOfSpeech: 'pron', theme: 'function', unitId: 'u12', exampleKu: 'Hûn çawa ne?', exampleEn: 'How are you?', wordTr: 'siz', exampleTr: 'Nasılsınız?' },
  { id: 'v314', wordKu: 'min', wordEn: 'my, me', partOfSpeech: 'pron', theme: 'function', unitId: 'u12', exampleKu: 'Navê min Zozan e.', exampleEn: 'My name is Zozan.', wordTr: 'benim, beni', exampleTr: 'Benim adım Zozan.' },
  { id: 'v315', wordKu: 'te', wordEn: 'your, you (one person)', partOfSpeech: 'pron', theme: 'function', unitId: 'u12', exampleKu: 'Navê te çi ye?', exampleEn: 'What is your name?', wordTr: 'senin, seni', exampleTr: 'Senin adın ne?' },
  { id: 'v316', wordKu: 'wî', wordEn: 'his, him', partOfSpeech: 'pron', theme: 'function', unitId: 'u12', exampleKu: 'Navê wî Azad e.', exampleEn: 'His name is Azad.', wordTr: 'onun, onu (erkek)', exampleTr: 'Onun adı Azad.' },
  { id: 'v317', wordKu: 'wê', wordEn: 'her', partOfSpeech: 'pron', theme: 'function', unitId: 'u12', exampleKu: 'Navê wê Zozan e.', exampleEn: 'Her name is Zozan.', wordTr: 'onun, onu (kadın)', exampleTr: 'Onun adı Zozan.' },
  { id: 'v318', wordKu: 'me', wordEn: 'our, us', partOfSpeech: 'pron', theme: 'function', unitId: 'u12', exampleKu: 'Mala me li gund e.', exampleEn: 'Our house is in the village.', wordTr: 'bizim, bizi', exampleTr: 'Bizim evimiz köyde.' },
  { id: 'v319', wordKu: 'we', wordEn: 'your, you (plural or polite)', partOfSpeech: 'pron', theme: 'function', unitId: 'u12', exampleKu: 'Navê we çi ye?', exampleEn: 'What is your name?', wordTr: 'sizin, sizi', exampleTr: 'Sizin adınız ne?' },
  { id: 'v320', wordKu: 'wan', wordEn: 'their, them', partOfSpeech: 'pron', theme: 'function', unitId: 'u12', exampleKu: 'Hevalê wan ji Amedê ye.', exampleEn: 'Their friend is from Amed (Diyarbakir).', wordTr: 'onların, onları', exampleTr: 'Onların arkadaşı Amedli (Diyarbakırlı).' },

  // === FUNCTION WORDS: QUESTIONS & PLACE ===
  { id: 'v321', wordKu: 'kîjan', wordEn: 'which?, which one?', partOfSpeech: 'pron', theme: 'function', unitId: 'u13', exampleKu: 'Ev kîjan reng e?', exampleEn: 'Which color is this?', wordTr: 'hangi?, hangisi?', exampleTr: 'Bu hangi renk?' },
  { id: 'v322', wordKu: 'ku', wordEn: 'where?', partOfSpeech: 'pron', theme: 'function', unitId: 'u12', exampleKu: 'Mala te li ku ye?', exampleEn: 'Where is your house?', wordTr: 'nere?, nerede?', exampleTr: 'Evin nerede?' },
  { id: 'v323', wordKu: 'kengî', wordEn: 'when?', partOfSpeech: 'adv', theme: 'function', unitId: 'u13', exampleKu: 'Tu kengî têyî?', exampleEn: 'When are you coming?', wordTr: 'ne zaman?', exampleTr: 'Ne zaman geliyorsun?' },
  { id: 'v324', wordKu: 'çend', wordEn: 'how many?', partOfSpeech: 'adj', theme: 'function', unitId: 'u13', exampleKu: 'Çend zarok hene?', exampleEn: 'How many children are there?', wordTr: 'kaç?, kaç tane?', exampleTr: 'Kaç çocuk var?' },
  { id: 'v325', wordKu: 'gelo', wordEn: 'I wonder (opens a question)', partOfSpeech: 'particle', theme: 'function', unitId: 'u13', exampleKu: 'Gelo ew li malê ye?', exampleEn: 'Is he at home, I wonder?', wordTr: 'acaba', exampleTr: 'Acaba o evde mi?' },
  { id: 'v326', wordKu: 'vir', wordEn: 'here', partOfSpeech: 'adv', theme: 'function', unitId: 'u13', exampleKu: 'Ez li vir im.', exampleEn: 'I am here.', wordTr: 'bura, burada', exampleTr: 'Buradayım.' },
  { id: 'v327', wordKu: 'wir', wordEn: 'there', partOfSpeech: 'adv', theme: 'function', unitId: 'u13', exampleKu: 'Azad li wir e.', exampleEn: 'Azad is there.', wordTr: 'ora, orada', exampleTr: 'Azad orada.' },
  { id: 'v328', wordKu: 'ji ber ku', wordEn: 'because', partOfSpeech: 'conj', theme: 'function', unitId: 'u13', exampleKu: 'Ez li malê me, ji ber ku ez nexweş im.', exampleEn: 'I am at home because I am sick.', wordTr: 'çünkü', exampleTr: 'Evdeyim çünkü hastayım.' },

  // === TIME: TOMORROW & THE DAYS ===
  { id: 'v350', wordKu: 'sibe', wordEn: 'tomorrow', partOfSpeech: 'adv', theme: 'time', unitId: 'u14', exampleKu: 'Sibe pêncşem e.', exampleEn: 'Tomorrow is Thursday.', wordTr: 'yarın', exampleTr: 'Yarın perşembe.' },
  { id: 'v329', wordKu: 'duşem', wordEn: 'Monday', partOfSpeech: 'noun', gender: 'f', theme: 'time', unitId: 'u14', exampleKu: 'Îro duşem e.', exampleEn: 'Today is Monday.', wordTr: 'pazartesi', exampleTr: 'Bugün pazartesi.' },
  { id: 'v330', wordKu: 'sêşem', wordEn: 'Tuesday', partOfSpeech: 'noun', gender: 'f', theme: 'time', unitId: 'u14', exampleKu: 'Sibe sêşem e.', exampleEn: 'Tomorrow is Tuesday.', wordTr: 'salı', exampleTr: 'Yarın salı.' },
  { id: 'v331', wordKu: 'çarşem', wordEn: 'Wednesday', partOfSpeech: 'noun', gender: 'f', theme: 'time', unitId: 'u14', exampleKu: 'Em çarşemê li malê ne.', exampleEn: 'We are at home on Wednesday.', wordTr: 'çarşamba', exampleTr: 'Çarşamba günü evdeyiz.' },
  { id: 'v332', wordKu: 'pêncşem', wordEn: 'Thursday', partOfSpeech: 'noun', gender: 'f', theme: 'time', unitId: 'u14', exampleKu: 'Duh pêncşem bû.', exampleEn: 'Yesterday was Thursday.', wordTr: 'perşembe', exampleTr: 'Dün perşembeydi.' },
  { id: 'v333', wordKu: 'şemî', wordEn: 'Saturday', partOfSpeech: 'noun', gender: 'f', theme: 'time', unitId: 'u14', exampleKu: 'Ez şemiyê diçim bazarê.', exampleEn: 'I am going to the market on Saturday.', wordTr: 'cumartesi', exampleTr: 'Cumartesi günü pazara gidiyorum.' },
  { id: 'v334', wordKu: 'yekşem', wordEn: 'Sunday', partOfSpeech: 'noun', gender: 'f', theme: 'time', unitId: 'u14', exampleKu: 'Yekşemê em li gund in.', exampleEn: 'On Sunday we are in the village.', wordTr: 'pazar (gün)', exampleTr: 'Pazar günü köydeyiz.' },

  // === NUMBERS ===
  { id: 'v335', wordKu: 'yanzdeh', wordEn: 'eleven', partOfSpeech: 'num', theme: 'numbers', unitId: 'u15', exampleKu: 'Azad yanzdeh salî ye.', exampleEn: 'Azad is eleven years old.', wordTr: 'on bir', exampleTr: 'Azad on bir yaşında.' },
  { id: 'v336', wordKu: 'duwazdeh', wordEn: 'twelve', partOfSpeech: 'num', theme: 'numbers', unitId: 'u15', exampleKu: 'Di salê de duwazdeh meh hene.', exampleEn: 'There are twelve months in a year.', wordTr: 'on iki', exampleTr: 'Bir yılda on iki ay vardır.' },
  { id: 'v337', wordKu: 'sêzdeh', wordEn: 'thirteen', partOfSpeech: 'num', theme: 'numbers', unitId: 'u15', exampleKu: 'Zozan sêzdeh salî ye.', exampleEn: 'Zozan is thirteen years old.', wordTr: 'on üç', exampleTr: 'Zozan on üç yaşında.' },
  { id: 'v338', wordKu: 'çardeh', wordEn: 'fourteen', partOfSpeech: 'num', theme: 'numbers', unitId: 'u15', exampleKu: 'Hevalê min çardeh salî ye.', exampleEn: 'My friend is fourteen years old.', wordTr: 'on dört', exampleTr: 'Arkadaşım on dört yaşında.' },
  { id: 'v339', wordKu: 'panzdeh', wordEn: 'fifteen', partOfSpeech: 'num', theme: 'numbers', unitId: 'u15', exampleKu: 'Çay: panzdeh lîre.', exampleEn: 'Tea: fifteen liras.', wordTr: 'on beş', exampleTr: 'Çay: on beş lira.' },
  { id: 'v340', wordKu: 'şanzdeh', wordEn: 'sixteen', partOfSpeech: 'num', theme: 'numbers', unitId: 'u15', exampleKu: 'Keça min şanzdeh salî ye.', exampleEn: 'My daughter is sixteen years old.', wordTr: 'on altı', exampleTr: 'Kızım on altı yaşında.' },
  { id: 'v341', wordKu: 'hevdeh', wordEn: 'seventeen', partOfSpeech: 'num', theme: 'numbers', unitId: 'u15', exampleKu: 'Kurê wan hevdeh salî ye.', exampleEn: 'Their son is seventeen years old.', wordTr: 'on yedi', exampleTr: 'Onların oğlu on yedi yaşında.' },
  { id: 'v342', wordKu: 'hejdeh', wordEn: 'eighteen', partOfSpeech: 'num', theme: 'numbers', unitId: 'u15', exampleKu: 'Tu hejdeh salî yî?', exampleEn: 'Are you eighteen years old?', wordTr: 'on sekiz', exampleTr: 'On sekiz yaşında mısın?' },
  { id: 'v343', wordKu: 'nozdeh', wordEn: 'nineteen', partOfSpeech: 'num', theme: 'numbers', unitId: 'u15', exampleKu: 'Li vir nozdeh zarok hene.', exampleEn: 'There are nineteen children here.', wordTr: 'on dokuz', exampleTr: 'Burada on dokuz çocuk var.' },
  { id: 'v344', wordKu: 'şêst', wordEn: 'sixty', partOfSpeech: 'num', theme: 'numbers', unitId: 'u15', exampleKu: 'Bavê min şêst salî ye.', exampleEn: 'My father is sixty years old.', wordTr: 'altmış', exampleTr: 'Babam altmış yaşında.' },
  { id: 'v345', wordKu: 'heftê', wordEn: 'seventy', partOfSpeech: 'num', theme: 'numbers', unitId: 'u15', exampleKu: 'Mamosteyê wan heftê salî ye.', exampleEn: 'Their teacher is seventy years old.', wordTr: 'yetmiş', exampleTr: 'Onların öğretmeni yetmiş yaşında.' },
  { id: 'v346', wordKu: 'heştê', wordEn: 'eighty', partOfSpeech: 'num', theme: 'numbers', unitId: 'u15', exampleKu: 'Li gund heştê mal hene.', exampleEn: 'There are eighty houses in the village.', wordTr: 'seksen', exampleTr: 'Köyde seksen ev var.' },
  { id: 'v347', wordKu: 'nod', wordEn: 'ninety', partOfSpeech: 'num', theme: 'numbers', unitId: 'u15', exampleKu: 'Ew mirov nod salî ye.', exampleEn: 'That man is ninety years old.', wordTr: 'doksan', exampleTr: 'Şu adam doksan yaşında.' },
  { id: 'v348', wordKu: 'salî', wordEn: 'years old', partOfSpeech: 'adj', theme: 'numbers', unitId: 'u15', exampleKu: 'Tu çend salî yî?', exampleEn: 'How old are you?', wordTr: 'yaşında', exampleTr: 'Kaç yaşındasın?' },
  { id: 'v349', wordKu: 'lîre', wordEn: 'lira', partOfSpeech: 'noun', gender: 'm', theme: 'numbers', unitId: 'u15', exampleKu: 'Penîr: sed û bîst lîre.', exampleEn: 'Cheese: a hundred and twenty liras.', wordTr: 'lira', exampleTr: 'Peynir: yüz yirmi lira.' },
];
