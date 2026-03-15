import type { MeterConfig } from '../types/meter';
import { defaultIndexesForOption } from './optionTemplates';

export const createDefaultMeterConfig = (): MeterConfig => ({
  tariffOption: 'HP_HC',
  currentPeriod: 'HC',
  sleepTimeoutSec: 0,
  apparentPowerVa: 2160,
  maxPowerTodayVa: 4810,
  maxPowerYesterdayVa: 5230,
  subscribedPowerKva: 9,
  cutoffPowerVa: 9000,
  supplierIndexes: defaultIndexesForOption('HP_HC').map((index) => {
    if (index.slot === 1) {
      return { ...index, valueKwh: 12543 };
    }
    if (index.slot === 2) {
      return { ...index, valueKwh: 18802 };
    }
    return index;
  }),
  distributorIndexes: [1200, 3050, 0, 0],
  midIndexKwh: 31345,
  midChecksum: '7AF39C',
  errorRegister: '0',
  injectionIndexKwh: 0,
  isProducer: false,
  prm: '12345678901234',
  serialNumber: '12345678912345',
  dryContact: 'OUVERT',
  ticMode: 'HISTORIQUE',
  isThreePhase: false,
  phasePresence: {
    l1: true,
    l2: true,
    l3: true
  }
});
