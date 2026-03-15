import { type FC, useEffect, useRef, useState } from 'react';
import type { MeterMode } from '../types/meter';
import { LcdDisplay } from './LcdDisplay';

const meterPhotoUrl = new URL('../../assets/compteur-linky.jpg', import.meta.url).href;

interface LinkyMeterProps {
  lines: [string, string, string];
  mode: MeterMode;
  isBooting: boolean;
  isOff: boolean;
  onPlus: () => void;
  onMinus: () => void;
  debugHitboxes?: boolean;
}

type MeterButton = '+' | '-';

export const LinkyMeter: FC<LinkyMeterProps> = ({ lines, mode, isBooting, isOff, onPlus, onMinus, debugHitboxes = false }) => {
  const [pressed, setPressed] = useState<MeterButton | null>(null);
  const pressTimeoutRef = useRef<number | null>(null);

  const press = (button: MeterButton) => {
    setPressed(button);
    if (pressTimeoutRef.current) {
      window.clearTimeout(pressTimeoutRef.current);
    }
    pressTimeoutRef.current = window.setTimeout(() => setPressed(null), 150);

    if (button === '+') {
      onPlus();
      return;
    }
    onMinus();
  };

  useEffect(
    () => () => {
      if (pressTimeoutRef.current) {
        window.clearTimeout(pressTimeoutRef.current);
      }
    },
    []
  );

  return (
    <section className="meter-card">
      <div className={`meter-visual ${debugHitboxes ? 'debug-hitboxes' : ''}`}>
        <img src={meterPhotoUrl} alt="Compteur Linky" className="meter-photo-full" />

        <div className="meter-lcd-overlay">
          <LcdDisplay lines={lines} showGrid={debugHitboxes} isSleeping={mode === 'VEILLE'} isBooting={isBooting} isOff={isOff} />
        </div>

        <button
          type="button"
          aria-label="Bouton moins Linky"
          className={`meter-hotspot hotspot-minus ${pressed === '-' ? 'is-pressed' : ''}`}
          onClick={() => press('-')}
        />
        <button
          type="button"
          aria-label="Bouton plus Linky"
          className={`meter-hotspot hotspot-plus ${pressed === '+' ? 'is-pressed' : ''}`}
          onClick={() => press('+')}
        />
      </div>
    </section>
  );
};
