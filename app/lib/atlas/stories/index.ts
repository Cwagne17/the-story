import { BIRTH, GOSPELS, PAUL } from "./newTestamentStories";
import { STORY_HIDDEN_LAYERS } from "../constants";
import type { AtlasMapScene } from "../types";

type SceneSource = { title: string; url: string };

export type StoryScene = {
  id: string;
  title: string;
  label: string;
  summary: string;
  passage: string;
  relatedPassages?: readonly string[];
  sources: readonly [SceneSource, ...SceneSource[]];
  mapNote: string;
  map: AtlasMapScene;
  regionNotes?: Readonly<Record<string, string>>;
};

export type AtlasStory = {
  id: string;
  title: string;
  period: string;
  scenes: readonly [StoryScene, ...StoryScene[]];
};

const abramToCanaan = {
  title: "Abram Travels to Canaan · ESV Global Study Bible",
  url: "https://www.esv.org/resources/esv-global-study-bible/map-01-04/",
};
const canaaniteSites = {
  title: "Shechem and Hebron · UNESCO tentative-list documentation",
  url: "https://whc.unesco.org/en/tentativelists/6949/",
};
const bethel = {
  title: "Bethel and Beitin · Journal for the Study of the Old Testament",
  url: "https://journals.sagepub.com/doi/10.1177/03090892241235196",
};

export const STORIES: readonly AtlasStory[] = [
  {
    id: "abraham",
    title: "The Journey of Abraham",
    period: "The Patriarchs",
    scenes: [
      {
        id: "haran",
        title: "From Ur to Haran",
        label: "Haran",
        summary: "Genesis recounts how Terah took his family from Ur of the Chaldeans toward Canaan and settled in Haran. It then tells of God’s call to Abram and Abram’s departure for Canaan.",
        passage: "Genesis 11:31–12:5",
        mapNote: "Haran is shown at Harran. The Ur marker uses the commonly proposed site at Tell el-Muqayyar in southern Iraq. Scholars have argued for other locations.",
        sources: [
          abramToCanaan,
          { title: "Ur of the Chaldees: A Problem of Identification · Iraq", url: "https://www.cambridge.org/core/journals/iraq/article/abs/ur-of-the-chaldees-a-problem-of-identification/B3FF8C0DE4AAB5D1C117F051921FD2B6" },
          { title: "Harran · UNESCO tentative-list documentation", url: "https://whc.unesco.org/en/tentativelists/1400/" },
        ],
        map: {
          camera: { kind: "bounds", bounds: [[38, 29.5], [47, 38]], maxZoom: 6 },
          hiddenLayers: STORY_HIDDEN_LAYERS,
          placeIds: ["a6cf75c", "a6d9af3"],
          proposedPlaceIds: ["a6cf75c"],
          routes: [["a6cf75c", "a6d9af3"]],
        },
      },
      {
        id: "canaan",
        title: "Into Canaan",
        label: "Canaan",
        summary: "Genesis follows Abram and Sarai from Haran to Canaan. Abram builds an altar near Shechem, then camps in the hills east of Bethel.",
        passage: "Genesis 12:5–9",
        mapNote: "Shechem is shown at Tell Balata. Bethel is shown at Beitin, a common identification. The text describes the area of Abram’s camp without giving an exact location.",
        sources: [abramToCanaan, canaaniteSites, bethel],
        map: {
          camera: { kind: "bounds", bounds: [[34, 31.2], [40.2, 37.8]], maxZoom: 6 },
          hiddenLayers: STORY_HIDDEN_LAYERS,
          placeIds: ["a6d9af3", "adf74d4", "a64f355"],
          proposedPlaceIds: ["a64f355"],
          routes: [["a6d9af3", "adf74d4", "a64f355"]],
        },
      },
      {
        id: "egypt",
        title: "Famine drives Abram to Egypt",
        label: "Egypt",
        summary: "Genesis follows Abram south toward the Negeb and then into Egypt during a severe famine. It gives no city or route for their stay in Egypt.",
        passage: "Genesis 12:9–20",
        mapNote: "Egypt and the Negeb are regions. Their markers are reference points for the map and do not identify camps or settlements where Abram stayed.",
        sources: [
          { title: "Genesis 12 · Matthew Henry’s Concise Commentary", url: "https://ccel.org/ccel/henry/mhcc/mhcc.ii.xii.html?scrBook=Gen&scrCh=12&scrV=5" },
          { title: "Egypt region record · OpenBible.info", url: "https://www.openbible.info/geo/ancient/af301ca/egypt" },
          { title: "Negeb region record · OpenBible.info", url: "https://www.openbible.info/geo/ancient/a1cb244/negeb" },
        ],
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
        summary: "Genesis describes Abram returning from Egypt through the Negeb to his earlier campsite near Bethel. After he and Lot separate, Abram settles near Mamre at Hebron.",
        passage: "Genesis 13",
        mapNote: "The Hebron marker represents the ancient town at Tell Rumeida. It does not mark the trees at Mamre. Bethel is shown at Beitin, and the Negeb marker represents a region.",
        sources: [
          { title: "Genesis 13 · Matthew Henry’s Commentary", url: "https://ccel.org/ccel/henry/mhc1/mhc1.Gen.xiv.html" },
          canaaniteSites,
          bethel,
        ],
        map: {
          camera: { kind: "bounds", bounds: [[34.3, 30.9], [35.7, 32.2]], maxZoom: 6 },
          hiddenLayers: STORY_HIDDEN_LAYERS,
          placeIds: ["a1cb244", "a64f355", "a85151a"],
          proposedPlaceIds: ["a64f355"],
          routes: [["a64f355", "a85151a"]],
        },
      },
    ],
  },
  {
    id: "nahum",
    title: "Nahum",
    period: "Late Seventh Century BC",
    scenes: [
      {
        id: "nineveh",
        title: "The fall of Nineveh",
        label: "Nineveh",
        summary: "Nahum announces judgment on Nineveh and recalls the fall of Thebes. Nineveh fell to the Babylonians and Medes in 612 BC. The book calls Nahum an Elkoshite, but the location of Elkosh remains uncertain.",
        passage: "Nahum 3:1–10",
        relatedPassages: ["Nahum 1:1", "Nahum 1:15"],
        mapNote: "The Elkosh pin is one proposal at El Kauzeh. Thebes is ancient Luxor. Jerusalem and Samaria give regional context.",
        sources: [
          { title: "Introduction to Nahum · ESV Global Study Bible", url: "https://www.esv.org/resources/esv-global-study-bible/introduction-to-nahum/" },
          { title: "The fall of Nineveh · British Museum", url: "https://www.britishmuseum.org/sites/default/files/2019-10/Babylon_Teachers_Resource.pdf#page=4" },
          { title: "Elkosh’s proposed locations · OpenBible.info", url: "https://www.openbible.info/geo/ancient/a221d82/elkosh" },
          { title: "Ancient Thebes · Egyptian Ministry of Tourism and Antiquities", url: "https://egymonuments.gov.eg/en/world-heritage/ancient-thebes-and-its-necropolis" },
        ],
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
  BIRTH,
  GOSPELS,
  PAUL,
];
