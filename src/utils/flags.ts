// Conversion nationalité / pays (textes Ergast, ex. "British", "Bahrain")
// -> code ISO 3166-1 alpha-2 -> emoji drapeau.

const NATIONALITY_TO_ISO: Record<string, string> = {
  Argentine: 'AR', Australian: 'AU', Austrian: 'AT', Belgian: 'BE', Brazilian: 'BR',
  British: 'GB', Bulgarian: 'BG', Canadian: 'CA', Chilean: 'CL', Chinese: 'CN',
  Colombian: 'CO', Czech: 'CZ', Danish: 'DK', Dutch: 'NL', Emirati: 'AE',
  Finnish: 'FI', French: 'FR', German: 'DE', Greek: 'GR', Hungarian: 'HU',
  Icelandic: 'IS', Indian: 'IN', Indonesian: 'ID', Irish: 'IE', Israeli: 'IL',
  Italian: 'IT', Japanese: 'JP', Kazakh: 'KZ', Latvian: 'LV', Lithuanian: 'LT',
  Malaysian: 'MY', Mexican: 'MX', Monegasque: 'MC', Moroccan: 'MA',
  'New Zealander': 'NZ', Norwegian: 'NO', Paraguayan: 'PY', Peruvian: 'PE',
  Polish: 'PL', Portuguese: 'PT', Rhodesian: 'ZW', Romanian: 'RO', Russian: 'RU',
  'Saudi Arabian': 'SA', Scottish: 'GB', Serbian: 'RS', Singaporean: 'SG',
  'South African': 'ZA', 'South Korean': 'KR', Spanish: 'ES', Swedish: 'SE',
  Swiss: 'CH', Thai: 'TH', Turkish: 'TR', Uruguayan: 'UY', American: 'US',
  Venezuelan: 'VE',
};

// Pays hôtes de Grands Prix (champ Location.country d'Ergast).
const COUNTRY_TO_ISO: Record<string, string> = {
  Bahrain: 'BH', 'Saudi Arabia': 'SA', Australia: 'AU', Japan: 'JP', China: 'CN',
  USA: 'US', 'United States': 'US', Italy: 'IT', Monaco: 'MC', Canada: 'CA',
  Spain: 'ES', Austria: 'AT', 'Great Britain': 'GB', UK: 'GB', Hungary: 'HU',
  Belgium: 'BE', Netherlands: 'NL', Azerbaijan: 'AZ', Singapore: 'SG', Qatar: 'QA',
  Mexico: 'MX', Brazil: 'BR', UAE: 'AE', France: 'FR', Germany: 'DE', Russia: 'RU',
  Turkey: 'TR', Portugal: 'PT', Malaysia: 'MY', 'South Korea': 'KR', India: 'IN',
  Morocco: 'MA', Sweden: 'SE', Switzerland: 'CH', Argentina: 'AR', Miami: 'US',
  'Las Vegas': 'US', 'Emilia Romagna': 'IT', 'São Paulo': 'BR', Toscana: 'IT',
  Sakhir: 'BH', 'Losail': 'QA',
};

export function isoFromNationality(nationality: string): string {
  return NATIONALITY_TO_ISO[nationality] ?? COUNTRY_TO_ISO[nationality] ?? '';
}

export function isoFromCountry(country: string): string {
  return COUNTRY_TO_ISO[country] ?? '';
}

export function flagEmoji(iso: string): string {
  if (!/^[A-Z]{2}$/.test(iso)) return '🏁';
  return String.fromCodePoint(...iso.toUpperCase().split('').map((c) => 127397 + c.charCodeAt(0)));
}

export function flagForNationality(nationality: string): string {
  return flagEmoji(isoFromNationality(nationality));
}

export function flagForCountry(country: string): string {
  return flagEmoji(isoFromCountry(country));
}
