import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import {
  INITIAL_DEMO_USERS,
  INITIAL_IMPACT_METRICS,
  INITIAL_PROGRAMS,
  INITIAL_PUBLICATIONS,
  INITIAL_VIDEOS,
  type BilingualText,
  type ContactInquiry,
  type ImpactMetric,
  type PortalRole,
  type ProgramItem,
  type PublicationItem,
  type UserAccount,
  type VideoItem,
} from '@/data/seedData';

const STORAGE_KEY = 'reform_prototype_state_v1';

interface PersistedState {
  publications: PublicationItem[];
  videos: VideoItem[];
  metrics: ImpactMetric[];
  programs: ProgramItem[];
  users: UserAccount[];
  inquiries: ContactInquiry[];
  currentUserId: string | null;
}

function loadState(): PersistedState {
  const fallback: PersistedState = {
    publications: INITIAL_PUBLICATIONS,
    videos: INITIAL_VIDEOS,
    metrics: INITIAL_IMPACT_METRICS,
    programs: INITIAL_PROGRAMS,
    users: INITIAL_DEMO_USERS,
    inquiries: [],
    currentUserId: null,
  };
  if (typeof window === 'undefined') return fallback;
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw) as Partial<PersistedState>;
    return {
      publications: parsed.publications?.length ? parsed.publications : INITIAL_PUBLICATIONS,
      videos: parsed.videos?.length ? parsed.videos : INITIAL_VIDEOS,
      metrics: parsed.metrics?.length ? parsed.metrics : INITIAL_IMPACT_METRICS,
      programs: parsed.programs?.length ? parsed.programs : INITIAL_PROGRAMS,
      users: parsed.users?.length ? parsed.users : INITIAL_DEMO_USERS,
      inquiries: Array.isArray(parsed.inquiries) ? parsed.inquiries : [],
      currentUserId: parsed.currentUserId ?? null,
    };
  } catch {
    return fallback;
  }
}

export function normalizeSearchText(input: string): string {
  return (input || '')
    .toLowerCase()
    .replace(/[\u064B-\u065F\u0670]/g, '')
    .replace(/[أإآ]/g, 'ا')
    .replace(/ة/g, 'ه')
    .replace(/ى/g, 'ي')
    .trim();
}

interface PlatformContextValue {
  publications: PublicationItem[];
  videos: VideoItem[];
  metrics: ImpactMetric[];
  programs: ProgramItem[];
  users: UserAccount[];
  inquiries: ContactInquiry[];
  currentUser: UserAccount | null;
  loginWithCredentials: (email: string, password: string) => { ok: boolean; error?: 'invalid' };
  loginAsDemoRole: (role: PortalRole) => void;
  registerTrialAccount: (input: {
    name: string;
    email: string;
    password: string;
    organization: string;
    role: PortalRole;
  }) => { ok: boolean; error?: 'exists' };
  logout: () => void;
  switchSessionRole: (role: PortalRole) => void;
  createPublication: (input: {
    category: PublicationItem['category'];
    title: BilingualText;
    excerpt: BilingualText;
    body: BilingualText;
    publishedAt?: string;
  }) => void;
  updatePublication: (
    id: string,
    patch: { title: BilingualText; excerpt: BilingualText; body: BilingualText; category: PublicationItem['category'] },
  ) => void;
  deletePublication: (id: string) => void;
  addVideo: (input: {
    category: VideoItem['category'];
    title: BilingualText;
    description: BilingualText;
    sourceType: VideoItem['sourceType'];
    embedUrl: string;
    duration: string;
  }) => void;
  deleteVideo: (id: string) => void;
  updateMetricValue: (id: string, value: number) => void;
  submitInquiry: (input: { name: string; email: string; subject: string; message: string }) => void;
  resetDemoData: () => void;
}

const PlatformContext = createContext<PlatformContextValue | null>(null);

