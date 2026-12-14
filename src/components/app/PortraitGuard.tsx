import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { Smartphone } from "lucide-react";
import { useLanguage } from "@/contexts/LanguageContext";

// Use physical screen orientation, not viewport height: opening the keyboard
// must never be mistaken for rotating the phone.
export function PortraitGuard() {
  const { t } = useLanguage();
  const [blocked, setBlocked] = useState(false);

  useEffect(() => {
    const update = () => {
      const phone = window.matchMedia("(any-pointer: coarse)").matches &&
        Math.min(screen.width, screen.height) <= 600;
      const angle = (window as Window & { orientation?: number }).orientation;
      const landscape = screen.orientation?.type?.startsWith("landscape") ||
        (typeof angle === "number" && Math.abs(angle) === 90) ||
        screen.width > screen.height;
      setBlocked(phone && landscape);
      const standalone = window.matchMedia("(display-mode: standalone)").matches;
      const orientation = screen.orientation as ScreenOrientation & {
        lock?: (mode: string) => Promise<void>;
      };
      if (phone && standalone && orientation?.lock) {
        void orientation.lock("portrait").catch(() => { /* Safari uses the guard. */ });
      }
    };
    update();
    window.addEventListener("orientationchange", update);
    window.addEventListener("resize", update);
    screen.orientation?.addEventListener("change", update);
    return () => {
      window.removeEventListener("orientationchange", update);
      window.removeEventListener("resize", update);
      screen.orientation?.removeEventListener("change", update);
    };
  }, []);

  useEffect(() => {
    if (!blocked) return;
    const root = document.getElementById("root");
    const previousOverflow = document.body.style.overflow;
    root?.setAttribute("inert", "");
    document.body.style.overflow = "hidden";
    return () => {
      root?.removeAttribute("inert");
      document.body.style.overflow = previousOverflow;
    };
  }, [blocked]);

  if (!blocked) return null;
  return createPortal(
    <div role="alertdialog" aria-modal="true" aria-labelledby="portrait-title"
      className="portrait-guard fixed inset-0 flex flex-col items-center justify-center gap-4 bg-background px-6 text-center text-foreground">
      <Smartphone className="h-10 w-10 text-primary" aria-hidden="true" />
      <h2 id="portrait-title" className="text-xl font-semibold">{t("portrait.title")}</h2>
      <p className="text-sm text-muted-foreground">{t("portrait.body")}</p>
    </div>,
    document.body,
  );
}