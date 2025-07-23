import React, { createContext, useContext, useEffect, useState } from 'react';
import { Device } from '@capacitor/device';
import { Network } from '@capacitor/network';
import { StatusBar, Style } from '@capacitor/status-bar';
import { Haptics, ImpactStyle } from '@capacitor/haptics';

interface MobileContextType {
  isNative: boolean;
  deviceInfo: any;
  networkStatus: any;
  hapticFeedback: (style?: ImpactStyle) => Promise<void>;
  setStatusBarStyle: (style: Style) => Promise<void>;
}

const MobileContext = createContext<MobileContextType | undefined>(undefined);

export const MobileProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [isNative, setIsNative] = useState(false);
  const [deviceInfo, setDeviceInfo] = useState(null);
  const [networkStatus, setNetworkStatus] = useState(null);

  useEffect(() => {
    const initializeMobile = async () => {
      try {
        // Check if running as native app
        const info = await Device.getInfo();
        setIsNative(info.platform !== 'web');
        setDeviceInfo(info);

        // Get network status
        const status = await Network.getStatus();
        setNetworkStatus(status);

        // Listen for network changes
        Network.addListener('networkStatusChange', (status) => {
          setNetworkStatus(status);
        });

        // Set initial status bar style
        if (info.platform !== 'web') {
          await StatusBar.setStyle({ style: Style.Dark });
        }
      } catch (error) {
        console.log('Mobile features not available:', error);
      }
    };

    initializeMobile();
  }, []);

  const hapticFeedback = async (style: ImpactStyle = ImpactStyle.Medium) => {
    try {
      if (isNative) {
        await Haptics.impact({ style });
      }
    } catch (error) {
      console.log('Haptics not available:', error);
    }
  };

  const setStatusBarStyle = async (style: Style) => {
    try {
      if (isNative) {
        await StatusBar.setStyle({ style });
      }
    } catch (error) {
      console.log('Status bar not available:', error);
    }
  };

  return (
    <MobileContext.Provider value={{
      isNative,
      deviceInfo,
      networkStatus,
      hapticFeedback,
      setStatusBarStyle
    }}>
      {children}
    </MobileContext.Provider>
  );
};

export const useMobile = () => {
  const context = useContext(MobileContext);
  if (!context) {
    throw new Error('useMobile must be used within MobileProvider');
  }
  return context;
};