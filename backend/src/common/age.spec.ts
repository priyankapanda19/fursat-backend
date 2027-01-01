import { ageOn } from './age';

describe('ageOn', () => {
  const today = new Date(Date.UTC(2027, 0, 1));

  it('counts whole years', () => {
    expect(ageOn('2008-01-01', today)).toBe(19);
    expect(ageOn('2008-01-02', today)).toBe(18);
  });

  it('rejects malformed, impossible and future dates', () => {
    expect(ageOn('01/01/2000', today)).toBeNull();
    expect(ageOn('2000-02-31', today)).toBeNull();
    expect(ageOn('2030-01-01', today)).toBeNull();
  });
});
