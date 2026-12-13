import { useEffect, useRef, useState } from "react";
import { Navigate, Route, Routes, useNavigate } from "react-router-dom";
import ReactMarkdown from "react-markdown";
import { Bot, Plus, MessageSquare, Send, LogOut, Sparkles, Menu, X, Trash2, Copy, Check, LoaderCircle, UserRound, Zap, ShieldCheck, ArrowUpRight } from "lucide-react";
import api from "./api";

function AuthPage({ mode, onAuth }) {
  const [isSignup, setIsSignup] = useState(mode === "signup");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const navigate = useNavigate();

  async function submit(e) {
    e.preventDefault(); setError(""); setLoading(true);
    try {
      const { data } = await api.post(`/auth/${isSignup ? "signup" : "login"}`, {
        ...(isSignup ? { name } : {}), email, password
      });
      onAuth(data); navigate("/");
    } catch (err) {
      setError(err.response?.data?.message || "Something went wrong. Please try again.");
    } finally { setLoading(false); }
  }

  return <main className="auth-shell">
    <div className="auth-glow glow-one" /><div className="auth-glow glow-two" />
    <section className="auth-card">
      <div className="brand auth-brand"><span className="brand-icon"><Sparkles size={20}/></span><span>Nexa<span className="brand-light">AI</span></span></div>
      <div className="auth-heading"><span className="eyebrow">YOUR SPACE TO THINK BIGGER</span><h1>{isSignup ? "Create your account" : "Welcome back"}</h1><p>{isSignup ? "Start a conversation with your new AI assistant." : "Sign in and pick up where your ideas left off."}</p></div>
      <form onSubmit={submit} className="auth-form">
        {isSignup && <label>Your name<input value={name} onChange={e=>setName(e.target.value)} placeholder="Alex Morgan" autoComplete="name" required maxLength={60}/></label>}
        <label>Email address<input type="email" value={email} onChange={e=>setEmail(e.target.value)} placeholder="you@example.com" autoComplete="email" required/></label>
        <label>Password<input type="password" value={password} onChange={e=>setPassword(e.target.value)} placeholder="At least 8 characters" autoComplete={isSignup?"new-password":"current-password"} minLength={8} required/></label>
        {error && <div className="error-box">{error}</div>}
        <button className="primary-btn auth-submit" disabled={loading}>{loading ? <LoaderCircle className="spin" size={18}/> : null}{isSignup ? "Create account" : "Sign in"}<ArrowUpRight size={17}/></button>
      </form>
      <p className="auth-switch">{isSignup ? "Already have an account?" : "New to Nexa AI?"} <button onClick={()=>{setIsSignup(!isSignup);setError("");}}>{isSignup?"Sign in":"Create an account"}</button></p>
      <div className="auth-foot"><ShieldCheck size={14}/> Your conversations are private to your account.</div>
    </section>
    <p className="auth-copyright">© {new Date().getFullYear()} Nexa AI · Built for curious minds</p>
  </main>;
}

