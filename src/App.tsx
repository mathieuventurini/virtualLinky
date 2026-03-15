import { useCallback, useEffect, useMemo, useState } from 'react';
import { LinkyMeter } from './components/LinkyMeter';
import { createDefaultMeterConfig } from './lib/defaultConfig';
import { nextScreenIndex, previousScreenIndex } from './lib/navigation';
import { generateScreenLibrary, getScreenIndex } from './lib/screenLibrary';
import type { MeterMode } from './types/meter';
import { fit16 } from './utils/fit16';

const INFO_DURATION_MS = 900;
const BOOT_FRAME_MS = 460;
const BOOT_FRAMES: [string, string, string][] = [
  [fit16(''), fit16(''), fit16('')],
  [fit16('INITIALISATION'), fit16('COMPTEUR LINKY'), fit16('PATIENTEZ')],
  [fit16('TEST AFFICHEUR'), fit16('8888888888888888'), fit16('')],
  [fit16('SIMULATEUR PRET'), fit16('CHARGEMENT...'), fit16('')]
];
const EMPTY_LINES: [string, string, string] = [fit16(''), fit16(''), fit16('')];

type ButtonType = '+' | '-';

function App() {
  const [config] = useState(createDefaultMeterConfig);
  const [mode, setMode] = useState<MeterMode>('NORMAL');
  const [isOff, setIsOff] = useState(true);
  const [isBooting, setIsBooting] = useState(false);
  const [activeScreenId, setActiveScreenId] = useState('REPOS');
  const [lastInteractionAt, setLastInteractionAt] = useState(() => Date.now());
  const [now, setNow] = useState(() => new Date());
  const [infoLines, setInfoLines] = useState<[string, string, string] | null>(null);

  const debugHitboxes = useMemo(() => {
    const params = new URLSearchParams(window.location.search);
    return params.get('calibrate') === '1';
  }, []);

  const screens = useMemo(() => generateScreenLibrary(config), [config]);
  const activeIndex = useMemo(() => getScreenIndex(screens, activeScreenId), [screens, activeScreenId]);

  const startBoot = useCallback(() => {
    setIsOff(false);
    setIsBooting(true);
    setMode('INFO_MESSAGE');
    setInfoLines(BOOT_FRAMES[0]);

    const timers = BOOT_FRAMES.map((frame, index) =>
      window.setTimeout(() => {
        setInfoLines(frame);
      }, index * BOOT_FRAME_MS)
    );

    timers.push(
      window.setTimeout(() => {
        setIsBooting(false);
        setMode('NORMAL');
        setInfoLines(null);
        setActiveScreenId('REPOS');
        setLastInteractionAt(Date.now());
      }, BOOT_FRAMES.length * BOOT_FRAME_MS + 220)
    );

    return timers;
  }, []);

  useEffect(() => {
    if (!screens.some((screen) => screen.id === activeScreenId)) {
      setActiveScreenId('REPOS');
    }
  }, [screens, activeScreenId]);

  useEffect(() => {
    const interval = window.setInterval(() => setNow(new Date()), 1000);
    return () => window.clearInterval(interval);
  }, []);

  useEffect(() => {
    if (isOff || isBooting || mode !== 'INFO_MESSAGE' || !infoLines) {
      return;
    }

    const timeout = window.setTimeout(() => {
      setMode('NORMAL');
      setInfoLines(null);
    }, INFO_DURATION_MS);

    return () => window.clearTimeout(timeout);
  }, [mode, infoLines, isBooting]);

  useEffect(() => {
    if (isOff || isBooting || mode === 'VEILLE' || config.sleepTimeoutSec <= 0) {
      return;
    }

    const timeout = window.setTimeout(() => {
      setMode('VEILLE');
      setInfoLines(null);
    }, Math.max(5, config.sleepTimeoutSec) * 1000);

    return () => window.clearTimeout(timeout);
  }, [lastInteractionAt, config.sleepTimeoutSec, mode, isBooting]);

  const goRepos = useCallback(() => {
    if (isOff || isBooting) {
      return;
    }

    setMode('NORMAL');
    setActiveScreenId('REPOS');
    setInfoLines(null);
    setLastInteractionAt(Date.now());
  }, [isOff, isBooting]);

  const navigate = useCallback(
    (button: ButtonType) => {
      if (isBooting) {
        return;
      }

      if (isOff) {
        startBoot();
        return;
      }

      const nowTs = Date.now();

      if (mode === 'VEILLE') {
        goRepos();
        return;
      }

      setMode('NORMAL');
      setInfoLines(null);
      setLastInteractionAt(nowTs);

      const nextIndex =
        button === '+' ? nextScreenIndex(activeIndex, screens.length) : previousScreenIndex(activeIndex, screens.length);
      setActiveScreenId(screens[nextIndex].id);
    },
    [isOff, isBooting, startBoot, mode, goRepos, activeIndex, screens]
  );

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      const tag = target?.tagName;
      if (tag === 'INPUT' || tag === 'SELECT' || tag === 'TEXTAREA' || target?.isContentEditable) {
        return;
      }

      if (event.key === 'ArrowRight') {
        event.preventDefault();
        navigate('+');
      }

      if (event.key === 'ArrowLeft') {
        event.preventDefault();
        navigate('-');
      }

      if (event.key === 'Home') {
        event.preventDefault();
        goRepos();
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [navigate, goRepos]);

  const currentLines = useMemo<[string, string, string]>(() => {
    if (isOff || mode === 'VEILLE') {
      return EMPTY_LINES;
    }

    if (isBooting && infoLines) {
      return infoLines;
    }

    if (mode === 'INFO_MESSAGE' && infoLines) {
      return infoLines;
    }

    const screen = screens[activeIndex];
    return screen.render(config, now);
  }, [isOff, mode, isBooting, infoLines, screens, activeIndex, config, now]);

  return (
    <main className="solo-layout">
      <LinkyMeter
        lines={currentLines}
        mode={mode}
        isBooting={isBooting}
        isOff={isOff}
        onPlus={() => navigate('+')}
        onMinus={() => navigate('-')}
        debugHitboxes={debugHitboxes}
      />
    </main>
  );
}

export default App;
