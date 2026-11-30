/**
 * All the website text, quotes, page numbers, and scene timing
 * are kept here so they are easy to change.
 *
 * The full story runs from 0 to 100.
 */

export const STORY_LENGTH_VH = 900;

export const TITLE = {
  title: "The Land Changed First",
  subtitle: "Land. Labour. Power. Resistance.",
  support: "Ibrahim's Book Club Art Piece",
  phaseSubtitle: "The Berry Pickers — Postcolonialism",
};

export type PhaseId =
  | "land"
  | "ownership"
  | "labour"
  | "loss"
  | "resistance"
  | "perception"
  | "consequences";

export interface Phase {
  id: PhaseId;
  num: string;
  label: string;
  start: number;
  end: number;
  /** Describes what is happening in each 3D scene. */
  sceneDescription: string;
}

export const PHASES: Phase[] = [
  {
    id: "land",
    num: "01",
    label: "Land",
    start: 0,
    end: 14,
    sceneDescription:
      "The scene starts dark. As the camera moves forward, we see green hills, blueberry bushes, forests, a lake, and mountains. The land looks peaceful and full of life.",
  },
  {
    id: "ownership",
    num: "02",
    label: "Ownership",
    start: 14,
    end: 28,
    sceneDescription:
      "Lines begin appearing across the land, dividing it into sections. Fences and property markers slowly appear. Old maps and land documents show up as the camera moves above the land.",
  },
  {
    id: "labour",
    num: "03",
    label: "Labour",
    start: 28,
    end: 44,
    sceneDescription:
      "The camera moves down into the blueberry fields. Workers are picking berries, with baskets beside them. There is a truck, crates, a dirt road, and a small camp nearby. The land has now become a place where people work to earn money.",
  },
  {
    id: "loss",
    num: "04",
    label: "Loss",
    start: 44,
    end: 60,
    sceneDescription:
      "The camera moves toward the family's camp as it gets dark. A small berry basket is left alone, representing Ruthie's disappearance. There is an empty place beside the fire. Berry crates keep stacking up until they block the basket from view, showing how work becomes more important than the family's loss.",
  },
  {
    id: "resistance",
    num: "05",
    label: "Resistance",
    start: 60,
    end: 74,
    sceneDescription:
      "The camera moves away from the farm. Old maps, newspapers, and documents appear. A group of Indigenous protesters gathers in the distance. The land is still visible behind them, showing what they are fighting for.",
  },
  {
    id: "perception",
    num: "06",
    label: "Perception",
    start: 74,
    end: 86,
    sceneDescription:
      "The screen gets darker, and the bartender's words appear in large text, covering the protesters. As the words disappear, the protesters become visible again. This shows how their concerns are ignored or misunderstood.",
  },
  {
    id: "consequences",
    num: "07",
    label: "Consequences",
    start: 86,
    end: 100,
    sceneDescription:
      "The camera slowly zooms out to show the entire landscape. We can see the original forests and hills, but now there are property lines, fences, berry fields, workers, and protesters. Everything that happened throughout the website is shown together.",
  },
];

export interface Quote {
  text: string;
  page: number;
  speaker?: string;
  lead?: string;
  emphasis?: string[];
}

/** Original book quotes. Keep the wording the same. */
export const QUOTES = {
  p51: {
    text: "Back when I was your age, it was harder to get work for people like us, so these trips were important. Kept food on the plate.",
    page: 51,
    speaker: "Joe's father",
  },
  p17: {
    text: "This ain’t my problem, Lewis. This just ain’t my problem. Do you know what my problem is? I need those berries picked.",
    page: 17,
    speaker: "Mr. Ellis",
    emphasis: ["my problem", "berries picked"],
  },
  p117: {
    text: "live up to his side of the bargain.",
    page: 117,
    lead: "Joe describes Indigenous protesters demanding that the white man",
  },
  p103: {
    text: "I think we’ve been more than kind. Helping them when they don’t help themselves. What more do they want?",
    page: 103,
    speaker: "The bartender",
  },
} satisfies Record<string, Quote>;

export type TheoryId =
  | "dispossession"
  | "control"
  | "exploitation"
  | "othering"
  | "resistance";

export interface Theory {
  id: TheoryId;
  term: string;
  body: string;
  inNovel: string;
}

export const THEORY: Record<TheoryId, Theory> = {
  control: {
    id: "control",
    term: "Colonial Control",
    body: "Colonial control is when one group has power over another group's land, resources, and decisions.",
    inNovel:
      "Mr. Ellis owns the berry fields and controls the work. Joe's family depends on this job to earn money, which gives Mr. Ellis power over them.",
  },

  dispossession: {
    id: "dispossession",
    term: "Land Dispossession",
    body: "Land dispossession happens when people lose control of their land and it is taken over or owned by others.",
    inNovel:
      "The lines and fences in this scene show how land can be divided and controlled. This connects to the larger history of colonialism, even though the novel does not directly show this happening.",
  },

  exploitation: {
    id: "exploitation",
    term: "Economic Exploitation",
    body: "Economic exploitation happens when people with more money and power take advantage of workers who depend on them.",
    inNovel:
      "On page 51, Joe's father explains how important berry picking is for the family. Because they need the money, they have little choice but to keep working, even when they are going through difficult times.",
  },

  othering: {
    id: "othering",
    term: "Othering",
    body: "Othering is when people treat another group as different or less important because of their background or identity.",
    inNovel:
      "On page 17, Mr. Ellis cares more about getting his berries picked than Ruthie's disappearance. On page 103, the bartender makes unfair assumptions about Indigenous protesters instead of understanding what they are fighting for.",
  },

  resistance: {
    id: "resistance",
    term: "Indigenous Resistance",
    body: "Resistance is when Indigenous people stand up against unfair treatment and fight for their rights.",
    inNovel:
      "On page 117, Joe talks about Indigenous people protesting because they want agreements to be respected. They are standing up for rights they already have.",
  },
};

export const STATEMENTS = {
  ownership: {
    headline: "The land becomes property.",
    body: "The land is now being divided, owned, and controlled by others. It is no longer just a place where people live, but something people can claim and make money from.",
  },

  labour: {
    first: "Joe's family depends on berry picking to survive.",
    second: "But they don't control the land they work on.",
    body: "Berry picking is an important source of income for Joe's family. However, Mr. Ellis controls the fields and can replace them with other workers. This gives him power over the family because they depend on the money they earn.",
  },

  loss: {
    first: "To the family, a child is missing.",
    second: "To the landowner, workers are missing.",
    body: "After Ruthie disappears, her family wants to find her. However, Mr. Ellis only cares about getting his berries picked. This shows how he sees the family as workers rather than people who are suffering.",
  },

  resistance: {
    first: "They are not asking for more.",
    second: "They are fighting for their rights.",
    body: "Indigenous people protest because they want the government and society to recognize their rights. They are not asking for special treatment, but for agreements to be recognized and for their voices heard.  ",
    hint: "Move across the gathering",
    words: ["Land", "Rights", "Agreements", "Recognition"],
  },

  perception: {
    reveal: "Asking for rights is not asking for special treatment.",
    body: "The bartender thinks Indigenous people are asking for too much, but he does not understand why they are protesting. Instead of listening to their concerns, he assumes they are already being treated fairly.",
  },

  consequences: {
    first: "The land changed first.",
    second: "And people's lives changed with it.",
  },
};
