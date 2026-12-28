import { Button } from "../ui/Button";
export function AtlasMobileNav({ storiesEnabled, destination, explore, search, stories }: {
  storiesEnabled: boolean;
  destination: "explore" | "search" | "stories";
  explore: () => void;
  search: () => void;
  stories: () => void;
}) {
  const items = [
    { id: "explore", title: "Explore", action: explore, icon: "M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18Zm3.5 5.5-2 5-5 2 2-5 5-2Z" },
    { id: "search", title: "Search", action: search, icon: "M16 16l4 4M18 11a7 7 0 1 1-14 0 7 7 0 0 1 14 0Z" },
    { id: "stories", title: storiesEnabled ? "Stories" : "Timeline", action: stories, icon: "M12 6v14M3 5c3-1 6 0 9 1 3-1 6-2 9-1v13c-3-1-6 0-9 2-3-2-6-3-9-2V5Z" },
  ];

  return (
    <nav className="atlas-mobile-nav" aria-label="Atlas navigation">
      {items.map(({ id, title, action, icon }) => (
        <Button key={id} type="button" onClick={(event) => {
          if (id === "search") event.currentTarget.focus({ preventScroll: true });
          action();
        }} aria-current={destination === id ? "true" : undefined} aria-haspopup={id === "search" ? "dialog" : undefined}
          data-atlas-overlay>
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor"
            strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={icon} /></svg>
          {title}
        </Button>
      ))}
    </nav>
  );
}
