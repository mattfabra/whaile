import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { toast } from '@/hooks/use-toast';

export type NotificationType = 
  | 'price_alert' 
  | 'transaction' 
  | 'governance' 
  | 'security' 
  | 'system';

export type NotificationChannel = 'push' | 'email' | 'sms' | 'in_app';

export interface Notification {
  id: string;
  type: NotificationType;
  title: string;
  message: string;
  timestamp: Date;
  read: boolean;
  action?: {
    label: string;
    url: string;
  };
}

export interface PriceAlert {
  id: string;
  token: string;
  condition: 'above' | 'below';
  targetPrice: number;
  enabled: boolean;
}

export interface NotificationPreferences {
  push: {
    enabled: boolean;
    types: NotificationType[];
  };
  email: {
    enabled: boolean;
    types: NotificationType[];
  };
  sms: {
    enabled: boolean;
    types: NotificationType[];
  };
  priceAlerts: PriceAlert[];
}

interface NotificationsContextType {
  notifications: Notification[];
  unreadCount: number;
  preferences: NotificationPreferences;
  markAsRead: (id: string) => void;
  markAllAsRead: () => void;
  clearNotification: (id: string) => void;
  clearAllNotifications: () => void;
  updatePreferences: (prefs: Partial<NotificationPreferences>) => Promise<void>;
  requestPushPermission: () => Promise<boolean>;
  addPriceAlert: (alert: Omit<PriceAlert, 'id'>) => Promise<void>;
  removePriceAlert: (id: string) => Promise<void>;
  sendNotification: (notification: Omit<Notification, 'id' | 'timestamp' | 'read'>) => void;
}

const NotificationsContext = createContext<NotificationsContextType | undefined>(undefined);

const defaultPreferences: NotificationPreferences = {
  push: {
    enabled: false,
    types: ['price_alert', 'transaction', 'governance', 'security'],
  },
  email: {
    enabled: false,
    types: ['governance', 'security'],
  },
  sms: {
    enabled: false,
    types: ['security'],
  },
  priceAlerts: [],
};

