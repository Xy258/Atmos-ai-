import type { CSSProperties } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  getAtmosphericAmbientGradient,
  getWeatherArchetype,
  weatherIcon,
} from '@/lib/weatherUtils';

export function AnimatedWeatherIcon({
  code,
  isDay = true,
  className = '',
  size,
  style,
  variant = 'compact',
  isSelected = false,
}: {
  code: number;
  isDay?: boolean;
  className?: string;
  size?: number;
  style?: CSSProperties;
  variant?: 'hero' | 'hourly' | 'forecast' | 'compact';
  isSelected?: boolean;
}) {
  const Icon = weatherIcon(code, isDay);
  const archetype = getWeatherArchetype(code, isDay);

  const getEntryInitial = () => {
    switch (archetype) {
      case 'sun':
        return { opacity: 0, scale: 0.58, rotate: -35, y: 6 };
      case 'moon':
        return { opacity: 0, scale: 0.65, rotate: -15, y: -8 };
      case 'rain':
        return { opacity: 0, scale: 0.65, y: -14 };
      case 'thunderstorm':
        return { opacity: 0, scale: 0.45, rotate: -8 };
      case 'snow':
        return { opacity: 0, scale: 0.65, rotate: 18, y: -10 };
      case 'partly-cloudy':
        return { opacity: 0, scale: 0.65, x: -10, y: 4 };
      case 'cloud':
      case 'fog':
      default:
        return { opacity: 0, scale: 0.65, x: -12 };
    }
  };

  const getEntryAnimate = () => {
    return {
      opacity: 1,
      scale: isSelected ? 1.16 : 1,
      rotate: 0,
      x: 0,
      y: isSelected ? -2 : 0,
    };
  };

  const getExitAnimation = (): any => {
    switch (archetype) {
      case 'sun':
        return { opacity: 0, scale: 0.65, rotate: 30, y: -6, transition: { duration: 0.18, ease: 'easeIn' } };
      case 'rain':
        return { opacity: 0, scale: 0.65, y: 12, transition: { duration: 0.18, ease: 'easeIn' } };
      case 'thunderstorm':
        return { opacity: 0, scale: 0.7, rotate: 8, transition: { duration: 0.16, ease: 'easeIn' } };
      default:
        return { opacity: 0, scale: 0.68, y: -8, transition: { duration: 0.18, ease: 'easeIn' } };
    }
  };

  const getHoverAnimation = (): any => {
    switch (archetype) {
      case 'sun':
        return {
          scale: variant === 'hero' ? 1.18 : 1.25,
          rotate: 45,
          transition: { type: 'spring', stiffness: 380, damping: 14 },
        };
      case 'moon':
        return {
          scale: variant === 'hero' ? 1.16 : 1.22,
          rotate: -15,
          transition: { type: 'spring', stiffness: 380, damping: 14 },
        };
      case 'rain':
        return {
          scale: variant === 'hero' ? 1.16 : 1.22,
          y: -4,
          transition: { type: 'spring', stiffness: 420, damping: 12 },
        };
      case 'thunderstorm':
        return {
          scale: variant === 'hero' ? 1.2 : 1.25,
          rotate: [-4, 6, -3, 0],
          transition: { duration: 0.3, ease: 'easeInOut' },
        };
      case 'snow':
        return {
          scale: variant === 'hero' ? 1.16 : 1.22,
          rotate: 25,
          y: -3,
          transition: { type: 'spring', stiffness: 380, damping: 15 },
        };
      case 'partly-cloudy':
        return {
          scale: variant === 'hero' ? 1.16 : 1.22,
          x: 3,
          y: -2,
          transition: { type: 'spring', stiffness: 380, damping: 14 },
        };
      case 'cloud':
      case 'fog':
      default:
        return {
          scale: variant === 'hero' ? 1.15 : 1.2,
          y: -3,
          transition: { type: 'spring', stiffness: 380, damping: 14 },
        };
    }
  };

  const getAmbientAnimation = () => {
    if (variant !== 'hero') return undefined;

    switch (archetype) {
      case 'sun':
        return { rotate: [0, 8, -4, 0], scale: [1, 1.04, 1] };
      case 'moon':
        return { rotate: [-4, 5, -4], scale: [1, 1.03, 1] };
      case 'rain':
        return { y: [0, -3, 1, 0] };
      case 'thunderstorm':
        return { scale: [1, 1.06, 0.98, 1.03, 1] };
      case 'snow':
        return { y: [-2, 2, -2], rotate: [-4, 4, -4] };
      case 'partly-cloudy':
        return { y: [-2, 2, -2], x: [-1, 2, -1] };
      case 'cloud':
      case 'fog':
      default:
        return { x: [-3, 3, -3], y: [-1, 1, -1] };
    }
  };

  const getAmbientTransition = (): any => {
    if (variant !== 'hero') return undefined;
    switch (archetype) {
      case 'sun':
        return { duration: 7, repeat: Infinity, ease: 'easeInOut' };
      case 'moon':
        return { duration: 6.5, repeat: Infinity, ease: 'easeInOut' };
      case 'rain':
        return { duration: 2.2, repeat: Infinity, ease: 'easeInOut' };
      case 'thunderstorm':
        return { duration: 3.2, repeat: Infinity, times: [0, 0.08, 0.16, 0.24, 1] };
      case 'snow':
        return { duration: 4.8, repeat: Infinity, ease: 'easeInOut' };
      case 'partly-cloudy':
        return { duration: 5, repeat: Infinity, ease: 'easeInOut' };
      case 'cloud':
      case 'fog':
      default:
        return { duration: 5.5, repeat: Infinity, ease: 'easeInOut' };
    }
  };

  if (variant === 'hero') {
    return (
      <div className="relative inline-flex items-center justify-center">
        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={`hero-${code}-${isDay}`}
            className="inline-flex items-center justify-center cursor-pointer select-none"
            initial={getEntryInitial()}
            animate={getEntryAnimate()}
            exit={getExitAnimation()}
            whileHover={getHoverAnimation()}
            whileTap={{ scale: 0.92 }}
            transition={{ type: 'spring', stiffness: 360, damping: 22, mass: 0.75 }}
            style={{ transformOrigin: 'center center', position: 'relative', zIndex: 2 }}
          >
            <motion.div
              animate={getAmbientAnimation()}
              transition={getAmbientTransition()}
              style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }}
            >
              <Icon className={className} size={size ?? 68} style={style} />
            </motion.div>
          </motion.div>
        </AnimatePresence>
      </div>
    );
  }

  if (variant === 'hourly') {
    return (
      <div className="relative inline-flex items-center justify-center select-none">
        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={`hourly-${code}-${isDay}`}
            className="inline-flex items-center justify-center select-none"
            initial={getEntryInitial()}
            animate={getEntryAnimate()}
            exit={getExitAnimation()}
            whileHover={getHoverAnimation()}
            whileTap={{ scale: 0.9 }}
            transition={{ type: 'spring', stiffness: 420, damping: 20 }}
            style={{ transformOrigin: 'center center' }}
          >
            <Icon className={className} size={size} style={style} />
          </motion.div>
        </AnimatePresence>
      </div>
    );
  }

  return (
    <div className="relative inline-flex items-center justify-center select-none">
      <AnimatePresence mode="wait" initial={false}>
        <motion.div
          key={`compact-${code}-${isDay}`}
          className="inline-flex items-center justify-center select-none"
          initial={getEntryInitial()}
          animate={getEntryAnimate()}
          exit={getExitAnimation()}
          whileHover={getHoverAnimation()}
          whileTap={{ scale: 0.92 }}
          transition={{ type: 'spring', stiffness: 380, damping: 19 }}
          style={{ transformOrigin: 'center center' }}
        >
          <Icon className={className} size={size} style={style} />
        </motion.div>
      </AnimatePresence>
    </div>
  );
}

export function AtmosphericGradientCrossfade({
  gradient,
  themeKey,
}: {
  gradient: string;
  themeKey: string;
}) {
  return (
    <div className="atmospheric-card-bg-container pointer-events-none" aria-hidden="true">
      <AnimatePresence initial={false}>
        <motion.div
          key={themeKey}
          className="atmospheric-card-bg-layer"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.85, ease: [0.4, 0, 0.2, 1] }}
          style={{ background: gradient }}
        />
      </AnimatePresence>
    </div>
  );
}

export function AtmosphericAmbientBackdrop({
  code,
  isDay = true,
}: {
  code: number;
  isDay?: boolean;
}) {
  const gradient = getAtmosphericAmbientGradient(code, isDay);
  const themeKey = `ambient-${code}-${isDay ? 'day' : 'night'}`;

  return (
    <div
      className="pointer-events-none fixed top-0 right-0 w-[55vw] max-w-[850px] h-[450px] overflow-hidden"
      style={{ zIndex: 0 }}
      aria-hidden="true"
    >
      <div
        key={themeKey}
        className="absolute inset-0"
        style={{
          background: gradient,
          transition: 'background 1s ease',
        }}
      />
    </div>
  );
}
