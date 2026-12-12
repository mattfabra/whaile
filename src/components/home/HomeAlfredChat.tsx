import React from "react";
import { AlfredChatPanel, type AlfredChatSheetMode } from "@/components/alfred/AlfredChatPanel";

export const HomeAlfredChat: React.FC<{
  onSheetModeChange?: (mode: AlfredChatSheetMode) => void;
}> = ({ onSheetModeChange }) => {
  return (
    <AlfredChatPanel
      variant="inline"
      className="home-chat-panel"
      onSheetModeChange={onSheetModeChange}
    />
  );
};
