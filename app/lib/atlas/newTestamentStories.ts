import type { AtlasStory } from "./stories";
import type { AtlasCoordinate, AtlasMapScene, AtlasSceneRegion } from "./types";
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
const derbe = {
  title: "The Site of Derbe: A New Inscription · Anatolian Studies",
  url: "https://www.cambridge.org/core/journals/anatolian-studies/article/abs/site-of-derbe-a-new-inscription/7A49A7985926F72E0808D78FFE604188",
};

const nazareth = "af5884f";
const bethlehem = "a112427";
const jerusalem = "a15257a";
const egypt = "af301ca";
// Draw the shared stretch across northern Sinai once so the dashes stay distinct.
const nearGaza: AtlasCoordinate = [34.52, 31.47];
const nearCaesarea: AtlasCoordinate = [34.93, 32.49];
const luke = { title: "Luke 2 and study notes · USCCB", url: "https://bible.usccb.org/bible/luke/2" };
const matthew = { title: "Matthew 2 and study notes · USCCB", url: "https://bible.usccb.org/bible/matthew/2" };
const petra = { title: "Petra, Nabataean capital · UNESCO", url: "https://whc.unesco.org/en/list/326/" };
const egyptAndNeighbors = {
  camera: { kind: "bounds", bounds: [[29.3, 29.05], [36.65, 33.5]], maxZoom: 7 },
  hiddenLayers: STORY_HIDDEN_LAYERS,
  contextPlaces: [
    { placeId: "aee7248" }, // Alexandria
    { placeId: "adb008c", name: "Daphnae" },
    { placeId: "a8ec269" }, // Memphis
    { placeId: "aa8edd2" }, // Gaza
    { placeId: "ad2f6c2" }, // Beersheba
    { placeId: "a58735e" }, // Caesarea Maritima
    { name: "Petra", anchor: [35.443, 30.331] }, // UNESCO World Heritage property 326
  ],
  rivers: [{ placeId: "a012705", name: "Nile", anchor: [31.24, 29.32] }],
  regions: [
    { name: "Palestine", anchor: [35.38, 33.12] },
    { name: "Nabatea", anchor: [35.65, 29.55] },
  ],
} satisfies AtlasMapScene;
const daphnae = { title: "Daphnae and Tahpanhes · University of Oxford", url: "https://egyptartefacts.griffith.ox.ac.uk/node/1171/" };
export const BIRTH: AtlasStory = {
  id: "jesus-birth",
  title: "Jesus’s Birth",
  period: "Luke 2 and Matthew 2",
  scenes: [
    {
      id: "bethlehem",
      title: "Jesus’s Birth",
      label: "Birth",
      summary: "A Roman census brings Joseph and Mary from Nazareth in Galilee to Bethlehem in Judea, the town of Joseph’s ancestor David. There Mary gives birth and lays her son in a manger. In the fields nearby, shepherds watching their flocks see the glory of the Lord shine around them. An angel announces the birth, and the shepherds hurry to Bethlehem to see the child. On the eighth day he is circumcised and named Jesus. Luke follows the family to the temple in Jerusalem, where Simeon and Anna meet Jesus at his presentation, then home to Nazareth. Matthew tells another part of the story. Magi from the east arrive in Jerusalem looking for a newborn king. Their question troubles Herod, who sends them to Bethlehem. After they worship Jesus and leave, an angel warns Joseph in a dream that Herod intends to kill the child. That night Joseph takes Mary and Jesus to Egypt. When Herod dies, Joseph learns that Herod’s son Archelaus rules Judea. Afraid to settle there and warned again in a dream, he takes the family to Nazareth in Galilee. Years later, at Passover, twelve-year-old Jesus stays behind in Jerusalem. His parents search for him for three days before finding him among the teachers in the temple. He returns with them to Nazareth.",
      passage: "Luke 2:1–21",
      relatedPassages: ["Luke 2", "Matthew 2:1–12", "Matthew 2:13–23", "Luke 2:41–52"],
      mapNote: "The map illustrates one possible route west from Bethlehem toward Gaza and along the coast into Egypt. On the return, follow the same line back toward Gaza, then north past Caesarea and inland to Nazareth. Matthew names neither city on this journey and gives no Egyptian destination. Egypt’s pin represents the region. The Gospels leave the timing of the Magi’s visit relative to the temple presentation open. Small dots mark nearby cities, including Daphnae (Tahpanhes) and coastal Caesarea. The blue line marks the Nile. Palestine is a geographic label. Petra was the capital of neighboring Nabatea.",
      sources: [
        luke, matthew, { title: "Bethlehem · UNESCO", url: "https://whc.unesco.org/en/list/1433/" }, petra, daphnae,
        { title: "Gaza and the ancient coastal road · UNESCO tentative list", url: "https://whc.unesco.org/en/tentativelists/6955/" },
      ],
      map: {
        ...egyptAndNeighbors,
        placeIds: [nazareth, bethlehem, jerusalem, egypt],
        routes: [
          [nazareth, bethlehem],
          [bethlehem, jerusalem],
          [jerusalem, nazareth],
          [bethlehem, nearGaza, [34.19, 31.2], [33.83, 31.06], [33.38, 30.98], [32.58, 30.95], [31.98, 30.49], egypt],
          [nearGaza, [34.69, 31.8], [34.83, 32.09], nearCaesarea, [35.06, 32.56], nazareth],
        ],
      },
    },
  ],
};

