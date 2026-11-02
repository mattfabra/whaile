import * as React from "react";
import {
  Dialog as DesktopDialog,
  DialogClose as DesktopDialogClose,
  DialogContent as DesktopDialogContent,
  DialogDescription as DesktopDialogDescription,
  DialogFooter as DesktopDialogFooter,
  DialogHeader as DesktopDialogHeader,
  DialogTitle as DesktopDialogTitle,
  DialogTrigger as DesktopDialogTrigger,
} from "@/components/ui/dialog";
import {
  Drawer,
  DrawerClose,
  DrawerContent,
  DrawerDescription,
  DrawerFooter,
  DrawerHeader,
  DrawerTitle,
  DrawerTrigger,
} from "@/components/ui/drawer";
import { useIsMobile } from "@/hooks/use-mobile";
import { cn } from "@/lib/utils";

type DialogProps = React.ComponentProps<typeof DesktopDialog>;

const Dialog = ({ children, open, defaultOpen, onOpenChange, modal }: DialogProps) => {
  const isMobile = useIsMobile();

  if (isMobile) {
    return (
      <Drawer open={open} defaultOpen={defaultOpen} onOpenChange={onOpenChange} modal={modal}>
        {children}
      </Drawer>
    );
  }

  return (
    <DesktopDialog open={open} defaultOpen={defaultOpen} onOpenChange={onOpenChange} modal={modal}>
      {children}
    </DesktopDialog>
  );
};

const DialogTrigger = React.forwardRef<
  React.ElementRef<typeof DesktopDialogTrigger>,
  React.ComponentPropsWithoutRef<typeof DesktopDialogTrigger>
>(({ children, ...props }, ref) => {
  const isMobile = useIsMobile();
  if (isMobile) return <DrawerTrigger ref={ref} {...props}>{children}</DrawerTrigger>;
  return <DesktopDialogTrigger ref={ref} {...props}>{children}</DesktopDialogTrigger>;
});
DialogTrigger.displayName = "ResponsiveDialogTrigger";

const DialogClose = React.forwardRef<
  React.ElementRef<typeof DesktopDialogClose>,
  React.ComponentPropsWithoutRef<typeof DesktopDialogClose>
>(({ children, ...props }, ref) => {
  const isMobile = useIsMobile();
  if (isMobile) return <DrawerClose ref={ref} {...props}>{children}</DrawerClose>;
  return <DesktopDialogClose ref={ref} {...props}>{children}</DesktopDialogClose>;
});
DialogClose.displayName = "ResponsiveDialogClose";

const DialogContent = React.forwardRef<
  React.ElementRef<typeof DesktopDialogContent>,
  React.ComponentPropsWithoutRef<typeof DesktopDialogContent>
>(({ className, children, onFocusCapture, style, ...props }, ref) => {
  const isMobile = useIsMobile();

  // Mantém o painel imediatamente acima do teclado, sem transformar o teclado
  // em padding interno (o que comprimia o conteúdo duas vezes no iPhone).
  const [keyboardViewport, setKeyboardViewport] = React.useState({ inset: 0, height: 0 });
  React.useEffect(() => {
    if (!isMobile || typeof window === "undefined" || !window.visualViewport) return;
    const vv = window.visualViewport;
    const update = () => {
      const inset = Math.max(0, window.innerHeight - vv.height - vv.offsetTop);
      setKeyboardViewport({
        inset: Math.round(inset),
        // Espaço livre acima do teclado, descontando a área do notch.
        height: Math.max(0, Math.round(vv.height - 16)),
      });
    };
    update();
    vv.addEventListener("resize", update);
    vv.addEventListener("scroll", update);
    return () => {
      vv.removeEventListener("resize", update);
      vv.removeEventListener("scroll", update);
    };
  }, [isMobile]);

  if (isMobile) {
    return (
      <DrawerContent
        ref={ref}
        className={cn(
          "z-[9999] !w-full !max-w-none max-h-[min(90dvh,calc(100dvh-env(safe-area-inset-top)-0.5rem))] overflow-hidden overscroll-contain pb-[env(safe-area-inset-bottom)] [&>div:last-child]:overscroll-contain rounded-t-[10px] border-border [&>div:last-child]:flex [&>div:last-child]:max-h-[calc(100%-2.5rem)] [&>div:last-child]:flex-col [&>div:last-child]:overflow-y-auto [&>div:last-child]:p-6",
          className,
        )}
        style={{
          ...style,
          bottom: keyboardViewport.inset > 0 ? keyboardViewport.inset : undefined,
          maxHeight:
            keyboardViewport.inset > 0
              ? `min(${keyboardViewport.height}px, calc(${keyboardViewport.height}px - env(safe-area-inset-top) + 8px))`
              : undefined,
        }}
        onFocusCapture={(e) => {
          onFocusCapture?.(e);
          const target = e.target as HTMLElement | null;
          if (!target || !(target instanceof HTMLInputElement || target instanceof HTMLTextAreaElement)) return;
          window.setTimeout(() => {
            if (document.activeElement === target) {
              target.scrollIntoView({ block: "center", behavior: "smooth" });
            }
          }, 320);
        }}
        {...props}
      >
        {children}
      </DrawerContent>
    );
  }
  return <DesktopDialogContent ref={ref} className={className} {...props}>{children}</DesktopDialogContent>;
});
DialogContent.displayName = "ResponsiveDialogContent";

const DialogHeader = ({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) => {
  const isMobile = useIsMobile();
  if (isMobile) return <DrawerHeader className={cn("sticky -top-6 z-10 -mx-6 -mt-6 bg-background px-6 pb-2 pt-6 text-left", className)} {...props} />;
  return <DesktopDialogHeader className={className} {...props} />;
};

const DialogFooter = ({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) => {
  const isMobile = useIsMobile();
  if (isMobile) return <DrawerFooter className={cn("sticky -bottom-6 z-10 -mx-6 -mb-6 mt-0 flex-row gap-2 bg-background px-6 pb-6 pt-3", className)} {...props} />;
  return <DesktopDialogFooter className={className} {...props} />;
};

const DialogTitle = React.forwardRef<
  React.ElementRef<typeof DesktopDialogTitle>,
  React.ComponentPropsWithoutRef<typeof DesktopDialogTitle>
>(({ className, ...props }, ref) => {
  const isMobile = useIsMobile();
  if (isMobile) return <DrawerTitle ref={ref} className={className} {...props} />;
  return <DesktopDialogTitle ref={ref} className={className} {...props} />;
});
DialogTitle.displayName = "ResponsiveDialogTitle";

const DialogDescription = React.forwardRef<
  React.ElementRef<typeof DesktopDialogDescription>,
  React.ComponentPropsWithoutRef<typeof DesktopDialogDescription>
>(({ className, ...props }, ref) => {
  const isMobile = useIsMobile();
  if (isMobile) return <DrawerDescription ref={ref} className={className} {...props} />;
  return <DesktopDialogDescription ref={ref} className={className} {...props} />;
});
DialogDescription.displayName = "ResponsiveDialogDescription";

export {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
};