import { useMemo, useState } from "react";
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  Ban,
  BookOpen,
  Check,
  CheckCircle2,
  ChevronDown,
  Copy,
  CircleHelp,
  ExternalLink,
  FileText,
  Flame,
  Globe2,
  Headphones,
  Landmark,
  LockKeyhole,
  MessageCircle,
  MessageSquareWarning,
  Phone,
  PhoneCall,
  Radio,
  RotateCcw,
  Search,
  ScanSearch,
  Shield,
  ShieldCheck,
  Siren,
  Sparkles,
  TimerReset,
  TriangleAlert,
  Users,
  X,
  Zap,
} from "lucide-react";

type Verdict = "SCAM" | "SUSPICIOUS" | "LIKELY SAFE";
type Tone = "red" | "amber" | "green";
type View = "check" | "number" | "library" | "response";

type Tactic = {
  label: string;
  detail: string;
  icon: typeof AlertTriangle;
};

type Analysis = {
  verdict: Verdict;
  tone: Tone;
  confidence: string;
  summary: string;
  tactics: Tactic[];
  doNow: string[];
  neverDo: string[];
  scamType: string;
  familyAlertText: string;
  score: number;
};

type Signal = {
  pattern: RegExp;
  tactic: Tactic;
  points: number;
  type: string;
};

const EXAMPLES = [
  {
    tag: "DIGITAL ARREST",
    title: "Police pressure",
    text: "This is CBI. Your Aadhaar was used for a money laundering case. You are under digital arrest. Do not disconnect this call or tell anyone. Transfer ₹35,000 now for verification.",
    icon: Siren,
    accent: "coral",
  },
  {
    tag: "KYC + OTP",
    title: "Bank message",
    text: "URGENT: Your bank KYC will expire today. Click this link and share the OTP with our agent to avoid account suspension. Stay on the line until complete.",
    icon: LockKeyhole,
    accent: "gold",
  },
  {
    tag: "JOB SCAM",
    title: "Easy money offer",
    text: "Congratulations! Earn ₹8,000 daily by liking videos. Pay a refundable registration fee of ₹499 now. Do not miss this limited slot.",
    icon: Zap,
    accent: "blue",
  },
];

const NAV_ITEMS: Array<{ id: View; label: string; icon: typeof Search }> = [
  { id: "check", label: "Check a message", icon: ScanSearch },
  { id: "number", label: "Check a number", icon: Search },
  { id: "library", label: "Scam library", icon: BookOpen },
  { id: "response", label: "Report & recover", icon: ShieldCheck },
];

const LIBRARY_ITEMS = [
  {
    tag: "FAKE SMS / WHATSAPP",
    title: "The message that looks official",
    description: "Fake KYC, electricity, parcel, and account-block messages use a link and a deadline to make you act before you check.",
    signs: ["Urgent link", "Fake sender name", "Asks for OTP"],
    image: "/images/phishing-warning.jpg",
    icon: MessageSquareWarning,
  },
  {
    tag: "DIGITAL ARREST",
    title: "The caller who creates fear",
    description: "Scammers impersonate police, CBI, RBI, or customs and say your identity is tied to a crime. There is no such thing as digital arrest.",
    signs: ["Threat of arrest", "Stay on call", "Keep it secret"],
    image: "/images/impersonator-call.png",
    icon: Siren,
  },
  {
    tag: "JOB / INVESTMENT",
    title: "The offer that asks you to pay first",
    description: "A guaranteed job, task income, or investment return becomes a scam when the next step is a fee, deposit, or private code.",
    signs: ["Guaranteed money", "Small fee first", "No real employer"],
    image: "/images/money-scam-alert.png",
    icon: Landmark,
  },
];

const PLAN_STEPS = [
  { id: "codes", label: "I never share OTPs or UPI PINs", icon: LockKeyhole },
  { id: "verify", label: "I verify from the official app", icon: ShieldCheck },
  { id: "circle", label: "My trusted person knows the plan", icon: Users },
];

