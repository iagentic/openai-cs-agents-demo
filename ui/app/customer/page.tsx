"use client";

import { useEffect, useState } from "react";
import { Chat } from "@/components/chat";
import { Guardrails } from "@/components/guardrails";
import type { AgentEvent, GuardrailCheck, Message, Agent } from "@/lib/types";
import { callChatAPI } from "@/lib/api";

export default function CustomerViewPage() {
  const [messages, setMessages] = useState<Message[]>([]);
  const [events, setEvents] = useState<AgentEvent[]>([]);
  const [agents, setAgents] = useState<Agent[]>([]);
  const [currentAgent, setCurrentAgent] = useState<string>("");
  const [guardrails, setGuardrails] = useState<GuardrailCheck[]>([]);
  const [context, setContext] = useState<Record<string, any>>({});
  const [conversationId, setConversationId] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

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
                role: "assistant",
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
        if (Array.isArray(data.messages)) {
          setMessages(
            data.messages.map((m: any) => ({
              id: Date.now().toString() + Math.random().toString(),
              content: m.content,
              role: "assistant",
              agent: m.agent,
              timestamp: new Date(),
            }))
          );
        }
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
        } catch {}
      }
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);

  const handleSendMessage = async (content: string) => {
    const userMsg: Message = {
      id: Date.now().toString(),
      content,
      role: "user",
      timestamp: new Date(),
    };

    setMessages((prev) => [...prev, userMsg]);
    setIsLoading(true);

    const data = await callChatAPI(content, conversationId ?? "");

    if (!conversationId) setConversationId(data.conversation_id);
    setCurrentAgent(data.current_agent);
    setContext(data.context);
    if (data.events) {
      const stamped = data.events.map((e: any) => ({
        ...e,
        timestamp: e.timestamp ?? Date.now(),
      }));
      setEvents((prev) => [...prev, ...stamped]);
    }
    if (data.agents) setAgents(data.agents);
    if (data.guardrails) setGuardrails(data.guardrails);

    if (data.messages) {
      const responses: Message[] = data.messages.map((m: any) => ({
        id: Date.now().toString() + Math.random().toString(),
        content: m.content,
        role: "assistant",
        agent: m.agent,
        timestamp: new Date(),
      }));
      setMessages((prev) => [...prev, ...responses]);
    }

    // Sync latest state for Agent page via localStorage
    localStorage.setItem("conversation_id", data.conversation_id);
    const u = new URL(window.location.href);
    u.searchParams.set("cid", data.conversation_id);
    window.history.replaceState({}, "", u.toString());
    localStorage.setItem(
      "agent_state",
      JSON.stringify({
        conversation_id: data.conversation_id,
        current_agent: data.current_agent,
        context: data.context,
        events: (data.events || []).map((e: any) => ({ ...e, timestamp: e.timestamp ?? Date.now() })),
        agents: data.agents || [],
        guardrails: data.guardrails || [],
        messages: data.messages || [],
      })
    );

    setIsLoading(false);
  };

  return (
    <main className="flex h-screen gap-2 bg-gray-100 p-2">
      <div className="flex-1 flex flex-col gap-2">
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-3">
          {(() => {
            const activeAgent = agents.find((a) => a.name === currentAgent);
            return (
              <Guardrails
                guardrails={guardrails}
                inputGuardrails={activeAgent?.input_guardrails ?? []}
              />
            );
          })()}
        </div>
        <Chat
          messages={messages}
          onSendMessage={handleSendMessage}
          isLoading={isLoading}
        />
      </div>
    </main>
  );
}


