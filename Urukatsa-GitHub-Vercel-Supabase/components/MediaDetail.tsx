"use client";

/* eslint-disable @next/next/no-img-element -- title media can come from creator-controlled Supabase URLs */

import { useEffect, useMemo, useState } from "react";
import type { Session } from "@supabase/supabase-js";
import Link from "next/link";
import { ArrowLeft, ChevronLeft, ChevronRight, MessageCircle, Play, Settings, Trash2 } from "lucide-react";
import { adminEmail, supabase } from "../lib/supabase";
import { getSampleItem, type MediaItem, type MediaType } from "../lib/content";

const sampleComments = [
  { id: "sample-comment-1", pseudonym: "AMANI", body: "The atmosphere is incredible. That last panel completely changed how I understood the opening.", created_at: "Today" },
  { id: "sample-comment-2", pseudonym: "KIVU", body: "I came for the artwork and stayed for the questions this story asks.", created_at: "Yesterday" },
];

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

type DatabaseEpisode = {
  id: string;
  episode_number: number;
  title: string;
  asset_url?: string;
  asset_path?: string;
  thumbnail_url?: string;
  duration?: string;
};

type CommentRecord = { id: string; pseudonym: string; body: string; created_at: string };

function mapTitle(row: DatabaseTitle, episodes: DatabaseEpisode[]): MediaItem {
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
    views: row.media_type === "comic" ? "Independent comic" : "Independent series",
    episodes: episodes.map((episode) => ({
      id: episode.id,
      number: episode.episode_number,
      title: episode.title,
      assetUrl: episode.asset_url,
      assetPath: episode.asset_path,
      thumbnailUrl: episode.thumbnail_url,
      duration: episode.duration,
    })),
  };
}

