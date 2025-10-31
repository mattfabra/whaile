import React, { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Shield, FileText, AlertTriangle, Download, CheckCircle2 } from 'lucide-react';
import { taxReportingService } from '@/services/compliance/taxReportingService';
import { kycAmlService, type KYCStatus, type RiskLevel } from '@/services/compliance/kycAmlService';
import { auditLogService } from '@/services/compliance/auditLogService';

const ComplianceDashboard: React.FC = () => {
  const [kycStatus] = useState<KYCStatus>('approved');
  const [riskLevel] = useState<RiskLevel>('low');
  const [selectedYear, setSelectedYear] = useState(new Date().getFullYear());

  const getRiskColor = (level: RiskLevel) => {
    switch (level) {
      case 'low': return 'bg-green-500';
      case 'medium': return 'bg-yellow-500';
      case 'high': return 'bg-orange-500';
      case 'critical': return 'bg-red-500';
      default: return 'bg-gray-500';
    }
  };

  const getKYCStatusColor = (status: KYCStatus) => {
    switch (status) {
      case 'approved': return 'success';
      case 'pending': return 'warning';
      case 'rejected': return 'destructive';
      case 'not_started': return 'secondary';
      default: return 'secondary';
    }
  };

  const handleDownloadTaxReport = () => {
    // Mock tax report download
    const report = {
      year: selectedYear,
      userId: 'user123',
      totalGains: 5000,
      totalLosses: 1000,
      netGains: 4000,
      shortTermGains: 3000,
      longTermGains: 1000,
      miningIncome: 500,
      stakingIncome: 500,
      transactions: [],
      generatedAt: new Date()
    };

    const csv = taxReportingService.exportToCSV(report);
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `tax-report-${selectedYear}.csv`;
    a.click();
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h2 className="text-3xl font-bold tracking-tight">Compliance Dashboard</h2>
        <p className="text-muted-foreground">
          Manage your compliance status, tax reporting, and regulatory requirements
        </p>
      </div>

      {/* Status Overview */}
      <div className="grid gap-4 md:grid-cols-3">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">KYC Status</CardTitle>
            <Shield className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              <Badge variant={getKYCStatusColor(kycStatus)}>
                {kycStatus.replace('_', ' ').toUpperCase()}
              </Badge>
              {kycStatus === 'approved' && (
                <div className="flex items-center gap-2 text-sm text-green-600">
                  <CheckCircle2 className="h-4 w-4" />
                  <span>Verified</span>
                </div>
              )}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">Risk Level</CardTitle>
            <AlertTriangle className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              <div className="flex items-center gap-2">
                <div className={`w-3 h-3 rounded-full ${getRiskColor(riskLevel)}`} />
                <span className="font-medium capitalize">{riskLevel}</span>
              </div>
              <p className="text-xs text-muted-foreground">
                Based on transaction patterns and compliance checks
              </p>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">Tax Reports</CardTitle>
            <FileText className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              <div className="text-2xl font-bold">
                {new Date().getFullYear()}
              </div>
              <p className="text-xs text-muted-foreground">
                Current tax year
              </p>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Main Content */}
      <Tabs defaultValue="tax" className="space-y-4">
        <TabsList>
          <TabsTrigger value="tax">Tax Reporting</TabsTrigger>
          <TabsTrigger value="kyc">KYC/AML</TabsTrigger>
          <TabsTrigger value="audit">Audit Logs</TabsTrigger>
          <TabsTrigger value="legal">Legal</TabsTrigger>
        </TabsList>

        {/* Tax Reporting Tab */}
        <TabsContent value="tax" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Tax Reporting</CardTitle>
              <CardDescription>
                Generate and download tax reports for cryptocurrency transactions
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid gap-4 md:grid-cols-2">
                <div>
                  <label className="text-sm font-medium">Tax Year</label>
                  <select
                    value={selectedYear}
                    onChange={(e) => setSelectedYear(Number(e.target.value))}
                    className="w-full mt-1 px-3 py-2 border rounded-md"
                  >
                    {[2024, 2023, 2022, 2021].map(year => (
                      <option key={year} value={year}>{year}</option>
                    ))}
                  </select>
                </div>
              </div>

              <Alert>
                <AlertDescription>
                  Tax reports are generated based on your transaction history. Always consult with a tax professional for accurate filing.
                </AlertDescription>
              </Alert>

              <div className="space-y-2">
                <h4 className="font-medium">Available Reports</h4>
                <div className="space-y-2">
                  <Button
                    onClick={handleDownloadTaxReport}
                    className="w-full justify-start"
                    variant="outline"
                  >
                    <Download className="mr-2 h-4 w-4" />
                    Download CSV Report ({selectedYear})
                  </Button>
                  <Button
                    className="w-full justify-start"
                    variant="outline"
                  >
                    <FileText className="mr-2 h-4 w-4" />
                    Form 8949 Data ({selectedYear})
                  </Button>
                </div>
              </div>

              <div className="pt-4 border-t">
                <h4 className="font-medium mb-2">Estimated Tax Summary</h4>
                <div className="grid gap-2">
                  <div className="flex justify-between">
                    <span className="text-sm text-muted-foreground">Total Gains</span>
                    <span className="font-medium">$5,000.00</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-sm text-muted-foreground">Total Losses</span>
                    <span className="font-medium">$1,000.00</span>
                  </div>
                  <div className="flex justify-between border-t pt-2">
                    <span className="text-sm font-medium">Net Taxable Amount</span>
                    <span className="font-bold">$4,000.00</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-sm text-muted-foreground">Estimated Tax (US)</span>
                    <span className="font-medium text-orange-600">~$1,200.00</span>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* KYC/AML Tab */}
        <TabsContent value="kyc" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>KYC/AML Compliance</CardTitle>
              <CardDescription>
                Know Your Customer and Anti-Money Laundering verification
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-4">
                <div className="flex items-center justify-between p-4 border rounded-lg">
                  <div>
                    <h4 className="font-medium">Identity Verification</h4>
                    <p className="text-sm text-muted-foreground">Status: Verified</p>
                  </div>
                  <Badge variant="success">Approved</Badge>
                </div>

                <div className="flex items-center justify-between p-4 border rounded-lg">
                  <div>
                    <h4 className="font-medium">Address Verification</h4>
                    <p className="text-sm text-muted-foreground">Status: Verified</p>
                  </div>
                  <Badge variant="success">Approved</Badge>
                </div>

                <div className="flex items-center justify-between p-4 border rounded-lg">
                  <div>
                    <h4 className="font-medium">Source of Funds</h4>
                    <p className="text-sm text-muted-foreground">Status: Documented</p>
                  </div>
                  <Badge variant="success">Approved</Badge>
                </div>
              </div>

              <Alert>
                <AlertDescription>
                  Your compliance status is up to date. All required documents have been verified.
                </AlertDescription>
              </Alert>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Audit Logs Tab */}
        <TabsContent value="audit" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Audit Logs</CardTitle>
              <CardDescription>
                Track all system activities and compliance events
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-2">
                {[
                  { action: 'User Login', time: '2 minutes ago', status: 'success' },
                  { action: 'Transaction Created', time: '1 hour ago', status: 'success' },
                  { action: 'Settings Updated', time: '3 hours ago', status: 'success' },
                  { action: 'Wallet Connected', time: '1 day ago', status: 'success' },
                ].map((log, i) => (
                  <div key={i} className="flex items-center justify-between p-3 border rounded-lg">
                    <div>
                      <p className="font-medium">{log.action}</p>
                      <p className="text-sm text-muted-foreground">{log.time}</p>
                    </div>
                    <Badge variant="outline">{log.status}</Badge>
                  </div>
                ))}
              </div>

              <Button className="w-full mt-4" variant="outline">
                <Download className="mr-2 h-4 w-4" />
                Export Audit Logs
              </Button>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Legal Tab */}
        <TabsContent value="legal" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Legal Documents</CardTitle>
              <CardDescription>
                Terms of Service, Privacy Policy, and legal disclaimers
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-2">
              <Button variant="outline" className="w-full justify-start">
                <FileText className="mr-2 h-4 w-4" />
                Terms of Service
              </Button>
              <Button variant="outline" className="w-full justify-start">
                <FileText className="mr-2 h-4 w-4" />
                Privacy Policy
              </Button>
              <Button variant="outline" className="w-full justify-start">
                <FileText className="mr-2 h-4 w-4" />
                Risk Disclosure
              </Button>
              <Button variant="outline" className="w-full justify-start">
                <FileText className="mr-2 h-4 w-4" />
                Cookie Policy
              </Button>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
};

export default ComplianceDashboard;
