import { VocabWord } from './types';
import { KMR_VOCABULARY } from './kmr/vocabulary';

// Vocabulary organized by theme, sourced from Thackston's glossary
// Gender: m = masculine, f = feminine, m/f = a person of either sex

export const vocabulary: VocabWord[] = [
  // === GREETINGS & SOCIAL ===
  { id: 'v001', wordKu: 'silav', wordEn: 'greeting, hello', partOfSpeech: 'noun', gender: 'f', theme: 'greetings', exampleKu: 'Silav li te!', exampleEn: 'Hello to you!', wordTr: 'selam, merhaba', exampleTr: 'Sana selam!' },
  { id: 'v002', wordKu: 'spas', wordEn: 'thanks', partOfSpeech: 'noun', gender: 'm', theme: 'greetings', exampleKu: 'Spas ji te re.', exampleEn: 'Thanks to you.', wordTr: 'teşekkürler', exampleTr: 'Sana teşekkürler.' },
  { id: 'v003', wordKu: 'heval', wordEn: 'friend', partOfSpeech: 'noun', gender: 'm/f', theme: 'greetings', exampleKu: 'Ew hevalê min e.', exampleEn: 'He is my friend.', wordTr: 'arkadaş', exampleTr: 'O benim arkadaşım.' },
  { id: 'v004', wordKu: 'dost', wordEn: 'friend', partOfSpeech: 'noun', gender: 'm/f', theme: 'greetings', exampleKu: 'Çiya dostên kurdan in.', exampleEn: 'Mountains are the friends of the Kurds.', wordTr: 'dost, arkadaş', exampleTr: 'Dağlar Kürtlerin dostudur.' },
  { id: 'v005', wordKu: 'mêvan', wordEn: 'guest', partOfSpeech: 'noun', gender: 'm/f', theme: 'greetings', wordTr: 'misafir' },
  { id: 'v006', wordKu: 'xatir', wordEn: 'farewell, mind', partOfSpeech: 'noun', gender: 'm', theme: 'greetings', wordTr: 'veda; hatır' },
  { id: 'v007', wordKu: 'erê', wordEn: 'yes', partOfSpeech: 'particle', theme: 'greetings', exampleKu: 'Erê, ez dizanim.', exampleEn: 'Yes, I know.', wordTr: 'evet', exampleTr: 'Evet, biliyorum.' },
  { id: 'v008', wordKu: 'na', wordEn: 'no', partOfSpeech: 'particle', theme: 'greetings', wordTr: 'hayır' },
  { id: 'v009', wordKu: 'baş', wordEn: 'good', partOfSpeech: 'adj', theme: 'greetings', exampleKu: 'Baş e.', exampleEn: 'It is good.', wordTr: 'iyi', exampleTr: 'İyidir.' },
  { id: 'v010', wordKu: 'rojbaş', wordEn: 'good day', partOfSpeech: 'interj', theme: 'greetings', wordTr: 'iyi günler' },

  // === FAMILY & PEOPLE ===
  { id: 'v011', wordKu: 'bav', wordEn: 'father', partOfSpeech: 'noun', gender: 'm', theme: 'family', exampleKu: 'Bavê min li malê ye.', exampleEn: 'My father is at home.', wordTr: 'baba', exampleTr: 'Babam evde.' },
  { id: 'v012', wordKu: 'dê', wordEn: 'mother', partOfSpeech: 'noun', gender: 'f', theme: 'family', exampleKu: 'Diya min nan çêdike.', exampleEn: 'My mother makes bread.', wordTr: 'anne', exampleTr: 'Annem ekmek yapar.' },
  { id: 'v013', wordKu: 'bira', wordEn: 'brother', partOfSpeech: 'noun', gender: 'm', theme: 'family', exampleKu: 'Birayê min ê mezin li bajarê Diyarbekirê dixwîne.', exampleEn: 'My big brother studies in the city of Diyarbakir.', wordTr: 'erkek kardeş', exampleTr: 'Büyük erkek kardeşim Diyarbakır şehrinde okuyor.' },
  { id: 'v014', wordKu: 'xwişk', wordEn: 'sister', partOfSpeech: 'noun', gender: 'f', theme: 'family', exampleKu: 'Xwişka min hê biçûk e.', exampleEn: 'My sister is still small.', wordTr: 'kız kardeş', exampleTr: 'Kız kardeşim hâlâ küçüktür.' },
  { id: 'v015', wordKu: 'kur', wordEn: 'boy, son', partOfSpeech: 'noun', gender: 'm', theme: 'family', exampleKu: 'Kurekî min çêbû.', exampleEn: 'A son was born to me. (past tense)', wordTr: 'oğlan, oğul', exampleTr: 'Bir oğlum oldu. (geçmiş zaman)' },
  { id: 'v016', wordKu: 'keç', wordEn: 'girl, daughter', partOfSpeech: 'noun', gender: 'f', theme: 'family', exampleKu: 'Keç û xort cil û bergên bi reng li xwe dikin.', exampleEn: 'Girls and young men put on colorful clothes.', wordTr: 'kız, kız evlat', exampleTr: 'Kızlar ve delikanlılar renkli giysiler giyer.' },
  { id: 'v017', wordKu: 'jin', wordEn: 'woman, wife', partOfSpeech: 'noun', gender: 'f', theme: 'family', exampleKu: 'Ew jineke jîr û dilovan e.', exampleEn: 'She is a clever and kind woman.', wordTr: 'kadın, eş', exampleTr: 'Akıllı ve iyi kalpli bir kadındır.' },
  { id: 'v018', wordKu: 'mêr', wordEn: 'man, husband', partOfSpeech: 'noun', gender: 'm', theme: 'family', wordTr: 'erkek, koca' },
  { id: 'v019', wordKu: 'zarok', wordEn: 'child', partOfSpeech: 'noun', gender: 'm/f', theme: 'family', exampleKu: 'Azad zarokekî biçûk e.', exampleEn: 'Azad is a small child.', wordTr: 'çocuk', exampleTr: 'Azad küçük bir çocuktur.' },
  { id: 'v020', wordKu: 'mirov', wordEn: 'person, human', partOfSpeech: 'noun', gender: 'm/f', theme: 'family', exampleKu: 'Ez jî mirovek im.', exampleEn: 'I am also a person.', wordTr: 'insan, kişi', exampleTr: 'Ben de bir insanım.' },
  { id: 'v021', wordKu: 'malbat', wordEn: 'family', partOfSpeech: 'noun', gender: 'f', theme: 'family', exampleKu: 'Êvarê, ez bi malbata xwe re çay vedixwim.', exampleEn: 'In the evening, I drink tea with my family.', wordTr: 'aile', exampleTr: 'Akşam ailemle çay içerim.' },
  { id: 'v022', wordKu: 'ap', wordEn: 'paternal uncle', partOfSpeech: 'noun', gender: 'm', theme: 'family', wordTr: 'amca' },
  { id: 'v023', wordKu: 'mam', wordEn: 'paternal uncle', partOfSpeech: 'noun', gender: 'm', theme: 'family', wordTr: 'amca' },
  { id: 'v024', wordKu: 'xort', wordEn: 'youth, young man', partOfSpeech: 'noun', gender: 'm', theme: 'family', exampleKu: 'Keç û xort cil û bergên bi reng li xwe dikin.', exampleEn: 'Girls and young men put on colorful clothes.', wordTr: 'genç, delikanlı', exampleTr: 'Kızlar ve delikanlılar renkli giysiler giyer.' },
  { id: 'v025', wordKu: 'pîr', wordEn: 'old person', partOfSpeech: 'noun', gender: 'm/f', theme: 'family', wordTr: 'yaşlı (kimse)' },
  { id: 'v026', wordKu: 'kal', wordEn: 'old man', partOfSpeech: 'noun', gender: 'm', theme: 'family', wordTr: 'yaşlı adam, dede' },
  { id: 'v027', wordKu: 'gel', wordEn: 'people, nation', partOfSpeech: 'noun', gender: 'm', theme: 'family', exampleKu: 'Newroz cejna gelê kurd e.', exampleEn: 'Newroz is the celebration of the Kurdish people.', wordTr: 'halk, ulus', exampleTr: 'Newroz, Kürt halkının bayramıdır.' },
  { id: 'v028', wordKu: 'milet', wordEn: 'nation', partOfSpeech: 'noun', gender: 'm', theme: 'family', wordTr: 'millet, ulus' },
  { id: 'v029', wordKu: 'xelk', wordEn: 'people', partOfSpeech: 'noun', gender: 'm', theme: 'family', exampleKu: 'Xelk agir vêdixin.', exampleEn: 'People light a fire.', wordTr: 'halk', exampleTr: 'İnsanlar ateş yakar.' },
  { id: 'v030', wordKu: 'nevî', wordEn: 'grandchild', partOfSpeech: 'noun', gender: 'm/f', theme: 'family', wordTr: 'torun' },

  // === BODY & HEALTH ===
  { id: 'v031', wordKu: 'ser', wordEn: 'head', partOfSpeech: 'noun', gender: 'm', theme: 'body', exampleKu: 'Serê min mezin e.', exampleEn: 'My head is big.', wordTr: 'baş, kafa', exampleTr: 'Başım büyük.' },
  { id: 'v032', wordKu: 'dil', wordEn: 'heart', partOfSpeech: 'noun', gender: 'm', theme: 'body', exampleKu: 'Dilê min şa ye.', exampleEn: 'My heart is happy.', wordTr: 'kalp, gönül', exampleTr: 'Kalbim mutlu.' },
  { id: 'v033', wordKu: 'çav', wordEn: 'eye', partOfSpeech: 'noun', gender: 'm', theme: 'body', wordTr: 'göz' },
  { id: 'v034', wordKu: 'dest', wordEn: 'hand', partOfSpeech: 'noun', gender: 'm', theme: 'body', wordTr: 'el' },
  { id: 'v035', wordKu: 'ling', wordEn: 'foot, leg', partOfSpeech: 'noun', gender: 'm', theme: 'body', wordTr: 'ayak, bacak' },
  { id: 'v036', wordKu: 'dev', wordEn: 'mouth', partOfSpeech: 'noun', gender: 'm', theme: 'body', wordTr: 'ağız' },
  { id: 'v037', wordKu: 'guh', wordEn: 'ear', partOfSpeech: 'noun', gender: 'm', theme: 'body', wordTr: 'kulak' },
  { id: 'v038', wordKu: 'poz', wordEn: 'nose', partOfSpeech: 'noun', gender: 'm', theme: 'body', wordTr: 'burun' },
  { id: 'v039', wordKu: 'laş', wordEn: 'body', partOfSpeech: 'noun', gender: 'm', theme: 'body', wordTr: 'vücut, beden' },
  { id: 'v040', wordKu: 'rû', wordEn: 'face', partOfSpeech: 'noun', gender: 'm', theme: 'body', wordTr: 'yüz (surat)' },
  { id: 'v041', wordKu: 'stû', wordEn: 'neck', partOfSpeech: 'noun', gender: 'm', theme: 'body', wordTr: 'boyun' },
  { id: 'v042', wordKu: 'mil', wordEn: 'shoulder', partOfSpeech: 'noun', gender: 'm', theme: 'body', wordTr: 'omuz' },
  { id: 'v043', wordKu: 'zik', wordEn: 'belly', partOfSpeech: 'noun', gender: 'm', theme: 'body', wordTr: 'karın' },
  { id: 'v044', wordKu: 'pişt', wordEn: 'back', partOfSpeech: 'noun', gender: 'f', theme: 'body', wordTr: 'sırt' },
  { id: 'v045', wordKu: 'nexweş', wordEn: 'sick', partOfSpeech: 'adj', theme: 'body', exampleKu: 'Ez nexweş im.', exampleEn: 'I am sick.', wordTr: 'hasta', exampleTr: 'Hastayım.' },
  { id: 'v046', wordKu: 'sax', wordEn: 'healthy, well', partOfSpeech: 'adj', theme: 'body', exampleKu: 'Ez sax im.', exampleEn: 'I am well.', wordTr: 'sağlıklı, iyi', exampleTr: 'İyiyim.' },
  { id: 'v047', wordKu: 'birîn', wordEn: 'wound', partOfSpeech: 'noun', gender: 'f', theme: 'body', wordTr: 'yara' },
  { id: 'v048', wordKu: 'derman', wordEn: 'medicine', partOfSpeech: 'noun', gender: 'm', theme: 'body', exampleKu: 'Ew derman dide nexweşan.', exampleEn: 'She gives medicine to the patients.', wordTr: 'ilaç', exampleTr: 'Hastalara ilaç verir.' },
  { id: 'v049', wordKu: 'êş', wordEn: 'pain', partOfSpeech: 'noun', gender: 'f', theme: 'body', wordTr: 'ağrı, acı' },
  { id: 'v050', wordKu: 'xwîn', wordEn: 'blood', partOfSpeech: 'noun', gender: 'f', theme: 'body', wordTr: 'kan' },

  // === HOME & OBJECTS ===
  { id: 'v051', wordKu: 'mal', wordEn: 'house, home', partOfSpeech: 'noun', gender: 'f', theme: 'home', exampleKu: 'Azad li malê ye.', exampleEn: 'Azad is at home.', wordTr: 'ev, yuva', exampleTr: 'Azad evde.' },
  { id: 'v052', wordKu: 'ode', wordEn: 'room', partOfSpeech: 'noun', gender: 'f', theme: 'home', wordTr: 'oda' },
  { id: 'v053', wordKu: 'derî', wordEn: 'door', partOfSpeech: 'noun', gender: 'm', theme: 'home', wordTr: 'kapı' },
  { id: 'v054', wordKu: 'pencere', wordEn: 'window', partOfSpeech: 'noun', gender: 'f', theme: 'home', wordTr: 'pencere' },
  { id: 'v055', wordKu: 'mase', wordEn: 'table', partOfSpeech: 'noun', gender: 'f', theme: 'home', exampleKu: 'Ev mase ye.', exampleEn: 'This is a table.', wordTr: 'masa', exampleTr: 'Bu bir masa.' },
  { id: 'v056', wordKu: 'kursî', wordEn: 'chair', partOfSpeech: 'noun', gender: 'f', theme: 'home', wordTr: 'sandalye' },
  { id: 'v057', wordKu: 'nivîn', wordEn: 'bed', partOfSpeech: 'noun', gender: 'm', theme: 'home', wordTr: 'yatak' },
  { id: 'v058', wordKu: 'kitêb', wordEn: 'book', partOfSpeech: 'noun', gender: 'f', theme: 'home', exampleKu: 'Li ser masê kitêbek heye.', exampleEn: 'There is a book on the table.', wordTr: 'kitap', exampleTr: 'Masanın üstünde bir kitap var.' },
  { id: 'v059', wordKu: 'lampe', wordEn: 'lamp', partOfSpeech: 'noun', gender: 'f', theme: 'home', wordTr: 'lamba' },
  { id: 'v060', wordKu: 'dîwar', wordEn: 'wall', partOfSpeech: 'noun', gender: 'm', theme: 'home', wordTr: 'duvar' },
  { id: 'v061', wordKu: 'ban', wordEn: 'roof', partOfSpeech: 'noun', gender: 'm', theme: 'home', wordTr: 'çatı, dam' },
  { id: 'v062', wordKu: 'hewş', wordEn: 'courtyard', partOfSpeech: 'noun', gender: 'f', theme: 'home', wordTr: 'avlu' },
  { id: 'v063', wordKu: 'qelem', wordEn: 'pen', partOfSpeech: 'noun', gender: 'f', theme: 'home', wordTr: 'kalem' },
  { id: 'v064', wordKu: 'kaxez', wordEn: 'paper', partOfSpeech: 'noun', gender: 'f', theme: 'home', wordTr: 'kâğıt' },
  { id: 'v065', wordKu: 'agir', wordEn: 'fire', partOfSpeech: 'noun', gender: 'm', theme: 'home', exampleKu: 'Agir vêxe!', exampleEn: 'Light the fire!', wordTr: 'ateş', exampleTr: 'Ateşi yak!' },

  // === FOOD & DRINK ===
  { id: 'v066', wordKu: 'nan', wordEn: 'bread', partOfSpeech: 'noun', gender: 'm', theme: 'food', exampleKu: 'Ez nan û hêkan dikirim.', exampleEn: 'I buy bread and eggs.', wordTr: 'ekmek', exampleTr: 'Ekmek ve yumurta alıyorum.' },
  { id: 'v067', wordKu: 'av', wordEn: 'water', partOfSpeech: 'noun', gender: 'f', theme: 'food', exampleKu: 'Ez avê vedixwim.', exampleEn: 'I drink water.', wordTr: 'su', exampleTr: 'Su içiyorum.' },
  { id: 'v068', wordKu: 'çay', wordEn: 'tea', partOfSpeech: 'noun', gender: 'f', theme: 'food', exampleKu: 'Ev çay e.', exampleEn: 'This is tea.', wordTr: 'çay', exampleTr: 'Bu çay.' },
  { id: 'v069', wordKu: 'şekir', wordEn: 'sugar', partOfSpeech: 'noun', gender: 'm', theme: 'food', wordTr: 'şeker' },
  { id: 'v070', wordKu: 'goşt', wordEn: 'meat', partOfSpeech: 'noun', gender: 'm', theme: 'food', wordTr: 'et' },
  { id: 'v071', wordKu: 'penîr', wordEn: 'cheese', partOfSpeech: 'noun', gender: 'm', theme: 'food', wordTr: 'peynir' },
  { id: 'v072', wordKu: 'mast', wordEn: 'yogurt', partOfSpeech: 'noun', gender: 'm', theme: 'food', wordTr: 'yoğurt' },
  { id: 'v073', wordKu: 'xwarin', wordEn: 'food, meal', partOfSpeech: 'noun', gender: 'f', theme: 'food', exampleKu: 'Tu dizanî xwarin li ku derê ye?', exampleEn: 'Do you know where the food is?', wordTr: 'yemek, yiyecek (isim)', exampleTr: 'Yemeğin nerede olduğunu biliyor musun?' },
  { id: 'v074', wordKu: 'şîr', wordEn: 'milk', partOfSpeech: 'noun', gender: 'm', theme: 'food', wordTr: 'süt' },
  { id: 'v075', wordKu: 'gul', wordEn: 'flower; rose', partOfSpeech: 'noun', gender: 'f', theme: 'nature', exampleKu: 'Di biharê de, gul vedibin û erd kesk dibe.', exampleEn: 'In spring, flowers bloom and the earth turns green.', wordTr: 'çiçek; gül', exampleTr: 'İlkbaharda çiçekler açar ve yeryüzü yeşerir.' },
  { id: 'v076', wordKu: 'mêwe', wordEn: 'fruit', partOfSpeech: 'noun', gender: 'f', theme: 'food', wordTr: 'meyve' },
  { id: 'v077', wordKu: 'rûn', wordEn: 'oil, butter', partOfSpeech: 'noun', gender: 'm', theme: 'food', wordTr: 'yağ, tereyağı' },
  { id: 'v078', wordKu: 'xwê', wordEn: 'salt', partOfSpeech: 'noun', gender: 'f', theme: 'food', wordTr: 'tuz' },
  { id: 'v079', wordKu: 'hingiv', wordEn: 'honey', partOfSpeech: 'noun', gender: 'm', theme: 'food', wordTr: 'bal' },
  { id: 'v080', wordKu: 'firavîn', wordEn: 'lunch', partOfSpeech: 'noun', gender: 'f', theme: 'food', wordTr: 'öğle yemeği' },

  // === NATURE & WEATHER ===
  { id: 'v081', wordKu: 'çiya', wordEn: 'mountain', partOfSpeech: 'noun', gender: 'm', theme: 'nature', exampleKu: 'Çiyayên Kurdistanê bilind in.', exampleEn: 'The mountains of Kurdistan are high.', wordTr: 'dağ', exampleTr: 'Kürdistan’ın dağları yüksektir.' },
  { id: 'v082', wordKu: 'çem', wordEn: 'river', partOfSpeech: 'noun', gender: 'm', theme: 'nature', wordTr: 'nehir' },
  { id: 'v083', wordKu: 'dar', wordEn: 'tree', partOfSpeech: 'noun', gender: 'f', theme: 'nature', exampleKu: 'Di payîzê de, pelên daran zer dibin.', exampleEn: 'In autumn, the leaves of the trees turn yellow.', wordTr: 'ağaç', exampleTr: 'Sonbaharda ağaçların yaprakları sararır.' },
  { id: 'v084', wordKu: 'berf', wordEn: 'snow', partOfSpeech: 'noun', gender: 'f', theme: 'nature', exampleKu: 'Di zivistanê de, berf dibare.', exampleEn: 'In winter, snow falls.', wordTr: 'kar', exampleTr: 'Kışın kar yağar.' },
  { id: 'v085', wordKu: 'baran', wordEn: 'rain', partOfSpeech: 'noun', gender: 'f', theme: 'nature', exampleKu: 'Baran dibare.', exampleEn: 'It is raining.', wordTr: 'yağmur', exampleTr: 'Yağmur yağıyor.' },
  { id: 'v086', wordKu: 'ba', wordEn: 'wind', partOfSpeech: 'noun', gender: 'm', theme: 'nature', exampleKu: 'Lê li ser çiyan ba hênik e.', exampleEn: 'But on top of the mountains the wind is cool.', wordTr: 'rüzgâr', exampleTr: 'Ama dağların üstünde rüzgâr serindir.' },
  { id: 'v087', wordKu: 'roj', wordEn: 'sun', partOfSpeech: 'noun', gender: 'f', theme: 'nature', exampleKu: 'Di havînê de, roj germ e.', exampleEn: 'In summer, the sun is warm.', wordTr: 'güneş', exampleTr: 'Yazın güneş sıcaktır.' },
  { id: 'v088', wordKu: 'heyv', wordEn: 'moon; month', partOfSpeech: 'noun', gender: 'f', theme: 'nature', wordTr: 'ay; ay (zaman)' },
  { id: 'v089', wordKu: 'stêrk', wordEn: 'star', partOfSpeech: 'noun', gender: 'f', theme: 'nature', wordTr: 'yıldız' },
  { id: 'v090', wordKu: 'erd', wordEn: 'earth, ground', partOfSpeech: 'noun', gender: 'f', theme: 'nature', exampleKu: 'Di biharê de, gul vedibin û erd kesk dibe.', exampleEn: 'In spring, flowers bloom and the earth turns green.', wordTr: 'yer, zemin', exampleTr: 'İlkbaharda çiçekler açar ve yeryüzü yeşerir.' },
  { id: 'v091', wordKu: 'gol', wordEn: 'lake', partOfSpeech: 'noun', gender: 'f', theme: 'nature', wordTr: 'göl' },
  { id: 'v092', wordKu: 'derya', wordEn: 'sea', partOfSpeech: 'noun', gender: 'f', theme: 'nature', wordTr: 'deniz' },
  { id: 'v093', wordKu: 'kevir', wordEn: 'stone, rock', partOfSpeech: 'noun', gender: 'm', theme: 'nature', wordTr: 'taş, kaya' },
  { id: 'v094', wordKu: 'ax', wordEn: 'earth, soil', partOfSpeech: 'noun', gender: 'f', theme: 'nature', wordTr: 'toprak' },
  { id: 'v095', wordKu: 'giya', wordEn: 'grass', partOfSpeech: 'noun', gender: 'f', theme: 'nature', exampleKu: 'Di biharê de, gul û giya kesk dibin.', exampleEn: 'In spring, flowers and grass turn green.', wordTr: 'çimen, ot', exampleTr: 'İlkbaharda çiçekler ve çimenler yeşerir.' },
  { id: 'v096', wordKu: 'bihar', wordEn: 'spring', partOfSpeech: 'noun', gender: 'f', theme: 'nature', exampleKu: 'Bihar tê û dinya ji nû ve şîn dibe.', exampleEn: 'Spring comes and the world turns green again.', wordTr: 'ilkbahar', exampleTr: 'Bahar gelir ve dünya yeniden yeşerir.' },
  { id: 'v097', wordKu: 'havîn', wordEn: 'summer', partOfSpeech: 'noun', gender: 'f', theme: 'nature', exampleKu: 'Havîn germ e; roj dirêj dibin.', exampleEn: 'Summer is hot; the days get long.', wordTr: 'yaz', exampleTr: 'Yaz sıcaktır; günler uzar.' },
  { id: 'v098', wordKu: 'payîz', wordEn: 'autumn', partOfSpeech: 'noun', gender: 'f', theme: 'nature', exampleKu: 'Di payîzê de, pelên daran zer dibin.', exampleEn: 'In autumn, the leaves of the trees turn yellow.', wordTr: 'sonbahar', exampleTr: 'Sonbaharda ağaçların yaprakları sararır.' },
  { id: 'v099', wordKu: 'zivistan', wordEn: 'winter', partOfSpeech: 'noun', gender: 'f', theme: 'nature', exampleKu: 'Zivistan sar e û berf dibare.', exampleEn: 'Winter is cold and snow falls.', wordTr: 'kış', exampleTr: 'Kış soğuktur ve kar yağar.' },
  { id: 'v100', wordKu: 'ezman', wordEn: 'sky', partOfSpeech: 'noun', gender: 'm', theme: 'nature', wordTr: 'gökyüzü' },

  // === ANIMALS ===
  { id: 'v101', wordKu: 'gur', wordEn: 'wolf', partOfSpeech: 'noun', gender: 'm', theme: 'animals', exampleKu: 'Dema ku gur tê, kûçik direye.', exampleEn: 'When a wolf comes, the dog barks.', wordTr: 'kurt', exampleTr: 'Bir kurt geldiğinde köpek havlar.' },
  { id: 'v102', wordKu: 'se', wordEn: 'dog', partOfSpeech: 'noun', gender: 'm', theme: 'animals', wordTr: 'köpek' },
  { id: 'v103', wordKu: 'mî', wordEn: 'sheep', partOfSpeech: 'noun', gender: 'f', theme: 'animals', wordTr: 'koyun' },
  { id: 'v104', wordKu: 'bizin', wordEn: 'goat', partOfSpeech: 'noun', gender: 'f', theme: 'animals', wordTr: 'keçi' },
  { id: 'v105', wordKu: 'hesp', wordEn: 'horse', partOfSpeech: 'noun', gender: 'm', theme: 'animals', wordTr: 'at' },
  { id: 'v106', wordKu: 'teyr', wordEn: 'bird', partOfSpeech: 'noun', gender: 'm', theme: 'animals', wordTr: 'kuş' },
  { id: 'v107', wordKu: 'mar', wordEn: 'snake', partOfSpeech: 'noun', gender: 'm', theme: 'animals', wordTr: 'yılan' },
  { id: 'v108', wordKu: 'pez', wordEn: 'sheep (collective)', partOfSpeech: 'noun', gender: 'f', theme: 'animals', exampleKu: 'Pez li ser çiyan diçêrin.', exampleEn: 'The sheep graze on top of the mountains.', wordTr: 'davar, koyun sürüsü', exampleTr: 'Koyunlar dağların üstünde otlar.' },
  { id: 'v109', wordKu: 'ga', wordEn: 'ox, bull', partOfSpeech: 'noun', gender: 'm', theme: 'animals', wordTr: 'öküz, boğa' },
  { id: 'v110', wordKu: 'pisîk', wordEn: 'cat', partOfSpeech: 'noun', gender: 'f', theme: 'animals', wordTr: 'kedi' },
  { id: 'v111', wordKu: 'mûrî', wordEn: 'ant', partOfSpeech: 'noun', gender: 'f', theme: 'animals', wordTr: 'karınca' },
  { id: 'v112', wordKu: 'kew', wordEn: 'partridge', partOfSpeech: 'noun', gender: 'm', theme: 'animals', wordTr: 'keklik' },
  { id: 'v113', wordKu: 'rêvî', wordEn: 'fox', partOfSpeech: 'noun', gender: 'm', theme: 'animals', exampleKu: 'Rêvî, ez pir birsî me.', exampleEn: 'Fox, I am very hungry.', wordTr: 'tilki', exampleTr: 'Tilki, ben çok açım.' },
  { id: 'v114', wordKu: 'ker', wordEn: 'donkey', partOfSpeech: 'noun', gender: 'm', theme: 'animals', wordTr: 'eşek' },

  // === COLORS & DESCRIPTION ===
  { id: 'v115', wordKu: 'sor', wordEn: 'red', partOfSpeech: 'adj', theme: 'description', exampleKu: 'Rengên wî sor, kesk û zer in.', exampleEn: 'His colors are red, green and yellow.', wordTr: 'kırmızı', exampleTr: 'Renkleri kırmızı, yeşil ve sarıdır.' },
  { id: 'v116', wordKu: 'reş', wordEn: 'black', partOfSpeech: 'adj', theme: 'description', exampleKu: 'Porê wê reş e.', exampleEn: 'Her hair is black.', wordTr: 'siyah', exampleTr: 'Onun saçı siyah.' },
  { id: 'v117', wordKu: 'kesk', wordEn: 'green', partOfSpeech: 'adj', theme: 'description', exampleKu: 'Di biharê de, gul û giya kesk dibin.', exampleEn: 'In spring, flowers and grass turn green.', wordTr: 'yeşil', exampleTr: 'İlkbaharda çiçekler ve çimenler yeşerir.' },
  { id: 'v118', wordKu: 'zer', wordEn: 'yellow', partOfSpeech: 'adj', theme: 'description', exampleKu: 'Rengên wî sor, kesk û zer in.', exampleEn: 'His colors are red, green and yellow.', wordTr: 'sarı', exampleTr: 'Renkleri kırmızı, yeşil ve sarıdır.' },
  { id: 'v119', wordKu: 'spî', wordEn: 'white', partOfSpeech: 'adj', theme: 'description', exampleKu: 'Çiya spî dibin.', exampleEn: 'The mountains turn white.', wordTr: 'beyaz', exampleTr: 'Dağlar beyaz olur.' },
  { id: 'v120', wordKu: 'şîn', wordEn: 'blue, green', partOfSpeech: 'adj', theme: 'description', exampleKu: 'Bihar tê û dinya ji nû ve şîn dibe.', exampleEn: 'Spring comes and the world turns green again.', wordTr: 'mavi, yeşil', exampleTr: 'Bahar gelir ve dünya yeniden yeşerir.' },
  { id: 'v121', wordKu: 'mezin', wordEn: 'big, great', partOfSpeech: 'adj', theme: 'description', exampleKu: 'Mirovê mezin.', exampleEn: 'The big man.', wordTr: 'büyük, ulu', exampleTr: 'Büyük adam.' },
  { id: 'v122', wordKu: 'biçûk', wordEn: 'small, little', partOfSpeech: 'adj', theme: 'description', exampleKu: 'Mala me li gundekî biçûk e.', exampleEn: 'Our home is in a small village.', wordTr: 'küçük, ufak', exampleTr: 'Evimiz küçük bir köydedir.' },
  { id: 'v123', wordKu: 'xweş', wordEn: 'nice, pleasant', partOfSpeech: 'adj', theme: 'description', exampleKu: 'Jiyana me xweş e.', exampleEn: 'Our life is nice.', wordTr: 'hoş, güzel', exampleTr: 'Hayatımız güzeldir.' },
  { id: 'v124', wordKu: 'germ', wordEn: 'warm, hot', partOfSpeech: 'adj', theme: 'description', exampleKu: 'Havîn germ e; roj dirêj dibin.', exampleEn: 'Summer is hot; the days get long.', wordTr: 'sıcak, ılık', exampleTr: 'Yaz sıcaktır; günler uzar.' },
  { id: 'v125', wordKu: 'sar', wordEn: 'cold', partOfSpeech: 'adj', theme: 'description', exampleKu: 'Ne sar e.', exampleEn: 'It is not cold.', wordTr: 'soğuk', exampleTr: 'Soğuk değil.' },
  { id: 'v126', wordKu: 'bilind', wordEn: 'high, tall', partOfSpeech: 'adj', theme: 'description', exampleKu: 'Çiyayên Kurdistanê pir bilind in.', exampleEn: 'The mountains of Kurdistan are very high.', wordTr: 'yüksek, uzun', exampleTr: 'Kürdistan’ın dağları çok yüksektir.' },
  { id: 'v127', wordKu: 'kûr', wordEn: 'deep', partOfSpeech: 'adj', theme: 'description', wordTr: 'derin' },
  { id: 'v128', wordKu: 'dirêj', wordEn: 'long', partOfSpeech: 'adj', theme: 'description', exampleKu: 'Havîn germ e; roj dirêj dibin.', exampleEn: 'Summer is hot; the days get long.', wordTr: 'uzun', exampleTr: 'Yaz sıcaktır; günler uzar.' },
  { id: 'v129', wordKu: 'kurt', wordEn: 'short, brief', partOfSpeech: 'adj', theme: 'description', wordTr: 'kısa' },
  { id: 'v130', wordKu: 'nû', wordEn: 'new', partOfSpeech: 'adj', theme: 'description', exampleKu: 'Kitêba wî nû ye.', exampleEn: 'His book is new.', wordTr: 'yeni', exampleTr: 'Onun kitabı yeni.' },
  { id: 'v131', wordKu: 'kevin', wordEn: 'old, ancient', partOfSpeech: 'adj', theme: 'description', wordTr: 'eski, kadim' },
  { id: 'v132', wordKu: 'paqij', wordEn: 'clean', partOfSpeech: 'adj', theme: 'description', exampleKu: 'Ode paqij e.', exampleEn: 'The room is clean.', wordTr: 'temiz', exampleTr: 'Oda temiz.' },
  { id: 'v133', wordKu: 'rind', wordEn: 'beautiful', partOfSpeech: 'adj', theme: 'description', wordTr: 'güzel' },
  { id: 'v134', wordKu: 'giran', wordEn: 'heavy; serious', partOfSpeech: 'adj', theme: 'description', wordTr: 'ağır; ciddi' },

  // === NUMBERS ===
  { id: 'v135', wordKu: 'yek', wordEn: 'one', partOfSpeech: 'num', theme: 'numbers', exampleKu: 'Messi yek ji baştirîn futbolîstên dinyayê ye.', exampleEn: 'Messi is one of the best footballers in the world.', wordTr: 'bir', exampleTr: 'Messi, dünyanın en iyi futbolcularından biridir.' },
  { id: 'v136', wordKu: 'du', wordEn: 'two', partOfSpeech: 'num', theme: 'numbers', exampleKu: 'Du bira û xwişkeke min hene.', exampleEn: 'I have two brothers and a sister.', wordTr: 'iki', exampleTr: 'İki erkek kardeşim ve bir kız kardeşim var.' },
  { id: 'v137', wordKu: 'sê', wordEn: 'three', partOfSpeech: 'num', theme: 'numbers', wordTr: 'üç' },
  { id: 'v138', wordKu: 'çar', wordEn: 'four', partOfSpeech: 'num', theme: 'numbers', exampleKu: 'Di salê de çar demsal hene.', exampleEn: 'There are four seasons in the year.', wordTr: 'dört', exampleTr: 'Yılda dört mevsim vardır.' },
  { id: 'v139', wordKu: 'pênc', wordEn: 'five', partOfSpeech: 'num', theme: 'numbers', wordTr: 'beş' },
  { id: 'v140', wordKu: 'şeş', wordEn: 'six', partOfSpeech: 'num', theme: 'numbers', wordTr: 'altı' },
  { id: 'v141', wordKu: 'heft', wordEn: 'seven', partOfSpeech: 'num', theme: 'numbers', wordTr: 'yedi' },
  { id: 'v142', wordKu: 'heşt', wordEn: 'eight', partOfSpeech: 'num', theme: 'numbers', wordTr: 'sekiz' },
  { id: 'v143', wordKu: 'neh', wordEn: 'nine', partOfSpeech: 'num', theme: 'numbers', wordTr: 'dokuz' },
  { id: 'v144', wordKu: 'deh', wordEn: 'ten', partOfSpeech: 'num', theme: 'numbers', wordTr: 'on' },
  { id: 'v145', wordKu: 'bîst', wordEn: 'twenty', partOfSpeech: 'num', theme: 'numbers', exampleKu: 'Ew di bîst û yekê adarê de tê pîrozkirin.', exampleEn: 'It is celebrated on the twenty-first of March.', wordTr: 'yirmi', exampleTr: 'Yirmi bir Mart’ta kutlanır.' },
  { id: 'v146', wordKu: 'sî', wordEn: 'thirty', partOfSpeech: 'num', theme: 'numbers', wordTr: 'otuz' },
  { id: 'v147', wordKu: 'çil', wordEn: 'forty', partOfSpeech: 'num', theme: 'numbers', wordTr: 'kırk' },
  { id: 'v148', wordKu: 'pêncî', wordEn: 'fifty', partOfSpeech: 'num', theme: 'numbers', wordTr: 'elli' },
  { id: 'v149', wordKu: 'sed', wordEn: 'hundred', partOfSpeech: 'num', theme: 'numbers', wordTr: 'yüz (sayı)' },
  { id: 'v150', wordKu: 'hezar', wordEn: 'thousand', partOfSpeech: 'num', theme: 'numbers', wordTr: 'bin' },

  // === TIME ===
  { id: 'v151', wordKu: 'roj', wordEn: 'day', partOfSpeech: 'noun', gender: 'f', theme: 'time', exampleKu: 'Ew her roj diçe dibistanê.', exampleEn: 'He goes to school every day.', wordTr: 'gün', exampleTr: 'Her gün okula gider.' },
  { id: 'v152', wordKu: 'şev', wordEn: 'night', partOfSpeech: 'noun', gender: 'f', theme: 'time', exampleKu: 'Şevê, ez kitêbekê dixwînim.', exampleEn: 'At night, I read a book.', wordTr: 'gece', exampleTr: 'Gece bir kitap okurum.' },
  { id: 'v153', wordKu: 'hefte', wordEn: 'week', partOfSpeech: 'noun', gender: 'f', theme: 'time', wordTr: 'hafta' },
  { id: 'v154', wordKu: 'meh', wordEn: 'month', partOfSpeech: 'noun', gender: 'f', theme: 'time', wordTr: 'ay' },
  { id: 'v155', wordKu: 'sal', wordEn: 'year', partOfSpeech: 'noun', gender: 'f', theme: 'time', exampleKu: 'Di salê de çar demsal hene.', exampleEn: 'There are four seasons in the year.', wordTr: 'yıl', exampleTr: 'Yılda dört mevsim vardır.' },
  { id: 'v156', wordKu: 'saet', wordEn: 'hour, clock', partOfSpeech: 'noun', gender: 'f', theme: 'time', wordTr: 'saat' },
  { id: 'v157', wordKu: 'sibeh', wordEn: 'morning; tomorrow', partOfSpeech: 'noun', gender: 'f', theme: 'time', wordTr: 'sabah; yarın' },
  { id: 'v158', wordKu: 'êvar', wordEn: 'evening', partOfSpeech: 'noun', gender: 'f', theme: 'time', exampleKu: 'Êvarê, şivan vedigere gund.', exampleEn: 'In the evening, the shepherd returns to the village.', wordTr: 'akşam', exampleTr: 'Akşam çoban köye döner.' },
  { id: 'v159', wordKu: 'niha', wordEn: 'now', partOfSpeech: 'adv', theme: 'time', wordTr: 'şimdi' },
  { id: 'v160', wordKu: 'îro', wordEn: 'today', partOfSpeech: 'adv', theme: 'time', exampleKu: 'Îro ez diçim bazarê.', exampleEn: 'Today I am going to the market.', wordTr: 'bugün', exampleTr: 'Bugün pazara gidiyorum.' },
  { id: 'v161', wordKu: 'duh', wordEn: 'yesterday', partOfSpeech: 'adv', theme: 'time', wordTr: 'dün' },
  { id: 'v162', wordKu: 'zû', wordEn: 'soon, early', partOfSpeech: 'adv', theme: 'time', exampleKu: 'Ez her sibe zû radibim.', exampleEn: 'I get up early every morning.', wordTr: 'yakında, erken', exampleTr: 'Her sabah erken kalkarım.' },
  { id: 'v163', wordKu: 'dereng', wordEn: 'late', partOfSpeech: 'adj', theme: 'time', wordTr: 'geç' },
  { id: 'v164', wordKu: 'hertim', wordEn: 'always', partOfSpeech: 'adv', theme: 'time', exampleKu: 'Evîn hertim alîkariya me dike.', exampleEn: 'Evîn always helps us.', wordTr: 'her zaman', exampleTr: 'Evîn bize her zaman yardım eder.' },

  // === CORE VERBS ===
  { id: 'v165', wordKu: 'çûn', wordEn: 'to go', partOfSpeech: 'verb', theme: 'verbs', exampleKu: 'Ez diçim mal.', exampleEn: 'I go home.', wordTr: 'gitmek', exampleTr: 'Eve giderim.' },
  { id: 'v166', wordKu: 'hatin', wordEn: 'to come', partOfSpeech: 'verb', theme: 'verbs', exampleKu: 'Ew tê vir.', exampleEn: 'He comes here.', wordTr: 'gelmek', exampleTr: 'O buraya gelir.' },
  { id: 'v167', wordKu: 'dîtin', wordEn: 'to see', partOfSpeech: 'verb', theme: 'verbs', exampleKu: 'Ez te dibînim.', exampleEn: 'I see you.', wordTr: 'görmek', exampleTr: 'Seni görüyorum.' },
  { id: 'v168', wordKu: 'xwarin', wordEn: 'to eat', partOfSpeech: 'verb', theme: 'verbs', exampleKu: 'Pêşî, ez taştê dixwim.', exampleEn: 'First, I eat breakfast.', wordTr: 'yemek (fiil)', exampleTr: 'Önce kahvaltımı yerim.' },
  { id: 'v169', wordKu: 'vexwarin', wordEn: 'to drink', partOfSpeech: 'verb', theme: 'verbs', exampleKu: 'Em li malê bi hev re çay vedixwin.', exampleEn: 'We drink tea together at home.', wordTr: 'içmek', exampleTr: 'Evde birlikte çay içeriz.' },
  { id: 'v170', wordKu: 'zanîn', wordEn: 'to know', partOfSpeech: 'verb', theme: 'verbs', exampleKu: 'Ez dizanim.', exampleEn: 'I know.', wordTr: 'bilmek', exampleTr: 'Biliyorum.' },
  { id: 'v171', wordKu: 'xwestin', wordEn: 'to want', partOfSpeech: 'verb', theme: 'verbs', exampleKu: 'Ez dixwazim.', exampleEn: 'I want.', wordTr: 'istemek', exampleTr: 'İstiyorum.' },
  { id: 'v172', wordKu: 'kirin', wordEn: 'to do, to make', partOfSpeech: 'verb', theme: 'verbs', wordTr: 'yapmak, etmek' },
  { id: 'v173', wordKu: 'gotin', wordEn: 'to say', partOfSpeech: 'verb', theme: 'verbs', exampleKu: 'Kurd dibêjin: "Çiya dostên kurdan in."', exampleEn: 'Kurds say: “Mountains are the friends of the Kurds.”', wordTr: 'söylemek', exampleTr: 'Kürtler der ki: “Dağlar Kürtlerin dostudur.”' },
  { id: 'v174', wordKu: 'man', wordEn: 'to remain, stay', partOfSpeech: 'verb', theme: 'verbs', wordTr: 'kalmak' },
  { id: 'v175', wordKu: 'bûn', wordEn: 'to be, become', partOfSpeech: 'verb', theme: 'verbs', exampleKu: 'Nexweş sax dibin û vedigerin malê.', exampleEn: 'The patients get well and return home.', wordTr: 'olmak', exampleTr: 'Hastalar iyileşir ve eve döner.' },
  { id: 'v176', wordKu: 'dan', wordEn: 'to give', partOfSpeech: 'verb', theme: 'verbs', exampleKu: 'Diya wî derman dide.', exampleEn: 'His mother gives him medicine.', wordTr: 'vermek', exampleTr: 'Annesi ona ilaç verir.' },
  { id: 'v177', wordKu: 'girtin', wordEn: 'to take, hold, close', partOfSpeech: 'verb', theme: 'verbs', wordTr: 'almak, tutmak, kapatmak' },
  { id: 'v178', wordKu: 'xwendin', wordEn: 'to read, study', partOfSpeech: 'verb', theme: 'verbs', exampleKu: 'Ez dixwazim bixwînim.', exampleEn: 'I want to read.', wordTr: 'okumak, ders çalışmak', exampleTr: 'Okumak istiyorum.' },
  { id: 'v179', wordKu: 'nivîsandin', wordEn: 'to write', partOfSpeech: 'verb', theme: 'verbs', wordTr: 'yazmak' },
  { id: 'v180', wordKu: 'axaftin', wordEn: 'to speak', partOfSpeech: 'verb', theme: 'verbs', exampleKu: 'Tu dikarî biaxivî?', exampleEn: 'Can you speak?', wordTr: 'konuşmak', exampleTr: 'Konuşabilir misin?' },
  { id: 'v181', wordKu: 'bihîstin', wordEn: 'to hear', partOfSpeech: 'verb', theme: 'verbs', wordTr: 'duymak' },
  { id: 'v182', wordKu: 'karîn', wordEn: 'to be able', partOfSpeech: 'verb', theme: 'verbs', exampleKu: 'Ez dikarim.', exampleEn: 'I can.', wordTr: 'yapabilmek, muktedir olmak', exampleTr: 'Yapabilirim.' },
  { id: 'v183', wordKu: 'şûştin', wordEn: 'to wash', partOfSpeech: 'verb', theme: 'verbs', wordTr: 'yıkamak' },
  { id: 'v184', wordKu: 'vekirin', wordEn: 'to open', partOfSpeech: 'verb', theme: 'verbs', wordTr: 'açmak' },
  { id: 'v185', wordKu: 'mirin', wordEn: 'to die', partOfSpeech: 'verb', theme: 'verbs', wordTr: 'ölmek' },
  { id: 'v186', wordKu: 'jîn', wordEn: 'to live', partOfSpeech: 'verb', theme: 'verbs', exampleKu: 'Ew li bajarê Amedê dijî.', exampleEn: 'He lives in the city of Amed (Diyarbakir).', wordTr: 'yaşamak', exampleTr: 'Amed (Diyarbakır) şehrinde yaşar.' },
  { id: 'v187', wordKu: 'ketin', wordEn: 'to fall', partOfSpeech: 'verb', theme: 'verbs', wordTr: 'düşmek' },
  { id: 'v188', wordKu: 'rabûn', wordEn: 'to get up, rise', partOfSpeech: 'verb', theme: 'verbs', exampleKu: 'Ez her sibe zû radibim.', exampleEn: 'I get up early every morning.', wordTr: 'kalkmak, ayağa kalkmak', exampleTr: 'Her sabah erken kalkarım.' },
  { id: 'v189', wordKu: 'rûniştin', wordEn: 'to sit', partOfSpeech: 'verb', theme: 'verbs', wordTr: 'oturmak' },
  { id: 'v190', wordKu: 'meşiyan', wordEn: 'to walk', partOfSpeech: 'verb', theme: 'verbs', wordTr: 'yürümek' },
  { id: 'v191', wordKu: 'hez kirin', wordEn: 'to like, love', partOfSpeech: 'verb', theme: 'verbs', exampleKu: 'Ew ji çiyayan û gulan hez dike.', exampleEn: 'He loves mountains and flowers.', wordTr: 'sevmek', exampleTr: 'Dağları ve çiçekleri sever.' },
  { id: 'v192', wordKu: 'fêr bûn', wordEn: 'to learn', partOfSpeech: 'verb', theme: 'verbs', exampleKu: 'Li dibistanê, ez kurdî fêr dibim.', exampleEn: 'At school, I learn Kurdish.', wordTr: 'öğrenmek', exampleTr: 'Okulda Kürtçe öğrenirim.' },
  { id: 'v193', wordKu: 'tirsîn', wordEn: 'to be afraid', partOfSpeech: 'verb', theme: 'verbs', wordTr: 'korkmak' },
  { id: 'v194', wordKu: 'geriyan', wordEn: 'to wander, look for', partOfSpeech: 'verb', theme: 'verbs', exampleKu: 'Dûre ez li kirasekî nû digerim.', exampleEn: 'Then I look for a new shirt.', wordTr: 'dolaşmak, aramak', exampleTr: 'Sonra yeni bir gömlek arıyorum.' },

  // === EMOTIONS & STATES ===
  { id: 'v195', wordKu: 'kêfxweş', wordEn: 'happy', partOfSpeech: 'adj', theme: 'emotions', exampleKu: 'Ez gelek kêfxweş im.', exampleEn: 'I am very happy.', wordTr: 'mutlu', exampleTr: 'Çok mutluyum.' },
  { id: 'v196', wordKu: 'dilşa', wordEn: 'glad, happy', partOfSpeech: 'adj', theme: 'emotions', wordTr: 'memnun, sevinçli' },
  { id: 'v197', wordKu: 'xemgîn', wordEn: 'sad', partOfSpeech: 'adj', theme: 'emotions', wordTr: 'üzgün' },
  { id: 'v198', wordKu: 'birsî', wordEn: 'hungry', partOfSpeech: 'adj', theme: 'emotions', exampleKu: 'Ez birsî me.', exampleEn: 'I am hungry.', wordTr: 'aç', exampleTr: 'Açım.' },
  { id: 'v199', wordKu: 'tî', wordEn: 'thirsty', partOfSpeech: 'adj', theme: 'emotions', exampleKu: 'Ez tî me.', exampleEn: 'I am thirsty.', wordTr: 'susamış', exampleTr: 'Susadım.' },
  { id: 'v200', wordKu: 'westiyayî', wordEn: 'tired', partOfSpeech: 'adj', theme: 'emotions', wordTr: 'yorgun' },
  { id: 'v201', wordKu: 'hêrsbûyî', wordEn: 'angry', partOfSpeech: 'adj', theme: 'emotions', wordTr: 'kızgın, öfkeli' },
  { id: 'v202', wordKu: 'bêdeng', wordEn: 'silent', partOfSpeech: 'adj', theme: 'emotions', wordTr: 'sessiz' },
  { id: 'v203', wordKu: 'evîn', wordEn: 'love', partOfSpeech: 'noun', gender: 'f', theme: 'emotions', wordTr: 'aşk, sevgi' },
  { id: 'v204', wordKu: 'tirs', wordEn: 'fear', partOfSpeech: 'noun', gender: 'f', theme: 'emotions', wordTr: 'korku' },
  { id: 'v205', wordKu: 'hêvî', wordEn: 'hope', partOfSpeech: 'noun', gender: 'f', theme: 'emotions', wordTr: 'umut' },
  { id: 'v206', wordKu: 'derd', wordEn: 'pain, trouble', partOfSpeech: 'noun', gender: 'm', theme: 'emotions', wordTr: 'dert, sıkıntı' },
  { id: 'v207', wordKu: 'kul', wordEn: 'suffering', partOfSpeech: 'noun', gender: 'f', theme: 'emotions', wordTr: 'ıstırap, dert' },
  { id: 'v208', wordKu: 'şa', wordEn: 'happy', partOfSpeech: 'adj', theme: 'emotions', exampleKu: 'Ew pir şa ye.', exampleEn: 'He is very happy.', wordTr: 'mutlu, sevinçli', exampleTr: 'Çok mutlu.' },

  // === PLACES & TRAVEL ===
  { id: 'v209', wordKu: 'bajar', wordEn: 'city', partOfSpeech: 'noun', gender: 'm', theme: 'places', exampleKu: 'Ew bajarekî mezin e.', exampleEn: 'That is a big city.', wordTr: 'şehir', exampleTr: 'Şu büyük bir şehir.' },
  { id: 'v210', wordKu: 'gund', wordEn: 'village', partOfSpeech: 'noun', gender: 'm', theme: 'places', exampleKu: 'Ez ji gund im.', exampleEn: 'I am from the village.', wordTr: 'köy', exampleTr: 'Köydenim.' },
  { id: 'v211', wordKu: 'welat', wordEn: 'country, homeland', partOfSpeech: 'noun', gender: 'm', theme: 'places', exampleKu: 'Ew ji welatê Arjantînê ye.', exampleEn: 'He is from Argentina.', wordTr: 'ülke, vatan', exampleTr: 'O, Arjantin’dendir.' },
  { id: 'v212', wordKu: 'rê', wordEn: 'road, way', partOfSpeech: 'noun', gender: 'f', theme: 'places', wordTr: 'yol' },
  { id: 'v213', wordKu: 'dibistan', wordEn: 'school', partOfSpeech: 'noun', gender: 'f', theme: 'places', exampleKu: 'Piştre ez diçim dibistanê.', exampleEn: 'Then I go to school.', wordTr: 'okul', exampleTr: 'Sonra okula giderim.' },
  { id: 'v214', wordKu: 'dikan', wordEn: 'shop', partOfSpeech: 'noun', gender: 'f', theme: 'places', exampleKu: 'Mişterî her roj tên dikana wî.', exampleEn: 'Customers come to his shop every day.', wordTr: 'dükkân', exampleTr: 'Müşteriler her gün onun dükkânına gelir.' },
  { id: 'v215', wordKu: 'Kurdistan', wordEn: 'Kurdistan', partOfSpeech: 'noun', gender: 'f', theme: 'places', exampleKu: 'Ew ji çiyayên Kurdistanê îlham digire.', exampleEn: 'She takes inspiration from the mountains of Kurdistan.', wordTr: 'Kürdistan', exampleTr: 'Kürdistan’ın dağlarından ilham alır.' },
  { id: 'v216', wordKu: 'cih', wordEn: 'place', partOfSpeech: 'noun', gender: 'm', theme: 'places', wordTr: 'yer' },
  { id: 'v217', wordKu: 'kolan', wordEn: 'street', partOfSpeech: 'noun', gender: 'f', theme: 'places', wordTr: 'sokak' },
  { id: 'v218', wordKu: 'dûr', wordEn: 'far', partOfSpeech: 'adj', theme: 'places', wordTr: 'uzak' },
  { id: 'v219', wordKu: 'nêzîk', wordEn: 'near', partOfSpeech: 'adj', theme: 'places', wordTr: 'yakın' },

  // === EDUCATION & WORK ===
  { id: 'v220', wordKu: 'mamoste', wordEn: 'teacher', partOfSpeech: 'noun', gender: 'm/f', theme: 'education', exampleKu: 'Bavê min mamoste ye.', exampleEn: 'My father is a teacher.', wordTr: 'öğretmen', exampleTr: 'Babam öğretmendir.' },
  { id: 'v221', wordKu: 'şagirt', wordEn: 'student, pupil', partOfSpeech: 'noun', gender: 'm/f', theme: 'education', wordTr: 'öğrenci' },
  { id: 'v222', wordKu: 'ders', wordEn: 'lesson', partOfSpeech: 'noun', gender: 'f', theme: 'education', wordTr: 'ders' },
  { id: 'v223', wordKu: 'ziman', wordEn: 'language', partOfSpeech: 'noun', gender: 'm', theme: 'education', exampleKu: 'Zimanê kurdî xweş e.', exampleEn: 'The Kurdish language is nice.', wordTr: 'dil', exampleTr: 'Kürt dili güzeldir.' },
  { id: 'v224', wordKu: 'kar', wordEn: 'work, job', partOfSpeech: 'noun', gender: 'm', theme: 'education', exampleKu: 'Ew li nexweşxaneyê kar dike.', exampleEn: 'She works at the hospital.', wordTr: 'iş', exampleTr: 'Hastanede çalışır.' },
  { id: 'v225', wordKu: 'xebat', wordEn: 'work, struggle', partOfSpeech: 'noun', gender: 'f', theme: 'education', wordTr: 'çalışma, mücadele' },
  { id: 'v226', wordKu: 'pirtûk', wordEn: 'book', partOfSpeech: 'noun', gender: 'f', theme: 'education', wordTr: 'kitap' },
  { id: 'v227', wordKu: 'rojname', wordEn: 'newspaper', partOfSpeech: 'noun', gender: 'f', theme: 'education', wordTr: 'gazete' },
  { id: 'v228', wordKu: 'kovar', wordEn: 'journal, magazine', partOfSpeech: 'noun', gender: 'f', theme: 'education', wordTr: 'dergi' },
  { id: 'v229', wordKu: 'zanîngeh', wordEn: 'university', partOfSpeech: 'noun', gender: 'f', theme: 'education', wordTr: 'üniversite' },

  // === KURDISH CULTURE ===
  { id: 'v230', wordKu: 'Newroz', wordEn: 'Kurdish New Year (March 21)', partOfSpeech: 'noun', gender: 'f', theme: 'culture', exampleKu: 'Newroz pîroz be!', exampleEn: 'Happy Newroz!', wordTr: 'Newroz (Kürt Yeni Yılı, 21 Mart)', exampleTr: 'Newroz kutlu olsun!' },
  { id: 'v231', wordKu: 'govend', wordEn: 'Kurdish line dance', partOfSpeech: 'noun', gender: 'f', theme: 'culture', wordTr: 'govend (Kürt halayı)' },
  { id: 'v232', wordKu: 'stran', wordEn: 'song', partOfSpeech: 'noun', gender: 'f', theme: 'culture', exampleKu: 'Ew direqisin û stran dibêjin.', exampleEn: 'They dance and sing songs.', wordTr: 'şarkı, türkü', exampleTr: 'Dans eder ve şarkı söylerler.' },
  { id: 'v233', wordKu: 'dengbêj', wordEn: 'singer, bard', partOfSpeech: 'noun', gender: 'm/f', theme: 'culture', exampleKu: 'Dengbêjek li quncikekî stranan dibêje.', exampleEn: 'A bard sings songs in a corner.', wordTr: 'dengbêj (ozan, halk şarkıcısı)', exampleTr: 'Bir dengbêj bir köşede şarkılar söylüyor.' },
  { id: 'v234', wordKu: 'azadî', wordEn: 'freedom, liberty', partOfSpeech: 'noun', gender: 'f', theme: 'culture', exampleKu: 'Agir sembola ronahiyê û azadiyê ye.', exampleEn: 'Fire is the symbol of light and freedom.', wordTr: 'özgürlük, hürriyet', exampleTr: 'Ateş, aydınlığın ve özgürlüğün sembolüdür.' },
  { id: 'v235', wordKu: 'çîrok', wordEn: 'story', partOfSpeech: 'noun', gender: 'f', theme: 'culture', exampleKu: 'Ji bo wê, her avahî çîrokek e.', exampleEn: 'For her, every building is a story.', wordTr: 'hikâye, masal', exampleTr: 'Onun için her bina bir hikâyedir.' },
  { id: 'v236', wordKu: 'şoreş', wordEn: 'revolution', partOfSpeech: 'noun', gender: 'f', theme: 'culture', wordTr: 'devrim' },
  { id: 'v237', wordKu: 'kurd', wordEn: 'Kurd', partOfSpeech: 'noun', gender: 'm/f', theme: 'culture', exampleKu: 'Ez kurd im.', exampleEn: 'I am Kurdish.', wordTr: 'Kürt', exampleTr: 'Ben Kürdüm.' },
  { id: 'v238', wordKu: 'kurdî', wordEn: 'Kurdish (language)', partOfSpeech: 'noun', gender: 'f', theme: 'culture', exampleKu: 'Li dibistanê, ez kurdî fêr dibim.', exampleEn: 'At school, I learn Kurdish.', wordTr: 'Kürtçe', exampleTr: 'Okulda Kürtçe öğrenirim.' },
  { id: 'v239', wordKu: 'dîrok', wordEn: 'history', partOfSpeech: 'noun', gender: 'f', theme: 'culture', wordTr: 'tarih' },
  { id: 'v240', wordKu: 'edebiyat', wordEn: 'literature', partOfSpeech: 'noun', gender: 'f', theme: 'culture', wordTr: 'edebiyat' },

  // === FUNCTION WORDS ===
  { id: 'v241', wordKu: 'ev', wordEn: 'this, these', partOfSpeech: 'demon', theme: 'function', exampleKu: 'Ev baş e.', exampleEn: 'This is good.', wordTr: 'bu, bunlar', exampleTr: 'Bu iyi.' },
  { id: 'v242', wordKu: 'ew', wordEn: 'that, those; he/she/it', partOfSpeech: 'demon', theme: 'function', exampleKu: 'Ew nan e.', exampleEn: 'That is bread.', wordTr: 'şu, şunlar; o', exampleTr: 'Şu ekmek.' },
  { id: 'v243', wordKu: 'her', wordEn: 'every, each', partOfSpeech: 'adj', theme: 'function', exampleKu: 'Her demsal rengek û xweşiyekê tîne.', exampleEn: 'Each season brings a color and a beauty.', wordTr: 'her', exampleTr: 'Her mevsim bir renk ve bir güzellik getirir.' },
  { id: 'v244', wordKu: 'çi', wordEn: 'what?', partOfSpeech: 'pron', theme: 'function', wordTr: 'ne?' },
  { id: 'v245', wordKu: 'kî', wordEn: 'who?', partOfSpeech: 'pron', theme: 'function', wordTr: 'kim?' },
  { id: 'v246', wordKu: 'çima', wordEn: 'why?', partOfSpeech: 'adv', theme: 'function', wordTr: 'neden?' },
  { id: 'v247', wordKu: 'çawa', wordEn: 'how?', partOfSpeech: 'adv', theme: 'function', wordTr: 'nasıl?' },
  { id: 'v248', wordKu: 'ku', wordEn: 'that, which, where', partOfSpeech: 'conj', theme: 'function', wordTr: 'ki, …diği' },
  { id: 'v249', wordKu: 'lê', wordEn: 'but', partOfSpeech: 'conj', theme: 'function', exampleKu: 'Lê ew nexweş e.', exampleEn: 'But he is sick.', wordTr: 'ama, fakat', exampleTr: 'Ama o hasta.' },
  { id: 'v250', wordKu: 'û', wordEn: 'and', partOfSpeech: 'conj', theme: 'function', exampleKu: 'Ew fêkî û sebzeyan difiroşe.', exampleEn: 'He sells fruit and vegetables.', wordTr:'ve', exampleTr: 'Meyve ve sebze satar.' },
  { id: 'v251', wordKu: 'ji', wordEn: 'from, of', partOfSpeech: 'prep', theme: 'function', exampleKu: 'Av ji çiyan diherike.', exampleEn: 'Water flows from the mountains.', wordTr: '…den, …in', exampleTr: 'Dağlardan su akar.' },
  { id: 'v252', wordKu: 'bi', wordEn: 'with, by', partOfSpeech: 'prep', theme: 'function', exampleKu: 'Adem bi hunera xwe pir kêfxweş e.', exampleEn: 'Adem is very happy with his art.', wordTr: 'ile', exampleTr: 'Adem kendi sanatıyla çok mutludur.' },
  { id: 'v253', wordKu: 'li', wordEn: 'in, at, to', partOfSpeech: 'prep', theme: 'function', exampleKu: 'Azad li malê ye.', exampleEn: 'Azad is at home.', wordTr: '…de, …e', exampleTr: 'Azad evde.' },
  { id: 'v254', wordKu: 'di … de', wordEn: 'in', partOfSpeech: 'prep', theme: 'function', exampleKu: 'Di jiyanê de, zîrekî ji xurtiyê çêtir e.', exampleEn: 'In life, cleverness is better than strength.', wordTr: '…de (içinde)', exampleTr: 'Hayatta akıl güçten iyidir.' },
  { id: 'v255', wordKu: 'jî', wordEn: 'also, even', partOfSpeech: 'particle', theme: 'function', exampleKu: 'Bavê wî jî li malê ye.', exampleEn: 'His father is at home too.', wordTr: 'da/de, bile', exampleTr: 'Babası da evde.' },
  { id: 'v256', wordKu: 'ne', wordEn: 'not', partOfSpeech: 'particle', theme: 'function', exampleKu: 'Ew ne kurd e.', exampleEn: 'He is not Kurdish.', wordTr: 'değil', exampleTr: 'O Kürt değil.' },
  { id: 'v257', wordKu: 'gelek', wordEn: 'many, very', partOfSpeech: 'adj/adv', theme: 'function', exampleKu: 'Her roj gelek nexweş tên cem wê.', exampleEn: 'Every day many patients come to her.', wordTr: 'çok, birçok', exampleTr: 'Her gün birçok hasta onun yanına gelir.' },
  { id: 'v258', wordKu: 'pir', wordEn: 'very, much', partOfSpeech: 'adv', theme: 'function', exampleKu: 'Ew pir delal e.', exampleEn: 'She is very lovely.', wordTr: 'çok, fazla', exampleTr: 'Çok sevimlidir.' },
  { id: 'v259', wordKu: 'tenê', wordEn: 'only, alone', partOfSpeech: 'adv', theme: 'function', wordTr: 'yalnız, sadece' },
  { id: 'v260', wordKu: 'hemû', wordEn: 'all, every', partOfSpeech: 'adj', theme: 'function', wordTr: 'hep, bütün' },
  // === CLOTHING ===
  { id: 'v261', wordKu: 'cil', wordEn: 'clothes, clothing', partOfSpeech: 'noun', gender: 'm', theme: 'clothing', exampleKu: 'Cilên min nû ne.', exampleEn: 'My clothes are new.', wordTr: 'giysi, kıyafet', exampleTr: 'Giysilerim yeni.' },
  { id: 'v262', wordKu: 'kinc', wordEn: 'clothes, garment', partOfSpeech: 'noun', theme: 'clothing', wordTr: 'giysi, elbise' },
  { id: 'v263', wordKu: 'kiras', wordEn: 'shirt', partOfSpeech: 'noun', gender: 'm', theme: 'clothing', exampleKu: 'Dûre ez li kirasekî nû digerim.', exampleEn: 'Then I look for a new shirt.', wordTr: 'gömlek', exampleTr: 'Sonra yeni bir gömlek arıyorum.' },
  { id: 'v264', wordKu: 'şal', wordEn: 'traditional baggy trousers', partOfSpeech: 'noun', gender: 'm', theme: 'clothing', wordTr: 'şalvar (geleneksel)' },
  { id: 'v265', wordKu: 'fîstan', wordEn: 'dress', partOfSpeech: 'noun', gender: 'm', theme: 'clothing', wordTr: 'elbise' },
  { id: 'v266', wordKu: 'sol', wordEn: 'shoe', partOfSpeech: 'noun', gender: 'f', theme: 'clothing', wordTr: 'ayakkabı' },
  { id: 'v267', wordKu: 'kum', wordEn: 'cap, hat', partOfSpeech: 'noun', gender: 'm', theme: 'clothing', wordTr: 'kep, şapka' },
  { id: 'v268', wordKu: 'hirî', wordEn: 'wool', partOfSpeech: 'noun', gender: 'f', theme: 'clothing', wordTr: 'yün' },

  // === ANIMALS (more) ===
  { id: 'v269', wordKu: 'kûçik', wordEn: 'dog', partOfSpeech: 'noun', gender: 'm', theme: 'animals', exampleKu: 'Kûçikê şivan li pez dinêre.', exampleEn: 'The shepherd’s dog watches over the flock.', wordTr: 'köpek', exampleTr: 'Çobanın köpeği sürüye bakar.' },
  { id: 'v270', wordKu: 'mange', wordEn: 'cow', partOfSpeech: 'noun', gender: 'f', theme: 'animals', wordTr: 'inek' },
  { id: 'v271', wordKu: 'golik', wordEn: 'calf', partOfSpeech: 'noun', gender: 'm', theme: 'animals', wordTr: 'buzağı' },
  { id: 'v272', wordKu: 'mirîşk', wordEn: 'chicken, hen', partOfSpeech: 'noun', gender: 'f', theme: 'animals', wordTr: 'tavuk' },
  { id: 'v273', wordKu: 'qaz', wordEn: 'goose', partOfSpeech: 'noun', gender: 'm', theme: 'animals', wordTr: 'kaz' },
  { id: 'v274', wordKu: 'hêştir', wordEn: 'camel', partOfSpeech: 'noun', gender: 'f', theme: 'animals', wordTr: 'deve' },

  // === HOME & OBJECTS (more) ===
  { id: 'v275', wordKu: 'kevçî', wordEn: 'spoon', partOfSpeech: 'noun', gender: 'm', theme: 'home', wordTr: 'kaşık' },
  { id: 'v276', wordKu: 'kêr', wordEn: 'knife', partOfSpeech: 'noun', gender: 'f', theme: 'home', wordTr: 'bıçak' },
  { id: 'v277', wordKu: 'çetel', wordEn: 'fork', partOfSpeech: 'noun', gender: 'm', theme: 'home', wordTr: 'çatal' },
  { id: 'v278', wordKu: 'qedeh', wordEn: 'cup, goblet', partOfSpeech: 'noun', gender: 'f', theme: 'home', wordTr: 'kadeh, bardak' },
  { id: 'v279', wordKu: 'cam', wordEn: 'glass', partOfSpeech: 'noun', gender: 'f', theme: 'home', wordTr: 'cam, bardak' },
  { id: 'v280', wordKu: 'name', wordEn: 'letter', partOfSpeech: 'noun', gender: 'f', theme: 'home', wordTr: 'mektup' },
  { id: 'v281', wordKu: 'defter', wordEn: 'notebook', partOfSpeech: 'noun', gender: 'f', theme: 'home', wordTr: 'defter' },

  // === NATURE & WEATHER (more) ===
  { id: 'v282', wordKu: 'bakur', wordEn: 'north', partOfSpeech: 'noun', gender: 'm', theme: 'nature', wordTr: 'kuzey' },
  { id: 'v283', wordKu: 'başûr', wordEn: 'south', partOfSpeech: 'noun', gender: 'm', theme: 'nature', wordTr: 'güney' },
  { id: 'v284', wordKu: 'ewr', wordEn: 'cloud', partOfSpeech: 'noun', gender: 'm', theme: 'nature', wordTr: 'bulut' },
  { id: 'v285', wordKu: 'tav', wordEn: 'sunlight, sunshine', partOfSpeech: 'noun', gender: 'f', theme: 'nature', wordTr: 'güneş ışığı' },

  // === FOOD & DRINK (more) ===
  { id: 'v286', wordKu: 'hêk', wordEn: 'egg', partOfSpeech: 'noun', gender: 'f', theme: 'food', exampleKu: 'Hêkek li ser masê ye.', exampleEn: 'An egg is on the table.', wordTr: 'yumurta', exampleTr: 'Masanın üstünde bir yumurta var.' },
  { id: 'v287', wordKu: 'taştê', wordEn: 'breakfast', partOfSpeech: 'noun', gender: 'm', theme: 'food', exampleKu: 'Pêşî, ez taştê dixwim.', exampleEn: 'First, I eat breakfast.', wordTr: 'kahvaltı', exampleTr: 'Önce kahvaltımı yerim.' },

  // === BODY (more) ===
  { id: 'v288', wordKu: 'por', wordEn: 'hair (on the head)', partOfSpeech: 'noun', gender: 'm', theme: 'body', exampleKu: 'Porê wê reş e.', exampleEn: 'Her hair is black.', wordTr: 'saç', exampleTr: 'Onun saçı siyah.' },

  // === PLACES (more) ===
  { id: 'v289', wordKu: 'bazar', wordEn: 'market, bazaar', partOfSpeech: 'noun', gender: 'f', theme: 'places', exampleKu: 'Ez diçim bazarê.', exampleEn: 'I go to the market.', wordTr: 'pazar, çarşı', exampleTr: 'Pazara giderim.' },
  { id: 'v290', wordKu: 'birc', wordEn: 'tower', partOfSpeech: 'noun', gender: 'f', theme: 'places', wordTr: 'kule' },

  // === DESCRIPTION (more) ===
  { id: 'v291', wordKu: 'nerm', wordEn: 'soft, gentle', partOfSpeech: 'adj', theme: 'description', wordTr: 'yumuşak, nazik' },
  { id: 'v292', wordKu: 'gewr', wordEn: 'grey', partOfSpeech: 'adj', theme: 'description', wordTr: 'gri' },

  // === WORDS THE LESSONS USE ===
  // Genders and meanings: en.wiktionary and ku.wiktionary (xanî, xwendekar, în);
  // hêrs also Thackston, glossary p. 217.
  { id: 'v293', wordKu: 'xanî', wordEn: 'house', partOfSpeech: 'noun', gender: 'm', theme: 'home', exampleKu: 'Ev xanî ne.', exampleEn: 'These are houses.', wordTr: 'ev', exampleTr: 'Bunlar ev.' },
  { id: 'v294', wordKu: 'xwendekar', wordEn: 'student', partOfSpeech: 'noun', gender: 'm/f', theme: 'education', exampleKu: 'Tu xwendekar î.', exampleEn: 'You are a student.', wordTr: 'öğrenci', exampleTr: 'Sen bir öğrencisin.' },
  { id: 'v295', wordKu: 'în', wordEn: 'Friday', partOfSpeech: 'noun', gender: 'f', theme: 'time', wordTr: 'cuma' },
  { id: 'v296', wordKu: 'hêrs', wordEn: 'anger', partOfSpeech: 'noun', gender: 'f', theme: 'emotions', wordTr: 'öfke' },
  ...KMR_VOCABULARY,
];

