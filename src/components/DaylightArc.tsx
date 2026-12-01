import { useCallback, useEffect, useId, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Clock, Compass, Moon, Pause, Play, Sun, Sunrise, Sunset } from 'lucide-react';
import { clamp, clockMinutes, formatClockMinutes, formatTime } from '@/lib/weatherUtils';

export function DaylightArc({
  sunrise,
  sunset,
  currentTime,
  timeFormat = '12h',
  locationName,
  locationKey,
}: {
  sunrise: string;
  sunset: string;
  currentTime: string;
  timeFormat?: '12h' | '24h';
  locationName?: string;
  locationKey?: string;
}) {
  const uid = useId().replace(/:/g, '');
  const arcFillId = `daylightArcFill-${uid}`;
  const sunHaloId = `sunHaloGlow-${uid}`;
  const moonHaloId = `moonHaloGlow-${uid}`;
  const sunCoreId = `sunCoreGrad-${uid}`;
  const beamId = `daylightActiveBeam-${uid}`;
  const horizonSweepId = `horizonSweepGrad-${uid}`;

  const sunriseMinutes = clockMinutes(sunrise);
  const sunsetMinutes = clockMinutes(sunset);
  const currentMinutes = clockMinutes(currentTime);
  const dayLengthMinutes = Math.max(sunsetMinutes - sunriseMinutes, 60);
  const solarNoonMinutes = Math.round((sunriseMinutes + sunsetMinutes) / 2);
  const rangeMin = Math.max(0, sunriseMinutes - 120);
  const rangeMax = Math.min(1439, sunsetMinutes + 120);
  const dawnMinutes = Math.max(0, sunriseMinutes - 28);
  const duskMinutes = Math.min(1439, sunsetMinutes + 28);

  const initialProg = (currentMinutes - sunriseMinutes) / dayLengthMinutes;
  const [displayProgress, setDisplayProgress] = useState(initialProg);
  const [displayNowProgress, setDisplayNowProgress] = useState(initialProg);
  const [selectedMinutes, setSelectedMinutes] = useState(currentMinutes);
  const [isSwitchingLocation, setIsSwitchingLocation] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);

  const animRef = useRef<number | null>(null);
  const prevLocationKeyRef = useRef<string | undefined>(locationKey);
  const prevSolarRef = useRef<string>(`${sunrise}-${sunset}`);
  const displayProgressRef = useRef<number>(displayProgress);
  displayProgressRef.current = displayProgress;
  const displayNowProgressRef = useRef<number>(displayNowProgress);
  displayNowProgressRef.current = displayNowProgress;
  const selectedMinutesRef = useRef<number>(selectedMinutes);
  selectedMinutesRef.current = selectedMinutes;

  const prefersReducedMotion =
    typeof window !== 'undefined' &&
    window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

  useEffect(() => {
    const isCityChanged =
      prevLocationKeyRef.current !== undefined && prevLocationKeyRef.current !== locationKey;
    const isSolarCycleChanged = prevSolarRef.current !== `${sunrise}-${sunset}`;
    prevLocationKeyRef.current = locationKey;
    prevSolarRef.current = `${sunrise}-${sunset}`;

    const targetCurMin = clockMinutes(currentTime);
    const targetSrMin = clockMinutes(sunrise);
    const targetSsMin = clockMinutes(sunset);
    const targetLenMin = Math.max(targetSsMin - targetSrMin, 60);
    const targetProg = (targetCurMin - targetSrMin) / targetLenMin;

    if ((isCityChanged || isSolarCycleChanged) && !prefersReducedMotion) {
      setIsSwitchingLocation(true);
      setIsPlaying(false);

      if (animRef.current) {
        cancelAnimationFrame(animRef.current);
      }

      const startProg = displayProgressRef.current;
      const startNowProg = displayNowProgressRef.current;
      const startMin = selectedMinutesRef.current;
      const duration = 850;
      const startTime = performance.now();

      const animateTransition = (now: number) => {
        const elapsed = now - startTime;
        const t = Math.min(1, elapsed / duration);
        const ease = 1 - Math.pow(1 - t, 3);

        const nextProg = startProg + (targetProg - startProg) * ease;
        const nextNowProg = startNowProg + (targetProg - startNowProg) * ease;
        const nextMin = Math.round(startMin + (targetCurMin - startMin) * ease);

        setDisplayProgress(nextProg);
        setDisplayNowProgress(nextNowProg);
        setSelectedMinutes(nextMin);

        if (t < 1) {
          animRef.current = requestAnimationFrame(animateTransition);
        } else {
          setDisplayProgress(targetProg);
          setDisplayNowProgress(targetProg);
          setSelectedMinutes(targetCurMin);
          animRef.current = null;
          setTimeout(() => setIsSwitchingLocation(false), 220);
        }
      };

      animRef.current = requestAnimationFrame(animateTransition);
    } else if (isCityChanged || isSolarCycleChanged || !isPlaying) {
      setIsPlaying(false);
      setIsSwitchingLocation(false);
      setSelectedMinutes(targetCurMin);
      setDisplayProgress(targetProg);
      setDisplayNowProgress(targetProg);
    }

    return () => {
      if (animRef.current) {
        cancelAnimationFrame(animRef.current);
      }
    };
  }, [locationKey, sunrise, sunset, currentTime, isPlaying, prefersReducedMotion]);

  const animateToMinutes = (targetMin: number) => {
    setIsPlaying(false);
    if (animRef.current) {
      cancelAnimationFrame(animRef.current);
    }

    const targetProg = (targetMin - sunriseMinutes) / dayLengthMinutes;
    if (prefersReducedMotion) {
      setDisplayProgress(targetProg);
      setSelectedMinutes(targetMin);
      return;
    }

    const startProg = displayProgressRef.current;
    const startMin = selectedMinutesRef.current;
    const duration = 480;
    const startTime = performance.now();

    const step = (now: number) => {
      const elapsed = now - startTime;
      const t = Math.min(1, elapsed / duration);
      const ease = 1 - Math.pow(1 - t, 3);

      setDisplayProgress(startProg + (targetProg - startProg) * ease);
      setSelectedMinutes(Math.round(startMin + (targetMin - startMin) * ease));

      if (t < 1) {
        animRef.current = requestAnimationFrame(step);
      } else {
        setDisplayProgress(targetProg);
        setSelectedMinutes(targetMin);
        animRef.current = null;
      }
    };

    animRef.current = requestAnimationFrame(step);
  };

  const handleManualMinutes = (minutes: number) => {
    if (animRef.current) {
      cancelAnimationFrame(animRef.current);
      animRef.current = null;
    }
    setIsPlaying(false);
    setIsSwitchingLocation(false);
    const clampedMin = Math.max(rangeMin, Math.min(rangeMax, minutes));
    setSelectedMinutes(clampedMin);
    setDisplayProgress((clampedMin - sunriseMinutes) / dayLengthMinutes);
  };

  useEffect(() => {
    if (!isPlaying) return;
    const interval = setInterval(() => {
      setSelectedMinutes((prev) => {
        const next = prev + 6;
        if (next > rangeMax) {
          setIsPlaying(false);
          return rangeMax;
        }
        setDisplayProgress((next - sunriseMinutes) / dayLengthMinutes);
        return next;
      });
    }, 45);
    return () => clearInterval(interval);
  }, [isPlaying, rangeMax, sunriseMinutes, dayLengthMinutes]);

  const progress = displayProgress;
  const currentProgress = displayNowProgress;

  const isDaylight = progress >= 0 && progress <= 1;
  const isDaylightNow = currentProgress >= 0 && currentProgress <= 1;
  const isViewingLive = Math.abs(selectedMinutes - currentMinutes) <= 2;

  let phase = 'Daylight';
  let badgeClass = 'is-up';
  let badgeText = 'Sun is up';

  if (selectedMinutes < sunriseMinutes - 35) {
    phase = 'Night sky';
    badgeClass = 'is-night';
    badgeText = isDaylightNow ? 'Sun is up' : 'Night sky';
  } else if (selectedMinutes < sunriseMinutes) {
    phase = 'Dawn twilight';
    badgeClass = 'is-golden';
    badgeText = isDaylightNow ? 'Sun is up' : 'Dawn twilight';
  } else if (selectedMinutes <= sunriseMinutes + 35) {
    phase = 'Golden hour';
    badgeClass = 'is-golden';
    badgeText = isDaylightNow ? 'Sun is up' : 'Golden hour';
  } else if (Math.abs(selectedMinutes - solarNoonMinutes) <= 30) {
    phase = 'Solar noon';
    badgeClass = 'is-up';
    badgeText = isDaylightNow ? 'Sun is up' : 'Solar noon';
  } else if (selectedMinutes >= sunsetMinutes - 35 && selectedMinutes <= sunsetMinutes) {
    phase = 'Golden hour';
    badgeClass = 'is-golden';
    badgeText = isDaylightNow ? 'Sun is up' : 'Golden hour';
  } else if (selectedMinutes <= sunsetMinutes + 35) {
    phase = 'Dusk twilight';
    badgeClass = 'is-golden';
    badgeText = isDaylightNow ? 'Sun is up' : 'Dusk twilight';
  } else {
    phase = 'Night time';
    badgeClass = 'is-night';
    badgeText = isDaylightNow ? 'Sun is up' : 'Night sky';
  }

  const solarAltitude =
    progress >= 0 && progress <= 1
      ? Math.round(Math.sin(progress * Math.PI) * 66)
      : Math.round(Math.sin(progress * Math.PI) * 18);

  let remainingText = '';
  if (progress >= 0 && progress <= 1) {
    const remainingMins = Math.max(0, sunsetMinutes - selectedMinutes);
    const hrs = Math.floor(remainingMins / 60);
    const mins = remainingMins % 60;
    remainingText = `${hrs}h ${mins}m daylight left`;
  } else if (selectedMinutes < sunriseMinutes) {
    const untilRise = Math.max(0, sunriseMinutes - selectedMinutes);
    const hrs = Math.floor(untilRise / 60);
    const mins = untilRise % 60;
    remainingText = `Sunrise in ${hrs}h ${mins}m`;
  } else {
    const untilNextRise = Math.max(0, 1440 - selectedMinutes + sunriseMinutes);
    const hrs = Math.floor(untilNextRise / 60);
    const mins = untilNextRise % 60;
    remainingText = `Next sunrise in ${hrs}h ${mins}m`;
  }

  const horizonY = 106;
  const startX = 40;
  const endX = 320;
  const centerX = 180;
  const arcRadiusX = 140;
  const arcRadiusY = 84;

  let sunX = centerX;
  let sunY = horizonY;

  if (progress >= 0 && progress <= 1) {
    const angle = progress * Math.PI;
    sunX = centerX - arcRadiusX * Math.cos(angle);
    sunY = horizonY - arcRadiusY * Math.sin(angle);
  } else if (progress < 0) {
    sunX = Math.max(14, startX + progress * 100);
    sunY = Math.min(130, horizonY - progress * 24);
  } else {
    sunX = Math.min(346, endX + (progress - 1) * 100);
    sunY = Math.min(130, horizonY + (progress - 1) * 24);
  }

  let nowX = centerX;
  const showNowMarker = currentProgress >= -0.05 && currentProgress <= 1.05;
  if (currentProgress >= 0 && currentProgress <= 1) {
    const nowAngle = currentProgress * Math.PI;
    nowX = centerX - arcRadiusX * Math.cos(nowAngle);
  } else if (currentProgress < 0) {
    nowX = Math.max(14, startX + currentProgress * 100);
  } else {
    nowX = Math.min(346, endX + (currentProgress - 1) * 100);
  }

  const activeProgressD =
    progress >= 1
      ? `M ${startX} ${horizonY} A ${arcRadiusX} ${arcRadiusY} 0 0 1 ${endX} ${horizonY}`
      : `M ${startX} ${horizonY} A ${arcRadiusX} ${arcRadiusY} 0 0 1 ${sunX.toFixed(2)} ${sunY.toFixed(2)}`;

  const svgRef = useRef<SVGSVGElement>(null);
  const [hoveredPoint, setHoveredPoint] = useState<{
    x: number;
    y: number;
    minutes: number;
    altitude: number;
    isDay: boolean;
  } | null>(null);
  const [isOrbHovered, setIsOrbHovered] = useState(false);

  const getSvgCoords = (e: React.PointerEvent<Element> | React.MouseEvent<Element>) => {
    const svg = svgRef.current;
    if (!svg) {
      const rect = e.currentTarget.getBoundingClientRect();
      const ratioX = clamp((e.clientX - rect.left) / rect.width, 0, 1);
      const ratioY = clamp((e.clientY - rect.top) / rect.height, 0, 1);
      return { x: ratioX * 360, y: ratioY * 136 };
    }
    const pt = svg.createSVGPoint();
    pt.x = e.clientX;
    pt.y = e.clientY;
    const ctm = svg.getScreenCTM();
    if (ctm) {
      const transformed = pt.matrixTransform(ctm.inverse());
      return { x: transformed.x, y: transformed.y };
    }
    const rect = svg.getBoundingClientRect();
    return {
      x: clamp((e.clientX - rect.left) / rect.width, 0, 1) * 360,
      y: clamp((e.clientY - rect.top) / rect.height, 0, 1) * 136,
    };
  };

  const computeTrajectoryPoint = useCallback(
    (x: number) => {
      const clampedX = clamp(x, 16, 344);
      let ptX = centerX;
      let ptY = horizonY;
      let ptMin = selectedMinutes;
      let altitude = 0;
      let isDay = true;

      if (clampedX >= startX && clampedX <= endX) {
        const cosAngle = clamp((centerX - clampedX) / arcRadiusX, -1, 1);
        const angle = Math.acos(cosAngle);
        const prog = angle / Math.PI;
        ptX = centerX - arcRadiusX * Math.cos(angle);
        ptY = horizonY - arcRadiusY * Math.sin(angle);
        ptMin = Math.round(sunriseMinutes + prog * (sunsetMinutes - sunriseMinutes));
        altitude = Math.round(Math.sin(angle) * 66);
        isDay = true;
      } else if (clampedX < startX) {
        const prog = (clampedX - startX) / 100;
        ptX = Math.max(14, startX + prog * 100);
        ptY = Math.min(130, horizonY - prog * 24);
        ptMin = Math.round(sunriseMinutes + prog * dayLengthMinutes);
        altitude = Math.round(Math.sin(prog * Math.PI) * 18);
        isDay = false;
      } else {
        const prog = 1 + (clampedX - endX) / 100;
        ptX = Math.min(346, endX + (prog - 1) * 100);
        ptY = Math.min(130, horizonY + (prog - 1) * 24);
        ptMin = Math.round(sunriseMinutes + prog * dayLengthMinutes);
        altitude = Math.round(Math.sin(prog * Math.PI) * 18);
        isDay = false;
      }

      return {
        x: ptX,
        y: ptY,
        minutes: clamp(ptMin, rangeMin, rangeMax),
        altitude,
        isDay,
      };
    },
    [arcRadiusX, arcRadiusY, centerX, dayLengthMinutes, endX, horizonY, rangeMax, rangeMin, selectedMinutes, startX, sunriseMinutes, sunsetMinutes]
  );

  const handleStagePointerMove = (e: React.PointerEvent<HTMLElement>) => {
    const coords = getSvgCoords(e);
    const traj = computeTrajectoryPoint(coords.x);
    const distY = Math.abs(coords.y - traj.y);

    if (distY <= 48 || (coords.y <= horizonY + 16 && coords.x >= startX - 25 && coords.x <= endX + 25)) {
      setHoveredPoint((prev) => {
        if (prev && prev.minutes === traj.minutes && prev.isDay === traj.isDay) return prev;
        return traj;
      });
    } else {
      setHoveredPoint(null);
    }

    if (e.buttons === 1) {
      handleManualMinutes(traj.minutes);
    }
  };

  const handleStagePointerDown = (e: React.PointerEvent<HTMLElement>) => {
    const coords = getSvgCoords(e);
    const traj = computeTrajectoryPoint(coords.x);
    setHoveredPoint(traj);
    handleManualMinutes(traj.minutes);
  };

  const handleStagePointerLeave = () => {
    setHoveredPoint(null);
    setIsOrbHovered(false);
  };

  const isOrbExpanded = Boolean(hoveredPoint || isOrbHovered);
  const activeOrbX = hoveredPoint ? hoveredPoint.x : sunX;
  const activeOrbY = hoveredPoint ? hoveredPoint.y : sunY;
  const activeOrbMinutes = hoveredPoint ? hoveredPoint.minutes : selectedMinutes;
  const activeOrbAltitude = hoveredPoint ? hoveredPoint.altitude : solarAltitude;
  const activeOrbIsDay = hoveredPoint ? hoveredPoint.isDay : isDaylight;

  const tooltipWidth = 92;
  const tooltipX = clamp(activeOrbX, 52, 308);
  const tooltipIsBelow = activeOrbY < 40;
  const tooltipY = tooltipIsBelow ? activeOrbY + 28 : activeOrbY - 26;
  const arrowOffsetX = clamp(activeOrbX - tooltipX, -28, 28);

  let tooltipPhaseLabel = 'Daylight';
  if (Math.abs(activeOrbMinutes - sunriseMinutes) <= 12) {
    tooltipPhaseLabel = 'Sunrise';
  } else if (Math.abs(activeOrbMinutes - sunsetMinutes) <= 12) {
    tooltipPhaseLabel = 'Sunset';
  } else if (Math.abs(activeOrbMinutes - solarNoonMinutes) <= 20) {
    tooltipPhaseLabel = 'Solar noon';
  } else if (activeOrbIsDay) {
    tooltipPhaseLabel = `${activeOrbAltitude > 0 ? `+${activeOrbAltitude}°` : `${activeOrbAltitude}°`} · Solar altitude`;
  } else if (activeOrbMinutes < sunriseMinutes) {
    tooltipPhaseLabel = 'Dawn twilight';
  } else {
    tooltipPhaseLabel = 'Dusk twilight';
  }

  return (
    <section
      className={`metric-card daylight-card ${isSwitchingLocation ? 'is-switching' : ''}`}
      data-testid="card-sun-position"
    >
      <div className="daylight-heading">
        <div>
          <h3>Daylight arc</h3>
          <div className="metric-sub">
            {isSwitchingLocation ? (
              <span className="daylight-sync-cue">
                Transitioning solar trajectory...
              </span>
            ) : (
              <span>
                {locationName && (
                  <>
                    <span className={`daylight-city-inline ${isSwitchingLocation ? 'is-switching' : ''}`}>
                      {locationName}
                    </span>
                    <span aria-hidden="true"> · </span>
                  </>
                )}
                The shape of today
              </span>
            )}
          </div>
        </div>

        <div className="daylight-header-actions">
          <button
            type="button"
            className="daylight-play-btn whitespace-nowrap shrink-0"
            onClick={() => {
              if (isPlaying) {
                setIsPlaying(false);
              } else {
                if (selectedMinutes >= rangeMax - 10) handleManualMinutes(rangeMin);
                setIsPlaying(true);
              }
            }}
            title={isPlaying ? 'Pause simulation' : 'Play day cycle simulation'}
          >
            {isPlaying ? <Pause size={11} /> : <Play size={11} />}
            <span>{isPlaying ? 'Pause' : 'Play day'}</span>
          </button>

          <div className={`daylight-live-badge ${badgeClass} whitespace-nowrap shrink-0`}>
            {badgeClass === 'is-up' ? (
              <Sun size={11} />
            ) : badgeClass === 'is-golden' ? (
              <Sunset size={11} />
            ) : (
              <Moon size={11} />
            )}
            <span>{badgeText}</span>
          </div>
        </div>
      </div>

      <div
        className="daylight-stage-wrap"
        title="Hover anywhere along the arc trajectory to inspect time and expand the sun orb"
        onPointerDown={handleStagePointerDown}
        onPointerMove={handleStagePointerMove}
        onPointerLeave={handleStagePointerLeave}
      >
        <svg
          ref={svgRef}
          className="daylight-svg"
          viewBox="0 0 360 136"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          aria-label={`Sun trajectory at ${formatClockMinutes(activeOrbMinutes, timeFormat)}`}
        >
          <defs>
            <linearGradient id={arcFillId} x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#f59e0b" stopOpacity="0.16" />
              <stop offset="70%" stopColor="#f59e0b" stopOpacity="0.04" />
              <stop offset="100%" stopColor="#f59e0b" stopOpacity="0.00" />
            </linearGradient>

            <radialGradient id={sunHaloId} cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#fbbf24" stopOpacity="0.85" />
              <stop offset="45%" stopColor="#f59e0b" stopOpacity="0.38" />
              <stop offset="100%" stopColor="#f59e0b" stopOpacity="0" />
            </radialGradient>

            <radialGradient id={moonHaloId} cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#93c5fd" stopOpacity="0.75" />
              <stop offset="50%" stopColor="#6366f1" stopOpacity="0.25" />
              <stop offset="100%" stopColor="#6366f1" stopOpacity="0" />
            </radialGradient>

            <linearGradient id={sunCoreId} x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#fef08a" />
              <stop offset="100%" stopColor="#f59e0b" />
            </linearGradient>

            <linearGradient id={beamId} x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#f59e0b" stopOpacity="0.9" />
              <stop offset="60%" stopColor="#fbbf24" stopOpacity="1" />
              <stop offset="100%" stopColor="#fef08a" stopOpacity="1" />
            </linearGradient>

            <linearGradient id={horizonSweepId} x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#f59e0b" stopOpacity="0" />
              <stop offset="40%" stopColor="#fbbf24" stopOpacity="0.95" />
              <stop offset="60%" stopColor="#f59e0b" stopOpacity="0.95" />
              <stop offset="100%" stopColor="#6366f1" stopOpacity="0" />
            </linearGradient>
          </defs>

          <path
            d={`M ${startX} ${horizonY} A ${arcRadiusX} ${arcRadiusY} 0 0 1 ${endX} ${horizonY} Z`}
            fill={`url(#${arcFillId})`}
          />

          <path
            d={`M ${startX} ${horizonY} A ${arcRadiusX} ${arcRadiusY} 0 0 1 ${endX} ${horizonY}`}
            className={`arc-trajectory-line ${isDaylight ? '' : 'is-night'}`}
            fill="none"
          />

          {progress > 0.005 && (
            <path
              d={activeProgressD}
              className="arc-active-progress-line"
              fill="none"
              stroke={`url(#${beamId})`}
              strokeWidth="2.8"
              strokeLinecap="round"
            />
          )}

          <line x1="16" y1={horizonY} x2="344" y2={horizonY} className="arc-horizon-line" />
          <circle cx={startX} cy={horizonY} r="2.5" fill="hsl(var(--muted-foreground))" opacity="0.6" />
          <circle cx={endX} cy={horizonY} r="2.5" fill="hsl(var(--muted-foreground))" opacity="0.6" />

          <AnimatePresence>
            {isSwitchingLocation && (
              <motion.line
                x1="16"
                y1={horizonY}
                x2="344"
                y2={horizonY}
                stroke={`url(#${horizonSweepId})`}
                strokeWidth="3.2"
                initial={{ pathLength: 0, opacity: 0.2 }}
                animate={{ pathLength: [0, 1, 1], opacity: [0.2, 0.95, 0] }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.85, ease: 'easeInOut' }}
              />
            )}
          </AnimatePresence>

          {showNowMarker && (
            <g className="arc-now-group">
              <line x1={nowX} y1="16" x2={nowX} y2={horizonY} className="arc-now-line" />
              <text x={nowX} y="11" textAnchor="middle" className="arc-now-text">
                now
              </text>
            </g>
          )}

          {hoveredPoint && (
            <g className="arc-ghost-anchor pointer-events-none">
              <circle
                cx={sunX}
                cy={sunY}
                r="10.5"
                fill="none"
                stroke="rgba(251, 191, 36, 0.45)"
                strokeWidth="1.5"
                strokeDasharray="2.5 2.5"
              />
              <circle cx={sunX} cy={sunY} r="2" fill="rgba(251, 191, 36, 0.6)" />
            </g>
          )}

          <path
            d={`M ${startX} ${horizonY} A ${arcRadiusX} ${arcRadiusY} 0 0 1 ${endX} ${horizonY}`}
            fill="none"
            stroke="transparent"
            strokeWidth="36"
            className="arc-trajectory-hit"
            onPointerMove={(e) => {
              const coords = getSvgCoords(e);
              setHoveredPoint(computeTrajectoryPoint(coords.x));
            }}
            onPointerLeave={() => setHoveredPoint(null)}
          />

          <motion.g
            className="arc-sun-orb-group cursor-pointer"
            animate={{
              x: activeOrbX,
              y: activeOrbY,
              scale: isOrbExpanded ? 1.36 : 1,
            }}
            transition={{
              x: { type: 'spring', stiffness: 360, damping: 28 },
              y: { type: 'spring', stiffness: 360, damping: 28 },
              scale: { type: 'spring', stiffness: 420, damping: 20 },
            }}
            onPointerEnter={() => setIsOrbHovered(true)}
            onPointerLeave={() => setIsOrbHovered(false)}
          >
            {activeOrbIsDay ? (
              <>
                <motion.circle
                  cx="0"
                  cy="0"
                  fill={`url(#${sunHaloId})`}
                  className={`arc-sun-halo ${isOrbExpanded ? 'is-hovered' : ''}`}
                  animate={{
                    r: isOrbExpanded ? 32 : 22,
                    opacity: isOrbExpanded ? 0.95 : 0.65,
                  }}
                  transition={{ type: 'spring', stiffness: 380, damping: 22 }}
                />
                <motion.circle
                  cx="0"
                  cy="0"
                  fill={`url(#${sunCoreId})`}
                  stroke="#ffffff"
                  className="arc-sun-core"
                  animate={{
                    r: isOrbExpanded ? 12.5 : 10.5,
                    strokeWidth: isOrbExpanded ? 2.8 : 2.2,
                  }}
                  transition={{ type: 'spring', stiffness: 380, damping: 22 }}
                />
                <circle cx="-2.5" cy="-2.5" r="2" fill="#ffffff" opacity="0.85" />
                {isOrbExpanded && !prefersReducedMotion && (
                  <motion.circle
                    cx="0"
                    cy="0"
                    r="16"
                    fill="none"
                    stroke="#fef08a"
                    strokeWidth="1.2"
                    strokeDasharray="3 3"
                    initial={{ opacity: 0, scale: 0.8 }}
                    animate={{ opacity: [0.45, 0.9, 0.45], rotate: 360 }}
                    transition={{ duration: 4, repeat: Infinity, ease: 'linear' }}
                  />
                )}
              </>
            ) : (
              <>
                <motion.circle
                  cx="0"
                  cy="0"
                  fill={`url(#${moonHaloId})`}
                  className="arc-sun-halo"
                  animate={{
                    r: isOrbExpanded ? 26 : 18,
                    opacity: isOrbExpanded ? 0.9 : 0.6,
                  }}
                  transition={{ type: 'spring', stiffness: 380, damping: 22 }}
                />
                <motion.circle
                  cx="0"
                  cy="0"
                  fill="#818cf8"
                  stroke="#ffffff"
                  className="arc-sun-core"
                  animate={{
                    r: isOrbExpanded ? 11 : 9,
                    strokeWidth: isOrbExpanded ? 2.4 : 1.8,
                  }}
                  transition={{ type: 'spring', stiffness: 380, damping: 22 }}
                />
                <circle cx="-2" cy="-2" r="1.5" fill="#ffffff" opacity="0.7" />
              </>
            )}
          </motion.g>

          <AnimatePresence>
            {isOrbExpanded && (
              <motion.g
                key="daylight-solar-tooltip"
                className="arc-tooltip-group pointer-events-none"
                initial={{
                  x: tooltipX,
                  y: tooltipY + (tooltipIsBelow ? -8 : 8),
                  opacity: 0,
                  scale: 0.88,
                }}
                animate={{
                  x: tooltipX,
                  y: tooltipY,
                  opacity: 1,
                  scale: 1,
                }}
                exit={{
                  opacity: 0,
                  scale: 0.88,
                  transition: { duration: 0.15 },
                }}
                transition={{
                  x: { type: 'spring', stiffness: 350, damping: 28 },
                  y: { type: 'spring', stiffness: 350, damping: 28 },
                  scale: { type: 'spring', stiffness: 400, damping: 24 },
                  opacity: { duration: 0.15 },
                }}
              >
                <rect
                  x={-tooltipWidth / 2}
                  y={-14}
                  width={tooltipWidth}
                  height="28"
                  rx="7"
                  fill="rgba(15, 23, 42, 0.95)"
                  stroke="rgba(251, 191, 36, 0.65)"
                  strokeWidth="1.2"
                  filter="drop-shadow(0 4px 12px rgba(0, 0, 0, 0.45))"
                />
                {tooltipIsBelow ? (
                  <polygon
                    points={`${arrowOffsetX - 5},-14 ${arrowOffsetX},-19 ${arrowOffsetX + 5},-14`}
                    fill="rgba(15, 23, 42, 0.95)"
                    stroke="rgba(251, 191, 36, 0.65)"
                    strokeWidth="1.2"
                  />
                ) : (
                  <polygon
                    points={`${arrowOffsetX - 5},14 ${arrowOffsetX},19 ${arrowOffsetX + 5},14`}
                    fill="rgba(15, 23, 42, 0.95)"
                    stroke="rgba(251, 191, 36, 0.65)"
                    strokeWidth="1.2"
                  />
                )}
                <text
                  x="0"
                  y="-2"
                  textAnchor="middle"
                  dominantBaseline="middle"
                  fill="#ffffff"
                  fontFamily="var(--app-font-mono)"
                  fontSize="10.5px"
                  fontWeight="700"
                  letterSpacing="0.02em"
                >
                  {formatClockMinutes(activeOrbMinutes, timeFormat)}
                </text>
                <text
                  x="0"
                  y="8.5"
                  textAnchor="middle"
                  dominantBaseline="middle"
                  fill="rgba(251, 191, 36, 0.92)"
                  fontFamily="var(--app-font-mono)"
                  fontSize="7.5px"
                  fontWeight="500"
                >
                  {tooltipPhaseLabel}
                </text>
              </motion.g>
            )}
          </AnimatePresence>
        </svg>
      </div>

      <div className="sun-slider-wrap">
        <input
          className="sun-slider"
          data-testid="input-daylight-scrubber"
          type="range"
          min={rangeMin}
          max={rangeMax}
          value={selectedMinutes}
          onChange={(event) => handleManualMinutes(Number(event.currentTarget.value))}
          aria-label="Explore daylight by time"
        />
      </div>

      <div className="sun-scrub-row tabular-nums">
        <span>
          {isSwitchingLocation ? (
            <span className="daylight-sync-cue">
              Synced to {locationName || 'location'}
            </span>
          ) : (
            'Drag to explore the day'
          )}
        </span>
        <strong>
          {formatClockMinutes(selectedMinutes, timeFormat)} · {phase}
        </strong>
      </div>

      <div className="daylight-preset-row">
        <button
          type="button"
          className={`daylight-preset-btn whitespace-nowrap ${selectedMinutes === dawnMinutes ? 'active' : ''}`}
          onClick={() => animateToMinutes(dawnMinutes)}
        >
          Dawn
        </button>
        <button
          type="button"
          className={`daylight-preset-btn whitespace-nowrap ${selectedMinutes === sunriseMinutes ? 'active' : ''}`}
          onClick={() => animateToMinutes(sunriseMinutes)}
        >
          Rise
        </button>
        <button
          type="button"
          className={`daylight-preset-btn whitespace-nowrap ${selectedMinutes === solarNoonMinutes ? 'active' : ''}`}
          onClick={() => animateToMinutes(solarNoonMinutes)}
        >
          Noon
        </button>
        <button
          type="button"
          className={`daylight-preset-btn whitespace-nowrap ${selectedMinutes === sunsetMinutes ? 'active' : ''}`}
          onClick={() => animateToMinutes(sunsetMinutes)}
        >
          Set
        </button>
        <button
          type="button"
          className={`daylight-preset-btn whitespace-nowrap ${selectedMinutes === duskMinutes ? 'active' : ''}`}
          onClick={() => animateToMinutes(duskMinutes)}
        >
          Dusk
        </button>
        <button
          type="button"
          className={`daylight-preset-btn whitespace-nowrap ${isViewingLive ? 'active' : ''}`}
          onClick={() => animateToMinutes(currentMinutes)}
          title="Snap back to current live time"
        >
          Live / Now
        </button>
      </div>

      <div className="daylight-telemetry-strip tabular-nums">
        <div className="daylight-telemetry-item">
          <Compass size={12} style={{ color: 'hsl(var(--primary))' }} />
          <span>Altitude:</span>
          <span className="daylight-telemetry-val">
            {solarAltitude > 0 ? `+${solarAltitude}°` : `${solarAltitude}°`}
          </span>
        </div>
        <div className="daylight-telemetry-item">
          <Clock size={12} style={{ color: 'hsl(var(--accent))' }} />
          <span>{remainingText}</span>
        </div>
      </div>

      <div className="sun-times tabular-nums">
        <AnimatePresence mode="wait">
          <motion.div
            key={locationKey || `${sunrise}-${sunset}`}
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.35, ease: 'easeOut' }}
            className="sun-times-inner"
          >
            <div className="sun-time-block">
              <div className="sun-time-label">
                <Sunrise size={15} color="#f59e0b" />
                <span>Rise</span>
              </div>
              <strong>{formatTime(sunrise, undefined, timeFormat)}</strong>
              <span className="sun-time-sub">Dawn {formatClockMinutes(dawnMinutes, timeFormat)}</span>
            </div>

            <div className="sun-time-block right">
              <div className="sun-time-label">
                <span>Set</span>
                <Sunset size={15} color="#ef4444" />
              </div>
              <strong>{formatTime(sunset, undefined, timeFormat)}</strong>
              <span className="sun-time-sub">Dusk {formatClockMinutes(duskMinutes, timeFormat)}</span>
            </div>
          </motion.div>
        </AnimatePresence>
      </div>
    </section>
  );
}
