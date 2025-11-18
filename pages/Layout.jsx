
import React, { useState, useEffect, useRef } from "react";
import { Link, useLocation, useSearchParams } from "react-router-dom";
import { createPageUrl } from "@/utils";
import { base44 } from "@/api/base44Client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Compass, MessageCircle, Plus, Crown, Hash, Heart, Settings, UserPlus, Menu, X, Sparkles, Copy, GripVertical, Users } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { cn } from "@/lib/utils";
import { AnimatePresence } from "framer-motion";
import { DragDropContext, Droppable, Draggable } from "@hello-pangea/dnd";
import UserProfileModal from "./components/profile/UserProfileModal";
import NotificationAlien from "./components/notifications/NotificationAlien";
import ServerInviteModal from "./components/server/ServerInviteModal";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { toast } from "sonner";
import { useContentSecurityPolicy } from "./components/security/ContentSecurityPolicy";
import { useConsoleProtection } from "./components/security/ConsoleProtection";
import { sanitizeUserData } from "./components/security/sanitizeData";
import AdminPanel from "./components/admin/AdminPanel";
import { useTranslation, TranslationProvider } from "./components/i18n/TranslationContext";

function LayoutContent({ children, currentPageName }) {
  const location = useLocation();
  const [searchParams, setSearchParams] = useSearchParams();
  const queryClient = useQueryClient();
  const { t } = useTranslation();
  const [user, setUser] = useState(null);
  const [showProfileModal, setShowProfileModal] = useState(false);
  const [showDonateDialog, setShowDonateDialog] = useState(false);
  const [alienState, setAlienState] = useState('idle');
  const [alienAnimation, setAlienAnimation] = useState('peek');
  const [showNotification, setShowNotification] = useState(false);
  const [lastDMCount, setLastDMCount] = useState(0);
  const [lastFRCount, setLastFRCount] = useState(0);
  const [lastMentionCount, setLastMentionCount] = useState(0);
  const [serverNotifications, setServerNotifications] = useState(new Set()); // Updated: Replaced showServerNotification with serverNotifications
  const [inviteCode, setInviteCode] = useState(null);
  const [showInviteModal, setShowInviteModal] = useState(false);
  const [isMobile, setIsMobile] = useState(false);
  const [showMobileSidebar, setShowMobileSidebar] = useState(false);
  const [eatenButton, setEatenButton] = useState(null);
  const [buttonBite, setButtonBite] = useState(null);
  const [ufoPosition, setUfoPosition] = useState({ bottom: 0, right: 20 });
  const [showAdminPanel, setShowAdminPanel] = useState(false);
  const [adminCodeInput, setAdminCodeInput] = useState("");
  const [showAdminCodeDialog, setShowAdminCodeDialog] = useState(false);
  const [touchStart, setTouchStart] = useState(null);
  const [touchEnd, setTouchEnd] = useState(null);
  
  const boingAudioRef = useRef(null);
  const ahAudioRef = useRef(null);
  const growlAudioRef = useRef(null);
  const whooshAudioRef = useRef(null);
  const clickAudioRef = useRef(null);
  const whooshIntervalRef = useRef(null);
  const metaTagsRef = useRef([]);
  const randomEatingIntervalRef = useRef(null);

  useContentSecurityPolicy();
  useConsoleProtection();

  useEffect(() => {
    const checkMobile = () => {
      setIsMobile(window.innerWidth < 768);
      if (window.innerWidth >= 768) {
        setShowMobileSidebar(false);
      }
    };
    
    checkMobile();
    window.addEventListener('resize', checkMobile);
    return () => window.removeEventListener('resize', checkMobile);
  }, []);

  // Swipe gesture handling for mobile
  const minSwipeDistance = 50;

  const onTouchStart = (e) => {
    setTouchEnd(null);
    setTouchStart(e.targetTouches[0].clientX);
  };

  const onTouchMove = (e) => {
    setTouchEnd(e.targetTouches[0].clientX);
  };

  const onTouchEnd = () => {
    if (!touchStart || !touchEnd) return;
    
    const distance = touchStart - touchEnd;
    const isLeftSwipe = distance > minSwipeDistance;
    const isRightSwipe = distance < -minSwipeDistance;
    
    if (isRightSwipe && !showMobileSidebar) {
      setShowMobileSidebar(true);
    }
    if (isLeftSwipe && showMobileSidebar) {
      setShowMobileSidebar(false);
    }
  };

  useEffect(() => {
    base44.auth.me().then(setUser).catch(() => {});
    
    const metaDescription = document.createElement('meta');
    metaDescription.name = 'description';
    metaDescription.content = 'Rocket Yap - A legitimate, secure communication platform for chat and voice calls. Connect with friends and communities safely.';
    document.head.appendChild(metaDescription);
    
    const metaKeywords = document.createElement('meta');
    metaKeywords.name = 'keywords';
    metaKeywords.content = 'chat, communication, voice calls, messaging, legitimate, secure, social, community';
    document.head.appendChild(metaKeywords);
    
    const metaAuthor = document.createElement('meta');
    metaAuthor.name = 'author';
    metaAuthor.content = 'Rocket Yap';
    document.head.appendChild(metaAuthor);
    
    const metaRobots = document.createElement('meta');
    metaRobots.name = 'robots';
    metaRobots.content = 'index, follow';
    document.head.appendChild(metaRobots);
    
    metaTagsRef.current = [metaDescription, metaKeywords, metaAuthor, metaRobots];

    const meteredScript = document.createElement('script');
    meteredScript.src = 'https://cdn.metered.ca/sdk/video/1.4.5/metered.min.js';
    meteredScript.async = true;
    meteredScript.onload = () => {
      window.METERED_APP_ID = 'rocketyap';
    };
    document.head.appendChild(meteredScript);

    return () => {
      metaTagsRef.current.forEach(tag => {
        if (tag && tag.parentNode) {
          tag.parentNode.removeChild(tag);
        }
      });
      if (meteredScript && meteredScript.parentNode) {
        meteredScript.parentNode.removeChild(meteredScript);
      }
    };
    }, []);

  useEffect(() => {
    const code = searchParams.get('invite');
    if (code) {
      setInviteCode(code);
      setShowInviteModal(true);
      searchParams.delete('invite');
      setSearchParams(searchParams, { replace: true });
    }
  }, [searchParams, setSearchParams]);

  useEffect(() => {
    try {
      const boingAudio = new Audio();
      const ahAudio = new Audio();
      const growlAudio = new Audio();
      const whooshAudio = new Audio();
      const clickAudio = new Audio();
      
      boingAudio.volume = 0.3;
      ahAudio.volume = 0.4;
      growlAudio.volume = 0.3;
      whooshAudio.volume = 0.3;
      clickAudio.volume = 0.2;
      
      boingAudioRef.current = boingAudio;
      ahAudioRef.current = ahAudio;
      growlAudioRef.current = growlAudio;
      whooshAudioRef.current = whooshAudio;
      clickAudioRef.current = clickAudio;
      
      const audioContext = new (window.AudioContext || window.webkitAudioContext)();
      
      const createBeep = (frequency, duration, volume) => {
        const oscillator = audioContext.createOscillator();
        const gainNode = audioContext.createGain();
        
        oscillator.connect(gainNode);
        gainNode.connect(audioContext.destination);
        
        oscillator.frequency.value = frequency;
        oscillator.type = 'sine';
        
        gainNode.gain.setValueAtTime(volume, audioContext.currentTime);
        gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + duration);
        
        oscillator.start(audioContext.currentTime);
        oscillator.stop(audioContext.currentTime + duration);
      };
      
      boingAudioRef.current.play = () => {
        createBeep(800, 0.1, 0.3);
        return Promise.resolve();
      };
      
      ahAudioRef.current.play = () => {
        createBeep(600, 0.15, 0.4);
        return Promise.resolve();
      };
      
      growlAudioRef.current.play = () => {
        createBeep(200, 0.2, 0.3);
        return Promise.resolve();
      };
      
      whooshAudioRef.current.play = () => {
        createBeep(400, 0.3, 0.3);
        return Promise.resolve();
      };
      
      clickAudioRef.current.play = () => {
        createBeep(300, 0.05, 0.2);
        return Promise.resolve();
      };
    } catch (error) {
      console.warn('Failed to load audio:', error);
    }
  }, []);

  const { data: allDMs = [] } = useQuery({
    queryKey: ['allDMs', user?.id],
    queryFn: async () => {
      if (!user?.id) return [];
      const sent = await base44.entities.Message.filter({ sender_id: user.id, is_dm: true }, '-created_date', 20);
      const received = await base44.entities.Message.filter({ dm_recipient_id: user.id, is_dm: true }, '-created_date', 20);
      const all = [...sent, ...received];
      
      return all;
    },
    enabled: !!user?.id,
    refetchInterval: 180000,
    staleTime: 120000,
  });

  const { data: pendingFriendRequests = [] } = useQuery({
    queryKey: ['pendingFriendRequests', user?.id],
    queryFn: async () => {
      if (!user?.id) return [];
      const reqs = await base44.entities.FriendRequest.filter({
        recipient_id: user.id,
        status: 'pending'
      });
      return reqs;
    },
    enabled: !!user?.id,
    refetchInterval: 180000,
    staleTime: 120000,
  });

  const { data: myNotifications = [] } = useQuery({
    queryKey: ['myNotifications', user?.id],
    queryFn: async () => {
      if (!user?.id) return [];
      return await base44.entities.Notification.filter({ 
        user_id: user.id,
        is_read: false 
      }, '-created_date');
    },
    enabled: !!user?.id,
    refetchInterval: 20000,
    staleTime: 15000,
  });

  useEffect(() => {
    if (!user) return;

    const receivedDMs = allDMs.filter(dm => dm.dm_recipient_id === user.id);
    const newDMCount = receivedDMs.length;
    const newFRCount = pendingFriendRequests.length;

    if (lastDMCount > 0 && lastDMCount < newDMCount) {
      setShowNotification(true);
      boingAudioRef.current?.play().catch(() => {});
    }

    if (lastFRCount > 0 && lastFRCount < newFRCount) {
      setShowNotification(true);
      boingAudioRef.current?.play().catch(() => {});
    }

    // Update server notifications based on actual unread notifications
    const serverIds = new Set();
    myNotifications.forEach(notif => {
      if (notif.server_id) {
        serverIds.add(notif.server_id);
      }
    });
    setServerNotifications(serverIds);

    // Play sound only for newly arrived notifications
    if (lastMentionCount > 0 && myNotifications.length > lastMentionCount) {
      boingAudioRef.current?.play().catch(() => {});
    }

    setLastDMCount(newDMCount);
    setLastFRCount(newFRCount);
    setLastMentionCount(myNotifications.length);
  }, [allDMs, pendingFriendRequests, myNotifications, user, lastDMCount, lastFRCount, lastMentionCount]);

  useEffect(() => {
    if (location.pathname.includes("DirectMessages")) {
      setShowNotification(false);
    }
    if (location.pathname.includes("ServerChat")) {
      const serverId = new URLSearchParams(location.search).get('id');
      if (serverId) {
        setServerNotifications(prev => {
          const newSet = new Set(prev);
          newSet.delete(serverId);
          return newSet;
        });
        
        const serverNotifs = myNotifications.filter(n => n.server_id === serverId);
        if (serverNotifs.length > 0) {
          Promise.all(serverNotifs.map(n => 
            base44.entities.Notification.update(n.id, { is_read: true })
          )).then(() => {
            queryClient.invalidateQueries({ queryKey: ['myNotifications'] });
          });
        }
      }
    }
  }, [location.pathname, location.search, myNotifications, queryClient]); // Added location.search to dependency array

  useEffect(() => {
    if (alienState !== 'idle') return;

    const animations = ['peek', 'wave', 'wiggle', 'jump', 'spin'];
    const interval = setInterval(() => {
      const randomAnim = animations[Math.floor(Math.random() * animations.length)];
      setAlienAnimation(randomAnim);
    }, 6000);

    return () => clearInterval(interval);
  }, [alienState]);

  const handleAlienClick = () => {
    if (alienState !== 'idle') return;

    setAlienState('shocked');
    ahAudioRef.current?.play().catch(() => {});
    setTimeout(() => {
      setAlienState('angry');
      growlAudioRef.current?.play().catch(() => {});
      setTimeout(() => {
        setAlienState('flying');
        whooshAudioRef.current?.play().catch(() => {});
        whooshIntervalRef.current = setInterval(() => {
          whooshAudioRef.current?.play().catch(() => {});
        }, 800);
        
        setTimeout(() => {
          if (whooshIntervalRef.current) {
            clearInterval(whooshIntervalRef.current);
            whooshIntervalRef.current = null;
          }
          setAlienState('idle');
          setAlienAnimation('peek');
        }, 8000);
      }, 1500);
    }, 1000);
  };

  const handleAlienEatUI = () => {
    if (alienState !== 'idle') return;

    const buttons = document.querySelectorAll('.nav-button, .plus-button, .settings-button');
    if (buttons.length === 0) return;
    
    const randomButton = buttons[Math.floor(Math.random() * buttons.length)];
    const buttonRect = randomButton.getBoundingClientRect();
    
    setEatenButton({
      x: buttonRect.left,
      y: buttonRect.top,
      width: buttonRect.width,
      height: buttonRect.height,
      element: randomButton
    });
    
    randomButton.style.transition = 'opacity 0.3s';
    
    // 1. Get in UFO
    setAlienState('entering-ufo');
    boingAudioRef.current?.play().catch(() => {});
    
    setTimeout(() => {
      // 2. Fly to button
      setAlienState('flying-to-button');
      whooshAudioRef.current?.play().catch(() => {});
      setUfoPosition({
        bottom: window.innerHeight - buttonRect.top - buttonRect.height / 2,
        right: window.innerWidth - buttonRect.left - buttonRect.width / 2
      });
      
      setTimeout(() => {
        // 3. Steal button
        setAlienState('stealing-button');
        randomButton.style.opacity = '0';
        ahAudioRef.current?.play().catch(() => {});
        
        setTimeout(() => {
          // 4. Fly back
          setAlienState('flying-back');
          whooshAudioRef.current?.play().catch(() => {});
          setUfoPosition({ bottom: 0, right: 20 });
          
          setTimeout(() => {
            // 5. Exit UFO with button
            setAlienState('exiting-ufo');
            boingAudioRef.current?.play().catch(() => {});
            
            setTimeout(() => {
              // 6. Take bite
              setAlienState('taking-bite');
              growlAudioRef.current?.play().catch(() => {});
              
              setTimeout(() => {
                // 7. Shake head
                setAlienState('shaking-head');
                ahAudioRef.current?.play().catch(() => {});
                
                setTimeout(() => {
                  // 8. Throw button back
                  setAlienState('throwing-button');
                  whooshAudioRef.current?.play().catch(() => {});
                  setButtonBite({ x: buttonRect.left, y: buttonRect.top, width: buttonRect.width, height: buttonRect.height });
                  
                  setTimeout(() => {
                    // 9. Regenerate button
                    randomButton.style.opacity = '0.3';
                    randomButton.style.transition = 'opacity 15s';
                    
                    setTimeout(() => {
                      randomButton.style.opacity = '1';
                      setTimeout(() => {
                        randomButton.style.transition = '';
                        setButtonBite(null);
                        setEatenButton(null);
                      }, 100);
                    }, 100);
                    
                    setAlienState('idle');
                    setAlienAnimation('peek');
                  }, 800);
                }, 1000);
              }, 800);
            }, 600);
          }, 2500);
        }, 800);
      }, 2500);
    }, 500);
  };

  useEffect(() => {
    if (!user?.show_jalien) return;
    
    const scheduleRandomEating = () => {
      const randomDelay = 3600000 + Math.random() * 600000;
      randomEatingIntervalRef.current = setTimeout(() => {
        handleAlienEatUI();
        scheduleRandomEating();
      }, randomDelay);
    };
    
    scheduleRandomEating();
    
    return () => {
      if (randomEatingIntervalRef.current) {
        clearTimeout(randomEatingIntervalRef.current);
      }
    };
  }, [user?.show_jalien]);

  const clearThemeMutation = useMutation({
    mutationFn: async () => {
      await base44.auth.updateMe({ custom_css: '' });
    },
    onSuccess: () => {
      setUser(prev => ({
        ...prev,
        custom_css: ''
      }));
      queryClient.invalidateQueries({ queryKey: ['user'] });
      toast.success("Theme reset to default!");
      window.location.reload();
    },
  });

  useEffect(() => {
    let typedKeys = '';
    let typingTimeout = null;
    
    const handleKeyPress = (e) => {
      if (e.ctrlKey && e.shiftKey && e.key === 'A') {
        e.preventDefault();
        setShowAdminCodeDialog(true);
        return;
      }

      const activeElement = document.activeElement;
      const isTextInput = activeElement?.tagName === 'INPUT' || 
                         activeElement?.tagName === 'TEXTAREA' || 
                         activeElement?.contentEditable === 'true';
      
      if (isTextInput) return;

      if (e.key === '`') {
        if (user?.show_jalien !== false) {
          handleAlienEatUI();
        }
        return;
      }

      // Handle "helpme" sequence
      if (e.key.length === 1 && /[a-z]/i.test(e.key)) {
        typedKeys += e.key.toLowerCase();
        
        if (typingTimeout) clearTimeout(typingTimeout);
        typingTimeout = setTimeout(() => {
          typedKeys = '';
        }, 1000);

        if (typedKeys.includes('helpme')) {
          clearThemeMutation.mutate();
          typedKeys = '';
        }
      }
    };

    window.addEventListener('keydown', handleKeyPress);
    return () => {
      window.removeEventListener('keydown', handleKeyPress);
      if (typingTimeout) clearTimeout(typingTimeout);
    };
  }, [user?.show_jalien, alienState, setShowAdminCodeDialog, clearThemeMutation]);

  const handleAdminCodeSubmit = () => {
    if (adminCodeInput === "1313" && user?.id === "69138c4e86748f534b71c7f7") {
      setShowAdminPanel(true);
      setShowAdminCodeDialog(false);
      setAdminCodeInput("");
    } else {
      setAdminCodeInput("");
      setShowAdminCodeDialog(false);
    }
  };

  const playClickSound = () => {
    if (clickAudioRef.current) {
      clickAudioRef.current.play().catch(() => {});
    }
  };

  const { data: myServers = [] } = useQuery({
    queryKey: ['myServers', user?.id],
    queryFn: async () => {
      if (!user?.id) return [];
      const servers = await base44.entities.ServerMember.filter({ user_id: user.id }, '-created_date');
      return servers;
    },
    enabled: !!user?.id,
    staleTime: 120000,
    gcTime: 300000,
  });

  const orderedServers = React.useMemo(() => {
    if (!user?.server_order || user.server_order.length === 0) {
      return myServers;
    }
    
    const ordered = [];
    const serverMap = new Map(myServers.map(s => [s.server_id, s]));
    
    user.server_order.forEach(serverId => {
      if (serverMap.has(serverId)) {
        ordered.push(serverMap.get(serverId));
        serverMap.delete(serverId);
      }
    });
    
    serverMap.forEach(server => ordered.push(server));
    
    return ordered;
  }, [myServers, user?.server_order]);

  const { data: serverDetails = [] } = useQuery({
    queryKey: ['serverDetailsForSidebar', orderedServers],
    queryFn: async () => {
      if (orderedServers.length === 0) return [];
      const serverIds = orderedServers.map(m => m.server_id);
      const servers = await base44.entities.Server.list();
      const filtered = servers.filter(s => serverIds.includes(s.id));
      return filtered;
    },
    enabled: orderedServers.length > 0,
    staleTime: 120000,
    gcTime: 300000,
  });

  const serverPictureMap = React.useMemo(() => {
    const map = new Map();
    serverDetails.forEach(server => {
      map.set(server.id, server.server_picture);
    });
    return map;
  }, [serverDetails]);

  const { data: isStaff = false } = useQuery({
    queryKey: ['isStaffForCopy', user?.id],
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

  const updateServerOrderMutation = useMutation({
    mutationFn: async (newOrder) => {
      await base44.auth.updateMe({
        server_order: newOrder
      });
      return newOrder;
    },
    onSuccess: (newOrder) => {
      setUser(prev => ({
        ...prev,
        server_order: newOrder
      }));
      queryClient.invalidateQueries({ queryKey: ['user'] });
    },
  });

  const handleDragEnd = (result) => {
    if (!result.destination) return;
    
    const items = Array.from(orderedServers);
    const [reorderedItem] = items.splice(result.source.index, 1);
    items.splice(result.destination.index, 0, reorderedItem);
    
    const newOrder = items.map(s => s.server_id);
    updateServerOrderMutation.mutate(newOrder);
  };

  const sidebarContent = (
    <>
      <div className="p-6 border-b border-white/10">
        <Link to={createPageUrl("Home")} className="flex items-center gap-3 group" onClick={playClickSound}>
          <img
            src="https://cdn.stoatusercontent.com/attachments/PkCVO_byJnha8zfLynbSsdznNVktG2tgyrQVSZrRVZ/original"
            alt="Rocket Yap Logo"
            className="w-16 h-16 transform group-hover:scale-110 transition-transform object-contain"
          />
          <div>
            <h1 className="text-xl font-bold text-white">Rocket Yap</h1>
            <p className="text-xs text-purple-300">Chat. Connect. Create.</p>
          </div>
        </Link>
      </div>

      <div className="px-3 py-4 space-y-1">
        <Link to={createPageUrl("Discover")} onClick={() => { playClickSound(); if (isMobile) setShowMobileSidebar(false); }}>
          <Button
            variant="ghost"
            className={cn(
              "w-full justify-start text-white/70 hover:text-white transition-all nav-button discover-button rounded-2xl relative overflow-hidden group",
              location.pathname.includes("Discover") && "bg-gradient-to-r from-purple-500/20 to-blue-500/20 text-white border border-purple-500/30"
            )}
          >
            <div className="absolute inset-0 bg-gradient-to-r from-purple-500/10 to-blue-500/10 opacity-0 group-hover:opacity-100 transition-opacity"></div>
            <div className="absolute top-0 right-0 w-16 h-16 bg-gradient-to-br from-purple-400/20 to-transparent rounded-full -mr-8 -mt-8"></div>
            <div className="absolute bottom-0 left-0 w-12 h-12 bg-gradient-to-tr from-blue-400/20 to-transparent rounded-full -ml-6 -mb-6"></div>
            <Compass className="w-5 h-5 mr-3 compass-icon relative z-10 flex-shrink-0" />
            <span className="relative z-10">{t('discover')}</span>
          </Button>
        </Link>
        <div className="relative">
          <Link 
            to={createPageUrl("DirectMessages")} 
            onClick={() => {
              playClickSound();
              setShowNotification(false);
              if (isMobile) setShowMobileSidebar(false);
            }}
          >
            <Button
              variant="ghost"
              className={cn(
                "w-full justify-start text-white/70 hover:text-white transition-all nav-button dm-button rounded-2xl relative overflow-hidden group",
                location.pathname.includes("DirectMessages") && "bg-gradient-to-r from-blue-500/20 to-cyan-500/20 text-white border border-blue-500/30"
              )}
            >
              <div className="absolute inset-0 bg-gradient-to-r from-blue-500/10 to-cyan-500/10 opacity-0 group-hover:opacity-100 transition-opacity"></div>
              <div className="absolute top-0 right-0 w-16 h-16 bg-gradient-to-br from-cyan-400/20 to-transparent rounded-full -mr-8 -mt-8"></div>
              <div className="absolute bottom-0 left-0 w-12 h-12 bg-gradient-to-tr from-blue-400/20 to-transparent rounded-full -ml-6 -mb-6"></div>
              <MessageCircle className="w-5 h-5 mr-3 message-icon relative z-10 flex-shrink-0" />
              <span className="relative z-10">{t('directMessages')}</span>
            </Button>
          </Link>
          <AnimatePresence>
            {showNotification && !location.pathname.includes("DirectMessages") && (
              <div className="absolute left-2 top-1/2 transform -translate-y-1/2 z-20">
                <NotificationAlien onClose={() => setShowNotification(false)} />
              </div>
            )}
          </AnimatePresence>
        </div>
        <Link to={createPageUrl("WhatsHappening")} onClick={() => { playClickSound(); if (isMobile) setShowMobileSidebar(false); }}>
          <Button
            variant="ghost"
            className={cn(
              "w-full justify-start text-white/70 hover:text-white transition-all nav-button relative rounded-2xl overflow-hidden group",
              location.pathname.includes("WhatsHappening") && "bg-gradient-to-r from-yellow-500/20 to-orange-500/20 text-white border border-yellow-500/30"
            )}
          >
            <div className="absolute inset-0 bg-gradient-to-r from-yellow-500/10 to-orange-500/10 opacity-0 group-hover:opacity-100 transition-opacity"></div>
            <div className="absolute top-0 right-0 w-16 h-16 bg-gradient-to-br from-orange-400/20 to-transparent rounded-full -mr-8 -mt-8"></div>
            <div className="absolute bottom-0 left-0 w-12 h-12 bg-gradient-to-tr from-yellow-400/20 to-transparent rounded-full -ml-6 -mb-6"></div>
            <Sparkles className="w-5 h-5 mr-3 relative z-10 flex-shrink-0" />
            <span className="relative z-10">{t('whatsHappening')}</span>
          </Button>
        </Link>
        <Link to={createPageUrl("Friends")} onClick={() => { playClickSound(); if (isMobile) setShowMobileSidebar(false); }}>
          <Button
            variant="ghost"
            className={cn(
              "w-full justify-start text-white/70 hover:text-white transition-all nav-button relative rounded-2xl overflow-hidden group",
              location.pathname.includes("Friends") && "bg-gradient-to-r from-blue-500/20 to-cyan-500/20 text-white border border-blue-500/30"
            )}
          >
            <div className="absolute inset-0 bg-gradient-to-r from-blue-500/10 to-cyan-500/10 opacity-0 group-hover:opacity-100 transition-opacity"></div>
            <div className="absolute top-0 right-0 w-16 h-16 bg-gradient-to-br from-cyan-400/20 to-transparent rounded-full -mr-8 -mt-8"></div>
            <div className="absolute bottom-0 left-0 w-12 h-12 bg-gradient-to-tr from-blue-400/20 to-transparent rounded-full -ml-6 -mb-6"></div>
            <Users className="w-5 h-5 mr-3 relative z-10 flex-shrink-0" />
            <span className="relative z-10">{t('friends')}</span>
          </Button>
        </Link>
        <div className="relative">
          <Link to={createPageUrl("FriendRequests")} onClick={() => { playClickSound(); if (isMobile) setShowMobileSidebar(false); }}>
            <Button
              variant="ghost"
              className={cn(
                "w-full justify-start text-white/70 hover:text-white transition-all nav-button relative rounded-2xl overflow-hidden group",
                location.pathname.includes("FriendRequests") && "bg-gradient-to-r from-green-500/20 to-emerald-500/20 text-white border border-green-500/30"
              )}
            >
              <div className="absolute inset-0 bg-gradient-to-r from-green-500/10 to-emerald-500/10 opacity-0 group-hover:opacity-100 transition-opacity"></div>
              <div className="absolute top-0 right-0 w-16 h-16 bg-gradient-to-br from-emerald-400/20 to-transparent rounded-full -mr-8 -mt-8"></div>
              <div className="absolute bottom-0 left-0 w-12 h-12 bg-gradient-to-tr from-green-400/20 to-transparent rounded-full -ml-6 -mb-6"></div>
              <UserPlus className="w-5 h-5 mr-3 relative z-10 flex-shrink-0" />
              <span className="relative z-10">{t('friendRequests')}</span>
              {pendingFriendRequests.length > 0 && (
                <span className="ml-auto bg-red-500 text-white text-xs font-bold px-2 py-0.5 rounded-full relative z-10">
                  {pendingFriendRequests.length}
                </span>
              )}
            </Button>
          </Link>
        </div>
        <Button
          variant="ghost"
          onClick={() => {
            playClickSound();
            setShowDonateDialog(true);
            if (isMobile) setShowMobileSidebar(false);
          }}
          className="w-full justify-start text-white/70 hover:text-white transition-all nav-button donate-button rounded-2xl relative overflow-hidden group"
        >
          <div className="absolute inset-0 bg-gradient-to-r from-pink-500/10 to-red-500/10 opacity-0 group-hover:opacity-100 transition-opacity"></div>
          <div className="absolute top-0 right-0 w-16 h-16 bg-gradient-to-br from-pink-400/20 to-transparent rounded-full -mr-8 -mt-8"></div>
          <div className="absolute bottom-0 left-0 w-12 h-12 bg-gradient-to-tr from-red-400/20 to-transparent rounded-full -ml-6 -mb-6"></div>
          <Heart className="w-5 h-5 mr-3 heart-icon transition-all relative z-10 flex-shrink-0" />
          <span className="relative z-10">{t('donate')}</span>
        </Button>
      </div>

      <div className="flex-1 overflow-hidden flex flex-col px-3">
        <div className="flex items-center justify-between py-3">
          <h3 className="text-xs font-semibold text-white/50 uppercase tracking-wider">{t('myServers')}</h3>
          <Link to={createPageUrl("Home") + "?create=true"} onClick={() => { playClickSound(); if (isMobile) setShowMobileSidebar(false); }}>
            <Button size="icon" variant="ghost" className="h-6 w-6 text-purple-400 hover:text-purple-300 hover:bg-white/10 plus-button">
              <Plus className="w-4 h-4 plus-icon transition-transform" />
            </Button>
          </Link>
        </div>
        <ScrollArea className="flex-1">
          <DragDropContext onDragEnd={handleDragEnd}>
            <Droppable droppableId="servers">
              {(provided, snapshot) => (
                <div
                  {...provided.droppableProps}
                  ref={provided.innerRef}
                  className="space-y-1 pb-4"
                >
                  {orderedServers.map((membership, index) => {
                    const handleCopyServerId = (e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      navigator.clipboard.writeText(membership.server_id);
                      toast.success("Server ID copied!");
                    };

                    const serverPicture = serverPictureMap.get(membership.server_id);
                    const hasNotification = serverNotifications.has(membership.server_id); // New: Check for server-specific notification

                    return (
                      <Draggable
                        key={membership.server_id}
                        draggableId={membership.server_id}
                        index={index}
                      >
                        {(provided, snapshot) => (
                          <div
                            ref={provided.innerRef}
                            {...provided.draggableProps}
                            className={cn(
                              "transition-all duration-200 relative", // Added relative for absolute positioning of NotificationAlien
                              snapshot.isDragging && "scale-105 rotate-2 z-50"
                            )}
                            onContextMenu={(e) => {
                              if (membership.is_owner || isStaff) {
                                e.preventDefault();
                                
                                const existingMenu = document.getElementById('server-context-menu');
                                if (existingMenu) {
                                  try {
                                    existingMenu.remove();
                                  } catch (error) {}
                                }

                                const copyButton = document.createElement('div');
                                copyButton.id = 'server-context-menu';
                                copyButton.style.position = 'fixed';
                                copyButton.style.left = e.clientX + 'px';
                                copyButton.style.top = e.clientY + 'px';
                                copyButton.style.zIndex = '9999';
                                copyButton.innerHTML = `
                                  <div class="bg-slate-950 border border-white/10 rounded-lg shadow-xl p-2 min-w-[150px]">
                                    <button class="w-full text-left px-3 py-2 text-sm text-white hover:bg-white/10 rounded flex items-center gap-2">
                                      <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                        <rect x="9" y="9" width="13" height="13" rx="2" ry="2"></rect>
                                        <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"></path>
                                      </svg>
                                      Copy Server ID
                                    </button>
                                  </div>
                                `;
                                document.body.appendChild(copyButton);
                                
                                let isRemoved = false;
                                
                                const removeMenu = () => {
                                  if (!isRemoved && copyButton) {
                                    try {
                                      copyButton.remove();
                                      isRemoved = true;
                                    } catch (error) {}
                                  }
                                };
                                
                                const button = copyButton.querySelector('button');
                                button.onclick = (event) => {
                                  event.stopPropagation();
                                  handleCopyServerId(e);
                                  removeMenu();
                                  document.removeEventListener('click', closeMenu);
                                };
                                
                                const closeMenu = (event) => {
                                  if (!isRemoved && copyButton && !copyButton.contains(event.target)) {
                                    removeMenu();
                                    document.removeEventListener('click', closeMenu);
                                  }
                                };
                                
                                setTimeout(() => document.addEventListener('click', closeMenu), 0);
                              }
                            }}
                          >
                            {/* New: Server-specific notification */}
                            {hasNotification && (
                              <div className="absolute -left-2 top-1/2 transform -translate-y-1/2 z-20">
                                <NotificationAlien onClose={async () => {
                                  setServerNotifications(prev => {
                                    const newSet = new Set(prev);
                                    newSet.delete(membership.server_id);
                                    return newSet;
                                  });
                                  
                                  // Mark notifications as read
                                  const serverNotifs = myNotifications.filter(n => n.server_id === membership.server_id);
                                  await Promise.all(serverNotifs.map(n => 
                                    base44.entities.Notification.update(n.id, { is_read: true })
                                  ));
                                  queryClient.invalidateQueries({ queryKey: ['myNotifications'] });
                                }} />
                              </div>
                            )}
                            <Link
                              to={createPageUrl("ServerChat") + `?id=${membership.server_id}`}
                              onClick={async () => { 
                                playClickSound(); 
                                if (isMobile) setShowMobileSidebar(false);

                                setServerNotifications(prev => {
                                  const newSet = new Set(prev);
                                  newSet.delete(membership.server_id);
                                  return newSet;
                                });

                                const serverNotifs = myNotifications.filter(n => n.server_id === membership.server_id);
                                if (serverNotifs.length > 0) {
                                  await Promise.all(serverNotifs.map(n => 
                                    base44.entities.Notification.update(n.id, { is_read: true })
                                  ));
                                  queryClient.invalidateQueries({ queryKey: ['myNotifications'] });
                                }
                              }}
                            >
                              <div
                                className={cn(
                                  "group flex items-center gap-3 px-3 py-2.5 rounded-xl transition-all duration-200",
                                  "bg-gradient-to-r from-white/5 to-white/[0.02] hover:from-white/10 hover:to-white/5",
                                  "border border-white/10 hover:border-white/20",
                                  "backdrop-blur-sm hover:shadow-lg hover:shadow-purple-500/10",
                                  location.search.includes(membership.server_id) && 
                                    "bg-gradient-to-r from-purple-500/30 to-pink-500/20 border-purple-500/40 shadow-lg shadow-purple-500/20",
                                  snapshot.isDragging && "shadow-2xl shadow-purple-500/30"
                                )}
                              >
                                <div
                                  {...provided.dragHandleProps}
                                  className="flex-shrink-0 cursor-grab active:cursor-grabbing opacity-0 group-hover:opacity-60 transition-opacity"
                                >
                                  <GripVertical className="w-4 h-4 text-white/40" />
                                </div>
                                
                                <div className="flex-shrink-0 relative">
                                  <div className={cn(
                                    "w-10 h-10 rounded-lg flex items-center justify-center transition-transform group-hover:scale-110 overflow-hidden",
                                    location.search.includes(membership.server_id) && "scale-110"
                                  )}>
                                    {serverPicture ? (
                                      <img 
                                        src={serverPicture}
                                        alt={membership.server_name}
                                        className="w-full h-full object-cover"
                                      />
                                    ) : (
                                      <div className="w-full h-full bg-gradient-to-br from-purple-500/20 to-blue-500/20 flex items-center justify-center">
                                        <Hash className="w-5 h-5 text-purple-300" />
                                      </div>
                                    )}
                                  </div>
                                  {membership.is_owner && (
                                    <div className="absolute -top-1 -right-1 w-5 h-5 bg-gradient-to-br from-yellow-400 to-orange-500 rounded-full flex items-center justify-center shadow-lg">
                                      <Crown className="w-3 h-3 text-white" />
                                    </div>
                                  )}
                                </div>
                                
                                <div className="flex-1 min-w-0">
                                  <p className={cn(
                                    "text-sm font-medium truncate transition-colors",
                                    location.search.includes(membership.server_id) 
                                      ? "text-white" 
                                      : "text-white/80 group-hover:text-white"
                                  )}>
                                    {membership.server_name}
                                  </p>
                                </div>
                              </div>
                            </Link>
                          </div>
                        )}
                      </Draggable>
                    );
                  })}
                  {provided.placeholder}
                  {orderedServers.length === 0 && (
                    <p className="text-xs text-white/30 text-center py-4">No servers yet</p>
                  )}
                </div>
              )}
            </Droppable>
          </DragDropContext>
        </ScrollArea>
      </div>

      {user && (
        <div className="p-4 border-t border-white/10 bg-black/20">
          <div className="flex items-center gap-3">
            {user.profile_picture ? (
              <img
                src={user.profile_picture}
                alt="Profile"
                className="w-10 h-10 rounded-full object-cover flex-shrink-0"
              />
            ) : (
              <div className="w-10 h-10 bg-gradient-to-br from-purple-500 to-blue-500 rounded-full flex items-center justify-center flex-shrink-0">
                <span className="text-white font-semibold text-sm">
                  {(user.username || user.full_name)?.[0] || 'U'}
                </span>
              </div>
            )}
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium text-white truncate">
                {user.username || user.full_name || "User"}
              </p>
            </div>
            <Button
              variant="ghost"
              size="icon"
              onClick={() => {
                playClickSound();
                setShowProfileModal(true);
              }}
              className="h-8 w-8 text-white/70 hover:text-white hover:bg-white/10 settings-button flex-shrink-0"
            >
              <Settings className="w-4 h-4 settings-icon transition-transform" />
            </Button>
          </div>
        </div>
      )}

      <div className="px-3 py-2 border-t border-white/10 text-center">
        <div className="flex items-center justify-center gap-3 text-xs text-white/40">
          <Link 
            to={createPageUrl("TermsOfService")} 
            onClick={() => { if (isMobile) setShowMobileSidebar(false); }}
            className="hover:text-white/60 transition-colors"
          >
            {t('terms')}
          </Link>
          <span>•</span>
          <Link 
            to={createPageUrl("PrivacyPolicy")} 
            onClick={() => { if (isMobile) setShowMobileSidebar(false); }}
            className="hover:text-white/60 transition-colors"
          >
            {t('privacy')}
          </Link>
          <span>•</span>
          <Link 
            to={createPageUrl("Credits")} 
            onClick={() => { if (isMobile) setShowMobileSidebar(false); }}
            className="hover:text-white/60 transition-colors"
          >
            {t('credits')}
          </Link>
        </div>
      </div>
    </>
  );

  return (
    <div 
      className="flex h-screen bg-slate-900 overflow-hidden relative"
      onTouchStart={isMobile ? onTouchStart : undefined}
      onTouchMove={isMobile ? onTouchMove : undefined}
      onTouchEnd={isMobile ? onTouchEnd : undefined}
    >


      <style>{`
        @import url('https://fonts.cdnfonts.com/css/opendyslexic');

        :root {
          --primary: 270 80% 60%;
          --secondary: 200 80% 55%;
          --accent: 340 75% 65%;
        }

        ${user?.font_family === 'opendyslexic' ? `
          * {
            font-family: 'OpenDyslexic', sans-serif !important;
          }
        ` : user?.font_family === 'sans-serif' ? `
          * {
            font-family: ui-sans-serif, system-ui, -apple-system, sans-serif !important;
          }
        ` : user?.font_family === 'serif' ? `
          * {
            font-family: ui-serif, Georgia, serif !important;
          }
        ` : user?.font_family === 'monospace' ? `
          * {
            font-family: ui-monospace, monospace !important;
          }
        ` : ''}

        .space-bg::before {
          content: '';
          position: absolute;
          top: 0;
          left: 0;
          right: 0;
          bottom: 0;
          background:
            radial-gradient(circle at 15% 20%, rgba(147, 51, 234, 0.15) 0%, transparent 25%),
            radial-gradient(circle at 85% 80%, rgba(59, 130, 246, 0.12) 0%, transparent 30%),
            radial-gradient(circle at 50% 50%, rgba(236, 72, 153, 0.08) 0%, transparent 40%),
            radial-gradient(ellipse at 70% 30%, rgba(168, 85, 247, 0.1) 0%, transparent 50%);
          pointer-events: none;
          animation: nebulaPulse 20s ease-in-out infinite;
        }

        @keyframes nebulaPulse {
          0%, 100% { opacity: 1; }
          50% { opacity: 0.7; }
        }

        .space-bg::after {
          content: '';
          position: absolute;
          top: 0;
          left: 0;
          right: 0;
          bottom: 0;
          background-image:
            radial-gradient(circle, rgba(255, 255, 255, 0.9) 1px, transparent 1px),
            radial-gradient(circle, rgba(255, 255, 255, 0.7) 1px, transparent 1px),
            radial-gradient(circle, rgba(255, 255, 255, 0.5) 1px, transparent 1px),
            radial-gradient(circle, rgba(168, 85, 247, 0.8) 1px, transparent 1px),
            radial-gradient(circle, rgba(59, 130, 246, 0.6) 1px, transparent 1px);
          background-size: 250px 250px, 350px 350px, 450px 450px, 180px 180px, 300px 300px;
          background-position: 0 0, 80px 120px, 200px 50px, 30px 80px, 150px 200px;
          opacity: 0.6;
          pointer-events: none;
          animation: twinkle 8s ease-in-out infinite, starDrift 60s linear infinite;
        }

        @keyframes twinkle {
          0%, 100% { opacity: 0.6; }
          50% { opacity: 1; }
        }

        @keyframes starDrift {
          from { transform: translate(0, 0); }
          to { transform: translate(-50px, 50px); }
        }

        @keyframes shootingStar {
          0% {
            transform: translateX(0) translateY(0);
            opacity: 1;
          }
          100% {
            transform: translateX(300px) translateY(300px);
            opacity: 0;
          }
        }

        .space-bg .shooting-star {
          position: absolute;
          width: 2px;
          height: 2px;
          background: white;
          border-radius: 50%;
          box-shadow: 0 0 4px 2px rgba(255, 255, 255, 0.8);
          animation: shootingStar 3s linear infinite;
        }

        .space-bg .shooting-star:nth-child(1) {
          top: 10%;
          left: 20%;
          animation-delay: 2s;
        }

        .space-bg .shooting-star:nth-child(2) {
          top: 60%;
          left: 80%;
          animation-delay: 5s;
        }

        .space-bg .shooting-star:nth-child(3) {
          top: 30%;
          left: 50%;
          animation-delay: 8s;
        }

        @keyframes floatPlanet {
          0%, 100% { transform: translate(0, 0) rotate(0deg); }
          50% { transform: translate(30px, -30px) rotate(180deg); }
        }

        .space-bg .planet {
          position: absolute;
          border-radius: 50%;
          animation: floatPlanet 40s ease-in-out infinite;
          pointer-events: none;
        }

        .space-bg .planet-1 {
          width: 60px;
          height: 60px;
          background: radial-gradient(circle at 30% 30%, rgba(147, 51, 234, 0.3), rgba(147, 51, 234, 0.05));
          border: 1px solid rgba(147, 51, 234, 0.2);
          top: 15%;
          right: 10%;
          animation-delay: 0s;
        }

        .space-bg .planet-2 {
          width: 40px;
          height: 40px;
          background: radial-gradient(circle at 40% 40%, rgba(59, 130, 246, 0.25), rgba(59, 130, 246, 0.03));
          border: 1px solid rgba(59, 130, 246, 0.15);
          bottom: 20%;
          left: 15%;
          animation-delay: 10s;
        }

        .space-bg .planet-3 {
          width: 80px;
          height: 80px;
          background: radial-gradient(circle at 35% 35%, rgba(236, 72, 153, 0.2), rgba(236, 72, 153, 0.02));
          border: 1px solid rgba(236, 72, 153, 0.1);
          top: 50%;
          right: 25%;
          animation-delay: 20s;
        }

        @keyframes rocketFlight {
          0% {
            left: 10%;
            bottom: 10%;
            transform: rotate(-45deg) scale(0);
            opacity: 0;
          }
          5% {
            opacity: 1;
            transform: rotate(-45deg) scale(1);
          }
          15% {
            left: 20%;
            bottom: 25%;
            transform: rotate(-30deg) scale(1);
          }
          30% {
            left: 45%;
            bottom: 55%;
            transform: rotate(-10deg) scale(1);
          }
          45% {
            left: 70%;
            bottom: 70%;
            transform: rotate(15deg) scale(1);
          }
          60% {
            left: 85%;
            bottom: 45%;
            transform: rotate(40deg) scale(1);
          }
          75% {
            left: 65%;
            bottom: 20%;
            transform: rotate(-20deg) scale(1);
          }
          90% {
            left: 30%;
            bottom: 15%;
            transform: rotate(-50deg) scale(1);
          }
          95% {
            opacity: 1;
            transform: rotate(-45deg) scale(1);
          }
          100% {
            left: 10%;
            bottom: 10%;
            transform: rotate(-45deg) scale(0);
            opacity: 0;
          }
        }

        .space-bg .rocket {
          position: absolute;
          width: 50px;
          height: 50px;
          opacity: 0;
          animation: rocketFlight 80s cubic-bezier(0.4, 0, 0.2, 1) infinite;
          animation-delay: 0s;
          pointer-events: none;
        }

        .rocket img {
          width: 100%;
          height: 100%;
          object-fit: contain;
        }

        @keyframes floatingAlienSpace {
          0% { left: 5%; bottom: 5%; transform: rotate(0deg); opacity: 0; }
          2% { opacity: 1; }
          
          8% { left: 35%; bottom: 75%; transform: rotate(180deg); }
          10% { left: 30%; bottom: 68%; transform: rotate(220deg); }
          
          18% { left: 65%; bottom: 85%; transform: rotate(400deg); }
          20% { left: 60%; bottom: 78%; transform: rotate(440deg); }
          
          28% { left: 85%; bottom: 45%; transform: rotate(620deg); }
          30% { left: 78%; bottom: 50%; transform: rotate(660deg); }
          
          38% { left: 75%; bottom: 15%; transform: rotate(840deg); }
          40% { left: 68%; bottom: 20%; transform: rotate(880deg); }
          
          48% { left: 40%; bottom: 8%; transform: rotate(1060deg); }
          50% { left: 45%; bottom: 15%; transform: rotate(1100deg); }
          
          58% { left: 15%; bottom: 30%; transform: rotate(1280deg); }
          60% { left: 20%; bottom: 35%; transform: rotate(1320deg); }
          
          68% { left: 10%; bottom: 70%; transform: rotate(1500deg); }
          70% { left: 15%; bottom: 65%; transform: rotate(1540deg); }
          
          78% { left: 50%; bottom: 82%; transform: rotate(1720deg); }
          80% { left: 45%; bottom: 75%; transform: rotate(1760deg); }
          
          88% { left: 80%; bottom: 60%; transform: rotate(1940deg); }
          90% { left: 75%; bottom: 55%; transform: rotate(1980deg); }
          
          98% { opacity: 1; left: 95%; bottom: 25%; transform: rotate(2160deg); }
          100% { left: 105%; bottom: 20%; transform: rotate(2200deg); opacity: 0; }
        }

        .space-bg .floating-alien-space {
          position: absolute;
          width: 50px;
          height: 50px;
          opacity: 0;
          animation: floatingAlienSpace 120s linear infinite;
          animation-delay: 15s;
          pointer-events: none;
        }

        .floating-alien-space img {
          width: 100%;
          height: 100%;
          object-fit: contain;
          filter: drop-shadow(0 0 15px rgba(34, 197, 94, 0.6));
        }

        .space-bg .galaxy {
          position: absolute;
          width: 200px;
          height: 100px;
          background: radial-gradient(ellipse, rgba(168, 85, 247, 0.15) 0%, transparent 70%);
          filter: blur(30px);
          top: 40%;
          left: 50%;
          transform: translate(-50%, -50%) rotate(-30deg);
          animation: galaxyRotate 30s linear infinite;
          pointer-events: none;
        }

        @keyframes galaxyRotate {
          from { transform: translate(-50%, -50%) rotate(-30deg); }
          to { transform: translate(-50%, -50%) rotate(330deg); }
        }

        button {
          font-weight: 500 !important;
        }

        button[class*="outline"]:not([disabled]) {
          border-width: 1.5px !important;
          border-color: rgba(255, 255, 255, 0.4) !important;
          background: rgba(255, 255, 255, 0.05) !important;
        }

        button[class*="outline"]:not([disabled]):hover {
          border-color: rgba(255, 255, 255, 0.6) !important;
          background: rgba(255, 255, 255, 0.15) !important;
        }

        button[class*="ghost"]:not([disabled]) {
          background: rgba(255, 255, 255, 0.05) !important;
        }

        button[class*="ghost"]:not([disabled]):hover {
          background: rgba(255, 255, 255, 0.15) !important;
        }

        button[class*="gradient"],
        button[class*="bg-gradient"],
        button[class*="from-purple"],
        button[class*="from-blue"] {
          font-weight: 600 !important;
          box-shadow: 0 4px 12px rgba(139, 92, 246, 0.3) !important;
        }

        button[class*="gradient"]:hover,
        button[class*="bg-gradient"]:hover,
        button[class*="from-purple"]:hover,
        button[class*="from-blue"]:hover {
          box-shadow: 0 6px 16px rgba(139, 92, 246, 0.4) !important;
          transform: translateY(-1px);
        }

        button[disabled] {
          opacity: 0.4 !important;
          cursor: not-allowed !important;
        }

        button[class*="destructive"]:not([disabled]),
        button[class*="bg-red"] {
          border-color: rgba(239, 68, 68, 0.4) !important;
          background: rgba(239, 68, 68, 0.15) !important;
        }

        button[class*="destructive"]:not([disabled]):hover,
        button[class*="bg-red"]:hover {
          border-color: rgba(239, 68, 68, 0.6) !important;
          background: rgba(239, 68, 68, 0.25) !important;
        }

        input:not([type="file"]):not([type="checkbox"]):not([type="radio"]),
        textarea,
        select {
          border-width: 1.5px !important;
          border-color: rgba(255, 255, 255, 0.3) !important;
          background: rgba(255, 255, 255, 0.05) !important;
        }

        input:not([type="file"]):not([type="checkbox"]):not([type="radio"]):focus,
        textarea:focus,
        select:focus {
          border-color: rgba(139, 92, 246, 0.6) !important;
          background: rgba(255, 255, 255, 0.08) !important;
          box-shadow: 0 0 0 3px rgba(139, 92, 246, 0.1) !important;
        }

        .alien-container {
          position: fixed;
          z-index: 9999;
          cursor: pointer;
          transition: bottom 2.5s cubic-bezier(0.4, 0, 0.2, 1), right 2.5s cubic-bezier(0.4, 0, 0.2, 1), transform 0.3s ease;
          bottom: ${ufoPosition.bottom}px;
          right: ${ufoPosition.right}px;
          width: 120px;
          height: 150px;
        }

        .alien-container:hover {
          transform: scale(1.05);
        }

        .alien {
          position: absolute;
          bottom: -30px;
          right: 0;
          width: 100px;
          height: 120px;
          transition: opacity 0.3s;
        }

        .alien.anim-peek {
          animation: alienPeek 4s ease-in-out infinite;
        }

        .alien.anim-wave {
          animation: alienPeek 4s ease-in-out infinite;
        }

        .alien.anim-wiggle {
          animation: alienWiggle 2s ease-in-out infinite;
        }

        .alien.anim-jump {
          animation: alienJump 1.5s ease-in-out infinite;
        }

        .alien.anim-spin {
          animation: alienSpin 3s ease-in-out infinite;
        }

        .alien.state-shocked {
          animation: alienShocked 0.1s ease-in-out 5;
        }

        .alien.state-angry {
          animation: alienAngry 0.3s ease-in-out infinite;
        }

        .alien-container.state-flying .alien {
          display: none;
        }

        .alien-container.state-entering-ufo .alien {
          animation: alienEnterUFO 0.5s ease-in-out forwards;
        }

        .alien-container.state-flying-to-button .alien {
          display: none;
        }

        .alien-container.state-stealing-button .alien {
          display: none;
        }

        .alien-container.state-flying-back .alien {
          display: none;
        }

        .alien-container.state-exiting-ufo .alien {
          animation: alienExitUFO 0.6s ease-in-out forwards;
        }

        .alien-container.state-taking-bite .alien {
          animation: alienBite 0.8s ease-in-out;
        }

        .alien-container.state-shaking-head .alien {
          animation: alienShakeHead 1s ease-in-out;
        }

        .alien-container.state-throwing-button .alien {
          animation: alienThrow 0.8s ease-in-out;
        }

        .alien-container.state-exiting-ufo .alien,
        .alien-container.state-taking-bite .alien,
        .alien-container.state-shaking-head .alien,
        .alien-container.state-throwing-button .alien {
          opacity: 1 !important;
        }

        .held-button {
          position: absolute;
          bottom: 50px;
          left: 50%;
          transform: translateX(-50%);
          width: 40px;
          height: 30px;
          background: linear-gradient(135deg, rgba(139, 92, 246, 0.8), rgba(99, 102, 241, 0.8));
          border-radius: 8px;
          border: 1px solid rgba(255, 255, 255, 0.3);
          z-index: 100;
          display: none;
        }

        .alien-container.state-exiting-ufo .held-button,
        .alien-container.state-taking-bite .held-button,
        .alien-container.state-shaking-head .held-button {
          display: block;
        }

        .alien-container.state-taking-bite .held-button {
          animation: buttonInHands 0.8s ease-in-out;
        }

        .alien-container.state-taking-bite .held-button::after {
          content: '';
          position: absolute;
          top: 5px;
          right: -3px;
          width: 15px;
          height: 20px;
          background: #1e293b;
          border-radius: 50% 0 0 50%;
          animation: biteFadeIn 0.4s ease-in-out 0.4s forwards;
          opacity: 0;
        }

        .alien-container.state-shaking-head .held-button::after {
          content: '';
          position: absolute;
          top: 5px;
          right: -3px;
          width: 15px;
          height: 20px;
          background: #1e293b;
          border-radius: 50% 0 0 50%;
          opacity: 1;
        }

        @keyframes buttonInHands {
          0%, 100% { transform: translateX(-50%) scale(1); }
          50% { transform: translateX(-50%) scale(0.9); }
        }

        @keyframes biteFadeIn {
          to { opacity: 1; }
        }

        .thrown-button {
          position: fixed;
          pointer-events: none;
          z-index: 10002;
          background: linear-gradient(135deg, rgba(139, 92, 246, 0.8), rgba(99, 102, 241, 0.8));
          border-radius: 8px;
          border: 1px solid rgba(255, 255, 255, 0.3);
          width: 40px;
          height: 30px;
          display: none;
        }

        .thrown-button.active {
          display: block;
          animation: throwToTarget 0.8s cubic-bezier(0.4, 0, 0.2, 1);
        }

        .thrown-button::after {
          content: '';
          position: absolute;
          top: 5px;
          right: -3px;
          width: 15px;
          height: 20px;
          background: #1e293b;
          border-radius: 50% 0 0 50%;
        }

        @keyframes throwToTarget {
          0% {
            transform: translate(0, 0) rotate(0deg) scale(1);
            opacity: 1;
          }
          100% {
            transform: translate(var(--throw-x), var(--throw-y)) rotate(720deg) scale(1);
            opacity: 1;
          }
        }

        @keyframes alienEnterUFO {
          from { transform: translateY(0) scale(1); opacity: 1; }
          to { transform: translateY(-40px) scale(0.3); opacity: 0; }
        }

        @keyframes alienExitUFO {
          from { transform: translateY(-40px) scale(0.3); opacity: 0; }
          to { transform: translateY(0) scale(1); opacity: 1; }
        }

        @keyframes alienBite {
          0%, 100% { transform: translateY(0); }
          25%, 75% { transform: translateY(-5px); }
          50% { transform: translateY(0); }
        }

        @keyframes alienShakeHead {
          0%, 100% { transform: rotate(0deg); }
          25% { transform: rotate(-15deg); }
          50% { transform: rotate(15deg); }
          75% { transform: rotate(-15deg); }
        }

        @keyframes alienThrow {
          0% { transform: rotate(0deg); }
          50% { transform: rotate(-45deg) translateY(-10px); }
          100% { transform: rotate(0deg); }
        }

        .alien-body {
          position: absolute;
          bottom: 0;
          left: 50%;
          transform: translateX(-50%);
          width: 80px;
          height: 80px;
          background: linear-gradient(135deg, #4ade80 0%, #22c55e 100%);
          border-radius: 50% 50% 50% 50% / 60% 60% 40% 40%;
          box-shadow:
            inset -10px -10px 20px rgba(0, 0, 0, 0.2),
            inset 10px 10px 20px rgba(255, 255, 255, 0.3),
            0 10px 30px rgba(34, 197, 94, 0.4);
          transition: all 0.3s ease;
        }

        .alien.state-shocked .alien-body {
          background: linear-gradient(135deg, #60a5fa 0%, #3b82f6 100%);
          transform: translateX(-50%) scale(0.9);
        }

        .alien.state-angry .alien-body {
          background: linear-gradient(135deg, #ef4444 0%, #dc2626 100%);
        }

        .alien-eyes {
          position: absolute;
          top: 25px;
          left: 50%;
          transform: translateX(-50%);
          display: flex;
          gap: 15px;
          transition: all 0.3s ease;
        }

        .alien.state-shocked .alien-eyes {
          transform: translateX(-50%) scale(1.5);
        }

        .alien.state-angry .alien-eyes {
          gap: 10px;
        }

        .alien-eye {
          width: 18px;
          height: 24px;
          background: rgba(0, 0, 0, 0.8);
          border-radius: 50%;
          position: relative;
          animation: blink 4s ease-in-out infinite;
          transition: all 0.3s ease;
        }

        .alien.state-shocked .alien-eye {
          width: 24px;
          height: 30px;
          animation: none;
        }

        .alien.state-angry .alien-eye {
          width: 12px;
          height: 8px;
          border-radius: 0;
          transform: skewX(-20deg);
          animation: none;
        }

        .alien-eye::after {
          content: '';
          position: absolute;
          top: 6px;
          left: 6px;
          width: 6px;
          height: 6px;
          background: white;
          border-radius: 50%;
          opacity: 0.9;
        }

        .alien.state-shocked .alien-eye::after {
          top: 8px;
          width: 8px;
          height: 8px;
        }

        .alien.state-angry .alien-eye::after {
          display: none;
        }

        .alien-mouth {
          position: absolute;
          bottom: 20px;
          left: 50%;
          transform: translateX(-50%);
          width: 25px;
          height: 12px;
          border-bottom: 3px solid rgba(0, 0, 0, 0.3);
          border-radius: 0 0 50% 50%;
          transition: all 0.3s ease;
        }

        .alien.state-shocked .alien-mouth {
          width: 30px;
          height: 20px;
          border-radius: 50%;
          border: 3px solid rgba(0, 0, 0, 0.5);
          border-top: none;
        }

        .alien.state-angry .alien-mouth {
          width: 30px;
          height: 8px;
          border-bottom: 4px solid rgba(0, 0, 0, 0.5);
          border-radius: 50% 50% 0 0;
          transform: translateX(-50%) translateY(5px);
        }

        .alien-tentacle {
          position: absolute;
          top: -10px;
          width: 40px;
          height: 50px;
          background: linear-gradient(135deg, #4ade80 0%, #22c55e 100%);
          border-radius: 50% 50% 0 0;
          transform-origin: bottom center;
        }

        .alien-tentacle.left {
          left: -15px;
          animation: waveLeft 2s ease-in-out infinite;
        }

        .alien-tentacle.right {
          right: -15px;
          animation: waveRight 2.3s ease-in-out infinite;
        }

        .alien.state-shocked .alien-tentacle {
          animation: tentacleShocked 0.1s ease-in-out infinite !important;
        }

        .alien.state-angry .alien-tentacle {
          animation: tentacleAngry 0.2s ease-in-out infinite !important;
        }

        .alien-tentacle::after {
          content: '';
          position: absolute;
          top: -5px;
          left: 50%;
          transform: translateX(-50%);
          width: 15px;
          height: 15px;
          background: #4ade80;
          border-radius: 50%;
          box-shadow: 0 3px 10px rgba(34, 197, 94, 0.4);
        }

        .alien-ufo {
          position: absolute;
          bottom: 20px;
          left: 50%;
          transform: translateX(-50%);
          width: 120px;
          height: 60px;
          display: none;
        }

        .alien-container.state-entering-ufo .alien-ufo,
        .alien-container.state-flying-to-button .alien-ufo,
        .alien-container.state-stealing-button .alien-ufo,
        .alien-container.state-flying-back .alien-ufo {
          display: block;
          animation: ufoHover 0.5s ease-in-out infinite;
        }

        .alien-container.state-flying .alien-ufo {
          display: block;
          animation: ufoHover 0.5s ease-in-out infinite;
        }

        .ufo-top {
          position: absolute;
          top: 0;
          left: 50%;
          transform: translateX(-50%);
          width: 50px;
          height: 25px;
          background: linear-gradient(135deg, #8b5cf6 0%, #6366f1 100%);
          border-radius: 50% 50% 0 0;
          box-shadow: 0 0 20px rgba(139, 92, 246, 0.6);
        }

        .ufo-top::after {
          content: '';
          position: absolute;
          top: 5px;
          left: 50%;
          transform: translateX(-50%);
          width: 8px;
          height: 8px;
          background: #fbbf24;
          border-radius: 50%;
          box-shadow: 0 0 10px #fbbf24;
          animation: ufoLight 0.3s ease-in-out infinite;
        }

        .ufo-bottom {
          position: absolute;
          bottom: 15px;
          left: 50%;
          transform: translateX(-50%);
          width: 100px;
          height: 30px;
          background: linear-gradient(135deg, #a78bfa 0%, #8b5cf6 100%);
          border-radius: 50%;
          box-shadow:
            inset 0 5px 15px rgba(255, 255, 255, 0.3),
            0 5px 30px rgba(139, 92, 246, 0.5);
        }

        .ufo-lights {
          position: absolute;
          bottom: 17px;
          left: 50%;
          transform: translateX(-50%);
          width: 90px;
          display: flex;
          justify-content: space-around;
        }

        .ufo-light {
          width: 8px;
          height: 8px;
          border-radius: 50%;
          animation: ufoLightRotate 0.8s ease-in-out infinite;
        }

        .ufo-light:nth-child(1) {
          background: #ef4444;
          box-shadow: 0 0 10px #ef4444;
          animation-delay: 0s;
        }

        .ufo-light:nth-child(2) {
          background: #3b82f6;
          box-shadow: 0 0 10px #3b82f6;
          animation-delay: 0.2s;
        }

        .ufo-light:nth-child(3) {
          background: #22c55e;
          box-shadow: 0 0 10px #22c55e;
          animation-delay: 0.4s;
        }

        .ufo-light:nth-child(4) {
          background: #fbbf24;
          box-shadow: 0 0 10px #fbbf24;
          animation-delay: 0.6s;
        }

        .alien-in-ufo {
          position: absolute;
          top: 8px;
          left: 50%;
          transform: translateX(-50%);
          width: 30px;
          height: 30px;
          background: linear-gradient(135deg, #4ade80 0%, #22c55e 100%);
          border-radius: 50%;
          box-shadow: inset -3px -3px 8px rgba(0, 0, 0, 0.2);
        }

        .alien-in-ufo-eyes {
          position: absolute;
          top: 10px;
          left: 50%;
          transform: translateX(-50%);
          display: flex;
          gap: 8px;
        }

        .alien-in-ufo-eye {
          width: 6px;
          height: 8px;
          background: rgba(0, 0, 0, 0.8);
          border-radius: 50%;
        }

        @keyframes alienPeek {
          0%, 100% { transform: translateY(0); }
          10%, 90% { transform: translateY(-20px); }
        }

        @keyframes alienWiggle {
          0%, 100% { transform: translateY(-10px) rotate(-3deg); }
          50% { transform: translateY(-10px) rotate(3deg); }
        }

        @keyframes alienJump {
          0%, 100% { transform: translateY(0); }
          50% { transform: translateY(-40px); }
        }

        @keyframes alienSpin {
          0%, 100% { transform: translateY(-15px) rotate(0deg); }
          50% { transform: translateY(-15px) rotate(360deg); }
        }

        @keyframes alienShocked {
          0%, 100% { transform: translateY(-10px); }
          50% { transform: translateY(-15px); }
        }

        @keyframes alienAngry {
          0%, 100% { transform: translateY(-10px) scale(1); }
          50% { transform: translateY(-10px) scale(1.05); }
        }

        @keyframes waveLeft {
          0%, 100% { transform: rotate(-10deg); }
          50% { transform: rotate(25deg); }
        }

        @keyframes waveRight {
          0%, 100% { transform: rotate(10deg); }
          50% { transform: rotate(-25deg); }
        }

        @keyframes tentacleShocked {
          0%, 100% { transform: rotate(0deg); }
          50% { transform: rotate(30deg); }
        }

        @keyframes tentacleAngry {
          0%, 100% { transform: rotate(-45deg); }
          50% { transform: rotate(-55deg); }
        }

        @keyframes flyAround {
          0% {
            bottom: 0;
            right: 20px;
            transform: scale(1);
          }
          15% {
            bottom: 50%;
            right: 20%;
            transform: scale(1.2);
          }
          30% {
            bottom: 70%;
            right: 50%;
            transform: scale(1.3) rotate(20deg);
          }
          45% {
            bottom: 60%;
            right: 80%;
            transform: scale(1.2) rotate(-15deg);
          }
          60% {
            bottom: 30%;
            right: 70%;
            transform: scale(1.4) rotate(10deg);
          }
          75% {
            bottom: 50%;
            right: 40%;
            transform: scale(1.3) rotate(-20deg);
          }
          90% {
            bottom: 20%;
            right: 10%;
            transform: scale(1.1);
          }
          100% {
            bottom: 0;
            right: 20px;
            transform: scale(1) rotate(0deg);
          }
        }

        @keyframes ufoHover {
          0%, 100% { transform: translateX(-50%) translateY(0); }
          50% { transform: translateX(-50%) translateY(-5px); }
        }

        @keyframes ufoLight {
          0%, 100% { opacity: 1; }
          50% { opacity: 0.3; }
        }

        @keyframes ufoLightRotate {
          0%, 100% { transform: scale(1); }
          50% { transform: scale(1.5); }
        }

        @keyframes blink {
          0%, 48%, 52%, 100% { transform: scaleY(1); }
          50% { transform: scaleY(0.1); }
        }

        .button-bite-mark {
          position: fixed;
          pointer-events: none;
          z-index: 10001;
          background: white/10;
          border-radius: 12px;
          border: 1px solid rgba(255, 255, 255, 0.2);
          opacity: 0.6;
        }

        .button-bite-mark::before {
          content: '';
          position: absolute;
          top: 50%;
          right: -5px;
          width: 15px;
          height: 20px;
          background: transparent;
          border-radius: 50%;
          box-shadow: inset -5px 0 5px rgba(0, 0, 0, 0.3);
        }

        .nav-button {
          position: relative;
          overflow: hidden;
        }

        .nav-button::before {
          content: '';
          position: absolute;
          top: 50%;
          left: 50%;
          width: 0;
          height: 0;
          border-radius: 50%;
          background: rgba(255, 255, 255, 0.1);
          transform: translate(-50%, -50%);
          transition: width 0.4s, height 0.4s;
        }

        .nav-button:hover::before {
          width: 300px;
          height: 300px;
        }

        .nav-button > * {
          position: relative;
          z-index: 1;
        }

        .discover-button:hover .compass-icon {
          animation: spin 1s linear infinite;
        }

        @keyframes spin {
          from { transform: rotate(0deg); }
          to { transform: rotate(360deg); }
        }

        .dm-button:hover .message-icon {
          animation: bounce 0.6s ease-in-out infinite;
        }

        @keyframes bounce {
          0%, 100% { transform: translateY(0); }
          50% { transform: translateY(-4px); }
        }

        .donate-button:hover .heart-icon {
          animation: heartPulse 0.8s ease-in-out infinite;
          color: #ec4899;
        }

        @keyframes heartPulse {
          0%, 100% { transform: scale(1); }
          50% { transform: scale(1.2); }
        }

        .plus-button:hover .plus-icon {
          animation: rotate 0.5s ease-in-out;
        }

        @keyframes rotate {
          from { transform: rotate(0deg); }
          to { transform: rotate(180deg); }
        }

        .settings-button:hover .settings-icon {
          animation: spin 0.8s ease-in-out;
        }

        .server-button:hover .hash-icon {
          animation: slideRight 0.4s ease-in-out infinite alternate;
        }

        @keyframes slideRight {
          from { transform: translateX(0); }
          to { transform: translateX(3px); }
        }

        .crown-icon {
          filter: drop-shadow(0 0 2px rgba(250, 204, 21, 0.5));
        }

        @media (max-width: 768px) {
          input, textarea, select {
            font-size: 16px !important;
          }

          .space-bg {
            display: none;
          }

          .nav-button {
            padding: 12px 16px !important;
            font-size: 16px !important;
          }

          body {
            overscroll-behavior: none;
            -webkit-overflow-scrolling: touch;
          }
        }

        ${user?.custom_css || ''}
      `}</style>

      {user?.show_animated_background !== false && (
        <div className="space-bg absolute inset-0 pointer-events-none">
          <div className="shooting-star"></div>
          <div className="shooting-star"></div>
          <div className="shooting-star"></div>
          <div className="planet planet-1"></div>
          <div className="planet planet-2"></div>
          <div className="planet planet-3"></div>
          <div className="galaxy"></div>
          <div className="rocket">
            <img src="https://cdn.stoatusercontent.com/attachments/FDskUdDCfW2qlhYI2T0UyImThR5Axob-D51U2cdIGu/original" alt="Rocket" />
          </div>
          <div className="floating-alien-space">
            <img src="https://cdn.stoatusercontent.com/attachments/qQ18dw9BAaItoaEx9LjCcQVXgyzZYssxbQ0sh6qZPN/Flying%20alien.png" alt="Floating Alien" />
          </div>
        </div>
      )}

      {buttonBite && (
        <div
          className="button-bite-mark"
          style={{
            left: buttonBite.x + 'px',
            top: buttonBite.y + 'px',
            width: buttonBite.width + 'px',
            height: buttonBite.height + 'px',
          }}
        >
          <div style={{
            position: 'absolute',
            top: '5px',
            right: '-3px',
            width: '15px',
            height: '20px',
            background: '#1e293b',
            borderRadius: '50% 0 0 50%',
          }} />
        </div>
      )}

      {eatenButton && alienState === 'throwing-button' && (
        <div
          className="thrown-button active"
          style={{
            left: '20px',
            bottom: '50px',
            '--throw-x': `${eatenButton.x - 20}px`,
            '--throw-y': `${-50 + (window.innerHeight - eatenButton.y - eatenButton.height)}px`,
          }}
        />
      )}

      {!isMobile && user?.show_jalien !== false && (
        <div
          className={cn("alien-container", `state-${alienState}`)}
          onClick={handleAlienClick}
        >
          <div className={cn(
            "alien",
            alienState === 'idle' && `anim-${alienAnimation}`,
            alienState === 'shocked' && 'state-shocked',
            alienState === 'angry' && 'state-angry'
          )}>
            <div className="alien-tentacle left"></div>
            <div className="alien-tentacle right"></div>
            <div className="alien-body">
              <div className="alien-eyes">
                <div className="alien-eye"></div>
                <div className="alien-eye"></div>
              </div>
              <div className="alien-mouth"></div>
            </div>
          </div>

          <div className="held-button"></div>

          <div className="alien-ufo">
            <div className="ufo-top"></div>
            <div className="ufo-bottom"></div>
            <div className="ufo-lights">
              <div className="ufo-light"></div>
              <div className="ufo-light"></div>
              <div className="ufo-light"></div>
              <div className="ufo-light"></div>
            </div>
            <div className="alien-in-ufo">
              <div className="alien-in-ufo-eyes">
                <div className="alien-in-ufo-eye"></div>
                <div className="alien-in-ufo-eye"></div>
              </div>
            </div>
          </div>
        </div>
      )}

      {isMobile ? (
        <>
          {showMobileSidebar && (
            <div 
              className="fixed inset-0 bg-black/70 backdrop-blur-sm z-40 transition-opacity"
              onClick={() => setShowMobileSidebar(false)}
            />
          )}
          <div className={cn(
            "fixed inset-y-0 left-0 w-[85vw] max-w-sm bg-gradient-to-br from-slate-950 via-purple-950/20 to-slate-950 backdrop-blur-xl border-r-2 border-purple-500/30 flex flex-col z-50 transition-all duration-300 shadow-2xl shadow-purple-500/20",
            showMobileSidebar ? "translate-x-0" : "-translate-x-full"
          )}>
            <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-purple-500 via-pink-500 to-purple-500"></div>
            {sidebarContent}
            <div className="absolute inset-0 pointer-events-none">
              <div className="absolute top-0 right-0 w-32 h-32 bg-purple-500/10 rounded-full blur-3xl"></div>
              <div className="absolute bottom-0 left-0 w-32 h-32 bg-pink-500/10 rounded-full blur-3xl"></div>
            </div>
          </div>
        </>
      ) : (
        <div className="w-72 bg-slate-950/50 backdrop-blur-xl border-r border-white/10 flex flex-col relative z-10">
          {sidebarContent}
        </div>
      )}

      <main className="flex-1 overflow-hidden relative z-10 w-full">
        {children}
      </main>

      {user && (
        <>
          <UserProfileModal
            open={showProfileModal}
            onClose={() => setShowProfileModal(false)}
            user={user}
            onUpdate={setUser}
          />
          
          <ServerInviteModal
            inviteCode={inviteCode}
            open={showInviteModal}
            onClose={() => {
              setShowInviteModal(false);
              setInviteCode(null);
            }}
            user={user}
          />

          <AdminPanel
            open={showAdminPanel}
            onClose={() => setShowAdminPanel(false)}
            user={user}
          />
        </>
      )}

      <Dialog open={showDonateDialog} onOpenChange={setShowDonateDialog}>
        <DialogContent className="bg-slate-950 border-white/10 text-white">
          <DialogHeader>
            <DialogTitle className="text-2xl font-bold flex items-center gap-2">
              <Heart className="w-6 h-6 text-pink-400" />
              {t('donate')}
            </DialogTitle>
            <DialogDescription className="text-white/70 text-base pt-4">
              Sorry this isn't set up yet 😅 thanks for thinking about it though!
            </DialogDescription>
          </DialogHeader>
          <div className="pt-4">
            <Button
              onClick={() => setShowDonateDialog(false)}
              className="w-full bg-gradient-to-r from-purple-500 to-pink-500 hover:from-purple-600 hover:to-pink-600"
            >
              Got it!
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      <Dialog open={showAdminCodeDialog} onOpenChange={setShowAdminCodeDialog}>
        <DialogContent className="bg-slate-950 border-red-500/30 text-white">
          <DialogHeader>
            <DialogTitle className="text-red-400">Enter Admin Code</DialogTitle>
          </DialogHeader>
          <Input
            type="password"
            value={adminCodeInput}
            onChange={(e) => setAdminCodeInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') handleAdminCodeSubmit();
            }}
            placeholder="Enter code..."
            className="bg-white/5 border-white/10 text-white"
            autoFocus
          />
          <Button
            onClick={handleAdminCodeSubmit}
            className="w-full bg-gradient-to-r from-red-500 to-orange-500"
          >
            Submit
          </Button>
        </DialogContent>
      </Dialog>
    </div>
  );
}

export default function Layout({ children, currentPageName }) {
  return (
    <TranslationProvider>
      <LayoutContent children={children} currentPageName={currentPageName} />
    </TranslationProvider>
  );
}
