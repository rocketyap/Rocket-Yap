import React, { useEffect } from "react";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Shield, Eye, Database, Lock, UserCheck, Globe } from "lucide-react";
import { useTranslation } from "../components/i18n/TranslationContext";

export default function PrivacyPolicy() {
  const { t } = useTranslation();
  
  useEffect(() => {
    window.scrollTo(0, 0);
  }, []);

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900/20 to-slate-900 p-8">
      <div className="max-w-4xl mx-auto">
        <div className="bg-slate-950/70 backdrop-blur-xl border border-white/10 rounded-2xl p-8">
          <div className="flex items-center gap-3 mb-6">
            <Shield className="w-8 h-8 text-purple-400" />
            <h1 className="text-4xl font-bold text-white">{t('privacyPolicy')}</h1>
          </div>
          
          <p className="text-white/60 mb-8">Last Updated: {new Date().toLocaleDateString()}</p>

          <ScrollArea className="h-[600px] pr-4">
            <div className="space-y-8 text-white/80">
              <section>
                <h2 className="text-2xl font-semibold text-white mb-4 flex items-center gap-2">
                  <Eye className="w-5 h-5 text-purple-400" />
                  1. Introduction
                </h2>
                <p className="mb-4">
                  Rocket Yap ("we", "our", or "the Service") is committed to protecting your privacy. This Privacy Policy explains how we collect, use, disclose, and safeguard your information when you use our communication platform.
                </p>
                <p>
                  This is a legitimate, transparent communication service designed to connect people through secure messaging and voice calls. We operate with full respect for user privacy and data protection.
                </p>
              </section>

              <section>
                <h2 className="text-2xl font-semibold text-white mb-4 flex items-center gap-2">
                  <Database className="w-5 h-5 text-purple-400" />
                  2. Information We Collect
                </h2>
                
                <h3 className="text-xl font-semibold text-white mt-4 mb-2">Account Information</h3>
                <p className="mb-4">When you create an account, we collect:</p>
                <ul className="list-disc list-inside space-y-2 ml-4 mb-4">
                  <li>Email address (for authentication)</li>
                  <li>Username or display name</li>
                  <li>Profile picture (optional)</li>
                  <li>Account creation date</li>
                </ul>

                <h3 className="text-xl font-semibold text-white mt-4 mb-2">Usage Information</h3>
                <p className="mb-4">We automatically collect certain information when you use the Service:</p>
                <ul className="list-disc list-inside space-y-2 ml-4 mb-4">
                  <li>Messages you send (text, images, files)</li>
                  <li>Server memberships and roles</li>
                  <li>Direct message conversations</li>
                  <li>Voice call participation</li>
                  <li>Friend connections and requests</li>
                </ul>

                <h3 className="text-xl font-semibold text-white mt-4 mb-2">Technical Information</h3>
                <ul className="list-disc list-inside space-y-2 ml-4">
                  <li>IP address</li>
                  <li>Browser type and version</li>
                  <li>Device information</li>
                  <li>Log data and error reports</li>
                </ul>
              </section>

              <section>
                <h2 className="text-2xl font-semibold text-white mb-4 flex items-center gap-2">
                  <Lock className="w-5 h-5 text-purple-400" />
                  3. How We Use Your Information
                </h2>
                <p className="mb-4">We use collected information for the following legitimate purposes:</p>
                <ul className="list-disc list-inside space-y-2 ml-4 mb-4">
                  <li><strong>Service Delivery:</strong> To provide and maintain our communication services</li>
                  <li><strong>Account Management:</strong> To authenticate users and manage accounts</li>
                  <li><strong>Communication:</strong> To enable messaging, voice calls, and social features</li>
                  <li><strong>Security:</strong> To detect and prevent fraud, abuse, and security incidents</li>
                  <li><strong>Improvements:</strong> To understand usage patterns and improve the Service</li>
                  <li><strong>Legal Compliance:</strong> To comply with legal obligations and enforce our terms</li>
                </ul>
              </section>

              <section>
                <h2 className="text-2xl font-semibold text-white mb-4 flex items-center gap-2">
                  <Globe className="w-5 h-5 text-purple-400" />
                  4. Information Sharing and Disclosure
                </h2>
                <p className="mb-4">We DO NOT sell your personal information to third parties. We may share information only in these limited circumstances:</p>
                <ul className="list-disc list-inside space-y-2 ml-4 mb-4">
                  <li><strong>With Other Users:</strong> Your profile information and messages are visible to users you interact with</li>
                  <li><strong>Service Providers:</strong> With trusted partners who help operate our Service (hosting, authentication)</li>
                  <li><strong>Legal Requirements:</strong> When required by law or to protect rights and safety</li>
                  <li><strong>Business Transfers:</strong> In connection with mergers or acquisitions (with notice)</li>
                </ul>
                <p className="font-semibold text-white">
                  We never share your data with advertisers or marketing companies.
                </p>
              </section>

              <section>
                <h2 className="text-2xl font-semibold text-white mb-4">5. Data Security</h2>
                <p className="mb-4">
                  We implement industry-standard security measures to protect your information:
                </p>
                <ul className="list-disc list-inside space-y-2 ml-4 mb-4">
                  <li>Encrypted data transmission (HTTPS/TLS)</li>
                  <li>Secure authentication mechanisms</li>
                  <li>Access controls and monitoring</li>
                  <li>Regular security updates and patches</li>
                </ul>
                <p>
                  However, no method of transmission over the Internet is 100% secure. While we strive to protect your data, we cannot guarantee absolute security.
                </p>
              </section>

              <section>
                <h2 className="text-2xl font-semibold text-white mb-4 flex items-center gap-2">
                  <UserCheck className="w-5 h-5 text-purple-400" />
                  6. Your Privacy Rights
                </h2>
                <p className="mb-4">You have the following rights regarding your personal data:</p>
                <ul className="list-disc list-inside space-y-2 ml-4 mb-4">
                  <li><strong>Access:</strong> Request access to your personal information</li>
                  <li><strong>Correction:</strong> Update or correct your account information</li>
                  <li><strong>Deletion:</strong> Request deletion of your account and data</li>
                  <li><strong>Portability:</strong> Request a copy of your data in a portable format</li>
                  <li><strong>Objection:</strong> Object to certain processing of your data</li>
                </ul>
                <p>
                  To exercise these rights, please use the account settings or contact support.
                </p>
              </section>

              <section>
                <h2 className="text-2xl font-semibold text-white mb-4">7. Data Retention</h2>
                <p className="mb-4">
                  We retain your information for as long as your account is active or as needed to provide services. When you delete your account:
                </p>
                <ul className="list-disc list-inside space-y-2 ml-4 mb-4">
                  <li>Your profile and personal information are permanently deleted</li>
                  <li>Your messages may remain visible to recipients</li>
                  <li>Backup copies may persist for up to 90 days</li>
                  <li>We may retain some data to comply with legal obligations</li>
                </ul>
              </section>

              <section>
                <h2 className="text-2xl font-semibold text-white mb-4">8. Cookies and Tracking</h2>
                <p className="mb-4">
                  We use cookies and similar technologies for:
                </p>
                <ul className="list-disc list-inside space-y-2 ml-4 mb-4">
                  <li>Authentication and session management</li>
                  <li>Preferences and settings</li>
                  <li>Analytics and performance monitoring</li>
                </ul>
                <p>
                  You can control cookie settings through your browser, but this may affect Service functionality.
                </p>
              </section>

              <section>
                <h2 className="text-2xl font-semibold text-white mb-4">9. Children's Privacy</h2>
                <p className="mb-4">
                  Rocket Yap is not intended for children under 13. We do not knowingly collect information from children under 13. If you believe we have collected such information, please contact us immediately.
                </p>
              </section>

              <section>
                <h2 className="text-2xl font-semibold text-white mb-4">10. International Data Transfers</h2>
                <p className="mb-4">
                  Your information may be transferred to and processed in countries other than your country of residence. We ensure appropriate safeguards are in place for such transfers.
                </p>
              </section>

              <section>
                <h2 className="text-2xl font-semibold text-white mb-4">11. Changes to This Policy</h2>
                <p className="mb-4">
                  We may update this Privacy Policy from time to time. We will notify you of significant changes by posting the new policy with an updated date. Your continued use after changes constitutes acceptance.
                </p>
              </section>

              <section>
                <h2 className="text-2xl font-semibold text-white mb-4">12. Contact Us</h2>
                <p className="mb-4">
                  If you have questions about this Privacy Policy or our data practices, please contact us through the application's support channels.
                </p>
              </section>

              <section className="border-t border-white/10 pt-6 mt-8">
                <div className="bg-green-500/10 border border-green-500/20 rounded-lg p-4">
                  <p className="text-sm text-white/80 mb-2">
                    <strong className="text-white">Transparency Statement:</strong>
                  </p>
                  <p className="text-sm text-white/70">
                    Rocket Yap is a legitimate communication platform operated with full transparency. We do not engage in phishing, fraud, or deceptive practices. We collect only necessary data to provide our services and protect user security. We respect user privacy and comply with applicable data protection laws.
                  </p>
                </div>
              </section>
            </div>
          </ScrollArea>
        </div>
      </div>
    </div>
  );
}