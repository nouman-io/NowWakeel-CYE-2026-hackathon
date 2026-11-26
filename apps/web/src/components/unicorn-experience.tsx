"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { usePathname, useRouter } from "next/navigation";

import { workspaceNav, workspaceRole } from "./workspace/navigation";

type PaletteItem = {
  id: string;
  label: string;
  category: "Navigate" | "Practice Areas" | "Urgent & Intake" | "Account";
  hint: string;
  href: string;
  keywords?: string;
};

const PALETTE_ITEMS: readonly PaletteItem[] = [
  { id: "home", label: "Home", category: "Navigate", hint: "Overview", href: "/", keywords: "start landing" },
  { id: "lawyers", label: "Find a Lawyer", category: "Navigate", hint: "Verified directory", href: "/lawyers", keywords: "advocate counsel search" },
  { id: "areas", label: "Practice Areas", category: "Navigate", hint: "Legal catalog", href: "/practice-areas", keywords: "taxonomy categories" },
  { id: "how", label: "How WakeelNow Works", category: "Navigate", hint: "3-step process", href: "/how-it-works", keywords: "guide process" },
  { id: "fees", label: "Legal Services & Fees", category: "Navigate", hint: "Transparent pricing", href: "/fees", keywords: "cost pricing pkr" },
  { id: "verify", label: "Verification Standards", category: "Navigate", hint: "Bar Council checks", href: "/verification", keywords: "trust credentials" },
  { id: "about", label: "About WakeelNow", category: "Navigate", hint: "Platform mission", href: "/about" },
  { id: "help", label: "Help Center", category: "Navigate", hint: "FAQs & support", href: "/help", keywords: "faq" },
  { id: "contact", label: "Contact", category: "Navigate", hint: "Reach our team", href: "/contact" },
  { id: "area-family", label: "Family Law", category: "Practice Areas", hint: "Divorce, custody, maintenance", href: "/practice-areas?q=Family%20Law" },
  { id: "area-property", label: "Property & Real Estate", category: "Practice Areas", hint: "Tenancy, title, disputes", href: "/practice-areas?q=Property" },
  { id: "area-corporate", label: "Corporate Law", category: "Practice Areas", hint: "Contracts, compliance, filings", href: "/practice-areas?q=Corporate%20Law" },
  { id: "area-civil", label: "Civil Litigation", category: "Practice Areas", hint: "Suits, injunctions, recovery", href: "/practice-areas?q=Civil%20Litigation" },
  { id: "urgent", label: "Urgent Legal Help", category: "Urgent & Intake", hint: "Priority dispatch", href: "/urgent-help", keywords: "emergency arrest police" },
  { id: "intake", label: "Describe Your Situation", category: "Urgent & Intake", hint: "Planned legal request", href: "/client/non-emergency/start", keywords: "brief request" },
  { id: "signin", label: "Sign In", category: "Account", hint: "Access your portal", href: "/auth/login", keywords: "login" },
  { id: "signup", label: "Create Account", category: "Account", hint: "Client or lawyer", href: "/auth/signup", keywords: "register" },
  { id: "lawyer-signup", label: "Join as an Advocate", category: "Account", hint: "Lawyer onboarding", href: "/auth/signup/lawyer", keywords: "advocate bar" },
];

export function CommandPaletteTrigger() {
  return (
    <button
      type="button"
      className="cmd-trigger"
      onClick={() => window.dispatchEvent(new CustomEvent("wakeel:open-palette"))}
      aria-label="Open quick navigation (Ctrl+K or Command+K)"
    >
      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" aria-hidden="true">
        <circle cx="11" cy="11" r="7" />
        <path d="m20 20-3.5-3.5" strokeLinecap="round" />
      </svg>
      <span>Quick jump</span>
      <kbd>⌘K</kbd>
    </button>
  );
}