const signals: Signal[] = [
  {
    pattern: /digital\s*arrest|under\s+arrest|money\s+launder|cbi|central\s+bureau|police|customs|rbi|trai/i,
    points: 4,
    type: "impersonation",
    tactic: { label: "Impersonation", detail: "Claims to be police, CBI, RBI, TRAI, customs, or another authority.", icon: Siren },
  },
  {
    pattern: /otp|one[- ]time password|upi\s*(pin|password)|atm\s*pin|cvv|card\s*(number|details)|share\s+(your\s+)?(pin|code)/i,
    points: 5,
    type: "credentials",
    tactic: { label: "Asks for secret codes", detail: "Real banks never need your OTP, UPI PIN, CVV, or password over a call or chat.", icon: LockKeyhole },
  },
  {
    pattern: /pay\s*(now|immediately)|transfer|send\s+(the\s+)?money|registration\s+fee|processing\s+fee|deposit|refund\s+fee|₹|rs\.?\s*\d/i,
    points: 4,
    type: "payment",
    tactic: { label: "Asks for money", detail: "A payment request mixed with pressure is a major warning sign.", icon: Flame },
  },
  {
    pattern: /don't\s+tell|do\s+not\s+tell|keep\s+(this|it)\s+secret|secret|no\s+one\s+else|family/i,
    points: 3,
    type: "secrecy",
    tactic: { label: "Asks you to keep it secret", detail: "Scammers isolate people so nobody has time to spot the lie.", icon: LockKeyhole },
  },
  {
    pattern: /stay\s+on\s+(the\s+)?(call|line)|don't\s+disconnect|do\s+not\s+hang|remain\s+on/i,
    points: 3,
    type: "stay-on-call",
    tactic: { label: "Keeps you on the call", detail: "Being rushed and prevented from checking is a classic scam tactic.", icon: Headphones },
  },
  {
    pattern: /urgent|immediately|today|within\s+\d+\s*(min|hour)|last\s+chance|limited\s+(slot|time)|expire|suspend|block/i,
    points: 2,
    type: "urgency",
    tactic: { label: "Fake urgency", detail: "A deadline is used to stop you from thinking or checking first.", icon: TimerReset },
  },
  {
    pattern: /kyc|aadhaar|parcel|courier|delivery|job|work\s+from\s+home|guaranteed\s+return|investment|crypto|lottery|prize/i,
    points: 2,
    type: "known-scam",
    tactic: { label: "Known scam theme", detail: "This matches a common KYC, parcel, job, investment, or prize scam pattern.", icon: TriangleAlert },
  },
];

const maxSignalScore = signals.reduce((total, signal) => total + signal.points, 0);
const getDangerPercent = (score: number) => Math.min(100, Math.round((score / maxSignalScore) * 100));

const normalize = (value: string) => value.toLowerCase().replace(/\s+/g, " ").trim();

function analyzeMessage(input: string): Analysis {
  const text = normalize(input);
  const matched = signals.filter((signal) => signal.pattern.test(text));
  const score = matched.reduce((total, signal) => total + signal.points, 0);
  const uniqueTypes = new Set(matched.map((signal) => signal.type));
  const hasHighRisk = uniqueTypes.has("credentials") || uniqueTypes.has("impersonation") || uniqueTypes.has("payment");
  const verdict: Verdict = score >= 7 || (hasHighRisk && score >= 5) ? "SCAM" : score >= 3 ? "SUSPICIOUS" : "LIKELY SAFE";
  const tone: Tone = verdict === "SCAM" ? "red" : verdict === "SUSPICIOUS" ? "amber" : "green";
  const confidence = verdict === "SCAM" ? "High confidence" : verdict === "SUSPICIOUS" ? "Needs a careful check" : "No clear scam signals found";

  let scamType = "Possible social-engineering message";
  if (matched.some((signal) => signal.type === "impersonation") && matched.some((signal) => signal.type === "payment")) scamType = "Authority impersonation / digital arrest";
  else if (matched.some((signal) => signal.type === "credentials")) scamType = "KYC or account-takeover attempt";
  else if (text.includes("job") || text.includes("work from home")) scamType = "Fake job or task offer";
  else if (text.includes("investment") || text.includes("return") || text.includes("crypto")) scamType = "Investment or guaranteed-return scam";
  else if (text.includes("parcel") || text.includes("courier") || text.includes("delivery")) scamType = "Fake parcel or courier scam";

  const tactics = matched.map((signal) => signal.tactic).filter((tactic, index, list) => list.findIndex((item) => item.label === tactic.label) === index);
  if (verdict === "LIKELY SAFE") {
    return {
      verdict,
      tone,
      confidence,
      score,
      scamType: "No obvious scam type",
      summary: "This message does not show the strongest scam signs we check for. Still, do not share money or private codes until you verify it through the official app or phone number.",
      tactics,
      doNow: ["Pause before replying or clicking anything.", "Open the official app or website yourself to check.", "Ask someone you trust if the request feels unusual."],
      neverDo: ["Never share an OTP, UPI PIN, password, or CVV.", "Never pay just because a message sounds urgent."],
      familyAlertText: "Please check unexpected messages carefully. Never share an OTP, UPI PIN, or password, even if the caller says they are from a bank or the police.",
    };
  }

  const summary = verdict === "SCAM"
    ? `This looks like a ${scamType.toLowerCase()}. It uses pressure or a request for money or private information to stop you from checking first.`
    : `This message has warning signs linked to ${scamType.toLowerCase()}. Do not act until you verify the sender through an official channel.`;

  return {
    verdict,
    tone,
    confidence,
    score,
    scamType,
    summary,
    tactics,
    doNow: ["Stop replying. Hang up if this is a call.", "Do not pay, click, install an app, or share a code.", "Call the real bank, company, or a trusted person using a number you find yourself."],
    neverDo: ["Never share OTPs, UPI PINs, passwords, or screen access.", "Never install AnyDesk, APKs, or remote-control apps on request.", "No real agency puts you under “digital arrest” on a video call."],
    familyAlertText: `This may be a ${scamType.toLowerCase()}. Please pause, do not pay or share an OTP/UPI PIN, and verify using the official number. Scammers use fear and urgency to rush people.`,
  };
}

