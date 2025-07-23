import React, { useEffect, useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Wifi, WifiOff, Download, Trash2, RefreshCw } from 'lucide-react';
import { useToast } from '@/components/ui/use-toast';

interface CacheStats {
  totalSize: number;
  itemCount: number;
  lastUpdated: Date;
}

export const ServiceWorkerManager: React.FC = () => {
  const [isOnline, setIsOnline] = useState(navigator.onLine);
  const [swRegistration, setSwRegistration] = useState<ServiceWorkerRegistration | null>(null);
  const [updateAvailable, setUpdateAvailable] = useState(false);
  const [cacheStats, setCacheStats] = useState<CacheStats>({
    totalSize: 0,
    itemCount: 0,
    lastUpdated: new Date()
  });
  const [isUpdating, setIsUpdating] = useState(false);
  const { toast } = useToast();

  useEffect(() => {
    // Register service worker
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.register('/sw.js')
        .then((registration) => {
          setSwRegistration(registration);
          
          // Check for updates
          registration.addEventListener('updatefound', () => {
            setUpdateAvailable(true);
          });
        })
        .catch((error) => {
          console.error('SW registration failed:', error);
        });
    }

    // Listen for online/offline events
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);
    
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    // Simulate cache stats
    setCacheStats({
      totalSize: 15.7, // MB
      itemCount: 234,
      lastUpdated: new Date()
    });

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  const handleUpdateApp = async () => {
    if (!swRegistration) return;

    setIsUpdating(true);
    try {
      // Wait for new service worker to be ready
      if (swRegistration.waiting) {
        swRegistration.waiting.postMessage({ type: 'SKIP_WAITING' });
        window.location.reload();
      }
    } catch (error) {
      console.error('Update failed:', error);
    } finally {
      setIsUpdating(false);
    }
  };

  const handleClearCache = async () => {
    try {
      if ('caches' in window) {
        const cacheNames = await caches.keys();
        await Promise.all(
          cacheNames.map(cacheName => caches.delete(cacheName))
        );
        
        setCacheStats({
          totalSize: 0,
          itemCount: 0,
          lastUpdated: new Date()
        });
        
        toast({
          title: "Cache Cleared",
          description: "Application cache has been cleared successfully",
        });
      }
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to clear cache",
        variant: "destructive"
      });
    }
  };

  const handleForceRefresh = () => {
    window.location.reload();
  };

  const getStorageUsage = () => {
    const maxStorage = 100; // Assume 100MB max
    return (cacheStats.totalSize / maxStorage) * 100;
  };

  return (
    <div className="space-y-6">
      {/* Connection Status */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            {isOnline ? (
              <>
                <Wifi className="h-5 w-5 text-green-500" />
                Online
              </>
            ) : (
              <>
                <WifiOff className="h-5 w-5 text-red-500" />
                Offline
              </>
            )}
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <span>Connection Status</span>
              <Badge variant={isOnline ? "default" : "destructive"}>
                {isOnline ? "Connected" : "Disconnected"}
              </Badge>
            </div>
            
            <div className="flex items-center justify-between">
              <span>Offline Mode</span>
              <Badge variant={swRegistration ? "default" : "secondary"}>
                {swRegistration ? "Available" : "Unavailable"}
              </Badge>
            </div>
            
            {!isOnline && (
              <div className="p-3 bg-yellow-50 border border-yellow-200 rounded-lg">
                <p className="text-sm text-yellow-800">
                  You're currently offline. Some features may be limited, but cached data is still available.
                </p>
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      {/* App Updates */}
      {updateAvailable && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Download className="h-5 w-5 text-blue-500" />
              Update Available
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <p className="text-sm text-muted-foreground">
                A new version of the app is available with performance improvements and bug fixes.
              </p>
              <Button 
                onClick={handleUpdateApp} 
                disabled={isUpdating}
                className="w-full"
              >
                {isUpdating ? (
                  <>
                    <RefreshCw className="h-4 w-4 mr-2 animate-spin" />
                    Updating...
                  </>
                ) : (
                  <>
                    <Download className="h-4 w-4 mr-2" />
                    Update Now
                  </>
                )}
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Cache Management */}
      <Card>
        <CardHeader>
          <CardTitle>Cache Management</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <span>Cache Size</span>
              <span className="font-medium">{cacheStats.totalSize.toFixed(1)} MB</span>
            </div>
            
            <div className="flex items-center justify-between">
              <span>Cached Items</span>
              <span className="font-medium">{cacheStats.itemCount}</span>
            </div>
            
            <div className="flex items-center justify-between">
              <span>Last Updated</span>
              <span className="text-sm text-muted-foreground">
                {cacheStats.lastUpdated.toLocaleString()}
              </span>
            </div>
            
            <div className="space-y-2">
              <div className="flex items-center justify-between text-sm">
                <span>Storage Usage</span>
                <span>{getStorageUsage().toFixed(1)}%</span>
              </div>
              <Progress value={getStorageUsage()} className="h-2" />
            </div>
          </div>
          
          <div className="flex gap-2">
            <Button 
              variant="outline" 
              onClick={handleClearCache}
              className="flex-1"
            >
              <Trash2 className="h-4 w-4 mr-2" />
              Clear Cache
            </Button>
            <Button 
              variant="outline" 
              onClick={handleForceRefresh}
              className="flex-1"
            >
              <RefreshCw className="h-4 w-4 mr-2" />
              Force Refresh
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Performance Tips */}
      <Card>
        <CardHeader>
          <CardTitle>Performance Tips</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-3 text-sm">
            <div className="flex items-start gap-2">
              <div className="w-2 h-2 bg-green-500 rounded-full mt-2 flex-shrink-0" />
              <p>App data is cached for faster loading and offline access</p>
            </div>
            <div className="flex items-start gap-2">
              <div className="w-2 h-2 bg-blue-500 rounded-full mt-2 flex-shrink-0" />
              <p>Clear cache if you experience issues or need to free storage</p>
            </div>
            <div className="flex items-start gap-2">
              <div className="w-2 h-2 bg-purple-500 rounded-full mt-2 flex-shrink-0" />
              <p>Updates are downloaded automatically when available</p>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};