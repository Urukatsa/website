"use client";

/* eslint-disable @next/next/no-img-element -- posters can come from creator-controlled Supabase URLs */

import { useEffect, useMemo, useRef, useState } from "react";
import type { Session } from "@supabase/supabase-js";
import Link from "next/link";
import {
  ArrowRight,
  ChevronDown,
  Globe2,
  LogIn,
  Search,
  Settings,
  Upload,
  UserCircle,
  X,
} from "lucide-react";
import { categories, sampleItems, type MediaItem, type MediaType } from "../lib/content";
import { isSupabaseConfigured, supabase } from "../lib/supabase";

type Language = "en" | "fr" | "sw" | "rw";

const languages: { code: Language; label: string }[] = [
  { code: "en", label: "English" },
  { code: "fr", label: "Français" },
  { code: "sw", label: "Kiswahili" },
  { code: "rw", label: "Kinyarwanda" },
];

const copy = {
  en: { home: "Discover", comics: "Comics", videos: "Videos", search: "Search stories, creators or categories", eyebrow: "Original stories · independent voices", title1: "READ IT.", title2: "WATCH IT.", hero: "A home for bold comics and original video series. Follow stories episode by episode, talk with other fans, and publish under the name you choose.", browse: "Browse comics", upload: "Upload your work", fresh: "Fresh stories", freshCopy: "New worlds, strange questions and unforgettable characters—picked for curious minds.", all: "All stories", login: "Log in", languages: "Languages", creator: "Your story deserves an audience.", creatorCopy: "Join Urukatsa with your own pseudonym. Publish comics or videos, build a following, and keep control of your work.", join: "Become a creator", noResults: "No stories match those filters yet.", menu: "Settings" },
  fr: { home: "Découvrir", comics: "Bandes dessinées", videos: "Vidéos", search: "Rechercher histoires, créateurs ou catégories", eyebrow: "Histoires originales · voix indépendantes", title1: "LISEZ.", title2: "REGARDEZ.", hero: "Un espace pour des bandes dessinées audacieuses et des séries vidéo originales. Suivez chaque épisode, échangez avec les fans et publiez sous le nom de votre choix.", browse: "Voir les BD", upload: "Publier votre œuvre", fresh: "Nouvelles histoires", freshCopy: "Nouveaux mondes, questions étranges et personnages inoubliables, choisis pour les esprits curieux.", all: "Toutes", login: "Connexion", languages: "Langues", creator: "Votre histoire mérite un public.", creatorCopy: "Rejoignez Urukatsa avec votre pseudonyme. Publiez, développez votre communauté et gardez le contrôle de votre œuvre.", join: "Devenir créateur", noResults: "Aucune histoire ne correspond à ces filtres.", menu: "Paramètres" },
  sw: { home: "Gundua", comics: "Vibonzo", videos: "Video", search: "Tafuta hadithi, wabunifu au aina", eyebrow: "Hadithi halisi · sauti huru", title1: "SOMA.", title2: "TAZAMA.", hero: "Nyumbani kwa vibonzo vya kipekee na vipindi halisi vya video. Fuata kila sehemu, zungumza na mashabiki na uchapishe kwa jina unalochagua.", browse: "Vinjari vibonzo", upload: "Pakia kazi yako", fresh: "Hadithi mpya", freshCopy: "Ulimwengu mpya, maswali ya kushangaza na wahusika wasioweza kusahaulika.", all: "Zote", login: "Ingia", languages: "Lugha", creator: "Hadithi yako inastahili hadhira.", creatorCopy: "Jiunge na Urukatsa kwa jina lako la ubunifu. Chapisha kazi, jenga wafuasi na udhibiti kazi yako.", join: "Kuwa mbunifu", noResults: "Hakuna hadithi zinazolingana na vichujio hivyo.", menu: "Mipangilio" },
  rw: { home: "Vumbura", comics: "Inkuru zishushanyije", videos: "Videwo", search: "Shakisha inkuru, abahanzi cyangwa ibyiciro", eyebrow: "Inkuru zihariye · amajwi yigenga", title1: "SOMA.", title2: "REBA.", hero: "Urugo rw’inkuru zishushanyije n’uruhererekane rwa videwo by’umwimerere. Kurikira ibice, ganira n’abandi kandi utangaze mu izina wihitiyemo.", browse: "Reba inkuru", upload: "Ohereza igihangano", fresh: "Inkuru nshya", freshCopy: "Isi nshya, ibibazo bidasanzwe n’abantu batazibagirana—byatoranyijwe ku bakunda kuvumbura.", all: "Byose", login: "Injira", languages: "Indimi", creator: "Inkuru yawe ikwiriye abayumva.", creatorCopy: "Injira muri Urukatsa ukoresheje izina ry’ubuhanzi. Tangaza inkuru cyangwa videwo kandi ukomeze kugenzura igihangano cyawe.", join: "Ba umuhanzi", noResults: "Nta nkuru zihuye n’ibyo wahisemo.", menu: "Igenamiterere" },
};

