// Helpers de formatage en français.

const dateFmt = new Intl.DateTimeFormat('fr-FR', {
  weekday: 'long',
  day: 'numeric',
  month: 'long',
  year: 'numeric',
});

const shortDateFmt = new Intl.DateTimeFormat('fr-FR', {
  weekday: 'short',
  day: 'numeric',
  month: 'short',
  year: 'numeric',
});

const timeFmt = new Intl.DateTimeFormat('fr-FR', { hour: '2-digit', minute: '2-digit' });

/** Date lisible : « samedi 2 mars 2024 ». */
export function formatDate(date: Date | string): string {
  return dateFmt.format(typeof date === 'string' ? new Date(date) : date);
}

/** Date courte : « sam. 2 mars 2024 ». */
export function formatShortDate(date: Date | string): string {
  return shortDateFmt.format(typeof date === 'string' ? new Date(date) : date);
}

/** Heure locale : « 16:00 ». */
export function formatTime(date: Date): string {
  return timeFmt.format(date);
}

/** « 312,5 pts » (les points Ergast sont des chaînes, parfois décimales). */
export function formatPoints(points: string | number): string {
  const n = typeof points === 'string' ? parseFloat(points) : points;
  if (!Number.isFinite(n)) return '0 pt';
  const label = n <= 1 ? 'pt' : 'pts';
  return `${n % 1 === 0 ? n : n.toLocaleString('fr-FR', { maximumFractionDigits: 2 })} ${label}`;
}

/** Âge à partir d'une date de naissance ISO. */
export function ageFromBirth(dateOfBirth: string, now = new Date()): number {
  const birth = new Date(dateOfBirth);
  let age = now.getFullYear() - birth.getFullYear();
  const m = now.getMonth() - birth.getMonth();
  if (m < 0 || (m === 0 && now.getDate() < birth.getDate())) age--;
  return age;
}
