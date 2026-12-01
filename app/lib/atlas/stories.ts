import { GOSPELS, PAUL } from "./newTestamentStories";
import { STORY_HIDDEN_LAYERS } from "./constants";
import type { AtlasMapScene } from "./types";

export type StoryScene = {
  id: string;
  title: string;
  label: string;
  summary: string;
  passage: string;
  relatedPassages?: readonly string[];
  map: AtlasMapScene;
  regionNotes?: Readonly<Record<string, string>>;
};

export type AtlasStory = {
  id: string;
  title: string;
  period: string;
  sources?: ReadonlyArray<{ title: string; url: string }>;
  scenes: readonly [StoryScene, ...StoryScene[]];
};

export const STORIES: readonly AtlasStory[] = [
  {
    id: "abraham",
    title: "The Journey of Abraham",
    period: "The patriarchs",
    scenes: [
      {
        id: "haran",
        title: "From Ur to Haran",
        label: "Haran",
        summary: "Terah leads his family out of Ur toward Canaan. They settle in Haran, where Abram receives God’s call to continue the journey.",
        passage: "Genesis 11:31–12:5",
        map: {
          camera: { kind: "bounds", bounds: [[38, 29.5], [47, 38]], maxZoom: 6 },
          hiddenLayers: STORY_HIDDEN_LAYERS,
          placeIds: ["a6cf75c", "a6d9af3"],
          routes: [["a6cf75c", "a6d9af3"]],
        },
      },
      {
        id: "canaan",
        title: "Into Canaan",
        label: "Canaan",
        summary: "Abram and Sarai leave Haran for Canaan. Abram builds an altar at Shechem, then pitches his tent east of Bethel.",
        passage: "Genesis 12:5–9",
        map: {
          camera: { kind: "bounds", bounds: [[34, 31.2], [40.2, 37.8]], maxZoom: 6 },
          hiddenLayers: STORY_HIDDEN_LAYERS,
          placeIds: ["a6d9af3", "adf74d4", "a64f355"],
          routes: [["a6d9af3", "adf74d4", "a64f355"]],
        },
      },
      {
        id: "egypt",
        title: "Famine drives Abram to Egypt",
        label: "Egypt",
        summary: "A severe famine in Canaan drives Abram and Sarai to Egypt. Genesis names Egypt without naming the city where they stayed.",
        passage: "Genesis 12:9–20",
        map: {
          camera: { kind: "bounds", bounds: [[30, 29], [36, 32.4]], maxZoom: 6 },
          hiddenLayers: STORY_HIDDEN_LAYERS,
          placeIds: ["a1cb244", "af301ca"],
        },
      },
      {
        id: "hebron",
        title: "The return to Canaan",
        label: "Hebron",
        summary: "Abram returns from Egypt through the Negeb to Bethel. After he and Lot part ways, Abram settles near the oaks of Mamre at Hebron.",
        passage: "Genesis 13",
        map: {
          camera: { kind: "bounds", bounds: [[34.3, 30.9], [35.7, 32.2]], maxZoom: 6 },
          hiddenLayers: STORY_HIDDEN_LAYERS,
          placeIds: ["a1cb244", "a64f355", "a85151a"],
          routes: [["a64f355", "a85151a"]],
        },
      },
    ],
  },
  {
    id: "nahum",
    title: "Nahum",
    period: "Late seventh century BC",
    sources: [
      { title: "Nineveh’s fall · British Museum", url: "https://www.britishmuseum.org/sites/default/files/2019-10/Babylon_Teachers_Resource.pdf" },
      { title: "Samaria under Assyria · ORACC", url: "https://oracc.museum.upenn.edu/saao/aebp/essentials/countries/israel/" },
      { title: "Israel and Judah · The Met", url: "https://www.metmuseum.org/es/perspectives/cyrus-and-the-judean-diaspora" },
    ],
    scenes: [
      {
        id: "nineveh",
        title: "The fall of Nineveh",
        label: "Nineveh",
        summary: "Nahum addresses Judah and announces judgment on Nineveh, which fell in 612 BC. He recalls the defeat of Thebes. The book identifies him with Elkosh, whose location is disputed.",
        passage: "Nahum 3:1–10",
        relatedPassages: ["Nahum 1:1", "Nahum 1:15"],
        map: {
          camera: { kind: "bounds", bounds: [[30.5, 24.8], [45, 37.5]], maxZoom: 6 },
          hiddenLayers: STORY_HIDDEN_LAYERS,
          placeIds: ["a221d82", "a15257a", "a041bb3", "a70fd5d", "a9674fc"],
          proposedPlaceIds: ["a221d82"],
          regions: [
            { name: "Assyrian heartland", anchor: [43.0, 35.6], shapePlaceId: "a3d1321" },
            { name: "Samaria province", anchor: [35.05, 32.85], labelSide: "west", shapePlaceId: "a282dce" },
            { name: "Judah", anchor: [35.16, 31.24], labelSide: "west" },
          ],
        },
        regionNotes: {
          "Assyrian heartland": "Nineveh was the capital near the Tigris. Assyrian rule extended beyond this heartland.",
          "Samaria province": "Assyria captured Samaria in 722/721 BC. In Nahum’s time it was an Assyrian province in the former northern kingdom of Israel. The shading shows the general area of Samaria.",
          "Judah": "The southern kingdom centered on Jerusalem. Nahum addresses Judah in 1:15.",
        },
      },
    ],
  },
  GOSPELS,
  PAUL,
];
