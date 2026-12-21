export function Mark(props) {
  return (
    <svg viewBox="0 0 32 32" aria-hidden="true" {...props}>
      <defs>
        <linearGradient id="pc-mark" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#f43f75" />
          <stop offset="1" stopColor="#a3184a" />
        </linearGradient>
      </defs>
      <rect width="32" height="32" rx="9" fill="url(#pc-mark)" />
      <path d="M10 11h8.5a5 5 0 0 1 0 10H14v4h-4z" fill="none" stroke="#fff" strokeWidth="2.4" strokeLinejoin="round" />
      <circle cx="23" cy="9" r="2.2" fill="#fecdd9" />
    </svg>
  );
}

const dockIcon = (d) =>
  function DockIcon() {
    return (
      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        {d}
      </svg>
    );
  };

export const HomeIcon = dockIcon(<path d="M4 10.5 12 4l8 6.5V19a1 1 0 0 1-1 1h-4.5v-5.5h-5V20H5a1 1 0 0 1-1-1z" />);
export const TagIcon = dockIcon(
  <>
    <path d="M3.5 12.6V4.5a1 1 0 0 1 1-1h8.1l8 8a1.4 1.4 0 0 1 0 2l-7.1 7.1a1.4 1.4 0 0 1-2 0z" />
    <circle cx="8.2" cy="8.2" r="1.4" />
  </>
);
export const StoreIcon = dockIcon(
  <>
    <path d="M4 9.5 5.5 4h13L20 9.5" />
    <path d="M4 9.5a2.7 2.7 0 0 0 5.3 0 2.7 2.7 0 0 0 5.4 0 2.7 2.7 0 0 0 5.3 0" />
    <path d="M5.5 12.5V20h13v-7.5M10 20v-4.5h4V20" />
  </>
);
export const BookIcon = dockIcon(
  <>
    <path d="M5 4.5h10a3 3 0 0 1 3 3V20H8a3 3 0 0 1-3-3z" />
    <path d="M5 17a3 3 0 0 1 3-3h10M9 8.5h5" />
  </>
);