function slugify(value: string) {
  return value.toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");
}

function countWords(value: string) {
  return value.trim() ? value.trim().split(/\s+/).length : 0;
}

type DatabaseTitle = {
  id: string;
  slug: string;
  title: string;
  media_type: MediaType;
  category: MediaItem["category"];
  description: string;
  poster_url: string;
  poster_path?: string;
  uploader_pseudonym: string;
  uploader_id: string;
  created_at: string;
};

function mapDatabaseItem(row: DatabaseTitle): MediaItem {
  return {
    id: row.id,
    slug: row.slug,
    title: row.title,
    type: row.media_type,
    category: row.category,
    description: row.description,
    poster: row.poster_url,
    posterPath: row.poster_path,
    pseudonym: row.uploader_pseudonym,
    uploaderId: row.uploader_id,
    year: new Date(row.created_at).getFullYear(),
    views: row.media_type === "comic" ? "New read" : "New video",
    episodes: [],
  };
}

export default function UrukatsaApp() {
  const [language, setLanguage] = useState<Language>("en");
  const [section, setSection] = useState<"all" | MediaType>("all");
  const [category, setCategory] = useState<string>("All");
  const [query, setQuery] = useState("");
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [languagesOpen, setLanguagesOpen] = useState(false);
  const [authOpen, setAuthOpen] = useState(false);
  const [uploadOpen, setUploadOpen] = useState(false);
  const [session, setSession] = useState<Session | null>(null);
  const [items, setItems] = useState<MediaItem[]>(sampleItems);
  const settingsRef = useRef<HTMLDivElement>(null);
  const t = copy[language];

  useEffect(() => {
    const saved = window.localStorage.getItem("urukatsa-language") as Language | null;
    if (saved && copy[saved]) window.setTimeout(() => setLanguage(saved), 0);

    const onClick = (event: MouseEvent) => {
      if (settingsRef.current && !settingsRef.current.contains(event.target as Node)) setSettingsOpen(false);
    };
    document.addEventListener("mousedown", onClick);

    if (!supabase) return () => document.removeEventListener("mousedown", onClick);
    supabase.auth.getSession().then(({ data }) => setSession(data.session));
    const { data: authListener } = supabase.auth.onAuthStateChange((_event, next) => setSession(next));
    supabase
      .from("titles")
      .select("*")
      .eq("status", "published")
      .order("created_at", { ascending: false })
      .limit(24)
      .then(({ data }) => {
        if (data?.length) setItems([...data.map((row) => mapDatabaseItem(row as DatabaseTitle)), ...sampleItems]);
      });
    return () => {
      document.removeEventListener("mousedown", onClick);
      authListener.subscription.unsubscribe();
    };
  }, []);

  const filtered = useMemo(() => {
    const normalized = query.toLowerCase().trim();
    return items.filter((item) => {
      const sectionMatch = section === "all" || item.type === section;
      const categoryMatch = category === "All" || item.category === category;
      const queryMatch = !normalized || `${item.title} ${item.description} ${item.pseudonym} ${item.category}`.toLowerCase().includes(normalized);
      return sectionMatch && categoryMatch && queryMatch;
    });
  }, [items, section, category, query]);

  const selectLanguage = (code: Language) => {
    setLanguage(code);
    window.localStorage.setItem("urukatsa-language", code);
    setLanguagesOpen(false);
    setSettingsOpen(false);
  };

  const openUpload = () => {
    if (session) setUploadOpen(true);
    else setAuthOpen(true);
  };

  const jumpToCatalog = (nextSection: "all" | MediaType = "all") => {
    setSection(nextSection);
    document.getElementById("catalog")?.scrollIntoView({ behavior: "smooth" });
  };

  return (
    <div className="app-shell">
      <header className="topbar">
        <Link className="brand" href="/" aria-label="Urukatsa home">
          <span className="brand-stamp">U</span><span>URUKATSA</span>
        </Link>
        <label className="searchbox">
          <Search size={18} strokeWidth={2.5} aria-hidden="true" />
          <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder={t.search} aria-label={t.search} />
          {query && <button className="bare-button" onClick={() => setQuery("")} aria-label="Clear search"><X size={16} /></button>}
        </label>
        <div className="top-actions">
          <button className="text-button" onClick={openUpload}><Upload size={16} /> {t.upload}</button>
          <div className="settings-wrap" ref={settingsRef}>
            <button className="icon-button" onClick={() => setSettingsOpen((value) => !value)} aria-expanded={settingsOpen} aria-label={t.menu}>
              <Settings size={21} strokeWidth={2.5} />
            </button>
            {settingsOpen && (
              <div className="settings-menu" role="menu">
                <button onClick={() => { setAuthOpen(true); setSettingsOpen(false); }}>
                  <span>{session ? session.user.user_metadata?.pseudonym ?? "My account" : t.login}</span>
                  {session ? <UserCircle size={18} /> : <LogIn size={18} />}
                </button>
                <button onClick={() => setLanguagesOpen((value) => !value)} aria-expanded={languagesOpen}>
                  <span>{t.languages}</span><span><Globe2 size={18} /> <ChevronDown size={15} /></span>
                </button>
                {languagesOpen && <div className="language-list">{languages.map((item) => <button key={item.code} className={language === item.code ? "active" : ""} onClick={() => selectLanguage(item.code)}>{item.label}<span>{language === item.code ? "✓" : ""}</span></button>)}</div>}
                {session && <button onClick={() => supabase?.auth.signOut()}><span>Log out</span><ArrowRight size={18} /></button>}
              </div>
            )}
          </div>
        </div>
      </header>

      <nav className="main-nav" aria-label="Main navigation">
        <button className={`nav-pill ${section === "all" ? "active" : ""}`} onClick={() => jumpToCatalog("all")}>{t.home}</button>
        <button className={`nav-pill ${section === "comic" ? "active" : ""}`} onClick={() => jumpToCatalog("comic")}>{t.comics}</button>
        <button className={`nav-pill ${section === "video" ? "active" : ""}`} onClick={() => jumpToCatalog("video")}>{t.videos}</button>
      </nav>

      <main>
        <section className="hero">
          <div>
            <div className="eyebrow">{t.eyebrow}</div>
            <h1 className="display-title">{t.title1}<br /><span className="outline">{t.title2}</span></h1>
            <p className="hero-copy">{t.hero}</p>
            <div className="hero-actions">
              <button className="primary-button" onClick={() => jumpToCatalog("comic")}>{t.browse} <ArrowRight size={17} /></button>
              <button className="ghost-button" onClick={openUpload}>{t.upload} <Upload size={16} /></button>
            </div>
            <div className="hero-meta"><span>8 genres</span><span>4 languages</span><span>Creator-owned</span></div>
          </div>
          <div className="hero-art" aria-label="Featured Urukatsa stories">
            <Link className="hero-card two" href="/watch/drum-of-tomorrow"><img src="/posters/drum-of-tomorrow.png" alt="Drum of Tomorrow poster" /></Link>
            <Link className="hero-card three" href="/read/between-silences"><img src="/posters/between-silences.png" alt="Between Silences poster" /></Link>
            <Link className="hero-card one" href="/read/ember-sky"><img src="/posters/ember-sky.png" alt="Ember Sky poster" /></Link>
            <div className="burst">NEW STORIES WEEKLY</div>
          </div>
        </section>

        <section className="catalog" id="catalog">
          <div className="section-heading"><h2>{t.fresh}</h2><p>{t.freshCopy}</p></div>
          <div className="category-row" aria-label="Filter by category">
            <button className={`category-chip ${category === "All" ? "active" : ""}`} onClick={() => setCategory("All")}>{t.all}</button>
            {categories.map((item) => <button key={item} className={`category-chip ${category === item ? "active" : ""}`} onClick={() => setCategory(item)}>{item}</button>)}
          </div>
          <div className="content-grid">
            {filtered.map((item) => <MediaCard item={item} key={`${item.id}-${item.slug}`} />)}
            {!filtered.length && <div className="empty-state">{t.noResults}</div>}
          </div>
        </section>

        <section className="creator-strip">
          <div><h2>{t.creator}</h2><p>{t.creatorCopy}</p></div>
          <button className="primary-button" onClick={openUpload}>{t.join} <ArrowRight size={17} /></button>
        </section>
      </main>

      <footer className="site-footer"><span>© 2026 Urukatsa · Stories belong to their creators.</span><div className="footer-links"><a href="#">Creator guidelines</a><a href="#">Community rules</a><a href="mailto:hello@urukatsa.com">Contact</a></div></footer>

      {authOpen && <AuthModal session={session} onClose={() => setAuthOpen(false)} onAuthenticated={() => { setAuthOpen(false); setUploadOpen(true); }} />}
      {uploadOpen && session && <UploadModal session={session} onClose={() => setUploadOpen(false)} onUploaded={(item) => { setItems((current) => [item, ...current]); setUploadOpen(false); }} />}
    </div>
  );
}

