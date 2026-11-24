"use client";
import { motion, useReducedMotion } from "framer-motion";
import type { ReactNode } from "react";
/** Page transition: fade + slight upward slide on every navigation. */
export default function Template({ children }: { children: ReactNode }) {
  const reduce = useReducedMotion();
  return (
    <motion.div initial={reduce ? false : { opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.7, ease: [0.2, 0.8, 0.2, 1] }}>
      {children}
    </motion.div>
  );
}
