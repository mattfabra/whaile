import { useEffect, useState } from 'react';
import { PushNotifications, Token, PushNotificationSchema, ActionPerformed } from '@capacitor/push-notifications';
import { LocalNotifications } from '@capacitor/local-notifications';
import { useMobile } from '@/contexts/MobileContext';
import { useToast } from '@/components/ui/use-toast';

export const usePushNotifications = () => {
  const [pushToken, setPushToken] = useState<string | null>(null);
  const { isNative } = useMobile();
  const { toast } = useToast();

  useEffect(() => {
    if (!isNative) return;

    const initializePushNotifications = async () => {
      try {
        // Request permission for push notifications
        let permStatus = await PushNotifications.checkPermissions();

        if (permStatus.receive === 'prompt') {
          permStatus = await PushNotifications.requestPermissions();
        }

        if (permStatus.receive !== 'granted') {
          throw new Error('User denied permissions!');
        }

        // Register for push notifications
        await PushNotifications.register();

        // Listen for registration success
        PushNotifications.addListener('registration', (token: Token) => {
          console.log('Push registration success, token: ' + token.value);
          setPushToken(token.value);
        });

        // Listen for registration errors
        PushNotifications.addListener('registrationError', (error: any) => {
          console.error('Error on registration: ' + JSON.stringify(error));
        });

        // Listen for push notifications
        PushNotifications.addListener('pushNotificationReceived', (notification: PushNotificationSchema) => {
          console.log('Push received: ' + JSON.stringify(notification));
          
          // Show local notification
          showLocalNotification(
            notification.title || 'Notification',
            notification.body || 'You have a new notification'
          );
        });

        // Listen for push notification actions
        PushNotifications.addListener('pushNotificationActionPerformed', (notification: ActionPerformed) => {
          console.log('Push action performed: ' + JSON.stringify(notification));
        });

        // Request permission for local notifications
        await LocalNotifications.requestPermissions();

      } catch (error) {
        console.error('Push notification setup failed:', error);
      }
    };

    initializePushNotifications();

    return () => {
      PushNotifications.removeAllListeners();
    };
  }, [isNative]);

  const showLocalNotification = async (title: string, body: string) => {
    try {
      await LocalNotifications.schedule({
        notifications: [
          {
            title,
            body,
            id: Date.now(),
            schedule: { at: new Date(Date.now() + 1000) },
            sound: undefined,
            attachments: undefined,
            actionTypeId: "",
            extra: null
          }
        ]
      });
    } catch (error) {
      console.error('Local notification failed:', error);
    }
  };

  const sendPriceAlert = async (crypto: string, price: number, threshold: number) => {
    const title = `${crypto} Price Alert`;
    const body = `${crypto} has ${price > threshold ? 'exceeded' : 'dropped below'} your threshold of $${threshold}. Current price: $${price}`;
    
    await showLocalNotification(title, body);
    
    toast({
      title,
      description: body,
    });
  };

  const sendPortfolioUpdate = async (change: number) => {
    const title = 'Portfolio Update';
    const body = `Your portfolio has ${change > 0 ? 'gained' : 'lost'} ${Math.abs(change).toFixed(2)}% in the last hour`;
    
    await showLocalNotification(title, body);
  };

  return {
    pushToken,
    showLocalNotification,
    sendPriceAlert,
    sendPortfolioUpdate
  };
};