import type { ReactNode } from 'react';
import { motion } from 'framer-motion';
import type { Wind } from 'lucide-react';

export const dataGridContainerVariants: any = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: {
      staggerChildren: 0.06,
      delayChildren: 0.08,
    },
  },
};

export const dataCardItemVariants: any = {
  hidden: {
    opacity: 0,
    y: 14,
    scale: 0.97,
  },
  visible: {
    opacity: 1,
    y: 0,
    scale: 1,
    transition: {
      type: 'spring',
      stiffness: 280,
      damping: 24,
      mass: 0.7,
    },
  },
};

export function DataCard({
  icon: Icon,
  label,
  value,
  unit,
  caption,
  variants = dataCardItemVariants,
  children,
}: {
  icon: typeof Wind;
  label: string;
  value: string;
  unit: string;
  caption: string;
  variants?: any;
  children?: ReactNode;
}) {
  return (
    <motion.div
      className={`data-card ${children ? 'has-custom-content' : ''}`}
      data-testid={`card-${label.toLowerCase().replace(/\s+/g, '-')}`}
      variants={variants}
      whileHover={{
        y: -2,
        transition: {
          type: 'spring',
          stiffness: 400,
          damping: 26,
          mass: 0.5,
        },
      }}
      whileTap={{
        scale: 0.99,
        transition: { duration: 0.1 },
      }}
    >
      <div className="data-head">
        <span>{label}</span>
        <motion.div
          whileHover={{
            scale: 1.2,
            rotate:
              label === 'Wind'
                ? 30
                : label === 'UV index'
                ? 90
                : label === 'Precipitation'
                ? -16
                : 20,
            transition: { type: 'spring', stiffness: 450, damping: 15 },
          }}
          style={{ display: 'inline-flex' }}
        >
          <Icon />
        </motion.div>
      </div>
      <div className="data-value tabular-nums">
        {value}
        <span className="data-unit">{unit}</span>
      </div>
      <div className="data-caption">{caption}</div>
      {children}
    </motion.div>
  );
}
