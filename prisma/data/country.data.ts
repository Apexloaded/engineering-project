import { getFlagEmoji } from '../../src/shared/common/utils';
import { CountryCreateManyInput } from '../../src/generated/prisma/models';
import countries from 'world-countries';

export const countryData: CountryCreateManyInput[] = countries
  .map((c) => {
    if (!c.cca2 || !c.currencies) return null;

    const currencyCodes = Object.keys(c.currencies);
    if (currencyCodes.length === 0) return null;

    return {
      code: c.cca2,
      name: c.name.common,
      currencyCode: currencyCodes[0],
      flagEmoji: getFlagEmoji(c.cca2),
      flagUrl: `https://flagcdn.com/${c.cca2.toLowerCase()}.svg`,
    };
  })
  .filter(Boolean) as {
  code: string;
  name: string;
  currencyCode: string;
  flagEmoji: string;
  flagUrl: string;
}[];
