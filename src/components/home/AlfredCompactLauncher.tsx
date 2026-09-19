import React, { useState } from "react";
import { Send } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";

const SUGGESTION_CHIPS = [
  { label: "Meu rendimento", message: "Como está meu rendimento?" },
  { label: "Trocar moedas", message: "Quero trocar moedas" },
  { label: "Quero investir", message: "Quero investir" },
  { label: "Fazer staking", message: "Quero fazer staking" },
  { label: "Aprender sobre DeFi", message: "Me explica de forma bem curta e simples, como se eu fosse iniciante, o que é DeFi, staking e como dá pra ganhar rendimentos com cripto" },
  { label: "Produtos Whaile", message: "Me explica de forma bem curta e simples quais são os produtos da Whaile" },

];

const openAlfred = (message?: string, send = false) => {
  window.dispatchEvent(
    new CustomEvent("alfred:open", { detail: { message, send } })
  );
};

export const AlfredCompactLauncher: React.FC = () => {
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
          placeholder="Fale com a Whaile..."
          className="flex-1 h-9 text-base md:text-sm bg-muted/50 border-border"
        />
        <Button
          size="icon"
          className="h-9 w-9 shrink-0"
          onClick={handleSubmit}
          aria-label="Abrir a Whaile"
        >
          <Send className="h-4 w-4" />
        </Button>
      </div>
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 mt-3">
        {SUGGESTION_CHIPS.map((chip) => (
          <button
            key={chip.label}
            onClick={() => openAlfred(chip.message, true)}
            className="w-full h-9 px-3 flex items-center justify-center text-center text-xs leading-tight rounded-full bg-primary/10 text-primary hover:bg-primary/20 transition-colors border border-primary/20"
          >
            {chip.label}
          </button>
        ))}
      </div>
    </Card>
  );
};
