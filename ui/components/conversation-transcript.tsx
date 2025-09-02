"use client";

import React from "react";
import type { Message } from "@/lib/types";
import ReactMarkdown from "react-markdown";

interface ConversationTranscriptProps {
  messages: Message[];
}

export function ConversationTranscript({ messages }: ConversationTranscriptProps) {
  return (
    <div className="flex-1 h-full flex flex-col bg-white rounded-xl shadow-sm border border-gray-200">
      <div className="bg-blue-600 text-white h-12 px-4 flex items-center rounded-t-xl">
        <h2 className="font-semibold text-sm sm:text-base lg:text-lg">Conversation</h2>
      </div>
      <div className="flex-1 overflow-y-auto min-h-0 p-4">
        {messages
          .filter((m) => m.content !== "DISPLAY_SEAT_MAP")
          .map((msg, idx) => (
            <div
              key={idx}
              className={`flex mb-5 text-sm ${msg.role === "user" ? "justify-end" : "justify-start"}`}
            >
              {msg.role === "user" ? (
                <div className="ml-4 rounded-[16px] rounded-br-[4px] px-4 py-2 md:ml-24 bg-black text-white font-light max-w-[80%]">
                  <ReactMarkdown>{msg.content}</ReactMarkdown>
                </div>
              ) : (
                <div className="mr-4 rounded-[16px] rounded-bl-[4px] px-4 py-2 md:mr-24 text-zinc-900 bg-[#ECECF1] font-light max-w-[80%]">
                  <ReactMarkdown>{msg.content}</ReactMarkdown>
                </div>
              )}
            </div>
          ))}
      </div>
    </div>
  );
}


