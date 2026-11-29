import React, { useState, useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useStore } from '../context/StoreContext';
import {
  MessageSquare,
  Send,
  User,
  Trash2,
  RefreshCw,
  Clock,
} from 'lucide-react';

export const MessagesPage: React.FC = () => {
  const { user, accessToken } = useAuth();
  const { showToast } = useStore();

  const [conversations, setConversations] = useState<any[]>([]);
  const [selectedConv, setSelectedConv] = useState<any | null>(null);
  const [messages, setMessages] = useState<any[]>([]);
  const [inputBody, setInputBody] = useState('');
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);

  const messagesEndRef = useRef<HTMLDivElement>(null);

  const getHeaders = () => {
    const h: Record<string, string> = { 'Content-Type': 'application/json' };
    if (accessToken) {
      h['Authorization'] = `Bearer ${accessToken}`;
    } else if (user) {
      h['x-demo-user-id'] = user.id;
    }
    return h;
  };

  const fetchConversations = async () => {
    try {
      const res = await fetch('/api/messages/conversations', { headers: getHeaders() });
      const json = await res.json();
      if (json.success && json.data) {
        setConversations(json.data);
        if (json.data.length > 0 && !selectedConv) {
          setSelectedConv(json.data[0]);
        }
      }
    } catch {
      // Offline fallback
    } finally {
      setLoading(false);
    }
  };

  const fetchMessages = async (convId: string) => {
    try {
      const res = await fetch(`/api/messages/conversations/${convId}`, {
        headers: getHeaders(),
      });
      const json = await res.json();
      if (json.success && json.data) {
        setMessages(json.data);
      }
    } catch {
      // Ignore
    }
  };

  useEffect(() => {
    if (user) {
      fetchConversations();
    } else {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    if (selectedConv) {
      fetchMessages(selectedConv.id);
    }
  }, [selectedConv]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputBody.trim() || !selectedConv || sending) return;

    setSending(true);
    const text = inputBody.trim();
    setInputBody('');

    try {
      const res = await fetch(`/api/messages/conversations/${selectedConv.id}`, {
        method: 'POST',
        headers: getHeaders(),
        body: JSON.stringify({ body: text }),
      });
      const json = await res.json();
      if (json.success && json.data) {
        setMessages((prev) => [...prev, json.data]);
        // Update conversation preview
        setConversations((prev) =>
          prev.map((c) =>
            c.id === selectedConv.id
              ? { ...c, lastMessagePreview: text.slice(0, 80), lastMessageAt: new Date().toISOString() }
              : c
          )
        );
      }
    } catch {
      showToast('Failed to deliver message.');
    } finally {
      setSending(false);
    }
  };

  const handleDeleteMessage = async (msgId: string) => {
    if (!selectedConv) return;
    try {
      await fetch(`/api/messages/conversations/${selectedConv.id}/messages/${msgId}`, {
        method: 'DELETE',
        headers: getHeaders(),
      });
      setMessages((prev) => prev.filter((m) => m.id !== msgId));
    } catch {
      showToast('Failed to delete message.');
    }
  };

  if (!user) {
    return (
      <div className="max-w-md mx-auto py-16 text-center space-y-4">
        <h1 className="font-serif text-3xl font-semibold text-[#F5F1EA]">Messages</h1>
        <p className="text-xs text-[#A5A5A5] leading-relaxed">
          Sign in to communicate directly with artists, ask about merch shipments, and connect with fellow supporters.
        </p>
        <Link
          to="/auth"
          className="inline-block px-6 py-2.5 rounded-full bg-[#F28C45] text-black font-semibold text-xs hover:bg-[#ff9e5c]"
        >
          Sign In
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto py-8 px-4 space-y-6">
      {/* Header */}
      <div className="border-b border-[#242424] pb-6">
        <p className="text-xs font-mono uppercase tracking-[0.2em] text-[#F28C45] mb-1">
          Direct Inquiries
        </p>
        <h1 className="font-serif text-3xl font-semibold text-[#F5F1EA]">
          Messages & Fan Inquiries
        </h1>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 min-h-[550px]">
        {/* Conversations Sidebar */}
        <div className="lg:col-span-4 bg-[#181818] border border-[#242424] rounded-2xl p-4 flex flex-col space-y-3">
          <span className="text-[11px] font-mono text-[#A5A5A5] uppercase tracking-wider block px-2 pt-1">
            Conversations ({conversations.length})
          </span>

          <div className="flex-1 overflow-y-auto space-y-1.5 divide-y divide-[#202020]">
            {conversations.length === 0 ? (
              <div className="py-12 text-center text-xs text-[#666666] space-y-2">
                <MessageSquare className="w-6 h-6 mx-auto text-[#333333]" />
                <p>No active conversations.</p>
                <p className="text-[10px] text-[#555555]">
                  Start a conversation from an artist's storefront or order receipt.
                </p>
              </div>
            ) : (
              conversations.map((conv) => {
                const isSelected = selectedConv?.id === conv.id;
                return (
                  <div
                    key={conv.id}
                    onClick={() => setSelectedConv(conv)}
                    className={`p-3 rounded-xl transition-all cursor-pointer ${
                      isSelected
                        ? 'bg-[#222222] border border-[#F28C45]/40'
                        : 'hover:bg-[#1E1E1E]'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <div className="text-xs font-semibold text-[#F5F1EA]">
                        {conv.subject || 'Direct Message'}
                      </div>
                      <span className="text-[10px] font-mono text-[#666666]">
                        {new Date(conv.lastMessageAt).toLocaleDateString([], {
                          month: 'short',
                          day: 'numeric',
                        })}
                      </span>
                    </div>
                    {conv.lastMessagePreview && (
                      <p className="text-[11px] text-[#888888] line-clamp-1 mt-1">
                        {conv.lastMessagePreview}
                      </p>
                    )}
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* Message Thread */}
        <div className="lg:col-span-8 bg-[#181818] border border-[#242424] rounded-2xl flex flex-col overflow-hidden">
          {selectedConv ? (
            <>
              {/* Thread header */}
              <div className="p-4 border-b border-[#242424] bg-[#141414] flex items-center justify-between">
                <div>
                  <h3 className="text-sm font-semibold text-[#F5F1EA]">
                    {selectedConv.subject || 'Direct Message'}
                  </h3>
                  <span className="text-[10px] font-mono text-[#777777]">
                    End-to-end Needle direct messaging
                  </span>
                </div>
              </div>

              {/* Messages container */}
              <div className="flex-1 p-6 overflow-y-auto space-y-3.5 max-h-[420px]">
                {messages.length === 0 ? (
                  <div className="py-12 text-center text-xs text-[#666666]">
                    No messages in this conversation yet. Send the first message below.
                  </div>
                ) : (
                  messages.map((m) => {
                    const isMine = m.senderId === user.id;
                    return (
                      <div
                        key={m.id}
                        className={`flex flex-col group ${isMine ? 'items-end' : 'items-start'}`}
                      >
                        <div
                          className={`max-w-md px-4 py-2.5 rounded-2xl text-xs leading-relaxed relative ${
                            isMine
                              ? 'bg-[#F28C45] text-black rounded-tr-none font-medium'
                              : 'bg-[#222222] text-[#F5F1EA] rounded-tl-none border border-[#2D2D2D]'
                          }`}
                        >
                          <p>{m.body}</p>
                        </div>
                        <div className="flex items-center gap-2 mt-1 text-[10px] font-mono text-[#666666] px-1">
                          <span>
                            {new Date(m.createdAt).toLocaleTimeString([], {
                              hour: '2-digit',
                              minute: '2-digit',
                            })}
                          </span>
                          {isMine && (
                            <button
                              onClick={() => handleDeleteMessage(m.id)}
                              className="opacity-0 group-hover:opacity-100 text-[#777777] hover:text-[#EF4444] transition-opacity"
                              title="Delete message"
                            >
                              <Trash2 className="w-3 h-3" />
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })
                )}
                <div ref={messagesEndRef} />
              </div>

              {/* Message input */}
              <form onSubmit={handleSendMessage} className="p-3 border-t border-[#242424] bg-[#141414] flex gap-2">
                <input
                  type="text"
                  value={inputBody}
                  onChange={(e) => setInputBody(e.target.value)}
                  placeholder="Write a message..."
                  className="flex-1 bg-[#1A1A1A] border border-[#2A2A2A] rounded-xl px-4 py-2.5 text-xs text-[#F5F1EA] focus:outline-none focus:border-[#F28C45]"
                />
                <button
                  type="submit"
                  disabled={!inputBody.trim() || sending}
                  className="px-5 py-2.5 rounded-xl bg-[#F28C45] text-black text-xs font-semibold hover:bg-[#ff9e5c] disabled:opacity-40 transition-colors flex items-center gap-1.5"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>Send</span>
                </button>
              </form>
            </>
          ) : (
            <div className="flex-1 flex items-center justify-center p-12 text-center text-xs text-[#7A7A7A]">
              Select a conversation from the sidebar to view messages.
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
