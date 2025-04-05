import React from "react";
import { Card } from "@/components/ui/card";
import { Avatar, AvatarImage, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Trophy, TrendingUp, TrendingDown, Minus } from "lucide-react";
import { User } from "./types";
import { getTierBadge, renderTierBadge } from "./utils";

interface LeaderboardCardProps {
  users: User[];
  currentUser: User;
}

export const LeaderboardCard: React.FC<LeaderboardCardProps> = ({ users, currentUser }) => {
  const getRankingChange = (movement: number | undefined) => {
    if (!movement) return <Minus className="h-3 w-3 text-muted-foreground" />;
    if (movement > 0) return <TrendingUp className="h-3 w-3 text-green-500" />;
    if (movement < 0) return <TrendingDown className="h-3 w-3 text-red-500" />;
    return <Minus className="h-3 w-3 text-muted-foreground" />;
  };

  const getMovementText = (movement: number | undefined) => {
    if (!movement) return "";
    if (movement > 0) return `+${movement}`;
    return movement.toString();
  };
  
  return (
    <Card className="p-4">
      <h3 className="font-semibold mb-4 flex items-center gap-2">
        <Trophy className="h-5 w-5 text-amber-500" />
        Top Contribuidores
      </h3>
      
      <div className="space-y-4">
        {users.map((user, index) => (
          <div key={user.id} className="flex items-center gap-3">
            <div className="font-bold text-lg w-6 text-center">{index + 1}</div>
            <Avatar>
              <AvatarImage src={user.avatar} alt={user.name} />
              <AvatarFallback>{user.name.substring(0, 2)}</AvatarFallback>
            </Avatar>
            <div className="flex-1">
              <div className="flex items-center gap-2">
                <h4 className="font-medium">{user.name}</h4>
                {user.tier && (
                  <Badge variant="outline" className={`text-xs px-1 py-0 h-5 ${getTierBadge(user.tier).className}`}>
                    {getTierBadge(user.tier).label}
                  </Badge>
                )}
              </div>
              <p className="text-xs text-muted-foreground">{user.contributions} contribuições</p>
            </div>
            <div className="flex items-center gap-1">
              <Badge className={user.tier === 'core_whale' ? "bg-gradient-to-r from-amber-400 to-amber-500" : ""}>
                {user.points} pts
              </Badge>
              {user.rankingChange !== undefined && (
                <div className="flex items-center ml-1" title={`${Math.abs(user.rankingChange)} posição(ões) ${user.rankingChange > 0 ? 'acima' : 'abaixo'}`}>
                  {getRankingChange(user.rankingChange)}
                  <span className={`text-xs ml-0.5 ${user.rankingChange > 0 ? 'text-green-500' : user.rankingChange < 0 ? 'text-red-500' : 'text-muted-foreground'}`}>
                    {getMovementText(user.rankingChange)}
                  </span>
                </div>
              )}
            </div>
          </div>
        ))}
      </div>
      
      <div className="mt-6 pt-4 border-t">
        <h4 className="font-medium mb-3">Sua Posição</h4>
        <div className="flex items-center gap-3">
          <div className="font-bold text-lg w-6 text-center">{currentUser.rank || "?"}</div>
          <Avatar>
            <AvatarFallback>US</AvatarFallback>
          </Avatar>
          <div className="flex-1">
            <div className="flex items-center gap-2">
              <h4 className="font-medium">Você</h4>
              {currentUser.tier && (
                <Badge variant="outline" className={`text-xs px-1 py-0 h-5 ${getTierBadge(currentUser.tier).className}`}>
                  {getTierBadge(currentUser.tier).label}
                </Badge>
              )}
            </div>
            <p className="text-xs text-muted-foreground">{currentUser.contributions} contribuições</p>
          </div>
          <Badge variant="outline">
            {currentUser.points} pts
          </Badge>
        </div>
      </div>
    </Card>
  );
};
