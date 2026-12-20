const PATHS = {
  home: "M4 11 12 4l8 7v9h-5.5v-6h-5v6H4z",
  article: "M5 4h14v16H5zM8.5 8.5h7M8.5 12h7M8.5 15.5h4",
  update: "M4 10v4h3l7 4.5v-13L7 10zM17.5 9.5a4 4 0 0 1 0 5",
  calendar: "M4.5 6h15v14h-15zM4.5 10.5h15M8.5 3.5V8M15.5 3.5V8",
  project: "M12 3.5 20 8v8l-8 4.5L4 16V8zM4 8l8 4.5L20 8M12 12.5v8",
  people: "M9 11.5a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7zM3 19.5c.4-3.300 2.800-5 6-5s5.600 1.700 6 5M15.500 4.900a3.500 3.500 0 0 1 0 6.200M17.500 14.900c2 .700 3.200 2.200 3.500 4.600",
  mail: "M4 5.500h16v13H4zM4 7l8 6 8-6",
  link: "M10 14a4 4 0 0 0 5.700 0l3-3A4 4 0 0 0 13 5.300l-1 1M14 10a4 4 0 0 0-5.700 0l-3 3A4 4 0 0 0 11 18.700l1-1",
  search: "M10.500 17a6.500 6.500 0 1 0 0-13 6.500 6.500 0 0 0 0 13zM15.500 15.500 20 20",
  sun: "M12 16a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM12 2.500v2M12 19.500v2M2.500 12h2M19.500 12h2M5.300 5.300l1.400 1.400M17.300 17.300l1.400 1.400M5.300 18.700l1.400-1.400M17.300 6.700l1.400-1.400",
  moon: "M19.500 14.500A8 8 0 0 1 9.500 4.500a8 8 0 1 0 10 10z",
  menu: "M4 7h16M4 12h16M4 17h16",
  close: "M6 6l12 12M18 6 6 18",
  external: "M9 5H5v14h14v-4M13 5h6v6M19 5l-8 8",
  refresh: "M19.500 11a7.500 7.500 0 0 0-13.600-3L4.500 9.500M4.500 5v4.500H9M4.500 13a7.500 7.500 0 0 0 13.600 3l1.400-1.500M19.500 19v-4.500H15",
  pin: "M12 21s7-6.200 7-11a7 7 0 0 0-14 0c0 4.800 7 11 7 11zM12 12.500a2.500 2.500 0 1 0 0-5 2.500 2.500 0 0 0 0 5z",
  clock: "M12 20.500a8.500 8.500 0 1 0 0-17 8.500 8.500 0 0 0 0 17zM12 7.500V12l3 2",
  check: "M5 12.500 10 17.500 19 7",
  download: "M12 4v11M7.500 11 12 15.500 16.500 11M5 20h14",
  image: "M4 5h16v14H4zM4 16l4.500-4.500 4 4 2.500-2.500 5 4.500M15 10a1 1 0 1 0 0-2 1 1 0 0 0 0 2z",
  tag: "M4 4h8l8.500 8.500-8 8L4 12zM8 9a1 1 0 1 0 0-2 1 1 0 0 0 0 2z",
  settings: "M4 8h9M17 8h3M4 16h3M11 16h9M15 10.500a2.500 2.500 0 1 0 0-5 2.500 2.500 0 0 0 0 5zM9 18.500a2.500 2.500 0 1 0 0-5 2.500 2.500 0 0 0 0 5z",
  log: "M8.500 6H20M8.500 12H20M8.500 18H20M4.500 6h.01M4.500 12h.01M4.500 18h.01",
  plus: "M12 5v14M5 12h14",
  key: "M15.500 13a4.500 4.500 0 1 0-4.300-3.200L4 17v3h3.500v-2.500H10V15l1.700-1.700a4.500 4.500 0 0 0 3.800-.300zM16 8.500h.01",
  alert: "M12 4 21 19.5H3zM12 10v4.500M12 17h.01",
  offline: "M3 4l18 16M8.500 15.500a5 5 0 0 1 6.300-.500M5.500 12a9.500 9.500 0 0 1 4-2.400M14 9.300a9.500 9.500 0 0 1 4.500 2.700M2.500 8.500a14 14 0 0 1 3.200-2.200M10 5.100a14 14 0 0 1 11.500 3.400M12 19h.01",
  back: "M19 12H5M11 6l-6 6 6 6",
  next: "M5 12h14M13 6l6 6-6 6",
  collapse: "M4 5h16v14H4zM9.500 5v14M16 9.500 13.500 12l2.500 2.500",
  edit: "M4.500 19.500l1-4.500L16 4.500l3.500 3.500L9 18.500zM13.500 7l3.500 3.500",
  exit: "M14 4H5v16h9M10 12h10M16.500 8.500 20 12l-3.500 3.500",
};
export type IconName = keyof typeof PATHS;

export function Icon({ name, className = "size-5" }: { name: IconName; className?: string }) {
  return (
    <svg
      aria-hidden
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.65"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={`shrink-0 ${className}`}
    >
      <path d={PATHS[name]} pathLength={1} />
    </svg>
  );
}

const BY_PATH: Record<string, IconName> = {
  "/": "home",
  "/blog": "article",
  "/updates": "update",
  "/events": "calendar",
  "/projects": "project",
  "/about": "people",
  "/contact": "mail",
  "/search": "search",
  "/admin": "home",
  "/admin/articles": "article",
  "/admin/updates": "update",
  "/admin/events": "calendar",
  "/admin/projects": "project",
  "/admin/members": "people",
  "/admin/inbox": "mail",
  "/admin/images": "image",
  "/admin/categories": "tag",
  "/admin/settings": "settings",
  "/admin/people": "key",
  "/admin/activity": "log",
};

export const iconFor = (href: string): IconName =>
  BY_PATH[href.split("?")[0]] ?? (href.startsWith("/") ? "link" : "external");
