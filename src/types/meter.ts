export type TariffOption = 'BASE' | 'HP_HC' | 'TEMPO' | 'EJP';

export type CurrentPeriod =
  | 'BASE'
  | 'HC'
  | 'HP'
  | 'HCB'
  | 'HPB'
  | 'HCH'
  | 'HPH'
  | 'NORMAL'
  | 'POINTE';

export type DryContactState = 'OUVERT' | 'FERME';

export type TicMode = 'STANDARD' | 'HISTORIQUE';

export type MeterMode = 'VEILLE' | 'NORMAL' | 'INFO_MESSAGE';

export interface SupplierIndex {
  slot: number;
  label: string;
  valueKwh: number;
  active: boolean;
}

export interface MeterConfig {
  tariffOption: TariffOption;
  currentPeriod: CurrentPeriod;
  sleepTimeoutSec: number;
  apparentPowerVa: number;
  maxPowerTodayVa: number;
  maxPowerYesterdayVa?: number;
  subscribedPowerKva: number;
  cutoffPowerVa: number;
  supplierIndexes: SupplierIndex[];
  distributorIndexes: number[];
  midIndexKwh: number;
  midChecksum: string;
  errorRegister: string;
  injectionIndexKwh: number;
  isProducer: boolean;
  prm: string;
  serialNumber: string;
  dryContact: DryContactState;
  ticMode: TicMode;
  isThreePhase: boolean;
  phasePresence: {
    l1: boolean;
    l2: boolean;
    l3: boolean;
  };
}

export interface ScreenDefinition {
  id: string;
  title: string;
  labels?: readonly string[];
  render: (config: MeterConfig, now: Date) => [string, string, string];
}
