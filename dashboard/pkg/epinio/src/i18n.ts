import type { App } from 'vue';
import { IntlMessageFormat } from 'intl-messageformat';
import enUS from '../l10n/en-us.yaml';

type Messages = { [key: string]: string | Messages };
type FormatArgs = Record<string, string | number | boolean | Date | null | undefined>;

const catalogs: Record<string, Messages> = {
  'en-us': enUS as Messages,
};

let locale = 'en-us';
const cache = new Map<string, IntlMessageFormat>();

function lookup(key: string): string | undefined {
  const value = key
    .split('.')
    .reduce<string | Messages | undefined>(
      (obj, part) => (obj && typeof obj === 'object' ? obj[part] : undefined),
      catalogs[locale]
    );

  return typeof value === 'string' ? value : undefined;
}

export function t(key: string, args: FormatArgs = {}): string {
  const raw = lookup(key);

  if (raw === undefined) {
    return `%${ key }%`; // visible marker for missing keys
  }

  const cacheKey = `${ locale }:${ key }`;
  let fmt = cache.get(cacheKey);

  if (!fmt) {
    fmt = new IntlMessageFormat(raw, locale);
    cache.set(cacheKey, fmt);
  }

  // format() can return string | T | (string | T)[]; with plain args it's a string
  return fmt.format(args) as string;
}

export function setLocale(next: string): void {
  if (!catalogs[next]) {
    throw new Error(`Unknown locale: ${ next }`);
  }

  locale = next;
  cache.clear();
}

export function addMessages(loc: string, messages: Messages): void {
  catalogs[loc] = messages;
  cache.clear();
}

export default {
  install(app: App): void {
    app.config.globalProperties.t = t;
  },
};