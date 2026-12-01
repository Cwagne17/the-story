import type { AtlasStory } from "./stories";
import type { AtlasSceneRegion } from "./types";
import { STORY_HIDDEN_LAYERS } from "./constants";

const galilee: AtlasSceneRegion = {
  name: "Galilee",
  anchor: [35.33, 33.10],
  shapePlaceId: "a9cf1e8",
};
const galileeNote = "The northern region where Jesus grew up and carried out much of his public ministry.";
const judea: AtlasSceneRegion = {
  name: "Judea",
  anchor: [34.87, 31.43],
};
const judeaNote = "The southern region around Jerusalem and Bethlehem.";
const samaria: AtlasSceneRegion = {
  name: "Samaria",
  anchor: [34.95, 32.4],
  shapePlaceId: "a282dce",
};
const samariaNote = "The region between Judea and Galilee. John places Jesus at a well near Sychar.";
const asia: AtlasSceneRegion = {
  name: "Roman Asia",
  anchor: [29.25, 38.9],
  shapePlaceId: "a197f19",
};
const asiaNote = "A Roman province in western Asia Minor. Ephesus was a major port and a center of Paul’s ministry.";
const macedonia: AtlasSceneRegion = {
  name: "Macedonia",
  anchor: [22.1, 41.6],
  shapePlaceId: "a69e1b8",
};
const macedoniaNote = "Philippi, Thessalonica, and Berea were among the Macedonian cities Paul visited.";
const achaia: AtlasSceneRegion = {
  name: "Achaia",
  anchor: [22.1, 38.53],
  shapePlaceId: "aef4242",
};
const achaiaNote = "The Roman province in southern Greece that included Athens and Corinth.";

export const GOSPELS: AtlasStory = {
  id: "gospels",
  title: "The Gospels",
  period: "The life of Jesus",
  scenes: [
    {
      id: "birth",
      title: "From Nazareth to Bethlehem",
      label: "Birth",
      summary: "Luke follows Mary and Joseph from Nazareth to Bethlehem, where Jesus is born. Matthew also places the birth in Bethlehem and tells of the visit of the Magi.",
      passage: "Luke 2:1–20",
      relatedPassages: ["Matthew 2:1–12"],
      map: {
        camera: { kind: "bounds", bounds: [[34.65, 31.15], [36, 33.25]], maxZoom: 8 },
        hiddenLayers: STORY_HIDDEN_LAYERS,
        placeIds: ["af5884f", "a112427"],
        routes: [["af5884f", "a112427"]],
        regions: [galilee, judea],
      },
      regionNotes: { [galilee.name]: galileeNote, [judea.name]: judeaNote },
    },
    {
      id: "jordan",
      title: "Baptism at the Jordan",
      label: "Jordan",
      summary: "Jesus comes to the Jordan to be baptized by John. John’s Gospel places John’s ministry at Bethany across the Jordan, shown here at one proposed location.",
      passage: "Matthew 3:13–17",
      relatedPassages: ["John 1:19–34"],
      map: {
        camera: { kind: "bounds", bounds: [[35.36, 31.65], [35.7, 32.01]], maxZoom: 9 },
        hiddenLayers: STORY_HIDDEN_LAYERS,
        placeIds: ["a6e060d"],
        placeNames: { a6e060d: "Bethany across the Jordan" },
        proposedPlaceIds: ["a6e060d"],
      },
    },
    {
      id: "ministry",
      title: "Ministry in Galilee and Samaria",
      label: "Ministry",
      summary: "Mark recounts Jesus teaching in Capernaum and calling disciples by the Sea of Galilee. John tells of the wedding at Cana and of Jesus speaking with a Samaritan woman near Sychar.",
      passage: "Mark 1:14–34",
      relatedPassages: ["John 2:1–11", "John 4:1–42"],
      map: {
        camera: { kind: "bounds", bounds: [[34.75, 31.95], [36, 33.35]], maxZoom: 8 },
        hiddenLayers: STORY_HIDDEN_LAYERS,
        placeIds: ["af2161c", "a562fcc", "a031bda", "a27b472"],
        proposedPlaceIds: ["a031bda", "a27b472"],
        regions: [galilee, samaria],
      },
      regionNotes: { [galilee.name]: galileeNote, [samaria.name]: samariaNote },
    },
    {
      id: "jerusalem",
      title: "Jerusalem and the Passion",
      label: "Passion",
      summary: "Jesus approaches Jerusalem from the Mount of Olives. The Gospels recount his prayer in Gethsemane, his arrest, and his crucifixion at Golgotha.",
      passage: "Mark 11:1–11",
      relatedPassages: ["Matthew 26:36–56", "John 19:16–30"],
      map: {
        camera: { kind: "bounds", bounds: [[35.22, 31.76], [35.27, 31.80]], maxZoom: 12 },
        hiddenLayers: STORY_HIDDEN_LAYERS,
        placeIds: ["a4f35bc", "ac2c4c5", "a15257a", "a42418f", "a631d35"],
        proposedPlaceIds: ["a631d35"],
      },
    },
    {
      id: "resurrection",
      title: "The resurrection and Emmaus",
      label: "Risen",
      summary: "John recounts Mary Magdalene encountering the risen Jesus near the tomb. Luke follows two disciples who meet Jesus on the way to Emmaus and return to Jerusalem.",
      passage: "John 20:1–18",
      relatedPassages: ["Luke 24:13–35"],
      map: {
        camera: { kind: "bounds", bounds: [[35.12, 31.75], [35.28, 31.84]], maxZoom: 10 },
        hiddenLayers: STORY_HIDDEN_LAYERS,
        placeIds: ["a15257a", "ae7274b"],
        proposedPlaceIds: ["ae7274b"],
      },
    },
  ],
};

