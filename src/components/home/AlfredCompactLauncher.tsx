import React, { useState } from "react";
import { Send } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { useLanguage } from "@/contexts/LanguageContext";
import type { MessageKey } from "@/lib/i18n/messages";

const SUGGESTION_CHIPS: Array<{ labelKey: MessageKey; messageKey: MessageKey }> = [
  { labelKey: "chat.chipYield", messageKey: "chat.msgYield" },
  { labelKey: "chat.chipSwapCoins", messageKey: "chat.msgSwapCoins" },
  { labelKey: "chat.chipInvest", messageKey: "chat.msgInvest" },
  { labelKey: "chat.chipStaking", messageKey: "chat.msgStaking" },
  { labelKey: "chat.chipLearnDefi", messageKey: "chat.msgLearnDefi" },
  { labelKey: "chat.chipProducts", messageKey: "chat.msgProducts" },
];

const openAlfred = (message?: string, send = false) => {
  window.dispatchEvent(
    new CustomEvent("alfred:open", { detail: { message, send } })
  );
};

export const AlfredCompactLauncher: React.FC = () => {
  const { t } = useLanguage();
  const [value, setValue] = useState("");

  const handleSubmit = () => {
    const text = value.trim();
    openAlfred(text || undefined, !!text);
    setValue("");
  };

  return (
    <Card className="p-3 mb-4 border-primary/20">
      <div className="flex items-center gap-2">
        <Input
          value={value}
          onChange={(e) => setValue(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              handleSubmit();
            }
          }}
          onFocus={() => openAlfred()}
          placeholder={t("chat.placeholder")}
          className="flex-1 h-9 text-base md:text-sm bg-muted/50 border-border"
        />
        <Button
          size="icon"
          className="h-9 w-9 shrink-0"
          onClick={handleSubmit}
          aria-label={t("chat.openAria")}
        >
          <Send className="h-4 w-4" />
        </Button>
      </div>
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 mt-3">
        {SUGGESTION_CHIPS.map((chip) => (
          <button
            key={chip.labelKey}
            onClick={() => openAlfred(t(chip.messageKey), true)}
            className="w-full h-9 px-3 flex items-center justify-center text-center text-xs leading-tight rounded-full bg-primary/10 text-primary hover:bg-primary/20 transition-colors border border-primary/20"
          >
            {t(chip.labelKey)}
          </button>
        ))}
      </div>
    </Card>
  );
};
