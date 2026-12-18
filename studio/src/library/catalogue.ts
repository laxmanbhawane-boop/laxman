// Generated from the first prototype (vastu/index.html) by a one-off script.
// Edit here from now on; the admin console will take over these tables in a later phase.
import type { FurnitureDef, MarkerDef, WallTypeDef } from './types';

export const FURNITURE: Record<string, FurnitureDef> = {
  sofa3: {
    group: "Living",
    label: "Sofa 3-seater",
    w: 7,
    d: 3,
    draw: "sofa",
    colour: "#b08968",
    rules: [
      {
        by: "room",
        good: [
          "S",
          "SW",
          "W"
        ],
        avoid: [
          "NE"
        ]
      },
      {
        by: "sit",
        good: [
          "N",
          "E"
        ],
        avoid: [
          "S"
        ]
      }
    ],
    tip: "Heavy sofas go in the south or west part of the living room, so you sit facing north or east.",
    z: 0,
    h: 2.8
  },
  sofa2: {
    group: "Living",
    label: "Sofa 2-seater",
    w: 5,
    d: 3,
    draw: "sofa",
    colour: "#b08968",
    rules: [
      {
        by: "room",
        good: [
          "S",
          "SW",
          "W"
        ],
        avoid: [
          "NE"
        ]
      },
      {
        by: "sit",
        good: [
          "N",
          "E"
        ],
        avoid: [
          "S"
        ]
      }
    ],
    tip: "South or west part of the room, sitting facing north or east.",
    z: 0,
    h: 2.8
  },
  lsofa: {
    group: "Living",
    label: "L-shaped sofa",
    w: 8,
    d: 6,
    draw: "lsofa",
    colour: "#b08968",
    rules: [
      {
        by: "room",
        good: [
          "S",
          "SW",
          "W"
        ],
        avoid: [
          "NE"
        ]
      },
      {
        by: "sit",
        good: [
          "N",
          "E"
        ],
        avoid: [
          "S"
        ]
      }
    ],
    tip: "In the south-west corner of the living room, facing north or east.",
    z: 0,
    h: 2.8
  },
  arm: {
    group: "Living",
    label: "Armchair",
    w: 2.8,
    d: 2.8,
    draw: "sofa",
    colour: "#c49a6c",
    rules: [
      {
        by: "sit",
        good: [
          "N",
          "E"
        ],
        avoid: [
          "S"
        ]
      }
    ],
    tip: "Sit facing north or east.",
    z: 0,
    h: 2.8
  },
  diwan: {
    group: "Living",
    label: "Diwan / sofa-cum-bed",
    w: 6.5,
    d: 3,
    draw: "sofa",
    colour: "#9c7a5b",
    rules: [
      {
        by: "room",
        good: [
          "S",
          "SW",
          "W"
        ],
        avoid: [
          "NE"
        ]
      }
    ],
    tip: "South or west side of the room.",
    z: 0,
    h: 2.8
  },
  ctable: {
    group: "Living",
    label: "Coffee table",
    w: 4,
    d: 2,
    draw: "box",
    colour: "#d9b38c",
    rules: [],
    tip: "Keep it light and uncluttered.",
    z: 0,
    h: 2.5
  },
  tv: {
    group: "Living",
    label: "TV unit",
    w: 6,
    d: 1.5,
    draw: "tv",
    colour: "#8d6e63",
    rules: [
      {
        by: "room",
        good: [
          "SE",
          "E",
          "S"
        ],
        avoid: [
          "NE",
          "SW"
        ]
      }
    ],
    tip: "On the south-east or east side of the living room.",
    z: 0,
    h: 1.6
  },
  shoe: {
    group: "Living",
    label: "Shoe rack",
    w: 3,
    d: 1.2,
    draw: "ward",
    colour: "#a1887f",
    rules: [
      {
        by: "zone",
        good: [
          "W",
          "NW"
        ],
        avoid: [
          "NE",
          "E"
        ]
      }
    ],
    tip: "West or north-west, not right in front of the main door or near the Devghar. Keep it closed.",
    z: 0,
    h: 7
  },
  book: {
    group: "Living",
    label: "Bookshelf",
    w: 3,
    d: 1.2,
    draw: "ward",
    colour: "#a47551",
    rules: [
      {
        by: "room",
        good: [
          "S",
          "W",
          "SW"
        ],
        avoid: [
          "NE"
        ]
      }
    ],
    tip: "Heavy shelves against the south or west walls.",
    z: 0,
    h: 7
  },
  rug: {
    group: "Living",
    label: "Carpet / rug",
    w: 6,
    d: 4,
    draw: "rug",
    colour: "#e6c9a8",
    rules: [],
    tip: "Lighter colours suit the north and east.",
    z: 0,
    h: 0.04
  },
  dine4: {
    group: "Dining",
    label: "Dining table (4)",
    w: 4.5,
    d: 4.5,
    draw: "table",
    colour: "#c69c6d",
    rules: [
      {
        by: "zone",
        good: [
          "W",
          "E",
          "N"
        ],
        avoid: []
      }
    ],
    tip: "Dining in the west or east; sit facing east or north. Square or rectangular tables are best.",
    z: 0,
    h: 2.5
  },
  dine6: {
    group: "Dining",
    label: "Dining table (6)",
    w: 6.5,
    d: 4.5,
    draw: "table",
    colour: "#c69c6d",
    rules: [
      {
        by: "zone",
        good: [
          "W",
          "E",
          "N"
        ],
        avoid: []
      }
    ],
    tip: "Dining in the west or east; sit facing east or north.",
    z: 0,
    h: 2.5
  },
  chair: {
    group: "Dining",
    label: "Chair",
    w: 1.6,
    d: 1.6,
    draw: "chair",
    colour: "#c49a6c",
    rules: [
      {
        by: "sit",
        good: [
          "N",
          "E"
        ],
        avoid: [
          "S"
        ]
      }
    ],
    tip: "Sit facing east or north.",
    z: 0,
    h: 3
  },
  crock: {
    group: "Dining",
    label: "Crockery unit",
    w: 4,
    d: 1.5,
    draw: "ward",
    colour: "#a47551",
    rules: [
      {
        by: "room",
        good: [
          "S",
          "W",
          "SW"
        ],
        avoid: [
          "NE"
        ]
      }
    ],
    tip: "South or west wall of the dining area.",
    z: 0,
    h: 7
  },
  dbed: {
    group: "Bedroom",
    label: "Double bed",
    w: 5,
    d: 6.5,
    draw: "bed",
    colour: "#9fb4d9",
    rules: [
      {
        by: "room",
        good: [
          "SW",
          "S",
          "W"
        ],
        avoid: [
          "NE",
          "C"
        ]
      },
      {
        by: "head",
        good: [
          "S",
          "E"
        ],
        avoid: [
          "N"
        ]
      }
    ],
    tip: "Bed in the south-west of the room with your head towards south or east. Never head towards north. Avoid a beam above the bed.",
    z: 0,
    h: 1.8
  },
  kbed: {
    group: "Bedroom",
    label: "King bed",
    w: 6,
    d: 6.5,
    draw: "bed",
    colour: "#9fb4d9",
    rules: [
      {
        by: "room",
        good: [
          "SW",
          "S",
          "W"
        ],
        avoid: [
          "NE",
          "C"
        ]
      },
      {
        by: "head",
        good: [
          "S",
          "E"
        ],
        avoid: [
          "N"
        ]
      }
    ],
    tip: "South-west of the room, head towards south or east.",
    z: 0,
    h: 1.8
  },
  sbed: {
    group: "Bedroom",
    label: "Single bed",
    w: 3,
    d: 6.5,
    draw: "bed",
    colour: "#a9c7e8",
    rules: [
      {
        by: "room",
        good: [
          "SW",
          "S",
          "W",
          "NW"
        ],
        avoid: [
          "NE",
          "C"
        ]
      },
      {
        by: "head",
        good: [
          "S",
          "E"
        ],
        avoid: [
          "N"
        ]
      }
    ],
    tip: "Head towards south or east; never north. Children study well with head towards east.",
    z: 0,
    h: 1.8
  },
  bunk: {
    group: "Bedroom",
    label: "Bunk bed",
    w: 3.5,
    d: 6.5,
    draw: "bed",
    colour: "#b3c7e6",
    rules: [
      {
        by: "head",
        good: [
          "S",
          "E"
        ],
        avoid: [
          "N"
        ]
      }
    ],
    tip: "Head towards south or east.",
    z: 0,
    h: 1.8
  },
  crib: {
    group: "Bedroom",
    label: "Baby cot",
    w: 2.5,
    d: 4.5,
    draw: "bed",
    colour: "#f8bbd0",
    rules: [
      {
        by: "head",
        good: [
          "S",
          "E"
        ],
        avoid: [
          "N"
        ]
      }
    ],
    tip: "Head towards east or south.",
    z: 0,
    h: 1.8
  },
  ward: {
    group: "Bedroom",
    label: "Wardrobe / cupboard",
    w: 6,
    d: 2,
    draw: "ward",
    colour: "#a47551",
    rules: [
      {
        by: "room",
        good: [
          "SW",
          "S",
          "W"
        ],
        avoid: [
          "NE",
          "C"
        ]
      },
      {
        by: "open",
        good: [
          "N",
          "E"
        ],
        avoid: [
          "S"
        ]
      }
    ],
    tip: "Heavy cupboards against the south or west wall, doors opening towards north or east.",
    z: 0,
    h: 7
  },
  side: {
    group: "Bedroom",
    label: "Side table",
    w: 1.5,
    d: 1.5,
    draw: "box",
    colour: "#bcaaa4",
    rules: [],
    tip: "Keep it tidy; a lamp on the south-east side is good.",
    z: 0,
    h: 2.5
  },
  dress: {
    group: "Bedroom",
    label: "Dressing table / mirror",
    w: 3,
    d: 1.5,
    draw: "box",
    colour: "#d7ccc8",
    rules: [
      {
        by: "face",
        good: [
          "N",
          "E"
        ],
        avoid: [
          "S",
          "W"
        ]
      }
    ],
    tip: "Mirror on the north or east wall, so you face north or east. It should not reflect the bed.",
    z: 0,
    h: 2.5
  },
  desk: {
    group: "Bedroom",
    label: "Study desk",
    w: 4,
    d: 2,
    draw: "box",
    colour: "#bcaaa4",
    rules: [
      {
        by: "face",
        good: [
          "E",
          "N",
          "NE"
        ],
        avoid: [
          "S",
          "SW"
        ]
      }
    ],
    tip: "Sit facing east or north while studying or working.",
    z: 0,
    h: 2.5
  },
  locker: {
    group: "Bedroom",
    label: "Cash locker / tijori",
    w: 2,
    d: 2,
    draw: "ward",
    colour: "#78909c",
    rules: [
      {
        by: "zone",
        good: [
          "SW",
          "S",
          "W"
        ],
        avoid: [
          "NE",
          "SE",
          "C"
        ]
      },
      {
        by: "open",
        good: [
          "N",
          "E"
        ],
        avoid: [
          "S"
        ]
      }
    ],
    tip: "In the south-west, against the south or west wall, so it opens towards north (Kubera).",
    z: 0,
    h: 7
  },
  platform: {
    group: "Kitchen",
    label: "Kitchen platform",
    w: 8,
    d: 2,
    draw: "box",
    colour: "#cfc6bd",
    rules: [],
    tip: "The stove end should be in the south-east of the kitchen, the sink end in the north-east.",
    z: 0,
    h: 2.5
  },
  lplat: {
    group: "Kitchen",
    label: "L-shaped platform",
    w: 8,
    d: 6,
    draw: "lplat",
    colour: "#cfc6bd",
    rules: [],
    tip: "Stove on the east arm in the south-east, sink towards the north-east.",
    z: 0,
    h: 2.8
  },
  stove: {
    group: "Kitchen",
    label: "Gas stove / hob",
    w: 2.5,
    d: 1.8,
    draw: "stove",
    colour: "#4e4e4e",
    rules: [
      {
        by: "room",
        good: [
          "SE"
        ],
        avoid: [
          "NE",
          "N",
          "SW"
        ]
      },
      {
        by: "face",
        good: [
          "E"
        ],
        avoid: [
          "S"
        ]
      }
    ],
    tip: "South-east of the kitchen, so you face east while cooking. Keep it away from the sink and not right under a window.",
    z: 2.8,
    h: 0.25
  },
  chimney: {
    group: "Kitchen",
    label: "Chimney / hood",
    w: 3,
    d: 1.5,
    draw: "box",
    colour: "#9e9e9e",
    rules: [
      {
        by: "room",
        good: [
          "SE",
          "S",
          "E"
        ],
        avoid: [
          "NE"
        ]
      }
    ],
    tip: "Above the stove in the south-east.",
    z: 0,
    h: 2.5
  },
  sink: {
    group: "Kitchen",
    label: "Kitchen sink",
    w: 2.5,
    d: 1.8,
    draw: "sink",
    colour: "#b0bec5",
    rules: [
      {
        by: "room",
        good: [
          "NE",
          "N",
          "E"
        ],
        avoid: [
          "SE",
          "SW"
        ]
      }
    ],
    tip: "North-east of the kitchen, away from the stove (fire and water apart).",
    z: 2.8,
    h: 0.25
  },
  fridge: {
    group: "Kitchen",
    label: "Fridge",
    w: 2.5,
    d: 2.5,
    draw: "fridge",
    colour: "#eceff1",
    rules: [
      {
        by: "room",
        good: [
          "SW",
          "W",
          "S",
          "SE",
          "NW"
        ],
        avoid: [
          "NE"
        ]
      }
    ],
    tip: "South-west, west or south of the kitchen; not in the north-east.",
    z: 0,
    h: 6
  },
  store: {
    group: "Kitchen",
    label: "Store cabinet",
    w: 3,
    d: 2,
    draw: "ward",
    colour: "#a1887f",
    rules: [
      {
        by: "room",
        good: [
          "SW",
          "S",
          "W"
        ],
        avoid: [
          "NE"
        ]
      }
    ],
    tip: "Grain and heavy storage in the south-west or west.",
    z: 0,
    h: 7
  },
  micro: {
    group: "Kitchen",
    label: "Microwave / oven",
    w: 2,
    d: 1.5,
    draw: "box",
    colour: "#757575",
    rules: [
      {
        by: "room",
        good: [
          "SE",
          "S"
        ],
        avoid: [
          "NE"
        ]
      }
    ],
    tip: "Electric appliances in the south-east.",
    z: 0,
    h: 2.5
  },
  purifier: {
    group: "Kitchen",
    label: "Water purifier",
    w: 1.2,
    d: 1,
    draw: "box",
    colour: "#4fc3f7",
    rules: [
      {
        by: "zone",
        good: [
          "N",
          "NE",
          "E"
        ],
        avoid: [
          "SE",
          "S",
          "SW"
        ]
      }
    ],
    tip: "North or north-east. Keep water away from the stove.",
    z: 0,
    h: 2.5
  },
  wc: {
    group: "Bathroom",
    label: "Western toilet (WC)",
    w: 1.5,
    d: 2.3,
    draw: "wc",
    colour: "#f5f5f5",
    rules: [
      {
        by: "sit",
        good: [
          "N",
          "S"
        ],
        avoid: [
          "E",
          "W"
        ]
      }
    ],
    tip: "Place the seat so you face north or south while using it, never east or west.",
    z: 0,
    h: 1.4
  },
  iwc: {
    group: "Bathroom",
    label: "Indian toilet",
    w: 1.6,
    d: 2.2,
    draw: "iwc",
    colour: "#f5f5f5",
    rules: [
      {
        by: "sit",
        good: [
          "N",
          "S"
        ],
        avoid: [
          "E",
          "W"
        ]
      }
    ],
    tip: "Face north or south while using it, never east or west.",
    z: 0,
    h: 0.2
  },
  basin: {
    group: "Bathroom",
    label: "Wash basin",
    w: 2,
    d: 1.5,
    draw: "sink",
    colour: "#eceff1",
    rules: [
      {
        by: "room",
        good: [
          "NE",
          "N",
          "E"
        ],
        avoid: [
          "SW"
        ]
      }
    ],
    tip: "North-east, north or east of the bathroom.",
    z: 2.8,
    h: 0.25
  },
  shower: {
    group: "Bathroom",
    label: "Shower area",
    w: 3,
    d: 3,
    draw: "shower",
    colour: "#b3e5fc",
    rules: [
      {
        by: "room",
        good: [
          "N",
          "E",
          "NE"
        ],
        avoid: []
      }
    ],
    tip: "North or east of the bathroom.",
    z: 0,
    h: 0.08
  },
  tub: {
    group: "Bathroom",
    label: "Bathtub",
    w: 5,
    d: 2.5,
    draw: "tub",
    colour: "#e1f5fe",
    rules: [
      {
        by: "room",
        good: [
          "N",
          "E",
          "NE",
          "W"
        ],
        avoid: [
          "SW"
        ]
      }
    ],
    tip: "North, east or north-east of the bathroom.",
    z: 0,
    h: 1.8
  },
  geyser: {
    group: "Bathroom",
    label: "Geyser",
    w: 1.5,
    d: 1,
    draw: "box",
    colour: "#ffcc80",
    rules: [
      {
        by: "room",
        good: [
          "SE",
          "S",
          "E"
        ],
        avoid: [
          "NE"
        ]
      }
    ],
    tip: "South-east of the bathroom (fire).",
    z: 0,
    h: 2.5
  },
  wm: {
    group: "Bathroom",
    label: "Washing machine",
    w: 2,
    d: 2,
    draw: "wm",
    colour: "#cfd8dc",
    rules: [
      {
        by: "zone",
        good: [
          "NW",
          "SE"
        ],
        avoid: [
          "NE"
        ]
      }
    ],
    tip: "North-west or south-east.",
    z: 0,
    h: 2.8
  },
  mandir: {
    group: "Pooja",
    label: "Devghar / mandir unit",
    w: 2.5,
    d: 1.5,
    draw: "mandir",
    colour: "#f2c14e",
    rules: [
      {
        by: "zone",
        good: [
          "NE",
          "E",
          "N"
        ],
        avoid: [
          "S",
          "SW",
          "SE"
        ]
      },
      {
        by: "face",
        good: [
          "E",
          "N"
        ],
        avoid: [
          "S"
        ]
      }
    ],
    tip: "North-east part of the home; face east or north while praying. Not on a wall shared with a toilet, not under stairs, and better not in a bedroom.",
    z: 0,
    h: 4.5
  },
  mshelf: {
    group: "Pooja",
    label: "Pooja wall shelf",
    w: 2,
    d: 1,
    draw: "mandir",
    colour: "#f7d774",
    rules: [
      {
        by: "zone",
        good: [
          "NE",
          "E",
          "N"
        ],
        avoid: [
          "S",
          "SW",
          "SE"
        ]
      },
      {
        by: "face",
        good: [
          "E",
          "N"
        ],
        avoid: [
          "S"
        ]
      }
    ],
    tip: "On an east or north wall in the north-east part of the home.",
    z: 0,
    h: 4.5
  },
  mdoor: {
    group: "Doors and windows",
    label: "Main door",
    w: 3.5,
    d: 0.5,
    draw: "door",
    colour: "#fff",
    rules: [
      {
        by: "zone",
        good: [
          "N",
          "NE",
          "E"
        ],
        avoid: [
          "S",
          "SW"
        ]
      }
    ],
    tip: "Main door best in north, north-east or east; it should be the largest door and open inwards."
  },
  door: {
    group: "Doors and windows",
    label: "Room door",
    w: 3,
    d: 0.5,
    draw: "door",
    colour: "#fff",
    rules: [],
    tip: "Doors should open inwards and clockwise, without creaking. Use Flip to change the swing."
  },
  ddoor: {
    group: "Doors and windows",
    label: "Double door",
    w: 5,
    d: 0.5,
    draw: "ddoor",
    colour: "#fff",
    rules: [],
    tip: "Two-leaf door, opening inwards."
  },
  window: {
    group: "Doors and windows",
    label: "Window",
    w: 4,
    d: 0.5,
    draw: "window",
    colour: "#bfe3f5",
    rules: [
      {
        by: "zone",
        good: [
          "N",
          "E",
          "NE"
        ],
        avoid: [
          "SW"
        ]
      }
    ],
    tip: "More and bigger windows in the north and east; fewer in the south and west."
  },
  slide: {
    group: "Doors and windows",
    label: "Sliding / balcony door",
    w: 6,
    d: 0.5,
    draw: "slide",
    colour: "#d7ecf7",
    rules: [
      {
        by: "zone",
        good: [
          "N",
          "E",
          "NE"
        ],
        avoid: [
          "SW"
        ]
      }
    ],
    tip: "Balcony openings are best on the north or east."
  },
  vent: {
    group: "Doors and windows",
    label: "Ventilator",
    w: 2,
    d: 0.5,
    draw: "window",
    colour: "#e3f2fd",
    rules: [],
    tip: "Toilet ventilators on the north-west or west wall are fine."
  },
  wallpc: {
    group: "Structure",
    label: "Wall piece",
    w: 6,
    d: 0.5,
    draw: "wall",
    colour: "#3b2e2e",
    rules: [],
    tip: "A ready wall block. For long walls use the Wall tool.",
    z: 0,
    h: 10
  },
  pillar: {
    group: "Structure",
    label: "Column",
    w: 0.75,
    d: 1.25,
    draw: "col",
    colour: "#616161",
    rules: [
      {
        by: "zone",
        good: [],
        avoid: [
          "C"
        ]
      }
    ],
    tip: "Avoid columns in the centre (Brahmasthan).",
    z: 0,
    h: 10
  },
  stair: {
    group: "Structure",
    label: "Staircase (straight)",
    w: 3.5,
    d: 10,
    draw: "stairs",
    colour: "#e0e0e0",
    rules: [
      {
        by: "zone",
        good: [
          "S",
          "SW",
          "W"
        ],
        avoid: [
          "NE",
          "C"
        ]
      }
    ],
    tip: "South, south-west or west, climbing from north to south or east to west.",
    z: 0,
    h: 10
  },
  duct: {
    group: "Structure",
    label: "Shaft / duct",
    w: 2,
    d: 2,
    draw: "duct",
    colour: "#bdbdbd",
    rules: [
      {
        by: "zone",
        good: [],
        avoid: [
          "NE",
          "C"
        ]
      }
    ],
    tip: "Keep shafts away from the north-east and centre.",
    z: 0,
    h: 10
  },
  fan: {
    group: "Electrical",
    label: "Ceiling fan",
    w: 4,
    d: 4,
    draw: "fan",
    colour: "#90a4ae",
    rules: [],
    tip: "Centre it in the room.",
    z: 9.4,
    h: 0.3
  },
  light: {
    group: "Electrical",
    label: "Light point",
    w: 0.8,
    d: 0.8,
    draw: "light",
    colour: "#fff59d",
    rules: [],
    tip: "Bright light in the north-east and centre.",
    z: 9.7,
    h: 0.2
  },
  switch: {
    group: "Electrical",
    label: "Switch board",
    w: 1,
    d: 0.4,
    draw: "box",
    colour: "#eeeeee",
    rules: [],
    tip: "Near the door on the latch side.",
    z: 0,
    h: 2.5
  },
  ac: {
    group: "Electrical",
    label: "AC unit",
    w: 3,
    d: 1,
    draw: "ac",
    colour: "#e0e0e0",
    rules: [
      {
        by: "zone",
        good: [
          "SE",
          "NW",
          "W",
          "S"
        ],
        avoid: [
          "NE"
        ]
      }
    ],
    tip: "Electrical items lean to the south-east or north-west.",
    z: 7,
    h: 1
  },
  panel: {
    group: "Electrical",
    label: "Inverter / DB panel",
    w: 1.5,
    d: 1,
    draw: "box",
    colour: "#ffb74d",
    rules: [
      {
        by: "zone",
        good: [
          "SE"
        ],
        avoid: [
          "NE"
        ]
      }
    ],
    tip: "South-east (fire zone); never in the north-east.",
    z: 0,
    h: 2.5
  },
  plant: {
    group: "Outdoor and other",
    label: "Plant / Tulsi",
    w: 1.5,
    d: 1.5,
    draw: "plant",
    colour: "#5aa469",
    rules: [
      {
        by: "zone",
        good: [
          "N",
          "E",
          "NE"
        ],
        avoid: [
          "SW",
          "S"
        ]
      }
    ],
    tip: "North, east or north-east, in sunlight. No thorny plants inside.",
    z: 0,
    h: 2.5
  },
  aqua: {
    group: "Outdoor and other",
    label: "Aquarium",
    w: 3,
    d: 1.5,
    draw: "aqua",
    colour: "#4fc3f7",
    rules: [
      {
        by: "zone",
        good: [
          "NE",
          "N",
          "E"
        ],
        avoid: [
          "S",
          "SW",
          "SE"
        ]
      }
    ],
    tip: "North-east, north or east of the living room.",
    z: 2.5,
    h: 1.5
  },
  tank: {
    group: "Outdoor and other",
    label: "Overhead water tank",
    w: 4,
    d: 4,
    draw: "tank",
    colour: "#90caf9",
    rules: [
      {
        by: "zone",
        good: [
          "SW",
          "W",
          "S"
        ],
        avoid: [
          "NE",
          "SE",
          "C"
        ]
      }
    ],
    tip: "Overhead tanks in the south-west or west; underground water in the north-east.",
    z: 0,
    h: 4
  },
  car: {
    group: "Outdoor and other",
    label: "Car",
    w: 6,
    d: 14,
    draw: "car",
    colour: "#b0bec5",
    rules: [
      {
        by: "zone",
        good: [
          "NW",
          "SE"
        ],
        avoid: [
          "NE",
          "SW"
        ]
      }
    ],
    tip: "Park in the north-west or south-east.",
    z: 0,
    h: 4.6
  },
  bike: {
    group: "Outdoor and other",
    label: "Two-wheeler",
    w: 2.5,
    d: 6,
    draw: "box",
    colour: "#b0bec5",
    rules: [
      {
        by: "zone",
        good: [
          "NW",
          "SE"
        ],
        avoid: [
          "NE"
        ]
      }
    ],
    tip: "North-west or south-east.",
    z: 0,
    h: 2.5
  },
  sock: {
    group: "Electrical",
    label: "Socket 6A",
    w: 0.5,
    d: 0.3,
    draw: "sock",
    colour: "#ffffff",
    rules: [],
    tip: "About 1 ft above floor, or 3.5 ft at counters and desks."
  },
  psock: {
    group: "Electrical",
    label: "Power socket 16A",
    w: 0.6,
    d: 0.3,
    draw: "sock",
    colour: "#ffe0b2",
    rules: [],
    tip: "For geyser, fridge, microwave and washing machine; on its own circuit."
  },
  acpt: {
    group: "Electrical",
    label: "AC point",
    w: 0.6,
    d: 0.3,
    draw: "sock",
    colour: "#bbdefb",
    rules: [],
    tip: "About 7 ft high, next to the AC unit, on a 16A or 20A circuit."
  },
  tvpt: {
    group: "Electrical",
    label: "TV / data point",
    w: 0.6,
    d: 0.3,
    draw: "sock",
    colour: "#d1c4e9",
    rules: [],
    tip: "Behind the TV unit, about 1.5 ft above floor, with power beside it."
  },
  meter: {
    group: "Electrical",
    label: "Electric meter",
    w: 1.2,
    d: 0.6,
    draw: "box",
    colour: "#ffcc80",
    rules: [
      {
        by: "zone",
        good: [
          "SE",
          "E",
          "S"
        ],
        avoid: [
          "NE",
          "SW"
        ]
      }
    ],
    tip: "Meter and DB in the south-east (Agni). Never in the north-east.",
    z: 0,
    h: 2.5
  },
  inlet: {
    group: "Plumbing",
    label: "Water inlet / main valve",
    w: 0.7,
    d: 0.7,
    draw: "valve",
    colour: "#1e88e5",
    rules: [
      {
        by: "zone",
        good: [
          "NE",
          "N",
          "E"
        ],
        avoid: [
          "SW",
          "SE",
          "S"
        ]
      }
    ],
    tip: "Bring water in from the north-east, north or east."
  },
  trap: {
    group: "Plumbing",
    label: "Floor trap / drain",
    w: 0.5,
    d: 0.5,
    draw: "trap",
    colour: "#9e9e9e",
    rules: [],
    tip: "Slope the floor 1:100 towards it; keep it away from the door."
  },
  outlet: {
    group: "Plumbing",
    label: "Drain outlet (to outside)",
    w: 0.6,
    d: 0.6,
    draw: "trap",
    colour: "#795548",
    rules: [
      {
        by: "zone",
        good: [
          "N",
          "E",
          "NW",
          "W"
        ],
        avoid: [
          "SW",
          "S"
        ]
      }
    ],
    tip: "Waste water should leave towards the north, east or north-west; avoid the south-west."
  },
  wmpt: {
    group: "Plumbing",
    label: "Washing machine point",
    w: 0.6,
    d: 0.4,
    draw: "valve",
    colour: "#90caf9",
    rules: [
      {
        by: "zone",
        good: [
          "NW",
          "SE",
          "W"
        ],
        avoid: [
          "NE"
        ]
      }
    ],
    tip: "Tap and drain together, north-west or south-east."
  },
  sump: {
    group: "Plumbing",
    label: "Underground sump",
    w: 6,
    d: 4,
    draw: "box",
    colour: "#64b5f6",
    rules: [
      {
        by: "zone",
        good: [
          "NE",
          "N",
          "E"
        ],
        avoid: [
          "SW",
          "SE",
          "C"
        ]
      }
    ],
    tip: "Underground water belongs in the north-east, north or east.",
    z: 0,
    h: 2.5
  },
  septic: {
    group: "Plumbing",
    label: "Septic tank",
    w: 6,
    d: 4,
    draw: "box",
    colour: "#a1887f",
    rules: [
      {
        by: "zone",
        good: [
          "NW",
          "W"
        ],
        avoid: [
          "NE",
          "SW",
          "C",
          "E"
        ]
      }
    ],
    tip: "North-west is preferred; never in the north-east or south-west.",
    z: 0,
    h: 2.5
  },
  bore: {
    group: "Plumbing",
    label: "Borewell",
    w: 1,
    d: 1,
    draw: "tank",
    colour: "#4fc3f7",
    rules: [
      {
        by: "zone",
        good: [
          "NE",
          "N",
          "E"
        ],
        avoid: [
          "SW",
          "SE",
          "S"
        ]
      }
    ],
    tip: "North-east is ideal for a borewell.",
    z: 0,
    h: 4
  },
  custom: {
    group: "Outdoor and other",
    label: "Custom item",
    w: 3,
    d: 2,
    draw: "box",
    colour: "#cfd8dc",
    rules: [],
    tip: "Rename it and set any size or colour you need.",
    z: 0,
    h: 2.5
  }
};

