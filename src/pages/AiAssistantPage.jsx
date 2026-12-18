import { useEffect, useRef, useState } from 'react';
import { useFinanceStore } from '../store/useFinanceStore.js';
import { SUGGESTED_PROMPTS } from '../utils/aiAssistant.js';

export function AiAssistantPage() {
  const [input, setInput] = useState('');
  const [renamingId, setRenamingId] = useState(null);
  const [renameText, setRenameText] = useState('');
  const endRef = useRef(null);

  const chatSessions = useFinanceStore((s) => s.chatSessions);
  const activeChatId = useFinanceStore((s) => s.activeChatId);
  const aiSending = useFinanceStore((s) => s.aiSending);
  const createChatSession = useFinanceStore((s) => s.createChatSession);
  const setActiveChat = useFinanceStore((s) => s.setActiveChat);
  const deleteChatSession = useFinanceStore((s) => s.deleteChatSession);
  const clearChatMessages = useFinanceStore((s) => s.clearChatMessages);
  const renameChatSession = useFinanceStore((s) => s.renameChatSession);
  const sendChatMessage = useFinanceStore((s) => s.sendChatMessage);

  const activeSession = chatSessions.find((c) => c.id === activeChatId) || chatSessions[0];

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [activeSession?.messages?.length, aiSending]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!input.trim() || aiSending) return;
    const text = input;
    setInput('');
    await sendChatMessage(text);
  };

  return (
    <div className="ai-layout">
      <div className="chat-sidebar">
        <button
          type="button"
          className="btn btn-primary btn-sm"
          style={{ width: '100%' }}
          onClick={createChatSession}
        >
          + New Chat
        </button>
        <div className="nav-section-label" style={{ paddingLeft: 4 }}>
          Recent
        </div>
        {chatSessions.length ? (
          chatSessions.map((session) => (
            <div key={session.id} className="chat-history-row">
              <button
                type="button"
                className={`chat-history-item ${session.id === activeSession?.id ? 'active' : ''}`}
                onClick={() => setActiveChat(session.id)}
                title={session.title}
              >
                {session.title}
              </button>
              <button
                type="button"
                className="icon-btn"
                style={{ width: 26, height: 26, fontSize: 12 }}
                aria-label="Delete chat"
                onClick={() => deleteChatSession(session.id)}
              >
                ✕
              </button>
            </div>
          ))
        ) : (
          <div style={{ fontSize: 12.5, color: 'var(--text-muted)', padding: '6px 8px' }}>
            No conversations yet.
          </div>
        )}
      </div>

      <div className="chat-main">
        <div className="chat-header-bar">
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0 }}>
            {renamingId === activeSession?.id ? (
              <form
                style={{ display: 'flex', gap: 6, alignItems: 'center' }}
                onSubmit={async (e) => {
                  e.preventDefault();
                  const ok = await renameChatSession(activeSession.id, renameText);
                  if (ok) setRenamingId(null);
                }}
              >
                <input
                  type="text"
                  className="form-control"
                  style={{ height: 30, fontSize: 13 }}
                  value={renameText}
                  onChange={(e) => setRenameText(e.target.value)}
                  autoFocus
                />
                <button type="submit" className="btn btn-primary btn-sm" style={{ height: 30 }}>Save</button>
              </form>
            ) : (
              <span style={{ fontWeight: 600, fontSize: 14 }}>
                {activeSession?.title || 'AI Financial Assistant'}
              </span>
            )}
            <span className="chip chip-purple">Gemini 2.5 Flash</span>
          </div>
          {activeSession && (
            <div className="row-actions">
              {renamingId !== activeSession.id && (
                <button
                  type="button"
                  className="btn btn-ghost btn-sm"
                  onClick={() => {
                    setRenamingId(activeSession.id);
                    setRenameText(activeSession.title || '');
                  }}
                >
                  Rename
                </button>
              )}
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={() => clearChatMessages(activeSession.id)}
              >
                Clear
              </button>
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={() => deleteChatSession(activeSession.id)}
              >
                Delete
              </button>
            </div>
          )}
        </div>

        <div className="chat-messages">
          {!activeSession?.messages?.length ? (
            <div className="msg msg-ai">
              <div>
                Ask me about your income, spending categories, budgets, or savings goals.
                Answers are grounded in your Supabase records via the Finora Edge Function.
              </div>
              <div className="mock-label">
                Informational insights only — not professional financial advice.
              </div>
            </div>
          ) : (
            activeSession.messages.map((msg) => (
              <div
                key={msg.id}
                className={`msg ${msg.role === 'user' ? 'msg-user' : 'msg-ai'}`}
                style={msg.isError ? { borderColor: 'var(--red)', color: 'var(--red)' } : undefined}
              >
                <div style={{ whiteSpace: 'pre-wrap' }}>{msg.text}</div>
                {msg.role === 'assistant' && !msg.isError && (
                  <div className="mock-label">
                    Informational only, not professional financial advice.
                  </div>
                )}
              </div>
            ))
          )}
          {aiSending && (
            <div className="msg msg-ai" style={{ color: 'var(--text-secondary)' }}>
              Analyzing your financial data...
            </div>
          )}
          <div ref={endRef} />
        </div>

        <div className="chat-prompts">
          {SUGGESTED_PROMPTS.map((prompt) => (
            <button
              key={prompt}
              type="button"
              className="prompt-chip"
              disabled={aiSending}
              onClick={() => sendChatMessage(prompt)}
            >
              {prompt}
            </button>
          ))}
        </div>

        <form className="chat-input-bar" onSubmit={handleSubmit}>
          <input
            type="text"
            className="chat-input"
            placeholder="Ask Finora anything about your finances..."
            autoComplete="off"
            value={input}
            disabled={aiSending}
            onChange={(e) => setInput(e.target.value)}
          />
          <button type="submit" className="btn btn-primary" disabled={aiSending || !input.trim()}>
            {aiSending ? 'Sending...' : 'Send'}
          </button>
        </form>
      </div>
    </div>
  );
}
