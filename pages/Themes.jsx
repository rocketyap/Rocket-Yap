import React, { useState, useEffect } from "react";
import { base44 } from "@/api/base44Client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Palette, Download, Upload, Pin, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "sonner";

export default function Themes() {
  const queryClient = useQueryClient();
  const [user, setUser] = useState(null);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [themeName, setThemeName] = useState("");
  const [themeDescription, setThemeDescription] = useState("");
  const [themeCSS, setThemeCSS] = useState("");

  useEffect(() => {
    base44.auth.me().then(setUser).catch(() => {});
  }, []);

  const { data: themes = [] } = useQuery({
    queryKey: ['themes'],
    queryFn: () => base44.entities.Theme.list('-created_date'),
    staleTime: 60000,
  });

  const pinnedThemes = themes.filter(t => t.is_pinned);
  const userThemes = themes
    .filter(t => !t.is_pinned)
    .sort((a, b) => {
      // Sort by downloads and activity
      const aScore = (a.downloads || 0) * 2 + (new Date(a.updated_date || a.created_date).getTime() / 1000000);
      const bScore = (b.downloads || 0) * 2 + (new Date(b.updated_date || b.created_date).getTime() / 1000000);
      
      return bScore - aScore;
    });

  const createThemeMutation = useMutation({
    mutationFn: async ({ name, description, css_content }) => {
      return await base44.entities.Theme.create({
        name,
        description,
        css_content,
        creator_email: user.email,
        creator_name: user.username || user.full_name,
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['themes'] });
      setShowCreateModal(false);
      setThemeName("");
      setThemeDescription("");
      setThemeCSS("");
      toast.success("Theme created!");
    },
  });

  const deleteThemeMutation = useMutation({
    mutationFn: (themeId) => base44.entities.Theme.delete(themeId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['themes'] });
      toast.success("Theme deleted");
    },
  });

  const applyThemeMutation = useMutation({
    mutationFn: async ({ css_content, themeId }) => {
      await base44.auth.updateMe({ custom_css: css_content });
      return themeId;
    },
    onSuccess: async (themeId) => {
      const updatedUser = await base44.auth.me();
      setUser(updatedUser);
      
      if (themeId) {
        const theme = themes.find(t => t.id === themeId);
        await base44.entities.Theme.update(themeId, {
          downloads: (theme?.downloads || 0) + 1
        });
      }
      
      queryClient.invalidateQueries({ queryKey: ['themes'] });
      toast.success("Theme applied!");
      window.location.reload();
    },
  });

  const getThemePreviewImage = (themeName) => {
    if (themeName === "Light Mode") {
      return "https://images.unsplash.com/photo-1451847251646-8a6c0dd1510c?w=400&h=300&fit=crop";
    } else if (themeName === "Default Dark") {
      return "https://images.unsplash.com/photo-1419242902214-272b3f66ee7a?w=400&h=300&fit=crop";
    }
    return "https://images.unsplash.com/photo-1557683316-973673baf926?w=400&h=300&fit=crop";
  };

  return (
    <div className="h-full overflow-auto bg-gradient-to-br from-slate-900 via-purple-900/20 to-slate-900">
      <div className="max-w-7xl mx-auto p-8">
        <div className="mb-8 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 bg-gradient-to-br from-purple-500 to-pink-500 rounded-2xl flex items-center justify-center">
              <Palette className="w-6 h-6 text-white" />
            </div>
            <div>
              <h1 className="text-4xl font-bold text-white">Themes</h1>
              <p className="text-white/60">Customize your Rocket Yap experience</p>
            </div>
          </div>
          <Button onClick={() => setShowCreateModal(true)} className="bg-gradient-to-r from-purple-500 to-pink-500 hover:from-purple-600 hover:to-pink-600">
            <Upload className="w-4 h-4 mr-2" />
            Create Theme
          </Button>
        </div>

        {pinnedThemes.length > 0 && (
          <div className="mb-8">
            <h2 className="text-2xl font-bold text-white mb-4 flex items-center gap-2">
              <Pin className="w-5 h-5" />
              Official Themes
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {pinnedThemes.map((theme) => (
                <Card key={theme.id} className="bg-white/5 border-white/10 backdrop-blur-sm hover:bg-white/10 transition-all overflow-hidden">
                  <div className="h-40 overflow-hidden">
                    <img 
                      src={getThemePreviewImage(theme.name)} 
                      alt={theme.name}
                      className="w-full h-full object-cover opacity-60"
                    />
                  </div>
                  <CardHeader>
                    <CardTitle className="text-white flex items-center gap-2">
                      <Pin className="w-4 h-4 text-yellow-400" />
                      {theme.name}
                    </CardTitle>
                    <CardDescription className="text-white/60">{theme.description}</CardDescription>
                  </CardHeader>
                  <CardContent>
                    <div className="flex items-center justify-between text-sm text-white/50 mb-4">
                      <span>By {theme.creator_name}</span>
                      <span className="flex items-center gap-1">
                        <Download className="w-4 h-4" />
                        {theme.downloads || 0}
                      </span>
                    </div>
                    <Button 
                      onClick={() => applyThemeMutation.mutate({ css_content: theme.css_content, themeId: theme.id })} 
                      disabled={applyThemeMutation.isPending}
                      className="w-full bg-purple-500 hover:bg-purple-600"
                    >
                      Apply Theme
                    </Button>
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>
        )}

        <div>
          <h2 className="text-2xl font-bold text-white mb-4">Community Themes</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {userThemes.map((theme) => (
              <Card key={theme.id} className="bg-white/5 border-white/10 backdrop-blur-sm hover:bg-white/10 transition-all overflow-hidden">
                <div className="h-40 overflow-hidden relative bg-slate-900">
                  <iframe
                    key={theme.id}
                    srcDoc={`
                      <!DOCTYPE html>
                      <html>
                        <head>
                          <style>
                            * { margin: 0; padding: 0; box-sizing: border-box; }
                            body { 
                              margin: 0; 
                              padding: 12px; 
                              background: #0f172a; 
                              font-family: system-ui;
                              transform: scale(0.6);
                              transform-origin: top left;
                              width: 166.67%;
                              height: 166.67%;
                            }
                            .sidebar {
                              background: rgba(15, 23, 42, 0.95);
                              border-right: 1px solid rgba(255,255,255,0.1);
                              padding: 12px;
                              margin-bottom: 8px;
                            }
                            .nav-button {
                              background: rgba(255,255,255,0.05);
                              border: 1px solid rgba(255,255,255,0.2);
                              color: white;
                              padding: 8px 12px;
                              border-radius: 8px;
                              font-size: 11px;
                              margin-right: 6px;
                              margin-bottom: 4px;
                              display: inline-block;
                            }
                            .message-box {
                              background: rgba(255,255,255,0.05);
                              border: 1px solid rgba(255,255,255,0.1);
                              border-radius: 12px;
                              padding: 10px;
                              margin-bottom: 6px;
                            }
                            button {
                              background: linear-gradient(135deg, #a855f7, #ec4899);
                              color: white;
                              border: none;
                              padding: 6px 14px;
                              border-radius: 8px;
                              font-size: 11px;
                              font-weight: 600;
                            }
                            button.outline {
                              background: rgba(255,255,255,0.05);
                              border: 1.5px solid rgba(255,255,255,0.4);
                            }
                            input, textarea {
                              background: rgba(255,255,255,0.05);
                              border: 1.5px solid rgba(255,255,255,0.3);
                              color: white;
                              padding: 6px 8px;
                              border-radius: 8px;
                              width: 100%;
                              font-size: 11px;
                            }
                            .badge {
                              background: rgba(147, 51, 234, 0.2);
                              color: rgb(192, 132, 252);
                              padding: 2px 8px;
                              border-radius: 6px;
                              font-size: 10px;
                              display: inline-block;
                              margin-left: 6px;
                            }
                            ${theme.css_content}
                          </style>
                        </head>
                        <body>
                          <div class="sidebar">
                            <button class="nav-button">🏠 Home</button>
                            <button class="nav-button">💬 Chat</button>
                            <button class="nav-button">⚙️ Settings</button>
                          </div>
                          <div class="message-box">
                            <div style="color: white; font-weight: 600; font-size: 11px; margin-bottom: 4px;">
                              User123 <span class="badge">Admin</span>
                            </div>
                            <div style="color: rgba(255,255,255,0.7); font-size: 10px;">Hello everyone! 👋</div>
                          </div>
                          <div style="display: flex; gap: 6px; margin-bottom: 6px;">
                            <input placeholder="Type a message..." style="flex: 1;" />
                            <button>Send</button>
                          </div>
                          <div style="display: flex; gap: 4px;">
                            <button class="outline">Cancel</button>
                            <button>Save</button>
                          </div>
                        </body>
                      </html>
                    `}
                    className="w-full h-full border-0 pointer-events-none"
                    sandbox="allow-same-origin"
                  />
                </div>
                <CardHeader>
                  <CardTitle className="text-white">{theme.name}</CardTitle>
                  <CardDescription className="text-white/60">{theme.description}</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="flex items-center justify-between text-sm text-white/50 mb-4">
                    <span>By {theme.creator_name}</span>
                    <span className="flex items-center gap-1">
                      <Download className="w-4 h-4" />
                      {theme.downloads || 0}
                    </span>
                  </div>
                  <div className="flex gap-2">
                    <Button 
                      onClick={() => applyThemeMutation.mutate({ css_content: theme.css_content, themeId: theme.id })} 
                      disabled={applyThemeMutation.isPending}
                      className="flex-1 bg-purple-500 hover:bg-purple-600"
                    >
                      Apply
                    </Button>
                    {theme.creator_email === user?.email && (
                      <Button onClick={() => deleteThemeMutation.mutate(theme.id)} variant="ghost" size="icon" className="text-red-400 hover:text-red-300">
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    )}
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>

        <Dialog open={showCreateModal} onOpenChange={setShowCreateModal}>
          <DialogContent className="bg-slate-950 border-white/10 text-white max-w-2xl">
            <DialogHeader>
              <DialogTitle>Create New Theme</DialogTitle>
            </DialogHeader>
            <div className="space-y-4">
              <Input
                placeholder="Theme name"
                value={themeName}
                onChange={(e) => setThemeName(e.target.value)}
                className="bg-white/5 border-white/10 text-white"
              />
              <Textarea
                placeholder="Theme description"
                value={themeDescription}
                onChange={(e) => setThemeDescription(e.target.value)}
                className="bg-white/5 border-white/10 text-white h-20"
              />
              <Textarea
                placeholder="CSS content..."
                value={themeCSS}
                onChange={(e) => setThemeCSS(e.target.value)}
                className="bg-white/5 border-white/10 text-white font-mono text-sm h-64"
              />
              <Button
                onClick={() => createThemeMutation.mutate({
                  name: themeName,
                  description: themeDescription,
                  css_content: themeCSS
                })}
                disabled={!themeName || !themeCSS || createThemeMutation.isPending}
                className="w-full bg-gradient-to-r from-purple-500 to-pink-500"
              >
                Create Theme
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>
    </div>
  );
}