import React, { useState, useEffect } from "react";
import { base44 } from "@/api/base44Client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "react-router-dom";
import { createPageUrl } from "@/utils";
import { Bot, Plus, Search, Code, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "sonner";

export default function DiscoverBots() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [user, setUser] = useState(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [newBot, setNewBot] = useState({
    name: "",
    description: "",
    avatar_url: "",
    webhook_url: "",
    is_public: true
  });

  useEffect(() => {
    base44.auth.me().then(setUser).catch(() => {});
  }, []);

  const { data: publicBots = [] } = useQuery({
    queryKey: ['publicBots'],
    queryFn: async () => {
      return await base44.entities.Bot.filter({ is_public: true }, '-created_date');
    },
  });

  const createBotMutation = useMutation({
    mutationFn: async (botData) => {
      if (!user) return;

      // Generate API key
      const apiKey = `bot_${Date.now()}_${Math.random().toString(36).substring(7)}`;

      const bot = await base44.entities.Bot.create({
        ...botData,
        owner_email: user.email,
        owner_name: user.username || user.full_name || user.email,
        api_key: apiKey
      });

      return bot;
    },
    onSuccess: (bot) => {
      queryClient.invalidateQueries({ queryKey: ['publicBots'] });
      setShowCreateModal(false);
      setNewBot({
        name: "",
        description: "",
        avatar_url: "",
        webhook_url: "",
        is_public: true
      });
      toast.success("Bot created! Check your API key below.");
      setShowApiKey(bot);
    },
  });

  const [showApiKey, setShowApiKey] = useState(null);

  const filteredBots = publicBots.filter(bot =>
    bot.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    bot.description?.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="h-full overflow-auto bg-gradient-to-br from-slate-900 via-purple-900/20 to-slate-900">
      <div className="max-w-7xl mx-auto p-8">
        {/* Header */}
        <div className="mb-8">
          <div className="flex items-center gap-3 mb-4">
            <div className="w-12 h-12 bg-gradient-to-br from-green-500 to-emerald-500 rounded-2xl flex items-center justify-center">
              <Bot className="w-6 h-6 text-white" />
            </div>
            <div>
              <h1 className="text-4xl font-bold text-white">Discover Bots</h1>
              <p className="text-white/60">Add bots to your servers or create your own</p>
            </div>
          </div>

          {/* Search and Create */}
          <div className="flex gap-3">
            <div className="relative flex-1 max-w-xl">
              <Search className="absolute left-4 top-1/2 transform -translate-y-1/2 w-5 h-5 text-white/40" />
              <Input
                placeholder="Search bots..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-12 bg-white/5 border-white/10 text-white placeholder:text-white/40 h-12 rounded-xl"
              />
            </div>
            <Button
              onClick={() => setShowCreateModal(true)}
              className="bg-gradient-to-r from-green-500 to-emerald-500 hover:from-green-600 hover:to-emerald-600 h-12"
            >
              <Plus className="w-4 h-4 mr-2" />
              Create Bot
            </Button>
          </div>
        </div>

        {/* Bots Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredBots.map((bot) => (
            <Card
              key={bot.id}
              className="bg-white/5 border-white/10 hover:bg-white/10 transition-all backdrop-blur-sm group"
            >
              <CardHeader>
                <div className="flex items-start gap-3 mb-2">
                  {bot.avatar_url ? (
                    <img
                      src={bot.avatar_url}
                      alt="Bot"
                      className="w-12 h-12 rounded-xl object-cover flex-shrink-0"
                    />
                  ) : (
                    <div className="w-12 h-12 bg-gradient-to-br from-green-500 to-emerald-500 rounded-xl flex items-center justify-center flex-shrink-0">
                      <Bot className="w-6 h-6 text-white" />
                    </div>
                  )}
                  <div className="flex-1 min-w-0">
                    <CardTitle className="text-white flex items-center gap-2">
                      {bot.name}
                      <Badge className="bg-green-500/20 text-green-400 border-green-500/30">
                        <Sparkles className="w-3 h-3 mr-1" />
                        Bot
                      </Badge>
                    </CardTitle>
                  </div>
                </div>
                <CardDescription className="text-white/60 line-clamp-2 min-h-[2.5rem]">
                  {bot.description || "No description provided"}
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="flex items-center justify-between">
                  <div className="text-sm text-white/60">
                    {bot.server_count || 0} servers
                  </div>
                  <div className="text-xs text-white/50">
                    by {bot.owner_name}
                  </div>
                </div>
                {bot.commands && bot.commands.length > 0 && (
                  <div className="mt-3 pt-3 border-t border-white/10">
                    <p className="text-xs text-white/50 mb-1">Commands:</p>
                    <div className="flex flex-wrap gap-1">
                      {bot.commands.slice(0, 3).map((cmd, i) => (
                        <Badge key={i} variant="outline" className="text-xs">
                          /{cmd.name}
                        </Badge>
                      ))}
                      {bot.commands.length > 3 && (
                        <Badge variant="outline" className="text-xs">
                          +{bot.commands.length - 3}
                        </Badge>
                      )}
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
          ))}
        </div>

        {filteredBots.length === 0 && (
          <div className="text-center py-20">
            <Bot className="w-24 h-24 text-white/20 mx-auto mb-6" />
            <h3 className="text-2xl font-semibold text-white mb-2">
              {searchQuery ? "No bots found" : "No bots yet"}
            </h3>
            <p className="text-white/60 mb-6">
              {searchQuery ? "Try a different search term" : "Be the first to create a bot!"}
            </p>
            <Button
              onClick={() => setShowCreateModal(true)}
              className="bg-gradient-to-r from-green-500 to-emerald-500 hover:from-green-600 hover:to-emerald-600"
            >
              <Plus className="w-4 h-4 mr-2" />
              Create Bot
            </Button>
          </div>
        )}

        {/* API Documentation */}
        <div className="mt-12 bg-white/5 border border-white/10 rounded-2xl p-6 backdrop-blur-sm">
          <div className="flex items-center gap-3 mb-4">
            <Code className="w-6 h-6 text-purple-400" />
            <h2 className="text-2xl font-bold text-white">Bot API Documentation</h2>
          </div>
          <div className="space-y-4 text-sm text-white/70">
            <div>
              <h3 className="text-white font-semibold mb-2">Endpoint</h3>
              <code className="bg-black/30 px-3 py-1 rounded text-purple-400">
                POST /api/bot-webhook
              </code>
            </div>
            <div>
              <h3 className="text-white font-semibold mb-2">Authentication</h3>
              <p>Include your bot's <code className="text-purple-400">api_key</code> in the request body.</p>
            </div>
            <div>
              <h3 className="text-white font-semibold mb-2">Send Message</h3>
              <pre className="bg-black/30 p-4 rounded overflow-x-auto">
{`{
  "api_key": "your_bot_api_key",
  "action": "send_message",
  "server_id": "server_id",
  "content": "Hello from bot!",
  "reply_to_message_id": "optional_message_id"
}`}
              </pre>
            </div>
            <div>
              <h3 className="text-white font-semibold mb-2">Get Bot Servers</h3>
              <pre className="bg-black/30 p-4 rounded overflow-x-auto">
{`{
  "api_key": "your_bot_api_key",
  "action": "get_servers"
}`}
              </pre>
            </div>
          </div>
        </div>
      </div>

      {/* Create Bot Modal */}
      <Dialog open={showCreateModal} onOpenChange={setShowCreateModal}>
        <DialogContent className="bg-slate-950 border-white/10 text-white max-w-md">
          <DialogHeader>
            <DialogTitle>Create Bot</DialogTitle>
            <DialogDescription className="text-white/60">
              Create a bot to automate tasks in your servers
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <Label>Bot Name</Label>
              <Input
                value={newBot.name}
                onChange={(e) => setNewBot({ ...newBot, name: e.target.value })}
                placeholder="My Awesome Bot"
                className="bg-white/5 border-white/10 text-white"
              />
            </div>
            <div>
              <Label>Description</Label>
              <Textarea
                value={newBot.description}
                onChange={(e) => setNewBot({ ...newBot, description: e.target.value })}
                placeholder="What does your bot do?"
                className="bg-white/5 border-white/10 text-white h-20"
              />
            </div>
            <div>
              <Label>Avatar URL (optional)</Label>
              <Input
                value={newBot.avatar_url}
                onChange={(e) => setNewBot({ ...newBot, avatar_url: e.target.value })}
                placeholder="https://..."
                className="bg-white/5 border-white/10 text-white"
              />
            </div>
            <div>
              <Label>Webhook URL (optional)</Label>
              <Input
                value={newBot.webhook_url}
                onChange={(e) => setNewBot({ ...newBot, webhook_url: e.target.value })}
                placeholder="https://your-server.com/webhook"
                className="bg-white/5 border-white/10 text-white"
              />
              <p className="text-xs text-white/50 mt-1">
                Receive messages sent to your bot
              </p>
            </div>
            <div className="flex gap-3 pt-4">
              <Button
                onClick={() => setShowCreateModal(false)}
                variant="outline"
                className="flex-1 border-white/20"
              >
                Cancel
              </Button>
              <Button
                onClick={() => createBotMutation.mutate(newBot)}
                disabled={!newBot.name || createBotMutation.isPending}
                className="flex-1 bg-gradient-to-r from-green-500 to-emerald-500"
              >
                Create Bot
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* API Key Modal */}
      <Dialog open={!!showApiKey} onOpenChange={() => setShowApiKey(null)}>
        <DialogContent className="bg-slate-950 border-white/10 text-white max-w-md">
          <DialogHeader>
            <DialogTitle>Bot Created Successfully!</DialogTitle>
            <DialogDescription className="text-white/60">
              Save your API key - you won't be able to see it again
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <Label>API Key</Label>
              <div className="bg-black/30 p-3 rounded font-mono text-sm text-purple-400 break-all">
                {showApiKey?.api_key}
              </div>
            </div>
            <Button
              onClick={() => {
                navigator.clipboard.writeText(showApiKey?.api_key);
                toast.success("API key copied!");
              }}
              className="w-full bg-gradient-to-r from-green-500 to-emerald-500"
            >
              Copy API Key
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}