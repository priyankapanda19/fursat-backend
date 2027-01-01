// Returns the age in whole years on the given date, or null if the date is invalid or in the future.
// Expects YYYY-MM-DD.
export function ageOn(dateOfBirth: string, today: Date = new Date()): number | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateOfBirth);
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]) - 1;
  const day = Number(match[3]);

  const birth = new Date(Date.UTC(year, month, day));
  if (birth.getUTCFullYear() !== year || birth.getUTCMonth() !== month || birth.getUTCDate() !== day) return null;
  if (birth.getTime() > today.getTime()) return null;

  let age = today.getUTCFullYear() - year;
  const monthDiff = today.getUTCMonth() - month;
  if (monthDiff < 0 || (monthDiff === 0 && today.getUTCDate() < day)) age -= 1;
  return age;
}
