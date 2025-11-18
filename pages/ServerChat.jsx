import React, { useState, useEffect, useRef, memo, useCallback } from "react";
import { base44 } from "@/api/base44Client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useSearchParams, useNavigate } from "react-router-dom";
import { createPageUrl } from "@/utils";
import { Send, Users, Settings, Crown, Hash, Loader2, Shield, Trash2, UserX, Ban, MoreVertical, Paperclip, X, Reply, Phone, LogOut, ArrowDown, Search, Pin, Edit2, Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Input } from "@/components/ui/input";
import { format } from "date-fns";
import { toast } from "sonner";
import ServerSettingsModal from "../components/server/ServerSettingsModal";
import MembersPanel from "../components/server/MembersPanel";
import VoiceCallModal from "../components/voice/VoiceCallModal";
import PinnedMessagesPanel from "../components/server/PinnedMessagesPanel";
import StaffBadge from "../components/staff/StaffBadge";
import MessageReactions from "../components/chat/MessageReactions";
import TypingIndicator from "../components/chat/TypingIndicator";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import UserProfileButton from "../components/profile/UserProfileButton";
import EmojiPicker from "../components/chat/EmojiPicker";
import MessageContent from "../components/chat/MessageContent";
import CombinedInput from "../components/chat/CombinedInput";
import MessageSearch from "../components/chat/MessageSearch";
import { cn } from "@/lib/utils";
import { sanitizeInput, limitLength } from "../components/security/sanitize";
import { rateLimiter } from "../components/security/RateLimiter";

