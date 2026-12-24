import { wordKeys } from '../text/normalize';
import quranText from '../data/quran-uthmani.txt?raw';

/**
 * A word of the Tanzil text, exactly as written in the file, with its
 * comparison key. The display text is never changed.
 */
export interface QuranWord {
  surah: number;
  ayah: number;
  /** Position inside its ayah, starting at 0. */
  wordIndex: number;
  text: string;
  key: string;
}

export interface SurahInfo {
  number: number;
  nameAr: string;
  ayahCount: number;
}

/** Surah names in Arabic, in order (display only). */
export const SURAH_NAMES_AR: readonly string[] = [
  'الفاتحة', 'البقرة', 'آل عمران', 'النساء', 'المائدة', 'الأنعام', 'الأعراف', 'الأنفال', 'التوبة', 'يونس',
  'هود', 'يوسف', 'الرعد', 'إبراهيم', 'الحجر', 'النحل', 'الإسراء', 'الكهف', 'مريم', 'طه',
  'الأنبياء', 'الحج', 'المؤمنون', 'النور', 'الفرقان', 'الشعراء', 'النمل', 'القصص', 'العنكبوت', 'الروم',
  'لقمان', 'السجدة', 'الأحزاب', 'سبأ', 'فاطر', 'يس', 'الصافات', 'ص', 'الزمر', 'غافر',
  'فصلت', 'الشورى', 'الزخرف', 'الدخان', 'الجاثية', 'الأحقاف', 'محمد', 'الفتح', 'الحجرات', 'ق',
  'الذاريات', 'الطور', 'النجم', 'القمر', 'الرحمن', 'الواقعة', 'الحديد', 'المجادلة', 'الحشر', 'الممتحنة',
  'الصف', 'الجمعة', 'المنافقون', 'التغابن', 'الطلاق', 'التحريم', 'الملك', 'القلم', 'الحاقة', 'المعارج',
  'نوح', 'الجن', 'المزمل', 'المدثر', 'القيامة', 'الإنسان', 'المرسلات', 'النبأ', 'النازعات', 'عبس',
  'التكوير', 'الانفطار', 'المطففين', 'الانشقاق', 'البروج', 'الطارق', 'الأعلى', 'الغاشية', 'الفجر', 'البلد',
  'الشمس', 'الليل', 'الضحى', 'الشرح', 'التين', 'العلق', 'القدر', 'البينة', 'الزلزلة', 'العاديات',
  'القارعة', 'التكاثر', 'العصر', 'الهمزة', 'الفيل', 'قريش', 'الماعون', 'الكوثر', 'الكافرون', 'النصر',
  'المسد', 'الإخلاص', 'الفلق', 'الناس',
];

const LINE = /^(\d+)\|(\d+)\|(.*)$/;

interface ParsedText {
  /** Surah number -> ayah number -> Tanzil text of the ayah. */
  surahs: Map<number, Map<number, string>>;
}

let parsed: ParsedText | null = null;

/**
 * Parses the bundled Tanzil file. Lines that are not verses (the copyright
 * block) are skipped. The verse text is used as written.
 */
export function parseTanzil(raw: string): ParsedText {
  const surahs = new Map<number, Map<number, string>>();
  for (const line of raw.split('\n')) {
    const match = LINE.exec(line);
    if (!match) continue;
    const surah = Number(match[1]);
    const ayah = Number(match[2]);
    let verses = surahs.get(surah);
    if (!verses) {
      verses = new Map();
      surahs.set(surah, verses);
    }
    verses.set(ayah, match[3]);
  }
  return { surahs };
}

function table(): ParsedText {
  parsed ??= parseTanzil(quranText);
  return parsed;
}

export function getSurahInfo(surah: number): SurahInfo {
  const verses = table().surahs.get(surah);
  if (!verses) throw new RangeError(`Surah ${surah} is not in the Quran text`);
  return { number: surah, nameAr: SURAH_NAMES_AR[surah - 1], ayahCount: verses.size };
}

export function surahCount(): number {
  return table().surahs.size;
}

/**
 * The words of a range of ayat, in reading order. Throws a RangeError when the
 * surah or the ayah range does not exist.
 */
export function getRangeWords(surah: number, fromAyah: number, toAyah: number): QuranWord[] {
  const info = getSurahInfo(surah);
  if (!Number.isInteger(fromAyah) || !Number.isInteger(toAyah)) {
    throw new RangeError('Ayah numbers must be whole numbers');
  }
  if (fromAyah < 1 || toAyah > info.ayahCount || fromAyah > toAyah) {
    throw new RangeError(`Ayah range ${fromAyah}-${toAyah} is not valid for surah ${surah}`);
  }
  const verses = table().surahs.get(surah)!;
  const words: QuranWord[] = [];
  for (let ayah = fromAyah; ayah <= toAyah; ayah++) {
    const text = verses.get(ayah)!;
    const tokens = text.split(/\s+/).filter((t) => t.length > 0);
    tokens.forEach((token, wordIndex) => {
      words.push({ surah, ayah, wordIndex, text: token, key: wordKeys(token).join('') });
    });
  }
  return words;
}
