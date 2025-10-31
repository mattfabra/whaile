import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { ScrollArea } from '@/components/ui/scroll-area';

const TermsOfService: React.FC = () => {
  return (
    <div className="container mx-auto py-8 px-4 max-w-4xl">
      <Card>
        <CardHeader>
          <CardTitle className="text-3xl">Terms of Service</CardTitle>
          <p className="text-sm text-muted-foreground">Last Updated: {new Date().toLocaleDateString()}</p>
        </CardHeader>
        <CardContent>
          <ScrollArea className="h-[600px] pr-4">
            <div className="space-y-6">
              <section>
                <h2 className="text-2xl font-semibold mb-3">1. Acceptance of Terms</h2>
                <p className="text-muted-foreground">
                  By accessing and using WhAiLe DeFi platform, you accept and agree to be bound by the terms and provision of this agreement. If you do not agree to these Terms of Service, please do not use our services.
                </p>
              </section>

              <section>
                <h2 className="text-2xl font-semibold mb-3">2. Description of Service</h2>
                <p className="text-muted-foreground mb-2">
                  WhAiLe provides a decentralized finance (DeFi) platform that enables users to:
                </p>
                <ul className="list-disc pl-6 space-y-1 text-muted-foreground">
                  <li>Trade cryptocurrencies and tokens</li>
                  <li>Provide liquidity to pools</li>
                  <li>Stake tokens for rewards</li>
                  <li>Participate in governance</li>
                  <li>Access multi-chain features</li>
                </ul>
              </section>

              <section>
                <h2 className="text-2xl font-semibold mb-3">3. Eligibility</h2>
                <p className="text-muted-foreground">
                  You must be at least 18 years old to use this service. By using our platform, you represent and warrant that you meet this age requirement and have the legal capacity to enter into this agreement.
                </p>
              </section>

              <section>
                <h2 className="text-2xl font-semibold mb-3">4. Risk Disclosure</h2>
                <div className="bg-orange-50 dark:bg-orange-950 p-4 rounded-lg space-y-2">
                  <p className="font-semibold text-orange-900 dark:text-orange-100">Important Risk Warning:</p>
                  <ul className="list-disc pl-6 space-y-1 text-orange-800 dark:text-orange-200">
                    <li>Cryptocurrency trading involves substantial risk of loss</li>
                    <li>Past performance does not guarantee future results</li>
                    <li>Smart contract risks and potential vulnerabilities</li>
                    <li>Impermanent loss in liquidity provision</li>
                    <li>Market volatility and price fluctuations</li>
                    <li>Regulatory uncertainty</li>
                  </ul>
                  <p className="text-orange-800 dark:text-orange-200">
                    Only invest what you can afford to lose. Always conduct your own research.
                  </p>
                </div>
              </section>

              <section>
                <h2 className="text-2xl font-semibold mb-3">5. User Responsibilities</h2>
                <ul className="list-disc pl-6 space-y-2 text-muted-foreground">
                  <li>Maintain the security of your private keys and wallet credentials</li>
                  <li>Verify all transaction details before confirming</li>
                  <li>Comply with all applicable laws and regulations</li>
                  <li>Not engage in market manipulation or fraudulent activities</li>
                  <li>Report any security vulnerabilities to our team</li>
                </ul>
              </section>

              <section>
                <h2 className="text-2xl font-semibold mb-3">6. Prohibited Activities</h2>
                <p className="text-muted-foreground mb-2">You agree not to:</p>
                <ul className="list-disc pl-6 space-y-1 text-muted-foreground">
                  <li>Use the platform for money laundering or terrorist financing</li>
                  <li>Engage in market manipulation or wash trading</li>
                  <li>Violate any laws or regulations in your jurisdiction</li>
                  <li>Attempt to exploit vulnerabilities in smart contracts</li>
                  <li>Use bots or automated systems without authorization</li>
                  <li>Provide false information during KYC verification</li>
                </ul>
              </section>

              <section>
                <h2 className="text-2xl font-semibold mb-3">7. Fees and Payments</h2>
                <p className="text-muted-foreground">
                  The platform charges fees for various services including trading, liquidity provision, and cross-chain transactions. All fees are clearly displayed before transaction confirmation. Blockchain gas fees are separate and paid directly to network validators.
                </p>
              </section>

              <section>
                <h2 className="text-2xl font-semibold mb-3">8. Intellectual Property</h2>
                <p className="text-muted-foreground">
                  All content, features, and functionality of the platform are owned by WhAiLe and protected by international copyright, trademark, and other intellectual property laws.
                </p>
              </section>

              <section>
                <h2 className="text-2xl font-semibold mb-3">9. Limitation of Liability</h2>
                <p className="text-muted-foreground">
                  TO THE MAXIMUM EXTENT PERMITTED BY LAW, WHAILE SHALL NOT BE LIABLE FOR ANY INDIRECT, INCIDENTAL, SPECIAL, CONSEQUENTIAL, OR PUNITIVE DAMAGES, OR ANY LOSS OF PROFITS OR REVENUES, WHETHER INCURRED DIRECTLY OR INDIRECTLY, OR ANY LOSS OF DATA, USE, GOODWILL, OR OTHER INTANGIBLE LOSSES.
                </p>
              </section>

              <section>
                <h2 className="text-2xl font-semibold mb-3">10. Indemnification</h2>
                <p className="text-muted-foreground">
                  You agree to indemnify and hold harmless WhAiLe, its affiliates, officers, directors, employees, and agents from any claims, damages, losses, liabilities, and expenses arising from your use of the platform or violation of these terms.
                </p>
              </section>

              <section>
                <h2 className="text-2xl font-semibold mb-3">11. Termination</h2>
                <p className="text-muted-foreground">
                  We reserve the right to terminate or suspend your access to the platform at our sole discretion, without notice, for conduct that we believe violates these Terms of Service or is harmful to other users, us, or third parties, or for any other reason.
                </p>
              </section>

              <section>
                <h2 className="text-2xl font-semibold mb-3">12. Governing Law</h2>
                <p className="text-muted-foreground">
                  These Terms shall be governed by and construed in accordance with the laws of the jurisdiction in which WhAiLe operates, without regard to its conflict of law provisions.
                </p>
              </section>

              <section>
                <h2 className="text-2xl font-semibold mb-3">13. Changes to Terms</h2>
                <p className="text-muted-foreground">
                  We reserve the right to modify these Terms of Service at any time. We will notify users of any material changes via email or platform notification. Your continued use of the platform after such modifications constitutes acceptance of the updated terms.
                </p>
              </section>

              <section>
                <h2 className="text-2xl font-semibold mb-3">14. Contact Information</h2>
                <p className="text-muted-foreground">
                  For questions about these Terms of Service, please contact us at:
                  <br />
                  Email: legal@whaile.io
                  <br />
                  Address: [Company Address]
                </p>
              </section>
            </div>
          </ScrollArea>
        </CardContent>
      </Card>
    </div>
  );
};

export default TermsOfService;
