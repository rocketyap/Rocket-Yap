import React, { useState, useEffect } from "react";
import { base44 } from "@/api/base44Client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Heart, MessageCircle, Send, Image, Loader2, X, Trash2, MoreVertical, Reply } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Card } from "@/components/ui/card";
import { format } from "date-fns";
import { toast } from "sonner";
import { motion, AnimatePresence } from "framer-motion";
import { cn } from "@/lib/utils";
import { convertShortcodes, ALIEN_EMOJIS } from "../components/chat/emojiShortcodes";
import UserProfileButton from "../components/profile/UserProfileButton";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { sanitizeInput, limitLength } from "../components/security/sanitize";
import { rateLimiter } from "../components/security/RateLimiter";

export default function WhatsHappening() {
  const queryClient = useQueryClient();
  const [user, setUser] = useState(null);
  const [postContent, setPostContent] = useState("");
  const [uploadingMedia, setUploadingMedia] = useState(false);
  const [attachedMedia, setAttachedMedia] = useState(null);
  const [commentingOnPost, setCommentingOnPost] = useState(null);
  const [commentContent, setCommentContent] = useState("");
  const [replyingToComment, setReplyingToComment] = useState(null);
  const [replyContent, setReplyContent] = useState("");
  const fileInputRef = React.useRef(null);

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

  const { data: posts = [] } = useQuery({
    queryKey: ['posts'],
    queryFn: async () => {
      return await base44.entities.Post.list('-created_date', 50);
    },
    refetchInterval: 20000,
    staleTime: 15000,
  });

  const { data: allComments = [] } = useQuery({
    queryKey: ['postComments'],
    queryFn: async () => {
      return await base44.entities.PostComment.list('-created_date');
    },
    staleTime: Infinity,
  });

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
          ws.send(JSON.stringify({ type: 'subscribe', channels: ['posts'] }));
        };

        ws.onmessage = (event) => {
          try {
            const data = JSON.parse(event.data);
            
            if (data.type === 'post_created') {
              queryClient.setQueryData(['posts'], (old = []) => {
                const exists = old.some(p => p.id === data.data.id);
                if (exists) return old;
                return [data.data, ...old];
              });
            } else if (data.type === 'post_updated') {
              queryClient.setQueryData(['posts'], (old = []) => {
                return old.map(p => p.id === data.data.id ? data.data : p);
              });
            } else if (data.type === 'post_deleted') {
              queryClient.setQueryData(['posts'], (old = []) => {
                return old.filter(p => p.id !== data.data.id);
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

  const { data: myMemberships = [] } = useQuery({
    queryKey: ['myMemberships', user?.id],
    queryFn: async () => {
      if (!user?.id) return [];
      return await base44.entities.ServerMember.filter({ user_id: user.id });
    },
    enabled: !!user?.id,
    staleTime: 60000,
  });

  const userServerIds = myMemberships.map(m => m.server_id);

  const { data: isStaff = false } = useQuery({
    queryKey: ['isStaff', user?.id],
    queryFn: async () => {
      if (!user?.id) return false;
      const staffMemberships = await base44.entities.ServerMember.filter({
        user_id: user.id,
        server_id: '69162aec8578626cd3f58d6b'
      });
      return staffMemberships.length > 0;
    },
    enabled: !!user?.id,
    staleTime: 60000,
  });

  const { data: customEmojis = [] } = useQuery({
    queryKey: ['customEmojis', userServerIds],
    queryFn: async () => {
      if (!userServerIds.length) return [];
      const emojis = await base44.entities.CustomEmoji.list();
      return emojis.filter(emoji => userServerIds.includes(emoji.server_id));
    },
    enabled: userServerIds.length > 0,
    staleTime: 60000,
  });

  const customEmojiMap = new Map(customEmojis.map(e => [e.name, e.image_url]));

  const createPostMutation = useMutation({
    mutationFn: async ({ content, media_url, media_type }) => {
      await rateLimiter.check('create_post', 5, 60000);
      
      const sanitizedContent = limitLength(sanitizeInput(content), 5000);
      
      const newPost = await base44.entities.Post.create({
        content: sanitizedContent,
        author_id: user.id,
        author_name: user.username || user.full_name,
        author_profile_picture: user.profile_picture,
        media_url,
        media_type,
        liked_by_user_ids: [],
        like_count: 0,
      });
      queryClient.setQueryData(['posts'], (old) => [newPost, ...(old || [])]); 
      return newPost;
    },
    onSuccess: () => {
      setPostContent("");
      setAttachedMedia(null);
      queryClient.invalidateQueries({ queryKey: ['posts'] }); 
      toast.success("Posted!");
    },
    onError: (error) => {
      toast.error(error.message || "Failed to create post");
    },
  });

  const likePostMutation = useMutation({
    mutationFn: async (post) => {
      await rateLimiter.check('like_post', 30, 60000);
      
      const hasLiked = post.liked_by_user_ids?.includes(user.id);
      const newLikes = hasLiked
        ? post.liked_by_user_ids.filter(id => id !== user.id)
        : [...(post.liked_by_user_ids || []), user.id];
      
      await base44.entities.Post.update(post.id, {
        liked_by_user_ids: newLikes,
        like_count: newLikes.length,
      });
      
      return { postId: post.id, hasLiked: !hasLiked, newCount: newLikes.length };
    },
    onMutate: async (post) => {
      await queryClient.cancelQueries({ queryKey: ['posts'] });
      const previousPosts = queryClient.getQueryData(['posts']);
      
      queryClient.setQueryData(['posts'], (old) =>
        old.map(p => {
          if (p.id === post.id) {
            const hasLiked = p.liked_by_user_ids?.includes(user.id);
            const newLikes = hasLiked
              ? p.liked_by_user_ids.filter(id => id !== user.id)
              : [...(p.liked_by_user_ids || []), user.id];
            return { ...p, liked_by_user_ids: newLikes, like_count: newLikes.length };
          }
          return p;
        })
      );
      
      return { previousPosts };
    },
    onError: (err, variables, context) => {
      queryClient.setQueryData(['posts'], context.previousPosts);
      toast.error(err.message || "Failed to like post");
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ['posts'] });
    },
  });

  const deletePostMutation = useMutation({
    mutationFn: async (postId) => {
      await base44.entities.Post.delete(postId);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['posts'] });
      toast.success("Post deleted");
    },
  });

  const createCommentMutation = useMutation({
    mutationFn: async ({ postId, content, reply_to_comment_id }) => {
      await rateLimiter.check('create_comment', 10, 60000);
      
      const sanitizedContent = limitLength(sanitizeInput(content), 2000);
      
      const newComment = await base44.entities.PostComment.create({
        post_id: postId,
        content: sanitizedContent,
        author_id: user.id,
        author_name: user.username || user.full_name,
        author_profile_picture: user.profile_picture,
        reply_to_comment_id,
      });

      const post = posts.find(p => p.id === postId);
      if (post) {
        await base44.entities.Post.update(postId, {
          comment_count: (post.comment_count || 0) + 1,
        });
      }

      return newComment;
    },
    onSuccess: (newComment) => {
      queryClient.setQueryData(['postComments'], (old) => [newComment, ...(old || [])]);
      setCommentingOnPost(null);
      setCommentContent("");
      setReplyingToComment(null);
      queryClient.invalidateQueries({ queryKey: ['posts'] });
      queryClient.invalidateQueries({ queryKey: ['postComments'] });
      toast.success("Comment posted!");
    },
    onError: (error) => {
      toast.error(error.message || "Failed to post comment");
    },
  });

  const handleFileSelect = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 10 * 1024 * 1024) {
      toast.error("File size must be less than 10MB");
      return;
    }

    setUploadingMedia(true);
    try {
      const { file_url } = await base44.integrations.Core.UploadFile({ file });
      
      let mediaType = 'image';
      if (file.type.includes('gif')) mediaType = 'gif';
      else if (file.type.includes('video')) mediaType = 'video';
      
      setAttachedMedia({ url: file_url, type: mediaType, name: file.name });
      toast.success("Media attached!");
    } catch (error) {
      toast.error("Failed to upload media");
    } finally {
      setUploadingMedia(false);
    }
  };

  const handleCreatePost = () => {
    if ((!postContent.trim() && !attachedMedia) || !user) return;
    
    createPostMutation.mutate({
      content: postContent,
      media_url: attachedMedia?.url,
      media_type: attachedMedia?.type,
    });
  };

  const handleLikePost = (post) => {
    if (!user) return;
    
    if (likePostMutation.isPending) {
      return;
    }
    
    likePostMutation.mutate(post);
  };

  const handleAddComment = (postId) => {
    if (!commentContent.trim() || !user) return;
    createCommentMutation.mutate({ postId, content: commentContent });
  };

  const handleAddReply = (postId, commentId) => {
    if (!replyContent.trim() || !user) return;
    createCommentMutation.mutate({ 
      postId, 
      content: replyContent, 
      reply_to_comment_id: commentId 
    });
  };

  const handlePostKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleCreatePost();
    }
  };

  const getMediaType = (url) => {
    if (!url) return null;
    const lower = url.toLowerCase();
    if (lower.includes('video') || lower.match(/\.(mp4|webm|ogg)$/)) return 'video';
    if (lower.includes('gif') || lower.match(/\.gif$/)) return 'gif';
    return 'image';
  };

  const renderTextWithEmojis = (text) => {
    if (!text) return null;

    let processedText = convertShortcodes(text);
    
    const parts = [];
    const alienEmojiRegex = /:([a-zA-Z0-9_]+):/g;
    let lastIndex = 0;
    let match;
    
    while ((match = alienEmojiRegex.exec(processedText)) !== null) {
      const emojiName = match[1];
      const alienUrl = ALIEN_EMOJIS[emojiName];
      const customUrl = customEmojiMap.get(emojiName);
      
      if (alienUrl || customUrl) {
        if (match.index > lastIndex) {
          parts.push({
            type: 'text',
            content: processedText.substring(lastIndex, match.index)
          });
        }
        
        parts.push({
          type: 'emoji',
          name: emojiName,
          url: alienUrl || customUrl
        });
        
        lastIndex = match.index + match[0].length;
      }
    }
    
    if (lastIndex < processedText.length) {
      parts.push({
        type: 'text',
        content: processedText.substring(lastIndex)
      });
    }
    
    if (parts.length === 0) {
      return processedText;
    }
    
    return parts.map((part, idx) => {
      if (part.type === 'emoji') {
        return (
          <img
            key={idx}
            src={part.url}
            alt={part.name}
            title={`:${part.name}:`}
            className="inline-block w-6 h-6 object-contain align-middle mx-0.5"
          />
        );
      }
      return <span key={idx}>{part.content}</span>;
    });
  };

  const renderComment = (comment, postId, depth = 0) => {
    const replies = allComments.filter(c => c.reply_to_comment_id === comment.id);
    const isReplying = replyingToComment === comment.id;
    
    return (
      <div key={comment.id} className={cn("space-y-2", depth > 0 && "ml-8")}>
        <div className="flex gap-2">
          <UserProfileButton
            targetUser={{
              id: comment.author_id,
              name: comment.author_name,
              username: comment.author_name,
              profile_picture: comment.author_profile_picture,
            }}
            currentUser={user}
          >
            {comment.author_profile_picture ? (
              <img
                src={comment.author_profile_picture}
                alt={comment.author_name}
                className="w-8 h-8 rounded-full object-cover flex-shrink-0 cursor-pointer"
              />
            ) : (
              <div className="w-8 h-8 bg-gradient-to-br from-green-500 to-teal-500 rounded-full flex items-center justify-center flex-shrink-0 cursor-pointer">
                <span className="text-white font-semibold text-xs">
                  {comment.author_name?.[0] || 'U'}
                </span>
              </div>
            )}
          </UserProfileButton>
          <div className="flex-1">
            <div className="bg-white/5 rounded-lg p-2">
              <p className="text-xs font-semibold text-white">{comment.author_name}</p>
              <p className="text-sm text-white/90 mt-1 break-words">
                {renderTextWithEmojis(comment.content)}
              </p>
              <div className="flex items-center gap-3 mt-1">
                <p className="text-xs text-white/40">
                  {format(new Date(comment.created_date), 'PPp')}
                </p>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setReplyingToComment(isReplying ? null : comment.id)}
                  className="h-6 px-2 text-xs text-white/60 hover:text-white"
                >
                  <Reply className="w-3 h-3 mr-1" />
                  Reply
                </Button>
              </div>
            </div>
            
            {isReplying && (
              <div className="mt-2 flex gap-2">
                <input
                  type="text"
                  value={replyContent}
                  onChange={(e) => setReplyContent(e.target.value)}
                  placeholder={`Reply to ${comment.author_name}...`}
                  className="flex-1 bg-white/5 border border-white/10 text-white placeholder:text-white/40 rounded-lg px-3 py-2 text-sm"
                  onKeyPress={(e) => {
                    if (e.key === 'Enter') handleAddReply(postId, comment.id);
                  }}
                  autoFocus
                />
                <Button
                  size="sm"
                  onClick={() => handleAddReply(postId, comment.id)}
                  disabled={!replyContent.trim()}
                  className="bg-purple-500 hover:bg-purple-600"
                >
                  <Send className="w-4 h-4" />
                </Button>
              </div>
            )}
            
            {replies.length > 0 && (
              <div className="mt-2 space-y-2">
                {replies.map(reply => renderComment(reply, postId, depth + 1))}
              </div>
            )}
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="h-full flex flex-col bg-slate-900/50">
      <div className="bg-slate-950/70 backdrop-blur-xl border-b border-white/10 p-4">
        <h2 className="text-2xl font-bold text-white">What's Happening? 🌟</h2>
        <p className="text-sm text-white/60 mt-1">Share your thoughts with everyone</p>
      </div>

      <ScrollArea className="flex-1 p-6">
        <div className="max-w-2xl mx-auto space-y-6">
          {user && (
            <Card className="bg-slate-950/70 border-white/10 p-4">
              <div className="flex gap-3">
                {user.profile_picture ? (
                  <img
                    src={user.profile_picture}
                    alt="Your profile"
                    className="w-12 h-12 rounded-full object-cover flex-shrink-0"
                  />
                ) : (
                  <div className="w-12 h-12 bg-gradient-to-br from-purple-500 to-blue-500 rounded-full flex items-center justify-center flex-shrink-0">
                    <span className="text-white font-semibold">
                      {(user.username || user.full_name)?.[0] || 'U'}
                    </span>
                  </div>
                )}
                <div className="flex-1">
                  <Textarea
                    value={postContent}
                    onChange={(e) => setPostContent(e.target.value)}
                    onKeyDown={handlePostKeyDown}
                    placeholder="What's on your mind? (Enter to post, Shift+Enter for new line)"
                    className="bg-white/5 border-white/10 text-white placeholder:text-white/40 min-h-[100px] resize-none"
                  />
                  {attachedMedia && (
                    <div className="mt-2 relative">
                      {attachedMedia.type === 'video' ? (
                        <video src={attachedMedia.url} controls className="max-h-64 rounded-lg" />
                      ) : (
                        <img src={attachedMedia.url} alt="Attachment" className="max-h-64 rounded-lg" />
                      )}
                      <Button
                        size="icon"
                        variant="ghost"
                        onClick={() => setAttachedMedia(null)}
                        className="absolute top-2 right-2 bg-black/50 hover:bg-black/70 text-white"
                      >
                        <X className="w-4 h-4" />
                      </Button>
                    </div>
                  )}
                  <div className="flex gap-2 mt-3">
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept="image/*,video/*,.gif"
                      onChange={handleFileSelect}
                      className="hidden"
                    />
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => fileInputRef.current?.click()}
                      disabled={uploadingMedia}
                      className="text-white/70 hover:text-white"
                    >
                      {uploadingMedia ? (
                        <Loader2 className="w-5 h-5 animate-spin" />
                      ) : (
                        <Image className="w-5 h-5" />
                      )}
                    </Button>
                    <Button
                      onClick={handleCreatePost}
                      disabled={(!postContent.trim() && !attachedMedia) || createPostMutation.isPending}
                      className="ml-auto bg-gradient-to-r from-purple-500 to-pink-500 hover:from-purple-600 hover:to-pink-600"
                    >
                      {createPostMutation.isPending ? (
                        <Loader2 className="w-5 h-5 animate-spin" />
                      ) : (
                        <>
                          <Send className="w-4 h-4 mr-2" />
                          Post
                        </>
                      )}
                    </Button>
                  </div>
                </div>
              </div>
            </Card>
          )}

          <AnimatePresence>
            {posts.map((post) => {
              const isMyPost = post.author_id === user?.id;
              const hasLiked = post.liked_by_user_ids?.includes(user?.id);
              const mediaType = getMediaType(post.media_url);
              const topLevelComments = allComments.filter(c => c.post_id === post.id && !c.reply_to_comment_id);

              return (
                <motion.div
                  key={post.id}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -20 }}
                >
                  <Card className="bg-slate-950/70 border-white/10 p-4">
                    <div className="flex gap-3">
                      <UserProfileButton
                        targetUser={{
                          id: post.author_id,
                          name: post.author_name,
                          username: post.author_name,
                          profile_picture: post.author_profile_picture,
                        }}
                        currentUser={user}
                      >
                        {post.author_profile_picture ? (
                          <img
                            src={post.author_profile_picture}
                            alt={post.author_name}
                            className="w-12 h-12 rounded-full object-cover flex-shrink-0 cursor-pointer"
                          />
                        ) : (
                          <div className="w-12 h-12 bg-gradient-to-br from-blue-500 to-cyan-500 rounded-full flex items-center justify-center flex-shrink-0 cursor-pointer">
                            <span className="text-white font-semibold">
                              {post.author_name?.[0] || 'U'}
                            </span>
                          </div>
                        )}
                      </UserProfileButton>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between">
                          <div>
                            <p className="font-semibold text-white">{post.author_name}</p>
                            <p className="text-xs text-white/50">
                              {format(new Date(post.created_date), 'PPp')}
                            </p>
                          </div>
                          {(isMyPost || isStaff) && (
                            <DropdownMenu>
                              <DropdownMenuTrigger asChild>
                                <Button variant="ghost" size="icon" className="text-white/40 hover:text-white">
                                  <MoreVertical className="w-4 h-4" />
                                </Button>
                              </DropdownMenuTrigger>
                              <DropdownMenuContent className="bg-slate-950 border-white/10">
                                <DropdownMenuItem
                                  onClick={() => deletePostMutation.mutate(post.id)}
                                  className="text-red-400 focus:text-red-400 focus:bg-red-500/10"
                                >
                                  <Trash2 className="w-4 h-4 mr-2" />
                                  Delete Post
                                </DropdownMenuItem>
                              </DropdownMenuContent>
                            </DropdownMenu>
                          )}
                        </div>
                        {post.content && (
                          <p className="text-white mt-2 whitespace-pre-wrap break-words">
                            {renderTextWithEmojis(post.content)}
                          </p>
                        )}
                        {post.media_url && (
                          <div className="mt-3">
                            {mediaType === 'video' ? (
                              <video src={post.media_url} controls className="max-w-full rounded-lg max-h-96" />
                            ) : (
                              <img src={post.media_url} alt="Post media" className="max-w-full rounded-lg max-h-96" />
                            )}
                          </div>
                        )}
                        <div className="flex items-center gap-6 mt-4 pt-4 border-t border-white/10">
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleLikePost(post)}
                            disabled={likePostMutation.isPending}
                            className={cn(
                              "text-white/70 hover:text-white gap-2",
                              hasLiked && "text-red-400 hover:text-red-300"
                            )}
                          >
                            <Heart className={cn("w-5 h-5", hasLiked && "fill-current")} />
                            <span>{post.like_count || 0}</span>
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => setCommentingOnPost(commentingOnPost === post.id ? null : post.id)}
                            className="text-white/70 hover:text-white gap-2"
                          >
                            <MessageCircle className="w-5 h-5" />
                            <span>{post.comment_count || 0}</span>
                          </Button>
                        </div>

                        {topLevelComments.length > 0 && (
                          <div className="mt-4 space-y-3 pl-4 border-l-2 border-white/10">
                            {topLevelComments.map(comment => renderComment(comment, post.id))}
                          </div>
                        )}

                        {commentingOnPost === post.id && (
                          <div className="mt-4 flex gap-2">
                            <input
                              type="text"
                              value={commentContent}
                              onChange={(e) => setCommentContent(e.target.value)}
                              placeholder="Write a comment..."
                              className="flex-1 bg-white/5 border border-white/10 text-white placeholder:text-white/40 rounded-lg px-3 py-2 text-sm"
                              onKeyPress={(e) => {
                                if (e.key === 'Enter') handleAddComment(post.id);
                              }}
                            />
                            <Button
                              size="sm"
                              onClick={() => handleAddComment(post.id)}
                              disabled={!commentContent.trim()}
                              className="bg-purple-500 hover:bg-purple-600"
                            >
                              <Send className="w-4 h-4" />
                            </Button>
                          </div>
                        )}
                      </div>
                    </div>
                  </Card>
                </motion.div>
              );
            })}
          </AnimatePresence>

          {posts.length === 0 && (
            <div className="text-center py-12">
              <p className="text-white/40">No posts yet. Be the first to share something!</p>
            </div>
          )}
        </div>
      </ScrollArea>
    </div>
  );
}