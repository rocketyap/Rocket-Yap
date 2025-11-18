import React, { useState, useEffect } from "react";
import { base44 } from "@/api/base44Client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useNavigate, useSearchParams } from "react-router-dom";
import { createPageUrl } from "@/utils";
import { Plus, Crown, Users, Lock, Globe, Hash } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import CreateServerModal from "../components/home/CreateServerModal";

export default function Home() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [user, setUser] = useState(null);
  const [showCreateModal, setShowCreateModal] = useState(false);

  useEffect(() => {
    base44.auth.me().then(setUser).catch(() => {});
  }, []);

  useEffect(() => {
    if (searchParams.get('create') === 'true') {
      setShowCreateModal(true);
    }
  }, [searchParams]);

  const { data: myServers = [] } = useQuery({
    queryKey: ['myServers', user?.id],
    queryFn: async () => {
      if (!user?.id) return [];
      return await base44.entities.ServerMember.filter({ user_id: user.id }, '-created_date');
    },
    enabled: !!user?.id,
    staleTime: 120000,
    gcTime: 300000,
  });

  const { data: serverDetails = [] } = useQuery({
    queryKey: ['serverDetails', myServers],
    queryFn: async () => {
      if (myServers.length === 0) return [];
      const serverIds = new Set(myServers.map(m => m.server_id));
      const allServers = await base44.entities.Server.list();
      return allServers.filter(s => serverIds.has(s.id));
    },
    enabled: myServers.length > 0,
    staleTime: 120000,
    gcTime: 300000,
  });

  return (
    <div className="h-full overflow-auto bg-gradient-to-br from-slate-900 via-purple-900/20 to-slate-900">
      <div className="max-w-7xl mx-auto p-8">
        <div className="mb-8">
          <h1 className="text-4xl font-bold text-white mb-2">My Servers</h1>
          <p className="text-white/60">Your chat rooms and communities</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          <Card 
            className="bg-white/5 border-white/10 hover:bg-white/10 transition-all cursor-pointer group backdrop-blur-sm"
            onClick={() => setShowCreateModal(true)}
          >
            <CardContent className="p-8 flex flex-col items-center justify-center h-48">
              <div className="w-16 h-16 bg-gradient-to-br from-purple-500 to-pink-500 rounded-2xl flex items-center justify-center mb-4 group-hover:scale-110 transition-transform">
                <Plus className="w-8 h-8 text-white" />
              </div>
              <h3 className="text-lg font-semibold text-white">Create Server</h3>
              <p className="text-sm text-white/60 text-center mt-2">Start a new chat room</p>
            </CardContent>
          </Card>

          {serverDetails.map((server) => {
            const membership = myServers.find(m => m.server_id === server.id);
            return (
              <Card 
                key={server.id}
                className="bg-white/5 border-white/10 hover:bg-white/10 transition-all cursor-pointer group backdrop-blur-sm"
                onClick={() => navigate(createPageUrl("ServerChat") + `?id=${server.id}`)}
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
                          {membership?.is_owner && <Crown className="w-4 h-4 text-yellow-400" />}
                        </CardTitle>
                        <div className="flex items-center gap-1 text-xs text-white/60">
                          {server.is_public ? (
                            <Globe className="w-3 h-3" />
                          ) : (
                            <Lock className="w-3 h-3" />
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                  <CardDescription className="text-white/60 line-clamp-2">
                    {server.description || "No description"}
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="flex items-center justify-between text-sm">
                    <div className="flex items-center gap-2 text-white/60">
                      <Users className="w-4 h-4" />
                      <span>{server.member_count || 1} members</span>
                    </div>
                    {membership?.is_owner && (
                      <span className="text-xs text-purple-400">Owner</span>
                    )}
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>

        {serverDetails.length === 0 && (
          <div className="text-center py-20">
            <div className="w-24 h-24 bg-white/5 rounded-3xl flex items-center justify-center mx-auto mb-6">
              <Plus className="w-12 h-12 text-white/40" />
            </div>
            <h3 className="text-2xl font-semibold text-white mb-2">No servers yet</h3>
            <p className="text-white/60 mb-6">Create your first server or discover public ones</p>
            <div className="flex gap-3 justify-center">
              <Button 
                onClick={() => setShowCreateModal(true)}
                className="bg-gradient-to-r from-purple-500 to-pink-500 hover:from-purple-600 hover:to-pink-600"
              >
                <Plus className="w-4 h-4 mr-2" />
                Create Server
              </Button>
              <Button 
                variant="outline"
                onClick={() => navigate(createPageUrl("Discover"))}
                className="border-white/20 text-white hover:bg-white/10"
              >
                <Globe className="w-4 h-4 mr-2" />
                Discover Servers
              </Button>
            </div>
          </div>
        )}
      </div>

      <CreateServerModal 
        open={showCreateModal}
        onClose={() => {
          setShowCreateModal(false);
          navigate(createPageUrl("Home"));
        }}
        user={user}
      />
    </div>
  );
}