function ToneIcon({ tone }: { tone: Tone }) {
  if (tone === "red") return <Siren aria-hidden="true" />;
  if (tone === "amber") return <AlertTriangle aria-hidden="true" />;
  return <CheckCircle2 aria-hidden="true" />;
}

function Home() {
  const [input, setInput] = useState("");
  const [analysis, setAnalysis] = useState<Analysis | null>(null);
  const [copied, setCopied] = useState(false);
  const [showDetails, setShowDetails] = useState(false);
  const [activeView, setActiveView] = useState<View>("check");
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [completedPlan, setCompletedPlan] = useState<string[]>([]);

  const charCount = input.length;
  const tooLong = charCount > 5000;
  const canAnalyze = input.trim().length > 0 && !tooLong;
  const progress = useMemo(() => Math.min(100, Math.round((charCount / 5000) * 100)), [charCount]);
  const liveAnalysis = input.trim() ? analyzeMessage(input) : null;

  const runAnalysis = () => {
    if (!canAnalyze || isAnalyzing) return;
    setIsAnalyzing(true);
    setCopied(false);
    setShowDetails(false);
    window.setTimeout(() => {
      setAnalysis(analyzeMessage(input));
      setIsAnalyzing(false);
      window.setTimeout(() => document.getElementById("result")?.scrollIntoView({ behavior: "smooth", block: "start" }), 60);
    }, 420);
  };

  const useExample = (text: string) => {
    setInput(text);
    setAnalysis(null);
    setCopied(false);
    window.setTimeout(() => document.getElementById("checker")?.scrollIntoView({ behavior: "smooth", block: "start" }), 40);
  };

  const reset = () => {
    setInput("");
    setAnalysis(null);
    setCopied(false);
    setShowDetails(false);
    setActiveView("check");
    setIsAnalyzing(false);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const openView = (view: View) => {
    setActiveView(view);
    if (view !== "check") setAnalysis(null);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const copyFamilyWarning = async () => {
    if (!analysis) return;
    try {
      await navigator.clipboard.writeText(analysis.familyAlertText);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2400);
    } catch {
      setCopied(false);
    }
  };

  return (
    <main className="app-shell">
      <div className="top-rule" />
      <header className="site-header page-frame">
        <button className="brand" onClick={reset} aria-label="Go to Fraud Shield home">
          <span className="brand-mark"><Shield size={20} strokeWidth={2.5} /></span>
          <span><strong>Scam Protector</strong><small>PAUSE &amp; CHECK</small></span>
        </button>
        <nav className="main-nav" aria-label="Safety tools">
          {NAV_ITEMS.map((item) => { const Icon = item.icon; return <button key={item.id} className={activeView === item.id ? "active" : ""} onClick={() => openView(item.id)}><Icon size={15} /><span>{item.label}</span></button>; })}
        </nav>
        <div className="header-trust"><LockKeyhole size={15} /> We don't save your messages</div>
      </header>

      <section className="panic-strip">
        <div className="page-frame panic-inner">
          <div className="panic-icon"><Siren size={19} /></div>
          <div><strong>Someone pressuring you right now?</strong><span>Stop. Hang up. Paste what they said below.</span></div>
          <span className="panic-kicker">NO RUSH</span>
        </div>
      </section>

      <div className="page-frame content-frame">
        {activeView === "number" ? <NumberView /> : activeView === "library" ? <LibraryView onTryExample={(text) => { setActiveView("check"); useExample(text); }} /> : activeView === "response" ? <ResponseView /> : !analysis ? (
          <>
            <section className="hero-grid home-hero">
              <div className="home-hero-backdrop" aria-hidden="true" />
              <div className="hero-copy">
                <p className="eyebrow"><span className="eyebrow-dot" /> A calm second opinion</p>
                <h1>Before you <em>pay</em>,<br />pause and check.</h1>
                <p className="hero-lede">Paste the message, call transcript, or describe what is happening. We'll point out the pressure tactics in plain English.</p>
                <div className="hero-note"><span className="note-line" /> Built for the moment someone is trying to rush you.</div>
              </div>
              <aside className="help-card">
                <div className="help-card-top"><span className="tiny-label">REMEMBER</span><Headphones size={18} /></div>
                <p>Real banks, police, and government offices will never ask for your OTP, UPI PIN, or a “digital arrest” payment.</p>
                <div className="help-footer"><span>Trust your pause.</span><span className="arrow-circle"><ArrowRight size={14} /></span></div>
              </aside>
            </section>

            <section className="checker-card" id="checker">
              <div className="checker-heading">
                <div><p className="section-kicker">STEP 01 / CHECK THE WORDS</p><h2>What did they say?</h2></div>
                <div className="private-pill"><LockKeyhole size={14} /> Private by design</div>
              </div>
              <div className="input-wrap">
                <textarea
                  value={input}
                  onChange={(event) => setInput(event.target.value)}
                  placeholder="Paste a message, call transcript, or describe what is happening..."
                  aria-label="Message to check"
                  maxLength={5100}
                />
                <div className="textarea-bottom"><span><FileText size={14} /> Text only · no files leave your device</span><span className={tooLong ? "count danger-text" : "count"}>{charCount.toLocaleString()} / 5,000</span></div>
              </div>
              {tooLong && <p className="form-error"><TriangleAlert size={15} /> This is a little too long. Keep the most important part, especially what they asked you to do.</p>}
              <div className="checker-actions">
                <button className="primary-button" disabled={!canAnalyze || isAnalyzing} onClick={runAnalysis}>{isAnalyzing ? <><Sparkles size={18} className="spin-icon" /> Reading the pressure signals...</> : <><ScanSearch size={19} /> Check for scam signs <ArrowRight size={17} /></>}</button>
                <div className="privacy-caption"><Shield size={14} /> Nothing is stored</div>
                <div className={`danger-meter ${liveAnalysis ? liveAnalysis.tone : "idle"}`}><span>DANGER</span><strong>{liveAnalysis ? `${getDangerPercent(liveAnalysis.score)}%` : "—"}</strong></div>
              </div>
              <div className={`live-signal ${liveAnalysis ? liveAnalysis.tone : "idle"}`}><div className="live-signal-status"><span className="live-dot" /> LIVE SIGNAL PULSE</div>{liveAnalysis ? <><strong>{liveAnalysis.verdict === "SCAM" ? "Strong warning signs detected" : liveAnalysis.verdict === "SUSPICIOUS" ? "A few things need checking" : "No strong signals yet"}</strong><span>{liveAnalysis.tactics.length ? `${liveAnalysis.tactics.length} pressure pattern${liveAnalysis.tactics.length === 1 ? "" : "s"} · ${getDangerPercent(liveAnalysis.score)}% danger` : "Keep typing or run a full check for a clearer read."}</span></> : <><strong>Ready when you are.</strong><span>We look for pressure, secrecy, money requests, and identity tricks.</span></>}</div>
            </section>

            <section className="v2-dashboard-strip">
              <div className="safety-plan-card"><div className="dashboard-heading"><div><p className="section-kicker">YOUR PRIVATE SAFETY PLAN</p><h2>Make the pause automatic.</h2></div><span className="plan-progress">{completedPlan.length}/{PLAN_STEPS.length} ready</span></div><p className="dashboard-lede">A tiny plan is easier to follow when someone is trying to rush you.</p><div className="plan-list">{PLAN_STEPS.map((step) => { const Icon = step.icon; const done = completedPlan.includes(step.id); return <button key={step.id} className={done ? "plan-row done" : "plan-row"} onClick={() => setCompletedPlan((items) => done ? items.filter((id) => id !== step.id) : [...items, step.id])}><span className="plan-check">{done ? <Check size={14} /> : <Icon size={14} />}</span><span>{step.label}</span><small>{done ? "Ready" : "Tap to set"}</small></button>; })}</div><div className="plan-progress-track"><span style={{ width: `${(completedPlan.length / PLAN_STEPS.length) * 100}%` }} /></div></div>
              <div className="pulse-card"><div className="pulse-card-top"><span className="section-kicker">FRAUD SHIELD / V2</span><span className="online-badge"><i /> local engine online</span></div><div className="pulse-score"><strong>07</strong><span>signals<br />watched</span></div><div className="pulse-bars"><i /><i /><i /><i /><i /><i /><i /></div><p>We scan for urgency, authority impersonation, secret-code requests, payment pressure, isolation, and known scam themes.</p><div className="pulse-footer"><ShieldCheck size={15} /> Your text stays in this browser tab.</div></div>
            </section>

            <section className="examples-section">
              <div className="section-heading-row"><div><p className="section-kicker">OR TRY A ONE-TAP EXAMPLE</p><h2>Common hooks, made visible.</h2></div><span className="examples-count">3 EXAMPLES</span></div>
              <div className="example-grid">
                {EXAMPLES.map((example) => {
                  const Icon = example.icon;
                  return <button key={example.tag} className={`example-card ${example.accent}`} onClick={() => useExample(example.text)}>
                    <div className="example-card-head"><span className="example-icon"><Icon size={17} /></span><span className="example-tag">{example.tag}</span><ArrowRight size={17} className="example-arrow" /></div>
                    <h3>{example.title}</h3><p>“{example.text.slice(0, 82)}…”</p><span className="try-link">Try this example <ArrowRight size={14} /></span>
                  </button>;
                })}
              </div>
            </section>

            <section className="how-section">
              <div className="how-intro"><p className="section-kicker">THE PAUSE PROTOCOL</p><h2>Fear wants speed.<br /><em>Safety wants a second look.</em></h2></div>
              <div className="how-steps"><div><span>01</span><strong>Pause</strong><p>Do not click, pay, or share a code.</p></div><div><span>02</span><strong>Check</strong><p>Look for pressure, secrecy, and demands.</p></div><div><span>03</span><strong>Protect</strong><p>Call the real number yourself.</p></div></div>
            </section>
          </>
        ) : (
          <ResultView analysis={analysis} copied={copied} showDetails={showDetails} onCopy={copyFamilyWarning} onToggleDetails={() => setShowDetails((value) => !value)} onReset={reset} />
        )}
      </div>

      <footer className="site-footer"><div className="page-frame footer-inner"><div><span className="footer-brand">FRAUD SHIELD</span><span> A small pause can protect a lot.</span></div><div className="footer-links"><a href="tel:1930"><Phone size={14} /> Call 1930</a><a href="https://cybercrime.gov.in" target="_blank" rel="noreferrer">cybercrime.gov.in <ExternalLink size={13} /></a></div></div></footer>
    </main>
  );
}

function NumberView() {
  const [number, setNumber] = useState("");
  const [context, setContext] = useState("");
  const [checked, setChecked] = useState(false);
  const digits = number.replace(/\D/g, "");
  const isIndianMobile = (digits.length === 10 && /^[6-9]/.test(digits)) || (digits.length === 12 && digits.startsWith("91") && /^[6-9]/.test(digits.slice(2)));
  const hasScamLanguage = /(otp|upi|pin|pay|transfer|kyc|arrest|police|cbi|click|remote|install|fee|urgent|secret)/i.test(context);

  const checkNumber = () => setChecked(true);

  return <section className="tool-page number-page">
    <div className="tool-hero number-hero"><div><p className="eyebrow"><span className="eyebrow-dot" /> Tool 02 / contact check</p><h1>Does this <em>number</em> deserve your trust?</h1><p>Check the number format and the story around the call. A normal-looking number is never proof that the caller is real.</p></div><div className="tool-hero-mark"><PhoneCall size={35} /><span>Caller ID<br />can be spoofed</span></div></div>
    <div className="number-layout">
      <section className="checker-card number-checker"><div className="checker-heading"><div><p className="section-kicker">LOOK UP A CONTACT</p><h2>What number called you?</h2></div><div className="private-pill"><LockKeyhole size={14} /> No contact list</div></div><div className="number-input-wrap"><span>+91</span><input value={number.replace(/^\+?91\s?/, "")} onChange={(event) => { setNumber(event.target.value); setChecked(false); }} placeholder="98765 43210" inputMode="tel" aria-label="Phone number to check" /></div><label className="field-label" htmlFor="call-context">What did they ask you to do? <span>optional, but useful</span></label><textarea id="call-context" value={context} onChange={(event) => { setContext(event.target.value); setChecked(false); }} placeholder="Example: They said they were from my bank and asked for an OTP..." /><button className="primary-button" disabled={!digits.length} onClick={checkNumber}><Search size={18} /> Check this number <ArrowRight size={17} /></button>{checked && <div className={`number-result ${hasScamLanguage ? "red" : "amber"}`}><div className="number-result-icon">{hasScamLanguage ? <Siren size={22} /> : <CircleHelp size={22} />}</div><div><strong>{hasScamLanguage ? "High-risk conversation" : isIndianMobile ? "Number format looks normal — but that proves nothing" : "Unknown number"}</strong><p>{hasScamLanguage ? "The words around this call match common scam pressure. Stop the conversation and do not share a code or send money." : "We cannot confirm this number from format alone. Caller ID can be faked, and scammers change numbers often."}</p></div></div>}</section>
      <aside className="number-side"><div className="truth-card"><span className="card-number">THE IMPORTANT TRUTH</span><h2>There is no magic “scammer list”.</h2><p>Numbers can be recycled or spoofed. Instead of trusting a list from the internet, check the request and report the contact through an official channel.</p><div className="truth-points"><span><Ban size={16} /> Never call back from a link in a message.</span><span><Landmark size={16} /> Find the real bank number in its official app.</span><span><Radio size={16} /> Report suspicious calls, SMS, or WhatsApp on Chakshu.</span></div></div><a className="official-card" href="https://sancharsaathi.gov.in/sfc" target="_blank" rel="noreferrer"><span className="official-icon"><Globe2 size={18} /></span><span><strong>Check official reporting</strong><small>Sanchar Saathi · Chakshu</small></span><ArrowUpRight size={17} /></a></aside>
    </div>
  </section>;
}

function LibraryView({ onTryExample }: { onTryExample: (text: string) => void }) {
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("ALL");
  const categories = ["ALL", ...LIBRARY_ITEMS.map((item) => item.tag)];
  const filteredItems = LIBRARY_ITEMS.filter((item) => {
    const matchesCategory = category === "ALL" || item.tag === category;
    const haystack = `${item.tag} ${item.title} ${item.description} ${item.signs.join(" ")}`.toLowerCase();
    return matchesCategory && haystack.includes(query.toLowerCase());
  });

  return <section className="tool-page library-page"><div className="tool-hero library-hero"><div><p className="eyebrow"><span className="eyebrow-dot" /> Tool 03 / pattern library</p><h1>Scams have a <em>shape.</em></h1><p>Learn the hook before it lands. These are the patterns most likely to show up in a call, message, or “too good to be true” offer.</p></div><div className="library-stat"><strong>{String(filteredItems.length).padStart(2, "0")}</strong><span>patterns<br />showing</span></div></div><div className="library-toolbar"><div className="library-search"><Search size={17} /><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search KYC, job, OTP..." aria-label="Search scam patterns" /></div><div className="library-filters">{categories.map((item) => <button key={item} className={category === item ? "active" : ""} onClick={() => setCategory(item)}>{item === "ALL" ? "All patterns" : item}</button>)}</div></div><div className="library-grid">{filteredItems.map((item) => { const Icon = item.icon; const exampleIndex = LIBRARY_ITEMS.indexOf(item); return <article className="library-card" key={item.tag}><div className="library-image-wrap"><img src={item.image} alt="" /><span className="library-image-label">{item.tag}</span></div><div className="library-card-content"><div className="library-icon"><Icon size={18} /></div><h2>{item.title}</h2><p>{item.description}</p><div className="sign-row">{item.signs.map((sign) => <span key={sign}>{sign}</span>)}</div><button className="text-button" onClick={() => onTryExample(EXAMPLES[exampleIndex].text)}>See this pattern in the checker <ArrowRight size={15} /></button></div></article>; })}</div>{filteredItems.length === 0 && <div className="library-empty"><Search size={22} /><strong>No pattern found yet.</strong><span>Try “OTP”, “job”, or “arrest”.</span></div>}<div className="library-note"><ShieldCheck size={20} /><div><strong>Use the pattern, not the picture.</strong><p>A scammer may use a different logo, number, or language. The pressure tactic matters more than the surface details.</p></div></div></section>;
}

function ResponseView() {
  return <section className="tool-page response-page"><div className="tool-hero response-hero"><div><p className="eyebrow"><span className="eyebrow-dot" /> Tool 04 / next steps</p><h1>Turn a bad moment into a <em>clear action.</em></h1><p>Use the right official channel based on what happened. Save screenshots and transaction details before you report.</p></div><div className="response-image"><img src="/images/fraud-alert.jpg" alt="A phone showing a suspicious alert" /></div></div><div className="response-grid"><article className="response-card emergency"><div className="response-card-head"><span><Phone size={19} /></span><div><p className="section-kicker">MONEY OR DETAILS ALREADY SHARED</p><h2>Call 1930 now</h2></div></div><p>Time matters after financial fraud. Call the National Cyber Crime Helpline, then file the details at the official portal.</p><a className="response-cta" href="tel:1930">Call 1930 <ArrowRight size={16} /></a><a className="under-link" href="https://cybercrime.gov.in" target="_blank" rel="noreferrer">Open cybercrime.gov.in <ExternalLink size={14} /></a></article><article className="response-card chakshu"><div className="response-card-head"><span><Radio size={19} /></span><div><p className="section-kicker">SUSPICIOUS CALL, SMS, OR WHATSAPP</p><h2>Report on Chakshu</h2></div></div><p>Report suspected fraud communication to the Department of Telecommunications. It covers impersonation, KYC, payment, and other fraud messages.</p><a className="response-cta" href="https://sancharsaathi.gov.in/sfc" target="_blank" rel="noreferrer">Report the contact <ArrowUpRight size={16} /></a><small className="response-footnote">The official service says reports within 30 days can be actioned.</small></article></div><section className="evidence-strip"><div className="evidence-image"><img src="/images/phone-scam.jpg" alt="A phone displaying an unwanted message" /></div><div><p className="section-kicker">BEFORE YOU REPORT</p><h2>Keep the evidence. Cut the contact.</h2><div className="evidence-list"><span><Check size={16} /> Screenshot the message and number.</span><span><Check size={16} /> Note the time, amount, and transaction ID.</span><span><Check size={16} /> Block the sender after saving evidence.</span></div></div></section><div className="sources-note"><BookOpen size={15} /><span>Links above go to official Indian government reporting services. Fraud Shield does not maintain or publish a private blacklist.</span></div></section>;
}

function ResultView({ analysis, copied, showDetails, onCopy, onToggleDetails, onReset }: { analysis: Analysis; copied: boolean; showDetails: boolean; onCopy: () => void; onToggleDetails: () => void; onReset: () => void }) {
  const verdictClass = analysis.tone;
  return <section className="result-page" id="result">
    <div className="result-topbar"><button className="back-button" onClick={onReset}><ArrowLeft size={17} /> Check another message</button><span className="analysis-time"><Sparkles size={14} /> Local check · nothing saved</span></div>
    <section className={`verdict-panel ${verdictClass}`}>
      <div className="verdict-orbit orbit-one" /><div className="verdict-orbit orbit-two" />
      <div className="verdict-icon"><ToneIcon tone={analysis.tone} /></div>
      <div className="verdict-copy"><p className="section-kicker">YOUR CHECK RESULT</p><h1>{analysis.verdict}</h1><p>{analysis.confidence}</p></div>
      <div className="verdict-score"><span>danger level</span><strong className="danger-percent">{getDangerPercent(analysis.score)}%</strong><div className="signal-bars">{[1, 2, 3, 4, 5].map((bar) => <i key={bar} className={bar <= Math.min(5, Math.ceil(analysis.score / 2)) ? "filled" : ""} />)}</div><span>{analysis.score < 3 ? "low" : analysis.score < 7 ? "medium" : "high"}</span></div>
    </section>

    <div className="result-layout">
      <div className="result-main">
        <section className="summary-card"><div className="card-label"><span className="card-number">01</span><span>IN PLAIN ENGLISH</span></div><p className="summary-text">{analysis.summary}</p>{analysis.verdict === "LIKELY SAFE" && <p className="safe-reminder"><AlertTriangle size={16} /> Still verify through the official app or number.</p>}</section>

        <section className="tactics-section"><div className="section-heading-row"><div><p className="section-kicker">WHAT WE NOTICED</p><h2>Pressure tactics</h2></div><span className="tactics-count">{analysis.tactics.length} signal{analysis.tactics.length === 1 ? "" : "s"}</span></div>
          {analysis.tactics.length > 0 ? <div className="tactics-list">{analysis.tactics.map((tactic) => { const Icon = tactic.icon; return <div className="tactic-card" key={tactic.label}><span className="tactic-icon"><Icon size={18} /></span><div><strong>{tactic.label}</strong><p>{tactic.detail}</p></div><Check size={16} className="tactic-check" /></div>; })}</div> : <div className="no-tactics"><CheckCircle2 size={20} /><span>No common pressure tactics found in this text.</span></div>}
        </section>

        <section className="do-now-card"><div className="do-now-heading"><div><p className="section-kicker">YOUR NEXT 3 MINUTES</p><h2>Do this right now</h2></div><span className="action-badge"><Zap size={14} /> Action plan</span></div><div className="action-list">{analysis.doNow.map((action, index) => <div className="action-row" key={action}><span>{index + 1}</span><p>{action}</p></div>)}</div></section>

        <section className="never-section"><button className="details-toggle" onClick={onToggleDetails}><div><p className="section-kicker">KEEP YOUR GUARD UP</p><h2>Never do this</h2></div><ChevronDown size={21} className={showDetails ? "rotate" : ""} /></button>{showDetails && <div className="never-list">{analysis.neverDo.map((item) => <div key={item}><X size={16} /><span>{item}</span></div>)}</div>}</section>
      </div>

      <aside className="result-side">
        <section className="share-card"><div className="share-card-head"><span className="share-icon"><MessageCircle size={19} /></span><div><p className="section-kicker">LOOK OUT FOR YOUR PEOPLE</p><h2>Warn my family</h2></div></div><p>Send a quick note so someone else can spot this hook too.</p><div className="family-message">{analysis.familyAlertText}</div><button className="copy-button" onClick={onCopy}>{copied ? <><Check size={16} /> Copied to clipboard</> : <><Copy size={16} /> Copy WhatsApp warning</>}</button></section>
        <section className="report-card"><div className="report-card-head"><Siren size={18} /><h2>Need to report it?</h2></div><p>If you sent money or shared details, act fast. Call the cyber crime helpline.</p><a className="report-link primary-report" href="tel:1930"><Phone size={17} /><span><strong>Call 1930</strong><small>National Cyber Crime Helpline</small></span><ArrowRight size={16} /></a><a className="report-link" href="https://cybercrime.gov.in" target="_blank" rel="noreferrer"><ExternalLink size={17} /><span><strong>Report online</strong><small>cybercrime.gov.in</small></span><ArrowRight size={16} /></a></section>
        <div className="result-disclaimer"><Shield size={15} /><span>This is a quick safety check, not a legal verdict. When in doubt, stop and verify with a trusted person.</span></div>
      </aside>
    </div>
  </section>;
}

export default Home;
