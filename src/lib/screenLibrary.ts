import type { MeterConfig, ScreenDefinition, TariffOption } from '../types/meter';
import { fitLines } from '../utils/fit16';

export const LIBELLES_LCD_OFFICIELS = [
  'BASE',
  'HEURE CREUSE',
  'HEURE PLEINE',
  'HC',
  'HP',
  'HCB',
  'HPB',
  'HCH',
  'HPH',
  'NORMAL',
  'POINTE',
  'NOM DU CONTRAT',
  'PUISSANCE APP',
  'PUIS APP SOUTIR',
  'PUISSANCE MAX',
  'PUIS MAX SOUTIR',
  'P SOUSCRITE',
  'PUISSANCE COUP',
  'NUMERO DE PRM',
  'HEURE COURANTE',
  'DATE COURANTE',
  'OUVERT',
  'FERME',
  'CONTACT SEC',
  'HISTORIQUE',
  'STANDARD',
  'MODE TIC',
  'INDEX DISTRIB',
  'NUMERO SERIE',
  'INDEX MID',
  'INDEX INJECTION',
  'INDEX INACTIF 2',
  'INDEX INACTIF 3',
  'INDEX INACTIF 4',
  'INDEX INACTIF 5',
  'INDEX INACTIF 6',
  'INDEX INACTIF 7',
  'INDEX INACTIF 8',
  'INDEX INACTIF 9',
  'INDEX INACTIF 10',
  'REGISTRE ERREUR',
  'CHECKSUM MID',
  'PAS DE MESSAGE'
] as const;

export type OfficialLcdLabel = (typeof LIBELLES_LCD_OFFICIELS)[number];

const OFFICIAL_LABEL_SET = new Set<string>(LIBELLES_LCD_OFFICIELS);

const label = <T extends OfficialLcdLabel>(value: T): T => value;

const INACTIVE_LABEL_BY_SLOT: Record<number, OfficialLcdLabel> = {
  2: label('INDEX INACTIF 2'),
  3: label('INDEX INACTIF 3'),
  4: label('INDEX INACTIF 4'),
  5: label('INDEX INACTIF 5'),
  6: label('INDEX INACTIF 6'),
  7: label('INDEX INACTIF 7'),
  8: label('INDEX INACTIF 8'),
  9: label('INDEX INACTIF 9'),
  10: label('INDEX INACTIF 10')
};

const formatNumber = (value: number): number => (Number.isFinite(value) ? Math.max(0, Math.round(value)) : 0);

const formatKwh = (value: number): string => `${formatNumber(value)} kWh`;
const formatVa = (value: number): string => `${formatNumber(value)} VA`;
const formatKva = (value: number): string => `${formatNumber(value)} kVA`;

const safeValue = (value: string): string => value.trim();

const contractName = (option: TariffOption): string => {
  if (option === 'HP_HC') {
    return 'HP-HC';
  }
  return option;
};


const timeValue = (now: Date): string =>
  now.toLocaleTimeString('fr-FR', {
    hour12: false,
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit'
  });

const dateValue = (now: Date): string =>
  now.toLocaleDateString('fr-FR', {
    day: '2-digit',
    month: '2-digit',
    year: '2-digit'
  });

const createScreen = (
  id: string,
  title: string,
  labels: OfficialLcdLabel[],
  render: (config: MeterConfig, now: Date) => [string, string, string]
): ScreenDefinition => ({
  id,
  title,
  labels,
  render: (config, now) => fitLines(render(config, now))
});

const indexInactiveScreens = (config: MeterConfig): ScreenDefinition[] => {
  const activeSlots = new Set(config.supplierIndexes.filter((i) => i.active).map((i) => i.slot));
  return Array.from({ length: 9 }, (_, index) => {
    const slot = index + 2;
    if (activeSlots.has(slot)) return null;
    const inactiveLabel = INACTIVE_LABEL_BY_SLOT[slot];
    return createScreen(`SUPPLIER_INDEX_${slot}`, `INDEX INACTIF ${slot}`, [inactiveLabel], () => ['0 kWh', inactiveLabel, '']);
  }).filter((s): s is ScreenDefinition => s !== null);
};

