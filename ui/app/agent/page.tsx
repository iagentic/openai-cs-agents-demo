"use client";

import { useEffect, useState } from "react";
import { AgentPanel } from "@/components/agent-panel";
import { ConversationTranscript } from "@/components/conversation-transcript";
import type { Agent, AgentEvent, GuardrailCheck, Message } from "@/lib/types";
import { callChatAPI } from "@/lib/api";

export default function AgentViewPage() {
  const [events, setEvents] = useState<AgentEvent[]>([]);
  const [agents, setAgents] = useState<Agent[]>([]);
  const [currentAgent, setCurrentAgent] = useState<string>("");
  const [guardrails, setGuardrails] = useState<GuardrailCheck[]>([]);
  const [context, setContext] = useState<Record<string, any>>({});
  const [conversationId, setConversationId] = useState<string | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);

  useEffect(() => {
    const url = new URL(window.location.href);
    const cidFromUrl = url.searchParams.get("cid");
    const cidFromStorage = localStorage.getItem("conversation_id");

    if (cidFromUrl) setConversationId(cidFromUrl);
    else if (cidFromStorage) setConversationId(cidFromStorage);

    const existingState = localStorage.getItem("agent_state");
    if (existingState) {
      try {
        const data = JSON.parse(existingState);
        if (data) {
          setCurrentAgent(data.current_agent || "");
          setContext(data.context || {});
          setEvents((data.events || []).map((e: any) => ({ ...e, timestamp: e.timestamp ?? Date.now() })));
          setAgents(data.agents || []);
          setGuardrails(data.guardrails || []);
          if (Array.isArray(data.messages)) {
            setMessages(
              data.messages.map((m: any) => ({
                id: Date.now().toString() + Math.random().toString(),
                content: m.content,
                role: m.role ?? (m.agent ? "assistant" : "user"),
                agent: m.agent,
                timestamp: new Date(),
              }))
            );
          }
        }
      } catch {}
    }

    (async () => {
      if (!cidFromUrl && !cidFromStorage) {
        const data = await callChatAPI("", "");
        setConversationId(data.conversation_id);
        localStorage.setItem("conversation_id", data.conversation_id);
        const u = new URL(window.location.href);
        u.searchParams.set("cid", data.conversation_id);
        window.history.replaceState({}, "", u.toString());
        setCurrentAgent(data.current_agent);
        setContext(data.context);
        const initialEvents = (data.events || []).map((e: any) => ({
          ...e,
          timestamp: e.timestamp ?? Date.now(),
        }));
        setEvents(initialEvents);
        setAgents(data.agents || []);
        setGuardrails(data.guardrails || []);
        localStorage.setItem(
          "agent_state",
          JSON.stringify({
            conversation_id: data.conversation_id,
            current_agent: data.current_agent,
            context: data.context,
            events: initialEvents,
            agents: data.agents || [],
            guardrails: data.guardrails || [],
            messages: data.messages || [],
          })
        );
      }
    })();

    const onStorage = (ev: StorageEvent) => {
      if (ev.key === "conversation_id" && ev.newValue) setConversationId(ev.newValue);
      if (ev.key === "agent_state" && ev.newValue) {
        try {
          const data = JSON.parse(ev.newValue);
          setCurrentAgent(data.current_agent || "");
          setContext(data.context || {});
          setEvents((data.events || []).map((e: any) => ({ ...e, timestamp: e.timestamp ?? Date.now() })));
          setAgents(data.agents || []);
          setGuardrails(data.guardrails || []);
          if (Array.isArray(data.messages)) {
            setMessages(
              data.messages.map((m: any) => ({
                id: Date.now().toString() + Math.random().toString(),
                content: m.content,
                role: m.role ?? (m.agent ? "assistant" : "user"),
                agent: m.agent,
                timestamp: new Date(),
              }))
            );
          }
        } catch {}
      }
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);

  return (
    <main className="flex h-screen gap-2 bg-gray-100 p-2">
      <AgentPanel
        agents={agents}
        currentAgent={currentAgent}
        events={events}
        guardrails={guardrails}
        context={context}
      />
      <ConversationTranscript messages={messages} />
    </main>
  );
}