export const MARKERS: Record<string, MarkerDef> = {
  door: {
    label: "Main door",
    by: "zone",
    good: [
      "N",
      "NE",
      "E"
    ],
    avoid: [
      "S",
      "SW"
    ],
    tip: "Best in north, north-east or east. Keep it the biggest door, well lit, no shoes in front."
  },
  clock: {
    label: "Wall clock",
    by: "wall",
    good: [
      "N",
      "E"
    ],
    avoid: [
      "S",
      "SW"
    ],
    tip: "Hang on a north or east wall. Not on the south wall or above a door. Keep it working."
  },
  mirror: {
    label: "Mirror",
    by: "wall",
    good: [
      "N",
      "E"
    ],
    avoid: [
      "S",
      "W",
      "SW"
    ],
    tip: "North or east wall. It should not face the bed."
  },
  dustbin: {
    label: "Dustbin",
    by: "zone",
    good: [
      "NW",
      "W"
    ],
    avoid: [
      "NE",
      "N",
      "E"
    ],
    tip: "North-west or west. Never in the north-east."
  },
  water: {
    label: "Drinking water",
    by: "zone",
    good: [
      "N",
      "NE"
    ],
    avoid: [
      "SE",
      "S",
      "SW"
    ],
    tip: "North or north-east. Keep water away from the stove."
  },
  devghar: {
    label: "Devghar",
    by: "zone",
    good: [
      "NE"
    ],
    avoid: [
      "S",
      "SW",
      "SE"
    ],
    tip: "North-east corner is ideal, east or north next."
  },
  locker: {
    label: "Cash locker",
    by: "zone",
    good: [
      "SW",
      "S",
      "W"
    ],
    avoid: [
      "NE",
      "SE",
      "C"
    ],
    tip: "South-west, opening towards north."
  },
  bedhead: {
    label: "Bed headboard",
    by: "wall",
    good: [
      "S",
      "E"
    ],
    avoid: [
      "N"
    ],
    tip: "Head towards south or east; never north."
  },
  stove: {
    label: "Gas stove",
    by: "room",
    good: [
      "SE"
    ],
    avoid: [
      "NE",
      "N",
      "SW"
    ],
    tip: "South-east of the kitchen, facing east."
  },
  tv: {
    label: "TV",
    by: "zone",
    good: [
      "SE",
      "E"
    ],
    avoid: [
      "NE",
      "SW"
    ],
    tip: "South-east or east."
  },
  wardrobe: {
    label: "Heavy wardrobe",
    by: "room",
    good: [
      "SW",
      "S",
      "W"
    ],
    avoid: [
      "NE",
      "C"
    ],
    tip: "South-west of the room."
  },
  desk: {
    label: "Study desk",
    by: "wall",
    good: [
      "E",
      "N"
    ],
    avoid: [
      "S",
      "SW"
    ],
    tip: "East or north wall."
  },
  tulsi: {
    label: "Tulsi",
    by: "zone",
    good: [
      "N",
      "E",
      "NE"
    ],
    avoid: [
      "SW",
      "S"
    ],
    tip: "North, east or north-east."
  },
  shoes: {
    label: "Shoe rack",
    by: "zone",
    good: [
      "W",
      "NW"
    ],
    avoid: [
      "NE",
      "E"
    ],
    tip: "West or north-west."
  }
};

