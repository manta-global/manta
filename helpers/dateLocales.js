import moment from 'moment';
// Match the renderer's ESM Moment instance when registering locale data.
import 'moment/dist/locale/de';
import 'moment/dist/locale/fr';
import 'moment/dist/locale/id';
import 'moment/dist/locale/it';
import 'moment/dist/locale/sk';
import 'moment/dist/locale/ur';
import 'moment/dist/locale/vi';
import 'moment/dist/locale/zh-cn';

const DATE_LOCALES = new Map([
  ['en', 'en'],
  ['de', 'de'],
  ['fr', 'fr'],
  ['id', 'id'],
  ['it', 'it'],
  ['sk', 'sk'],
  ['ur-PK', 'ur'],
  ['vi', 'vi'],
  ['zh-CN', 'zh-cn'],
]);

export function resolveDateLocale(language) {
  return DATE_LOCALES.get(language) ?? 'en';
}

export function setDateLocale(language) {
  return moment.locale(resolveDateLocale(language));
}
