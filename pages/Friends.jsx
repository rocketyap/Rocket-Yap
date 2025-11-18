import React, { useState, useEffect } from "react";
import { base44 } from "@/api/base44Client";
import { useQuery } from "@tanstack/react-query";
import { Users, MessageCircle, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import UserProfileButton from "../components/profile/UserProfileButton";
import { useNavigate } from "react-router-dom";
import { createPageUrl } from "@/utils";

export default function Friends() {
  const navigate = useNavigate();
  const [user, setUser] = useState(null);
  const [searchQuery, setSearchQuery] = useState("");

  useEffect(() => {
    base44.auth.me().then(setUser).catch(() => {});
  }, []);

  const { data: allUsers = [] } = useQuery({
    queryKey: ['allUsers'],
    queryFn: async () => {
      return await base44.entities.User.list();
    },
    staleTime: 60000,
  });

  const friendIds = user?.friend_ids || [];
  const friends = allUsers.filter(u => friendIds.includes(u.id));

  const filteredFriends = friends.filter(friend => {
    const username = friend.username || friend.full_name || "";
    return username.toLowerCase().includes(searchQuery.toLowerCase());
  });

  const handleMessage = (friendId) => {
    navigate(createPageUrl("DirectMessages"));
    setTimeout(() => {
      window.dispatchEvent(new CustomEvent('selectDMConversation', {
        detail: { userId: friendId }
      }));
    }, 100);
  };

  return (
    <div className="h-full overflow-auto bg-gradient-to-br from-slate-900 via-blue-900/20 to-slate-900">
      <div className="max-w-5xl mx-auto p-8">
        <div className="mb-8">
          <div className="flex items-center gap-3 mb-4">
            <div className="w-12 h-12 bg-gradient-to-br from-blue-500 to-cyan-500 rounded-2xl flex items-center justify-center">
              <Users className="w-6 h-6 text-white" />
            </div>
            <div>
              <h1 className="text-4xl font-bold text-white">Friends</h1>
              <p className="text-white/60">{friends.length} friend{friends.length !== 1 ? 's' : ''}</p>
            </div>
          </div>

          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-white/40" />
            <Input
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search friends..."
              className="pl-10 bg-white/5 border-white/10 text-white placeholder:text-white/40"
            />
          </div>
        </div>

        <Card className="bg-white/5 border-white/10 backdrop-blur-sm">
          <CardContent className="p-6">
            {filteredFriends.length > 0 ? (
              <div className="space-y-3">
                {filteredFriends.map((friend) => (
                  <div key={friend.id} className="bg-white/5 rounded-lg p-4 border border-white/10">
                    <div className="flex items-center gap-3">
                      <UserProfileButton
                        targetUser={{
                          id: friend.id,
                          name: friend.username || friend.full_name,
                          username: friend.username || friend.full_name,
                          profile_picture: friend.profile_picture
                        }}
                        currentUser={user}
                      >
                        {friend.profile_picture ? (
                          <img
                            src={friend.profile_picture}
                            alt="Profile"
                            className="w-12 h-12 rounded-full object-cover cursor-pointer"
                          />
                        ) : (
                          <div className="w-12 h-12 bg-gradient-to-br from-blue-500 to-cyan-500 rounded-full flex items-center justify-center cursor-pointer">
                            <span className="text-white font-semibold">
                              {(friend.username || friend.full_name)?.[0] || 'U'}
                            </span>
                          </div>
                        )}
                      </UserProfileButton>
                      <div className="flex-1 min-w-0">
                        <p className="font-medium text-white truncate">
                          {friend.username || friend.full_name}
                        </p>
                        {friend.status && (
                          <p className="text-xs text-white/50 truncate">{friend.status}</p>
                        )}
                      </div>
                      <Button
                        size="sm"
                        onClick={() => handleMessage(friend.id)}
                        className="bg-blue-500/20 hover:bg-blue-500/30 text-blue-400 border border-blue-500/30"
                      >
                        <MessageCircle className="w-4 h-4 mr-2" />
                        Message
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-12">
                <Users className="w-16 h-16 text-white/20 mx-auto mb-4" />
                <p className="text-white/60">
                  {searchQuery ? "No friends found" : "No friends yet"}
                </p>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}