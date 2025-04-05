
import React from "react";
import { Button } from "@/components/ui/button";
import { ChevronRight } from "lucide-react";

interface ProfileOptionProps {
  icon: React.ReactNode;
  label: string;
  onClick?: () => void;
  color?: string;
  endIcon?: React.ReactNode;
  border?: boolean;
}

export const ProfileOption: React.FC<ProfileOptionProps> = ({ 
  icon, 
  label, 
  onClick, 
  color = "text-primary",
  endIcon,
  border = false
}) => (
  <Button 
    variant="ghost" 
    className={`w-full justify-between py-6 px-3 h-auto group ${border ? 'border-t border-border/50' : ''}`}
    onClick={onClick}
  >
    <div className="flex items-center gap-3">
      <div className={`${color} flex-shrink-0`}>{icon}</div>
      <span>{label}</span>
    </div>
    {endIcon || <ChevronRight className="h-4 w-4 text-muted-foreground opacity-0 group-hover:opacity-100 transition-opacity" />}
  </Button>
);
