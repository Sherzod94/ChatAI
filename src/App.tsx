import { useState, useRef, useEffect } from 'react';
import { GoogleGenAI } from "@google/genai";
import confetti from 'canvas-confetti';
import { supabase } from './lib/supabase';
import { 
  GraduationCap, 
  Code2, 
  ListChecks, 
  Bot, 
  Send, 
  User, 
  Sparkles,
  ChevronRight,
  LayoutDashboard,
  MessageSquare,
  BookOpen,
  Terminal,
  ExternalLink,
  LogIn,
  LogOut
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import ReactMarkdown from 'react-markdown';
import { cn } from '@/src/lib/utils';
import { PERSONAS, type Persona, type PersonaType } from './types';

export default function App() {
  const [activePersona, setActivePersona] = useState<Persona>(PERSONAS[0]);
  const [messages, setMessages] = useState<{ role: 'user' | 'model'; content: string; personaId?: PersonaType }[]>([]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [user, setUser] = useState<any>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    // Auth holatini tekshirish
    supabase.auth.getSession().then(({ data: { session } }) => {
      setUser(session?.user ?? null);
      if (session?.user) {
        loadMessages(session.user.id);
      }
    });

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user ?? null);
      if (session?.user) {
        loadMessages(session.user.id);
      } else {
        setMessages([]);
      }
    });

    return () => subscription.unsubscribe();
  }, []);

  const loadMessages = async (userId: string) => {
    const { data, error } = await supabase
      .from('messages')
      .select('*')
      .eq('user_id', userId)
      .order('created_at', { ascending: true });

    if (error) {
      console.error('Xabarlarni yuklashda xatolik:', error);
    } else if (data) {
      setMessages(data.map(m => ({
        role: m.role,
        content: m.content,
        personaId: m.persona_id
      })));
    }
  };

  const saveMessage = async (role: 'user' | 'model', content: string, personaId?: PersonaType) => {
    if (!user) return;

    const { error } = await supabase
      .from('messages')
      .insert([
        { 
          user_id: user.id, 
          role, 
          content, 
          persona_id: personaId 
        }
      ]);

    if (error) {
      console.error('Xabarni saqlashda xatolik:', error);
    }
  };

  const handleLogin = async () => {
    const { error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: {
        redirectTo: window.location.origin
      }
    });
    if (error) console.error('Login xatosi:', error.message);
  };

  const handleLogout = async () => {
    const { error } = await supabase.auth.signOut();
    if (error) console.error('Logout xatosi:', error.message);
  };

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const handleSend = async () => {
    if (!input.trim() || isLoading) return;

    const userMessage = input.trim();
    
    // Salut (confetti) animatsiyasi birinchi xabar yuborilganda
    if (messages.length === 0) {
      confetti({
        particleCount: 150,
        spread: 70,
        origin: { y: 0.6 },
        colors: ['#4f46e5', '#10b981', '#f59e0b', '#8b5cf6']
      });
    }

    setInput('');
    const newMessages = [...messages, { role: 'user' as const, content: userMessage }];
    setMessages(newMessages);
    setIsLoading(true);

    if (user) {
      await saveMessage('user', userMessage);
    }

    try {
      const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
      
      const response = await ai.models.generateContent({
        model: "gemini-3-flash-preview",
        contents: [
          { role: 'user', parts: [{ text: userMessage }] }
        ],
        config: {
          systemInstruction: activePersona.systemInstruction + "\nHar doim javobingizda: Nazariya + amaliyot + misol kombinatsiyasini ishlating. Agar foydalanuvchi loyiha qilmoqchi bo'lsa, to'liq reja, texnologiyalar va UI/UX maslahatlarini bering.",
          temperature: 0.7,
        },
      });

      const aiContent = response.text || "Kechirasiz, xatolik yuz berdi.";
      setMessages(prev => [...prev, { role: 'model', content: aiContent, personaId: activePersona.id }]);
      
      if (user) {
        await saveMessage('model', aiContent, activePersona.id);
      }
    } catch (error) {
      console.error("Gemini Error:", error);
      setMessages(prev => [...prev, { role: 'model', content: "Xatolik yuz berdi. Iltimos, qaytadan urinib ko'ring." }]);
    } finally {
      setIsLoading(false);
    }
  };

  const getIcon = (iconName: string) => {
    switch (iconName) {
      case 'GraduationCap': return <GraduationCap className="w-5 h-5" />;
      case 'Code2': return <Code2 className="w-5 h-5" />;
      case 'ListChecks': return <ListChecks className="w-5 h-5" />;
      case 'Bot': return <Bot className="w-5 h-5" />;
      default: return <Sparkles className="w-5 h-5" />;
    }
  };

  return (
    <div className="flex h-screen bg-slate-50 font-sans text-slate-900 overflow-hidden">
      {/* Sidebar */}
      <aside className="w-80 bg-white border-r border-slate-200 flex flex-col shadow-sm z-10">
        <div className="p-6 border-b border-slate-100">
          <div className="flex items-center gap-3 mb-2">
            <div className="w-10 h-10 rounded-xl bg-indigo-600 flex items-center justify-center text-white shadow-lg shadow-indigo-200">
              <Sparkles className="w-6 h-6" />
            </div>
            <h1 className="text-xl font-bold tracking-tight text-slate-800">SmartMentor AI</h1>
          </div>
          <p className="text-xs text-slate-500 font-medium uppercase tracking-wider">Mutaxassisni tanlang</p>
        </div>

        <nav className="flex-1 overflow-y-auto p-4 space-y-2">
          {PERSONAS.map((persona) => (
            <button
              key={persona.id}
              onClick={() => setActivePersona(persona)}
              className={cn(
                "w-full flex items-start gap-4 p-4 rounded-2xl transition-all duration-200 text-left group",
                activePersona.id === persona.id 
                  ? "bg-indigo-50 border-indigo-100 shadow-sm" 
                  : "hover:bg-slate-50 border-transparent"
              )}
            >
              <div className={cn(
                "p-2.5 rounded-xl text-white shadow-sm transition-transform group-hover:scale-110",
                persona.color
              )}>
                {getIcon(persona.icon)}
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between">
                  <h3 className={cn(
                    "font-semibold text-sm truncate",
                    activePersona.id === persona.id ? "text-indigo-900" : "text-slate-700"
                  )}>
                    {persona.name}
                  </h3>
                  {activePersona.id === persona.id && (
                    <motion.div layoutId="active-indicator">
                      <ChevronRight className="w-4 h-4 text-indigo-400" />
                    </motion.div>
                  )}
                </div>
                <p className="text-xs text-slate-500 mt-0.5 line-clamp-1">{persona.role}</p>
              </div>
            </button>
          ))}
          
          <div className="pt-4 pb-2 px-2">
            <a 
              href="https://t.me/lion_3004" 
              target="_blank" 
              rel="noopener noreferrer"
              className="flex items-center justify-between p-3 rounded-xl bg-slate-50 border border-slate-100 hover:bg-indigo-50 hover:border-indigo-100 transition-all group"
            >
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-lg bg-indigo-100 flex items-center justify-center text-indigo-600 overflow-hidden">
                  <img 
                    src="https://lh3.googleusercontent.com/d/1fhItpUA1lwPFoqVCBOEbH7yNh7VOVeWg" 
                    alt="Asoschi" 
                    className="w-full h-full object-cover"
                    referrerPolicy="no-referrer"
                  />
                </div>
                <span className="text-sm font-semibold text-slate-700 group-hover:text-indigo-700">Asoschi bilan bog'lanish</span>
              </div>
              <ExternalLink className="w-4 h-4 text-slate-400 group-hover:text-indigo-400" />
            </a>
          </div>
        </nav>

        <div className="p-6 border-t border-slate-100 bg-slate-50/50">
          {user ? (
            <div className="flex items-center gap-3 p-3 rounded-xl bg-white border border-slate-200 shadow-sm">
              <div className="w-8 h-8 rounded-full bg-indigo-100 flex items-center justify-center overflow-hidden">
                {user.user_metadata?.avatar_url ? (
                  <img src={user.user_metadata.avatar_url} alt="Avatar" className="w-full h-full object-cover" />
                ) : (
                  <User className="w-4 h-4 text-indigo-600" />
                )}
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-xs font-semibold text-slate-700 truncate">{user.user_metadata?.full_name || user.email}</p>
                <button onClick={handleLogout} className="text-[10px] text-red-500 hover:text-red-600 font-medium flex items-center gap-1">
                  <LogOut className="w-3 h-3" /> Chiqish
                </button>
              </div>
            </div>
          ) : (
            <button 
              onClick={handleLogin}
              className="w-full flex items-center justify-center gap-2 p-3 rounded-xl bg-indigo-600 text-white text-sm font-bold shadow-lg shadow-indigo-100 hover:bg-indigo-700 transition-all"
            >
              <LogIn className="w-4 h-4" /> Google bilan kirish
            </button>
          )}
        </div>
      </aside>

      {/* Main Chat Area */}
      <main className="flex-1 flex flex-col relative bg-white">
        {/* Header */}
        <header className="h-20 border-b border-slate-100 flex items-center justify-between px-8 bg-white/80 backdrop-blur-md sticky top-0 z-10">
          <div className="flex items-center gap-4">
            <div className={cn("p-2 rounded-lg text-white", activePersona.color)}>
              {getIcon(activePersona.icon)}
            </div>
            <div>
              <h2 className="text-lg font-bold text-slate-800">{activePersona.name}</h2>
              <p className="text-xs text-slate-500 flex items-center gap-1.5">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                Hozir faol • {activePersona.role}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button className="p-2 text-slate-400 hover:text-slate-600 hover:bg-slate-50 rounded-lg transition-colors">
              <LayoutDashboard className="w-5 h-5" />
            </button>
            <button className="p-2 text-slate-400 hover:text-slate-600 hover:bg-slate-50 rounded-lg transition-colors">
              <BookOpen className="w-5 h-5" />
            </button>
          </div>
        </header>

        {/* Messages */}
        <div className="flex-1 overflow-y-auto p-8 space-y-8 scroll-smooth">
          {messages.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center max-w-md mx-auto space-y-6">
              <div className={cn("w-20 h-20 rounded-3xl flex items-center justify-center text-white shadow-2xl", activePersona.color)}>
                {getIcon(activePersona.icon)}
              </div>
              <div className="space-y-2">
                <h3 className="text-2xl font-bold text-slate-800">Salom! Men {activePersona.name}man.</h3>
                <p className="text-slate-500 leading-relaxed">
                  {activePersona.description} Bugun sizga qanday yordam bera olaman?
                </p>
              </div>
              <div className="grid grid-cols-2 gap-3 w-full pt-4">
                {[
                  { label: "Loyiha rejasi", icon: <ListChecks className="w-4 h-4" /> },
                  { label: "Kod yozish", icon: <Terminal className="w-4 h-4" /> },
                  { label: "Tushuntirish", icon: <BookOpen className="w-4 h-4" /> },
                  { label: "AI maslahat", icon: <Bot className="w-4 h-4" /> }
                ].map((item, i) => (
                  <button 
                    key={i}
                    onClick={() => setInput(`${item.label} bo'yicha yordam bering...`)}
                    className="flex items-center gap-2 p-3 rounded-xl border border-slate-200 hover:border-indigo-300 hover:bg-indigo-50/50 transition-all text-sm font-medium text-slate-600"
                  >
                    {item.icon}
                    {item.label}
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <div className="max-w-4xl mx-auto space-y-8">
              {messages.map((msg, idx) => (
                <motion.div
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  key={idx}
                  className={cn(
                    "flex gap-6",
                    msg.role === 'user' ? "flex-row-reverse" : "flex-row"
                  )}
                >
                  <div className={cn(
                    "w-10 h-10 rounded-xl shrink-0 flex items-center justify-center shadow-sm",
                    msg.role === 'user' 
                      ? "bg-slate-800 text-white" 
                      : (PERSONAS.find(p => p.id === msg.personaId)?.color || "bg-indigo-600 text-white")
                  )}>
                    {msg.role === 'user' ? <User className="w-5 h-5" /> : getIcon(PERSONAS.find(p => p.id === msg.personaId)?.icon || 'Bot')}
                  </div>
                  <div className={cn(
                    "flex flex-col space-y-2 max-w-[85%]",
                    msg.role === 'user' ? "items-end" : "items-start"
                  )}>
                    <div className={cn(
                      "px-6 py-4 rounded-2xl shadow-sm",
                      msg.role === 'user' 
                        ? "bg-indigo-600 text-white rounded-tr-none" 
                        : "bg-slate-50 border border-slate-100 text-slate-800 rounded-tl-none"
                    )}>
                      <div className={cn(
                        "prose prose-slate max-w-none",
                        msg.role === 'user' ? "prose-invert" : ""
                      )}>
                        <ReactMarkdown>{msg.content}</ReactMarkdown>
                      </div>
                    </div>
                    <span className="text-[10px] font-medium text-slate-400 uppercase tracking-widest px-1">
                      {msg.role === 'user' ? 'Siz' : PERSONAS.find(p => p.id === msg.personaId)?.name} • Hozirgina
                    </span>
                  </div>
                </motion.div>
              ))}
              {isLoading && (
                <div className="flex gap-6">
                  <div className={cn("w-10 h-10 rounded-xl shrink-0 flex items-center justify-center text-white animate-pulse", activePersona.color)}>
                    {getIcon(activePersona.icon)}
                  </div>
                  <div className="bg-slate-50 border border-slate-100 px-6 py-4 rounded-2xl rounded-tl-none flex items-center gap-2">
                    <div className="w-1.5 h-1.5 rounded-full bg-slate-400 animate-bounce [animation-delay:-0.3s]" />
                    <div className="w-1.5 h-1.5 rounded-full bg-slate-400 animate-bounce [animation-delay:-0.15s]" />
                    <div className="w-1.5 h-1.5 rounded-full bg-slate-400 animate-bounce" />
                  </div>
                </div>
              )}
              <div ref={messagesEndRef} />
            </div>
          )}
        </div>

        {/* Input Area */}
        <div className="p-8 bg-white border-t border-slate-100">
          <div className="max-w-4xl mx-auto relative">
            <div className="absolute -top-12 left-0 right-0 flex justify-center pointer-events-none">
              <AnimatePresence>
                {input.length > 0 && (
                  <motion.div 
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: 10 }}
                    className="bg-indigo-600 text-white text-[10px] font-bold px-3 py-1 rounded-full shadow-lg flex items-center gap-1.5"
                  >
                    <Sparkles className="w-3 h-3" />
                    {activePersona.name} javob berishga tayyor
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
            
            <div className="relative flex items-end gap-4 bg-slate-50 border border-slate-200 rounded-2xl p-2 focus-within:border-indigo-400 focus-within:ring-4 focus-within:ring-indigo-50 transition-all duration-300">
              <textarea
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !e.shiftKey) {
                    e.preventDefault();
                    handleSend();
                  }
                }}
                placeholder={`${activePersona.name}ga savol bering...`}
                className="flex-1 bg-transparent border-none focus:ring-0 resize-none py-3 px-4 text-slate-700 min-h-[56px] max-h-40"
                rows={1}
              />
              <button
                onClick={handleSend}
                disabled={!input.trim() || isLoading}
                className={cn(
                  "p-3 rounded-xl transition-all duration-300 flex items-center justify-center shadow-lg",
                  input.trim() && !isLoading 
                    ? "bg-indigo-600 text-white hover:bg-indigo-700 hover:scale-105 active:scale-95" 
                    : "bg-slate-200 text-slate-400 cursor-not-allowed"
                )}
              >
                <Send className="w-5 h-5" />
              </button>
            </div>
            <p className="text-[10px] text-center text-slate-400 mt-3 font-medium">
              Shift + Enter yangi qator uchun • SmartMentor AI xato qilishi mumkin
            </p>
          </div>
        </div>
      </main>
    </div>
  );
}
