import React, { useState } from "react";
import { 
  Sheet, 
  SheetContent, 
  SheetTrigger,
} from "@/components/ui/sheet";
import { 
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import { Switch } from "@/components/ui/switch";
import { X, Palette, Eye, EyeOff, Shield, Fingerprint, Lock } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { useUserProfile } from "./hooks/useUserProfile";
import { themeColors, availableEmojis } from "./types";
import { TwoFactorManagement } from "@/components/auth/TwoFactorManagement";

export const UserProfileSheet: React.FC = () => {
  const { user } = useAuth();
  const { 
    userData,
    nameInput, setNameInput,
    bioInput, setBioInput,
    handleNameSubmit,
    handleBioSubmit,
    handleEmojiSelect,
    handleColorChange,
    handleVisibilityToggle,
    handleTwoFAToggle,
    handleBiometricsToggle,
    handlePinToggle,
    disconnect
  } = useUserProfile();

  const [showEmojiPicker, setShowEmojiPicker] = useState(false);
  const [editingName, setEditingName] = useState(false);
  const [editingBio, setEditingBio] = useState(false);
  const [show2FADialog, setShow2FADialog] = useState(false);

  const handleSaveName = async () => {
    await handleNameSubmit();
    setEditingName(false);
  };

  const handleSaveBio = async () => {
    await handleBioSubmit();
    setEditingBio(false);
  };

  return (
    <Sheet>
      <SheetTrigger asChild>
        <button className="flex flex-col items-center cursor-pointer hover:opacity-80 transition-opacity">
          <Avatar className="h-10 w-10 border-2 border-primary/30">
            <AvatarFallback className="text-lg bg-primary/10">
              {userData.emoji}
            </AvatarFallback>
          </Avatar>
          <span className="text-xs font-medium mt-1">{userData.name}</span>
        </button>
      </SheetTrigger>

      <SheetContent side="right" className="w-[85vw] sm:max-w-md overflow-y-auto">
        <div className="space-y-6 py-4">
          {/* Header with Avatar */}
          <div className="text-center space-y-3">
            <button 
              onClick={() => setShowEmojiPicker(!showEmojiPicker)}
              className="mx-auto block"
            >
              <Avatar className="h-20 w-20 border-2 border-primary/30 cursor-pointer hover:border-primary transition-colors">
                <AvatarFallback className="text-4xl bg-primary/10">
                  {userData.emoji}
                </AvatarFallback>
              </Avatar>
            </button>
            
            {showEmojiPicker && (
              <div className="grid grid-cols-5 gap-2 p-4 bg-secondary/50 rounded-lg">
                {availableEmojis.map(emoji => (
                  <Button 
                    key={emoji} 
                    variant="ghost" 
                    className="h-12 text-2xl hover:bg-primary/20"
                    onClick={() => {
                      handleEmojiSelect(emoji);
                      setShowEmojiPicker(false);
                    }}
                  >
                    {emoji}
                  </Button>
                ))}
              </div>
            )}

            <p className="text-xs text-muted-foreground">
              {user ? "Carteira Conectada" : "Carteira Desconectada"}
            </p>
          </div>

          <Separator />

          {/* Display Name */}
          <div className="space-y-2">
            <Label htmlFor="name">Nome de Exibição</Label>
            {editingName ? (
              <div className="flex gap-2">
                <Input
                  id="name"
                  value={nameInput}
                  onChange={(e) => setNameInput(e.target.value)}
                  placeholder="Seu nome"
                  autoFocus
                />
                <Button size="sm" onClick={handleSaveName}>Salvar</Button>
                <Button size="sm" variant="ghost" onClick={() => {
                  setEditingName(false);
                  setNameInput(userData.name);
                }}>
                  Cancelar
                </Button>
              </div>
            ) : (
              <div className="flex justify-between items-center p-3 bg-secondary/50 rounded-lg">
                <span className="font-medium">{userData.name}</span>
                <Button size="sm" variant="ghost" onClick={() => setEditingName(true)}>
                  Editar
                </Button>
              </div>
            )}
          </div>

          {/* Bio */}
          <div className="space-y-2">
            <Label htmlFor="bio">Bio</Label>
            {editingBio ? (
              <div className="space-y-2">
                <Input
                  id="bio"
                  value={bioInput}
                  onChange={(e) => setBioInput(e.target.value)}
                  placeholder="Conte sobre você..."
                  autoFocus
                />
                <div className="flex gap-2">
                  <Button size="sm" onClick={handleSaveBio}>Salvar</Button>
                  <Button size="sm" variant="ghost" onClick={() => {
                    setEditingBio(false);
                    setBioInput(userData.bio);
                  }}>
                    Cancelar
                  </Button>
                </div>
              </div>
            ) : (
              <div className="space-y-2">
                <div className="p-3 bg-secondary/50 rounded-lg min-h-[60px]">
                  <p className="text-sm">
                    {userData.bio || "Nenhuma bio ainda. Adicione uma!"}
                  </p>
                </div>
                <Button size="sm" variant="outline" onClick={() => setEditingBio(true)}>
                  {userData.bio ? "Editar Bio" : "Adicionar Bio"}
                </Button>
              </div>
            )}
          </div>

          <Separator />

          {/* Theme Colors */}
          <div className="space-y-3">
            <div className="flex items-center gap-2">
              <Palette className="h-4 w-4" />
              <Label>Cor do Tema</Label>
            </div>
            <div className="grid grid-cols-5 gap-2">
              {themeColors.map((themeColor) => (
                <button
                  key={themeColor.name}
                  onClick={() => handleColorChange(themeColor.color)}
                  className={`h-14 rounded-md border-2 transition-all hover:scale-105 ${
                    userData.customThemeColor === themeColor.color && userData.theme === 'custom'
                      ? 'border-primary scale-105'
                      : 'border-transparent'
                  }`}
                  style={{ backgroundColor: themeColor.color }}
                  title={themeColor.name}
                />
              ))}
            </div>
          </div>

          <Separator />

          {/* Security Settings */}
          <div className="space-y-3">
            <div className="flex items-center gap-2">
              <Shield className="h-4 w-4" />
              <Label>Segurança</Label>
            </div>
            
            <div className="flex justify-between items-center p-3 bg-secondary/50 rounded-lg">
              <div className="flex items-center gap-2">
                <Lock className="h-4 w-4" />
                <div>
                  <p className="text-sm font-medium">Autenticação de 2 Fatores</p>
                  <p className="text-xs text-muted-foreground">
                    {userData.use2FA ? "Ativado" : "Desativado"}
                  </p>
                </div>
              </div>
              <Button 
                size="sm" 
                variant="outline"
                onClick={() => setShow2FADialog(true)}
              >
                Gerenciar
              </Button>
            </div>

            <div className="flex justify-between items-center p-3 bg-secondary/50 rounded-lg">
              <div className="flex items-center gap-2">
                <Fingerprint className="h-4 w-4" />
                <div>
                  <p className="text-sm font-medium">Biometria</p>
                  <p className="text-xs text-muted-foreground">
                    {userData.useBiometrics ? "Ativado" : "Desativado"}
                  </p>
                </div>
              </div>
              <Switch 
                checked={userData.useBiometrics || false}
                onCheckedChange={handleBiometricsToggle}
              />
            </div>

            <div className="flex justify-between items-center p-3 bg-secondary/50 rounded-lg">
              <div className="flex items-center gap-2">
                <Lock className="h-4 w-4" />
                <div>
                  <p className="text-sm font-medium">PIN de Segurança</p>
                  <p className="text-xs text-muted-foreground">
                    {userData.usePin ? "Ativado" : "Desativado"}
                  </p>
                </div>
              </div>
              <Switch 
                checked={userData.usePin || false}
                onCheckedChange={handlePinToggle}
              />
            </div>
          </div>

          <Separator />

          {/* Visibility */}
          <div className="space-y-3">
            <Label>Privacidade</Label>
            
            <div className="flex justify-between items-center p-3 bg-secondary/50 rounded-lg">
              <div className="flex items-center gap-2">
                {userData.visibility?.profile ? <Eye className="h-4 w-4" /> : <EyeOff className="h-4 w-4" />}
                <div>
                  <p className="text-sm font-medium">Perfil Público</p>
                  <p className="text-xs text-muted-foreground">
                    {userData.visibility?.profile ? "Visível" : "Oculto"}
                  </p>
                </div>
              </div>
              <Button 
                size="sm" 
                variant="outline"
                onClick={() => handleVisibilityToggle('profile')}
              >
                {userData.visibility?.profile ? "Ocultar" : "Mostrar"}
              </Button>
            </div>

            <div className="flex justify-between items-center p-3 bg-secondary/50 rounded-lg">
              <div className="flex items-center gap-2">
                {userData.visibility?.activity ? <Eye className="h-4 w-4" /> : <EyeOff className="h-4 w-4" />}
                <div>
                  <p className="text-sm font-medium">Atividade</p>
                  <p className="text-xs text-muted-foreground">
                    {userData.visibility?.activity ? "Visível" : "Oculto"}
                  </p>
                </div>
              </div>
              <Button 
                size="sm" 
                variant="outline"
                onClick={() => handleVisibilityToggle('activity')}
              >
                {userData.visibility?.activity ? "Ocultar" : "Mostrar"}
              </Button>
            </div>
          </div>

          {user && (
            <>
              <Separator />
              <Button 
                variant="destructive" 
                className="w-full"
                onClick={disconnect}
              >
                <X className="h-4 w-4 mr-2" />
                Desconectar Carteira
              </Button>
            </>
          )}
        </div>
      </SheetContent>

      {/* 2FA Management Dialog */}
      <Dialog open={show2FADialog} onOpenChange={setShow2FADialog}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Gerenciar Autenticação de 2 Fatores</DialogTitle>
          </DialogHeader>
          <TwoFactorManagement />
        </DialogContent>
      </Dialog>
    </Sheet>
  );
};
