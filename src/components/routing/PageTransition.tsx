import React from "react";
import { motion } from "motion/react";

/**
 * Transição de página no mesmo estilo do card expansível:
 * a nova página "abre" a partir de uma leve escala com desfoque.
 */
export const PageTransition: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <motion.div
    // Sem filtro em initial/animate: um filter (mesmo blur(0px)) persistente no
    // wrapper vira containing-block e faz elementos `fixed` (chat no rodapé,
    // header) rolarem junto com a página. O desfoque fica só na saída.
    initial={{ opacity: 0, scale: 0.97 }}
    animate={{ opacity: 1, scale: 1 }}
    exit={{ opacity: 0, scale: 0.98, filter: "blur(4px)" }}
    transition={{ type: "spring", bounce: 0.15, duration: 0.45 }}
    className="origin-center"
  >
    {children}
  </motion.div>
);
