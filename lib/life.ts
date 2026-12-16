/**
 * /life: first-person copy. Every statement comes from the owner's own words;
 * the quotes are verbatim. Nothing here names another person. Add nothing he
 * hasn't said and cleared.
 */

export type LifeSection = { id: string; title: string; paragraphs: string[] };

export const LIFE: LifeSection[] = [
  {
    id: "roots",
    title: "Where I’m from",
    paragraphs: [
      "My grandparents came from Morocco, Persia, Syria and Iraq. I just say I’m Moroccan for short. I grew up in a community, and I still have friends from preschool.",
      "My Syrian and Iraqi side speaks Arabic. I don’t, but I’m trying, and I built an app to help me do it.",
    ],
  },
  {
    id: "faith",
    title: "Faith",
    paragraphs: [
      "I was against religion for a long time, and didn’t understand it until I was about twenty. Later I spent almost two years of mornings studying and praying in a kollel, and a year on the Tanya with a rabbi.",
      "I keep kosher, which made Brazil a hungry trip.",
    ],
  },
  {
    id: "home",
    title: "At home",
    paragraphs: [
      "I got my own place this year and I’m never going back. Every room has one job: the office is for work and the bedroom is only for sleep. There’s a Murphy bed in the living room for friends, and the TV is hacked to be a sunrise alarm clock that shows lyrics.",
      "My parents have been over for fondue. My mom’s review was “can’t believe a man lives here.”",
    ],
  },
  {
    id: "things",
    title: "Things",
    paragraphs: [
      "My watch was a birthday gift. The other things I’d show you are a convertible I finally got fixed, anything that smells of cedar, and a wardrobe that has lately turned Italian.",
      "I got obsessive over chess, to the point of following championship games and picking apart how they ended. I used to practice magic tricks. I still like museums, and noticing which books are in the library of an old mansion.",
    ],
  },
  {
    id: "places",
    title: "Places",
    paragraphs: ["I’m built for desert and sand and palm trees and beach. I live in New York."],
  },
];

export const PLACES = [
  "Marrakesh",
  "Madrid",
  "Barcelona",
  "Paris",
  "London",
  "Brussels",
  "Milan",
  "Lake Como",
  "São Paulo",
  "Cancún",
  "Punta Cana",
  "Antigua",
  "Barbados",
  "Key West",
  "Miami",
] as const;

/** Planned and missed, in his own list. */
export const MISSED = ["Argentina", "Switzerland", "St. Tropez", "Japan", "Germany", "Croatia"] as const;
