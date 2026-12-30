"use client";

import { useEffect, useState } from "react";
import { apiFetch } from "@/lib/api";
import { formatDate } from "@/lib/utils";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Mail, MailOpen, Trash2 } from "lucide-react";

interface ContactMessageRow {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  subject: string | null;
  message: string;
  isRead: boolean;
  createdAt: string;
}

export default function ContactMessagesPage() {
  const [messages, setMessages] = useState<ContactMessageRow[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    apiFetch<{ items: ContactMessageRow[] }>("/api/admin/messages")
      .then((res) => setMessages(res.items))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  async function toggleRead(msg: ContactMessageRow) {
    const next = !msg.isRead;
    setMessages((prev) => prev.map((m) => (m.id === msg.id ? { ...m, isRead: next } : m)));
    await apiFetch(`/api/admin/messages/${msg.id}/read`, {
      method: "PATCH",
      body: JSON.stringify({ isRead: next }),
    }).catch(() => {});
  }

  async function handleDelete(id: string) {
    if (!confirm("Delete this contact message permanently?")) return;
    setMessages((prev) => prev.filter((m) => m.id !== id));
    await apiFetch(`/api/admin/messages/${id}`, { method: "DELETE" }).catch(() => {});
  }

  return (
    <div>
      <h1 className="font-display text-2xl font-bold text-primary">Contact Messages</h1>
      <p className="mt-1 text-sm text-muted-foreground">
        Messages submitted through the website contact form.
      </p>

      <div className="mt-6 space-y-4">
        {loading ? (
          <p className="text-sm text-muted-foreground">Loading messages...</p>
        ) : messages.length === 0 ? (
          <Card>
            <CardContent className="p-8 text-center text-sm text-muted-foreground">
              No contact messages received yet.
            </CardContent>
          </Card>
        ) : (
          messages.map((msg) => (
            <Card key={msg.id} className={msg.isRead ? "opacity-80" : "border-accent/50"}>
              <CardContent className="flex flex-col gap-4 p-4 sm:flex-row sm:items-start sm:justify-between sm:p-5">
                <div className="min-w-0 flex-1 space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-semibold text-primary">{msg.name}</span>
                    {!msg.isRead && (
                      <span className="rounded-full bg-accent/20 px-2 py-0.5 text-xs font-medium text-accent-foreground">
                        New
                      </span>
                    )}
                    <span className="text-xs text-muted-foreground">{formatDate(msg.createdAt)}</span>
                  </div>
                  <p className="text-xs text-muted-foreground">
                    {msg.email}
                    {msg.phone ? ` · ${msg.phone}` : ""}
                  </p>
                  {msg.subject && <p className="pt-1 text-sm font-medium text-primary">{msg.subject}</p>}
                  <p className="whitespace-pre-line text-sm text-muted-foreground">{msg.message}</p>
                </div>

                <div className="flex shrink-0 items-center gap-2">
                  <Button type="button" size="sm" variant="outline" onClick={() => toggleRead(msg)}>
                    {msg.isRead ? (
                      <>
                        <Mail className="mr-1.5 h-3.5 w-3.5" /> Mark Unread
                      </>
                    ) : (
                      <>
                        <MailOpen className="mr-1.5 h-3.5 w-3.5" /> Mark Read
                      </>
                    )}
                  </Button>
                  <button
                    type="button"
                    onClick={() => handleDelete(msg.id)}
                    title="Delete message"
                    className="rounded-md p-2 text-destructive hover:bg-destructive/10"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </CardContent>
            </Card>
          ))
        )}
      </div>
    </div>
  );
}