export default vocabulary;

export const getVocabByTheme = (theme: string): VocabWord[] =>
  vocabulary.filter((w) => w.theme === theme);

export const getVocabById = (id: string): VocabWord | undefined =>
  vocabulary.find((w) => w.id === id);

export interface VocabTheme {
  id: string;
  label: string;
  labelKu: string;
  icon: string;
  color: string;
  /** Optional Turkish bridge-language label (falls back to English when absent). */
  labelTr?: string;
}

export const VOCAB_THEMES: VocabTheme[] = [
  { id: 'greetings', label: 'Greetings & Social', labelKu: 'Silav', labelTr: 'Selamlaşma & Sosyal', icon: 'chatbubble-outline', color: '#D2693E' },
  { id: 'family', label: 'Family & People', labelKu: 'Malbat', labelTr: 'Aile & İnsanlar', icon: 'people-outline', color: '#1F8A4C' },
  { id: 'body', label: 'Body & Health', labelKu: 'Beden', labelTr: 'Vücut & Sağlık', icon: 'body-outline', color: '#C1432E' },
  { id: 'home', label: 'Home & Objects', labelKu: 'Mal', labelTr: 'Ev & Eşyalar', icon: 'home-outline', color: '#8A5A38' },
  { id: 'clothing', label: 'Clothing', labelKu: 'Cil û Berg', labelTr: 'Giysiler', icon: 'shirt-outline', color: '#A8743C' },
  { id: 'food', label: 'Food & Drink', labelKu: 'Xwarin', labelTr: 'Yiyecek & İçecek', icon: 'restaurant-outline', color: '#D99A1C' },
  { id: 'nature', label: 'Nature & Weather', labelKu: 'Xweza', labelTr: 'Doğa & Hava', icon: 'leaf-outline', color: '#6B8E4E' },
  { id: 'animals', label: 'Animals', labelKu: 'Ajal', labelTr: 'Hayvanlar', icon: 'paw-outline', color: '#B06A3B' },
  { id: 'description', label: 'Colors & Description', labelKu: 'Reng', labelTr: 'Renkler & Niteleme', icon: 'color-palette-outline', color: '#A8324A' },
  { id: 'numbers', label: 'Numbers', labelKu: 'Hejmar', labelTr: 'Sayılar', icon: 'calculator-outline', color: '#355C8A' },
  { id: 'time', label: 'Time', labelKu: 'Dem', labelTr: 'Zaman', icon: 'time-outline', color: '#3E7C8C' },
  { id: 'verbs', label: 'Core Verbs', labelKu: 'Lêker', labelTr: 'Temel Fiiller', icon: 'flash-outline', color: '#E85D00' },
  { id: 'emotions', label: 'Emotions & States', labelKu: 'Hest', labelTr: 'Duygular & Durumlar', icon: 'heart-outline', color: '#B23A48' },
  { id: 'places', label: 'Places & Travel', labelKu: 'Cih', labelTr: 'Yerler & Seyahat', icon: 'map-outline', color: '#2F6E4F' },
  { id: 'education', label: 'Education & Work', labelKu: 'Perwerde', labelTr: 'Eğitim & İş', icon: 'school-outline', color: '#7A3B5E' },
  { id: 'culture', label: 'Kurdish Culture', labelKu: 'Çand', labelTr: 'Kürt Kültürü', icon: 'flag-outline', color: '#C4521C' },
  { id: 'function', label: 'Function Words', labelKu: 'Peyvên Alîkar', labelTr: 'İşlev Kelimeleri', icon: 'text-outline', color: '#5B6470' },
];