function MediaCard({ item }: { item: MediaItem }) {
  const href = item.type === "comic" ? `/read/${item.slug}` : `/watch/${item.slug}`;
  return <article className="media-card">
    <Link href={href} aria-label={`${item.title}, ${item.type}`}>
      <div className="poster-wrap"><img src={item.poster} alt={`${item.title} poster`} loading="lazy" /><span className="poster-badge">{item.type}</span><span className="episode-badge">{item.episodes.length || "NEW"} {item.type === "comic" ? "chapters" : "episodes"}</span></div>
      <div className="card-topline"><h3 className="card-title">{item.title}</h3><span className="card-category">{item.category}</span></div>
      <p className="card-byline">By {item.pseudonym} · {item.views}</p>
      <p className="card-description">{item.description}</p>
    </Link>
  </article>;
}

function AuthModal({ session, onClose, onAuthenticated }: { session: Session | null; onClose: () => void; onAuthenticated: () => void }) {
  const [mode, setMode] = useState<"login" | "signup">("signup");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [success, setSuccess] = useState(false);

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault(); setMessage(""); setSuccess(false);
    if (!supabase) { setMessage("The design is in preview mode. Connect Supabase using the included setup guide to activate member accounts."); return; }
    const form = new FormData(event.currentTarget);
    const email = String(form.get("email") ?? "").trim();
    const password = String(form.get("password") ?? "");
    if (mode === "signup" && email !== String(form.get("confirmEmail") ?? "").trim()) { setMessage("The email addresses do not match."); return; }
    setBusy(true);
    if (mode === "login") {
      const { error } = await supabase.auth.signInWithPassword({ email, password });
      setBusy(false);
      if (error) setMessage(error.message); else onAuthenticated();
      return;
    }
    const { error } = await supabase.auth.signUp({
      email, password,
      options: { emailRedirectTo: `${window.location.origin}/`, data: { full_name: String(form.get("fullName")), country: String(form.get("country")), pseudonym: String(form.get("pseudonym")).toUpperCase() } },
    });
    setBusy(false);
    if (error) setMessage(error.message); else { setSuccess(true); setMessage("Account created. Open the confirmation email from Urukatsa, then return here to log in."); setMode("login"); }
  };

  if (session) return <div className="modal-backdrop" onMouseDown={(e) => e.target === e.currentTarget && onClose()}><div className="modal-card"><button className="icon-button modal-close" onClick={onClose}><X /></button><p className="modal-kicker">Member account</p><h2 className="modal-title">Hello, {session.user.user_metadata?.pseudonym ?? "creator"}.</h2><p className="modal-copy">Your account is active. You can upload comics or video series and manage your own titles.</p><div className="form-actions"><button className="primary-button" onClick={onAuthenticated}>Upload a title</button><button className="ghost-button" onClick={() => supabase?.auth.signOut()}>Log out</button></div></div></div>;

  return <div className="modal-backdrop" onMouseDown={(e) => e.target === e.currentTarget && onClose()}><div className="modal-card"><button className="icon-button modal-close" onClick={onClose} aria-label="Close"><X /></button><p className="modal-kicker">{mode === "signup" ? "Creator membership" : "Welcome back"}</p><h2 className="modal-title">{mode === "signup" ? "Choose your creator name." : "Log in to Urukatsa."}</h2><p className="modal-copy">{mode === "signup" ? "Every uploader needs a verified account and a public pseudonym. Your legal name and email stay private." : "Continue publishing, commenting and managing your titles."}</p><form onSubmit={handleSubmit}><div className="form-grid">
    {mode === "signup" && <><div className="field full"><label htmlFor="fullName">Full name</label><input id="fullName" name="fullName" required autoComplete="name" /></div><div className="field"><label htmlFor="country">Country</label><input id="country" name="country" required autoComplete="country-name" /></div><div className="field"><label htmlFor="pseudonym">Public pseudonym</label><input id="pseudonym" name="pseudonym" required minLength={2} maxLength={24} placeholder="KOKO or ZOKO" /></div></>}
    <div className="field"><label htmlFor="email">Email</label><input id="email" name="email" type="email" required autoComplete="email" /></div>
    {mode === "signup" && <div className="field"><label htmlFor="confirmEmail">Confirm email</label><input id="confirmEmail" name="confirmEmail" type="email" required autoComplete="email" /></div>}
    <div className="field full"><label htmlFor="password">Password</label><input id="password" name="password" type="password" minLength={8} required autoComplete={mode === "signup" ? "new-password" : "current-password"} /></div>
  </div>{message && <p className={`form-message ${success ? "success" : ""}`}>{message}</p>}<div className="form-actions"><button className="primary-button" disabled={busy}>{busy ? "Please wait…" : mode === "signup" ? "Create membership" : "Log in"}</button></div></form><p className="form-switch">{mode === "signup" ? "Already a member? " : "New to Urukatsa? "}<button onClick={() => { setMode(mode === "signup" ? "login" : "signup"); setMessage(""); }}>{mode === "signup" ? "Log in" : "Create an account"}</button></p></div></div>;
}