const cyprus: AtlasSceneRegion = {
  name: "Cyprus",
  anchor: [33, 35.6],
  shapePlaceId: "a2e7601",
};
const cyprusNote = "Paul and Barnabas crossed the island from Salamis to Paphos.";
const pamphylia: AtlasSceneRegion = {
  name: "Pamphylia",
  anchor: [30.55, 36.65],
  shapePlaceId: "aa95188",
};
const pamphyliaNote = "The southern coastal region of Asia Minor that included Perga.";

export const PAUL: AtlasStory = {
  id: "paul",
  title: "Paul’s missionary journeys",
  period: "The early church",
  scenes: [
    {
      id: "first",
      title: "First journey · Cyprus and southern Asia Minor",
      label: "Journey 1",
      summary: "Paul and Barnabas leave Syrian Antioch, cross Cyprus, and travel inland from Perga to Pisidian Antioch, Iconium, Lystra, and Derbe. They revisit the new churches before sailing home.",
      passage: "Acts 13:1–14:28",
      map: {
        camera: { kind: "bounds", bounds: [[29.6, 33.7], [37.5, 39.4]], maxZoom: 6 },
        hiddenLayers: STORY_HIDDEN_LAYERS,
        placeIds: ["ae41ab4", "a6d306d", "afa863b", "a314765", "aff04b8", "a6c704a", "ae425aa", "af0719d", "aa401a9", "ac744c1"],
        placeNames: { ae41ab4: "Syrian Antioch", a6c704a: "Pisidian Antioch" },
        routes: [["ae41ab4", "a6d306d", "afa863b", "a314765", "aff04b8", "a6c704a", "ae425aa", "af0719d", "aa401a9", "af0719d", "ae425aa", "a6c704a", "aff04b8", "ac744c1", "ae41ab4"]],
        regions: [cyprus, pamphylia],
      },
      regionNotes: { [cyprus.name]: cyprusNote, [pamphylia.name]: pamphyliaNote },
    },
    {
      id: "second",
      title: "Second journey · Macedonia and Greece",
      label: "Journey 2",
      summary: "Paul travels with Silas, and Timothy joins them at Lystra. From Troas they cross to Macedonia, then go south to Athens and Corinth before returning through Ephesus and Caesarea.",
      passage: "Acts 15:36–18:22",
      map: {
        camera: { kind: "bounds", bounds: [[20.4, 31.5], [37.2, 43.2]], maxZoom: 6 },
        hiddenLayers: STORY_HIDDEN_LAYERS,
        placeIds: ["ae41ab4", "aa401a9", "af0719d", "a91c509", "a68750d", "a6a7150", "a49e1d0", "afa9d8e", "a62fe31", "a1fe6e7", "a6f437a", "a5feb15", "a58735e"],
        placeNames: { ae41ab4: "Syrian Antioch" },
        routes: [["ae41ab4", "aa401a9", "af0719d", "a91c509", "a68750d", "a6a7150", "a49e1d0", "afa9d8e", "a62fe31", "a1fe6e7", "a6f437a", "a5feb15", "a58735e", "ae41ab4"]],
        regions: [macedonia, achaia, asia],
      },
      regionNotes: { [macedonia.name]: macedoniaNote, [achaia.name]: achaiaNote, [asia.name]: asiaNote },
    },
    {
      id: "third",
      title: "Third journey · Ephesus to Jerusalem",
      label: "Journey 3",
      summary: "Paul spends an extended period teaching in Ephesus, then travels through Macedonia and Greece. He meets the Ephesian elders at Miletus on his way to Jerusalem.",
      passage: "Acts 18:23–21:17",
      map: {
        camera: { kind: "bounds", bounds: [[20.4, 30.9], [37.4, 43.2]], maxZoom: 6 },
        hiddenLayers: STORY_HIDDEN_LAYERS,
        placeIds: ["ae41ab4", "a5feb15", "a49e1d0", "a91c509", "a0a2ca7", "a55027d", "a398e5d", "a4218ee", "ade301b", "a160272", "abc2af0", "a58735e", "a15257a"],
        placeNames: { ae41ab4: "Syrian Antioch" },
        routes: [["ae41ab4", "a5feb15", "a49e1d0", "a91c509", "a0a2ca7", "a55027d", "a398e5d", "a4218ee", "ade301b", "a160272", "abc2af0", "a58735e", "a15257a"]],
        regions: [asia, macedonia, achaia],
      },
      regionNotes: { [asia.name]: asiaNote, [macedonia.name]: macedoniaNote, [achaia.name]: achaiaNote },
    },
  ],
};
