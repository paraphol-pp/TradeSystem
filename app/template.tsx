'use client';

import { motion } from 'motion/react';

// Re-mounts on every navigation → soft fade-in between pages.
// Opacity only: a transform here would become the containing block for drag overlays / fixed children.
export default function Template({ children }: { children: React.ReactNode }) {
  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.35, ease: 'easeOut' }}>
      {children}
    </motion.div>
  );
}
