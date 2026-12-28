import { Button } from "../ui/Button";
export function ChapterNavigation({ chapter, count, compact, hasPassageSelection, fullChapter, navigate }: {
  chapter: number;
  count: number;
  compact: boolean;
  hasPassageSelection: boolean;
  fullChapter: boolean;
  navigate: (chapter: number | null) => void;
}) {
  return (
    <nav aria-label="Scripture chapters" data-passage-selection={hasPassageSelection || undefined}>
      <Button
        type="button"
        disabled={chapter <= 1}
        onClick={() => navigate(chapter - 1)}
        aria-label="Previous chapter"
      >
        {compact ? "←" : "Previous chapter"}
      </Button>
      {hasPassageSelection &&
        (fullChapter ? (
          <Button onClick={() => navigate(null)}>
            Selected passage
          </Button>
        ) : (
          <Button onClick={() => navigate(chapter)}>
            Read full chapter
          </Button>
        ))}
      <Button
        type="button"
        disabled={chapter >= count}
        onClick={() => navigate(chapter + 1)}
        aria-label="Next chapter"
      >
        {compact ? "→" : "Next chapter"}
      </Button>
    </nav>
  );
}
