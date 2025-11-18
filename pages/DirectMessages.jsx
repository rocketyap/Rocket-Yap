import React, { useState, useEffect, useRef, useCallback } from "react";
import { base44 } from "@/api/base44Client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { MessageCircle, Send, User, Loader2, Mail, Paperclip, X, Phone, ArrowDownCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { ScrollArea } from "@/components/ui/scroll-area";
import { format } from "date-fns";
import { Card } from "@/components/ui/card";
import { toast } from "sonner";
import UserContextMenu from "../components/profile/UserContextMenu";
import UserProfileButton from "../components/profile/UserProfileButton";

import EmojiPicker from "../components/chat/EmojiPicker";
import MessageContent from "../components/chat/MessageContent";
import UnreadIndicator from "../components/notifications/UnreadIndicator";
import VoiceCallModal from "../components/voice/VoiceCallModal";
import { useNotifications } from "../components/notifications/useNotifications";
import { sanitizeInput, limitLength } from "../components/security/sanitize";
import { cn } from "@/lib/utils"; // Assuming cn utility is available
import TypingIndicator from "../components/chat/TypingIndicator"; // New import
import CombinedInput from "../components/chat/CombinedInput"; // New import

export default function DirectMessages() {
  const queryClient = useQueryClient();
  const [user, setUser] = useState(null);
  const [selectedUser, setSelectedUser] = useState(null);
  const [message, setMessage] = useState("");
  const [uploadingFile, setUploadingFile] = useState(false);
  const [attachedFile, setAttachedFile] = useState(null);
  const [unreadDMs, setUnreadDMs] = useState(new Set());
  const [showVoiceCall, setShowVoiceCall] = useState(false);
  const messagesEndRef = useRef(null);
  const fileInputRef = useRef(null);
  const lastDMCountRef = useRef(0);
  const { sendNotification } = useNotifications();

  // New state and refs for typing indicators and scroll
  const [isTyping, setIsTyping] = useState(false);
  const typingIndicatorRef = useRef(null);
  const typingTimeoutRef = useRef(null);
  const scrollAreaRef = useRef(null);
  const [showScrollToBottom, setShowScrollToBottom] = useState(false);
  const [isMobile, setIsMobile] = useState(false); // New state for mobile responsiveness

  useEffect(() => {
    base44.auth.me().then(setUser).catch(() => {});
  }, []);

  useEffect(() => {
    // Detect mobile size
    const handleResize = () => {
      setIsMobile(window.innerWidth < 768); // Common breakpoint for mobile
    };

    handleResize(); // Set initial value
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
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

  const { data: allDMs = [] } = useQuery({
    queryKey: ['allDMs', user?.id],
    queryFn: async () => {
      if (!user?.id) return [];
      const sent = await base44.entities.Message.filter({ sender_id: user.id, is_dm: true }, '-created_date', 50);
      const received = await base44.entities.Message.filter({ dm_recipient_id: user.id, is_dm: true }, '-created_date', 50);
      return [...sent, ...received];
    },
    enabled: !!user?.id,
    refetchInterval: 15000,
    staleTime: 10000,
  });

  const { data: allUsers = [] } = useQuery({
    queryKey: ['allUsers'],
    queryFn: () => base44.entities.User.list(),
    staleTime: 60000,
  });

  const friendIds = user?.friend_ids || [];
  const acceptedFriends = allUsers.filter(u => friendIds.includes(u.id));

  const { data: pendingInvites = [] } = useQuery({
    queryKey: ['pendingInvites', user?.id],
    queryFn: async () => {
      if (!user?.id) return [];
      return await base44.entities.Invite.filter({ invitee_id: user.id, status: 'pending' }, '-created_date');
    },
    enabled: !!user?.id,
    staleTime: 300000,
  });

  const { data: myMemberships = [] } = useQuery({
    queryKey: ['myMemberships', user?.id],
    queryFn: async () => {
      if (!user?.id) return [];
      return await base44.entities.ServerMember.filter({ user_id: user.id });
    },
    enabled: !!user?.id,
    staleTime: 300000,
  });

  const userServerIds = myMemberships.map(m => m.server_id);

  const blockedUserIds = user?.blocked_user_ids || [];
  const filteredDMs = allDMs.filter(dm => 
    !blockedUserIds.includes(dm.sender_id) && 
    !blockedUserIds.includes(dm.dm_recipient_id)
  );

  useEffect(() => {
    if (!user) return;

    const wsUrl = `${window.location.protocol === 'https:' ? 'wss:' : 'ws:'}//${window.location.host}/api/functions/messageWebSocket`;
    
    let ws;
    let reconnectTimeout;

    const connect = () => {
      try {
        ws = new WebSocket(wsUrl);

        ws.onopen = () => {
          console.log('WebSocket connected');
          ws.send(JSON.stringify({ type: 'subscribe', channels: ['dms', `typing_indicator_${user.id}`] })); // Subscribe to typing indicators for user
        };

        ws.onmessage = (event) => {
          try {
            const data = JSON.parse(event.data);
            if (data.type === 'message' && data.data.is_dm) {
              queryClient.setQueryData(['allDMs', user.id], (old = []) => {
                const exists = old.some(m => m.id === data.data.id);
                if (exists) return old;
                return [data.data, ...old];
              });
            } else if (data.type === 'typing_indicator') {
                queryClient.setQueryData(['typingIndicators'], (old = []) => {
                  const newIndicator = data.data;
                  // Remove old indicator for the same user/dm_recipient pair if exists
                  const filteredOld = old.filter(
                    (ind) => !(ind.user_id === newIndicator.user_id && ind.dm_recipient_id === newIndicator.dm_recipient_id)
                  );
                  // Add new indicator if it's not a delete action (no explicit delete message, relying on cleanup)
                  return [...filteredOld, newIndicator];
                });
            }
          } catch (error) {
            console.error('WebSocket message error:', error);
          }
        };

        ws.onerror = (error) => {
          console.error('WebSocket error:', error);
        };

        ws.onclose = () => {
          console.log('WebSocket disconnected, reconnecting...');
          reconnectTimeout = setTimeout(connect, 3000);
        };
      } catch (error) {
        console.error('WebSocket connection error:', error);
        reconnectTimeout = setTimeout(connect, 3000);
      }
    };

    connect();

    return () => {
      if (reconnectTimeout) clearTimeout(reconnectTimeout);
      if (ws) ws.close();
    };
  }, [user, queryClient]);

  useEffect(() => {
    if (!user) return;
    
    const receivedDMs = filteredDMs.filter(dm => dm.dm_recipient_id === user.id);
    
    if (lastDMCountRef.current === 0) {
      lastDMCountRef.current = receivedDMs.length;
      return;
    }
    
    if (receivedDMs.length > lastDMCountRef.current) {
      // Find new messages that were not present in the previous fetch
      const currentDMIds = new Set(allDMs.map(dm => dm.id));
      const previousDMIds = new Set(queryClient.getQueryData(['allDMs', user.id])?.map(dm => dm.id) || []);
      
      const newDMs = receivedDMs.filter(dm => !previousDMIds.has(dm.id) && currentDMIds.has(dm.id));
      
      newDMs.forEach(dm => {
        if (selectedUser?.id === dm.sender_id) return;
        
        sendNotification(
          `New message from ${dm.sender_name}`,
          dm.content || '📎 Sent an attachment',
          dm.sender_profile_picture
        );
      });
      
      lastDMCountRef.current = receivedDMs.length;
    }
  }, [filteredDMs, user, selectedUser, sendNotification, allDMs, queryClient]);

  useEffect(() => {
    if (!user) return;
    
    const newUnreads = new Set(unreadDMs);
    filteredDMs.forEach(dm => {
      if (dm.dm_recipient_id === user.id) {
        if (dm.sender_id !== user.id && dm.sender_id !== selectedUser?.id) {
          newUnreads.add(dm.sender_id);
        }
      }
    });
    
    setUnreadDMs(newUnreads);
  }, [filteredDMs, user, selectedUser]);

  const conversationUsers = React.useMemo(() => {
    if (!user) return [];
    const userMap = new Map();
    
    filteredDMs.forEach(dm => {
      const otherId = dm.sender_id === user.id ? dm.dm_recipient_id : dm.sender_id;
      const otherName = dm.sender_id === user.id ? dm.dm_recipient_name : dm.sender_name;
      const otherProfilePic = dm.sender_id === user.id ? dm.dm_recipient_profile_picture : dm.sender_profile_picture;
      const dmTime = new Date(dm.created_date).getTime();
      
      if (otherId) {
        const existing = userMap.get(otherId);
        if (!existing || dmTime > existing.lastMessageTime) {
          userMap.set(otherId, { 
            id: otherId, 
            name: otherName,
            profile_picture: otherProfilePic,
            username: otherName,
            lastMessageTime: dmTime
          });
        }
      }
    });

    return Array.from(userMap.values()).sort((a, b) => b.lastMessageTime - a.lastMessageTime);
  }, [filteredDMs, user]);

  const currentConversation = React.useMemo(() => {
    if (!selectedUser || !user) return [];
    return filteredDMs.filter(dm => 
      (dm.sender_id === user.id && dm.dm_recipient_id === selectedUser.id) ||
      (dm.sender_id === selectedUser.id && dm.dm_recipient_id === user.id)
    ).sort((a, b) => new Date(a.created_date) - new Date(b.created_date));
  }, [filteredDMs, selectedUser, user]);

  // Typing indicator management - auto-cleanup
  const handleTyping = useCallback(() => {
    if (!user || !selectedUser?.id) return;
    
    if (!isTyping) {
      setIsTyping(true);
      base44.entities.TypingIndicator.create({
        user_id: user.id,
        user_name: user.username || user.full_name,
        dm_recipient_id: selectedUser.id,
        is_dm: true
      }).then(indicator => {
        typingIndicatorRef.current = indicator;
      }).catch(() => {
        setIsTyping(false);
      });
    }
    
    if (typingTimeoutRef.current) {
      clearTimeout(typingTimeoutRef.current);
    }
    
    typingTimeoutRef.current = setTimeout(() => {
      setIsTyping(false);
      if (typingIndicatorRef.current) {
        base44.entities.TypingIndicator.delete(typingIndicatorRef.current.id).catch(() => {});
        typingIndicatorRef.current = null;
      }
    }, 2000);
  }, [user, selectedUser, isTyping]);

  useEffect(() => {
    return () => {
      if (typingIndicatorRef.current) {
        base44.entities.TypingIndicator.delete(typingIndicatorRef.current.id).catch(() => {});
      }
      if (typingTimeoutRef.current) {
        clearTimeout(typingTimeoutRef.current);
      }
    };
  }, []);

  // Cleanup stale typing indicators
  useEffect(() => {
    if (!user || !selectedUser?.id) return;
    
    const cleanupStaleIndicators = async () => {
      try {
        const allIndicators = await base44.entities.TypingIndicator.filter({ 
          is_dm: true,
          dm_recipient_id: user.id // Only concerned with indicators for the current user's DMs
        });
        const staleIndicators = allIndicators.filter(indicator => {
          const age = Date.now() - new Date(indicator.created_date).getTime();
          return age > 5000;
        });
        await Promise.all(staleIndicators.map(i => base44.entities.TypingIndicator.delete(i.id)));
      } catch (err) {
        // console.error("Failed to clean up stale typing indicators:", err);
      }
    };
    
    cleanupStaleIndicators();
    const interval = setInterval(cleanupStaleIndicators, 10000);
    return () => clearInterval(interval);
  }, [user, selectedUser]);

  const sendMessageMutation = useMutation({
    mutationFn: async ({ content, file_url }) => {
      await base44.auth.updateMe({
        last_active: new Date().toISOString()
      });

      const sanitizedContent = limitLength(sanitizeInput(content), 2000);

      const newMessage = await base44.entities.Message.create({
        content: sanitizedContent,
        sender_id: user.id,
        sender_name: user.username || user.full_name,
        sender_profile_picture: user.profile_picture,
        dm_recipient_id: selectedUser.id,
        dm_recipient_name: selectedUser.username || selectedUser.name,
        dm_recipient_profile_picture: selectedUser.profile_picture,
        is_dm: true,
        file_url,
      });

      queryClient.setQueryData(['allDMs', user.id], (old) => [newMessage, ...(old || [])]);
      return newMessage;
    },
    onSuccess: () => {
      setMessage("");
      setAttachedFile(null);
      // Invalidate allDMs to trigger refetch for other conversations, but update data immediately for current
      queryClient.invalidateQueries({ queryKey: ['allDMs'] });
      
      // Stop typing indicator after sending message
      if (typingIndicatorRef.current) {
        base44.entities.TypingIndicator.delete(typingIndicatorRef.current.id).catch(() => {});
        typingIndicatorRef.current = null;
        setIsTyping(false);
        clearTimeout(typingTimeoutRef.current);
      }
      
      setTimeout(() => {
        if (messagesEndRef.current) {
          messagesEndRef.current.scrollIntoView({ behavior: "smooth", block: "end" });
        }
      }, 100);
    },
  });

  const acceptInviteMutation = useMutation({
    mutationFn: async (invite) => {
      await base44.entities.Invite.update(invite.id, { status: 'accepted' });
      
      await base44.entities.ServerMember.create({
        server_id: invite.server_id,
        server_name: invite.server_name,
        user_id: user.id,
        user_name: user.username || user.full_name,
        user_profile_picture: user.profile_picture,
        is_owner: false,
      });

      const servers = await base44.entities.Server.filter({ id: invite.server_id });
      if (servers[0]) {
        await base44.entities.Server.update(invite.server_id, {
          member_count: (servers[0].member_count || 1) + 1
        });
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['pendingInvites'] });
      queryClient.invalidateQueries({ queryKey: ['myServers'] });
    },
  });

  const declineInviteMutation = useMutation({
    mutationFn: async (inviteId) => {
      await base44.entities.Invite.update(inviteId, { status: 'declined' });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['pendingInvites'] });
    },
  });

  const handleFileSelect = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 10 * 1024 * 1024) {
      toast.error("File size must be less than 10MB");
      return;
    }

    setUploadingFile(true);
    try {
      const { file_url } = await base44.integrations.Core.UploadFile({ file });
      setAttachedFile({ name: file.name, url: file_url });
      toast.success("File attached!");
    } catch (error) {
      toast.error("Failed to upload file");
    } finally {
      setUploadingFile(false);
    }
  };

  const handlePaste = async (e) => {
    const items = e.clipboardData?.items;
    if (!items) return;

    for (const item of items) {
      if (item.type.indexOf('image') !== -1) {
        e.preventDefault();
        const file = item.getAsFile();
        if (!file) continue;

        if (file.size > 10 * 1024 * 1024) {
          toast.error("Image size must be less than 10MB");
          return;
        }

        setUploadingFile(true);
        try {
          const { file_url } = await base44.integrations.Core.UploadFile({ file });
          setAttachedFile({ name: file.name || 'pasted-image.png', url: file_url });
          toast.success("Image pasted!");
        } catch (error) {
          toast.error("Failed to upload pasted image");
        } finally {
          setUploadingFile(false);
        }
        break;
      }
    }
  };

  const handleScroll = () => {
    if (scrollAreaRef.current) {
      const { scrollTop, scrollHeight, clientHeight } = scrollAreaRef.current.children[0];
      // Check if scrolled up significantly
      setShowScrollToBottom(scrollHeight - scrollTop - clientHeight > 300);
    }
  };

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
    setShowScrollToBottom(false);
  };

  useEffect(() => {
    if (currentConversation.length > 0) {
      setTimeout(() => {
        if (messagesEndRef.current) {
          messagesEndRef.current.scrollIntoView({ block: "end" });
        }
      }, 100);
    }
  }, [selectedUser]);

  useEffect(() => {
    const handleSelectDMUser = (event) => {
      setSelectedUser(event.detail);
      setUnreadDMs(prev => {
        const newSet = new Set(prev);
        newSet.delete(event.detail.id);
        return newSet;
      });
    };
    window.addEventListener('selectDMUser', handleSelectDMUser);
    return () => window.removeEventListener('selectDMUser', handleSelectDMUser);
  }, []);

  useEffect(() => {
    const handleSelectDMConversation = (event) => {
      const { userId } = event.detail;
      const existingUser = conversationUsers.find(u => u.id === userId);
      if (existingUser) {
        handleSelectUser(existingUser);
      } else {
        const userInfo = allUsers.find(u => u.id === userId);
        if (userInfo) {
          setSelectedUser({ 
            id: userId, 
            name: userInfo.username || userInfo.full_name,
            username: userInfo.username || userInfo.full_name,
            profile_picture: userInfo.profile_picture
          });
        }
      }
      setUnreadDMs(prev => {
        const newSet = new Set(prev);
        newSet.delete(userId);
        return newSet;
      });
    };
    window.addEventListener('selectDMConversation', handleSelectDMConversation);
    return () => window.removeEventListener('selectDMConversation', handleSelectDMConversation);
  }, [conversationUsers, allUsers]);

  const handleSendMessage = (e) => {
    e.preventDefault();
    if ((message.trim() || attachedFile) && user && selectedUser) {
      sendMessageMutation.mutate({
        content: message,
        file_url: attachedFile?.url,
      });
    }
  };

  const handleEmojiSelect = (emoji) => {
    setMessage(prev => prev + emoji);
  };

  const handleSelectUser = (convUser) => {
    setSelectedUser(convUser);
    setUnreadDMs(prev => {
      const newSet = new Set(prev);
      newSet.delete(convUser.id);
      return newSet;
    });
  };

  return (
    <div className="h-full flex bg-slate-900/50">
      <div className={cn(
        "bg-slate-950/70 backdrop-blur-xl border-r border-white/10 flex flex-col",
        isMobile ? "w-full" : "w-80",
        isMobile && selectedUser ? "hidden" : "block" // Hide sidebar if mobile and user is selected
      )}>
        <div className="p-4 border-b border-white/10">
          <h2 className="text-xl font-bold text-white flex items-center gap-2">
            <MessageCircle className="w-5 h-5" />
            Direct Messages
          </h2>
        </div>

        {pendingInvites.length > 0 && (
          <div className="p-4 border-b border-white/10 bg-purple-500/10">
            <h3 className="text-sm font-semibold text-white/70 mb-3">Server Invites</h3>
            <div className="space-y-2">
              {pendingInvites.map((invite) => (
                <Card key={invite.id} className="bg-white/5 border-white/10 p-3">
                  <p className="text-sm text-white font-medium mb-1">{invite.server_name}</p>
                  <p className="text-xs text-white/60 mb-2">from {invite.inviter_name}</p>
                  <div className="flex gap-2">
                    <Button
                      size="sm"
                      onClick={() => acceptInviteMutation.mutate(invite)}
                      disabled={acceptInviteMutation.isPending}
                      className="flex-1 bg-green-500/20 hover:bg-green-500/30 text-green-400 h-7"
                    >
                      Accept
                    </Button>
                    <Button
                      size="sm"
                      onClick={() => declineInviteMutation.mutate(invite.id)}
                      disabled={declineInviteMutation.isPending}
                      className="flex-1 bg-red-500/20 hover:bg-red-500/30 text-red-400 h-7"
                    >
                      Decline
                    </Button>
                  </div>
                </Card>
              ))}
            </div>
          </div>
        )}

        <ScrollArea className="flex-1">
          <div className="p-2">
            {conversationUsers.map((convUser) => (
              <div key={convUser.id} className="relative">
                <button
                  onClick={() => handleSelectUser(convUser)}
                  className={`w-full p-3 rounded-lg flex items-center gap-3 transition-all ${
                    selectedUser?.id === convUser.id
                      ? 'bg-white/10 text-white'
                      : 'text-white/70 hover:bg-white/5 hover:text-white'
                  }`}
                >
                  {convUser.profile_picture ? (
                    <img 
                      src={convUser.profile_picture}
                      alt="Profile"
                      onError={(e) => { e.target.style.display = 'none'; e.target.nextElementSibling.style.display = 'flex'; }}
                      className="w-10 h-10 rounded-full object-cover flex-shrink-0"
                    />
                  ) : null}
                  <div className="w-10 h-10 bg-gradient-to-br from-blue-500 to-cyan-500 rounded-full flex items-center justify-center flex-shrink-0" style={{ display: convUser.profile_picture ? 'none' : 'flex' }}>
                    <span className="text-white font-semibold text-sm">
                      {(convUser.username || convUser.name)?.[0] || 'U'}
                    </span>
                  </div>
                  <div className="flex-1 min-w-0 text-left">
                    <p className="font-medium truncate">{convUser.username || convUser.name}</p>
                  </div>
                </button>
                {unreadDMs.has(convUser.id) && (
                  <div className="absolute left-2 top-1/2 transform -translate-y-1/2 pointer-events-none">
                    <UnreadIndicator />
                  </div>
                )}
              </div>
            ))}
            {conversationUsers.length === 0 && (
              <p className="text-center text-white/40 text-sm py-8">No conversations yet</p>
            )}
          </div>
        </ScrollArea>
      </div>

      {selectedUser && (
        <div className={cn(
          "flex flex-col bg-slate-900/50",
          isMobile ? "absolute inset-0 z-30" : "flex-1"
        )}>
          <div className="bg-slate-950/70 backdrop-blur-xl border-b border-white/10 p-4 flex items-center justify-between">
            <div className="flex items-center gap-3">
              {isMobile && (
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => setSelectedUser(null)}
                  className="text-white/70 hover:text-white hover:bg-white/10 mr-2"
                >
                  <X className="w-5 h-5" />
                </Button>
              )}
              {selectedUser.profile_picture ? (
                <img 
                  src={selectedUser.profile_picture}
                  alt="Profile"
                  onError={(e) => { e.target.style.display = 'none'; e.target.nextElementSibling.style.display = 'flex'; }}
                  className="w-10 h-10 rounded-full object-cover"
                />
              ) : null}
              <div className="w-10 h-10 bg-gradient-to-br from-blue-500 to-cyan-500 rounded-full flex items-center justify-center" style={{ display: selectedUser.profile_picture ? 'none' : 'flex' }}>
                <span className="text-white font-semibold text-sm">
                  {(selectedUser.username || selectedUser.name)?.[0] || 'U'}
                </span>
              </div>
              <div>
                <h3 className="font-semibold text-white">{selectedUser.username || selectedUser.name}</h3>
              </div>
            </div>
            <Button
              variant="ghost"
              size="icon"
              onClick={() => setShowVoiceCall(true)}
              className="text-white/70 hover:text-white hover:bg-white/10"
            >
              <Phone className="w-5 h-5" />
            </Button>
          </div>

          <ScrollArea className="flex-1 p-4 md:p-6" ref={scrollAreaRef} onScrollCapture={handleScroll}>
            <div className="space-y-4 max-w-4xl mx-auto">
              {currentConversation.filter(msg => msg.content || msg.file_url).map((msg) => {
                const isMe = msg.sender_id === user?.id;
                
                return (
                  <div key={msg.id} className={cn("flex gap-2 md:gap-3 p-2 md:p-3 rounded-lg transition-colors", isMe ? 'flex-row-reverse' : '')} data-message-id={msg.id}>
                    <UserContextMenu 
                      targetUser={{ 
                        id: msg.sender_id, 
                        name: msg.sender_name,
                        username: msg.sender_name,
                        profile_picture: msg.sender_profile_picture
                      }} 
                      currentUser={user}
                    >
                      {msg.sender_profile_picture ? (
                        <img 
                          src={msg.sender_profile_picture}
                          alt="Profile"
                          onError={(e) => { e.target.style.display = 'none'; e.target.nextElementSibling.style.display = 'flex'; }}
                          className="w-8 h-8 md:w-10 md:h-10 rounded-full object-cover flex-shrink-0 cursor-context-menu"
                        />
                      ) : null}
                      <div className="w-8 h-8 md:w-10 md:h-10 bg-gradient-to-br from-blue-500 to-cyan-500 rounded-full flex items-center justify-center flex-shrink-0 cursor-context-menu" style={{ display: msg.sender_profile_picture ? 'none' : 'flex' }}>
                        <span className="text-white font-semibold text-xs md:text-sm">
                          {msg.sender_name?.[0] || 'U'}
                        </span>
                      </div>
                    </UserContextMenu>
                    <div className={`flex-1 ${isMe ? 'flex flex-col items-end' : ''}`}>
                      <div className="flex items-center gap-2 mb-1">
                        <span className={`text-xs md:text-sm font-semibold ${isMe ? 'text-blue-300' : 'text-white'}`}>
                          {isMe ? 'You' : msg.sender_name}
                        </span>
                        <span className="text-xs text-white/40">
                          {format(new Date(msg.created_date), 'p')}
                        </span>
                      </div>
                      <div className={`rounded-2xl px-3 py-2 md:px-4 md:py-2 max-w-[85%] md:max-w-lg break-words ${
                        isMe 
                          ? 'bg-gradient-to-r from-blue-500 to-cyan-500 text-white' 
                          : 'bg-white/5 text-white border border-white/10'
                      }`}>
                        <MessageContent content={msg.content} fileUrl={msg.file_url} currentUser={user} userServerIds={userServerIds} />
                      </div>
                    </div>
                  </div>
                );
              })}
              <div ref={messagesEndRef} />
            </div>
          </ScrollArea>

          {selectedUser && user && (
            <TypingIndicator dmRecipientId={selectedUser.id} currentUserId={user.id} />
          )}

          {showScrollToBottom && (
            <Button
              size="icon"
              className="absolute bottom-24 md:bottom-28 right-4 md:right-8 rounded-full h-10 w-10 bg-white/10 hover:bg-white/20 text-white z-10"
              onClick={scrollToBottom}
            >
              <ArrowDownCircle className="w-5 h-5" />
            </Button>
          )}

          <div className="p-3 md:p-4 bg-slate-950/50 backdrop-blur-xl border-t border-white/10">
            <form onSubmit={handleSendMessage} className="max-w-4xl mx-auto">
              {attachedFile && (
                <div className="mb-2 flex items-center gap-2 bg-white/5 rounded-lg p-2 border border-white/10">
                  <Paperclip className="w-4 h-4 text-white/60" />
                  <span className="text-sm text-white/80 flex-1 truncate">{attachedFile.name}</span>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    onClick={() => setAttachedFile(null)}
                    className="h-6 w-6 text-white/60 hover:text-white"
                  >
                    <X className="w-4 h-4" />
                  </Button>
                </div>
              )}
              <div className="flex gap-2 md:gap-3 items-end">
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*,.gif"
                  onChange={handleFileSelect}
                  className="hidden"
                />
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  onClick={() => fileInputRef.current?.click()}
                  disabled={uploadingFile}
                  className="text-white/70 hover:text-white hover:bg-white/10 h-10 w-10 md:h-12 md:w-12 flex-shrink-0 hidden md:flex"
                >
                  {uploadingFile ? (
                    <Loader2 className="w-5 h-5 animate-spin" />
                  ) : (
                    <Paperclip className="w-5 h-5" />
                  )}
                </Button>
                <CombinedInput
                  value={message}
                  onChange={(e) => {
                    setMessage(e.target.value);
                    handleTyping();
                  }}
                  onMention={(member) => {}}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && !e.shiftKey) {
                      e.preventDefault();
                      handleSendMessage(e);
                    }
                  }}
                  onPaste={handlePaste}
                  members={[]}
                  userServerIds={userServerIds}
                  placeholder="Type a message..."
                  className="flex-1 bg-white/5 border-white/10 text-white placeholder:text-white/40 rounded-xl text-base min-h-[40px] md:min-h-[48px]"
                  isOwner={false}
                />
                <div className="hidden md:block flex-shrink-0">
                  <EmojiPicker onEmojiSelect={handleEmojiSelect} userServerIds={userServerIds} />
                </div>
                <Button
                  type="submit"
                  disabled={(!message.trim() && !attachedFile) || sendMessageMutation.isPending}
                  className="bg-gradient-to-r from-purple-500 to-pink-500 hover:from-purple-600 hover:to-pink-600 h-10 px-4 md:h-12 md:px-6 rounded-xl flex-shrink-0"
                >
                  {sendMessageMutation.isPending ? (
                    <Loader2 className="w-5 h-5 animate-spin" />
                  ) : (
                    <Send className="w-4 h-4 md:w-5 md:h-5" />
                  )}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {!selectedUser && !isMobile && (
        <div className="flex-1 flex items-center justify-center">
          <div className="text-center">
            <MessageCircle className="w-24 h-24 text-white/20 mx-auto mb-4" />
            <h3 className="text-xl font-semibold text-white mb-2">Select a conversation</h3>
            <p className="text-white/60">Choose a chat from the sidebar or start a new one</p>
          </div>
        </div>
      )}

      {user && selectedUser && (
        <VoiceCallModal
          open={showVoiceCall}
          onClose={() => setShowVoiceCall(false)}
          callId={`dm_${[user.id, selectedUser.id].sort().join('_')}`}
          isDM={true}
          currentUser={user}
        />
      )}
    </div>
  );
}