import { AnimatePresence, motion } from "motion/react";
import { useEffect, useMemo, useState } from "react";
import { cn } from "@/lib/utils";
import { useLanguage } from "@/contexts/LanguageContext";

interface AITextLoadingProps {
  texts?: string[];
  className?: string;
  interval?: number;
}

export default function AITextLoading({
  texts,
  className,
  interval = 1500,
}: AITextLoadingProps) {
  const { t } = useLanguage();
  const resolvedTexts = useMemo(
    () =>
      texts ?? [
        t("chat.loadingTexts.0"),
        t("chat.loadingTexts.1"),
        t("chat.loadingTexts.2"),
        t("chat.loadingTexts.3"),
        t("chat.loadingTexts.4"),
      ],
    [texts, t],
  );
  const [currentTextIndex, setCurrentTextIndex] = useState(0);

  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentTextIndex((prev) => (prev + 1) % resolvedTexts.length);
    }, interval);
    return () => clearInterval(timer);
  }, [interval, resolvedTexts.length]);

  return (
    <div className="flex items-center py-1">
      <motion.div animate={{ opacity: 1 }} initial={{ opacity: 0 }} transition={{ duration: 0.4 }} className="relative">
        <AnimatePresence mode="wait">
          <motion.div
            key={currentTextIndex}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0, backgroundPosition: ["200% center", "-200% center"] }}
            exit={{ opacity: 0, y: -10 }}
            transition={{
              opacity: { duration: 0.25 },
              y: { duration: 0.25 },
              backgroundPosition: { duration: 2.5, ease: "linear", repeat: Number.POSITIVE_INFINITY },
            }}
            className={cn(
              "flex min-w-max whitespace-nowrap bg-[length:200%_100%] bg-gradient-to-r from-muted-foreground via-foreground to-muted-foreground bg-clip-text text-sm font-medium text-transparent",
              className,
            )}
          >
            {resolvedTexts[currentTextIndex]}
          </motion.div>
        </AnimatePresence>
      </motion.div>
    </div>
  );
}
