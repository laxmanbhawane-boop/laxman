import type { Item, Marker, PlanDoc, Room, RoomType } from './types';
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
  'Sizes of the strips beside the master bedroom, the centre passage, utility, window-seating bay and lobby are estimated from the picture.',
  'The two narrow strips left of the master bedroom had no name; they are marked "check on site" (duct, dry area or bath).',
  'Positions are read from the picture, so gaps between rooms are set to a standard 4½″ partition.',
  'North is taken as straight up, as in your drawing. Confirm it with a compass inside the flat.',
  'The main door is placed on the west wall of the lobby, as you said the door faces west.',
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
  const living = R('living', 'Living room', stripB.x, 20 + 2 * P, 13, ft(17, 2));
  // The kitchen lines up with the living room, so the partitions meet in a clean cross.
  const kitchen = R('kitchen', 'Kitchen', stripB.x - P - 10, 20 + 2 * P, 10, ft(11, 2));
  const utility = R('utility', 'Utility / wash area', kitchen.x, kitchen.y - P - 2.5, 10, 2.5);
    const bay = R('living', 'Window seating bay', living.x + 13 + P, living.y, 3.5, 6.75);
  const balcony = R('balcony', 'Balcony', living.x + 13 + P, living.y + ft(17, 2) - 7 - 1.25, 6, 7);
  // The lobby ends level with the living room, so the outer wall runs straight.
  const lobby = R('passage', 'Passage / lobby', kitchen.x, kitchen.y + kitchen.h + P, 10, living.y + living.h - (kitchen.y + kitchen.h + P));
  const rooms = [master, stripA, stripB, passage, bedroom, utility, kitchen, living, bay, balcony, lobby];

  const floor = { ...emptyFloor('f1', '9th floor'), rooms, walls: wallsFromRooms(rooms, OUTER, idMaker('w')) };
  const iid = idMaker('i');
  const item = (kind: string, x: number, y: number, rot = 0): Item => {
    const F = FURNITURE[kind]!;
    return { id: iid(), kind, x, y, w: F.w, d: F.d, rot };
  };
  const items: Item[] = [
    // Kitchen, as on your drawing: L-shaped platform on the west and south, stove and sink on the west side.
    item('lplat', kitchen.x + 4.1, kitchen.y + kitchen.h - 3.1, 180),
    item('stove', kitchen.x + 1, kitchen.y + 5.5, 90),
    item('sink', kitchen.x + 1, kitchen.y + 2, 90),
    item('fridge', kitchen.x + 8.5, kitchen.y + 4.5, 270),
    // Living room: a 3-seater against the west wall and one along the north wall.
    item('sofa3', living.x + 1.6, living.y + 9, 270),
    item('sofa3', living.x + 8.5, living.y + 1.6, 0),
    // Window seating in the bay.
    item('diwan', bay.x + 1.6, bay.y + 3.4, 90),
    // Wardrobe in the bedroom's north-east corner, as drawn.
    { ...item('ward', 0, 0, 0), w: 4, x: bedroom.x + bedroom.w - 2.1, y: bedroom.y + 1.05 },
  ];
  // Main door on the west wall of the lobby, opening inwards; it is seated in the wall.
  const door = hostOpening({ id: iid(), kind: 'mdoor', x: lobby.x - OUTER / 2, y: lobby.y + 3, w: 3.5, d: OUTER, rot: 90 }, floor.walls).item;
  items.push(door);
  const marks: Marker[] = [{ id: 'm1', kind: 'door', x: door.x, y: door.y }];
  return { v: 2, name: 'Flat H903, 9th floor (from your drawing)', units: 'ft', north: 0, wallT: OUTER, floors: [{ ...floor, items, marks }] };
}
