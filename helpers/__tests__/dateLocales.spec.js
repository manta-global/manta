import moment from 'moment';
import i18n from '../../i18n/i18n';
import { resolveDateLocale, setDateLocale } from '../dateLocales';

const DATE = [2026, 0, 15, 12];
const LOCALES = [
  ['en', 'en', 'January'],
  ['de', 'de', 'Januar'],
  ['fr', 'fr', 'janvier'],
  ['id', 'id', 'Januari'],
  ['it', 'it', 'gennaio'],
  ['sk', 'sk', 'január'],
  ['ur-PK', 'ur', 'جنوری'],
  ['zh-CN', 'zh-cn', '一月'],
  ['vi', 'vi', 'tháng 1'],
];

afterEach(async () => {
  await i18n.changeLanguage('en');
});

describe('supported date locales', () => {
  it.each(LOCALES)(
    '%s selects its date locale and preserves numeric tokens',
    (appLanguage, dateLocale, month) => {
      expect(resolveDateLocale(appLanguage)).toBe(dateLocale);
      expect(setDateLocale(appLanguage)).toBe(dateLocale);
      expect(moment(DATE).format('DD/MMMM/YYYY')).toBe(`15/${month}/2026`);
      expect(moment(DATE).format('MM/DD/YYYY')).toBe('01/15/2026');
      expect(moment(DATE).format('DD.MM.YYYY')).toBe('15.01.2026');
    }
  );

  it.each(['unknown', 'nl', 'toString', undefined, null])(
    'falls back to English for unsupported key %s',
    language => {
      setDateLocale('de');
      expect(resolveDateLocale(language)).toBe('en');
      expect(setDateLocale(language)).toBe('en');
      expect(moment(DATE).format('MMMM')).toBe('January');
    }
  );

  it('switches German to French to English through the real i18n listener', async () => {
    for (const [language, month] of [
      ['de', 'Januar'],
      ['fr', 'janvier'],
      ['en', 'January'],
    ]) {
      await i18n.changeLanguage(language);
      expect(moment(DATE).format('MMMM')).toBe(month);
      expect(document.documentElement.lang).toBe(language);
      expect(document.documentElement.dir).toBe('ltr');
    }
  });

  it('keeps the Urdu app key and direction while selecting the parent date locale', async () => {
    await i18n.changeLanguage('ur-PK');
    expect(i18n.language).toBe('ur-PK');
    expect(document.documentElement.lang).toBe('ur-PK');
    expect(document.documentElement.dir).toBe('rtl');
    expect(moment.locale()).toBe('ur');
    expect(moment(DATE).format('MMMM')).toBe('جنوری');
  });

  it.each(LOCALES)(
    '%s document formatting stays independent of the global French locale',
    (appLanguage, dateLocale, month) => {
      setDateLocale('fr');
      const invoiceDate = moment(DATE).locale(appLanguage);
      expect(invoiceDate.locale()).toBe(dateLocale);
      expect(invoiceDate.format('DD/MMMM/YYYY')).toBe(`15/${month}/2026`);
      expect(moment(DATE).format('MMMM')).toBe('janvier');
    }
  );
});
