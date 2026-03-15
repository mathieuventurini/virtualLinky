import { describe, expect, it } from 'vitest';
import { createDefaultMeterConfig } from './defaultConfig';
import {
  LIBELLES_LCD_OFFICIELS,
  collectScreenLabels,
  generateScreenLibrary,
  validateOfficialLabels
} from './screenLibrary';

const FIXED_DATE = new Date('2026-03-04T16:20:15+01:00');

describe('generateScreenLibrary', () => {
  it('genere les cadrans officiels et chaque ligne est en format 16 chars', () => {
    const config = createDefaultMeterConfig();
    const screens = generateScreenLibrary(config);
    const ids = screens.map((screen) => screen.id);

    expect(ids).toContain('REPOS');
    expect(ids).toContain('OPTION_TARIFAIRE');
    expect(ids).toContain('PWR_APPARENT');
    expect(ids).toContain('PWR_MAX');
    expect(ids).toContain('PWR_SUBSCRIBED');
    expect(ids).toContain('PWR_CUTOFF');
    expect(ids).toContain('PRM');
    expect(ids).toContain('CURRENT_TIME');
    expect(ids).toContain('CURRENT_DATE');
    expect(ids).toContain('DRY_CONTACT');
    expect(ids).toContain('TIC_MODE');
    expect(ids).toContain('DISTRIBUTOR_INDEX');
    expect(ids).toContain('SERIAL');
    expect(ids).toContain('MID_INDEX');
    expect(ids).toContain('MID_CHECKSUM');
    expect(ids).toContain('ERROR_REGISTER');
    expect(ids).toContain('NO_MESSAGE');
    for (let i = 2; i <= 10; i += 1) {
      const isActive = config.supplierIndexes.some((s) => s.slot === i && s.active);
      expect(ids).toContain(isActive ? `SUPPLIER_ACTIVE_${i}` : `SUPPLIER_INDEX_${i}`);
    }

    for (const screen of screens) {
      const lines = screen.render(config, FIXED_DATE);
      expect(lines).toHaveLength(3);
      expect(lines[0]).toHaveLength(16);
      expect(lines[1]).toHaveLength(16);
      expect(lines[2]).toHaveLength(16);
    }
  });

  it('respecte les formats imposes pour quelques cadrans cles', () => {
    const config = createDefaultMeterConfig();
    const screens = generateScreenLibrary(config);

    const repos = screens.find((screen) => screen.id === 'REPOS')?.render(config, FIXED_DATE);
    const prm = screens.find((screen) => screen.id === 'PRM')?.render(config, FIXED_DATE);
    const heure = screens.find((screen) => screen.id === 'CURRENT_TIME')?.render(config, FIXED_DATE);
    const date = screens.find((screen) => screen.id === 'CURRENT_DATE')?.render(config, FIXED_DATE);

    expect(repos?.[0].trim()).toMatch(/^\d+ KWH$/);
    // Config par défaut = HP/HC, premier index actif = HC
    expect(repos?.[1].trim()).toBe('HC');

    expect(prm?.[0].trim()).toBe('12345678901234');
    expect(prm?.[1].trim()).toBe('NUMERO DE PRM');

    expect(heure?.[0].trim()).toMatch(/^\d{2}:\d{2}:\d{2}$/);
    expect(heure?.[1].trim()).toBe('HEURE COURANTE');

    expect(date?.[0].trim()).toMatch(/^\d{2}\/\d{2}\/\d{2}$/);
    expect(date?.[1].trim()).toBe('DATE COURANTE');
  });

  it('ajoute INDEX INJECTION seulement pour producteur', () => {
    const producerConfig = { ...createDefaultMeterConfig(), isProducer: true, injectionIndexKwh: 42 };
    const nonProducerConfig = { ...createDefaultMeterConfig(), isProducer: false };

    const producerScreens = generateScreenLibrary(producerConfig);
    const nonProducerScreens = generateScreenLibrary(nonProducerConfig);

    expect(producerScreens.some((screen) => screen.id === 'INJECTION')).toBe(true);
    expect(nonProducerScreens.some((screen) => screen.id === 'INJECTION')).toBe(false);

    const injection = producerScreens.find((screen) => screen.id === 'INJECTION')?.render(producerConfig, FIXED_DATE);
    expect(injection?.[0].trim()).toBe('42 KWH');
    expect(injection?.[1].trim()).toBe('INDEX INJECTION');
  });

  it('n utilise aucune label hors liste officielle', () => {
    const officialSet = new Set<string>(LIBELLES_LCD_OFFICIELS);
    const configs = [
      createDefaultMeterConfig(),
      { ...createDefaultMeterConfig(), isProducer: true, dryContact: 'FERME' as const, ticMode: 'HISTORIQUE' as const }
    ];

    for (const config of configs) {
      const screens = generateScreenLibrary(config);
      const labels = collectScreenLabels(screens);
      const validation = validateOfficialLabels(labels);

      expect(validation.unknown).toEqual([]);

      for (const screen of screens) {
        const lines = screen.render(config, FIXED_DATE);
        const line2 = lines[1].trim();
        expect(officialSet.has(line2)).toBe(true);
      }
    }
  });
});
