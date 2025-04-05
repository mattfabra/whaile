
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { ArrowLeft, Gift, Trophy, Rocket, Info } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { useToast } from "@/hooks/use-toast";
import { Separator } from "@/components/ui/separator";
import { Card } from "@/components/ui/card";
import { AlfredHelpSection } from "@/components/education/AlfredHelpSection";
import { TierBenefitsCard } from "@/components/community/TierBenefitsCard";
import { MissionsCard } from "@/components/community/MissionsCard";
import { LeaderboardCard } from "@/components/community/LeaderboardCard";
import { HowItWorksModal } from "@/components/community/HowItWorksModal";
import { leaderboardUsers, currentUser, weeklyMissions, getUserTier, getNextTierInfo } from "@/components/community/data";
import { User, Mission } from "@/components/community/types";

const RewardsCenter = () => {
  const navigate = useNavigate();
  const { toast } = useToast();
  const [missions, setMissions] = useState<Mission[]>(weeklyMissions);
  const [showHowItWorks, setShowHowItWorks] = useState(false);
  const [userProfile, setUserProfile] = useState<User>(currentUser);

  // Get current tier and next tier information
  const currentTier = getUserTier(userProfile.points);
  const nextTierInfo = getNextTierInfo(userProfile.points);

  const handleBack = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    navigate(-1);
  };

  // Mission actions
  const handleClaimReward = (missionId: number) => {
    setMissions(missions.map(mission => {
      if (mission.id === missionId && mission.completed && !mission.claimed) {
        // Award points to user
        setUserProfile({
          ...userProfile,
          points: userProfile.points + mission.points
        });
        
        toast({
          title: "Recompensa coletada!",
          description: `Você recebeu +${mission.points} pontos pela missão "${mission.title}"`,
        });
        
        return {
          ...mission,
          claimed: true
        };
      }
      return mission;
    }));
  };

  return (
    <div className="container mx-auto p-4 pb-20">
      <Button
        variant="ghost"
        onClick={handleBack}
        className="mb-6"
        size="sm"
      >
        <ArrowLeft className="mr-2 h-4 w-4" />
        Voltar
      </Button>

      <main className="max-w-5xl mx-auto">
        <div className="flex items-center justify-between mb-6 flex-wrap gap-3">
          <div>
            <h1 className="text-3xl font-bold">Central de Recompensas</h1>
            <p className="text-muted-foreground">Acompanhe seu progresso, missões e ranking na comunidade.</p>
          </div>
          <Button 
            variant="outline"
            onClick={() => setShowHowItWorks(true)}
            className="flex items-center gap-2"
          >
            <Info className="h-4 w-4" />
            Como Funciona?
          </Button>
        </div>
        
        <Card className="mb-6 p-4 bg-gradient-to-r from-primary/10 to-primary/5 border border-primary/20">
          <div className="flex items-center gap-3">
            <Gift className="h-5 w-5 text-primary" />
            <div>
              <h2 className="font-semibold">Central de Recompensas</h2>
              <p className="text-sm text-muted-foreground">
                Acompanhe suas conquistas e desbloqueie benefícios exclusivos contribuindo com a comunidade.
              </p>
            </div>
          </div>
        </Card>
        
        <div className="grid lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 space-y-6">
            <TierBenefitsCard
              currentTier={currentTier}
              nextTier={nextTierInfo.tier}
              currentPoints={userProfile.points}
              nextTierPoints={nextTierInfo.points}
            />
            
            <MissionsCard 
              missions={missions}
              onClaimReward={handleClaimReward}
            />
          </div>
          
          <div className="space-y-6">
            <Card className="p-4">
              <div className="flex items-center gap-2 mb-4">
                <Trophy className="h-5 w-5 text-amber-500" />
                <h3 className="font-semibold">Comunidade em Destaque</h3>
              </div>
              
              <LeaderboardCard 
                users={leaderboardUsers}
                currentUser={userProfile}
              />
            </Card>
            
            <Card className="p-4">
              <div className="flex items-center gap-2 mb-4">
                <Trophy className="h-5 w-5 text-primary" />
                <h3 className="font-semibold">Seus Pontos</h3>
              </div>
              
              <div className="flex items-center justify-between mb-2">
                <span>Pontuação Total:</span>
                <span className="font-bold">{userProfile.points}</span>
              </div>
              
              <div className="flex items-center justify-between">
                <span>Contribuições:</span>
                <span className="font-bold">{userProfile.contributions}</span>
              </div>
              
              <Separator className="my-4" />
              
              <p className="text-sm text-muted-foreground">
                Continue contribuindo para subir de tier e desbloquear novos benefícios.
              </p>
            </Card>
          </div>
        </div>
      </main>
      
      <HowItWorksModal 
        open={showHowItWorks}
        onOpenChange={setShowHowItWorks}
      />
      
      <AlfredHelpSection />
    </div>
  );
};

export default RewardsCenter;
