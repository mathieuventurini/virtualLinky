import { describe, expect, it } from 'vitest';
import { nextScreenIndex, plusPressCountFrom, previousScreenIndex } from './navigation';

describe('navigation', () => {
  it('avance et reboucle en fin de sequence', () => {
    expect(nextScreenIndex(2, 3)).toBe(0);
  });

  it('recule et reboucle depuis le debut', () => {
    expect(previousScreenIndex(0, 4)).toBe(3);
  });

  it('calcule le nombre d appuis + depuis REPOS', () => {
    expect(plusPressCountFrom(0, 5, 10)).toBe(5);
    expect(plusPressCountFrom(9, 2, 10)).toBe(3);
  });
});
