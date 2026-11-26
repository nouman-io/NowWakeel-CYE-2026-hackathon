const paths = {
  user: "M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2m12-14a4 4 0 1 1-8 0 4 4 0 0 1 8 0Z",
  dashboard: "M3 3h7v9H3zm11 0h7v5h-7zM3 16h7v5H3zm11-4h7v9h-7z",
  briefcase: "M3 7h18v13H3zM8 7V4h8v3M3 12h18m-11 0v2h4v-2",
  siren: "M3 19h18v3H3zm3 0v-7a6 6 0 1 1 12 0v7M12 2V0M4 6 2 4m18 2 2-2",
  calendar: "M3 5h18v16H3zM7 3v4m10-4v4M3 10h18m-14 4h2m3 0h2m3 0h1m-11 3h2m3 0h2",
  folder: "M3 19V5h6l3 3h8v3M3 19l4-8h15l-4 8Z",
  wallet: "M20 8V5H5a2 2 0 0 0-2 2v12h17v-4M3 8h17a2 2 0 0 1 2 2v5h-7a3 3 0 0 1 0-6h7m-6 3h.01",
  bell: "M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9m-8 12a2 2 0 0 0 4 0",
  support: "M3 14v-2a9 9 0 0 1 18 0v2M3 13h4v7H5a2 2 0 0 1-2-2zm18 0h-4v7h2a2 2 0 0 0 2-2z",
  settings: "M4 7h16M4 17h16M9 4v6m6 4v6",
  logout: "M10 4H4v16h6m-1-8h12m-4-4 4 4-4 4",
  chevron: "m9 6 6 6-6 6",
  external: "M7 17 17 7M7 7h10v10",
  arrow: "M4 12h15m-6-6 6 6-6 6",
  target: "M12 2v4m0 12v4M2 12h4m12 0h4m-4 0a6 6 0 1 1-12 0 6 6 0 0 1 12 0Zm-4 0a2 2 0 1 1-4 0 2 2 0 0 1 4 0Z",
  pin: "M20 10c0 6-8 12-8 12S4 16 4 10a8 8 0 1 1 16 0Zm-5 0a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z",
  search: "M16 16l5 5m-3-11a8 8 0 1 1-16 0 8 8 0 0 1 16 0Z",
  shield: "M12 22s8-4 8-11V5l-8-3-8 3v6c0 7 8 11 8 11Zm-3-10 2 2 4-4",
  clipboard: "M8 5H5v16h14V5h-3m-8-2h8v4H8zm0 8h8m-8 4h8m-8 3h5",
  menu: "M4 6h16M4 12h16M4 18h16",
  close: "m6 6 12 12M6 18 18 6",
};

export type WorkspaceIconName = keyof typeof paths;

export function WorkspaceIcon({ name, className }: { name: WorkspaceIconName; className?: string }) {
  return <svg aria-hidden="true" className={className} width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round">
    <path d={paths[name]} />
  </svg>;
}