const MessageItem = memo(({ msg, user, server, members, isOwner, isStaff, userServerIds, onReply, onDelete, onKick, onBan, onPin, onEdit, isMobile }) => {
  const isMe = msg.sender_id === user?.id;
  const memberInfo = members.find(m => m.user_id === msg.sender_id);
  const isMsgOwner = msg.sender_id === server?.owner_id;
  const isMsgStaff = memberInfo?.role === 'staff';
  const canModerate = isStaff && !isMe;
  const canDelete = isMe || canModerate;
  const canPin = isOwner || isStaff;
  const isMentioned = msg.mentioned_user_ids?.includes(user?.id);

  if (isMobile) {
    return (
      <div className={cn(
        "flex gap-1.5 p-2 w-full",
        isMe ? 'flex-row-reverse' : '',
        isMentioned && "bg-orange-500/10"
      )} data-message-id={msg.id}>
        <UserProfileButton
          targetUser={{
            id: msg.sender_id,
            name: msg.sender_name,
            username: msg.sender_name,
            profile_picture: msg.sender_profile_picture,
            full_name: msg.sender_name
          }}
          currentUser={user}
        >
          {msg.sender_profile_picture ? (
            <img
              src={msg.sender_profile_picture}
              alt="Profile"
              className="w-8 h-8 rounded-full object-cover flex-shrink-0"
            />
          ) : (
            <div className="w-8 h-8 bg-gradient-to-br from-purple-500 to-blue-500 rounded-full flex items-center justify-center flex-shrink-0">
              <span className="text-white font-semibold text-xs">
                {msg.sender_name?.[0] || 'U'}
              </span>
            </div>
          )}
        </UserProfileButton>
        <div className="flex-1 min-w-0 flex flex-col" style={{ maxWidth: 'calc(100vw - 130px)' }}>
          <div className="flex items-center gap-1 mb-1">
            <span className={`text-xs font-semibold ${isMe ? 'text-purple-300' : 'text-white'} truncate`}>
              {msg.sender_name}
            </span>
            <span className="text-[10px] text-white/40 flex-shrink-0">
              {format(new Date(msg.created_date), 'p')}
            </span>
          </div>

          {msg.reply_to_message_id && (
            <div className="mb-1 flex items-center gap-1 text-[10px] bg-white/5 rounded px-2 py-1 border-l-2 border-purple-500/50">
              <Reply className="w-2.5 h-2.5 text-purple-400 flex-shrink-0" />
              <div className="flex-1 min-w-0">
                <span className="text-purple-300 font-semibold truncate block">{msg.reply_to_sender_name}</span>
              </div>
            </div>
          )}

          <div className={`rounded-xl px-3 py-2 break-words text-sm overflow-wrap-anywhere ${
            isMe
              ? 'bg-gradient-to-r from-purple-500 to-pink-500 text-white'
              : 'bg-white/5 text-white border border-white/10'
          }`}>
            <MessageContent
              content={msg.content}
              fileUrl={msg.file_url}
              mentionedUsers={msg.mentioned_user_ids}
              allUsers={members}
              currentUser={user}
              userServerIds={userServerIds}
            />
          </div>
          
          <MessageReactions message={msg} currentUser={user} userServerIds={userServerIds} />
        </div>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button
              variant="ghost"
              size="icon"
              className="h-8 w-8 text-white/40 hover:text-white hover:bg-white/10 flex-shrink-0"
            >
              <MoreVertical className="w-3.5 h-3.5" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent className="bg-slate-950 border-white/10">
            <DropdownMenuItem onClick={() => onReply(msg)} className="text-white focus:text-white focus:bg-white/10">
              <Reply className="w-4 h-4 mr-2" />
              Reply
            </DropdownMenuItem>
            {isMe && (
              <DropdownMenuItem onClick={() => onEdit(msg)} className="text-white focus:text-white focus:bg-white/10">
                <Edit2 className="w-4 h-4 mr-2" />
                Edit
              </DropdownMenuItem>
            )}
            {canPin && (
              <DropdownMenuItem onClick={() => onPin(msg)} className="text-yellow-400 focus:text-yellow-400 focus:bg-yellow-500/10">
                <Pin className="w-4 h-4 mr-2" />
                Pin
              </DropdownMenuItem>
            )}
            {canDelete && (
              <DropdownMenuItem onClick={() => onDelete(msg.id)} className="text-red-400 focus:text-red-400 focus:bg-red-500/10">
                <Trash2 className="w-4 h-4 mr-2" />
                Delete
              </DropdownMenuItem>
            )}
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    );
  }

  return (
    <div className={cn(
      "flex gap-3 p-3 rounded-lg transition-colors",
      isMe ? 'flex-row-reverse' : '',
      isMentioned && "bg-orange-500/10 border-l-4 border-orange-500"
    )} data-message-id={msg.id}>
      <UserProfileButton
        targetUser={{
          id: msg.sender_id,
          name: msg.sender_name,
          username: msg.sender_name,
          profile_picture: msg.sender_profile_picture,
          full_name: msg.sender_name
        }}
        currentUser={user}
      >
        {msg.sender_profile_picture ? (
          <img
            src={msg.sender_profile_picture}
            alt="Profile"
            className="w-10 h-10 rounded-full object-cover flex-shrink-0"
          />
        ) : (
          <div className="w-10 h-10 bg-gradient-to-br from-purple-500 to-blue-500 rounded-full flex items-center justify-center flex-shrink-0">
            <span className="text-white font-semibold text-sm">
              {msg.sender_name?.[0] || 'U'}
            </span>
          </div>
        )}
      </UserProfileButton>
      <div className={`flex-1 ${isMe ? 'flex flex-col items-end' : ''}`}>
        <div className="flex items-center gap-2 mb-1">
          <span className={`text-sm font-semibold ${isMe ? 'text-purple-300' : 'text-white'}`}>
            {msg.sender_name}
          </span>
          <StaffBadge userId={msg.sender_id} />
          {isMsgOwner && <Crown className="w-3 h-3 text-yellow-400" title="Server Owner" />}
          {isMsgStaff && !isMsgOwner && <Shield className="w-3 h-3 text-blue-400" title="Server Staff" />}
          <span className="text-xs text-white/40">
            {format(new Date(msg.created_date), 'p')}
          </span>
          {msg.is_edited && (
            <span className="text-xs text-white/30 italic">(edited)</span>
          )}
        </div>

        {msg.reply_to_message_id && (
          <div className="mb-2 flex items-center gap-2 text-xs bg-white/5 rounded px-3 py-2 border-l-2 border-purple-500/50 max-w-lg">
            <Reply className="w-3 h-3 text-purple-400 flex-shrink-0" />
            <div className="flex-1 min-w-0">
              <span className="text-purple-300 font-semibold">{msg.reply_to_sender_name}</span>
              <p className="text-white/60 truncate">{msg.reply_to_message_content || "Click to see message"}</p>
            </div>
          </div>
        )}

        <div className="flex items-start gap-2">
          <div className={`rounded-2xl px-4 py-2 max-w-lg break-words ${
            isMe
              ? 'bg-gradient-to-r from-purple-500 to-pink-500 text-white'
              : 'bg-white/5 text-white border border-white/10'
          }`}>
            <MessageContent
              content={msg.content}
              fileUrl={msg.file_url}
              mentionedUsers={msg.mentioned_user_ids}
              allUsers={members}
              currentUser={user}
              userServerIds={userServerIds}
            />
          </div>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                variant="ghost"
                size="icon"
                className="h-8 w-8 text-white/40 hover:text-white hover:bg-white/10"
              >
                <MoreVertical className="w-4 h-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent className="bg-slate-950 border-white/10">
              <DropdownMenuItem onClick={() => onReply(msg)} className="text-white focus:text-white focus:bg-white/10">
                <Reply className="w-4 h-4 mr-2" />
                Reply
              </DropdownMenuItem>
              {isMe && (
                <DropdownMenuItem onClick={() => onEdit(msg)} className="text-white focus:text-white focus:bg-white/10">
                  <Edit2 className="w-4 h-4 mr-2" />
                  Edit Message
                </DropdownMenuItem>
              )}
              {canPin && (
                <DropdownMenuItem onClick={() => onPin(msg)} className="text-yellow-400 focus:text-yellow-400 focus:bg-yellow-500/10">
                  <Pin className="w-4 h-4 mr-2" />
                  Pin Message
                </DropdownMenuItem>
              )}
              {canDelete && (
                <DropdownMenuItem onClick={() => onDelete(msg.id)} className="text-red-400 focus:text-red-400 focus:bg-red-500/10">
                  <Trash2 className="w-4 h-4 mr-2" />
                  Delete Message
                </DropdownMenuItem>
              )}
              {canModerate && !isMsgOwner && memberInfo && (
                <>
                  <DropdownMenuItem onClick={() => onKick(memberInfo)} className="text-orange-400 focus:text-orange-400 focus:bg-orange-500/10">
                    <UserX className="w-4 h-4 mr-2" />
                    Kick User
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={() => onBan(memberInfo)} className="text-red-400 focus:text-red-400 focus:bg-red-500/10">
                    <Ban className="w-4 h-4 mr-2" />
                    Ban User
                  </DropdownMenuItem>
                </>
              )}
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
        
        <MessageReactions message={msg} currentUser={user} userServerIds={userServerIds} />
      </div>
    </div>
  );
}, (prevProps, nextProps) => {
  return prevProps.msg.id === nextProps.msg.id &&
         prevProps.msg.content === nextProps.msg.content &&
         prevProps.user?.id === nextProps.user?.id &&
         prevProps.msg.reply_to_message_id === nextProps.msg.reply_to_message_id &&
         prevProps.msg.is_edited === nextProps.msg.is_edited &&
         JSON.stringify(prevProps.msg.reactions) === JSON.stringify(nextProps.msg.reactions) &&
         JSON.stringify(prevProps.msg.mentioned_user_ids) === JSON.stringify(nextProps.msg.mentioned_user_ids);
});

