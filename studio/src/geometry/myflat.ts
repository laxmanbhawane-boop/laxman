import type { Dim, Item, Marker, PlanDoc, Room, RoomType } from './types';
import { emptyFloor, OUTER, PARTITION } from './sample';
import { wallsFromRooms } from './walls';
import { idMaker } from './sample';
import { hostOpening } from './items';
import { FURNITURE } from '../library/catalogue';

/**
 * Flat H903, 9th floor, rebuilt from the owner's drawing in the first prototype
 * (a screenshot, not the saved file). Inside sizes printed on that drawing are
 * kept exactly: master bedroom and bedroom 10′ × 10′, kitchen 10′ × 11′2″,
 * living room 13′ × 17′2″, balcony 6′ × 7′. Rooms with no size on the drawing
 * (the two strips, passage, utility, window bay, lobby) are estimated from the
 * picture and named so they can be checked on site. Corrected: one 4½″
 * partition between neighbouring rooms, 9″ outer walls, no doubled walls.
 */
export const MY_FLAT_ASSUMPTIONS = [
  'Sizes of the strips beside the master bedroom, the centre passage, utility and lobby are estimated from the picture.',
  'The two narrow strips left of the master bedroom had no name; they are marked "check on site" (duct, dry area or bath).',
  'Positions are read from the picture, so gaps between rooms are set to a standard 4½″ partition.',
  'North is taken as straight up, as in your drawing. Confirm it with a compass inside the flat.',
  'The main door is on the west wall of the lobby, where your drawing shows it (you said the door faces west).',
  'The south-west corner outside the lobby is left open, as on your drawing.',
];

export function myFlatPlan(): PlanDoc {
  const P = PARTITION;
  const ft = (f: number, i = 0) => f + i / 12;
  const id = idMaker('r');
  const R = (type: RoomType, label: string, x: number, y: number, w: number, h: number): Room => ({ id: id(), type, label, x, y, w, h });

  const master = R('master', 'Master bedroom', 0, 0, 10, 10);
  const stripA = R('utility', 'Strip A (check on site)', -3.375 - P, 0, 3.375, 10);
  const stripB = R('utility', 'Strip B (check on site)', -3.375 - P, 10 + P, 3.375, 10);
  const passage = R('passage', 'Passage', 0, 10 + P, 4.5, 10);
  const bedroom = R('bed', 'Bedroom', 4.5 + P, 10 + P, 10, 10);
  const living = R('living', 'Living room', stripB.x + 1.75, 20 + 2 * P, 13, ft(17, 2));
  // The kitchen lines up with the living room, so the partitions meet in a clean cross.
  const kitchen = R('kitchen', 'Kitchen', living.x - P - 10, living.y, 10, ft(11, 2));
  // Utility shares the kitchen's west edge and runs up to the strip, as drawn.
  const utility = R('utility', 'Utility / wash area', kitchen.x, kitchen.y - P - 2.5, stripB.x - P - kitchen.x, 2.5);
  // Balcony on the south-east, beside the living room and level with its south wall.
  const balcony = R('balcony', 'Balcony', living.x + living.w + P, living.y + living.h - 7, 6, 7);
  // Lobby under the east half of the kitchen, ending level with the living room;
  // the south-west corner of the outline is cut away, as on the drawing.
  const lobbyY = kitchen.y + kitchen.h + P;
  const lobby = R('passage', 'Passage / lobby', kitchen.x + 5, lobbyY, 5, living.y + living.h - lobbyY);
  const rooms = [master, stripA, stripB, passage, bedroom, utility, kitchen, living, balcony, lobby];

  const floor = { ...emptyFloor('f1', '9th floor'), rooms, walls: wallsFromRooms(rooms, OUTER, idMaker('w')) };
  const iid = idMaker('i');
  const item = (kind: string, x: number, y: number, rot = 0): Item => {
    const F = FURNITURE[kind]!;
    return { id: iid(), kind, x, y, w: F.w, d: F.d, rot };
  };
  const items: Item[] = [
    // Kitchen, as on your drawing: L-shaped platform on the west and south, stove and sink on the west side, fridge on the east.
    item('lplat', kitchen.x + 4.1, kitchen.y + kitchen.h - 3.1, 180),
    item('stove', kitchen.x + 1, kitchen.y + 5.5, 90),
    item('sink', kitchen.x + 1, kitchen.y + 2, 90),
    item('fridge', kitchen.x + 8.6, kitchen.y + 5.5, 270),
    // Living room: a 3-seater against the west wall, one along the north wall at the east end,
    // window seating along the east wall, and the TV unit on the south wall.
    item('sofa3', living.x + 1.6, living.y + 8.5, 270),
    item('sofa3', living.x + 8.8, living.y + 1.6, 0),
    { ...item('diwan', 0, 0, 90), w: 5.5, d: 2.2, x: living.x + living.w - 1.15, y: living.y + 6.5, label: 'Window seating' },
    item('tv', living.x + 5.5, living.y + living.h - 0.8, 180),
    // Wardrobe in the bedroom's north-east corner, as drawn.
    { ...item('ward', 0, 0, 0), w: 4, x: bedroom.x + bedroom.w - 2.1, y: bedroom.y + 1.05 },
  ];
  // Main door on the west wall of the lobby, near its south end, opening inwards.
  const door = hostOpening({ id: iid(), kind: 'mdoor', x: lobby.x - P / 2, y: lobby.y + lobby.h - 2.2, w: 3, d: P, rot: 90 }, floor.walls).item;
  items.push(door);
  const marks: Marker[] = [{ id: 'm1', kind: 'door', x: door.x, y: door.y }];
  const dims: Dim[] = [
    { id: 'd1', x1: living.x, y1: living.y + living.h, x2: living.x + living.w, y2: living.y + living.h, off: -1.6 },
    { id: 'd2', x1: living.x + living.w, y1: living.y, x2: living.x + living.w, y2: living.y + living.h, off: 7.8 },
    { id: 'd3', x1: kitchen.x, y1: kitchen.y, x2: kitchen.x, y2: kitchen.y + kitchen.h, off: -1.8 },
    { id: 'd4', x1: master.x, y1: master.y, x2: master.x + master.w, y2: master.y, off: 1.8 },
  ];
  return { v: 2, name: 'Flat H903, 9th floor (from your drawing)', flatNo: 'H903', units: 'ft', north: 0, wallT: OUTER, floors: [{ ...floor, items, marks, dims }] };
}
