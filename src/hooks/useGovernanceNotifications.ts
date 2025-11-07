import { useEffect } from 'react';
import { useNotifications } from '@/contexts/NotificationsContext';

export const useGovernanceNotifications = () => {
  const { sendNotification } = useNotifications();

  useEffect(() => {
    // Listen for governance events
    const handleProposalCreated = (event: CustomEvent) => {
      const { proposal } = event.detail;
      sendNotification({
        type: 'governance',
        title: 'New Proposal',
        message: `"${proposal.title}" is now open for voting`,
        action: {
          label: 'Vote Now',
          url: `/governance`,
        },
      });
    };

    const handleProposalVoted = (event: CustomEvent) => {
      const { proposal } = event.detail;
      sendNotification({
        type: 'governance',
        title: 'Vote Recorded',
        message: `Your vote on "${proposal.title}" has been recorded`,
      });
    };

    const handleProposalExecuted = (event: CustomEvent) => {
      const { proposal } = event.detail;
      sendNotification({
        type: 'governance',
        title: 'Proposal Executed',
        message: `"${proposal.title}" has been executed`,
        action: {
          label: 'View Results',
          url: `/governance`,
        },
      });
    };

    window.addEventListener('proposal-created' as any, handleProposalCreated);
    window.addEventListener('proposal-voted' as any, handleProposalVoted);
    window.addEventListener('proposal-executed' as any, handleProposalExecuted);

    return () => {
      window.removeEventListener('proposal-created' as any, handleProposalCreated);
      window.removeEventListener('proposal-voted' as any, handleProposalVoted);
      window.removeEventListener('proposal-executed' as any, handleProposalExecuted);
    };
  }, [sendNotification]);
};
