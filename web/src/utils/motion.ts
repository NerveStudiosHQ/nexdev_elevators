// Framer-motion variants that mirror the nexdev_watermark CSS motion system
// 1:1 (nexPanelIn / nexTabIn / nexTabOut / nexFadeIn). Framer is only used
// where React needs exit animations (AnimatePresence); the values are the
// watermark's exactly.
import type { Variants } from 'framer-motion';

// nexTabIn curve: cubic-bezier(0.22, 1, 0.36, 1)
export const EASE = [0.22, 1, 0.36, 1] as const;

// nexPanelIn: 0.18s ease-out, opacity 0 / scale .98 / y 8 → identity.
export const panelIn: Variants = {
  hidden: { opacity: 0, scale: 0.98, y: 8 },
  show: { opacity: 1, scale: 1, y: 0, transition: { duration: 0.18, ease: 'easeOut' } },
  exit: { opacity: 0, scale: 0.98, y: 8, transition: { duration: 0.14, ease: 'easeIn' } },
};

// nexTabIn / nexTabOut: content slides in from below (0.28s), leaves up (0.14s).
export const tabSwap: Variants = {
  hidden: { opacity: 0, y: 14 },
  show: { opacity: 1, y: 0, transition: { duration: 0.28, ease: EASE } },
  exit: { opacity: 0, y: -10, transition: { duration: 0.14, ease: 'easeIn' } },
};

// nexFadeIn: 0.14s ease-out.
export const fadeIn: Variants = {
  hidden: { opacity: 0 },
  show: { opacity: 1, transition: { duration: 0.14, ease: 'easeOut' } },
  exit: { opacity: 0, transition: { duration: 0.14, ease: 'easeIn' } },
};

// Toast: fade + slight rise (toolbar-in spec: 0.18s ease-out, 8px travel).
export const toastIn: Variants = {
  hidden: { opacity: 0, y: 8 },
  show: { opacity: 1, y: 0, transition: { duration: 0.18, ease: 'easeOut' } },
  exit: { opacity: 0, y: 8, transition: { duration: 0.14, ease: 'easeIn' } },
};
