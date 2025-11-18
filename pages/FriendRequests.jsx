
import React, { useState, useEffect, useRef } from "react";
import { base44 } from "@/api/base44Client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { UserPlus, UserCheck, UserX, Mail, Inbox } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import UserProfileButton from "../components/profile/UserProfileButton";
import { useNotifications } from "../components/notifications/useNotifications";
import { toast } from "sonner";

export default function FriendRequests() {
  const queryClient = useQueryClient();
  const [user, setUser] = useState(null);
  const lastFRCountRef = useRef(0);
  const { sendNotification } = useNotifications();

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

  const { data: incomingRequests = [] } = useQuery({
    queryKey: ['incomingFriendRequests', user?.id],
    queryFn: async () => {
      if (!user?.id) return [];
      return await base44.entities.FriendRequest.filter({
        recipient_id: user.id,
        status: 'pending'
      }, '-created_date');
    },
    enabled: !!user?.id,
    staleTime: 60000,
  });

  const { data: outgoingRequests = [] } = useQuery({
    queryKey: ['outgoingFriendRequests', user?.id],
    queryFn: async () => {
      if (!user?.id) return [];
      return await base44.entities.FriendRequest.filter({
        sender_id: user.id,
        status: 'pending'
      }, '-created_date');
    },
    enabled: !!user?.id,
    staleTime: 60000,
  });

  const { data: allUsers = [] } = useQuery({
    queryKey: ['allUsers'],
    queryFn: async () => {
      return await base44.entities.User.list();
    },
    staleTime: 300000,
  });

  useEffect(() => {
    if (!user || incomingRequests.length === 0) return;
    
    if (lastFRCountRef.current === 0) {
      lastFRCountRef.current = incomingRequests.length;
      return;
    }
    
    if (incomingRequests.length > lastFRCountRef.current) {
      const newRequests = incomingRequests.slice(0, incomingRequests.length - lastFRCountRef.current);
      
      newRequests.forEach(req => {
        sendNotification(
          `New friend request from ${req.sender_name}`,
          'Wants to connect with you',
          null
        );
      });
      
      lastFRCountRef.current = incomingRequests.length;
    }
  }, [incomingRequests, user, sendNotification]);

  const acceptRequestMutation = useMutation({
    mutationFn: async (request) => {
      await base44.entities.FriendRequest.update(request.id, { status: 'accepted' });
      
      const currentFriends = user.friend_ids || [];
      await base44.auth.updateMe({
        friend_ids: [...currentFriends, request.sender_id]
      });

      await base44.entities.Message.create({
        content: "",
        sender_id: user.id,
        sender_name: user.username || user.full_name,
        sender_profile_picture: user.profile_picture,
        dm_recipient_id: request.sender_id,
        dm_recipient_name: request.sender_name,
        dm_recipient_profile_picture: null,
        is_dm: true,
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['incomingFriendRequests'] });
      queryClient.invalidateQueries({ queryKey: ['allDMs'] });
      base44.auth.me().then(setUser);
      toast.success("Friend request accepted!");
    },
  });

  const declineRequestMutation = useMutation({
    mutationFn: async (requestId) => {
      await base44.entities.FriendRequest.update(requestId, { status: 'declined' });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['incomingFriendRequests'] });
    },
  });

  const cancelRequestMutation = useMutation({
    mutationFn: async (requestId) => {
      await base44.entities.FriendRequest.delete(requestId);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['outgoingFriendRequests'] });
    },
  });

  const getUserInfo = (id) => {
    return allUsers.find(u => u.id === id);
  };
  
  const getDisplayName = (userInfo, fallbackName) => {
    return userInfo?.username || userInfo?.full_name || fallbackName || 'User';
  };

  return (
    <div className="h-full overflow-auto bg-gradient-to-br from-slate-900 via-green-900/20 to-slate-900">
      <div className="max-w-5xl mx-auto p-8">
        <div className="mb-8">
          <div className="flex items-center gap-3 mb-4">
            <div className="w-12 h-12 bg-gradient-to-br from-green-500 to-emerald-500 rounded-2xl flex items-center justify-center">
              <UserPlus className="w-6 h-6 text-white" />
            </div>
            <div>
              <h1 className="text-4xl font-bold text-white">Friend Requests</h1>
              <p className="text-white/60">Manage your friend connections</p>
            </div>
          </div>
        </div>

        <div className="grid md:grid-cols-2 gap-6">
          <Card className="bg-white/5 border-white/10 backdrop-blur-sm">
            <CardHeader>
              <CardTitle className="text-white flex items-center gap-2">
                <Inbox className="w-5 h-5" />
                Incoming Requests ({incomingRequests.length})
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {incomingRequests.map((request) => {
                const senderInfo = getUserInfo(request.sender_id);
                const displayName = getDisplayName(senderInfo, request.sender_name);
                return (
                  <div key={request.id} className="bg-white/5 rounded-lg p-4 border border-white/10">
                    <div className="flex items-center gap-3 mb-3">
                      <UserProfileButton
                        targetUser={{
                          id: request.sender_id,
                          name: displayName,
                          username: displayName,
                          profile_picture: senderInfo?.profile_picture
                        }}
                        currentUser={user}
                      >
                        {senderInfo?.profile_picture ? (
                          <img
                            src={senderInfo.profile_picture}
                            alt="Profile"
                            className="w-12 h-12 rounded-full object-cover cursor-pointer"
                          />
                        ) : (
                          <div className="w-12 h-12 bg-gradient-to-br from-green-500 to-emerald-500 rounded-full flex items-center justify-center cursor-pointer">
                            <span className="text-white font-semibold">
                              {displayName[0]}
                            </span>
                          </div>
                        )}
                      </UserProfileButton>
                      <div className="flex-1 min-w-0">
                        <p className="font-medium text-white truncate">
                          {displayName}
                        </p>
                      </div>
                    </div>
                    <div className="flex gap-2">
                      <Button
                        size="sm"
                        onClick={() => acceptRequestMutation.mutate(request)}
                        disabled={acceptRequestMutation.isPending}
                        className="flex-1 bg-green-500/20 hover:bg-green-500/30 text-green-400 border border-green-500/30"
                      >
                        <UserCheck className="w-4 h-4 mr-2" />
                        Accept
                      </Button>
                      <Button
                        size="sm"
                        onClick={() => declineRequestMutation.mutate(request.id)}
                        disabled={declineRequestMutation.isPending}
                        className="flex-1 bg-red-500/20 hover:bg-red-500/30 text-red-400 border border-red-500/30"
                      >
                        <UserX className="w-4 h-4 mr-2" />
                        Decline
                      </Button>
                    </div>
                  </div>
                );
              })}
              {incomingRequests.length === 0 && (
                <div className="text-center py-12">
                  <Mail className="w-16 h-16 text-white/20 mx-auto mb-4" />
                  <p className="text-white/60">No incoming requests</p>
                </div>
              )}
            </CardContent>
          </Card>

          <Card className="bg-white/5 border-white/10 backdrop-blur-sm">
            <CardHeader>
              <CardTitle className="text-white flex items-center gap-2">
                <Mail className="w-5 h-5" />
                Sent Requests ({outgoingRequests.length})
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {outgoingRequests.map((request) => {
                const recipientInfo = getUserInfo(request.recipient_id);
                const displayName = getDisplayName(recipientInfo, request.recipient_name);
                return (
                  <div key={request.id} className="bg-white/5 rounded-lg p-4 border border-white/10">
                    <div className="flex items-center gap-3 mb-3">
                      <UserProfileButton
                        targetUser={{
                          id: request.recipient_id,
                          name: displayName,
                          username: displayName,
                          profile_picture: recipientInfo?.profile_picture
                        }}
                        currentUser={user}
                      >
                        {recipientInfo?.profile_picture ? (
                          <img
                            src={recipientInfo.profile_picture}
                            alt="Profile"
                            className="w-12 h-12 rounded-full object-cover cursor-pointer"
                          />
                        ) : (
                          <div className="w-12 h-12 bg-gradient-to-br from-blue-500 to-cyan-500 rounded-full flex items-center justify-center cursor-pointer">
                            <span className="text-white font-semibold">
                              {displayName[0]}
                            </span>
                          </div>
                        )}
                      </UserProfileButton>
                      <div className="flex-1 min-w-0">
                        <p className="font-medium text-white truncate">
                          {displayName}
                        </p>
                      </div>
                    </div>
                    <Button
                      size="sm"
                      onClick={() => cancelRequestMutation.mutate(request.id)}
                      disabled={cancelRequestMutation.isPending}
                      className="w-full bg-red-500/20 hover:bg-red-500/30 text-red-400 border border-red-500/30"
                    >
                      <UserX className="w-4 h-4 mr-2" />
                      Cancel Request
                    </Button>
                  </div>
                );
              })}
              {outgoingRequests.length === 0 && (
                <div className="text-center py-12">
                  <Mail className="w-16 h-16 text-white/20 mx-auto mb-4" />
                  <p className="text-white/60">No outgoing requests</p>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
