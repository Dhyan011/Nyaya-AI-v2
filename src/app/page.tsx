'use client';

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  ArrowUpRight, BookOpen, Check, ChevronRight, Clipboard, Clock3, Copy, FileCheck2,
  FileText, FolderOpen, Gavel, Grid2X2, Info, Loader2, LogOut, Menu, MessageCircle,
  MoreHorizontal, Plus, Scale, Send, Sparkles, Upload, WandSparkles, X,
} from "lucide-react";
import { api, type User, type DocumentItem, type Chat, type ChatMessage, type ChatStatus, type Workflow, type DraftTemplate, type Draft, type DemoStatus } from "@/lib/api";

type Tab = "documents" | "chat" | "workflow" | "drafts";

const tabs: { key: Tab; label: string; icon: typeof FileText; eyebrow: string }[] = [
  { key: "documents", label: "Documents", icon: FileText, eyebrow: "Review & understand" },
  { key: "chat", label: "Assistant", icon: MessageCircle, eyebrow: "Ask with context" },
  { key: "workflow", label: "Workflows", icon: WandSparkles, eyebrow: "Plan next steps" },
  { key: "drafts", label: "Drafts", icon: Clipboard, eyebrow: "Prepare with care" },
];

export default function Home() {
  const [user, setUser] = useState<User | null>(null);
  const [tab, setTab] = useState<Tab>("documents");
  const [authMode, setAuthMode] = useState<"login" | "signup">("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [authError, setAuthError] = useState<string | null>(null);
  const [authLoading, setAuthLoading] = useState(false);
  const [mobileNav, setMobileNav] = useState(false);
  const [authOpen, setAuthOpen] = useState(false);
  const [demoStatus, setDemoStatus] = useState<DemoStatus>({ enabled: false });

  useEffect(() => { api.demoStatus().then(setDemoStatus).catch(() => setDemoStatus({ enabled: false })); }, []);
  useEffect(() => {
    const token = localStorage.getItem("nyayaai_token");
    if (token) api.me().then(setUser).catch(() => { api.logout(); setUser(null); });
  }, []);

  const handleAuth = useCallback(async (event: React.FormEvent) => {
    event.preventDefault();
    setAuthLoading(true);
    setAuthError(null);
    try {
      const result = authMode === "login"
        ? await api.login(email, password)
        : await api.signup(email, password, name || undefined);
      localStorage.setItem("nyayaai_token", result.access_token);
      setUser(result.user);
    } catch (error) {
      setAuthError(error instanceof Error ? error.message : "Authentication failed");
    } finally {
      setAuthLoading(false);
    }
  }, [authMode, email, password, name]);

  const handleDemoLogin = useCallback(async () => {
    if (!demoStatus.enabled || !demoStatus.email || !demoStatus.password) return;
    setAuthOpen(true);
    setAuthMode("login");
    setAuthLoading(true);
    setAuthError(null);
    try {
      const result = await api.login(demoStatus.email, demoStatus.password);
      localStorage.setItem("nyayaai_token", result.access_token);
      setUser(result.user);
    } catch (error) {
      setAuthError(error instanceof Error ? error.message : "Demo sign-in failed");
    } finally {
      setAuthLoading(false);
    }
  }, [demoStatus]);

  if (!user) {
    if (authOpen) {
      return <AuthScreen
        mode={authMode} setMode={setAuthMode} email={email} setEmail={setEmail}
        password={password} setPassword={setPassword} name={name} setName={setName}
        error={authError} loading={authLoading} onSubmit={handleAuth}
        demoStatus={demoStatus} onDemoLogin={handleDemoLogin}
        onBack={() => { setAuthOpen(false); setAuthError(null); }}
      />;
    }
    return <LandingPage
      demoStatus={demoStatus}
      onSignIn={() => { setAuthMode("login"); setAuthOpen(true); }}
      onSignUp={() => { setAuthMode("signup"); setAuthOpen(true); }}
      onDemoLogin={handleDemoLogin} demoError={authError} demoLoading={authLoading}
    />;
  }

  const activeTab = tabs.find(item => item.key === tab) || tabs[0];
  const ActiveIcon = activeTab.icon;

  return (
    <div className="workspace-shell">
      <header className="workspace-topbar">
        <div className="workspace-brand-group">
          <button className="mobile-menu-button" aria-label="Open workspace navigation" aria-expanded={mobileNav} onClick={() => setMobileNav(!mobileNav)}>
            {mobileNav ? <X size={18} /> : <Menu size={18} />}
          </button>
          <a className="workspace-brand" href="#workspace-home" aria-label="NyayaAI workspace">
            <img src="/logo.svg" alt="" />
            <span>NyayaAI<small>Workspace</small></span>
          </a>
          <span className="topbar-divider" />
          <span className="topbar-context">Personal workspace</span>
        </div>
        <div className="workspace-account">
          <span className="account-initial">{(user.name || user.email).slice(0, 1).toUpperCase()}</span>
          <span className="account-name">{user.name || user.email}</span>
          <button onClick={() => { api.logout(); setUser(null); }} className="signout-button"><LogOut size={15} /><span>Sign out</span></button>
        </div>
      </header>

      <div className="workspace-layout">
        <aside className={`workspace-sidebar ${mobileNav ? "workspace-sidebar-open" : ""}`}>
          <div className="sidebar-mobile-head"><span className="sidebar-label">Workspace</span><button onClick={() => setMobileNav(false)} aria-label="Close navigation"><X size={18} /></button></div>
          <p className="sidebar-label sidebar-desktop-label">Workspace</p>
          <nav className="workspace-nav" aria-label="Workspace sections">
            {tabs.map(({ key, label, icon: Icon, eyebrow }) => (
              <button key={key} onClick={() => { setTab(key); setMobileNav(false); }} className={`workspace-nav-item ${tab === key ? "workspace-nav-active" : ""}`} aria-current={tab === key ? "page" : undefined}>
                <Icon size={17} strokeWidth={1.7} />
                <span><b>{label}</b><small>{eyebrow}</small></span>
                {tab === key && <span className="nav-active-mark" />}
              </button>
            ))}
          </nav>
          <div className="sidebar-note">
            <Scale size={16} />
            <p>Made for preparation.</p>
            <span>Bring a clearer set of questions to your next conversation with an advocate.</span>
          </div>
          <p className="sidebar-disclaimer">Generated content is preliminary and should be reviewed before use.</p>
        </aside>

        <main className="workspace-main" id="workspace-home">
          <div className="workspace-page-heading">
            <div>
              <p className="workspace-breadcrumb"><span>NYAYA / WORKSPACE</span><i>/</i>{activeTab.label}</p>
              <h1>{tab === "documents" ? "Your documents" : tab === "chat" ? "Legal assistant" : tab === "workflow" ? "Preparation plan" : "Drafts"}</h1>
              <p className="workspace-heading-copy">{tab === "documents" ? "A clear view of what you’re reviewing and what to look at next." : activeTab.eyebrow}</p>
            </div>
            <div className="workspace-status"><span className="status-dot" />Private workspace</div>
          </div>
          <div className="workspace-section-mark"><ActiveIcon size={15} /><span>{activeTab.eyebrow}</span></div>
          <div className="workspace-content">
            {tab === "documents" && <DocumentsPanel />}
            {tab === "chat" && <ChatPanel />}
            {tab === "workflow" && <WorkflowPanel />}
            {tab === "drafts" && <DraftsPanel />}
          </div>
          <footer className="workspace-footer">NyayaAI provides preliminary information and preparation tools, not legal advice.</footer>
        </main>
      </div>
    </div>
  );
}

function LandingPage({ demoStatus, onSignIn, onSignUp, onDemoLogin, demoError, demoLoading }: { demoStatus: DemoStatus; onSignIn: () => void; onSignUp: () => void; onDemoLogin: () => void; demoError: string | null; demoLoading: boolean }) {
  const [menuOpen, setMenuOpen] = useState(false);
  const closeMenu = () => setMenuOpen(false);

  return (
    <div className="editorial-site">
      <header className="editorial-header">
        <a href="#top" className="editorial-brand" aria-label="NyayaAI home">
          <img src="/logo.svg" alt="" />
          <span>NyayaAI<small>LEGAL CLARITY, CONSIDERED</small></span>
        </a>
        <div className="editorial-location"><span>INDIA</span><small>Preparation for the road ahead</small></div>
        <button className="mobile-menu-button site-menu-button" aria-label={menuOpen ? "Close menu" : "Open menu"} aria-expanded={menuOpen} onClick={() => setMenuOpen(!menuOpen)}>{menuOpen ? <X size={18} /> : <Menu size={18} />}</button>
        <nav className={`editorial-nav ${menuOpen ? "editorial-nav-open" : ""}`} aria-label="Main navigation">
          <a href="#approach" onClick={closeMenu}>Approach</a>
          <a href="#tools" onClick={closeMenu}>What it helps with</a>
          <button className="nav-signin" onClick={() => { closeMenu(); onSignIn(); }}>Sign in</button>
          <button className="nav-create" onClick={() => { closeMenu(); onSignUp(); }}>Open your workspace <ArrowUpRight size={14} /></button>
        </nav>
      </header>

      <main id="top">
        <section className="editorial-hero" aria-labelledby="hero-title">
          <div className="hero-copy">
            <p className="hero-kicker"><span /> A CLEARER WAY THROUGH THE PAPERWORK</p>
            <h1 id="hero-title">The law,<br />made <em>legible.</em></h1>
            <p className="hero-description">Understand what you’re reading. Gather the details that matter. Take a clearer next step.</p>
            <div className="hero-actions">
              <button className="hero-primary" onClick={onSignUp}>Create your workspace <ArrowUpRight size={16} /></button>
              {demoStatus.enabled && <button className="hero-secondary" disabled={demoLoading} onClick={onDemoLogin}>{demoLoading ? <Loader2 size={15} className="animate-spin" /> : null} Explore the demo</button>}
            </div>
            {demoStatus.enabled && <p className="demo-note">Shared development workspace · please do not add personal or real case information.</p>}
            {demoError && <p className="auth-inline-error" role="alert">{demoError}</p>}
            <div className="hero-index"><span>01</span><i />DOCUMENTS · QUESTIONS · NEXT STEPS</div>
          </div>
          <figure className="hero-image">
            <img src="/images/nyaya-architecture.jpg" alt="Warm light moving across carved stone columns" fetchPriority="high" />
            <div className="hero-image-shade" />
            <figcaption><span>NYAYA / INDIA</span><span>A considered starting point</span></figcaption>
            <div className="hero-image-index">01 <span>/</span> 04</div>
          </figure>
          <div className="hero-edge-note"><span>AN INFORMATION &amp; PREPARATION TOOL</span><span>EST. FOR CLARITY</span></div>
        </section>

        <section className="editorial-statement" id="approach">
          <div className="editorial-section-meta"><span>01 / THE APPROACH</span><span>START WITH WHAT YOU HAVE</span></div>
          <div className="statement-grid">
            <h2>Complex legal language.<br /><em>A more human first step.</em></h2>
            <div className="statement-aside"><p>Important documents can be difficult to read, especially when you’re already dealing with a lot. NyayaAI helps you organize the information and prepare for a more useful conversation with an advocate.</p><a href="#tools" className="editorial-text-link">See how it works <ArrowUpRight size={14} /></a></div>
          </div>
          <div className="statement-rule"><span>CLARITY IS A PRACTICE</span><span>READ · REVIEW · PREPARE</span></div>
        </section>

        <section className="editorial-tools" id="tools">
          <div className="editorial-section-meta"><span>02 / THE WORKSPACE</span><span>FOUR USEFUL TOOLS</span></div>
          <div className="tools-intro"><h2>One situation.<br /><em>Better organized.</em></h2><p>Move from a first read to a considered next step, at your own pace.</p></div>
          <div className="editorial-tool-list">
            <article className="editorial-tool-row"><span className="tool-number">01</span><div><h3>Understand a document</h3><p>Review key points, plain-language explanations, dates, and details to revisit.</p></div><FileText size={18} /><span className="tool-file-label">DOCUMENT / REVIEW</span></article>
            <article className="editorial-tool-row"><span className="tool-number">02</span><div><h3>Ask a question</h3><p>Explore what you’re unsure about, with clear availability and source context.</p></div><MessageCircle size={18} /><span className="tool-file-label">QUESTIONS / CONTEXT</span></article>
            <article className="editorial-tool-row"><span className="tool-number">03</span><div><h3>Plan what to prepare</h3><p>Turn a situation into practical steps and a checklist to discuss with counsel.</p></div><BookOpen size={18} /><span className="tool-file-label">PREPARATION / PLAN</span></article>
            <article className="editorial-tool-row"><span className="tool-number">04</span><div><h3>Begin a structured draft</h3><p>Gather the information needed for a preliminary document for professional review.</p></div><Clipboard size={18} /><span className="tool-file-label">DRAFT / REVIEW</span></article>
          </div>
        </section>

        <section className="editorial-process">
          <div className="process-topline"><span>03 / A SIMPLE PROCESS</span><span>TAKE IT ONE STEP AT A TIME</span></div>
          <h2>Read what you have.<br /><em>Decide what comes next.</em></h2>
          <div className="process-steps">
            <div><span>01</span><h3>Bring the context</h3><p>Upload a supported document or describe what you’re working through.</p></div>
            <div><span>02</span><h3>Make sense of it</h3><p>Review the information and note what you want to understand better.</p></div>
            <div><span>03</span><h3>Prepare for a conversation</h3><p>Organize questions and details to discuss with a qualified advocate.</p></div>
          </div>
        </section>

        <section className="editorial-cta" id="principles">
          <div className="cta-meta"><span>04 / WHEN YOU’RE READY</span><span>NYAYA · WORKSPACE</span></div>
          <h2>A clearer next step<br /><em>starts here.</em></h2>
          <div className="cta-bottom"><p>Keep your documents, notes, and preparation in one considered workspace.</p><button onClick={onSignUp}>Create your workspace <ArrowUpRight size={16} /></button></div>
        </section>
      </main>

      <footer className="editorial-footer"><a href="#top" className="footer-brand"><img src="/logo.svg" alt="" /> NyayaAI</a><span>Preliminary information · Not legal advice</span><a href="#top" className="footer-top">BACK TO TOP ↑</a></footer>
    </div>
  );
}

function AuthScreen({ mode, setMode, email, setEmail, password, setPassword, name, setName, error, loading, onSubmit, demoStatus, onDemoLogin, onBack }: { mode: "login" | "signup"; setMode: (mode: "login" | "signup") => void; email: string; setEmail: (value: string) => void; password: string; setPassword: (value: string) => void; name: string; setName: (value: string) => void; error: string | null; loading: boolean; onSubmit: (event: React.FormEvent) => void; demoStatus: DemoStatus; onDemoLogin: () => void; onBack: () => void }) {
  return (
    <div className="auth-experience">
      <header className="auth-topbar">
        <button className="auth-back" onClick={onBack}>← <span>Back to home</span></button>
        <a className="editorial-brand auth-brand" href="#home" onClick={event => { event.preventDefault(); onBack(); }}>
          <img src="/logo.svg" alt="" /><span>NyayaAI<small>LEGAL CLARITY, CONSIDERED</small></span>
        </a>
        <span className="auth-topbar-note">PRIVATE WORKSPACE</span>
      </header>
      <main className="auth-layout">
        <section className="auth-image-panel">
          <img src="/images/nyaya-architecture.jpg" alt="Sunlight on carved stone architecture" />
          <div className="auth-image-overlay" />
          <div className="auth-image-copy"><span>NYAYA / INDIA · 01</span><h1>Find your<br /><em>footing.</em></h1><p>Take the time you need to understand the information in front of you.</p></div>
          <span className="auth-image-caption">A CLEARER FIRST STEP</span>
        </section>
        <section className="auth-form-panel">
          <div className="auth-form-inner">
            <p className="auth-kicker">{mode === "login" ? "WELCOME BACK" : "YOUR WORKSPACE"}</p>
            <h2>{mode === "login" ? "Continue with clarity." : "Begin with clarity."}</h2>
            <p className="auth-intro">{mode === "login" ? "Sign in to return to your preparation." : "Create an account to keep your work together."}</p>
            <div className="auth-tabs" role="tablist" aria-label="Sign in or create an account">
              <button role="tab" aria-selected={mode === "login"} onClick={() => setMode("login")} className={mode === "login" ? "auth-tab-active" : ""}>Sign in</button>
              <button role="tab" aria-selected={mode === "signup"} onClick={() => setMode("signup")} className={mode === "signup" ? "auth-tab-active" : ""}>Create account</button>
            </div>
            <form onSubmit={onSubmit} className="auth-form">
              {mode === "signup" && <Field label="Full name"><input value={name} onChange={event => setName(event.target.value)} className="input" autoComplete="name" placeholder="Your name" /></Field>}
              <Field label="Email address"><input required type="email" autoComplete="email" value={email} onChange={event => setEmail(event.target.value)} className="input" placeholder="you@example.com" /></Field>
              <Field label="Password"><input required minLength={6} type="password" autoComplete={mode === "login" ? "current-password" : "new-password"} value={password} onChange={event => setPassword(event.target.value)} className="input" placeholder="At least 6 characters" /></Field>
              {error && <div className="auth-error" role="alert">{error}</div>}
              <button disabled={loading} className="auth-submit">{loading ? <><Loader2 size={16} className="animate-spin" /> Please wait</> : <>{mode === "login" ? "Enter workspace" : "Create account"}<ArrowUpRight size={16} /></>}</button>
            </form>
            {demoStatus.enabled && <div className="demo-access"><div className="demo-access-head"><span>OPEN DEMO ACCESS</span><Sparkles size={15} /></div><p>Use the shared development workspace.</p><div className="demo-credentials"><span>{demoStatus.email}</span><span>{demoStatus.password}</span></div><button onClick={onDemoLogin} disabled={loading} className="demo-submit">Enter shared demo <ArrowUpRight size={14} /></button><small>Everyone shares this account. Do not add personal or real case information.</small></div>}
            <p className="auth-legal-note">NyayaAI offers preliminary information and preparation tools. It is not a substitute for advice from a qualified advocate.</p>
          </div>
        </section>
      </main>
    </div>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return <label className="field-label"><span>{label}</span>{children}</label>;
}

function SectionHeader({ icon: Icon, kicker, title, description, action }: { icon: typeof FileText; kicker: string; title: string; description: string; action?: React.ReactNode }) {
  return <div className="section-heading"><div className="section-heading-icon"><Icon size={18} /></div><div className="section-heading-copy"><p>{kicker}</p><h2>{title}</h2><span>{description}</span></div>{action && <div className="section-heading-action">{action}</div>}</div>;
}

function Panel({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return <section className={`panel ${className}`}>{children}</section>;
}

function EmptyState({ icon: Icon, title, body }: { icon: typeof FileText; title: string; body: string }) {
  return <div className="empty-state"><div className="empty-icon"><Icon size={20} /></div><h3>{title}</h3><p>{body}</p></div>;
}

function StatusBadge({ status }: { status: string }) {
  const tone = status === "analyzed" ? "green" : status === "failed" ? "red" : status === "processing" ? "gold" : "neutral";
  return <span className={`badge badge-${tone}`}>{status}</span>;
}

function DocumentsPanel() {
  const [docs, setDocs] = useState<DocumentItem[]>([]); const [loading, setLoading] = useState(true); const [uploading, setUploading] = useState(false); const [selectedId, setSelectedId] = useState<string | null>(null); const [notice, setNotice] = useState<string | null>(null);
  const refresh = useCallback(async () => { setLoading(true); try { const items = await api.listDocuments(); setDocs(items); if (!selectedId && items[0]) setSelectedId(items[0].id); } catch (error) { setNotice(error instanceof Error ? error.message : "Could not load documents"); } finally { setLoading(false); } }, [selectedId]);
  useEffect(() => { const timer = window.setTimeout(() => { void refresh(); }, 0); return () => window.clearTimeout(timer); }, [refresh]);
  useEffect(() => { const id = setInterval(() => { if (docs.some(d => d.status === "processing")) refresh(); }, 3500); return () => clearInterval(id); }, [docs, refresh]);
  const upload = async (event: React.ChangeEvent<HTMLInputElement>) => { const file = event.target.files?.[0]; if (!file) return; setUploading(true); setNotice(null); try { const item = await api.uploadDocument(file); setDocs(prev => [item, ...prev]); setSelectedId(item.id); setNotice("Document uploaded. Processing will appear here."); } catch (error) { setNotice(error instanceof Error ? error.message : "Upload failed"); } finally { setUploading(false); event.target.value = ""; } };
  const selected = docs.find(d => d.id === selectedId);
  return <><SectionHeader icon={FolderOpen} kicker="Document intelligence" title="Your documents" description="Upload a document and turn dense legal language into a clearer starting point." /><div className="grid gap-5 xl:grid-cols-[330px_1fr]"><div className="space-y-5"><Panel><div className="mb-4 flex items-center justify-between"><h3 className="font-semibold">Add a document</h3><Upload size={17} className="text-[#9a7f3f]" /></div><label className="upload-zone"><input type="file" accept=".pdf,.png,.jpg,.jpeg,.txt" onChange={upload} disabled={uploading} className="sr-only" />{uploading ? <Loader2 className="animate-spin text-[#315441]" /> : <div className="upload-mark"><Upload size={19} /></div>}<span className="mt-3 text-sm font-semibold">{uploading ? "Uploading…" : "Choose a file"}</span><span className="mt-1 text-xs text-[#829085]">PDF, PNG, JPG, or TXT · up to 20MB</span></label>{notice && <p className="mt-4 rounded-xl bg-[#eef0e8] px-3 py-2 text-xs text-[#536657]" role="status">{notice}</p>}</Panel><Panel><div className="mb-4 flex items-center justify-between"><h3 className="font-semibold">Recent files</h3><span className="count-pill">{docs.length}</span></div>{loading ? <div className="space-y-3"><div className="skeleton" /><div className="skeleton" /></div> : docs.length === 0 ? <p className="text-sm leading-relaxed text-[#829085]">Your uploaded documents will appear here.</p> : <div className="space-y-2">{docs.map(doc => <button key={doc.id} onClick={() => setSelectedId(doc.id)} className={`file-row ${selectedId === doc.id ? "file-row-active" : ""}`}><FileText size={16} className="shrink-0 text-[#9a7f3f]" /><span className="min-w-0 flex-1 text-left"><b className="block truncate text-sm">{doc.filename}</b><small>{doc.doc_type?.replaceAll("_", " ") || "Document"}</small></span><StatusBadge status={doc.status} /></button>)}</div>}</Panel></div><Panel className="min-h-[480px]">{selected ? <DocumentDetail doc={selected} refresh={refresh} /> : <EmptyState icon={FileCheck2} title="Select a document" body="Choose a file from the list to see its analysis, detected details, and OCR text." />}</Panel></div></>;
}
function DocumentDetail({ doc, refresh }: { doc: DocumentItem; refresh: () => void }) { const [section, setSection] = useState("summary"); const [busy, setBusy] = useState(false); const sections = [["summary", "Overview"], ["explanation", "Plain English"], ["deadlines", "Dates"], ["entities", "Entities"], ["raw", "OCR text"]]; const reanalyze = async () => { setBusy(true); try { await api.reanalyze(doc.id); refresh(); } finally { setBusy(false); } }; return <div><div className="mb-6 flex flex-wrap items-start justify-between gap-3"><div><div className="mb-2 flex items-center gap-2"><FileText size={16} className="text-[#9a7f3f]" /><span className="text-xs font-semibold text-[#718074]">{doc.file_type || "Uploaded file"}</span><StatusBadge status={doc.status} /></div><h3 className="font-serif text-2xl tracking-[-0.03em]">{doc.filename}</h3><p className="mt-1 text-xs text-[#829085]">Added {new Date(doc.created_at).toLocaleString()}</p></div><button disabled={busy} onClick={reanalyze} className="secondary-button">{busy ? <Loader2 size={14} className="animate-spin" /> : <Sparkles size={14} />} Re-analyze</button></div>{doc.status === "processing" && <div className="notice notice-gold"><Clock3 size={16} /> Analysis in progress. This may take a moment.</div>}{doc.status === "failed" && <div className="notice notice-red"><Info size={16} /> Analysis unavailable: {doc.error || "The service could not complete this document."}</div>}<div className="subtabs">{sections.map(([key, label]) => <button key={key} onClick={() => setSection(key)} className={section === key ? "subtab-active" : ""}>{label}</button>)}</div><div className="min-h-[230px] pt-5 text-sm leading-7 text-[#526156]">{section === "summary" && <p>{doc.summary || "No summary is available yet."}</p>}{section === "explanation" && <p>{doc.plain_explanation || "No plain-language explanation is available yet."}</p>}{section === "deadlines" && (doc.deadlines?.length ? <div className="space-y-3">{doc.deadlines.map((item: any, i: number) => <div className="detail-row" key={i}><Clock3 size={16} /><div><b>{item.date || "Date not specified"}</b><p>{item.description}</p></div></div>)}</div> : <EmptyInline text="No dates detected in this document." />)}{section === "entities" && (doc.key_entities?.length ? <div className="grid gap-3 sm:grid-cols-2">{doc.key_entities.map((item: any, i: number) => <div className="detail-row" key={i}><span className="entity-label">{item.type}</span><div><b>{item.label}</b><p>{item.value}</p></div></div>)}</div> : <EmptyInline text="No key entities extracted." />)}{section === "raw" && <pre className="max-h-80 overflow-auto rounded-xl bg-[#f1f2ed] p-4 font-mono text-xs leading-6 whitespace-pre-wrap">{doc.ocr_text || "No OCR text available."}</pre>}</div>{doc.missing_info?.length > 0 && <div className="notice notice-gold mt-5"><Info size={16} /><div><b>Information to look for</b><ul className="mt-1 list-disc pl-4">{doc.missing_info.map((item: string, i: number) => <li key={i}>{item}</li>)}</ul></div></div>}</div>; }
function EmptyInline({ text }: { text: string }) { return <div className="rounded-xl border border-dashed border-[#dfe2d8] p-8 text-center text-[#829085]">{text}</div>; }

function ChatPanel() { const [chats, setChats] = useState<Chat[]>([]); const [current, setCurrent] = useState<string | null>(null); const [messages, setMessages] = useState<ChatMessage[]>([]); const [input, setInput] = useState(""); const [sending, setSending] = useState(false); const [status, setStatus] = useState<ChatStatus | null>(null); const [notice, setNotice] = useState<string | null>(null); const refresh = useCallback(async () => { try { const result = await api.listChats(); setChats(result); if (!current && result[0]) setCurrent(result[0].id); } catch (e) { setNotice(e instanceof Error ? e.message : "Could not load conversations"); } }, [current]); useEffect(() => { const timer = window.setTimeout(() => { void refresh(); }, 0); api.chatStatus().then(setStatus).catch(e => setNotice(e.message)); return () => window.clearTimeout(timer); }, [refresh]); useEffect(() => { const timer = window.setTimeout(() => { if (current) { void api.getChat(current).then(chat => setMessages(chat.messages)).catch(e => setNotice(e.message)); } else { setMessages([]); } }, 0); return () => window.clearTimeout(timer); }, [current]); const newChat = async () => { try { const chat = await api.createChat("New conversation"); setCurrent(chat.id); setMessages([]); refresh(); } catch (e) { setNotice(e instanceof Error ? e.message : "Could not create conversation"); } }; const send = async () => { if (!input.trim() || sending) return; const content = input.trim(); setInput(""); setSending(true); try { let id = current; if (!id) { const chat = await api.createChat("New conversation"); id = chat.id; setCurrent(id); } setMessages(prev => [...prev, { id: `tmp-${Date.now()}`, role: "user", content, sources: [], analysis_status: "available", created_at: new Date().toISOString() }]); const response = await api.sendMessage(id, content); setMessages(prev => [...prev, response]); refresh(); } catch (e) { setNotice(e instanceof Error ? e.message : "Message failed"); } finally { setSending(false); } }; return <><SectionHeader icon={MessageCircle} kicker="Grounded assistance" title="Ask with context" description="Explore your legal questions. Availability and citations are always shown plainly." action={<button className="primary-button" onClick={newChat}><Plus size={16} /> New conversation</button>} /><div className="grid gap-5 xl:grid-cols-[280px_1fr]"><Panel className="h-[620px] overflow-y-auto"><div className="mb-4 text-xs font-bold uppercase tracking-[0.18em] text-[#829085]">Conversations</div>{chats.length === 0 ? <p className="text-sm text-[#829085]">No conversations yet.</p> : <div className="space-y-1">{chats.map(chat => <button key={chat.id} onClick={() => setCurrent(chat.id)} className={`file-row ${current === chat.id ? "file-row-active" : ""}`}><MessageCircle size={15} /><span className="truncate text-left text-sm">{chat.title}</span></button>)}</div>}</Panel><Panel className="flex h-[620px] flex-col p-0"><div className="border-b border-[#e5e7df] px-5 py-4"><div className="flex items-center gap-2 text-sm font-semibold"><span className="status-dot" /> Legal Assistant</div><div className="mt-1 text-xs text-[#829085]">Answers are limited to reviewed official sources.</div></div><div className="flex-1 space-y-4 overflow-y-auto p-5">{messages.length === 0 && <EmptyState icon={BookOpen} title="Start with a question" body="Ask about a document, a process, or what to prepare next." />}{messages.map(message => <div key={message.id} className={`message ${message.role === "user" ? "message-user" : "message-assistant"}`}><div className="mb-1 text-[10px] font-bold uppercase tracking-[0.16em] opacity-60">{message.role === "user" ? "You" : "NyayaAI"}</div><div className="whitespace-pre-wrap">{message.content}</div>{message.analysis_status !== "available" && <div className="mt-3 rounded-lg bg-[#fff5d7] px-3 py-2 text-xs text-[#795f21]">{message.analysis_status.replaceAll("_", " ")}</div>}{message.sources?.length > 0 && <div className="mt-4 border-t border-current/15 pt-3 text-xs"><div className="mb-2 font-semibold">Official references</div>{message.sources.map((source, i) => <a key={i} href={source.url} target="_blank" rel="noreferrer" className="mb-2 block rounded-lg bg-black/5 p-2 hover:bg-black/10"><b>{source.title}, section {source.section}</b><span className="mt-1 flex items-center gap-1 opacity-70">Open India Code source <ArrowUpRight size={11} /></span></a>)}</div>}</div>)}{sending && <div className="message message-assistant"><Loader2 size={15} className="animate-spin" /> Thinking…</div>}</div><div className="border-t border-[#e5e7df] p-4">{notice && <div className="mb-3 text-xs text-[#9b4737]">{notice}</div>}{status && <div className="mb-3 rounded-lg bg-[#f1f2ed] px-3 py-2 text-xs text-[#637263]">Assistant status: {status.message}</div>}<div className="flex gap-2"><input className="input" value={input} onChange={e => setInput(e.target.value)} onKeyDown={e => { if (e.key === "Enter") send(); }} placeholder="Ask a legal question…" disabled={sending} /><button className="primary-button px-4" onClick={send} disabled={sending || !input.trim()} aria-label="Send message"><Send size={16} /></button></div></div></Panel></div></>; }

function WorkflowPanel() { const [description, setDescription] = useState(""); const [hint, setHint] = useState(""); const [workflow, setWorkflow] = useState<Workflow | null>(null); const [loading, setLoading] = useState(false); const [error, setError] = useState<string | null>(null); const [checked, setChecked] = useState<Record<number, boolean>>({}); const generate = async () => { if (!description.trim()) return; setLoading(true); setError(null); try { setWorkflow(await api.generateWorkflow({ description: description.trim(), case_type_hint: hint || undefined })); } catch (e) { setError(e instanceof Error ? e.message : "Workflow generation failed"); } finally { setLoading(false); } }; return <><SectionHeader icon={WandSparkles} kicker="Preparation planner" title="Build a considered next step" description="Describe what happened. NyayaAI will organize the practical preparation path without presenting estimates as legal deadlines." /><div className="grid gap-5 xl:grid-cols-[.85fr_1.15fr]"><Panel><div className="mb-5 rounded-2xl bg-[#eef0e8] p-4"><div className="flex gap-3"><Sparkles size={18} className="mt-0.5 text-[#9a7f3f]" /><p className="text-sm leading-relaxed text-[#536657]">The more context you share, the more useful the preparation plan can be.</p></div></div><Field label="What happened?"><textarea className="input min-h-44 resize-y" value={description} onChange={e => setDescription(e.target.value)} placeholder="For example: I received a notice from my landlord asking me to vacate in 7 days…" /></Field><Field label="Case type (optional)"><select className="input bg-white" value={hint} onChange={e => setHint(e.target.value)}><option value="">Auto-detect</option><option value="property_dispute">Property dispute</option><option value="consumer_grievance">Consumer grievance</option><option value="employment_issue">Employment issue</option><option value="family_matter">Family matter</option><option value="rti_application">RTI application</option><option value="civil_suit">Civil suit</option></select></Field>{error && <div className="notice notice-red mt-4"><Info size={15} /> {error}</div>}<button className="primary-button mt-5 w-full" disabled={loading || !description.trim()} onClick={generate}>{loading ? <><Loader2 size={16} className="animate-spin" /> Building plan…</> : <><WandSparkles size={16} /> Generate preparation plan</>}</button></Panel><Panel className="min-h-[500px]">{!workflow ? <EmptyState icon={Grid2X2} title="Your plan will appear here" body="You’ll see a summary, preparation score, suggested steps, and a checklist." /> : <div><div className="mb-6 border-b border-[#e5e7df] pb-5"><p className="text-[10px] font-bold uppercase tracking-[0.18em] text-[#9a7f3f]">{workflow.case_type.replaceAll("_", " ")}</p><h3 className="mt-2 font-serif text-2xl">A practical path forward</h3><p className="mt-2 text-sm leading-relaxed text-[#637263]">{workflow.summary}</p><div className="mt-5 flex items-center gap-3"><div className="h-2 flex-1 overflow-hidden rounded-full bg-[#e6eadf]"><div className="h-full rounded-full bg-[#315441] transition-all" style={{ width: `${workflow.prep_score}%` }} /></div><span className="text-sm font-semibold">{workflow.prep_score}% ready</span></div></div><div className="space-y-3">{workflow.steps.map(step => <div className="step-card" key={step.step}><div className="step-number">{step.step}</div><div className="min-w-0 flex-1"><div className="flex flex-wrap items-center justify-between gap-2"><b>{step.title}</b><span className={`badge badge-${step.priority === "high" ? "red" : step.priority === "medium" ? "gold" : "neutral"}`}>{step.priority}</span></div><p className="mt-1 text-sm leading-relaxed text-[#637263]">{step.description}</p>{step.deadline_days && <span className="mt-2 inline-flex items-center gap-1 text-xs text-[#829085]"><Clock3 size={12} /> Planning estimate: {step.deadline_days} days</span>}</div></div>)}</div><div className="mt-7"><p className="mb-3 text-[10px] font-bold uppercase tracking-[0.18em] text-[#829085]">Preparation checklist</p><div className="space-y-2">{workflow.checklist.map((item, i) => <label key={i} className={`check-row ${checked[i] ? "check-row-done" : ""}`}><input type="checkbox" checked={!!checked[i]} onChange={e => setChecked(prev => ({ ...prev, [i]: e.target.checked }))} /><span>{item}</span></label>)}</div></div></div>}</Panel></div></>; }

function DraftsPanel() { const [templates, setTemplates] = useState<Record<string, DraftTemplate> | null>(null); const [selected, setSelected] = useState(""); const [fields, setFields] = useState<Record<string, string>>({}); const [title, setTitle] = useState(""); const [draft, setDraft] = useState<Draft | null>(null); const [saved, setSaved] = useState<Draft[]>([]); const [loading, setLoading] = useState(false); const [error, setError] = useState<string | null>(null); const [copied, setCopied] = useState(false); useEffect(() => { api.listDraftTemplates().then(setTemplates).catch(e => setError(e.message)); api.listDrafts().then(setSaved).catch(() => undefined); }, []); const choose = (key: string) => { setSelected(key); setFields({}); setDraft(null); setTitle(templates?.[key] ? `${templates[key].label} — ${new Date().toLocaleDateString()}` : ""); }; const generate = async () => { if (!selected || !templates) return; setLoading(true); setError(null); try { const item = await api.createDraft(selected, title, fields); setDraft(item); setSaved(await api.listDrafts()); } catch (e) { setError(e instanceof Error ? e.message : "Draft generation failed"); } finally { setLoading(false); } }; const copy = async () => { if (!draft) return; await navigator.clipboard.writeText(draft.content); setCopied(true); setTimeout(() => setCopied(false), 1800); }; const download = () => { if (!draft) return; const url = URL.createObjectURL(new Blob([draft.content], { type: "text/plain;charset=utf-8" })); const link = document.createElement("a"); link.href = url; link.download = `${draft.draft_type}_${Date.now()}.txt`; link.click(); URL.revokeObjectURL(url); }; return <><SectionHeader icon={Clipboard} kicker="Document preparation" title="Create a careful first draft" description="Use a structured template to prepare information before an advocate reviews it." /><div className="grid gap-5 xl:grid-cols-[360px_1fr]"><Panel><div className="mb-4 text-xs font-bold uppercase tracking-[0.18em] text-[#829085]">Choose a template</div>{!templates ? <div className="skeleton" /> : <div className="space-y-2">{Object.entries(templates).map(([key, item]) => <button key={key} onClick={() => choose(key)} className={`template-card ${selected === key ? "template-card-active" : ""}`}><div className="flex items-start justify-between gap-3"><div><b className="block text-sm">{item.label}</b><span className="mt-1 block text-xs leading-relaxed text-[#829085]">{item.description}</span></div><ChevronRight size={16} className="mt-1 shrink-0" /></div></button>)}</div>}{selected && templates?.[selected] && <div className="mt-6 border-t border-[#e5e7df] pt-5"><Field label="Draft title"><input className="input" value={title} onChange={e => setTitle(e.target.value)} /></Field><div className="mt-4 space-y-3">{templates[selected].fields.map(field => <Field key={field.name} label={`${field.label}${field.required ? " *" : ""}`}>{field.textarea ? <textarea className="input min-h-24" value={fields[field.name] || ""} onChange={e => setFields(prev => ({ ...prev, [field.name]: e.target.value }))} /> : <input className="input" value={fields[field.name] || ""} onChange={e => setFields(prev => ({ ...prev, [field.name]: e.target.value }))} />}</Field>)}</div>{error && <div className="mt-4 text-xs text-[#9b4737]">{error}</div>}<button className="primary-button mt-5 w-full" disabled={loading || !title.trim()} onClick={generate}>{loading ? <><Loader2 size={16} className="animate-spin" /> Preparing…</> : <><FileText size={16} /> Generate first draft</>}</button></div>}</Panel><Panel className="min-h-[600px]"><div className="mb-4 flex flex-wrap items-center justify-between gap-3"><div><p className="text-[10px] font-bold uppercase tracking-[0.18em] text-[#9a7f3f]">Preview</p><h3 className="mt-1 font-serif text-2xl">{draft?.title || "Your draft"}</h3></div>{draft && <div className="flex gap-2"><button className="secondary-button" onClick={copy}>{copied ? <Check size={14} /> : <Copy size={14} />} {copied ? "Copied" : "Copy"}</button><button className="secondary-button" onClick={download}><ArrowUpRight size={14} /> Download</button></div>}</div>{draft ? <pre className="max-h-[600px] overflow-auto rounded-2xl border border-[#e5e7df] bg-[#fbfaf6] p-5 font-mono text-xs leading-6 whitespace-pre-wrap text-[#435044]">{draft.content}</pre> : <EmptyState icon={FileText} title="No draft yet" body="Select a template, complete the fields, and your preliminary document will appear here." />}{saved.length > 0 && <div className="mt-8 border-t border-[#e5e7df] pt-5"><p className="mb-3 text-[10px] font-bold uppercase tracking-[0.18em] text-[#829085]">Saved drafts</p><div className="grid gap-2 sm:grid-cols-2">{saved.map(item => <button key={item.id} onClick={() => setDraft(item)} className="rounded-xl border border-[#e5e7df] p-3 text-left transition hover:border-[#9da99b]"><b className="block truncate text-sm">{item.title}</b><span className="mt-1 block text-xs text-[#829085]">{item.draft_type.replaceAll("_", " ")}</span></button>)}</div></div>}</Panel></div></>; }