function ChatApp({ user, onLogout }) {
  const [chats, setChats] = useState([]);
  const [activeId, setActiveId] = useState(null);
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [pageLoading, setPageLoading] = useState(true);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [error, setError] = useState("");
  const [copied, setCopied] = useState(-1);
  const bottomRef = useRef(null);
  const inputRef = useRef(null);

  useEffect(() => { loadChats(); }, []);
  useEffect(() => { bottomRef.current?.scrollIntoView({ behavior: "smooth" }); }, [messages, loading]);

  async function loadChats() {
    try {
      const { data } = await api.get("/chats");
      setChats(data.chats);
      if (data.chats.length) await openChat(data.chats[0]._id);
    } catch (err) { setError(err.response?.data?.message || "Could not load chats."); }
    finally { setPageLoading(false); }
  }
  async function openChat(id) {
    try {
      const { data } = await api.get(`/chats/${id}`);
      setActiveId(id); setMessages(data.chat.messages || []); setError(""); setSidebarOpen(false);
    } catch { setError("Could not open this conversation."); }
  }
  async function newChat() {
    try {
      const { data } = await api.post("/chats");
      setChats(prev => [data.chat, ...prev]);
      setActiveId(data.chat._id); setMessages([]); setError(""); setSidebarOpen(false);
      inputRef.current?.focus();
    } catch { setError("Could not create a new chat."); }
  }
  async function sendMessage(e) {
    e?.preventDefault();
    const content = input.trim();
    if (!content || loading) return;
    setError("");
    let chatId = activeId;
    try {
      if (!chatId) {
        const { data } = await api.post("/chats");
        chatId = data.chat._id; setActiveId(chatId); setChats(prev => [data.chat, ...prev]);
      }
      setMessages(prev => [...prev, { role: "user", content }]);
      setInput(""); setLoading(true);
      const { data } = await api.post(`/chats/${chatId}/messages`, { message: content });
      setMessages(data.chat.messages);
      setChats(prev => {
        const updated = { _id: data.chat._id, title: data.chat.title, updatedAt: data.chat.updatedAt };
        return [updated, ...prev.filter(c => c._id !== chatId)];
      });
    } catch (err) {
      setError(err.response?.data?.message || "Message could not be sent. Please try again.");
      setMessages(prev => prev.filter((m, i) => !(i === prev.length - 1 && m.role === "user" && m.content === content)));
      setInput(content);
    } finally { setLoading(false); inputRef.current?.focus(); }
  }
  async function deleteChat(e, id) {
    e.stopPropagation();
    if (!window.confirm("Delete this conversation?")) return;
    try {
      await api.delete(`/chats/${id}`);
      const remaining = chats.filter(c => c._id !== id);
      setChats(remaining);
      if (activeId === id) {
        if (remaining.length) await openChat(remaining[0]._id);
        else { setActiveId(null); setMessages([]); }
      }
    } catch { setError("Could not delete conversation."); }
  }
  async function copyMessage(text, index) {
    try { await navigator.clipboard.writeText(text); setCopied(index); setTimeout(()=>setCopied(-1), 1400); } catch {}
  }
  const hasMessages = messages.length > 0;

  return <div className="app-shell">
    {sidebarOpen && <button className="mobile-scrim" aria-label="Close menu" onClick={()=>setSidebarOpen(false)}/>}
    <aside className={`sidebar ${sidebarOpen?"sidebar-open":""}`}>
      <div className="sidebar-top"><div className="brand"><span className="brand-icon"><Sparkles size={19}/></span><span>Nexa<span className="brand-light">AI</span></span></div><button className="icon-btn mobile-close" onClick={()=>setSidebarOpen(false)}><X size={18}/></button></div>
      <button className="new-chat-btn" onClick={newChat}><Plus size={17}/> New conversation</button>
      <div className="history-label">YOUR CONVERSATIONS</div>
      <div className="chat-list">
        {chats.map(chat=><button key={chat._id} className={`chat-item ${activeId===chat._id?"chat-active":""}`} onClick={()=>openChat(chat._id)}>
          <MessageSquare size={15}/><span>{chat.title || "New conversation"}</span><span className="delete-chat" onClick={e=>deleteChat(e,chat._id)}><Trash2 size={14}/></span>
        </button>)}
        {!chats.length && !pageLoading && <p className="empty-history">Your conversations will appear here.</p>}
      </div>
      <div className="sidebar-bottom"><div className="user-avatar">{user.name?.charAt(0)?.toUpperCase() || "U"}</div><div className="user-info"><strong>{user.name}</strong><span>{user.email}</span></div><button className="icon-btn logout-btn" title="Sign out" onClick={onLogout}><LogOut size={17}/></button></div>
    </aside>

    <main className="main-panel">
      <header className="topbar"><button className="icon-btn menu-btn" onClick={()=>setSidebarOpen(true)}><Menu size={20}/></button><div className="topbar-title"><span className="status-dot"/> Nexa AI <span className="topbar-subtitle">Personal assistant</span></div><div className="model-pill"><span/> AI ready</div></header>
      <section className="conversation">
        {pageLoading ? <div className="center-state"><LoaderCircle className="spin" size={26}/><p>Loading your workspace…</p></div> :
        !hasMessages ? <div className="welcome">
          <div className="welcome-orb"><div className="orb-inner"><Sparkles size={31}/></div></div>
          <span className="eyebrow">A LITTLE HELP GOES A LONG WAY</span>
          <h1>What can I help you<br/><span>figure out today?</span></h1>
          <p>Ask a question, explore an idea, or get a little help with your next big thing.</p>
          <div className="suggestion-grid">
            {[
              ["Code & development","Help me understand an API","</>"],
              ["Learn something new","Explain machine learning simply","✳"],
              ["Writing & ideas","Help me write a clear project plan","✎"],
              ["Everyday questions","Give me tips to stay focused","✦"]
            ].map(([title,prompt,icon])=><button className="suggestion-card" key={title} onClick={()=>{setInput(prompt);inputRef.current?.focus();}}><span className="suggestion-icon">{icon}</span><span><strong>{title}</strong><small>{prompt}</small></span><ArrowUpRight size={15}/></button>)}
          </div>
        </div> :
        <div className="messages-wrap">{messages.map((message,index)=><article className={`message-row ${message.role}`} key={`${index}-${message.createdAt||""}`}>
          <div className={`message-avatar ${message.role==="assistant"?"ai-avatar":"human-avatar"}`}>{message.role==="assistant"?<Sparkles size={16}/>:<UserRound size={16}/>}</div>
          <div className="message-content"><div className="message-author">{message.role==="assistant"?"Nexa AI":"You"}</div><div className="markdown-body"><ReactMarkdown>{message.content}</ReactMarkdown></div>
          {message.role==="assistant" && <button className="copy-btn" onClick={()=>copyMessage(message.content,index)}>{copied===index?<Check size={14}/>:<Copy size={14}/>} {copied===index?"Copied":"Copy response"}</button>}</div>
        </article>)}{loading && <article className="message-row assistant"><div className="message-avatar ai-avatar"><Sparkles size={16}/></div><div className="message-content"><div className="message-author">Nexa AI</div><div className="typing"><i/><i/><i/></div></div></article>}<div ref={bottomRef}/></div>}
      </section>
      <div className="composer-area">
        {error && <div className="inline-error">{error}<button onClick={()=>setError("")}><X size={14}/></button></div>}
        <form className="composer" onSubmit={sendMessage}><textarea ref={inputRef} value={input} onChange={e=>setInput(e.target.value)} onKeyDown={e=>{if(e.key==="Enter"&&!e.shiftKey){e.preventDefault();sendMessage();}}} placeholder="Message Nexa AI…" rows={1} maxLength={12000}/><button className="send-btn" disabled={!input.trim()||loading} aria-label="Send message">{loading?<LoaderCircle className="spin" size={18}/>:<Send size={18}/>}</button></form>
        <div className="composer-note"><span><Zap size={12}/> Powered by Groq</span><span>AI can make mistakes. Check important information.</span></div>
      </div>
    </main>
  </div>;
}

