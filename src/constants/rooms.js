export const ROOMS = [
  {
    id: 'bce_a2_101',
    name: 'BCE (A2-101)',
    capacity: 60,
    type: 'ห้องเรียน / สัมมนาขนาดใหญ่',
    equipment: ['Projector', 'Smart Board', 'ไมโครโฟน', 'Wi-Fi'],
  },
  {
    id: 'consult_1',
    name: 'Consult 1',
    capacity: 8,
    type: 'ห้องให้คำปรึกษาธุรกิจ',
    equipment: ['TV Screen', 'Whiteboard', 'Wi-Fi'],
  },
  {
    id: 'consult_2',
    name: 'Consult 2',
    capacity: 8,
    type: 'ห้องให้คำปรึกษาธุรกิจ',
    equipment: ['TV Screen', 'Whiteboard', 'Wi-Fi'],
  },
  {
    id: 'consult_3',
    name: 'Consult 3',
    capacity: 10,
    type: 'ห้องให้คำปรึกษาธุรกิจ / ประชุมกลุ่มย่อย',
    equipment: ['TV Screen', 'Whiteboard', 'Wi-Fi'],
  },
  {
    id: 'meeting_room_3f',
    name: 'ห้องประชุมชั้น 3',
    capacity: 25,
    type: 'ห้องประชุมคณะ',
    equipment: ['Conference Cam', 'Projector', 'Whiteboard', 'Wi-Fi'],
  },
];

export const SLOTS = [
  {
    id: 'morning',
    label: 'ช่วงเช้า',
    timeRange: '08:00–12:00',
  },
  {
    id: 'afternoon',
    label: 'ช่วงบ่าย',
    timeRange: '13:00–17:00',
  },
];

export const ROOM_BY_ID = Object.fromEntries(ROOMS.map((room) => [room.id, room]));

export const SLOT_BY_ID = Object.fromEntries(SLOTS.map((slot) => [slot.id, slot]));

export function buildBookingKey(roomId, bookingDate, slotId) {
  return `${roomId}_${bookingDate}_${slotId}`;
}
