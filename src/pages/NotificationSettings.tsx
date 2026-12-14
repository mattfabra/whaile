import React, { useState } from 'react';
import { Bell, Mail, Smartphone, Plus, Trash2, TrendingUp } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Switch } from '@/components/liquid-glass/controls/Switch';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Separator } from '@/components/ui/separator';
import { useNotifications } from '@/contexts/NotificationsContext';

export default function NotificationSettings() {
  const {
    preferences,
    updatePreferences,
    requestPushPermission,
    addPriceAlert,
    removePriceAlert,
  } = useNotifications();

  const [newAlert, setNewAlert] = useState({
    token: '',
    condition: 'above' as 'above' | 'below',
    targetPrice: '',
  });

  const handleToggleChannel = (channel: 'push' | 'email' | 'sms', enabled: boolean) => {
    updatePreferences({
      [channel]: {
        ...preferences[channel],
        enabled,
      },
    });

    if (channel === 'push' && enabled) {
      requestPushPermission();
    }
  };

  const handleToggleType = (
    channel: 'push' | 'email' | 'sms',
    type: string,
    enabled: boolean
  ) => {
    const currentTypes = preferences[channel].types;
    const newTypes = enabled
      ? [...currentTypes, type]
      : currentTypes.filter(t => t !== type);

    updatePreferences({
      [channel]: {
        ...preferences[channel],
        types: newTypes,
      },
    });
  };

  const handleAddPriceAlert = () => {
    if (newAlert.token && newAlert.targetPrice) {
      addPriceAlert({
        token: newAlert.token,
        condition: newAlert.condition,
        targetPrice: parseFloat(newAlert.targetPrice),
        enabled: true,
      });
      setNewAlert({ token: '', condition: 'above', targetPrice: '' });
    }
  };

  const notificationTypes = [
    { value: 'price_alert', label: 'Price Alerts', icon: '' },
    { value: 'transaction', label: 'Transactions', icon: '' },
    { value: 'governance', label: 'Governance', icon: '' },
    { value: 'security', label: 'Security', icon: '' },
    { value: 'system', label: 'System Updates', icon: '' },
  ];

  return (
    <div className="container mx-auto py-8 px-4 max-w-4xl lg:max-w-6xl lg:px-6">
      <div className="mb-8">
        <h1 className="text-3xl font-bold mb-2">Notification Settings</h1>
        <p className="text-muted-foreground">
          Manage how you receive alerts and updates
        </p>
      </div>

      <div className="space-y-6">
        {/* Push Notifications */}
        <Card>
          <CardHeader>
            <div className="flex items-center gap-3">
              <Bell className="h-5 w-5" />
              <div>
                <CardTitle>Push Notifications</CardTitle>
                <CardDescription>
                  Receive instant alerts in your browser
                </CardDescription>
              </div>
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center justify-between">
              <Label htmlFor="push-enabled">Enable Push Notifications</Label>
              <Switch
                id="push-enabled"
                checked={preferences.push.enabled}
                onCheckedChange={(checked) => handleToggleChannel('push', checked)}
              />
            </div>

            {preferences.push.enabled && (
              <>
                <Separator />
                <div className="space-y-3">
                  <Label className="text-sm font-medium">Notification Types</Label>
                  {notificationTypes.map(type => (
                    <div key={type.value} className="flex items-center justify-between">
                      <Label htmlFor={`push-${type.value}`} className="flex items-center gap-2">
                        <span>{type.icon}</span>
                        <span>{type.label}</span>
                      </Label>
                      <Switch
                        id={`push-${type.value}`}
                        checked={preferences.push.types.includes(type.value as any)}
                        onCheckedChange={(checked) =>
                          handleToggleType('push', type.value, checked)
                        }
                      />
                    </div>
                  ))}
                </div>
              </>
            )}
          </CardContent>
        </Card>

        {/* Email Notifications */}
        <Card>
          <CardHeader>
            <div className="flex items-center gap-3">
              <Mail className="h-5 w-5" />
              <div>
                <CardTitle>Email Notifications</CardTitle>
                <CardDescription>
                  Receive updates via email
                </CardDescription>
              </div>
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center justify-between">
              <Label htmlFor="email-enabled">Enable Email Notifications</Label>
              <Switch
                id="email-enabled"
                checked={preferences.email.enabled}
                onCheckedChange={(checked) => handleToggleChannel('email', checked)}
              />
            </div>

            {preferences.email.enabled && (
              <>
                <Separator />
                <div className="space-y-3">
                  <Label className="text-sm font-medium">Notification Types</Label>
                  {notificationTypes.map(type => (
                    <div key={type.value} className="flex items-center justify-between">
                      <Label htmlFor={`email-${type.value}`} className="flex items-center gap-2">
                        <span>{type.icon}</span>
                        <span>{type.label}</span>
                      </Label>
                      <Switch
                        id={`email-${type.value}`}
                        checked={preferences.email.types.includes(type.value as any)}
                        onCheckedChange={(checked) =>
                          handleToggleType('email', type.value, checked)
                        }
                      />
                    </div>
                  ))}
                </div>
              </>
            )}
          </CardContent>
        </Card>

        {/* SMS Notifications */}
        <Card>
          <CardHeader>
            <div className="flex items-center gap-3">
              <Smartphone className="h-5 w-5" />
              <div>
                <CardTitle>SMS Notifications</CardTitle>
                <CardDescription>
                  Receive critical alerts via SMS (Coming Soon)
                </CardDescription>
              </div>
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center justify-between">
              <Label htmlFor="sms-enabled">Enable SMS Notifications</Label>
              <Switch
                id="sms-enabled"
                checked={preferences.sms.enabled}
                onCheckedChange={(checked) => handleToggleChannel('sms', checked)}
                disabled
              />
            </div>
          </CardContent>
        </Card>

        {/* Price Alerts */}
        <Card>
          <CardHeader>
            <div className="flex items-center gap-3">
              <TrendingUp className="h-5 w-5" />
              <div>
                <CardTitle>Price Alerts</CardTitle>
                <CardDescription>
                  Get notified when prices reach your target
                </CardDescription>
              </div>
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex gap-2">
              <Input
                placeholder="Token (e.g., BTC)"
                value={newAlert.token}
                onChange={(e) => setNewAlert({ ...newAlert, token: e.target.value.toUpperCase() })}
                className="w-32"
              />
              <Select
                value={newAlert.condition}
                onValueChange={(value: 'above' | 'below') =>
                  setNewAlert({ ...newAlert, condition: value })
                }
              >
                <SelectTrigger className="w-32">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="above">Above</SelectItem>
                  <SelectItem value="below">Below</SelectItem>
                </SelectContent>
              </Select>
              <Input
                type="number"
                placeholder="Price"
                value={newAlert.targetPrice}
                onChange={(e) => setNewAlert({ ...newAlert, targetPrice: e.target.value })}
                className="flex-1"
              />
              <Button onClick={handleAddPriceAlert}>
                <Plus className="h-4 w-4 mr-2" />
                Add Alert
              </Button>
            </div>

            {preferences.priceAlerts.length > 0 && (
              <>
                <Separator />
                <div className="space-y-2">
                  {preferences.priceAlerts.map(alert => (
                    <div
                      key={alert.id}
                      className="flex items-center justify-between p-3 rounded-lg border bg-muted/50"
                    >
                      <div className="flex items-center gap-3">
                        <span className="font-medium">{alert.token}</span>
                        <span className="text-sm text-muted-foreground">
                          {alert.condition} ${alert.targetPrice}
                        </span>
                      </div>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => removePriceAlert(alert.id)}
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  ))}
                </div>
              </>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