export default function App() {
  const [auth, setAuth] = useState(null);
  const [checking, setChecking] = useState(true);
  const navigate = useNavigate();
  useEffect(() => {
    const token = localStorage.getItem("nexa_token");
    if (!token) { setChecking(false); return; }
    api.get("/auth/me").then(({data})=>setAuth({user:data.user,token})).catch(()=>localStorage.removeItem("nexa_token")).finally(()=>setChecking(false));
  }, []);
  function handleAuth(data) {
    localStorage.setItem("nexa_token", data.token);
    setAuth({ user: data.user, token: data.token });
  }
  function logout() { localStorage.removeItem("nexa_token"); setAuth(null); navigate("/login"); }
  if (checking) return <div className="boot-screen"><div className="brand"><span className="brand-icon"><Sparkles size={19}/></span>Nexa<span className="brand-light">AI</span></div><LoaderCircle className="spin" size={24}/></div>;
  return <Routes>
    <Route path="/login" element={auth?<Navigate to="/"/>:<AuthPage mode="login" onAuth={handleAuth}/>}/>
    <Route path="/signup" element={auth?<Navigate to="/"/>:<AuthPage mode="signup" onAuth={handleAuth}/>}/>
    <Route path="/" element={auth?<ChatApp user={auth.user} onLogout={logout}/>:<Navigate to="/login"/>}/>
    <Route path="*" element={<Navigate to={auth?"/":"/login"}/>}/>
  </Routes>;
}
