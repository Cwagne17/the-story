export type StoryScene = {
  id: string;
  title: string;
  period: string;
  summary: string;
  passage: string;
  placeIds: readonly string[];
  bounds: [[number, number], [number, number]];
};

export const NAHUM = {
  title: "Nahum",
  source: "https://www.britishmuseum.org/sites/default/files/2019-10/Babylon_Teachers_Resource.pdf",
  scenes: [
    {
      id: "nineveh",
      title: "The fall of Nineveh",
      period: "Late seventh century BC",
      summary: "Nahum announces judgment on Nineveh, the Assyrian capital, and recalls the defeat of Thebes in Egypt. Nineveh fell to a Babylonian and Median coalition in 612 BC.",
      passage: "Nahum 3:1–10",
      placeIds: ["a70fd5d", "a9674fc"],
      bounds: [[30.5, 24.8], [44.5, 37.1]],
    },
  ] satisfies StoryScene[],
};
