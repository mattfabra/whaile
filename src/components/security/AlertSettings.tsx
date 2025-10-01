import { useState, useEffect } from "react";
import { Card } from "@/components/ui/card";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Separator } from "@/components/ui/separator";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { toast } from "sonner";
import { Bell, Mail, Smartphone, Save } from "lucide-react";

interface AlertPreferences {
  email_alerts: boolean;
  push_notifications: boolean;
  alert_on_login: boolean;
  alert_on_large_transaction: boolean;
  alert_on_suspicious_activity: boolean;
  alert_on_failed_login: boolean;
  alert_on_kyc_update: boolean;
  large_transaction_threshold: number;
  failed_login_threshold: number;
}

const DEFAULT_PREFERENCES: AlertPreferences = {
  email_alerts: true,
  push_notifications: true,
  alert_on_login: true,
  alert_on_large_transaction: true,
  alert_on_suspicious_activity: true,
  alert_on_failed_login: true,
  alert_on_kyc_update: true,
  large_transaction_threshold: 5000,
  failed_login_threshold: 3,
};

export const AlertSettings = () => {
  const { user, profile } = useAuth();
  const [preferences, setPreferences] = useState<AlertPreferences>(DEFAULT_PREFERENCES);
  const [isSaving, setIsSaving] = useState(false);
  const [hasChanges, setHasChanges] = useState(false);

  useEffect(() => {
    if (profile?.preferences) {
      const savedPrefs = profile.preferences as any;
      setPreferences({
        ...DEFAULT_PREFERENCES,
        ...savedPrefs.alerts,
      });
    }
  }, [profile]);

  const handleToggle = (key: keyof AlertPreferences) => {
    setPreferences(prev => ({
      ...prev,
      [key]: !prev[key]
    }));
    setHasChanges(true);
  };

  const handleThresholdChange = (key: keyof AlertPreferences, value: string) => {
    const numValue = parseInt(value) || 0;
    setPreferences(prev => ({
      ...prev,
      [key]: numValue
    }));
    setHasChanges(true);
  };

  const savePreferences = async () => {
    if (!user) return;

    setIsSaving(true);
    try {
      const currentPrefs = (profile?.preferences as any) || {};
      
      const { error } = await supabase
        .from('profiles')
        .update({
          preferences: {
            ...currentPrefs,
            alerts: preferences
          },
          updated_at: new Date().toISOString()
        })
        .eq('user_id', user.id);

      if (error) throw error;

      toast.success('Alert preferences saved successfully');
      setHasChanges(false);
    } catch (error) {
      console.error('Error saving preferences:', error);
      toast.error('Failed to save preferences');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <Card className="p-6">
        <div className="flex items-center gap-3 mb-6">
          <Bell className="h-6 w-6 text-primary" />
          <div>
            <h3 className="text-lg font-semibold">Alert Preferences</h3>
            <p className="text-sm text-muted-foreground">
              Configure how and when you want to be notified
            </p>
          </div>
        </div>

        <div className="space-y-6">
          {/* Notification Channels */}
          <div>
            <h4 className="text-sm font-semibold mb-4">Notification Channels</h4>
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <Mail className="h-4 w-4 text-muted-foreground" />
                  <Label htmlFor="email-alerts" className="cursor-pointer">
                    Email Notifications
                  </Label>
                </div>
                <Switch
                  id="email-alerts"
                  checked={preferences.email_alerts}
                  onCheckedChange={() => handleToggle('email_alerts')}
                />
              </div>

              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <Smartphone className="h-4 w-4 text-muted-foreground" />
                  <Label htmlFor="push-notifications" className="cursor-pointer">
                    Push Notifications
                  </Label>
                </div>
                <Switch
                  id="push-notifications"
                  checked={preferences.push_notifications}
                  onCheckedChange={() => handleToggle('push_notifications')}
                />
              </div>
            </div>
          </div>

          <Separator />

          {/* Alert Types */}
          <div>
            <h4 className="text-sm font-semibold mb-4">Alert Types</h4>
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <Label htmlFor="alert-login" className="cursor-pointer">
                  New login detected
                </Label>
                <Switch
                  id="alert-login"
                  checked={preferences.alert_on_login}
                  onCheckedChange={() => handleToggle('alert_on_login')}
                />
              </div>

              <div className="flex items-center justify-between">
                <Label htmlFor="alert-suspicious" className="cursor-pointer">
                  Suspicious activity detected
                </Label>
                <Switch
                  id="alert-suspicious"
                  checked={preferences.alert_on_suspicious_activity}
                  onCheckedChange={() => handleToggle('alert_on_suspicious_activity')}
                />
              </div>

              <div className="flex items-center justify-between">
                <Label htmlFor="alert-failed-login" className="cursor-pointer">
                  Failed login attempts
                </Label>
                <Switch
                  id="alert-failed-login"
                  checked={preferences.alert_on_failed_login}
                  onCheckedChange={() => handleToggle('alert_on_failed_login')}
                />
              </div>

              <div className="flex items-center justify-between">
                <Label htmlFor="alert-large-transaction" className="cursor-pointer">
                  Large transactions
                </Label>
                <Switch
                  id="alert-large-transaction"
                  checked={preferences.alert_on_large_transaction}
                  onCheckedChange={() => handleToggle('alert_on_large_transaction')}
                />
              </div>

              <div className="flex items-center justify-between">
                <Label htmlFor="alert-kyc" className="cursor-pointer">
                  KYC status changes
                </Label>
                <Switch
                  id="alert-kyc"
                  checked={preferences.alert_on_kyc_update}
                  onCheckedChange={() => handleToggle('alert_on_kyc_update')}
                />
              </div>
            </div>
          </div>

          <Separator />

          {/* Thresholds */}
          <div>
            <h4 className="text-sm font-semibold mb-4">Alert Thresholds</h4>
            <div className="space-y-4">
              <div>
                <Label htmlFor="transaction-threshold">
                  Large Transaction Amount (USD)
                </Label>
                <Input
                  id="transaction-threshold"
                  type="number"
                  min="0"
                  step="100"
                  value={preferences.large_transaction_threshold}
                  onChange={(e) => handleThresholdChange('large_transaction_threshold', e.target.value)}
                  className="mt-2"
                />
                <p className="text-xs text-muted-foreground mt-1">
                  Alert when transaction exceeds this amount
                </p>
              </div>

              <div>
                <Label htmlFor="failed-login-threshold">
                  Failed Login Attempts
                </Label>
                <Input
                  id="failed-login-threshold"
                  type="number"
                  min="1"
                  max="10"
                  value={preferences.failed_login_threshold}
                  onChange={(e) => handleThresholdChange('failed_login_threshold', e.target.value)}
                  className="mt-2"
                />
                <p className="text-xs text-muted-foreground mt-1">
                  Alert after this many failed attempts
                </p>
              </div>
            </div>
          </div>

          <Separator />

          {/* Save Button */}
          <div className="flex justify-end">
            <Button
              onClick={savePreferences}
              disabled={!hasChanges || isSaving}
            >
              {isSaving ? (
                <>
                  <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                  Saving...
                </>
              ) : (
                <>
                  <Save className="h-4 w-4 mr-2" />
                  Save Preferences
                </>
              )}
            </Button>
          </div>
        </div>
      </Card>
    </div>
  );
};
