import React, { useEffect } from "react";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Shield, Scale, AlertCircle, Users, MessageCircle, Lock } from "lucide-react";
import { useTranslation } from "../components/i18n/TranslationContext";

export default function TermsOfService() {
  const { t } = useTranslation();
  
  useEffect(() => {
    window.scrollTo(0, 0);
  }, []);

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900/20 to-slate-900 p-8">
      <div className="max-w-4xl mx-auto">
        <div className="bg-slate-950/70 backdrop-blur-xl border border-white/10 rounded-2xl p-8">
          <div className="flex items-center gap-3 mb-6">
            <Scale className="w-8 h-8 text-purple-400" />
            <h1 className="text-4xl font-bold text-white">{t('termsOfService')}</h1>
          </div>
          
          <p className="text-white/60 mb-8">Last Updated: {new Date().toLocaleDateString()}</p>

          <ScrollArea className="h-[600px] pr-4">
            <div className="space-y-8 text-white/80">
              <section>
                <h2 className="text-2xl font-semibold text-white mb-4 flex items-center gap-2">
                  <AlertCircle className="w-5 h-5 text-purple-400" />
                  1. Agreement to Terms
                </h2>
                <p className="mb-4">
                  By accessing and using Rocket Yap ("the Service"), you agree to be bound by these Terms of Service and all applicable laws and regulations. If you do not agree with any of these terms, you are prohibited from using this Service.
                </p>
              </section>

              <section>
                <h2 className="text-2xl font-semibold text-white mb-4 flex items-center gap-2">
                  <Users className="w-5 h-5 text-purple-400" />
                  2. Use License and Account Responsibilities
                </h2>
                <p className="mb-4">
                  Permission is granted to temporarily use Rocket Yap for personal, non-commercial communication purposes. This is the grant of a license, not a transfer of title. Under this license you may not:
                </p>
                <ul className="list-disc list-inside space-y-2 ml-4 mb-4">
                  <li>Use the Service for any illegal or unauthorized purpose</li>
                  <li>Impersonate any person or entity</li>
                  <li>Harass, abuse, or harm other users</li>
                  <li>Transmit any viruses, malware, or harmful code</li>
                  <li>Attempt to gain unauthorized access to other users' accounts</li>
                  <li>Scrape or collect data from the Service using automated means</li>
                </ul>
                <p className="mb-4">
                  You are responsible for maintaining the confidentiality of your account credentials and for all activities that occur under your account.
                </p>
              </section>

              <section>
                <h2 className="text-2xl font-semibold text-white mb-4 flex items-center gap-2">
                  <MessageCircle className="w-5 h-5 text-purple-400" />
                  3. User Content and Conduct
                </h2>
                <p className="mb-4">
                  Users are solely responsible for content they post on Rocket Yap. You agree not to post content that:
                </p>
                <ul className="list-disc list-inside space-y-2 ml-4 mb-4">
                  <li>Is illegal, threatening, abusive, harassing, defamatory, or invasive of privacy</li>
                  <li>Infringes on intellectual property rights</li>
                  <li>Contains malware or deceptive links</li>
                  <li>Is spam or unsolicited commercial content</li>
                  <li>Contains adult content or is inappropriate for a general audience</li>
                  <li>Impersonates others or misrepresents your affiliation</li>
                </ul>
                <p className="mb-4">
                  We reserve the right to remove content and terminate accounts that violate these terms.
                </p>
              </section>

              <section>
                <h2 className="text-2xl font-semibold text-white mb-4 flex items-center gap-2">
                  <Lock className="w-5 h-5 text-purple-400" />
                  4. Privacy and Data Protection
                </h2>
                <p className="mb-4">
                  Your privacy is important to us. We collect and process your data as described in our Privacy Policy. By using Rocket Yap, you consent to:
                </p>
                <ul className="list-disc list-inside space-y-2 ml-4 mb-4">
                  <li>Collection of account information (email, username, profile picture)</li>
                  <li>Storage of messages and content you create</li>
                  <li>Use of cookies for authentication and functionality</li>
                </ul>
                <p>
                  We do not sell your personal data to third parties. We use industry-standard security measures to protect your information.
                </p>
              </section>

              <section>
                <h2 className="text-2xl font-semibold text-white mb-4">5. Intellectual Property</h2>
                <p className="mb-4">
                  The Service and its original content, features, and functionality are owned by Rocket Yap and are protected by international copyright, trademark, and other intellectual property laws.
                </p>
                <p>
                  You retain ownership of content you post, but grant us a license to use, display, and distribute your content within the Service.
                </p>
              </section>

              <section>
                <h2 className="text-2xl font-semibold text-white mb-4">6. Disclaimers and Limitations</h2>
                <p className="mb-4">
                  THE SERVICE IS PROVIDED "AS IS" WITHOUT WARRANTIES OF ANY KIND. WE DO NOT GUARANTEE:
                </p>
                <ul className="list-disc list-inside space-y-2 ml-4 mb-4">
                  <li>Uninterrupted or error-free operation</li>
                  <li>Security of user data from unauthorized access</li>
                  <li>Accuracy or reliability of content posted by users</li>
                </ul>
                <p>
                  IN NO EVENT SHALL ROCKET YAP BE LIABLE FOR ANY INDIRECT, INCIDENTAL, SPECIAL, CONSEQUENTIAL, OR PUNITIVE DAMAGES ARISING OUT OF YOUR USE OF THE SERVICE.
                </p>
              </section>

              <section>
                <h2 className="text-2xl font-semibold text-white mb-4">7. Termination</h2>
                <p className="mb-4">
                  We may terminate or suspend your account immediately, without prior notice or liability, for any reason, including but not limited to breach of these Terms.
                </p>
                <p>
                  Upon termination, your right to use the Service will cease immediately. All provisions that should survive termination shall survive, including ownership provisions and liability limitations.
                </p>
              </section>

              <section>
                <h2 className="text-2xl font-semibold text-white mb-4">8. Changes to Terms</h2>
                <p className="mb-4">
                  We reserve the right to modify these terms at any time. Changes will be effective immediately upon posting. Your continued use of the Service after changes constitutes acceptance of the new terms.
                </p>
              </section>

              <section>
                <h2 className="text-2xl font-semibold text-white mb-4">9. Governing Law</h2>
                <p className="mb-4">
                  These Terms shall be governed by and construed in accordance with applicable laws, without regard to conflict of law provisions.
                </p>
              </section>

              <section>
                <h2 className="text-2xl font-semibold text-white mb-4">10. Contact Information</h2>
                <p className="mb-4">
                  For questions about these Terms of Service, please contact us through the application's support channels.
                </p>
              </section>

              <section className="border-t border-white/10 pt-6 mt-8">
                <p className="text-sm text-white/50">
                  By using Rocket Yap, you acknowledge that you have read, understood, and agree to be bound by these Terms of Service. This is a legitimate communication platform designed for connecting people through chat and voice calls.
                </p>
              </section>
            </div>
          </ScrollArea>
        </div>
      </div>
    </div>
  );
}