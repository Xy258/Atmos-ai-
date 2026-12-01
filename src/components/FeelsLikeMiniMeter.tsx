import React from 'react';
import { Thermometer, Wind, Droplets } from 'lucide-react';

export interface FeelsLikeMiniMeterProps {
  realTemp: number;
  apparentTemp: number;
  windSpeedKmh: number;
  humidityPercent: number;
  tempUnit?: 'C' | 'F';
  windUnit?: 'km/h' | 'mph' | 'm/s' | 'kn';
}

function formatWind(kmh: number, unit: 'km/h' | 'mph' | 'm/s' | 'kn'): string {
  switch (unit) {
    case 'mph':
      return `${Math.round(kmh * 0.621371)} mph`;
    case 'm/s':
      return `${(kmh / 3.6).toFixed(1)} m/s`;
    case 'kn':
      return `${Math.round(kmh * 0.539957)} kn`;
    case 'km/h':
    default:
      return `${Math.round(kmh)} km/h`;
  }
}

export function FeelsLikeMiniMeter({
  realTemp = 20,
  apparentTemp = 20,
  windSpeedKmh = 10,
  humidityPercent = 50,
  tempUnit = 'C',
  windUnit = 'km/h',
}: FeelsLikeMiniMeterProps) {
  const displayReal = tempUnit === 'F' ? (realTemp * 9) / 5 + 32 : realTemp;
  const displayApparent = tempUnit === 'F' ? (apparentTemp * 9) / 5 + 32 : apparentTemp;
  const diff = Math.round(displayApparent - displayReal);

  const factorInfo = React.useMemo(() => {
    if (diff > 0) {
      return {
        label: `+${diff}° warmer`,
        color: 'text-amber-600 dark:text-amber-400',
        factor: 'Humidity retains heat',
        icon: Droplets,
      };
    }
    if (diff < 0) {
      return {
        label: `${diff}° cooler`,
        color: 'text-sky-600 dark:text-sky-400',
        factor: 'Wind breeze cools surface',
        icon: Wind,
      };
    }
    return {
      label: 'Exact match',
      color: 'text-emerald-600 dark:text-emerald-400',
      factor: 'Thermal equilibrium',
      icon: Thermometer,
    };
  }, [diff]);

  const FactorIcon = factorInfo.icon;

  return (
    <div className="w-full mt-3 pt-2 border-t border-slate-900/10 dark:border-white/10 flex flex-col justify-between flex-1 select-none min-w-0 max-w-full overflow-hidden tabular-nums">
      <div className="flex items-center justify-between flex-wrap gap-x-1.5 gap-y-0.5 text-[clamp(9px,2.2vw,10.5px)] font-mono mb-1.5 min-w-0">
        <span className="flex items-center gap-1 text-muted-foreground min-w-0">
          <FactorIcon className={`w-[clamp(11px,2.4vw,13px)] h-[clamp(11px,2.4vw,13px)] ${factorInfo.color} shrink-0`} />
          <span className="whitespace-nowrap font-medium">Sensory index</span>
        </span>
        <span className={`font-semibold shrink-0 ml-auto ${factorInfo.color}`}>
          {factorInfo.label}
        </span>
      </div>

      {/* Differential gauge */}
      <div className="py-1.5 w-full min-w-0">
        <div className="flex items-center justify-between flex-wrap gap-x-1 text-[clamp(8px,2vw,9.5px)] font-mono mb-1 min-w-0">
          <span className="text-slate-700 dark:text-slate-300 font-medium">Act: {Math.round(displayReal)}°{tempUnit}</span>
          <span className="text-foreground font-bold">Feels: {Math.round(displayApparent)}°{tempUnit}</span>
        </div>
        <div className="relative h-2 w-full rounded-full bg-slate-300/60 dark:bg-white/10 overflow-hidden">
          <div className="absolute inset-0 bg-gradient-to-r from-sky-400 via-emerald-400 to-amber-500 opacity-90" />
        </div>
      </div>

      {/* Factor Explanation */}
      <div className="mt-1.5 pt-1.5 border-t border-slate-900/10 dark:border-white/10 flex items-center justify-between flex-wrap gap-x-1.5 gap-y-0.5 text-[clamp(8.5px,2vw,10px)] font-mono text-muted-foreground min-w-0">
        <span className="leading-tight font-medium text-slate-800 dark:text-slate-200">{factorInfo.factor}</span>
        <span className="font-semibold text-foreground ml-auto shrink-0 whitespace-nowrap">
          {windSpeedKmh > 20 ? `${formatWind(windSpeedKmh, windUnit)} wind` : `${humidityPercent}% moisture`}
        </span>
      </div>
    </div>
  );
}

export default FeelsLikeMiniMeter;
