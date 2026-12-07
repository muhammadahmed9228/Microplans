const paths = {
  signout: <><path d="M9 4H4v16h5M13 8l4 4-4 4M8 12h12" /></>,
  back: <path d="M15 18l-6-6 6-6" />,
  next: <path d="M9 18l6-6-6-6" />,
  download: <><path d="M12 3v12m-4-4 4 4 4-4" /><path d="M4 17v3h16v-3" /></>,
  delete: <><path d="M4 7h16M9 7V4h6v3m-9 0 1 13h10l1-13M10 11v5m4-5v5" /></>,
  open: <><path d="M4 6h7l2 2h7v11H4z" /><path d="M8 14h8m-3-3 3 3-3 3" /></>,
  all: <><rect x="4" y="4" width="7" height="7" rx="1" /><rect x="13" y="4" width="7" height="7" rx="1" /><rect x="4" y="13" width="7" height="7" rx="1" /><rect x="13" y="13" width="7" height="7" rx="1" /></>,
  draft: <><path d="M5 3h10l4 4v14H5zM14 3v5h5M8 12h8M8 16h6" /></>,
  finalized: <><circle cx="12" cy="12" r="9" /><path d="m8 12 3 3 5-6" /></>,
  search: <><circle cx="11" cy="11" r="7" /><path d="m16 16 4 4" /></>,
  filter: <><path d="M4 5h16l-6 7v6l-4 2v-8z" /></>,
};
export default function Icon({ name, className = "h-4 w-4" }) {
  return <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className={`shrink-0 ${className}`}>{paths[name]}</svg>;
}
