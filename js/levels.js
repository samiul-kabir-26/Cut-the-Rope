export const STAGE = {
  width: 480,
  height: 640
};

export const LEVELS = [
  {
    id: 1,
    name: 'First Bite',
    hint: 'Swipe across the rope to drop the candy into Munchy!',
    candy: { x: 240, y: 200 },
    goal: { x: 240, y: 555 },
    ropes: [
      { ax: 240, ay: 82, length: 118 }
    ],
    stars: [
      { x: 240, y: 295 },
      { x: 240, y: 380 },
      { x: 240, y: 465 }
    ],
    bubbles: [],
    cushions: [],
    hooks: [],
    bumpers: [],
    spikes: []
  },
  {
    id: 2,
    name: 'Twin Swing',
    hint: 'Cut the left rope first to swing through the stars, then cut the right!',
    candy: { x: 185, y: 220 },
    goal: { x: 300, y: 555 },
    ropes: [
      { ax: 130, ay: 86, length: 145 },
      { ax: 300, ay: 86, length: 176 }
    ],
    stars: [
      { x: 215, y: 246 },
      { x: 300, y: 262 },
      { x: 300, y: 425 }
    ],
    bubbles: [],
    cushions: [],
    hooks: [],
    bumpers: [],
    spikes: []
  },
  {
    id: 3,
    name: 'Bubble Lift',
    hint: 'Drop into the bubble to float up, then tap the bubble to pop!',
    candy: { x: 145, y: 215 },
    goal: { x: 320, y: 555 },
    ropes: [
      { ax: 145, ay: 88, length: 127 }
    ],
    stars: [
      { x: 145, y: 310 },
      { x: 235, y: 235 },
      { x: 320, y: 420 }
    ],
    bubbles: [
      { x: 145, y: 365 }
    ],
    cushions: [
      { x: 80, y: 225, dir: 'right' }
    ],
    hooks: [],
    bumpers: [],
    spikes: []
  },
  {
    id: 4,
    name: 'Air Gust',
    hint: 'Tap the air cushion to blow the swinging candy across!',
    candy: { x: 150, y: 245 },
    goal: { x: 345, y: 555 },
    ropes: [
      { ax: 150, ay: 90, length: 155 }
    ],
    stars: [
      { x: 230, y: 235 },
      { x: 315, y: 210 },
      { x: 345, y: 405 }
    ],
    bubbles: [],
    cushions: [
      { x: 66, y: 245, dir: 'right' }
    ],
    hooks: [
      { x: 345, y: 120, radius: 130 }
    ],
    bumpers: [],
    spikes: []
  },
  {
    id: 5,
    name: 'Hook Transfer',
    hint: 'Swing right into the dashed ring to latch onto the second rope!',
    candy: { x: 115, y: 205 },
    goal: { x: 350, y: 555 },
    ropes: [
      { ax: 160, ay: 82, length: 132 }
    ],
    stars: [
      { x: 205, y: 208 },
      { x: 300, y: 230 },
      { x: 350, y: 410 }
    ],
    bubbles: [],
    cushions: [],
    hooks: [
      { x: 350, y: 110, radius: 135 }
    ],
    bumpers: [],
    spikes: []
  },
  {
    id: 6,
    name: 'Spike Gauntlet',
    hint: 'Float past the spikes inside the bubble, blow right, and pop!',
    candy: { x: 120, y: 220 },
    goal: { x: 360, y: 555 },
    ropes: [
      { ax: 120, ay: 82, length: 138 }
    ],
    stars: [
      { x: 120, y: 315 },
      { x: 240, y: 165 },
      { x: 360, y: 390 }
    ],
    bubbles: [
      { x: 120, y: 345 }
    ],
    cushions: [
      { x: 64, y: 165, dir: 'right' }
    ],
    hooks: [],
    bumpers: [],
    spikes: [
      { x1: 185, y1: 375, x2: 285, y2: 375 }
    ]
  },
  {
    id: 7,
    name: 'Bouncy Bank',
    hint: 'Drop onto the spring pad to bounce right into the catch ring!',
    candy: { x: 125, y: 195 },
    goal: { x: 360, y: 555 },
    ropes: [
      { ax: 125, ay: 80, length: 115 }
    ],
    stars: [
      { x: 125, y: 300 },
      { x: 245, y: 295 },
      { x: 360, y: 425 }
    ],
    bubbles: [],
    cushions: [],
    hooks: [
      { x: 360, y: 155, radius: 145 }
    ],
    bumpers: [
      { x: 135, y: 430, width: 110, angle: 0.38 }
    ],
    spikes: [
      { x1: 205, y1: 485, x2: 290, y2: 485 }
    ]
  },
  {
    id: 8,
    name: 'Sweet Finale',
    hint: 'Combine ropes, bubble lift, air gust, and hook transfer!',
    candy: { x: 110, y: 185 },
    goal: { x: 370, y: 555 },
    ropes: [
      { ax: 110, ay: 78, length: 108 },
      { ax: 215, ay: 95, length: 138 }
    ],
    stars: [
      { x: 150, y: 335 },
      { x: 270, y: 175 },
      { x: 370, y: 425 }
    ],
    bubbles: [
      { x: 150, y: 390 }
    ],
    cushions: [
      { x: 75, y: 170, dir: 'right' }
    ],
    hooks: [
      { x: 370, y: 120, radius: 128 }
    ],
    bumpers: [],
    spikes: [
      { x1: 225, y1: 350, x2: 310, y2: 350 }
    ]
  }
];
