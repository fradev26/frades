import { useState, useRef, useEffect, useCallback, MutableRefObject } from "react";
import { Button } from "@/components/ui/button";
import { X, Send, Sparkles, Loader2, Search, RotateCcw } from "lucide-react";
import ReactMarkdown from "react-markdown";
import { BookingStepsIndicator, parseStepMarkers } from "./BookingStepsIndicator";

type Msg = { role: "user" | "assistant"; content: string };

const CHAT_URL = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/business-ai-chat`;

const DEFAULT_SUGGESTIONS = [
  "Welke ritten staan er deze week gepland?",
  "Wat is ons lopende maandbedrag?",
  "Hoeveel ritten zijn er deze maand geboekt?",
];

const INLINE_SUGGESTIONS = [
  "Boek een rit",
  "Welke ritten staan er deze week gepland?",
  "Wat is ons lopende maandbedrag?",
  "Toon mijn facturen",
];

interface BusinessAIAssistantProps {
  variant?: "default" | "inline";
  onResetRef?: MutableRefObject<(() => void) | null>;
}

export function BusinessAIAssistant({ variant = "default", onResetRef }: BusinessAIAssistantProps) {
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState<Msg[]>([]);
  const [input, setInput] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  const isInline = variant === "inline";

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages]);

  useEffect(() => {
    if ((open || isInline) && inputRef.current) {
      inputRef.current.focus();
    }
  }, [open, isInline]);

  // ESC to close, Cmd+K to toggle (only for default variant)
  useEffect(() => {
    if (isInline) return;
    const handler = (e: KeyboardEvent) => {
      if (e.key === "Escape" && open) setOpen(false);
      if (e.key === "k" && (e.metaKey || e.ctrlKey)) {
        e.preventDefault();
        setOpen((prev) => !prev);
      }
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [open, isInline]);

  const resetChat = useCallback(() => {
    setMessages([]);
    setInput("");
  }, []);

  // Expose reset to parent via ref
  useEffect(() => {
    if (onResetRef) {
      onResetRef.current = resetChat;
    }
  }, [onResetRef, resetChat]);

  const streamChat = useCallback(async (allMessages: Msg[]) => {
    const { supabase } = await import("@/integrations/supabase/client");
    const { data: { session } } = await supabase.auth.getSession();
    const token = session?.access_token;

    if (!token) {
      throw new Error("U bent niet ingelogd. Log opnieuw in.");
    }

    const resp = await fetch(CHAT_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ messages: allMessages }),
    });

    if (!resp.ok) {
      const err = await resp.json().catch(() => ({ error: "Fout bij verbinden met AI" }));
      throw new Error(err.error || `Fout ${resp.status}`);
    }

    if (!resp.body) throw new Error("Geen stream beschikbaar");

    const reader = resp.body.getReader();
    const decoder = new TextDecoder();
    let textBuffer = "";
    let assistantSoFar = "";

    const upsertAssistant = (nextChunk: string) => {
      assistantSoFar += nextChunk;
      setMessages((prev) => {
        const last = prev[prev.length - 1];
        if (last?.role === "assistant") {
          return prev.map((m, i) => (i === prev.length - 1 ? { ...m, content: assistantSoFar } : m));
        }
        return [...prev, { role: "assistant", content: assistantSoFar }];
      });
    };

    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      textBuffer += decoder.decode(value, { stream: true });

      let newlineIndex: number;
      while ((newlineIndex = textBuffer.indexOf("\n")) !== -1) {
        let line = textBuffer.slice(0, newlineIndex);
        textBuffer = textBuffer.slice(newlineIndex + 1);
        if (line.endsWith("\r")) line = line.slice(0, -1);
        if (line.startsWith(":") || line.trim() === "") continue;
        if (!line.startsWith("data: ")) continue;
        const jsonStr = line.slice(6).trim();
        if (jsonStr === "[DONE]") break;

        try {
          const parsed = JSON.parse(jsonStr);
          const content = parsed.choices?.[0]?.delta?.content as string | undefined;
          if (content) upsertAssistant(content);
        } catch {
          textBuffer = line + "\n" + textBuffer;
          break;
        }
      }
    }

    if (textBuffer.trim()) {
      for (let raw of textBuffer.split("\n")) {
        if (!raw) continue;
        if (raw.endsWith("\r")) raw = raw.slice(0, -1);
        if (!raw.startsWith("data: ")) continue;
        const jsonStr = raw.slice(6).trim();
        if (jsonStr === "[DONE]") continue;
        try {
          const parsed = JSON.parse(jsonStr);
          const content = parsed.choices?.[0]?.delta?.content as string | undefined;
          if (content) upsertAssistant(content);
        } catch {}
      }
    }
  }, []);

  const send = async (text: string) => {
    if (!text.trim() || isLoading) return;

    const userMsg: Msg = { role: "user", content: text.trim() };
    const updatedMessages = [...messages, userMsg];
    setMessages(updatedMessages);
    setInput("");
    setIsLoading(true);
    if (!isInline && !open) setOpen(true);

    try {
      await streamChat(updatedMessages);
    } catch (e: any) {
      setMessages((prev) => [
        ...prev,
        { role: "assistant", content: `⚠️ ${e.message || "Er ging iets mis. Probeer het opnieuw."}` },
      ]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      send(input);
    }
  };

  const suggestions = isInline ? INLINE_SUGGESTIONS : DEFAULT_SUGGESTIONS;

  // --- Message rendering helper ---
  const renderMessages = () => (
    <>
      {messages.length === 0 && (
        <div className="space-y-6 pt-8">
          <div className="text-center space-y-2">
            <div className="h-12 w-12 rounded-full bg-primary/10 flex items-center justify-center mx-auto">
              <Sparkles className="h-6 w-6 text-primary" />
            </div>
            <p className="text-base text-muted-foreground max-w-md mx-auto">
              Hallo! Ik ben FradeX, uw AI-assistent. Ik kan u helpen met boekingen, ritten opvragen en factuurinformatie.
            </p>
          </div>
          <div className={isInline ? "flex flex-col gap-2 px-4 max-w-sm mx-auto" : "flex flex-wrap justify-center gap-2"}>
            {suggestions.map((s) => (
              <button
                key={s}
                onClick={() => send(s)}
                className="text-sm px-4 py-2.5 rounded-full border border-border hover:bg-muted/50 hover:border-primary/40 transition-colors text-foreground text-left"
              >
                {s}
              </button>
            ))}
          </div>
        </div>
      )}

      {messages.map((msg, i) => {
        if (msg.role === "user") {
          return (
            <div key={i} className="flex justify-end">
              <div className="max-w-[75%] rounded-2xl rounded-br-md px-4 py-3 text-sm bg-primary text-primary-foreground">
                <p className="whitespace-pre-wrap">{msg.content}</p>
              </div>
            </div>
          );
        }

        const { cleanText, steps } = parseStepMarkers(msg.content);

        return (
          <div key={i} className="flex justify-start gap-3">
            <div className="h-7 w-7 rounded-full bg-primary/10 flex items-center justify-center shrink-0 mt-1">
              <Sparkles className="h-3.5 w-3.5 text-primary" />
            </div>
            <div className="max-w-[75%] space-y-2">
              {steps.length > 0 && <BookingStepsIndicator steps={steps} />}
              {cleanText && (
                <div className="rounded-2xl rounded-bl-md px-4 py-3 text-sm bg-muted/50 text-foreground">
                  <div className="prose prose-sm dark:prose-invert max-w-none [&>p]:mb-1 [&>ul]:mb-1 [&>ol]:mb-1 [&>p:last-child]:mb-0">
                    <ReactMarkdown>{cleanText}</ReactMarkdown>
                  </div>
                </div>
              )}
            </div>
          </div>
        );
      })}

      {isLoading && messages[messages.length - 1]?.role === "user" && (
        <div className="flex justify-start gap-3">
          <div className="h-7 w-7 rounded-full bg-primary/10 flex items-center justify-center shrink-0">
            <Sparkles className="h-3.5 w-3.5 text-primary" />
          </div>
          <div className="bg-muted/50 rounded-2xl rounded-bl-md px-4 py-3">
            <Loader2 className="h-4 w-4 animate-spin text-muted-foreground" />
          </div>
        </div>
      )}
    </>
  );

  // --- Input bar helper ---
  const renderInput = () => (
    <div className="flex gap-3 items-end w-full overflow-hidden">
      <textarea
        ref={inputRef}
        value={input}
        onChange={(e) => setInput(e.target.value)}
        onKeyDown={handleKeyDown}
        placeholder="Stel een vraag of geef een opdracht..."
        rows={1}
        className="flex-1 min-w-0 resize-none bg-muted/30 border border-border rounded-xl px-4 py-3 text-[16px] placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/50 focus:border-primary min-h-[44px] max-h-[120px] transition-colors"
      />
      <Button
        size="icon"
        onClick={() => send(input)}
        disabled={!input.trim() || isLoading}
        className="h-[44px] w-[44px] shrink-0 rounded-xl"
      >
        <Send className="h-4 w-4" />
      </Button>
    </div>
  );

  // ========== INLINE VARIANT (mobile fullscreen) ==========
  if (isInline) {
    return (
      <div className="flex-1 flex flex-col min-h-0 overflow-hidden">
        <div className="flex-1 overflow-y-auto min-w-0" ref={scrollRef}>
          <div className="max-w-3xl mx-auto w-full px-4 py-6 space-y-4">
            {renderMessages()}
          </div>
        </div>
        <div className="border-t border-border bg-background shrink-0">
          <div className="max-w-3xl mx-auto w-full px-4 py-3 pb-safe">
            {renderInput()}
          </div>
        </div>
      </div>
    );
  }

  // ========== DEFAULT VARIANT (desktop: search bar -> overlay) ==========

  // Closed state: search bar
  if (!open) {
    return (
      <div className="w-full max-w-2xl mx-auto cursor-pointer group" onClick={() => setOpen(true)}>
        <div className="flex items-center gap-3 rounded-xl border border-border bg-muted/30 px-4 py-3 hover:border-primary/50 hover:bg-muted/50 transition-all shadow-sm">
          <Search className="h-5 w-5 text-muted-foreground group-hover:text-primary transition-colors" />
          <span className="text-sm text-muted-foreground group-hover:text-foreground transition-colors flex-1">
            Vraag de AI-assistent iets of geef een opdracht...
          </span>
          <div className="flex items-center gap-1.5 px-2 py-1 rounded-md bg-primary/10 text-primary">
            <Sparkles className="h-3.5 w-3.5" />
            <span className="text-xs font-medium">⌘K</span>
          </div>
        </div>
      </div>
    );
  }

  // Open state: fullscreen overlay
  return (
    <div className="fixed inset-0 z-50 bg-background/95 backdrop-blur-sm flex flex-col overflow-hidden">
      {/* Header */}
      <div className="border-b border-border bg-background/80 backdrop-blur-sm">
        <div className="max-w-3xl mx-auto w-full flex items-center justify-between px-4 py-3">
          <div className="flex items-center gap-3">
            <div className="h-9 w-9 rounded-full bg-primary flex items-center justify-center">
              <Sparkles className="h-4.5 w-4.5 text-primary-foreground" />
            </div>
            <div>
              <p className="text-sm font-semibold">FradeX</p>
              <p className="text-xs text-muted-foreground">Zakelijke assistent</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            {messages.length > 0 && (
              <Button variant="ghost" size="sm" onClick={resetChat} className="gap-1.5 text-muted-foreground">
                <RotateCcw className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Nieuw gesprek</span>
              </Button>
            )}
            <Button variant="ghost" size="icon" onClick={() => setOpen(false)} className="h-9 w-9">
              <X className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </div>

      {/* Messages area */}
      <div className="flex-1 overflow-y-auto" ref={scrollRef}>
        <div className="max-w-3xl mx-auto w-full px-4 py-6 space-y-4">
          {renderMessages()}
        </div>
      </div>

      {/* Input area */}
      <div className="border-t border-border bg-background/80 backdrop-blur-sm">
        <div className="max-w-3xl mx-auto w-full px-4 py-3">
          {renderInput()}
        </div>
      </div>
    </div>
  );
}
