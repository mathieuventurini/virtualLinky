import type { CurrentPeriod, SupplierIndex, TariffOption } from '../types/meter';

const inactiveIndexes = (fromSlot: number): SupplierIndex[] =>
  Array.from({ length: 10 - fromSlot + 1 }, (_, i) => {
    const slot = fromSlot + i;
    return {
      slot,
      label: `INDEX ${slot}`,
      valueKwh: 0,
      active: false
    };
  });

const withValues = (template: SupplierIndex[], existing: SupplierIndex[]): SupplierIndex[] => {
  const existingBySlot = new Map(existing.map((index) => [index.slot, index]));
  return template.map((item) => ({
    ...item,
    valueKwh: existingBySlot.get(item.slot)?.valueKwh ?? item.valueKwh
  }));
};

export const defaultIndexesForOption = (option: TariffOption, existing: SupplierIndex[] = []): SupplierIndex[] => {
  switch (option) {
    case 'BASE':
      return withValues(
        [
          { slot: 1, label: 'BASE', valueKwh: 0, active: true },
          ...inactiveIndexes(2)
        ],
        existing
      );
    case 'HP_HC':
      return withValues(
        [
          { slot: 1, label: 'HEURE CREUSE', valueKwh: 0, active: true },
          { slot: 2, label: 'HEURE PLEINE', valueKwh: 0, active: true },
          ...inactiveIndexes(3)
        ],
        existing
      );
    case 'TEMPO':
      return withValues(
        [
          { slot: 1, label: 'HCB', valueKwh: 0, active: true },
          { slot: 2, label: 'HPB', valueKwh: 0, active: true },
          { slot: 3, label: 'HCH', valueKwh: 0, active: true },
          { slot: 4, label: 'HPH', valueKwh: 0, active: true },
          ...inactiveIndexes(5)
        ],
        existing
      );
    case 'EJP':
      return withValues(
        [
          { slot: 1, label: 'NORMAL', valueKwh: 0, active: true },
          { slot: 2, label: 'POINTE', valueKwh: 0, active: true },
          ...inactiveIndexes(3)
        ],
        existing
      );
    default:
      return withValues([{ slot: 1, label: 'BASE', valueKwh: 0, active: true }, ...inactiveIndexes(2)], existing);
  }
};

const periodOptionsByTariff: Record<TariffOption, CurrentPeriod[]> = {
  BASE: ['BASE'],
  HP_HC: ['HC', 'HP'],
  TEMPO: ['HCB', 'HPB', 'HCH', 'HPH'],
  EJP: ['NORMAL', 'POINTE']
};

export const periodOptions = (option: TariffOption): CurrentPeriod[] => periodOptionsByTariff[option];