export default function MediaDetail({ slug, expectedType }: { slug: string; expectedType: MediaType }) {
  const sample = getSampleItem(slug);
  const [item, setItem] = useState<MediaItem | undefined>(sample);
  const [session, setSession] = useState<Session | null>(null);
  const [selected, setSelected] = useState(0);
  const [comments, setComments] = useState<CommentRecord[]>(sample ? sampleComments : []);
  const [comment, setComment] = useState("");
  const [message, setMessage] = useState("");
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [loading, setLoading] = useState(Boolean(!sample && supabase));

  useEffect(() => {
    const client = supabase;
    if (!client) return;
    client.auth.getSession().then(({ data }) => setSession(data.session));
    const { data: listener } = client.auth.onAuthStateChange((_event, next) => setSession(next));
    if (!sample) {
      client.from("titles").select("*").eq("slug", slug).eq("media_type", expectedType).single().then(async ({ data, error }) => {
        if (error || !data) { setMessage("This title could not be found."); setLoading(false); return; }
        const { data: episodeData } = await client.from("episodes").select("*").eq("title_id", data.id).order("episode_number");
        setItem(mapTitle(data as DatabaseTitle, (episodeData ?? []) as DatabaseEpisode[]));
        const { data: commentData } = await client.from("comments").select("*").eq("title_id", data.id).order("created_at", { ascending: false });
        if (commentData) setComments(commentData as CommentRecord[]);
        setLoading(false);
      });
    }
    return () => listener.subscription.unsubscribe();
  }, [slug, expectedType, sample]);

  const activeEpisode = item?.episodes[selected];
  const canDelete = Boolean(item?.uploaderId && session && (item.uploaderId === session.user.id || session.user.email?.toLowerCase() === adminEmail.toLowerCase()));

  const postComment = async (event: React.FormEvent) => {
    event.preventDefault(); setMessage("");
    if (!session) { setMessage("Log in from the home page before joining the conversation."); return; }
    if (!item?.uploaderId || !supabase) { setMessage("Comments on the sample stories are shown as a design preview. Connect Supabase to post real comments."); return; }
    const body = comment.trim(); if (!body) return;
    const row = { title_id: item.id, user_id: session.user.id, pseudonym: session.user.user_metadata?.pseudonym ?? "MEMBER", body };
    const { data, error } = await supabase.from("comments").insert(row).select().single();
    if (error) setMessage(error.message); else if (data) { setComments((current) => [data, ...current]); setComment(""); }
  };

  const deleteTitle = async () => {
    if (!item || !canDelete || !supabase) return;
    if (!window.confirm(`Delete “${item.title}”? This cannot be undone.`)) return;
    const mediaPaths = item.episodes.map((episode) => episode.assetPath).filter(Boolean) as string[];
    if (mediaPaths.length) await supabase.storage.from("media").remove(mediaPaths);
    if (item.posterPath) await supabase.storage.from("posters").remove([item.posterPath]);
    const { error } = await supabase.from("titles").delete().eq("id", item.id);
    if (error) setMessage(error.message); else window.location.href = "/";
  };

  const formatDate = (value: string) => {
    if (value === "Today" || value === "Yesterday") return value;
    return new Intl.DateTimeFormat("en", { dateStyle: "medium" }).format(new Date(value));
  };

  if (loading) return <div className="detail-page"><SiteHeader settingsOpen={settingsOpen} setSettingsOpen={setSettingsOpen} session={session} /><div className="empty-state" style={{ margin: 40 }}>Loading title…</div></div>;
  if (!item) return <div className="detail-page"><SiteHeader settingsOpen={settingsOpen} setSettingsOpen={setSettingsOpen} session={session} /><div className="empty-state" style={{ margin: 40 }}>{message || "Title not found."}<br /><Link href="/">Return to Urukatsa</Link></div></div>;

  return <div className="detail-page">
    <SiteHeader settingsOpen={settingsOpen} setSettingsOpen={setSettingsOpen} session={session} />
    <Link className="detail-back" href="/"><ArrowLeft size={17} /> Back to discover</Link>
    <main>
      <section className="detail-hero">
        <div className="detail-poster"><img src={item.poster} alt={`${item.title} poster`} /></div>
        <div className="detail-info">
          <span className="detail-type">{item.type} · {item.category}</span>
          <h1 className="detail-title">{item.title}</h1>
          <p className="detail-description">{item.description}</p>
          <div className="detail-meta"><span>By {item.pseudonym}</span><span>{item.year}</span><span>{item.views}</span><span>{item.episodes.length} {item.type === "comic" ? "pages / chapters" : "episodes"}</span></div>
          <div className="form-actions"><button className="primary-button" onClick={() => document.getElementById("episodes")?.scrollIntoView({ behavior: "smooth" })}>{item.type === "comic" ? "Start reading" : "Start watching"} <Play size={16} fill="currentColor" /></button>{canDelete && <button className="ghost-button" onClick={deleteTitle}><Trash2 size={16} /> Delete title</button>}</div>
        </div>
      </section>

      <section className="episode-section" id="episodes">
        <h2 className="subheading">{item.type === "comic" ? "Read the story" : "Watch episodes"}</h2>
        {activeEpisode && <div className="viewer">
          {activeEpisode.assetUrl ? item.type === "video" ? <video src={activeEpisode.assetUrl} controls playsInline /> : <div className="comic-frame"><img src={activeEpisode.assetUrl} alt={`${item.title} — ${activeEpisode.title}`} /></div> : <div className="comic-frame" style={{ backgroundImage: `linear-gradient(rgba(16,16,15,.36), rgba(16,16,15,.86)), url(${item.poster})`, backgroundSize: "cover", backgroundPosition: "center" }}><div className="notice">Sample story preview · Upload real episodes through a creator account.</div></div>}
          <div className="viewer-controls"><button className="ghost-button" disabled={selected === 0} onClick={() => setSelected((value) => Math.max(0, value - 1))}><ChevronLeft size={16} /> Previous</button><strong>{activeEpisode.title}</strong><button className="ghost-button" disabled={selected === item.episodes.length - 1} onClick={() => setSelected((value) => Math.min(item.episodes.length - 1, value + 1))}>Next <ChevronRight size={16} /></button></div>
        </div>}
        <div className="episode-list">{item.episodes.map((episode, index) => <button className="episode-row" key={episode.id} onClick={() => { setSelected(index); document.getElementById("episodes")?.scrollIntoView({ behavior: "smooth" }); }}><span className="episode-number">{String(episode.number).padStart(2, "0")}</span><span>{episode.title}{episode.duration ? ` · ${episode.duration}` : ""}</span><Play size={18} /></button>)}</div>
      </section>

      <section className="comments-section">
        <h2 className="subheading"><MessageCircle size={30} /> Conversation</h2>
        <form className="comment-form" onSubmit={postComment}><input value={comment} onChange={(event) => setComment(event.target.value)} maxLength={1000} placeholder="Share a thoughtful comment…" aria-label="Comment" /><button className="primary-button">Post comment</button></form>
        {message && <p className="notice" style={{ maxWidth: 820, marginBottom: 20 }}>{message}</p>}
        <div className="comment-list">{comments.map((entry) => <article className="comment" key={entry.id}><div className="comment-head"><span>{entry.pseudonym}</span><time>{formatDate(entry.created_at)}</time></div><p>{entry.body}</p></article>)}{!comments.length && <p>No comments yet. Start the conversation.</p>}</div>
      </section>
    </main>
  </div>;
}

function SiteHeader({ settingsOpen, setSettingsOpen, session }: { settingsOpen: boolean; setSettingsOpen: (value: boolean) => void; session: Session | null }) {
  const [languagesOpen, setLanguagesOpen] = useState(false);
  const currentLanguage = useMemo(() => typeof window === "undefined" ? "en" : window.localStorage.getItem("urukatsa-language") ?? "en", []);
  const chooseLanguage = (code: string) => { window.localStorage.setItem("urukatsa-language", code); setLanguagesOpen(false); setSettingsOpen(false); };
  return <header className="topbar" style={{ gridTemplateColumns: "1fr auto" }}><Link className="brand" href="/"><span className="brand-stamp">U</span><span>URUKATSA</span></Link><div className="settings-wrap"><button className="icon-button" aria-label="Settings" aria-expanded={settingsOpen} onClick={() => setSettingsOpen(!settingsOpen)}><Settings size={21} /></button>{settingsOpen && <div className="settings-menu"><Link className="settings-link" href="/">{session ? session.user.user_metadata?.pseudonym ?? "My account" : "Log in"}<span>→</span></Link><button onClick={() => setLanguagesOpen(!languagesOpen)}>Languages <span>⌄</span></button>{languagesOpen && <div className="language-list">{[["en","English"],["fr","Français"],["sw","Kiswahili"],["rw","Kinyarwanda"]].map(([code, label]) => <button key={code} className={currentLanguage === code ? "active" : ""} onClick={() => chooseLanguage(code)}>{label}</button>)}</div>}</div>}</div></header>;
}