export const WALL_TYPES: Record<string, WallTypeDef> = {
  brick9: {
    label: "Brick wall 9″ (230 mm)",
    t: 0.75,
    hatch: "brick",
    colour: "#e2a68c",
    cut: "heavy",
    advice: "Outer walls and older buildings often carry load on 9″ brick. Any opening needs a lintel and an engineer’s OK."
  },
  brick45: {
    label: "Brick partition 4.5″ (115 mm)",
    t: 0.375,
    hatch: "brick",
    colour: "#e8b49c",
    cut: "light",
    advice: "A partition in most RCC-frame flats, not load-bearing. It can be cut; add a lintel over the opening and check for hidden wiring and pipes."
  },
  aac6: {
    label: "AAC block 6″ (150 mm)",
    t: 0.5,
    hatch: "aac",
    colour: "#ece6d6",
    cut: "light",
    advice: "Lightweight block, not load-bearing. Cuts cleanly with a saw; add a lintel above openings."
  },
  aac8: {
    label: "AAC block 8″ (200 mm)",
    t: 0.667,
    hatch: "aac",
    colour: "#ece6d6",
    cut: "light",
    advice: "Lightweight block, usually not load-bearing. Cuts cleanly; add a lintel above openings."
  },
  rcc: {
    label: "RCC / concrete (shear wall)",
    t: 0.5,
    hatch: "rcc",
    colour: "#a8a8a8",
    cut: "structural",
    advice: "Structural: it holds up the building. Do not cut or core it without a structural engineer’s design and society approval."
  },
  stone: {
    label: "Stone masonry 12″",
    t: 1,
    hatch: "stone",
    colour: "#b9ae9c",
    cut: "heavy",
    advice: "Heavy and often load-bearing. Get a structural engineer before cutting."
  },
  gyp: {
    label: "Gypsum / POP drywall",
    t: 0.33,
    hatch: "gyp",
    colour: "#f6f6f2",
    cut: "easy",
    advice: "Light board on a metal frame: easy to cut, move or remove. Use moisture-resistant board in wet areas."
  },
  wood: {
    label: "Wooden / board partition",
    t: 0.25,
    hatch: "wood",
    colour: "#d4a873",
    cut: "easy",
    advice: "Easy to cut and rebuild."
  },
  glass: {
    label: "Glass partition",
    t: 0.12,
    hatch: "glass",
    colour: "#cfe9f7",
    cut: "easy",
    advice: "Glass is not cut on site: order a new toughened panel to size."
  }
};

/** Service runs, as in the prototype. */
export const LINE_STYLES: Record<import('../geometry/types').LineKind, import('./types').LineStyleDef> = {
  elec: { label: 'Electrical conduit', colour: '#f9a825', dash: '6 4', width: 2, tag: 'E' },
  water: { label: 'Cold water (CPVC)', colour: '#1e88e5', dash: '', width: 2.5, tag: 'CW' },
  hot: { label: 'Hot water (CPVC)', colour: '#e53935', dash: '', width: 2.5, tag: 'HW' },
  drain: { label: 'Drain / waste (PVC)', colour: '#6d4c41', dash: '10 5', width: 3.5, tag: 'D' },
  gas: { label: 'Gas pipe (PNG)', colour: '#ff8f00', dash: '10 3 2 3', width: 2.5, tag: 'G' },
  data: { label: 'Data / TV cable', colour: '#8e24aa', dash: '2 3', width: 1.5, tag: 'TV' },
};
