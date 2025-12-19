
export const BALL_RADIUS = 12;
export const FRICTION = 0.98;
export const ACCEL_FACTOR = 0.15;
export const MAX_VELOCITY = 15;

export const LEVELS = [
  {
    walls: [
      { x: 50, y: 150, width: 250, height: 20 },
      { x: 100, y: 300, width: 250, height: 20 },
    ],
    holes: [
      { x: 300, y: 500, radius: 25, type: 'goal' },
      { x: 50, y: 250, radius: 20, type: 'trap' },
    ]
  },
  {
    walls: [
      { x: 0, y: 100, width: 200, height: 20 },
      { x: 150, y: 250, width: 250, height: 20 },
      { x: 0, y: 400, width: 200, height: 20 },
    ],
    holes: [
      { x: 350, y: 50, radius: 25, type: 'goal' },
      { x: 200, y: 180, radius: 20, type: 'trap' },
      { x: 100, y: 330, radius: 20, type: 'trap' },
    ]
  }
];
