import { useState, useEffect } from "react";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { 
  Search, 
  Download, 
  Filter, 
  AlertCircle,
  CheckCircle,
  Info,
  XCircle
} from "lucide-react";
import { format } from "date-fns";
import { toast } from "sonner";

interface ActivityLog {
  id: string;
  event_name: string;
  event_data: any;
  ip_address: string | null;
  created_at: string;
  session_id: string | null;
}

export const ActivityLogs = () => {
  const { user } = useAuth();
  const [logs, setLogs] = useState<ActivityLog[]>([]);
  const [filteredLogs, setFilteredLogs] = useState<ActivityLog[]>([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [eventFilter, setEventFilter] = useState("all");
  const [dateFilter, setDateFilter] = useState("7days");
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    if (user) {
      fetchLogs();
    }
  }, [user, dateFilter]);

  useEffect(() => {
    filterLogs();
  }, [logs, searchTerm, eventFilter]);

  const fetchLogs = async () => {
    if (!user) return;

    setIsLoading(true);
    try {
      const daysAgo = dateFilter === "7days" ? 7 : dateFilter === "30days" ? 30 : 90;
      const startDate = new Date();
      startDate.setDate(startDate.getDate() - daysAgo);

      const { data, error } = await supabase
        .from('analytics')
        .select('*')
        .eq('user_id', user.id)
        .gte('created_at', startDate.toISOString())
        .order('created_at', { ascending: false })
        .limit(100);

      if (error) throw error;

      setLogs((data as any) || []);
    } catch (error) {
      console.error('Error fetching logs:', error);
      toast.error('Failed to load activity logs');
    } finally {
      setIsLoading(false);
    }
  };

  const filterLogs = () => {
    let filtered = logs;

    // Filter by event type
    if (eventFilter !== "all") {
      filtered = filtered.filter(log => log.event_name.includes(eventFilter));
    }

    // Filter by search term
    if (searchTerm) {
      filtered = filtered.filter(log => 
        log.event_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        JSON.stringify(log.event_data).toLowerCase().includes(searchTerm.toLowerCase()) ||
        log.ip_address?.includes(searchTerm)
      );
    }

    setFilteredLogs(filtered);
  };

  const exportLogs = () => {
    const csvContent = [
      ['Timestamp', 'Event', 'Details', 'IP Address', 'Session ID'].join(','),
      ...filteredLogs.map(log => [
        format(new Date(log.created_at), 'yyyy-MM-dd HH:mm:ss'),
        log.event_name,
        JSON.stringify(log.event_data).replace(/,/g, ';'),
        log.ip_address || 'N/A',
        log.session_id || 'N/A'
      ].join(','))
    ].join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `activity-logs-${format(new Date(), 'yyyy-MM-dd')}.csv`;
    a.click();
    window.URL.revokeObjectURL(url);

    toast.success('Logs exported successfully');
  };

  const getEventIcon = (eventName: string) => {
    if (eventName.includes('failed') || eventName.includes('error')) {
      return <XCircle className="h-4 w-4 text-red-500" />;
    }
    if (eventName.includes('suspicious') || eventName.includes('alert')) {
      return <AlertCircle className="h-4 w-4 text-orange-500" />;
    }
    if (eventName.includes('success') || eventName.includes('verified')) {
      return <CheckCircle className="h-4 w-4 text-green-500" />;
    }
    return <Info className="h-4 w-4 text-blue-500" />;
  };

  const getEventBadge = (eventName: string) => {
    if (eventName.includes('transaction')) {
      return <Badge variant="default">Transaction</Badge>;
    }
    if (eventName.includes('login') || eventName.includes('auth')) {
      return <Badge variant="secondary">Auth</Badge>;
    }
    if (eventName.includes('security') || eventName.includes('suspicious')) {
      return <Badge variant="destructive">Security</Badge>;
    }
    return <Badge variant="outline">System</Badge>;
  };

  return (
    <div className="space-y-6">
      {/* Filters and Search */}
      <Card className="p-6">
        <div className="flex flex-col md:flex-row gap-4">
          <div className="flex-1">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search logs..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10"
              />
            </div>
          </div>
          
          <Select value={eventFilter} onValueChange={setEventFilter}>
            <SelectTrigger className="w-full md:w-48">
              <Filter className="h-4 w-4 mr-2" />
              <SelectValue placeholder="Filter by event" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Events</SelectItem>
              <SelectItem value="transaction">Transactions</SelectItem>
              <SelectItem value="login">Authentication</SelectItem>
              <SelectItem value="security">Security</SelectItem>
              <SelectItem value="suspicious">Suspicious</SelectItem>
            </SelectContent>
          </Select>

          <Select value={dateFilter} onValueChange={setDateFilter}>
            <SelectTrigger className="w-full md:w-48">
              <SelectValue placeholder="Time range" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="7days">Last 7 days</SelectItem>
              <SelectItem value="30days">Last 30 days</SelectItem>
              <SelectItem value="90days">Last 90 days</SelectItem>
            </SelectContent>
          </Select>

          <Button onClick={exportLogs} variant="outline">
            <Download className="h-4 w-4 mr-2" />
            Export
          </Button>
        </div>

        <div className="mt-4 flex items-center justify-between text-sm text-muted-foreground">
          <span>
            Showing {filteredLogs.length} of {logs.length} logs
          </span>
          {searchTerm && (
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setSearchTerm("")}
            >
              Clear search
            </Button>
          )}
        </div>
      </Card>

      {/* Logs Table */}
      <Card className="p-6">
        {isLoading ? (
          <div className="flex items-center justify-center py-8">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
          </div>
        ) : filteredLogs.length === 0 ? (
          <div className="text-center py-8 text-muted-foreground">
            <Info className="h-8 w-8 mx-auto mb-2 opacity-50" />
            <p>No activity logs found</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="w-12"></TableHead>
                  <TableHead>Event</TableHead>
                  <TableHead>Type</TableHead>
                  <TableHead>Details</TableHead>
                  <TableHead>IP Address</TableHead>
                  <TableHead>Timestamp</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredLogs.map((log) => (
                  <TableRow key={log.id}>
                    <TableCell>{getEventIcon(log.event_name)}</TableCell>
                    <TableCell className="font-medium">
                      {log.event_name.replace(/_/g, ' ')}
                    </TableCell>
                    <TableCell>{getEventBadge(log.event_name)}</TableCell>
                    <TableCell className="max-w-xs truncate">
                      {log.event_data.message || 
                       log.event_data.description || 
                       JSON.stringify(log.event_data).substring(0, 50)}
                    </TableCell>
                    <TableCell className="text-xs font-mono">
                      {log.ip_address || 'N/A'}
                    </TableCell>
                    <TableCell className="text-sm text-muted-foreground">
                      {format(new Date(log.created_at), 'MMM dd, HH:mm:ss')}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        )}
      </Card>
    </div>
  );
};
