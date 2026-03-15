import { describe, expect, it } from 'vitest';
import { fit16 } from './fit16';

describe('fit16', () => {
  it('normalise en majuscules sans accents', () => {
    expect(fit16('énergie été')).toBe('ENERGIE ETE     ');
  });

  it('tronque a 16 caracteres', () => {
    expect(fit16('12345678901234567890')).toBe('1234567890123456');
  });

  it('pad avec des espaces a droite', () => {
    const result = fit16('HP');
    expect(result).toHaveLength(16);
    expect(result).toBe('HP              ');
  });
});