function UploadModal({ session, onClose, onUploaded }: { session: Session; onClose: () => void; onUploaded: (item: MediaItem) => void }) {
  const [type, setType] = useState<MediaType>("comic");
  const [description, setDescription] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const words = countWords(description);

  const handleUpload = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault(); setMessage("");
    if (!supabase) { setMessage("Connect Supabase with the included setup guide before accepting real uploads."); return; }
    if (words > 100) { setMessage("The description must be 100 words or fewer."); return; }
    const form = new FormData(event.currentTarget);
    const title = String(form.get("title") ?? "").trim();
    const poster = form.get("poster") as File;
    const files = form.getAll("media") as File[];
    if (!poster?.size || !files.length || !files[0]?.size) { setMessage("Add one poster and at least one episode or comic page."); return; }
    setBusy(true);
    const base = `${session.user.id}/${Date.now()}-${slugify(title)}`;
    const posterPath = `${base}/${poster.name.replace(/\s+/g, "-")}`;
    const posterUpload = await supabase.storage.from("posters").upload(posterPath, poster, { upsert: false });
    if (posterUpload.error) { setBusy(false); setMessage(posterUpload.error.message); return; }
    const posterUrl = supabase.storage.from("posters").getPublicUrl(posterPath).data.publicUrl;
    const slug = `${slugify(title)}-${Date.now().toString().slice(-6)}`;
    const { data: created, error: titleError } = await supabase.from("titles").insert({ title, slug, media_type: type, category: String(form.get("category")), description, poster_url: posterUrl, poster_path: posterPath, uploader_id: session.user.id, uploader_pseudonym: session.user.user_metadata?.pseudonym ?? "CREATOR", status: "published" }).select().single();
    if (titleError || !created) { setBusy(false); setMessage(titleError?.message ?? "Could not create the title."); return; }
    const episodeRows = [];
    for (let index = 0; index < files.length; index++) {
      const file = files[index]; const assetPath = `${session.user.id}/${created.id}/${String(index + 1).padStart(3, "0")}-${file.name.replace(/\s+/g, "-")}`;
      const { error } = await supabase.storage.from("media").upload(assetPath, file, { upsert: false });
      if (error) { setBusy(false); setMessage(`Title created, but file ${index + 1} failed: ${error.message}`); return; }
      const assetUrl = supabase.storage.from("media").getPublicUrl(assetPath).data.publicUrl;
      episodeRows.push({ title_id: created.id, episode_number: index + 1, title: type === "comic" ? `Chapter ${index + 1}` : `Episode ${index + 1}`, asset_url: assetUrl, asset_path: assetPath });
    }
    const { error: episodeError } = await supabase.from("episodes").insert(episodeRows);
    setBusy(false);
    if (episodeError) { setMessage(episodeError.message); return; }
    onUploaded({ ...mapDatabaseItem(created as DatabaseTitle), episodes: episodeRows.map((row, i) => ({ id: `${created.id}-${i}`, number: row.episode_number, title: row.title, assetUrl: row.asset_url, assetPath: row.asset_path })) });
  };

  return <div className="modal-backdrop" onMouseDown={(e) => e.target === e.currentTarget && onClose()}><div className="modal-card modal-wide"><button className="icon-button modal-close" onClick={onClose}><X /></button><p className="modal-kicker">Publish as {session.user.user_metadata?.pseudonym ?? "creator"}</p><h2 className="modal-title">Add a new title.</h2><p className="modal-copy">Your poster opens the title page. Upload comic pages in reading order or video files in episode order.</p><form onSubmit={handleUpload}><div className="form-grid">
    <div className="field"><label htmlFor="mediaType">Section</label><select id="mediaType" value={type} onChange={(e) => setType(e.target.value as MediaType)}><option value="comic">Comics</option><option value="video">Videos</option></select></div>
    <div className="field"><label htmlFor="category">Category</label><select id="category" name="category" required>{categories.map((item) => <option key={item}>{item}</option>)}</select></div>
    <div className="field full"><label htmlFor="title">Title</label><input id="title" name="title" required maxLength={90} /></div>
    <div className="field full"><label htmlFor="description">Simple description</label><textarea id="description" name="description" required value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Tell readers what the story is about without spoilers." /><span className="word-count">{words} / 100 words</span></div>
    <div className="field"><label htmlFor="poster">Poster image (JPG, PNG or WebP)</label><div className="file-drop"><input id="poster" name="poster" type="file" accept="image/jpeg,image/png,image/webp" required /></div></div>
    <div className="field"><label htmlFor="media">{type === "comic" ? "Comic pages" : "Video episodes"}</label><div className="file-drop"><input id="media" name="media" type="file" accept={type === "comic" ? "image/jpeg,image/png,image/webp" : "video/mp4,video/webm"} multiple required /></div></div>
  </div>{message && <p className="form-message">{message}</p>} {!isSupabaseConfigured && <p className="notice" style={{ marginTop: 16 }}>Preview mode is active. Browsing works now; accounts, comments and uploads activate after the Supabase setup steps are completed.</p>}<div className="form-actions"><button className="primary-button" disabled={busy || words > 100}>{busy ? "Uploading…" : `Publish ${type}`}</button><button className="ghost-button" type="button" onClick={onClose}>Cancel</button></div></form></div></div>;
}