export const GOSPELS: AtlasStory = {
  id: "gospels",
  title: "The Gospels",
  period: "The Life of Jesus",
  scenes: [
    {
      id: "birth",
      title: "From Nazareth to Bethlehem",
      label: "Birth",
      summary: "Luke follows Mary and Joseph from Nazareth to Bethlehem, where Jesus is born. Matthew also places the birth in Bethlehem and tells of the visit of the Magi.",
      passage: "Luke 2:1–20",
      relatedPassages: ["Matthew 2:1–12"],
      mapNote: "The markers identify the towns in Luke’s account. The line connects the towns. Luke does not specify the road they took.",
      sources: [
        { title: "Introduction to Luke · ESV Global Study Bible", url: "https://www.esv.org/resources/esv-global-study-bible/introduction-to-luke/" },
        { title: "Bethlehem and the Nativity tradition · UNESCO", url: "https://whc.unesco.org/en/list/1433/" },
      ],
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
      summary: "Matthew recounts Jesus’ baptism in the Jordan. John places the Baptist at Bethany across the Jordan. Al-Maghtas is a traditional identification of the site.",
      passage: "Matthew 3:13–17",
      relatedPassages: ["John 1:19–34"],
      mapNote: "Al-Maghtas is a traditional baptism site on the east bank. The Gospels do not establish the exact spot in the river.",
      sources: [
        { title: "Bethany Beyond the Jordan (Al-Maghtas) · UNESCO", url: "https://whc.unesco.org/en/list/1446/" },
        { title: "Introduction to John · ESV Global Study Bible", url: "https://www.esv.org/resources/esv-global-study-bible/introduction-to-john/" },
      ],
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
      mapNote: "Capernaum is shown at Tell Hum. The Cana pin uses Khirbet Qana and the Sychar pin uses Askar. Both are proposed locations. John places the encounter at the well near Sychar, so the town marker is not the site of the encounter.",
      sources: [
        { title: "Jesus’ Ministry in Galilee · ESV Global Study Bible", url: "https://www.esv.org/resources/esv-global-study-bible/map-40-03/" },
        { title: "Qana excavation and bibliography · Kinneret College", url: "https://synagogues.kinneret.ac.il/synagogues/qana/" },
        { title: "Sychar’s proposed locations · OpenBible.info", url: "https://www.openbible.info/geo/ancient/a27b472/sychar" },
      ],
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
      summary: "Mark describes Jesus approaching Jerusalem by the Mount of Olives. Matthew recounts his prayer and arrest at Gethsemane, and John places the crucifixion at Golgotha.",
      passage: "Mark 11:1–11",
      relatedPassages: ["Matthew 26:36–56", "John 19:16–30"],
      mapNote: "The Gethsemane marker shows the traditional site. The Golgotha marker uses the Church of the Holy Sepulchre, the traditional location of the crucifixion and burial.",
      sources: [
        { title: "Jesus’ Final Journey to Jerusalem · ESV Global Study Bible", url: "https://www.esv.org/resources/esv-global-study-bible/map-40-05/" },
        { title: "Beneath the Church of the Holy Sepulchre · Palestine Exploration Fund", url: "https://www.pef.org.uk/wp-content/uploads/2021/06/Gibson-Taylor-Beneath-the-Church-of-the-Holy-Sepulchre.pdf#page=12" },
        { title: "Gethsemane geographic record · OpenBible.info", url: "https://www.openbible.info/geo/ancient/a42418f/gethsemane" },
      ],
      map: {
        camera: { kind: "bounds", bounds: [[35.22, 31.76], [35.27, 31.80]], maxZoom: 12 },
        hiddenLayers: STORY_HIDDEN_LAYERS,
        placeIds: ["a4f35bc", "ac2c4c5", "a15257a", "a42418f", "a631d35"],
        proposedPlaceIds: ["a42418f", "a631d35"],
      },
    },
    {
      id: "resurrection",
      title: "The resurrection and Emmaus",
      label: "Risen",
      summary: "John recounts Mary Magdalene encountering the risen Jesus near the tomb. Luke follows two disciples who meet Jesus on the way to Emmaus and return to Jerusalem.",
      passage: "John 20:1–18",
      relatedPassages: ["Luke 24:13–35"],
      mapNote: "Jerusalem is shown as a city. The Emmaus marker uses Qalunya near Motza, one of several proposals for the Emmaus in Luke.",
      sources: [
        { title: "Introduction to Luke · ESV Global Study Bible", url: "https://www.esv.org/resources/esv-global-study-bible/introduction-to-luke/" },
        { title: "Motza excavation report and the Emmaus identification", url: "https://www.telmoza.org/_files/ugd/9617d2_ca7d12382bac4dfcb38bc6a166d40f5d.pdf#page=11" },
        { title: "Emmaus’s proposed locations · OpenBible.info", url: "https://www.openbible.info/geo/ancient/ae7274b/emmaus" },
      ],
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
  title: "Paul’s Missionary Journeys",
  period: "The Early Church",
  scenes: [
    {
      id: "first",
      title: "First journey · Cyprus and southern Asia Minor",
      label: "Journey 1",
      summary: "Acts follows Paul and Barnabas from Syrian Antioch through Cyprus to cities in Asia Minor. After reaching Derbe, they revisit the communities on their way back and sail from Attalia to Syrian Antioch.",
      passage: "Acts 13:1–14:28",
      mapNote: "The line connects the stops in Acts, including the return through Lystra, Iconium, and Pisidian Antioch. Derbe is shown at Kerti Hüyük, where an inscription naming Derbe was found.",
      sources: [
        { title: "Itinerary of Paul’s First Journey · ESV Global Study Bible", url: "https://www.esv.org/resources/esv-global-study-bible/chart-44-07b/" },
        derbe,
      ],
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
      summary: "Acts follows Paul and Silas through Derbe and Lystra, where Paul recruits Timothy. They cross from Troas to Macedonia. Paul goes on to Athens and Corinth, then returns through Ephesus and Caesarea.",
      passage: "Acts 15:36–18:22",
      mapNote: "The line connects selected stops and ends at Caesarea. The BSB names Jerusalem for Paul’s following visit to the church in Acts 18:22. The WEB leaves the city implicit.",
      sources: [
        { title: "Itinerary of Paul’s Second Journey · ESV Global Study Bible", url: "https://www.esv.org/resources/esv-global-study-bible/chart-44-08b/" },
        derbe,
      ],
      map: {
        camera: { kind: "bounds", bounds: [[20.4, 31.5], [37.2, 43.2]], maxZoom: 6 },
        hiddenLayers: STORY_HIDDEN_LAYERS,
        placeIds: ["ae41ab4", "aa401a9", "af0719d", "a91c509", "a68750d", "a6a7150", "a49e1d0", "afa9d8e", "a62fe31", "a1fe6e7", "a6f437a", "a5feb15", "a58735e"],
        placeNames: { ae41ab4: "Syrian Antioch" },
          routes: [["ae41ab4", "aa401a9", "af0719d", "a91c509", "a68750d", "a6a7150", "a49e1d0", "afa9d8e", "a62fe31", "a1fe6e7", "a6f437a", "a5feb15", "a58735e"]],
        regions: [macedonia, achaia, asia],
      },
      regionNotes: { [macedonia.name]: macedoniaNote, [achaia.name]: achaiaNote, [asia.name]: asiaNote },
    },
    {
      id: "third",
      title: "Third journey · Ephesus to Jerusalem",
      label: "Journey 3",
      summary: "Acts describes Paul teaching in Ephesus, traveling through Macedonia to Greece, and returning through Macedonia. On his way to Jerusalem, he meets the Ephesian elders at Miletus.",
      passage: "Acts 18:23–21:17",
      mapNote: "The line breaks between Ephesus and Philippi to leave room for the intervening travel through Macedonia and Greece. Philippi begins the return segment shown here. The sailing legs connect selected stops, and island pins are general reference points.",
      sources: [
        { title: "Itinerary of Paul’s Third Journey · ESV Global Study Bible", url: "https://www.esv.org/resources/esv-global-study-bible/chart-44-09b/" },
      ],
      map: {
        camera: { kind: "bounds", bounds: [[20.4, 30.9], [37.4, 43.2]], maxZoom: 6 },
        hiddenLayers: STORY_HIDDEN_LAYERS,
        placeIds: ["ae41ab4", "a5feb15", "a49e1d0", "a91c509", "a0a2ca7", "a55027d", "a398e5d", "a4218ee", "ade301b", "a160272", "abc2af0", "a58735e", "a15257a"],
        placeNames: { ae41ab4: "Syrian Antioch" },
          routes: [
            ["ae41ab4", "a5feb15"],
            ["a49e1d0", "a91c509", "a0a2ca7", "a55027d", "a398e5d", "a4218ee", "ade301b", "a160272", "abc2af0", "a58735e", "a15257a"],
          ],
        regions: [asia, macedonia, achaia],
      },
      regionNotes: { [asia.name]: asiaNote, [macedonia.name]: macedoniaNote, [achaia.name]: achaiaNote },
    },
  ],
};