export default function ServerChat() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const serverId = searchParams.get('id');
  const [user, setUser] = useState(null);
  const [message, setMessage] = useState("");
  const [showSettings, setShowSettings] = useState(false);
  const [showMembers, setShowMembers] = useState(false);
  const [showVoiceCall, setShowVoiceCall] = useState(false);
  const [uploadingFile, setUploadingFile] = useState(false);
  const [attachedFile, setAttachedFile] = useState(null);
  const [replyingTo, setReplyingTo] = useState(null);
  const [mentionedUsers, setMentionedUsers] = useState([]);
  const [showScrollButton, setShowScrollButton] = useState(false);
  const [showSearchMessages, setShowSearchMessages] = useState(false);
  const [editingMessage, setEditingMessage] = useState(null);
  const [editContent, setEditContent] = useState("");
  const [showPinnedMessages, setShowPinnedMessages] = useState(false);
  const [isTyping, setIsTyping] = useState(false);
  const [isMobile, setIsMobile] = useState(false);
  const messagesEndRef = useRef(null);
  const scrollAreaRef = useRef(null);
  const fileInputRef = useRef(null);
  const typingTimeoutRef = useRef(null);
  const typingIndicatorRef = useRef(null);

  useEffect(() => {
    const checkMobile = () => {
      setIsMobile(window.innerWidth < 768);
    };
    checkMobile();
    window.addEventListener('resize', checkMobile);
    return () => window.removeEventListener('resize', checkMobile);
  }, []);

  useEffect(() => {
    base44.auth.me().then(setUser).catch(() => {});
  }, []);

  useEffect(() => {
    if (!serverId) navigate(createPageUrl("Home"));
  }, [serverId, navigate]);

  const { data: server } = useQuery({
    queryKey: ['server', serverId],
    queryFn: async () => {
      const servers = await base44.entities.Server.filter({ id: serverId });
      return servers[0];
    },
    enabled: !!serverId,
    staleTime: 300000,
    gcTime: 600000,
  });

  const { data: messages = [] } = useQuery({
    queryKey: ['messages', serverId],
    queryFn: () => base44.entities.Message.filter({ server_id: serverId, is_dm: false }, 'created_date'),
    enabled: !!serverId,
    refetchInterval: 15000,
    staleTime: 12000,
  });

  const { data: members = [] } = useQuery({
    queryKey: ['members', serverId],
    queryFn: () => base44.entities.ServerMember.filter({ server_id: serverId }),
    enabled: !!serverId,
    staleTime: 120000,
    gcTime: 300000,
  });

  const { data: myServers = [] } = useQuery({
    queryKey: ['myServers', user?.id],
    queryFn: () => base44.entities.ServerMember.filter({ user_id: user.id }),
    enabled: !!user?.id,
    staleTime: 120000,
    gcTime: 300000,
  });

  const { data: pinnedMessages = [] } = useQuery({
    queryKey: ['pinnedMessages', serverId],
    queryFn: () => base44.entities.PinnedMessage.filter({ server_id: serverId }),
    enabled: !!serverId,
    staleTime: 60000,
  });

  const userServerIds = myServers.map(s => s.server_id);
  const currentMember = members.find(m => m.user_id === user?.id);
  const isOwner = server && user && server.owner_id === user.id;
  const isStaff = currentMember?.role === 'staff' || isOwner;
  const blockedUsers = user?.blocked_user_ids || [];
  const filteredMessages = messages.filter(msg => !blockedUsers.includes(msg.sender_id));

  // Typing indicator management - auto-cleanup stale indicators
  const handleTyping = useCallback(() => {
    if (!user || !serverId) return;
    
    if (!isTyping) {
      setIsTyping(true);
      base44.entities.TypingIndicator.create({
        user_id: user.id,
        user_name: user.username || user.full_name,
        server_id: serverId,
        is_dm: false
      }).then(indicator => {
        typingIndicatorRef.current = indicator;
      }).catch(err => {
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
    }, 2000); // Reduced from 3000 to 2000
  }, [user, serverId, isTyping]);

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

  // Cleanup stale typing indicators on mount/serverId change
  useEffect(() => {
    if (!user || !serverId) return;
    
    const cleanupStaleIndicators = async () => {
      try {
        const allIndicators = await base44.entities.TypingIndicator.filter({ 
          server_id: serverId,
          is_dm: false 
        });
        const staleIndicators = allIndicators.filter(indicator => {
          const age = Date.now() - new Date(indicator.created_date).getTime();
          return age > 5000; // Delete indicators older than 5 seconds
        });
        await Promise.all(staleIndicators.map(i => base44.entities.TypingIndicator.delete(i.id)));
      } catch (err) {
        console.error('Failed to cleanup stale indicators:', err);
      }
    };
    
    cleanupStaleIndicators();
    const interval = setInterval(cleanupStaleIndicators, 10000);
    return () => clearInterval(interval);
  }, [user, serverId]);

  const sendMessageMutation = useMutation({
    mutationFn: async ({ content, file_url, reply_to_message_id, mentioned_users }) => {
      await rateLimiter.check('send_message', 20, 60000);

      const sanitizedContent = limitLength(sanitizeInput(content), 2000);
      let finalMentionedUsers = mentioned_users || [];

      if (isOwner && sanitizedContent && sanitizedContent.includes('@[everyone]')) {
        const allMemberIds = members.filter(m => m.user_id !== user.id).map(m => m.user_id);
        finalMentionedUsers = [...new Set([...finalMentionedUsers, ...allMemberIds])];
      }

      let replyToContent = null;
      let replyToSenderName = null;
      
      if (reply_to_message_id) {
        const replyMsg = messages.find(m => m.id === reply_to_message_id);
        if (replyMsg) {
          replyToContent = replyMsg.content?.substring(0, 100) || (replyMsg.file_url ? "Attachment" : "");
          replyToSenderName = replyMsg.sender_name;
        }
      }

      const newMessage = await base44.entities.Message.create({
        content: sanitizedContent,
        sender_id: user.id,
        sender_name: user.username || user.full_name,
        sender_profile_picture: user.profile_picture,
        server_id: serverId,
        is_dm: false,
        file_url,
        reply_to_message_id,
        reply_to_message_content: replyToContent,
        reply_to_sender_name: replyToSenderName,
        mentioned_user_ids: finalMentionedUsers,
      });

      if (finalMentionedUsers.length > 0) {
        finalMentionedUsers.forEach(async (mentionedId) => {
          if (mentionedId !== user.id) {
            await base44.entities.Notification.create({
              user_id: mentionedId,
              type: 'mention',
              message_id: newMessage.id,
              server_id: serverId,
              from_user_id: user.id,
              from_user_name: user.username || user.full_name,
              is_read: false,
            });
          }
        });
      }

      if (reply_to_message_id) {
        const replyToMessage = messages.find(m => m.id === reply_to_message_id);
        if (replyToMessage && replyToMessage.sender_id !== user.id) {
          await base44.entities.Notification.create({
            user_id: replyToMessage.sender_id,
            type: 'reply',
            message_id: newMessage.id,
            server_id: serverId,
            from_user_id: user.id,
            from_user_name: user.username || user.full_name,
            is_read: false,
          });
        }
      }

      if (typingIndicatorRef.current) {
        base44.entities.TypingIndicator.delete(typingIndicatorRef.current.id).catch(() => {});
        typingIndicatorRef.current = null;
      }
      setIsTyping(false);
      if (typingTimeoutRef.current) {
        clearTimeout(typingTimeoutRef.current);
      }

      return newMessage;
    },
    onSuccess: () => {
      setMessage("");
      setAttachedFile(null);
      setReplyingTo(null);
      setMentionedUsers([]);
      queryClient.invalidateQueries({ queryKey: ['messages', serverId] });
      const viewport = scrollAreaRef.current?.querySelector('[data-radix-scroll-area-viewport]');
      if (viewport) {
        setTimeout(() => {
          viewport.scrollTop = viewport.scrollHeight;
        }, 100);
      }
    },
    onError: (error) => toast.error(error.message || "Failed to send message"),
  });

  const deleteMessageMutation = useMutation({
    mutationFn: (messageId) => base44.entities.Message.delete(messageId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['messages'] });
      toast.success("Message deleted");
    },
  });

  const kickUserMutation = useMutation({
    mutationFn: async ({ targetMember }) => {
      await base44.entities.ServerMember.delete(targetMember.id);
      if (server) {
        await base44.entities.Server.update(server.id, {
          member_count: Math.max((server.member_count || 1) - 1, 0)
        });
      }
      return targetMember;
    },
    onSuccess: async (targetMember) => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['members', serverId] }),
        queryClient.invalidateQueries({ queryKey: ['server', serverId] }),
        queryClient.refetchQueries({ queryKey: ['members', serverId] }),
        queryClient.refetchQueries({ queryKey: ['server', serverId] })
      ]);

      if (targetMember.user_id === user?.id) {
        toast.error("You have been kicked from the server");
        navigate(createPageUrl("Home"));
      } else {
        toast.success("User kicked from server");
      }
    },
  });

  const banUserMutation = useMutation({
    mutationFn: async ({ targetMember }) => {
      if (!server) throw new Error('Server not found');
      
      const bannedUsers = server.banned_user_ids || [];
      
      await base44.entities.ServerMember.delete(targetMember.id);
      
      await base44.entities.Server.update(server.id, {
        member_count: Math.max((server.member_count || 1) - 1, 0),
        banned_user_ids: [...bannedUsers, targetMember.user_id]
      });
      
      return targetMember;
    },
    onSuccess: async (targetMember) => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['members', serverId] }),
        queryClient.invalidateQueries({ queryKey: ['server', serverId] }),
        queryClient.refetchQueries({ queryKey: ['members', serverId] }),
        queryClient.refetchQueries({ queryKey: ['server', serverId] })
      ]);

      if (targetMember.user_id === user?.id) {
        toast.error("You have been banned from the server");
        navigate(createPageUrl("Home"));
      } else {
        toast.success("User banned from server");
      }
    },
  });

  const leaveServerMutation = useMutation({
    mutationFn: async () => {
      if (!currentMember) return;
      await base44.entities.ServerMember.delete(currentMember.id);
      if (server) {
        await base44.entities.Server.update(server.id, {
          member_count: Math.max((server.member_count || 1) - 1, 0)
        });
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['myServers'] });
      toast.success("Left server");
      navigate(createPageUrl("Home"));
    },
  });

  const pinMessageMutation = useMutation({
    mutationFn: async (message) => {
      await base44.entities.PinnedMessage.create({
        server_id: serverId,
        message_id: message.id,
        message_content: message.content,
        message_sender_name: message.sender_name,
        message_sender_id: message.sender_id,
        pinned_by_id: user.id,
        pinned_by_name: user.username || user.full_name,
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['pinnedMessages', serverId] });
      toast.success("Message pinned!");
    },
    onError: (error) => toast.error(error.message || "Failed to pin message"),
  });

  const unpinMessageMutation = useMutation({
    mutationFn: async (pinnedMessageId) => {
      await base44.entities.PinnedMessage.delete(pinnedMessageId);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['pinnedMessages', serverId] });
      toast.success("Message unpinned!");
    },
    onError: (error) => toast.error(error.message || "Failed to unpin message"),
  });

  const editMessageMutation = useMutation({
    mutationFn: async ({ messageId, content }) => {
      await base44.entities.Message.update(messageId, {
        content,
        is_edited: true,
        edited_at: new Date().toISOString(),
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['messages', serverId] });
      setEditingMessage(null);
      setEditContent("");
      toast.success("Message updated!");
    },
    onError: (error) => toast.error(error.message || "Failed to edit message"),
  });

  useEffect(() => {
    if (filteredMessages.length > 0 && scrollAreaRef.current) {
      const viewport = scrollAreaRef.current.querySelector('[data-radix-scroll-area-viewport]');
      if (viewport) {
        setTimeout(() => {
          viewport.scrollTop = viewport.scrollHeight;
        }, 100);
      }
    }
  }, [serverId, filteredMessages.length]);

  const handleScroll = useCallback((e) => {
    const element = e.target;
    const isNearBottom = element.scrollHeight - element.scrollTop - element.clientHeight < 100;
    setShowScrollButton(!isNearBottom);
  }, []);

  const scrollToBottom = useCallback(() => {
    if (scrollAreaRef.current) {
      const viewport = scrollAreaRef.current.querySelector('[data-radix-scroll-area-viewport]');
      if (viewport) {
        viewport.scrollTo({ top: viewport.scrollHeight, behavior: "smooth" });
      }
    }
  }, []);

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

  const handlePaste = useCallback(async (e) => {
    const items = e.clipboardData?.items;
    if (!items) return;
    
    for (const item of items) {
      if (item.type.startsWith('image/')) {
        e.preventDefault();
        const file = item.getAsFile();
        if (file) {
          if (file.size > 10 * 1024 * 1024) {
            toast.error("File size must be less than 10MB");
            return;
          }
          setUploadingFile(true);
          try {
            const { file_url } = await base44.integrations.Core.UploadFile({ file });
            setAttachedFile({ name: file.name || 'pasted-image.png', url: file_url });
            toast.success("Image pasted!");
          } catch (error) {
            toast.error("Failed to upload image");
          } finally {
            setUploadingFile(false);
          }
        }
        break;
      }
    }
  }, []);

  const handleSendMessage = useCallback((e) => {
    e.preventDefault();
    if ((message.trim() || attachedFile) && user) {
      sendMessageMutation.mutate({
        content: message,
        file_url: attachedFile?.url,
        reply_to_message_id: replyingTo?.id,
        mentioned_users: mentionedUsers,
      });
    }
  }, [message, attachedFile, user, replyingTo, mentionedUsers, sendMessageMutation]);

  const handleMention = useCallback((member) => {
    if (!member.isEveryone && !mentionedUsers.includes(member.user_id)) {
      setMentionedUsers([...mentionedUsers, member.user_id]);
    }
  }, [mentionedUsers]);

  const handleEditMessage = (message) => {
    setEditingMessage(message);
    setEditContent(message.content);
    setReplyingTo(null);
    setAttachedFile(null);
  };

  const handleSaveEdit = () => {
    if (editContent.trim() && editingMessage) {
      editMessageMutation.mutate({
        messageId: editingMessage.id,
        content: editContent.trim(),
      });
    }
  };

  if (!serverId) return null;

  return (
    <div className="h-full flex flex-col bg-slate-900/50">
      {isMobile && user && (
        <div className="bg-slate-950/90 backdrop-blur-xl border-b border-white/10 p-2.5 flex items-center justify-between flex-shrink-0">
          <div className="flex items-center gap-2">
            {user.profile_picture ? (
              <img src={user.profile_picture} alt="Profile" className="w-8 h-8 rounded-full object-cover" />
            ) : (
              <div className="w-8 h-8 bg-gradient-to-br from-purple-500 to-blue-500 rounded-full flex items-center justify-center">
                <span className="text-white font-semibold text-xs">
                  {(user.username || user.full_name)?.[0] || 'U'}
                </span>
              </div>
            )}
            <span className="text-sm font-medium text-white truncate max-w-[150px]">{user.username || user.full_name}</span>
          </div>
          <Button variant="ghost" size="icon" onClick={() => setShowProfileModal(true)} className="text-white/70 hover:text-white hover:bg-white/10 h-8 w-8">
            <Settings className="w-4 h-4" />
          </Button>
        </div>
      )}

      <div className="bg-slate-950/70 backdrop-blur-xl border-b border-white/10 p-4 flex items-center justify-between flex-shrink-0">
        <div className="flex items-center gap-3 flex-1 min-w-0">
          {server?.server_picture ? (
            <img src={server.server_picture} alt="Server" className="w-10 h-10 rounded-xl object-cover flex-shrink-0" />
          ) : (
            <div className="w-10 h-10 bg-gradient-to-br from-purple-500 to-blue-500 rounded-xl flex items-center justify-center flex-shrink-0">
              <Hash className="w-5 h-5 text-white" />
            </div>
          )}
          <div className="flex-1 min-w-0">
            <h2 className="text-xl font-bold text-white truncate">{server?.name}</h2>
            <p className="text-xs text-white/50">{members.length} members</p>
          </div>
        </div>
        <div className="flex items-center gap-2 flex-shrink-0">
          <Button variant="ghost" size="icon" onClick={() => setShowSearchMessages(true)} className="text-white/70 hover:text-white hover:bg-white/10 h-10 w-10">
            <Search className="w-5 h-5" />
          </Button>
          {pinnedMessages.length > 0 && (
            <Button
              variant="ghost"
              size="icon"
              onClick={() => setShowPinnedMessages(!showPinnedMessages)}
              className="text-yellow-400 hover:text-yellow-300 hover:bg-white/10 h-10 w-10"
            >
              <Pin className="w-5 h-5" />
            </Button>
          )}
          <Button variant="ghost" size="icon" onClick={() => setShowVoiceCall(true)} className="text-white/70 hover:text-white hover:bg-white/10 h-10 w-10">
            <Phone className="w-5 h-5" />
          </Button>
          <Button variant="ghost" size="icon" onClick={() => setShowMembers(!showMembers)} className="text-white/70 hover:text-white hover:bg-white/10 h-10 w-10 hidden md:flex">
            <Users className="w-5 h-5" />
          </Button>
          {isOwner ? (
            <Button variant="ghost" size="icon" onClick={() => setShowSettings(true)} className="text-white/70 hover:text-white hover:bg-white/10 h-10 w-10 hidden md:flex">
              <Settings className="w-5 h-5" />
            </Button>
          ) : (
            <Button variant="ghost" size="icon" onClick={() => leaveServerMutation.mutate()} disabled={leaveServerMutation.isPending} className="text-white/70 hover:text-red-400 hover:bg-white/10 h-10 w-10 hidden md:flex">
              <LogOut className="w-5 h-5" />
            </Button>
          )}
        </div>
      </div>

      <div className="flex-1 flex overflow-hidden relative">
        {showPinnedMessages && !isMobile && (
          <PinnedMessagesPanel
            pinnedMessages={pinnedMessages}
            onClose={() => setShowPinnedMessages(false)}
            onUnpin={(id) => unpinMessageMutation.mutate(id)}
            canUnpin={isOwner || isStaff}
          />
        )}

        <div className="flex-1 flex flex-col relative">
          <ScrollArea className="flex-1 p-6" ref={scrollAreaRef} onScrollCapture={handleScroll}>
            <div className="space-y-4 max-w-4xl mx-auto">
              {filteredMessages.map((msg) => (
                <MessageItem
                  key={msg.id}
                  msg={msg}
                  user={user}
                  server={server}
                  members={members}
                  isOwner={isOwner}
                  isStaff={isStaff}
                  userServerIds={userServerIds}
                  onReply={setReplyingTo}
                  onDelete={(id) => deleteMessageMutation.mutate(id)}
                  onKick={(member) => kickUserMutation.mutate({ targetMember: member })}
                  onBan={(member) => banUserMutation.mutate({ targetMember: member })}
                  onPin={(msg) => pinMessageMutation.mutate(msg)}
                  onEdit={handleEditMessage}
                  isMobile={isMobile}
                />
              ))}
              <div ref={messagesEndRef} />
            </div>
          </ScrollArea>

          <TypingIndicator serverId={serverId} currentUserId={user?.id} />

          {showScrollButton && (
            <Button
              onClick={scrollToBottom}
              className="absolute bottom-20 md:bottom-24 left-4 rounded-full w-10 h-10 md:w-12 md:h-12 bg-purple-500 hover:bg-purple-600 shadow-lg z-10"
              size="icon"
            >
              <ArrowDown className="w-4 h-4 md:w-5 md:h-5" />
            </Button>
          )}

          <div className={cn("bg-slate-950/50 backdrop-blur-xl border-t border-white/10", isMobile ? "p-2 pb-6" : "p-4")}>
            <form onSubmit={editingMessage ? handleSaveEdit : handleSendMessage} className={cn(isMobile ? "" : "max-w-4xl mx-auto")}>
              {editingMessage && (
                <div className={cn("mb-1.5 flex items-center gap-1.5 bg-blue-500/10 rounded-lg border border-blue-500/20", isMobile ? "p-1.5" : "p-2")}>
                  <Edit2 className={cn("text-blue-400", isMobile ? "w-3 h-3" : "w-4 h-4")} />
                  <span className={cn("text-white/80 flex-1 truncate", isMobile ? "text-xs" : "text-sm")}>Editing message</span>
                  <Button type="button" variant="ghost" size="icon" onClick={() => {
                    setEditingMessage(null);
                    setEditContent("");
                  }} className={cn("text-white/60 hover:text-white", isMobile ? "h-5 w-5" : "h-6 w-6")}>
                    <X className={cn(isMobile ? "w-3 h-3" : "w-4 h-4")} />
                  </Button>
                </div>
              )}
              {replyingTo && !editingMessage && (
                <div className={cn("mb-1.5 flex items-center gap-1.5 bg-purple-500/10 rounded-lg border border-purple-500/20", isMobile ? "p-1.5" : "p-2")}>
                  <Reply className={cn("text-purple-400", isMobile ? "w-3 h-3" : "w-4 h-4")} />
                  <span className={cn("text-white/80 flex-1 truncate", isMobile ? "text-xs" : "text-sm")}>Replying to {replyingTo.sender_name}</span>
                  <Button type="button" variant="ghost" size="icon" onClick={() => setReplyingTo(null)} className={cn("text-white/60 hover:text-white", isMobile ? "h-5 w-5" : "h-6 w-6")}>
                    <X className={cn(isMobile ? "w-3 h-3" : "w-4 h-4")} />
                  </Button>
                </div>
              )}
              {attachedFile && !editingMessage && (
                <div className={cn("mb-1.5 flex items-center gap-1.5 bg-white/5 rounded-lg border border-white/10", isMobile ? "p-1.5" : "p-2")}>
                  <Paperclip className={cn("text-white/60", isMobile ? "w-3 h-3" : "w-4 h-4")} />
                  <span className={cn("text-white/80 flex-1 truncate", isMobile ? "text-xs" : "text-sm")}>{attachedFile.name}</span>
                  <Button type="button" variant="ghost" size="icon" onClick={() => setAttachedFile(null)} className={cn("text-white/60 hover:text-white", isMobile ? "h-5 w-5" : "h-6 w-6")}>
                    <X className={cn(isMobile ? "w-3 h-3" : "w-4 h-4")} />
                  </Button>
                </div>
              )}
              <div className={cn("flex items-center", isMobile ? "gap-1" : "gap-3")}>
                {!editingMessage && (
                  <>
                    <input ref={fileInputRef} type="file" accept="image/*,.gif" onChange={handleFileSelect} className="hidden" />
                    <Button type="button" variant="ghost" size="icon" onClick={() => fileInputRef.current?.click()} disabled={uploadingFile} className={cn("text-white/70 hover:text-white hover:bg-white/10 flex-shrink-0", isMobile ? "h-9 w-9" : "h-12 w-12 hidden md:flex")}>
                      {uploadingFile ? <Loader2 className={cn("animate-spin", isMobile ? "w-4 h-4" : "w-5 h-5")} /> : <Paperclip className={cn(isMobile ? "w-4 h-4" : "w-5 h-5")} />}
                    </Button>
                  </>
                )}
                {editingMessage ? (
                  <>
                    <Input
                      value={editContent}
                      onChange={(e) => setEditContent(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' && !e.shiftKey) {
                          e.preventDefault();
                          handleSaveEdit();
                        }
                      }}
                      placeholder="Edit your message..."
                      className={cn("flex-1 bg-white/5 border-white/10 text-white placeholder:text-white/40 rounded-xl", isMobile ? "h-9 text-sm" : "min-h-[48px]")}
                    />
                    <Button type="submit" disabled={!editContent.trim() || editMessageMutation.isPending} className={cn("bg-gradient-to-r from-blue-500 to-cyan-500 hover:from-blue-600 hover:to-cyan-600 rounded-xl flex-shrink-0", isMobile ? "h-9 w-9" : "h-12 px-6")}>
                      {editMessageMutation.isPending ? <Loader2 className={cn("animate-spin", isMobile ? "w-4 h-4" : "w-5 h-5")} /> : <Check className={cn(isMobile ? "w-4 h-4" : "w-5 h-5")} />}
                    </Button>
                  </>
                ) : (
                  <>
                    <CombinedInput
                      value={message}
                      onChange={(e) => {
                        setMessage(e.target.value);
                        handleTyping();
                      }}
                      onPaste={handlePaste}
                      onMention={handleMention}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' && !e.shiftKey) {
                          e.preventDefault();
                          handleSendMessage(e);
                        }
                      }}
                      members={members}
                      userServerIds={userServerIds}
                      placeholder="Type a message..."
                      className={cn("flex-1 bg-white/5 border-white/10 text-white placeholder:text-white/40 rounded-xl", isMobile ? "h-9 text-sm" : "min-h-[48px]")}
                      isOwner={isOwner}
                    />
                    <div className={cn("flex-shrink-0", isMobile ? "" : "hidden md:block")}>
                      <EmojiPicker onEmojiSelect={(emoji) => setMessage(prev => prev + emoji)} userServerIds={userServerIds} />
                    </div>
                    <Button type="submit" disabled={(!message.trim() && !attachedFile) || sendMessageMutation.isPending} className={cn("bg-gradient-to-r from-purple-500 to-pink-500 hover:from-purple-600 hover:to-pink-600 rounded-xl flex-shrink-0", isMobile ? "h-9 w-9" : "h-12 px-6")}>
                      {sendMessageMutation.isPending ? <Loader2 className={cn("animate-spin", isMobile ? "w-4 h-4" : "w-5 h-5")} /> : <Send className={cn(isMobile ? "w-4 h-4" : "w-5 h-5")} />}
                    </Button>
                  </>
                )}
              </div>
            </form>
          </div>
        </div>

        {showMembers && !isMobile && (
          <MembersPanel
            members={members}
            server={server}
            currentUser={user}
            onClose={() => setShowMembers(false)}
          />
        )}
      </div>

      {isOwner && server && (
        <ServerSettingsModal open={showSettings} onClose={() => setShowSettings(false)} server={server} />
      )}

      {user && (
        <VoiceCallModal open={showVoiceCall} onClose={() => setShowVoiceCall(false)} callId={`server_${serverId}`} serverId={serverId} isDM={false} currentUser={user} />
      )}

      {showSearchMessages && (
        <MessageSearch
          messages={filteredMessages}
          onSelectMessage={(msg) => {
            const messageElement = document.querySelector(`[data-message-id="${msg.id}"]`);
            if (messageElement) {
              messageElement.scrollIntoView({ behavior: 'smooth', block: 'center' });
            }
            setShowSearchMessages(false);
          }}
          onClose={() => setShowSearchMessages(false)}
        />
      )}
    </div>
  );
}