export const generateScreenLibrary = (config: MeterConfig): ScreenDefinition[] => {
  // REPOS : premier index actif (HC pour HP/HC, BASE pour BASE, etc.)
  const firstActive = config.supplierIndexes.find((i) => i.active);
  const firstLabel = (firstActive?.label ?? 'BASE') as OfficialLcdLabel;

  // Écrans supplémentaires pour les autres index actifs (ex : HP quand mode HP/HC)
  const additionalActiveScreens = config.supplierIndexes
    .filter((i) => i.active)
    .slice(1)
    .map((idx) =>
      createScreen(
        `SUPPLIER_ACTIVE_${idx.slot}`,
        idx.label,
        [idx.label as OfficialLcdLabel],
        (currentConfig) => {
          const current = currentConfig.supplierIndexes.find((i) => i.slot === idx.slot);
          return [formatKwh(current?.valueKwh ?? 0), current?.label ?? idx.label, ''];
        }
      )
    );

  const screens: ScreenDefinition[] = [
    createScreen('REPOS', 'INDEX', [firstLabel], (currentConfig) => {
      const first = currentConfig.supplierIndexes.find((i) => i.active);
      return [formatKwh(first?.valueKwh ?? 0), first?.label ?? 'BASE', ''];
    }),
    ...additionalActiveScreens,
    createScreen('PWR_APPARENT', 'PUIS APP SOUTIR', [label('PUIS APP SOUTIR')], (currentConfig) => [
      formatVa(currentConfig.apparentPowerVa),
      label('PUIS APP SOUTIR'),
      ''
    ]),
    createScreen('PWR_MAX', 'PUIS MAX SOUTIR', [label('PUIS MAX SOUTIR')], (currentConfig) => [
      formatVa(currentConfig.maxPowerTodayVa),
      label('PUIS MAX SOUTIR'),
      ''
    ]),
    createScreen('PWR_SUBSCRIBED', 'P SOUSCRITE', [label('P SOUSCRITE')], (currentConfig) => [
      formatKva(currentConfig.subscribedPowerKva),
      label('P SOUSCRITE'),
      ''
    ]),
    createScreen('PWR_CUTOFF', 'PUISSANCE COUP', [label('PUISSANCE COUP')], (currentConfig) => [
      formatVa(currentConfig.cutoffPowerVa),
      label('PUISSANCE COUP'),
      ''
    ]),
    createScreen('PRM', 'NUMERO DE PRM', [label('NUMERO DE PRM')], (currentConfig) => [
      safeValue(currentConfig.prm),
      label('NUMERO DE PRM'),
      ''
    ]),
    createScreen('CURRENT_TIME', 'HEURE COURANTE', [label('HEURE COURANTE')], (_currentConfig, now) => [
      timeValue(now),
      label('HEURE COURANTE'),
      ''
    ]),
    createScreen('CURRENT_DATE', 'DATE COURANTE', [label('DATE COURANTE')], (_currentConfig, now) => [
      dateValue(now),
      label('DATE COURANTE'),
      ''
    ]),
    createScreen('DRY_CONTACT', 'CONTACT SEC', [label('OUVERT'), label('FERME'), label('CONTACT SEC')], (currentConfig) => [
      currentConfig.dryContact,
      label('CONTACT SEC'),
      ''
    ]),
    createScreen('TIC_MODE', 'MODE TIC', [label('HISTORIQUE'), label('STANDARD'), label('MODE TIC')], (currentConfig) => [
      currentConfig.ticMode,
      label('MODE TIC'),
      ''
    ]),
    createScreen('DISTRIBUTOR_INDEX', 'INDEX DISTRIB', [label('INDEX DISTRIB')], (currentConfig) => [
      formatKwh(currentConfig.distributorIndexes[0] ?? 0),
      label('INDEX DISTRIB'),
      ''
    ]),
    createScreen('SERIAL', 'NUMERO SERIE', [label('NUMERO SERIE')], (currentConfig) => [
      safeValue(currentConfig.serialNumber),
      label('NUMERO SERIE'),
      ''
    ]),
    createScreen('MID_INDEX', 'INDEX MID', [label('INDEX MID')], (currentConfig) => [
      formatKwh(currentConfig.midIndexKwh),
      label('INDEX MID'),
      ''
    ]),
    createScreen('INJECTION', 'INDEX INJECTION', [label('INDEX INJECTION')], (currentConfig) => [
      formatKwh(currentConfig.injectionIndexKwh),
      label('INDEX INJECTION'),
      ''
    ]),
    ...indexInactiveScreens(config),
    createScreen('ERROR_REGISTER', 'REGISTRE ERREUR', [label('REGISTRE ERREUR')], (currentConfig) => [
      safeValue(currentConfig.errorRegister),
      label('REGISTRE ERREUR'),
      ''
    ]),
    createScreen('MID_CHECKSUM', 'CHECKSUM MID', [label('CHECKSUM MID')], (currentConfig) => [
      safeValue(currentConfig.midChecksum),
      label('CHECKSUM MID'),
      ''
    ]),
    createScreen('NO_MESSAGE', 'PAS DE MESSAGE', [label('PAS DE MESSAGE')], () => ['', label('PAS DE MESSAGE'), '']),
    createScreen('OPTION_TARIFAIRE', 'NOM DU CONTRAT', [label('NOM DU CONTRAT')], (currentConfig) => [
      contractName(currentConfig.tariffOption),
      label('NOM DU CONTRAT'),
      ''
    ])
  ];

  return screens;
};

export const getScreenIndex = (screens: ScreenDefinition[], id: string): number =>
  Math.max(
    0,
    screens.findIndex((screen) => screen.id === id)
  );

export const validateOfficialLabels = (labelsToValidate: string[]): { unknown: string[] } => {
  const unknown = labelsToValidate.filter((currentLabel) => !OFFICIAL_LABEL_SET.has(currentLabel));
  return { unknown };
};

export const collectScreenLabels = (screens: ScreenDefinition[]): string[] => {
  const labels = screens.flatMap((screen) => screen.labels ?? []);
  return Array.from(new Set(labels));
};
