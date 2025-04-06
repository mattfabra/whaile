
import React from "react";
import { Card } from "@/components/ui/card";
import { Avatar, AvatarImage, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Trophy } from "lucide-react";
import { User } from "./types";
import { renderTierBadge } from "./utils.tsx";

interface LeaderboardCardProps {
  users: User[];
  currentUser: User;
}

export const LeaderboardCard: React.FC<LeaderboardCardProps> = ({ users, currentUser }) => {
  return (
    <div className="space-y-4">
      {users.slice(0, 5).map((user, index) => (
        <div key={user.id} className="flex items-center gap-3 p-2 rounded hover:bg-muted/50 transition-colors">
          <div className="font-bold text-lg w-6 text-center">{index + 1}</div>
          <Avatar>
            <AvatarImage src={user.avatar} alt={user.name} />
            <AvatarFallback>{user.name.substring(0, 2)}</AvatarFallback>
          </Avatar>
          <div className="flex-1">
            <div className="flex items-center gap-2">
              <h4 className="font-medium">{user.name}</h4>
              {user.tier && renderTierBadge(user.tier, "xs")}
            </div>
          </div>
          <Badge className={user.tier === 'core_whale' ? "bg-gradient-to-r from-amber-400 to-amber-500" : ""}>
            {user.points} pts
          </Badge>
        </div>
      ))}
      
      <div className="mt-4 pt-4 border-t">
        <div className="flex items-center gap-3 p-2 bg-muted/20 rounded">
          <div className="font-bold text-lg w-6 text-center">{currentUser.rank || "?"}</div>
          <Avatar>
            <AvatarFallback>US</AvatarFallback>
          </Avatar>
          <div className="flex-1">
            <div className="flex items-center gap-2">
              <h4 className="font-medium">Você</h4>
              {currentUser.tier && renderTierBadge(currentUser.tier, "xs")}
            </div>
          </div>
          <Badge variant="outline">
            {currentUser.points} pts
          </Badge>
        </div>
      </div>
    </div>
  );
};
