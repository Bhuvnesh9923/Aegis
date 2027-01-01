const base = {
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 1.75,
  strokeLinecap: 'round',
  strokeLinejoin: 'round',
  'aria-hidden': true,
}

export function BrandMark({ className = 'h-7 w-7' }) {
  return (
    <svg viewBox="0 0 28 28" className={className} aria-hidden="true">
      <rect x="3" y="3" width="22" height="22" rx="7" fill="#F1EEFA" />
      <path d="M14 6.5 21 14l-7 7.5L7 14l7-7.5Z" fill="#7C69C4" />
      <path d="m11.5 14 1.8 1.9 3.4-3.7" fill="none" stroke="#FFFFFF" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

export const IconGrid = ({ className = 'h-[18px] w-[18px]' }) => (
  <svg viewBox="0 0 24 24" className={className} {...base}>
    <rect x="3" y="3" width="7" height="7" rx="1.8" />
    <rect x="14" y="3" width="7" height="7" rx="1.8" />
    <rect x="3" y="14" width="7" height="7" rx="1.8" />
    <rect x="14" y="14" width="7" height="7" rx="1.8" />
  </svg>
)

export const IconFolder = ({ className = 'h-[18px] w-[18px]' }) => (
  <svg viewBox="0 0 24 24" className={className} {...base}>
    <path d="M3 7a2 2 0 0 1 2-2h4.2l2 2H19a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7Z" />
  </svg>
)

export const IconShield = ({ className = 'h-[18px] w-[18px]' }) => (
  <svg viewBox="0 0 24 24" className={className} {...base}>
    <path d="M12 3 5 6v5.5c0 4.6 3 8.4 7 9.5 4-1.1 7-4.9 7-9.5V6l-7-3Z" />
    <path d="m9.2 12.2 1.9 1.9 3.8-4" />
  </svg>
)

export const IconAlert = ({ className = 'h-[18px] w-[18px]' }) => (
  <svg viewBox="0 0 24 24" className={className} {...base}>
    <path d="M12 3.5 21 19.5H3L12 3.5Z" />
    <path d="M12 9.5v4" />
    <circle cx="12" cy="16.4" r="0.6" fill="currentColor" stroke="none" />
  </svg>
)

export const IconChat = ({ className = 'h-[18px] w-[18px]' }) => (
  <svg viewBox="0 0 24 24" className={className} {...base}>
    <path d="M5 6a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2h-6l-4 3.5V16H7a2 2 0 0 1-2-2V6Z" />
  </svg>
)

export const IconActivity = ({ className = 'h-[18px] w-[18px]' }) => (
  <svg viewBox="0 0 24 24" className={className} {...base}>
    <path d="M3 12h4l2.5-6 4.5 12 2.5-6H21" />
  </svg>
)

export const IconGlobe = ({ className = 'h-[18px] w-[18px]' }) => (
  <svg viewBox="0 0 24 24" className={className} {...base}>
    <circle cx="12" cy="12" r="9" />
    <path d="M3 12h18" />
    <path d="M12 3a14 14 0 0 1 0 18" />
    <path d="M12 3a14 14 0 0 0 0 18" />
  </svg>
)

export const IconSearch = ({ className = 'h-4 w-4' }) => (
  <svg viewBox="0 0 24 24" className={className} {...base}>
    <circle cx="11" cy="11" r="7" />
    <path d="m20 20-3.5-3.5" />
  </svg>
)

export const IconUpload = ({ className = 'h-5 w-5' }) => (
  <svg viewBox="0 0 24 24" className={className} {...base}>
    <path d="M12 16V4" />
    <path d="m7 9 5-5 5 5" />
    <path d="M4 16v2a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-2" />
  </svg>
)

export const IconDownload = ({ className = 'h-4 w-4' }) => (
  <svg viewBox="0 0 24 24" className={className} {...base}>
    <path d="M12 4v11" />
    <path d="m7.5 10.5 4.5 4.5 4.5-4.5" />
    <path d="M4 17v2a1.5 1.5 0 0 0 1.5 1.5h13A1.5 1.5 0 0 0 20 19v-2" />
  </svg>
)

export const IconPlus = ({ className = 'h-4 w-4' }) => (
  <svg viewBox="0 0 24 24" className={className} {...base}>
    <path d="M12 5v14M5 12h14" />
  </svg>
)

export const IconBell = ({ className = 'h-[18px] w-[18px]' }) => (
  <svg viewBox="0 0 24 24" className={className} {...base}>
    <path d="M18 8a6 6 0 0 0-12 0c0 6-2.5 7.5-2.5 7.5h17S18 14 18 8Z" />
    <path d="M10.2 19a2 2 0 0 0 3.6 0" />
  </svg>
)

export const IconHelp = ({ className = 'h-[18px] w-[18px]' }) => (
  <svg viewBox="0 0 24 24" className={className} {...base}>
    <circle cx="12" cy="12" r="9" />
    <path d="M9.6 9.5a2.4 2.4 0 1 1 3.7 2c-.9.5-1.3 1-1.3 2" />
    <circle cx="12" cy="16.8" r="0.6" fill="currentColor" stroke="none" />
  </svg>
)

export const IconMenu = ({ className = 'h-5 w-5' }) => (
  <svg viewBox="0 0 24 24" className={className} {...base}>
    <path d="M4 7h16M4 12h16M4 17h16" />
  </svg>
)

export const IconChevronRight = ({ className = 'h-4 w-4' }) => (
  <svg viewBox="0 0 24 24" className={className} {...base}>
    <path d="m9 6 6 6-6 6" />
  </svg>
)

export const IconChevronLeft = ({ className = 'h-4 w-4' }) => (
  <svg viewBox="0 0 24 24" className={className} {...base}>
    <path d="m15 6-6 6 6 6" />
  </svg>
)

export const IconCheckCircle = ({ className = 'h-[18px] w-[18px]' }) => (
  <svg viewBox="0 0 24 24" className={className} {...base}>
    <circle cx="12" cy="12" r="9" />
    <path d="m8.8 12.2 2.2 2.2 4.3-4.6" />
  </svg>
)

export const IconClock = ({ className = 'h-[18px] w-[18px]' }) => (
  <svg viewBox="0 0 24 24" className={className} {...base}>
    <circle cx="12" cy="12" r="9" />
    <path d="M12 7.5V12l3 2" />
  </svg>
)

export const IconList = ({ className = 'h-4 w-4' }) => (
  <svg viewBox="0 0 24 24" className={className} {...base}>
    <path d="M8 6h13M8 12h13M8 18h13" />
    <circle cx="4" cy="6" r="1" fill="currentColor" stroke="none" />
    <circle cx="4" cy="12" r="1" fill="currentColor" stroke="none" />
    <circle cx="4" cy="18" r="1" fill="currentColor" stroke="none" />
  </svg>
)

export const IconBoard = ({ className = 'h-4 w-4' }) => (
  <svg viewBox="0 0 24 24" className={className} {...base}>
    <rect x="3" y="4" width="5" height="16" rx="1.4" />
    <rect x="9.5" y="4" width="5" height="11" rx="1.4" />
    <rect x="16" y="4" width="5" height="14" rx="1.4" />
  </svg>
)

export const IconSend = ({ className = 'h-4 w-4' }) => (
  <svg viewBox="0 0 24 24" className={className} {...base}>
    <path d="m21 3-9.5 18-2.8-7.7L1 10.5 21 3Z" />
  </svg>
)
