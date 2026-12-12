import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Switch } from '@/components/liquid-glass/controls/Switch';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Bell, AlertTriangle, TrendingUp, Shield, Zap, Plus, Trash2 } from 'lucide-react';
import { SmartAlerts, SmartAlert, AlertRule } from '@/services/notifications/smartAlerts';
import { useWallet } from '@/contexts/WalletContext';

export const SmartNotifications = () => {
  const { assets } = useWallet();
  const [alerts, setAlerts] = useState<SmartAlert[]>([]);
  const [rules, setRules] = useState<AlertRule[]>([]);
  const [showCreateRule, setShowCreateRule] = useState(false);
  const [newRule, setNewRule] = useState({
    name: '',
    type: 'price' as const,
    asset: '',
    operator: 'above' as const,
    value: 0
  });

  useEffect(() => {
    const portfolioChange = -2.5; // This would come from portfolio calculations
    const generatedAlerts = SmartAlerts.generateAlerts(assets, portfolioChange);
    setAlerts(generatedAlerts);
    setRules(SmartAlerts.getAlertRules());
  }, [assets]);

  const handleMarkAsRead = (alertId: string) => {
    SmartAlerts.markAsRead(alertId);
    setAlerts(SmartAlerts.getAllAlerts());
  };

  const handleMarkAllAsRead = () => {
    SmartAlerts.markAllAsRead();
    setAlerts(SmartAlerts.getAllAlerts());
  };

  const handleCreateRule = () => {
    if (newRule.name && newRule.value) {
      SmartAlerts.createAlertRule({
        name: newRule.name,
        type: newRule.type,
        conditions: {
          asset: newRule.asset || undefined,
          operator: newRule.operator,
          value: newRule.value
        },
        isActive: true
      });
      
      setRules(SmartAlerts.getAlertRules());
      setNewRule({ name: '', type: 'price', asset: '', operator: 'above', value: 0 });
      setShowCreateRule(false);
    }
  };

  const handleToggleRule = (ruleId: string) => {
    const rule = rules.find(r => r.id === ruleId);
    if (rule) {
      SmartAlerts.updateAlertRule(ruleId, { isActive: !rule.isActive });
      setRules(SmartAlerts.getAlertRules());
    }
  };

  const handleDeleteRule = (ruleId: string) => {
    SmartAlerts.deleteAlertRule(ruleId);
    setRules(SmartAlerts.getAlertRules());
  };

  const getAlertIcon = (type: SmartAlert['type']) => {
    switch (type) {
      case 'price': return <TrendingUp className="h-4 w-4" />;
      case 'portfolio': return <Shield className="h-4 w-4" />;
      case 'liquidation': return <AlertTriangle className="h-4 w-4" />;
      case 'opportunity': return <Zap className="h-4 w-4" />;
      default: return <Bell className="h-4 w-4" />;
    }
  };

  const getSeverityColor = (severity: SmartAlert['severity']) => {
    switch (severity) {
      case 'critical': return 'destructive';
      case 'high': return 'destructive';
      case 'medium': return 'outline';
      case 'low': return 'secondary';
      default: return 'outline';
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Bell className="h-6 w-6 text-primary" />
          <h2 className="text-2xl font-bold">Smart Notifications</h2>
          {alerts.filter(a => !a.isRead).length > 0 && (
            <Badge variant="destructive">{alerts.filter(a => !a.isRead).length}</Badge>
          )}
        </div>
        {alerts.filter(a => !a.isRead).length > 0 && (
          <Button variant="outline" onClick={handleMarkAllAsRead}>
            Mark All as Read
          </Button>
        )}
      </div>

      {/* Active Alerts */}
      <Card>
        <CardHeader>
          <CardTitle>Recent Alerts</CardTitle>
        </CardHeader>
        <CardContent>
          {alerts.length === 0 ? (
            <p className="text-center text-muted-foreground py-4">No recent alerts</p>
          ) : (
            <div className="space-y-3">
              {alerts.slice(0, 10).map((alert) => (
                <div
                  key={alert.id}
                  className={`p-4 rounded-lg border ${
                    alert.isRead ? 'bg-muted/50' : 'bg-background'
                  } ${alert.severity === 'critical' ? 'border-destructive' : ''}`}
                >
                  <div className="flex items-start justify-between">
                    <div className="flex items-start gap-3">
                      <div className={`p-2 rounded-full ${
                        alert.severity === 'critical' ? 'bg-destructive/10 text-destructive' :
                        alert.severity === 'high' ? 'bg-destructive/10 text-destructive' :
                        alert.severity === 'medium' ? 'bg-warning/10 text-warning' :
                        'bg-primary/10 text-primary'
                      }`}>
                        {getAlertIcon(alert.type)}
                      </div>
                      <div className="flex-1">
                        <div className="flex items-center gap-2 mb-1">
                          <h4 className="font-semibold">{alert.title}</h4>
                          <Badge variant={getSeverityColor(alert.severity)}>
                            {alert.severity}
                          </Badge>
                          {alert.asset && (
                            <Badge variant="outline">{alert.asset}</Badge>
                          )}
                        </div>
                        <p className="text-sm text-muted-foreground mb-2">{alert.message}</p>
                        <p className="text-xs text-muted-foreground">
                          {alert.timestamp.toLocaleString()}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      {alert.actionable && alert.actionUrl && (
                        <Button variant="outline" size="sm">
                          Take Action
                        </Button>
                      )}
                      {!alert.isRead && (
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleMarkAsRead(alert.id)}
                        >
                          Mark Read
                        </Button>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Alert Rules */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle>Alert Rules</CardTitle>
            <Button onClick={() => setShowCreateRule(!showCreateRule)}>
              <Plus className="h-4 w-4 mr-2" />
              Create Rule
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          {showCreateRule && (
            <div className="p-4 bg-muted rounded-lg mb-4">
              <h4 className="font-semibold mb-3">Create New Alert Rule</h4>
              <div className="grid grid-cols-2 md:grid-cols-5 gap-3 mb-3">
                <Input
                  placeholder="Rule name"
                  value={newRule.name}
                  onChange={(e) => setNewRule(prev => ({ ...prev, name: e.target.value }))}
                />
                <Select
                  value={newRule.type}
                  onValueChange={(value) => setNewRule(prev => ({ ...prev, type: value as any }))}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="price">Price Alert</SelectItem>
                    <SelectItem value="portfolio">Portfolio Alert</SelectItem>
                    <SelectItem value="defi">DeFi Alert</SelectItem>
                  </SelectContent>
                </Select>
                {newRule.type === 'price' && (
                  <Select
                    value={newRule.asset}
                    onValueChange={(value) => setNewRule(prev => ({ ...prev, asset: value }))}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select asset" />
                    </SelectTrigger>
                    <SelectContent>
                      {assets.map(asset => (
                        <SelectItem key={asset.symbol} value={asset.symbol}>
                          {asset.symbol}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                )}
                <Select
                  value={newRule.operator}
                  onValueChange={(value) => setNewRule(prev => ({ ...prev, operator: value as any }))}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="above">Above</SelectItem>
                    <SelectItem value="below">Below</SelectItem>
                    <SelectItem value="change_percent">Change %</SelectItem>
                  </SelectContent>
                </Select>
                <Input
                  placeholder="Value"
                  type="number"
                  value={newRule.value || ''}
                  onChange={(e) => setNewRule(prev => ({ ...prev, value: parseFloat(e.target.value) || 0 }))}
                />
              </div>
              <div className="flex gap-2">
                <Button onClick={handleCreateRule}>Create Rule</Button>
                <Button variant="outline" onClick={() => setShowCreateRule(false)}>
                  Cancel
                </Button>
              </div>
            </div>
          )}

          <div className="space-y-3">
            {rules.map((rule) => (
              <div key={rule.id} className="flex items-center justify-between p-3 bg-muted rounded-lg">
                <div className="flex items-center gap-3">
                  <Switch
                    checked={rule.isActive}
                    onCheckedChange={() => handleToggleRule(rule.id)}
                  />
                  <div>
                    <p className="font-medium">{rule.name}</p>
                    <p className="text-sm text-muted-foreground">
                      {rule.conditions.asset || 'Portfolio'} {rule.conditions.operator} {rule.conditions.value}
                      {rule.conditions.operator === 'change_percent' ? '%' : ''}
                    </p>
                  </div>
                  <Badge variant="outline">{rule.type}</Badge>
                </div>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => handleDeleteRule(rule.id)}
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
};