export function PlatformProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<PersistedState>(() => loadState());

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // ignore quota issues
    }
  }, [state]);

  const currentUser = useMemo(
    () => state.users.find((u) => u.id === state.currentUserId) ?? null,
    [state.users, state.currentUserId],
  );

  const value = useMemo<PlatformContextValue>(
    () => ({
      publications: state.publications,
      videos: state.videos,
      metrics: state.metrics,
      programs: state.programs,
      users: state.users,
      inquiries: state.inquiries,
      currentUser,
      loginWithCredentials: (email, password) => {
        const cleanEmail = email.trim().toLowerCase();
        const found = state.users.find(
          (u) => u.email.toLowerCase() === cleanEmail && u.password === password,
        );
        if (!found) return { ok: false, error: 'invalid' };
        setState((prev) => ({ ...prev, currentUserId: found.id }));
        return { ok: true };
      },
      loginAsDemoRole: (role) => {
        const found = state.users.find((u) => u.role === role) ?? state.users[0];
        if (found) {
          setState((prev) => ({ ...prev, currentUserId: found.id }));
        }
      },
      registerTrialAccount: ({ name, email, password, organization, role }) => {
        const cleanEmail = email.trim().toLowerCase();
        if (state.users.some((u) => u.email.toLowerCase() === cleanEmail)) {
          return { ok: false, error: 'exists' };
        }
        const newUser: UserAccount = {
          id: `trial-${Date.now()}`,
          name: name.trim(),
          email: cleanEmail,
          password,
          organization: organization.trim() || 'REFORM Evaluation Reviewer',
          role,
          isTrial: true,
          createdAt: new Date().toISOString().slice(0, 10),
        };
        setState((prev) => ({
          ...prev,
          users: [newUser, ...prev.users],
          currentUserId: newUser.id,
        }));
        return { ok: true };
      },
      logout: () => setState((prev) => ({ ...prev, currentUserId: null })),
      switchSessionRole: (role) => {
        setState((prev) => {
          const cur = prev.users.find((u) => u.id === prev.currentUserId);
          if (!cur) return prev;
          return {
            ...prev,
            users: prev.users.map((u) => (u.id === cur.id ? { ...u, role } : u)),
          };
        });
      },
      createPublication: ({ category, title, excerpt, body, publishedAt }) => {
        const today = new Date().toISOString().slice(0, 10);
        const item: PublicationItem = {
          id: `pub-${Date.now()}`,
          category,
          title,
          excerpt,
          body,
          publishedAt: publishedAt || today,
          editCount: 0,
          author: currentUser?.name || 'Communications & Development Unit',
        };
        setState((prev) => ({ ...prev, publications: [item, ...prev.publications] }));
      },
      updatePublication: (id, patch) => {
        // STRICT RFQ REQUIREMENT: Retain original publishedAt date untouched when editing a published post!
        const today = new Date().toISOString().slice(0, 10);
        setState((prev) => ({
          ...prev,
          publications: prev.publications.map((p) =>
            p.id === id
              ? {
                  ...p,
                  category: patch.category,
                  title: patch.title,
                  excerpt: patch.excerpt,
                  body: patch.body,
                  publishedAt: p.publishedAt, // Explicitly preserved!
                  updatedAt: today,
                  editCount: p.editCount + 1,
                }
              : p,
          ),
        }));
      },
      deletePublication: (id) => {
        setState((prev) => ({
          ...prev,
          publications: prev.publications.filter((p) => p.id !== id),
        }));
      },
      addVideo: ({ category, title, description, sourceType, embedUrl, duration }) => {
        const item: VideoItem = {
          id: `vid-${Date.now()}`,
          category,
          title,
          description,
          sourceType,
          embedUrl,
          duration: duration || '02:30',
          publishedAt: new Date().toISOString().slice(0, 10),
        };
        setState((prev) => ({ ...prev, videos: [item, ...prev.videos] }));
      },
      deleteVideo: (id) => {
        setState((prev) => ({
          ...prev,
          videos: prev.videos.filter((v) => v.id !== id),
        }));
      },
      updateMetricValue: (id, nextVal) => {
        setState((prev) => ({
          ...prev,
          metrics: prev.metrics.map((m) => (m.id === id ? { ...m, value: Math.max(0, nextVal) } : m)),
        }));
      },
      submitInquiry: ({ name, email, subject, message }) => {
        const entry: ContactInquiry = {
          id: `inq-${Date.now()}`,
          name,
          email,
          subject,
          message,
          createdAt: new Date().toISOString().slice(0, 16).replace('T', ' '),
        };
        setState((prev) => ({ ...prev, inquiries: [entry, ...prev.inquiries] }));
      },
      resetDemoData: () => {
        setState({
          publications: INITIAL_PUBLICATIONS,
          videos: INITIAL_VIDEOS,
          metrics: INITIAL_IMPACT_METRICS,
          programs: INITIAL_PROGRAMS,
          users: INITIAL_DEMO_USERS,
          inquiries: [],
          currentUserId: state.currentUserId,
        });
      },
    }),
    [state, currentUser],
  );

  return <PlatformContext.Provider value={value}>{children}</PlatformContext.Provider>;
}

export function usePlatform(): PlatformContextValue {
  const ctx = useContext(PlatformContext);
  if (!ctx) {
    throw new Error('usePlatform must be used inside PlatformProvider');
  }
  return ctx;
}
