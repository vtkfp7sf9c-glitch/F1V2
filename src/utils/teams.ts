// Couleur principale d'une écurie, retrouvée par mot-clé dans le nom
// (les noms changent selon les saisons : « AlphaTauri », « Toro Rosso »...).

const TEAM_COLORS: Array<[RegExp, string]> = [
  [/red bull/i, '#3671c6'],
  [/mclaren/i, '#ff8000'],
  [/ferrari/i, '#e8002d'],
  [/mercedes/i, '#27f4d2'],
  [/aston martin/i, '#229971'],
  [/alpine/i, '#0093cc'],
  [/williams/i, '#64c4ff'],
  [/racing bulls|visa cashapp|^rb$|alphatauri|toro rosso/i, '#6692ff'],
  [/sauber|kick sauber|alfa romeo/i, '#52e252'],
  [/haas/i, '#b6babf'],
  [/renault/i, '#ffd700'],
  [/racing point|force india/i, '#f596c8'],
  [/lotus/i, '#c8a951'],
  [/jordan/i, '#f7c948'],
  [/benetton/i, '#00a651'],
  [/tyrrell/i, '#2f6fb2'],
  [/bmw/i, '#1c69d4'],
  [/toyota/i, '#eb0a1e'],
  [/honda/i, '#e60012'],
  [/jaguar/i, '#0f7b5f'],
  [/bar/i, '#ffffff'],
  [/minardi/i, '#2b2b2b'],
  [/prost/i, '#4f7ec4'],
];

const DEFAULT_COLOR = '#8a8f98';

export function teamColor(constructorName: string): string {
  for (const [re, color] of TEAM_COLORS) if (re.test(constructorName)) return color;
  return DEFAULT_COLOR;
}