// Small 16px line icons used by the vendor list filters
const PATHS = {
  truck: <><path d="M1.5 4.5h8v6.5h-8z" /><path d="M9.5 7h3l2 2.2V11h-5" /><circle cx="4.5" cy="12" r="1.3" /><circle cx="11.5" cy="12" r="1.3" /></>,
  globe: <><circle cx="8" cy="8" r="6.2" /><path d="M1.8 8h12.4M8 1.8c1.8 1.9 2.6 3.9 2.6 6.2S9.8 12.3 8 14.2C6.2 12.3 5.4 10.3 5.4 8S6.2 3.7 8 1.8z" /></>,
  sort: <><path d="M5 2.5v11M2.5 5 5 2.5 7.5 5M11 13.5v-11M8.5 11l2.5 2.5 2.5-2.5" /></>,
  list: <><path d="M5.5 4h8M5.5 8h8M5.5 12h8" /><circle cx="2.5" cy="4" r=".6" /><circle cx="2.5" cy="8" r=".6" /><circle cx="2.5" cy="12" r=".6" /></>,
  grid: <><rect x="2" y="2" width="5" height="5" rx="1.2" /><rect x="9" y="2" width="5" height="5" rx="1.2" /><rect x="2" y="9" width="5" height="5" rx="1.2" /><rect x="9" y="9" width="5" height="5" rx="1.2" /></>,
  tag: <><path d="M2 8.4V2.8a.8.8 0 0 1 .8-.8h5.6l5.6 5.6a1 1 0 0 1 0 1.4l-4.6 4.6a1 1 0 0 1-1.4 0z" /><circle cx="5.3" cy="5.3" r="1" /></>,
  flask: <><path d="M6 1.8h4M6.6 1.8v4.4L2.9 12.6a1 1 0 0 0 .9 1.6h8.4a1 1 0 0 0 .9-1.6L9.4 6.2V1.8" /><path d="M4.6 10h6.8" /></>,
  box: <><path d="M8 1.8 14 5v6L8 14.2 2 11V5z" /><path d="M2 5l6 3.2L14 5M8 8.2v6" /></>,
  wallet: <><path d="M2 4.5h11a1 1 0 0 1 1 1v7a1 1 0 0 1-1 1H3a1 1 0 0 1-1-1z" /><path d="M2 4.5 10.5 2l.8 2.5" /><path d="M10.5 9h3.5" /></>,
  star: <path d="m8 1.8 1.9 3.9 4.3.6-3.1 3 .7 4.3L8 11.6l-3.8 2 .7-4.3-3.1-3 4.3-.6z" />,
  award: <><circle cx="8" cy="6" r="4" /><path d="m5.5 9.2-1 5 3.5-1.7 3.5 1.7-1-5" /></>,
  percent: <><path d="m3 13 10-10" /><circle cx="4.3" cy="4.3" r="1.6" /><circle cx="11.7" cy="11.7" r="1.6" /></>,
  copy: <><rect x="5.5" y="5.5" width="8" height="8" rx="1.6" /><path d="M10.5 5.5V3.6a1.1 1.1 0 0 0-1.1-1.1H3.6a1.1 1.1 0 0 0-1.1 1.1v5.8a1.1 1.1 0 0 0 1.1 1.1h1.9" /></>,
  chevron: <path d="m4 6 4 4 4-4" />,
  syringe: <><path d="m10.5 2 3.5 3.5M12.2 3.8 6 10l-2.5.5L4 8l6.2-6.2" /><path d="M7.5 5.5l1 1M6 7l1 1M3.5 10.5 2 14" /></>,
  pill: <><rect x="1.8" y="5.2" width="12.4" height="5.6" rx="2.8" transform="rotate(-35 8 8)" /><path d="m6.2 5.4 3.6 5.2" /></>,
  nose: <><path d="M8 2.5c-.6 3-2.6 5.6-3.6 7.4-.7 1.3.2 2.8 1.7 2.8.8 0 1.3-.4 1.9-.4s1.1.4 1.9.4c1.5 0 2.4-1.5 1.7-2.8" /></>,
  drop: <path d="M8 2.2s4.2 4.5 4.2 7.6A4.2 4.2 0 0 1 3.8 9.8C3.8 6.7 8 2.2 8 2.2z" />,
  vial: <><path d="M5.8 1.8h4.4M6.5 1.8v2h3v-2M5.5 3.8h5v9.2a1.2 1.2 0 0 1-1.2 1.2H6.7A1.2 1.2 0 0 1 5.5 13z" /><path d="M5.5 8h5" /></>,
  spray: <><rect x="4.5" y="6" width="6" height="8.2" rx="1.4" /><path d="M6 6V4h3v2M7.5 4V2.2h2.3M12 3.2h1.5M12 5h1.8M12 1.6h1.2" /></>,
  arrowRight: <path d="M3 8h10M9 4l4 4-4 4" />,
};

export function Ico({ name, size = 16 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {PATHS[name]}
    </svg>
  );
}

// Simple, lightweight flags (emoji flags don't render on Windows)
const FLAG_CODES = { 'united states': 'US', usa: 'US', us: 'US', 'united kingdom': 'GB', uk: 'GB', 'great britain': 'GB', canada: 'CA', australia: 'AU', germany: 'DE', france: 'FR', mexico: 'MX', 'puerto rico': 'PR', 'european union': 'EU', eu: 'EU' };
export const countryCode = (name = '') => FLAG_CODES[name.trim().toLowerCase()] || name.trim().slice(0, 2).toUpperCase();

