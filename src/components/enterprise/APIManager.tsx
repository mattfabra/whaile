import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Switch } from '@/components/ui/switch';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Code, Key, Activity, Shield, Copy, Eye, EyeOff } from 'lucide-react';
import { useToast } from '@/components/ui/use-toast';

interface APIKey {
  id: string;
  name: string;
  key: string;
  permissions: string[];
  lastUsed: Date;
  isActive: boolean;
  requestCount: number;
  rateLimit: number;
}

interface APIEndpoint {
  method: 'GET' | 'POST' | 'PUT' | 'DELETE';
  path: string;
  description: string;
  requiredPermissions: string[];
}

export const APIManager: React.FC = () => {
  const [apiKeys, setApiKeys] = useState<APIKey[]>([
    {
      id: '1',
      name: 'Trading Bot',
      key: 'wk_live_abc123def456ghi789',
      permissions: ['portfolio:read', 'trading:execute', 'analytics:read'],
      lastUsed: new Date(Date.now() - 3600000),
      isActive: true,
      requestCount: 1234,
      rateLimit: 1000
    },
    {
      id: '2',
      name: 'Portfolio Tracker',
      key: 'wk_live_xyz789uvw456rst123',
      permissions: ['portfolio:read', 'analytics:read'],
      lastUsed: new Date(Date.now() - 86400000),
      isActive: true,
      requestCount: 567,
      rateLimit: 500
    }
  ]);

  const [endpoints] = useState<APIEndpoint[]>([
    {
      method: 'GET',
      path: '/api/portfolio',
      description: 'Get portfolio data',
      requiredPermissions: ['portfolio:read']
    },
    {
      method: 'POST',
      path: '/api/trade',
      description: 'Execute a trade',
      requiredPermissions: ['trading:execute']
    },
    {
      method: 'GET',
      path: '/api/analytics',
      description: 'Get analytics data',
      requiredPermissions: ['analytics:read']
    },
    {
      method: 'GET',
      path: '/api/prices',
      description: 'Get current prices',
      requiredPermissions: ['market:read']
    }
  ]);

  const [newKeyName, setNewKeyName] = useState('');
  const [selectedPermissions, setSelectedPermissions] = useState<string[]>([]);
  const [showKeys, setShowKeys] = useState<Record<string, boolean>>({});
  const { toast } = useToast();

  const availablePermissions = [
    'portfolio:read',
    'portfolio:write',
    'trading:execute',
    'analytics:read',
    'market:read',
    'user:read'
  ];

  const handleCreateAPIKey = () => {
    if (!newKeyName || selectedPermissions.length === 0) return;

    const newKey: APIKey = {
      id: Date.now().toString(),
      name: newKeyName,
      key: `wk_live_${Math.random().toString(36).substr(2, 20)}`,
      permissions: selectedPermissions,
      lastUsed: new Date(),
      isActive: true,
      requestCount: 0,
      rateLimit: 1000
    };

    setApiKeys([...apiKeys, newKey]);
    setNewKeyName('');
    setSelectedPermissions([]);

    toast({
      title: "API Key Created",
      description: `Created new API key: ${newKey.name}`,
    });
  };

  const toggleKeyVisibility = (keyId: string) => {
    setShowKeys(prev => ({
      ...prev,
      [keyId]: !prev[keyId]
    }));
  };

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    toast({
      title: "Copied",
      description: "API key copied to clipboard",
    });
  };

  const toggleKeyStatus = (keyId: string) => {
    setApiKeys(keys =>
      keys.map(key =>
        key.id === keyId ? { ...key, isActive: !key.isActive } : key
      )
    );
  };

  const getMethodColor = (method: string) => {
    switch (method) {
      case 'GET': return 'bg-green-500';
      case 'POST': return 'bg-blue-500';
      case 'PUT': return 'bg-yellow-500';
      case 'DELETE': return 'bg-red-500';
      default: return 'bg-gray-500';
    }
  };

  const maskKey = (key: string) => {
    return key.substring(0, 8) + '...' + key.substring(key.length - 4);
  };

  return (
    <div className="space-y-6">
      <Tabs defaultValue="keys" className="w-full">
        <TabsList className="grid w-full grid-cols-3">
          <TabsTrigger value="keys">API Keys</TabsTrigger>
          <TabsTrigger value="endpoints">Endpoints</TabsTrigger>
          <TabsTrigger value="docs">Documentation</TabsTrigger>
        </TabsList>

        {/* API Keys Tab */}
        <TabsContent value="keys" className="space-y-6">
          {/* Create New Key */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Key className="h-5 w-5" />
                Create New API Key
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <Label htmlFor="key-name">Key Name</Label>
                <Input
                  id="key-name"
                  placeholder="e.g., Trading Bot, Portfolio App"
                  value={newKeyName}
                  onChange={(e) => setNewKeyName(e.target.value)}
                />
              </div>
              
              <div>
                <Label>Permissions</Label>
                <div className="grid grid-cols-2 md:grid-cols-3 gap-3 mt-2">
                  {availablePermissions.map((permission) => (
                    <div key={permission} className="flex items-center space-x-2">
                      <Switch
                        id={permission}
                        checked={selectedPermissions.includes(permission)}
                        onCheckedChange={(checked) => {
                          if (checked) {
                            setSelectedPermissions([...selectedPermissions, permission]);
                          } else {
                            setSelectedPermissions(selectedPermissions.filter(p => p !== permission));
                          }
                        }}
                      />
                      <Label htmlFor={permission} className="text-sm">{permission}</Label>
                    </div>
                  ))}
                </div>
              </div>
              
              <Button onClick={handleCreateAPIKey} className="w-full">
                Create API Key
              </Button>
            </CardContent>
          </Card>

          {/* Existing Keys */}
          <div className="space-y-4">
            {apiKeys.map((apiKey) => (
              <Card key={apiKey.id}>
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <CardTitle className="text-lg">{apiKey.name}</CardTitle>
                    <div className="flex items-center gap-2">
                      <Badge variant={apiKey.isActive ? "default" : "secondary"}>
                        {apiKey.isActive ? "Active" : "Disabled"}
                      </Badge>
                      <Switch
                        checked={apiKey.isActive}
                        onCheckedChange={() => toggleKeyStatus(apiKey.id)}
                      />
                    </div>
                  </div>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="flex items-center gap-2">
                    <code className="flex-1 p-2 bg-muted rounded text-sm font-mono">
                      {showKeys[apiKey.id] ? apiKey.key : maskKey(apiKey.key)}
                    </code>
                    <Button
                      variant="outline"
                      size="icon"
                      onClick={() => toggleKeyVisibility(apiKey.id)}
                    >
                      {showKeys[apiKey.id] ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </Button>
                    <Button
                      variant="outline"
                      size="icon"
                      onClick={() => copyToClipboard(apiKey.key)}
                    >
                      <Copy className="h-4 w-4" />
                    </Button>
                  </div>
                  
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm">
                    <div>
                      <div className="text-muted-foreground">Last Used</div>
                      <div className="font-medium">{apiKey.lastUsed.toLocaleDateString()}</div>
                    </div>
                    <div>
                      <div className="text-muted-foreground">Requests</div>
                      <div className="font-medium">{apiKey.requestCount.toLocaleString()}</div>
                    </div>
                    <div>
                      <div className="text-muted-foreground">Rate Limit</div>
                      <div className="font-medium">{apiKey.rateLimit}/hour</div>
                    </div>
                  </div>
                  
                  <div>
                    <div className="text-sm text-muted-foreground mb-2">Permissions</div>
                    <div className="flex flex-wrap gap-1">
                      {apiKey.permissions.map((permission) => (
                        <Badge key={permission} variant="outline" className="text-xs">
                          {permission}
                        </Badge>
                      ))}
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </TabsContent>

        {/* Endpoints Tab */}
        <TabsContent value="endpoints" className="space-y-4">
          {endpoints.map((endpoint, index) => (
            <Card key={index}>
              <CardContent className="p-4">
                <div className="flex items-center gap-3">
                  <Badge className={`${getMethodColor(endpoint.method)} text-white`}>
                    {endpoint.method}
                  </Badge>
                  <code className="flex-1 text-sm font-mono">{endpoint.path}</code>
                </div>
                <p className="text-sm text-muted-foreground mt-2">{endpoint.description}</p>
                <div className="flex flex-wrap gap-1 mt-2">
                  {endpoint.requiredPermissions.map((permission) => (
                    <Badge key={permission} variant="outline" className="text-xs">
                      <Shield className="h-3 w-3 mr-1" />
                      {permission}
                    </Badge>
                  ))}
                </div>
              </CardContent>
            </Card>
          ))}
        </TabsContent>

        {/* Documentation Tab */}
        <TabsContent value="docs" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Code className="h-5 w-5" />
                API Documentation
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-3">
                <h3 className="text-lg font-medium">Authentication</h3>
                <p className="text-sm text-muted-foreground">
                  Include your API key in the Authorization header:
                </p>
                <code className="block p-3 bg-muted rounded text-sm">
                  Authorization: Bearer wk_live_your_api_key_here
                </code>
              </div>
              
              <div className="space-y-3">
                <h3 className="text-lg font-medium">Base URL</h3>
                <code className="block p-3 bg-muted rounded text-sm">
                  https://api.whaile-crypto.com/v1
                </code>
              </div>
              
              <div className="space-y-3">
                <h3 className="text-lg font-medium">Example Request</h3>
                <pre className="block p-3 bg-muted rounded text-sm overflow-x-auto">
{`curl -X GET "https://api.whaile-crypto.com/v1/portfolio" \\
  -H "Authorization: Bearer wk_live_your_api_key_here" \\
  -H "Content-Type: application/json"`}
                </pre>
              </div>
              
              <div className="space-y-3">
                <h3 className="text-lg font-medium">Rate Limits</h3>
                <p className="text-sm text-muted-foreground">
                  API requests are limited based on your plan:
                </p>
                <ul className="text-sm text-muted-foreground space-y-1 ml-4">
                  <li>• Free: 100 requests/hour</li>
                  <li>• Pro: 1,000 requests/hour</li>
                  <li>• Enterprise: 10,000 requests/hour</li>
                </ul>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
};
