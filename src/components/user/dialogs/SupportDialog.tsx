
import React from "react";
import { 
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { 
  HelpCircle,
  FileText,
  LifeBuoy,
  MessageCircle,
} from "lucide-react";
import { ProfileOption } from "../profile/ProfileOption";
import { useToast } from "@/hooks/use-toast";

export const SupportDialog: React.FC = () => {
  const { toast } = useToast();

  const openFAQs = () => {
    toast({
      title: "FAQs & Help",
      description: "Opening help center and tutorials",
    });
    // Implement navigation to FAQs page
  };

  const openSupportTicket = () => {
    toast({
      title: "Support Ticket",
      description: "Opening support ticket form",
    });
    // Implement support ticket form
  };

  const openAIChat = () => {
    toast({
      title: "AI Assistant",
      description: "Opening AI chat helper",
    });
    // Trigger AI chat
  };

  return (
    <Dialog>
      <DialogTrigger asChild>
        <div>
          <ProfileOption 
            icon={<HelpCircle className="h-5 w-5" />}
            label="Support"
          />
        </div>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Support Options</DialogTitle>
        </DialogHeader>
        <div className="space-y-4 py-4">
          <Button 
            variant="outline" 
            className="w-full flex justify-start items-center gap-3"
            onClick={openFAQs}
          >
            <FileText className="h-5 w-5" />
            <div className="text-left">
              <p className="font-medium">FAQs & Tutorials</p>
              <p className="text-xs text-muted-foreground">Browse the knowledge base</p>
            </div>
          </Button>
          <Button 
            variant="outline" 
            className="w-full flex justify-start items-center gap-3"
            onClick={openSupportTicket}
          >
            <LifeBuoy className="h-5 w-5" />
            <div className="text-left">
              <p className="font-medium">Open Support Ticket</p>
              <p className="text-xs text-muted-foreground">Get help from our team</p>
            </div>
          </Button>
          <Button 
            variant="outline" 
            className="w-full flex justify-start items-center gap-3"
            onClick={openAIChat}
          >
            <MessageCircle className="h-5 w-5" />
            <div className="text-left">
              <p className="font-medium">Chat with AI Assistant</p>
              <p className="text-xs text-muted-foreground">Get instant answers</p>
            </div>
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
};