export function Flag({ country, size = 18 }) {
  const code = countryCode(country);
  const w = size;
  const h = Math.round(size * 0.7);
  const body = {
    US: (
      <>
        <rect width="20" height="14" fill="#fff" />
        {[0, 1, 2, 3, 4, 5, 6].map((i) => <rect key={i} y={i * 2.154} width="20" height="1.077" fill="#c8102e" />)}
        <rect width="9" height="7.5" fill="#0a3161" />
      </>
    ),
    GB: (
      <>
        <rect width="20" height="14" fill="#012169" />
        <path d="M0 0l20 14M20 0 0 14" stroke="#fff" strokeWidth="2.6" />
        <path d="M0 0l20 14M20 0 0 14" stroke="#c8102e" strokeWidth="1.1" />
        <path d="M10 0v14M0 7h20" stroke="#fff" strokeWidth="4" />
        <path d="M10 0v14M0 7h20" stroke="#c8102e" strokeWidth="2.2" />
      </>
    ),
    CA: (
      <>
        <rect width="20" height="14" fill="#fff" />
        <rect width="5" height="14" fill="#d52b1e" />
        <rect x="15" width="5" height="14" fill="#d52b1e" />
        <path d="M10 3.2 11 5l1.4-.5-.5 2.4 1.3-.7.3 1-1.5 1.6.2 1H10.4V12h-.8V9.8H7.8l.2-1L6.5 7.2l.3-1 1.3.7-.5-2.4L9 5z" fill="#d52b1e" />
      </>
    ),
    AU: (
      <>
        <rect width="20" height="14" fill="#012169" />
        <circle cx="14.5" cy="9" r="1" fill="#fff" />
        <circle cx="16.5" cy="5" r=".8" fill="#fff" />
        <circle cx="5" cy="10.5" r="1.3" fill="#fff" />
        <path d="M0 0h9v7H0z" fill="#012169" />
        <path d="M0 0l9 7M9 0 0 7" stroke="#fff" strokeWidth="1.4" />
        <path d="M4.5 0v7M0 3.5h9" stroke="#fff" strokeWidth="2" />
        <path d="M4.5 0v7M0 3.5h9" stroke="#c8102e" strokeWidth="1" />
      </>
    ),
    DE: (
      <>
        <rect width="20" height="4.67" fill="#000" />
        <rect y="4.67" width="20" height="4.67" fill="#dd0000" />
        <rect y="9.33" width="20" height="4.67" fill="#ffce00" />
      </>
    ),
    FR: (
      <>
        <rect width="6.67" height="14" fill="#002395" />
        <rect x="6.67" width="6.67" height="14" fill="#fff" />
        <rect x="13.33" width="6.67" height="14" fill="#ed2939" />
      </>
    ),
    MX: (
      <>
        <rect width="6.67" height="14" fill="#006847" />
        <rect x="6.67" width="6.67" height="14" fill="#fff" />
        <rect x="13.33" width="6.67" height="14" fill="#ce1126" />
        <circle cx="10" cy="7" r="1.6" fill="#8c5a2b" />
      </>
    ),
    PR: (
      <>
        {[0, 1, 2, 3, 4].map((i) => <rect key={i} y={i * 2.8} width="20" height="2.8" fill={i % 2 ? '#fff' : '#ed0000'} />)}
        <path d="M0 0l9 7-9 7z" fill="#0050f0" />
        <path d="M3 5.6l.47 1.45h1.52l-1.23.9.47 1.45L3 8.5l-1.23.9.47-1.45-1.23-.9h1.52z" fill="#fff" />
      </>
    ),
  }[code];
  if (!body) return <span className="flag flag-text" aria-hidden="true">{code}</span>;
  return (
    <svg className="flag" width={w} height={h} viewBox="0 0 20 14" aria-hidden="true">
      <clipPath id={`fl-${code}`}><rect width="20" height="14" rx="2" /></clipPath>
      <g clipPath={`url(#fl-${code})`}>{body}</g>
    </svg>
  );
}

export function SearchIcon({ size = 15 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 16 16" fill="none" aria-hidden="true">
      <circle cx="7" cy="7" r="5.25" stroke="currentColor" strokeWidth="1.5" />
      <path d="m11 11 3.5 3.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
    </svg>
  );
}

export function Check({ size = 12 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 12 12" fill="none" aria-hidden="true">
      <path d="m2.5 6.2 2.3 2.3 4.7-5" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function External({ size = 12 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 12 12" fill="none" aria-hidden="true">
      <path d="M4.5 2.5h5v5M9.5 2.5 3 9" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
