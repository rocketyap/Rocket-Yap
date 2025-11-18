import React, { useState, useEffect } from "react";
import { base44 } from "@/api/base44Client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "react-router-dom";
import { createPageUrl } from "@/utils";
import { useTranslation } from "../components/i18n/TranslationContext";
import { Compass, Users, Crown, Search, TrendingUp, Hash, Bot } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import Themes from "./Themes";

export default function Discover() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { t } = useTranslation();
  const [user, setUser] = useState(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [activeTab, setActiveTab] = useState("servers");

  useEffect(() => {
    base44.auth.me().then(setUser).catch(() => {});
  }, []);

  useEffect(() => {
    const updateActivity = async () => {
      try {
        await base44.auth.updateMe({
          last_active: new Date().toISOString()
        });
      } catch (error) {
        console.log('Failed to update activity:', error);
      }
    };

    updateActivity();
    const interval = setInterval(updateActivity, 2 * 60 * 1000);
    return () => clearInterval(interval);
  }, []);

  const { data: publicServers = [] } = useQuery({
    queryKey: ['publicServers'],
    queryFn: async () => {
      return await base44.entities.Server.filter({ is_public: true }, '-created_date');
    },
    staleTime: 300000,
  });

  const { data: myMemberships = [] } = useQuery({
    queryKey: ['myMemberships', user?.id],
    queryFn: async () => {
      if (!user?.id) return [];
      return await base44.entities.ServerMember.filter({ user_id: user.id });
    },
    enabled: !!user?.id,
  });

  const { data: totalUsers = 0 } = useQuery({
    queryKey: ['totalUsers'],
    queryFn: async () => {
      const users = await base44.entities.User.list();
      return users.length;
    },
    staleTime: 60000,
  });

  const joinServerMutation = useMutation({
    mutationFn: async (server) => {
      if (!user) return;
      
      await base44.entities.ServerMember.create({
        server_id: server.id,
        server_name: server.name,
        user_id: user.id,
        user_name: user.username || user.full_name,
        user_profile_picture: user.profile_picture,
        is_owner: false,
      });

      await base44.entities.Server.update(server.id, {
        member_count: (server.member_count || 1) + 1
      });

      await base44.entities.Message.create({
        content: `👋 ${user.username || user.full_name} joined the server`,
        sender_id: user.id,
        sender_name: user.username || user.full_name,
        sender_profile_picture: user.profile_picture,
        server_id: server.id,
        is_dm: false,
      });
    },
    onSuccess: (_, server) => {
      queryClient.invalidateQueries({ queryKey: ['myMemberships'] });
      queryClient.invalidateQueries({ queryKey: ['myServers'] });
      queryClient.invalidateQueries({ queryKey: ['publicServers'] });
      navigate(createPageUrl("ServerChat") + `?id=${server.id}`);
    },
  });

  const filteredServers = publicServers
    .filter(server => 
      server.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      server.description?.toLowerCase().includes(searchQuery.toLowerCase())
    )
    .sort((a, b) => {
      // First, prioritize servers with icons
      const aHasIcon = !!a.server_picture;
      const bHasIcon = !!b.server_picture;
      
      if (aHasIcon && !bHasIcon) return -1;
      if (!aHasIcon && bHasIcon) return 1;
      
      // Then sort by a mix of member count and activity
      const aScore = (a.member_count || 1) * 2 + (new Date(a.updated_date || a.created_date).getTime() / 1000000);
      const bScore = (b.member_count || 1) * 2 + (new Date(b.updated_date || b.created_date).getTime() / 1000000);
      
      return bScore - aScore;
    });

  const isAlreadyMember = (serverId) => {
    return myMemberships.some(m => m.server_id === serverId);
  };

  return (
    <div className="h-full overflow-auto bg-gradient-to-br from-slate-900 via-purple-900/20 to-slate-900">
      <div className="max-w-7xl mx-auto p-8">
        <div className="mb-8">
          <h1 className="text-4xl font-bold text-white mb-2">{t('discover')}</h1>
          <p className="text-white/60">{t('publicServersDesc')}</p>
        </div>

        <div className="flex gap-4 mb-8 border-b border-white/10">
          <button
            onClick={() => setActiveTab('servers')}
            className={`pb-4 px-6 font-semibold transition-colors relative ${
              activeTab === 'servers' 
                ? 'text-purple-400' 
                : 'text-white/60 hover:text-white'
            }`}
          >
            Servers
            {activeTab === 'servers' && (
              <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-purple-400"></div>
            )}
          </button>
          <button
            onClick={() => setActiveTab('themes')}
            className={`pb-4 px-6 font-semibold transition-colors relative ${
              activeTab === 'themes' 
                ? 'text-purple-400' 
                : 'text-white/60 hover:text-white'
            }`}
          >
            {t('themes')}
            {activeTab === 'themes' && (
              <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-purple-400"></div>
            )}
          </button>
          <button
            onClick={() => setActiveTab('bots')}
            className={`pb-4 px-6 font-semibold transition-colors relative ${
              activeTab === 'bots' 
                ? 'text-purple-400' 
                : 'text-white/60 hover:text-white'
            }`}
          >
            {t('bots')}
            {activeTab === 'bots' && (
              <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-purple-400"></div>
            )}
          </button>
        </div>

        {activeTab === 'servers' && (
          <>
            <div className="relative max-w-xl mb-6">
              <Search className="absolute left-4 top-1/2 transform -translate-y-1/2 w-5 h-5 text-white/40" />
              <Input
                placeholder={t('searchServers')}
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-12 bg-white/5 border-white/10 text-white placeholder:text-white/40 h-12 rounded-xl"
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8">
              <Card className="bg-white/5 border-white/10 backdrop-blur-sm">
                <CardContent className="p-4 flex items-center gap-4">
                  <div className="w-12 h-12 bg-gradient-to-br from-purple-500 to-pink-500 rounded-xl flex items-center justify-center">
                    <TrendingUp className="w-6 h-6 text-white" />
                  </div>
                  <div>
                    <p className="text-2xl font-bold text-white">{publicServers.length}</p>
                    <p className="text-sm text-white/60">{t('totalServers')}</p>
                  </div>
                </CardContent>
              </Card>

              <Card className="bg-white/5 border-white/10 backdrop-blur-sm">
                <CardContent className="p-4 flex items-center gap-4">
                  <div className="w-12 h-12 bg-gradient-to-br from-blue-500 to-cyan-500 rounded-xl flex items-center justify-center">
                    <Users className="w-6 h-6 text-white" />
                  </div>
                  <div>
                    <p className="text-2xl font-bold text-white">
                      {totalUsers}
                    </p>
                    <p className="text-sm text-white/60">{t('rocketYapUsers')}</p>
                  </div>
                </CardContent>
              </Card>

              <Card className="bg-white/5 border-white/10 backdrop-blur-sm">
                <CardContent className="p-4 flex items-center gap-4">
                  <div className="w-12 h-12 bg-gradient-to-br from-orange-500 to-red-500 rounded-xl flex items-center justify-center">
                    <Crown className="w-6 h-6 text-white" />
                  </div>
                  <div>
                    <p className="text-2xl font-bold text-white">{myMemberships.length}</p>
                    <p className="text-sm text-white/60">{t('joinedServers')}</p>
                  </div>
                </CardContent>
              </Card>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {filteredServers.map((server) => {
                const alreadyMember = isAlreadyMember(server.id);
                return (
                  <Card 
                    key={server.id}
                    className="bg-white/5 border-white/10 hover:bg-white/10 transition-all backdrop-blur-sm group"
                  >
                    <CardHeader>
                      <div className="flex items-start gap-3 mb-2">
                        {server.server_picture ? (
                          <img 
                            src={server.server_picture}
                            alt="Server"
                            className="w-12 h-12 rounded-xl object-cover flex-shrink-0"
                          />
                        ) : (
                          <div className="w-12 h-12 bg-gradient-to-br from-purple-500 to-blue-500 rounded-xl flex items-center justify-center flex-shrink-0">
                            <Hash className="w-6 h-6 text-white" />
                          </div>
                        )}
                        <div className="flex-1 min-w-0">
                          <div className="flex items-start justify-between">
                            <CardTitle className="text-white flex items-center gap-2">
                              {server.name}
                              {server.owner_id === user?.id && (
                                <Crown className="w-4 h-4 text-yellow-400" />
                              )}
                            </CardTitle>
                            {alreadyMember && (
                              <Badge className="bg-green-500/20 text-green-400 border-green-500/30">
                                Joined
                              </Badge>
                            )}
                          </div>
                        </div>
                      </div>
                      <CardDescription className="text-white/60 line-clamp-2 min-h-[2.5rem]">
                        {server.description || "No description provided"}
                      </CardDescription>
                    </CardHeader>
                    <CardContent>
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2 text-sm text-white/60">
                          <Users className="w-4 h-4" />
                          <span>{server.member_count || 1} members</span>
                        </div>
                        {alreadyMember ? (
                          <Button
                            size="sm"
                            onClick={() => navigate(createPageUrl("ServerChat") + `?id=${server.id}`)}
                            className="bg-white/10 hover:bg-white/20 text-white"
                          >
                            Open
                          </Button>
                        ) : (
                          <Button
                            size="sm"
                            onClick={() => joinServerMutation.mutate(server)}
                            disabled={joinServerMutation.isPending}
                            className="bg-gradient-to-r from-purple-500 to-pink-500 hover:from-purple-600 hover:to-pink-600"
                          >
                            Join
                          </Button>
                        )}
                      </div>
                      <div className="mt-3 pt-3 border-t border-white/10">
                        <p className="text-xs text-white/50">
                          Created by <span className="text-white/70">{server.owner_name}</span>
                        </p>
                      </div>
                    </CardContent>
                  </Card>
                );
              })}
            </div>

            {filteredServers.length === 0 && (
              <div className="text-center py-20">
                <Compass className="w-24 h-24 text-white/20 mx-auto mb-6" />
                <h3 className="text-2xl font-semibold text-white mb-2">
                  {searchQuery ? t('noServersFound') : t('noServersYet')}
                </h3>
                <p className="text-white/60">
                  {searchQuery ? t('tryDifferentSearch') : t('beFirstToCreate')}
                </p>
              </div>
            )}
          </>
        )}

        {activeTab === 'themes' && <Themes />}

        {activeTab === 'bots' && (
          <div className="text-center py-12">
            <Bot className="w-16 h-16 text-purple-400 mx-auto mb-4" />
            <h3 className="text-2xl font-semibold text-white mb-2">{t('botsComingSoon')}</h3>
            <p className="text-white/60 mb-6">{t('botsBeingPrepared')}</p>
            <Button
              onClick={() => navigate(createPageUrl("DiscoverBots"))}
              className="bg-gradient-to-r from-green-500 to-emerald-500 hover:from-green-600 hover:to-emerald-600"
            >
              <Bot className="w-4 h-4 mr-2" />
              {t('goToBotsPage')}
            </Button>
          </div>
        )}
      </div>
    </div>
  );
}