const paths = {
  bag: <><path d="M5.2 8h13.600l1 11.200a1.600 1.600 0 0 1-1.600 1.800H5.800a1.600 1.600 0 0 1-1.600-1.800z" /><path d="M8.500 10.500V7a3.500 3.500 0 0 1 7 0v3.500" /></>,
  plus: <path d="M12 5v14M5 12h14" />,
  minus: <path d="M5 12h14" />,
  close: <path d="m6 6 12 12M18 6 6 18" />,
  chevron: <path d="m9.500 5.500 6.500 6.500-6.500 6.500" />,
  check: <path d="m5 12.500 4.800 4.800L19 7.500" />,
  place: <><path d="M20.500 3.500 3.500 10.700l7.100 2.700 2.700 7.100z" /></>,
  wind: <><path d="M3 9h11.500a2.800 2.800 0 1 0-2.700-3.500" /><path d="M3 13.500h15.200a2.600 2.600 0 1 1-2.500 3.300" /><path d="M3 18h7.500" /></>,
  play: <path d="M8 5.500v13l10.500-6.500z" />,
  pause: <path d="M8.500 6v12M15.500 6v12" />,
  sun: <><circle cx="12" cy="12" r="4" /><path d="M12 3v2M12 19v2M3 12h2M19 12h2M5.600 5.600 7 7M17 17l1.400 1.400M18.400 5.600 17 7M7 17l-1.400 1.400" /></>,
  grid1: <path d="M5 5h14v14H5z" />,
  grid2: <path d="M4.500 5h6v14h-6zM13.500 5h6v14h-6z" />,
  grid3: <path d="M4 5h3.500v6H4zM10.250 5h3.500v6h-3.500zM16.500 5H20v6h-3.500zM4 14h3.500v5H4zM10.250 14h3.500v5h-3.500zM16.500 14H20v5h-3.500z" />,
  menu: <path d="M4 8.500h16M4 15.500h16" />,
}
export type IconName = keyof typeof paths
export const Icon = ({ name, size = 22 }: { name: IconName; size?: number }) => (
  <svg className="icon" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
    {paths[name]}
  </svg>
)