export function UnicornExperience() {
  const router = useRouter();
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [activeIndex, setActiveIndex] = useState(0);
  const [showTop, setShowTop] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const role = workspaceRole(pathname);
    const links = role ? workspaceNav[role].flatMap(group => group.links) : null;
    const items: readonly PaletteItem[] = links ? links.map(({ href, label }) => ({
      id: href, href, label, category: "Navigate", hint: "Workspace",
    })) : PALETTE_ITEMS;
    if (!q) return items;
    return items.filter((item) =>
      `${item.label} ${item.category} ${item.hint} ${item.keywords ?? ""}`.toLowerCase().includes(q),
    );
  }, [pathname, query]);

  // Global keyboard shortcut (Cmd/Ctrl+K) and custom open event
  useEffect(() => {
    function openFresh() {
      setQuery("");
      setActiveIndex(0);
      setOpen(true);
    }
    function onKeyDown(e: KeyboardEvent) {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setOpen((prev) => {
          if (!prev) {
            setQuery("");
            setActiveIndex(0);
          }
          return !prev;
        });
      } else if (e.key === "Escape") {
        setOpen(false);
      }
    }
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("wakeel:open-palette", openFresh);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("wakeel:open-palette", openFresh);
    };
  }, []);

  useEffect(() => {
    if (open) {
      const id = window.setTimeout(() => inputRef.current?.focus(), 20);
      return () => window.clearTimeout(id);
    }
  }, [open]);

  // Scroll progress bar + sticky header elevation + back-to-top
  useEffect(() => {
    function updateScroll() {
      const doc = document.documentElement;
      const scrollTop = window.scrollY;
      const maxScroll = Math.max(1, doc.scrollHeight - window.innerHeight);
      const pct = Math.min(100, Math.max(0, (scrollTop / maxScroll) * 100));
      doc.style.setProperty("--wakeel-scroll", `${pct.toFixed(2)}%`);
      doc.dataset.scrolled = scrollTop > 18 ? "true" : "false";
      setShowTop(scrollTop > 520);
    }
    updateScroll();
    window.addEventListener("scroll", updateScroll, { passive: true });
    return () => window.removeEventListener("scroll", updateScroll);
  }, [pathname]);

  // Scroll reveal observer for [data-reveal] elements
  useEffect(() => {
    const els = Array.from(document.querySelectorAll<HTMLElement>("[data-reveal]"));
    if (!els.length) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches || !("IntersectionObserver" in window)) {
      els.forEach((el) => { el.dataset.revealed = "true"; });
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            (entry.target as HTMLElement).dataset.revealed = "true";
            observer.unobserve(entry.target);
          }
        }
      },
      { threshold: 0.08, rootMargin: "0px 0px -30px 0px" },
    );
    els.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, [pathname]);

  // Subtle cursor-tracking spotlight for [data-spotlight]
  useEffect(() => {
    function onPointerMove(e: PointerEvent) {
      const target = (e.target as HTMLElement | null)?.closest<HTMLElement>("[data-spotlight]");
      if (!target) return;
      const rect = target.getBoundingClientRect();
      target.style.setProperty("--mx", `${((e.clientX - rect.left) / rect.width) * 100}%`);
      target.style.setProperty("--my", `${((e.clientY - rect.top) / rect.height) * 100}%`);
    }
    window.addEventListener("pointermove", onPointerMove, { passive: true });
    return () => window.removeEventListener("pointermove", onPointerMove);
  }, []);

  function navigateTo(href: string) {
    setOpen(false);
    router.push(href);
  }

  function onInputKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
    if (!filtered.length) return;
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActiveIndex((prev) => (prev + 1) % filtered.length);
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActiveIndex((prev) => (prev - 1 + filtered.length) % filtered.length);
    } else if (e.key === "Enter") {
      e.preventDefault();
      const chosen = filtered[Math.min(activeIndex, filtered.length - 1)];
      if (chosen) navigateTo(chosen.href);
    }
  }

  return (
    <>
      <div className="wakeel-scroll-track" aria-hidden="true">
        <div className="wakeel-scroll-fill" />
      </div>

      {showTop && (
        <button
          type="button"
          className="wakeel-back-top"
          aria-label="Back to top"
          onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
        >
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" aria-hidden="true">
            <path d="M12 19V5M5 12l7-7 7 7" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </button>
      )}

      {open && (
        <div
          className="cmd-backdrop"
          role="dialog"
          aria-modal="true"
          aria-label="Quick navigation command palette"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) setOpen(false);
          }}
        >
          <div className="cmd-dialog">
            <div className="cmd-search-row">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                <circle cx="11" cy="11" r="7" />
                <path d="m20 20-3.5-3.5" strokeLinecap="round" />
              </svg>
              <input
                ref={inputRef}
                type="search"
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value);
                  setActiveIndex(0);
                }}
                onKeyDown={onInputKeyDown}
                placeholder="Jump to a page, practice area, or action…"
                aria-label="Search commands and pages"
              />
              <button type="button" className="cmd-esc" onClick={() => setOpen(false)}>Esc</button>
            </div>
            <ul className="cmd-list" role="listbox">
              {filtered.length === 0 ? (
                <li className="cmd-empty">No matching destinations. Try a different search.</li>
              ) : (
                filtered.map((item, idx) => {
                  const isActive = idx === Math.min(activeIndex, filtered.length - 1);
                  return (
                    <li key={item.id} role="option" aria-selected={isActive}>
                      <button
                        type="button"
                        className={`cmd-item ${isActive ? "cmd-item-active" : ""}`}
                        onMouseEnter={() => setActiveIndex(idx)}
                        onClick={() => navigateTo(item.href)}
                      >
                        <span className="cmd-item-main">
                          <span className="cmd-badge">{item.category}</span>
                          <strong>{item.label}</strong>
                        </span>
                        <span className="cmd-hint">{item.hint}</span>
                      </button>
                    </li>
                  );
                })
              )}
            </ul>
            <div className="cmd-footer">
              <span><kbd>↑</kbd> <kbd>↓</kbd> navigate</span>
              <span><kbd>↵</kbd> open</span>
              <span><kbd>Esc</kbd> close</span>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
