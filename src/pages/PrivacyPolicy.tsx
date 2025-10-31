import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { ScrollArea } from '@/components/ui/scroll-area';

const PrivacyPolicy: React.FC = () => {
  return (
    <div className="container mx-auto py-8 px-4 max-w-4xl">
      <Card>
        <CardHeader>
          <CardTitle className="text-3xl">Privacy Policy</CardTitle>
          <p className="text-sm text-muted-foreground">Last Updated: {new Date().toLocaleDateString()}</p>
        </CardHeader>
        <CardContent>
          <ScrollArea className="h-[600px] pr-4">
            <div className="space-y-6">
              <section>
                <h2 className="text-2xl font-semibold mb-3">1. Introduction</h2>
                <p className="text-muted-foreground">
                  WhAiLe ("we," "our," or "us") respects your privacy and is committed to protecting your personal data. This privacy policy explains how we collect, use, disclose, and safeguard your information when you use our decentralized finance platform.
                </p>
              </section>

              <section>
                <h2 className="text-2xl font-semibold mb-3">2. Information We Collect</h2>
                
                <h3 className="text-xl font-semibold mt-4 mb-2">2.1 Information You Provide</h3>
                <ul className="list-disc pl-6 space-y-1 text-muted-foreground">
                  <li>Account registration information (email, username)</li>
                  <li>KYC/AML verification documents (ID, proof of address)</li>
                  <li>Wallet addresses</li>
                  <li>Transaction data</li>
                  <li>Communications with our support team</li>
                </ul>

                <h3 className="text-xl font-semibold mt-4 mb-2">2.2 Automatically Collected Information</h3>
                <ul className="list-disc pl-6 space-y-1 text-muted-foreground">
                  <li>IP address and location data</li>
                  <li>Device information and browser type</li>
                  <li>Usage data and interaction patterns</li>
                  <li>Cookies and similar technologies</li>
                  <li>Transaction history and blockchain data</li>
                </ul>

                <h3 className="text-xl font-semibold mt-4 mb-2">2.3 Blockchain Data</h3>
                <p className="text-muted-foreground">
                  As a blockchain-based platform, certain transaction data is permanently recorded on public blockchains and cannot be deleted or modified.
                </p>
              </section>

              <section>
                <h2 className="text-2xl font-semibold mb-3">3. How We Use Your Information</h2>
                <ul className="list-disc pl-6 space-y-2 text-muted-foreground">
                  <li>To provide and maintain our services</li>
                  <li>To verify your identity and prevent fraud (KYC/AML)</li>
                  <li>To process transactions and send notifications</li>
                  <li>To comply with legal and regulatory requirements</li>
                  <li>To improve our platform and user experience</li>
                  <li>To communicate important updates and security alerts</li>
                  <li>To provide customer support</li>
                  <li>To detect and prevent security threats</li>
                </ul>
              </section>

              <section>
                <h2 className="text-2xl font-semibold mb-3">4. Information Sharing and Disclosure</h2>
                
                <h3 className="text-xl font-semibold mt-4 mb-2">We may share your information with:</h3>
                <ul className="list-disc pl-6 space-y-2 text-muted-foreground">
                  <li><strong>Service Providers:</strong> Third-party vendors who perform services on our behalf</li>
                  <li><strong>Legal Authorities:</strong> When required by law, regulation, or legal process</li>
                  <li><strong>Business Transfers:</strong> In connection with merger, acquisition, or sale of assets</li>
                  <li><strong>Blockchain Networks:</strong> Transaction data published to public blockchains</li>
                  <li><strong>Compliance Partners:</strong> KYC/AML verification providers</li>
                </ul>

                <p className="text-muted-foreground mt-2">
                  We do NOT sell your personal information to third parties for marketing purposes.
                </p>
              </section>

              <section>
                <h2 className="text-2xl font-semibold mb-3">5. Data Security</h2>
                <p className="text-muted-foreground mb-2">
                  We implement appropriate technical and organizational measures to protect your personal data:
                </p>
                <ul className="list-disc pl-6 space-y-1 text-muted-foreground">
                  <li>Encryption of sensitive data in transit and at rest</li>
                  <li>Regular security audits and penetration testing</li>
                  <li>Access controls and authentication mechanisms</li>
                  <li>Secure key management practices</li>
                  <li>Monitoring and incident response procedures</li>
                </ul>
                <p className="text-muted-foreground mt-2">
                  However, no method of transmission over the internet is 100% secure. You are responsible for maintaining the confidentiality of your private keys and wallet credentials.
                </p>
              </section>

              <section>
                <h2 className="text-2xl font-semibold mb-3">6. Your Rights</h2>
                <p className="text-muted-foreground mb-2">
                  Depending on your jurisdiction, you may have the following rights:
                </p>
                <ul className="list-disc pl-6 space-y-1 text-muted-foreground">
                  <li><strong>Access:</strong> Request access to your personal data</li>
                  <li><strong>Correction:</strong> Request correction of inaccurate data</li>
                  <li><strong>Deletion:</strong> Request deletion of your data (subject to legal obligations)</li>
                  <li><strong>Portability:</strong> Request transfer of your data</li>
                  <li><strong>Objection:</strong> Object to processing of your data</li>
                  <li><strong>Restriction:</strong> Request restriction of processing</li>
                  <li><strong>Withdrawal:</strong> Withdraw consent at any time</li>
                </ul>
                <p className="text-muted-foreground mt-2">
                  Note: Blockchain data cannot be deleted due to the immutable nature of blockchain technology.
                </p>
              </section>

              <section>
                <h2 className="text-2xl font-semibold mb-3">7. Cookies and Tracking Technologies</h2>
                <p className="text-muted-foreground mb-2">
                  We use cookies and similar technologies to:
                </p>
                <ul className="list-disc pl-6 space-y-1 text-muted-foreground">
                  <li>Maintain your session and preferences</li>
                  <li>Analyze platform usage and performance</li>
                  <li>Provide personalized content</li>
                  <li>Improve security and detect fraud</li>
                </ul>
                <p className="text-muted-foreground mt-2">
                  You can control cookies through your browser settings. Disabling cookies may limit platform functionality.
                </p>
              </section>

              <section>
                <h2 className="text-2xl font-semibold mb-3">8. Data Retention</h2>
                <p className="text-muted-foreground">
                  We retain your personal data for as long as necessary to provide our services and comply with legal obligations. KYC/AML data is retained for at least 5 years after account closure as required by regulations. Blockchain transaction data is permanent and immutable.
                </p>
              </section>

              <section>
                <h2 className="text-2xl font-semibold mb-3">9. International Data Transfers</h2>
                <p className="text-muted-foreground">
                  Your data may be transferred to and processed in countries other than your country of residence. We ensure appropriate safeguards are in place for such transfers in compliance with applicable data protection laws.
                </p>
              </section>

              <section>
                <h2 className="text-2xl font-semibold mb-3">10. Children's Privacy</h2>
                <p className="text-muted-foreground">
                  Our services are not intended for individuals under 18 years of age. We do not knowingly collect personal information from children. If you believe we have collected information from a child, please contact us immediately.
                </p>
              </section>

              <section>
                <h2 className="text-2xl font-semibold mb-3">11. Changes to This Privacy Policy</h2>
                <p className="text-muted-foreground">
                  We may update this Privacy Policy from time to time. We will notify you of any material changes via email or platform notification. The "Last Updated" date at the top indicates when this policy was last revised.
                </p>
              </section>

              <section>
                <h2 className="text-2xl font-semibold mb-3">12. Contact Us</h2>
                <p className="text-muted-foreground">
                  If you have questions about this Privacy Policy or wish to exercise your rights, please contact us at:
                  <br /><br />
                  <strong>Email:</strong> privacy@whaile.io<br />
                  <strong>Data Protection Officer:</strong> dpo@whaile.io<br />
                  <strong>Address:</strong> [Company Address]
                </p>
              </section>

              <section>
                <h2 className="text-2xl font-semibold mb-3">13. Regulatory Compliance</h2>
                <p className="text-muted-foreground">
                  We comply with applicable data protection regulations including:
                </p>
                <ul className="list-disc pl-6 space-y-1 text-muted-foreground">
                  <li>General Data Protection Regulation (GDPR) - EU</li>
                  <li>California Consumer Privacy Act (CCPA) - US</li>
                  <li>Personal Data Protection Act (PDPA) - Singapore</li>
                  <li>Other applicable regional data protection laws</li>
                </ul>
              </section>
            </div>
          </ScrollArea>
        </CardContent>
      </Card>
    </div>
  );
};

export default PrivacyPolicy;