export const NotificationsProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [preferences, setPreferences] = useState<NotificationPreferences>(defaultPreferences);
  const [unreadCount, setUnreadCount] = useState(0);

  // Load notifications from localStorage
  useEffect(() => {
    const stored = localStorage.getItem('whaile-notifications');
    if (stored) {
      const parsed = JSON.parse(stored);
      setNotifications(parsed.map((n: any) => ({
        ...n,
        timestamp: new Date(n.timestamp)
      })));
    }

    const storedPrefs = localStorage.getItem('whaile-notification-preferences');
    if (storedPrefs) {
      setPreferences(JSON.parse(storedPrefs));
    }
  }, []);

  // Save notifications to localStorage
  useEffect(() => {
    localStorage.setItem('whaile-notifications', JSON.stringify(notifications));
    setUnreadCount(notifications.filter(n => !n.read).length);
  }, [notifications]);

  // Save preferences to localStorage
  useEffect(() => {
    localStorage.setItem('whaile-notification-preferences', JSON.stringify(preferences));
  }, [preferences]);

  // Request push notification permission
  const requestPushPermission = useCallback(async (): Promise<boolean> => {
    if (!('Notification' in window)) {
      toast({
        title: "Not Supported",
        description: "Push notifications are not supported in this browser",
        variant: "destructive",
      });
      return false;
    }

    const permission = await Notification.requestPermission();
    if (permission === 'granted') {
      toast({
        title: "Enabled",
        description: "Push notifications enabled successfully",
      });
      return true;
    }
    return false;
  }, []);

  // Send notification through various channels
  const sendNotification = useCallback((notification: Omit<Notification, 'id' | 'timestamp' | 'read'>) => {
    const newNotification: Notification = {
      ...notification,
      id: `notif-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
      timestamp: new Date(),
      read: false,
    };

    setNotifications(prev => [newNotification, ...prev].slice(0, 100));

    // Show in-app toast
    toast({
      title: newNotification.title,
      description: newNotification.message,
    });

    // Show browser push notification if enabled
    if (preferences.push.enabled && 
        preferences.push.types.includes(notification.type) &&
        Notification.permission === 'granted') {
      new Notification(newNotification.title, {
        body: newNotification.message,
        icon: '/pwa-192x192.png',
        badge: '/pwa-192x192.png',
      });
    }

    // Send email if enabled (would be handled by edge function)
    if (preferences.email.enabled && 
        preferences.email.types.includes(notification.type)) {
      // Call edge function to send email
      console.log('Would send email notification:', newNotification);
    }
  }, [preferences]);

  const markAsRead = useCallback((id: string) => {
    setNotifications(prev =>
      prev.map(n => n.id === id ? { ...n, read: true } : n)
    );
  }, []);

  const markAllAsRead = useCallback(() => {
    setNotifications(prev =>
      prev.map(n => ({ ...n, read: true }))
    );
  }, []);

  const clearNotification = useCallback((id: string) => {
    setNotifications(prev => prev.filter(n => n.id !== id));
  }, []);

  const clearAllNotifications = useCallback(() => {
    setNotifications([]);
  }, []);

  const updatePreferences = useCallback(async (prefs: Partial<NotificationPreferences>) => {
    setPreferences(prev => ({ ...prev, ...prefs }));
    toast({
      title: "Preferences Updated",
      description: "Your notification preferences have been saved",
    });
  }, []);

  const addPriceAlert = useCallback(async (alert: Omit<PriceAlert, 'id'>) => {
    const newAlert: PriceAlert = {
      ...alert,
      id: `alert-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
    };
    
    setPreferences(prev => ({
      ...prev,
      priceAlerts: [...prev.priceAlerts, newAlert],
    }));

    toast({
      title: "Alert Created",
      description: `Price alert for ${alert.token} has been created`,
    });
  }, []);

  const removePriceAlert = useCallback(async (id: string) => {
    setPreferences(prev => ({
      ...prev,
      priceAlerts: prev.priceAlerts.filter(a => a.id !== id),
    }));

    toast({
      title: "Alert Removed",
      description: "Price alert has been removed",
    });
  }, []);

  // Monitor price alerts
  useEffect(() => {
    const checkPriceAlerts = () => {
      // This would integrate with actual price data
      preferences.priceAlerts.forEach(alert => {
        if (!alert.enabled) return;
        
        // Example: Check if price condition is met
        // In real implementation, this would fetch actual prices
        const mockCurrentPrice = Math.random() * 100;
        const conditionMet = alert.condition === 'above' 
          ? mockCurrentPrice > alert.targetPrice
          : mockCurrentPrice < alert.targetPrice;

        if (conditionMet) {
          sendNotification({
            type: 'price_alert',
            title: `Price Alert: ${alert.token}`,
            message: `${alert.token} is now ${alert.condition} $${alert.targetPrice}`,
            action: {
              label: 'View Chart',
              url: `/crypto/${alert.token.toLowerCase()}`,
            },
          });
          // Disable alert after triggering
          removePriceAlert(alert.id);
        }
      });
    };

    if (!preferences.priceAlerts.some((a) => a.enabled)) return;

    const interval = setInterval(() => {
      if (typeof document !== 'undefined' && document.hidden) return;
      checkPriceAlerts();
    }, 60000); // Check every minute
    return () => clearInterval(interval);
  }, [preferences.priceAlerts, sendNotification, removePriceAlert]);

  return (
    <NotificationsContext.Provider
      value={{
        notifications,
        unreadCount,
        preferences,
        markAsRead,
        markAllAsRead,
        clearNotification,
        clearAllNotifications,
        updatePreferences,
        requestPushPermission,
        addPriceAlert,
        removePriceAlert,
        sendNotification,
      }}
    >
      {children}
    </NotificationsContext.Provider>
  );
};

export const useNotifications = () => {
  const context = useContext(NotificationsContext);
  if (context === undefined) {
    throw new Error('useNotifications must be used within a NotificationsProvider');
  }
  return context;
};
