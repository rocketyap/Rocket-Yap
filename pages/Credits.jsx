import React, { useEffect } from "react";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Users, Sparkles, Heart } from "lucide-react";
import { useTranslation } from "../components/i18n/TranslationContext";

export default function Credits() {
  const { t } = useTranslation();
  
  useEffect(() => {
    window.scrollTo(0, 0);
  }, []);

  const team = [
    { name: "Ivy (Smol Ori)", role: "Founder and Developer" },
    { name: "ItzYourEmmi", role: "Graphic Design and Artist" },
    { name: "Smol_Snek", role: "Developer" },
    { name: "undefinedCat", role: "Developer" }
  ];

  return (
    <div className="h-full bg-gradient-to-br from-slate-900 via-purple-900/20 to-slate-900 flex items-center justify-center p-6">
      <ScrollArea className="h-full w-full">
        <div className="max-w-3xl mx-auto py-12">
          <div className="bg-slate-950/70 backdrop-blur-xl border border-white/10 rounded-2xl p-8 shadow-2xl">
            <div className="text-center mb-8">
              <div className="flex items-center justify-center gap-3 mb-4">
                <img
                  src="https://cdn.stoatusercontent.com/attachments/PkCVO_byJnha8zfLynbSsdznNVktG2tgyrQVSZrRVZ/original"
                  alt="Rocket Yap Logo"
                  className="w-16 h-16 object-contain"
                />
                <h1 className="text-4xl font-bold bg-gradient-to-r from-purple-400 to-pink-400 bg-clip-text text-transparent">
                  Rocket Yap Credits
                </h1>
              </div>
              <div className="h-1 w-32 bg-gradient-to-r from-purple-500 to-pink-500 mx-auto rounded-full"></div>
            </div>

            <div className="space-y-6 mb-10">
              <div className="flex items-center gap-3 text-white/80 mb-6">
                <Users className="w-5 h-5 text-purple-400" />
                <h2 className="text-xl font-semibold">{t('theTeam')}</h2>
              </div>

              {team.map((member, index) => (
                <div
                  key={index}
                  className="bg-gradient-to-r from-white/5 to-white/[0.02] border border-white/10 rounded-xl p-5 hover:border-purple-500/30 transition-all"
                >
                  <h3 className="text-lg font-semibold text-white mb-1">
                    {member.name}
                  </h3>
                  <p className="text-purple-300 text-sm">{member.role}</p>
                </div>
              ))}
            </div>

            <div className="bg-gradient-to-br from-purple-500/10 to-pink-500/10 border border-purple-500/20 rounded-xl p-6 space-y-4">
              <div className="flex items-center gap-3 text-white mb-3">
                <Sparkles className="w-5 h-5 text-yellow-400" />
                <h2 className="text-xl font-semibold">{t('projectStory')}</h2>
              </div>
              
              <p className="text-white/80 leading-relaxed">
                Rocket Yap is a unique communication platform built 99% with AI technology, pushing the boundaries of what's possible in modern app development. We harness the power of artificial intelligence to create features and experiences that evolve with our community.
              </p>

              <div className="flex items-center gap-3 text-white mt-6 mb-2">
                <Heart className="w-5 h-5 text-pink-400" />
                <h3 className="text-lg font-semibold">{t('projectMission')}</h3>
              </div>

              <p className="text-white/80 leading-relaxed">
                At Rocket Yap, we believe in creating a space where everyone feels welcomed, heard, and valued. Our mission is to listen to every voice in our community and continuously improve based on your feedback. We're not just building an app – we're building a home for genuine connection and communication.
              </p>

              <p className="text-white/80 leading-relaxed">
                Whether you're here to chat with friends, join communities, or share your thoughts, we're committed to providing an inclusive platform where everyone belongs. Your voice matters, and we're always listening.
              </p>
            </div>

            <div className="text-center mt-8 text-white/40 text-sm">
              <p>Made with 💜 by the Rocket Yap Team</p>
            </div>
          </div>
        </div>
      </ScrollArea>
    </div>
  );
}