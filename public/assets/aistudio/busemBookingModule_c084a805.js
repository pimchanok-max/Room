/**
 * BUSEM Room Booking & AI Assistant Module
 * สำหรับคณะการสร้างเจ้าของธุรกิจและการบริหารกิจการ มหาวิทยาลัยกรุงเทพ (BUSEM)
 * รองรับการเชื่อมต่อ BU AI Endpoint (https://model.bu.ac.th/v1)
 */

// 1. ข้อมูลห้องประชุมและห้องเรียนทั้งหมด 5 ห้อง
export const BUSEM_ROOMS = [
  { id: 'bce-a2-101', name: 'ห้อง BCE (A2-101)', capacity: 60, type: 'ห้องเรียน / สัมมนาขนาดใหญ่', equipment: ['Projector', 'Smart Board', 'ไมโครโฟน', 'Wi-Fi'] },
  { id: 'consult-1', name: 'ห้อง Consult 1', capacity: 8, type: 'ห้องให้คำปรึกษาธุรกิจ', equipment: ['TV Screen', 'Whiteboard', 'Wi-Fi'] },
  { id: 'consult-2', name: 'ห้อง Consult 2', capacity: 8, type: 'ห้องให้คำปรึกษาธุรกิจ', equipment: ['TV Screen', 'Whiteboard', 'Wi-Fi'] },
  { id: 'consult-3', name: 'ห้อง Consult 3', capacity: 10, type: 'ห้องให้คำปรึกษาธุรกิจ / ประชุมกลุ่มย่อย', equipment: ['TV Screen', 'Whiteboard', 'Wi-Fi'] },
  { id: 'meeting-3f', name: 'ห้องประชุมชั้น 3', capacity: 25, type: 'ห้องประชุมคณะ', equipment: ['Conference Cam', 'Projector', 'Whiteboard', 'Wi-Fi'] },
];

// 2. ช่วงเวลาที่เปิดให้จอง
export const TIME_SLOTS = [
  { id: 'morning', label: 'ช่วงเช้า (08:00 - 12:00 น.)', start: '08:00', end: '12:00' },
  { id: 'afternoon', label: 'ช่วงบ่าย (13:00 - 17:00 น.)', start: '13:00', end: '17:00' },
];

// 3. ฟังก์ชันตรวจสอบสิทธิ์อีเมลมหาวิทยาลัยกรุงเทพ (@bu.ac.th และ @bu.net)
export function validateBUEmail(email) {
  if (!email || typeof email !== 'string') {
    return { valid: false, role: null, message: 'กรุณากรอกอีเมล' };
  }
  const normalized = email.trim().toLowerCase();
  if (normalized.endsWith('@bu.ac.th')) {
    return { valid: true, role: 'lecturer', roleLabel: 'อาจารย์ผู้สอน', email: normalized };
  }
  if (normalized.endsWith('@bu.net')) {
    return { valid: true, role: 'student', roleLabel: 'นักศึกษา', email: normalized };
  }
  return {
    valid: false,
    role: null,
    message: 'กรุณาใช้อีเมลของมหาวิทยาลัยกรุงเทพ (@bu.ac.th หรือ @bu.net) เท่านั้น',
  };
}

// 4. คลาสจัดการระบบการจองห้อง (ป้องกันการจองซ้ำ & รองรับการยกเลิก)
export class BusemsRoomBookingManager {
  constructor(initialBookings = []) {
    this.bookings = [...initialBookings];
  }

  getAllBookings() {
    return [...this.bookings];
  }

  isSlotAvailable(roomId, date, slotId) {
    return !this.bookings.some(
      (b) => b.roomId === roomId && b.date === date && b.slotId === slotId
    );
  }

  getRoomStatusByDate(date) {
    return BUSEM_ROOMS.map((room) => {
      const slots = TIME_SLOTS.map((slot) => {
        const booking = this.bookings.find(
          (b) => b.roomId === room.id && b.date === date && b.slotId === slot.id
        );
        return {
          ...slot,
          isBooked: Boolean(booking),
          booking: booking || null,
        };
      });
      return { ...room, slots };
    });
  }

  bookRoom({ roomId, date, slotId, userName, userEmail, userRole, purpose = '' }) {
    const room = BUSEM_ROOMS.find((r) => r.id === roomId);
    if (!room) throw new Error('ไม่พบข้อมูลห้องที่เลือก');

    const slot = TIME_SLOTS.find((s) => s.id === slotId);
    if (!slot) throw new Error('ไม่พบช่วงเวลาที่เลือก');

    if (!this.isSlotAvailable(roomId, date, slotId)) {
      throw new Error(`ไม่สามารถจองได้ เนื่องจาก${room.name} ใน${slot.label} วันที่ ${date} ถูกจองไปแล้ว`);
    }

    const newBooking = {
      id: `bk_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
      roomId: room.id,
      roomName: room.name,
      date,
      slotId: slot.id,
      slotLabel: slot.label,
      userName,
      userEmail,
      userRole,
      purpose,
      createdAt: new Date().toISOString(),
    };

    this.bookings.push(newBooking);
    return newBooking;
  }

  cancelBooking(bookingId, requesterEmail) {
    const index = this.bookings.findIndex((b) => b.id === bookingId);
    if (index === -1) throw new Error('ไม่พบรายการจองนี้ในระบบ');

    const target = this.bookings[index];
    if (requesterEmail && target.userEmail.toLowerCase() !== requesterEmail.toLowerCase()) {
      throw new Error('คุณไม่มีสิทธิ์ยกเลิกการจองของผู้อื่น');
    }

    const [removed] = this.bookings.splice(index, 1);
    return removed;
  }
}

// 5. คลาสเชื่อมต่อ BU AI Endpoint (https://model.bu.ac.th/v1)
export class BusemsAIAssistant {
  constructor({
    apiKey,
    baseURL = 'https://model.bu.ac.th/v1',
    model = 'bu-nai/gemma-4-31b-it',
  } = {}) {
    this.apiKey = apiKey;
    this.baseURL = baseURL.replace(/\/$/, '');
    this.model = model;
  }

  async recommendRoom({ userPrompt, date, roomStatusList }) {
    if (!this.apiKey) {
      throw new Error('กรุณาระบุ API Key สำหรับเชื่อมต่อ https://model.bu.ac.th/v1');
    }

    const availabilitySummary = roomStatusList
      .map((room) => {
        const slotTexts = room.slots
          .map((s) =>
            s.isBooked
              ? `- ${s.label}: ไม่ว่าง (จองโดย ${s.booking.userName})`
              : `- ${s.label}: ว่าง`
          )
          .join('\n');
        return `${room.name} (จุได้ ${room.capacity} คน, ประเภท: ${room.type})\n${slotTexts}`;
      })
      .join('\n\n');

    const systemPrompt = `คุณคือผู้ช่วยอัจฉริยะประจำคณะ BUSEM มหาวิทยาลัยกรุงเทพ ช่วยแนะนำห้องที่เหมาะสมและว่างอยู่สำหรับวันที่ ${date} จากข้อมูลสถานะห้องต่อไปนี้:\n\n${availabilitySummary}\n\nตอบเป็นภาษาไทยที่สุภาพ กระชับ ชัดเจน และแนะนำเฉพาะห้องที่ยังว่างอยู่ในช่วงเวลาที่เหมาะสม`;

    const response = await fetch(`${this.baseURL}/chat/completions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${this.apiKey}`,
      },
      body: JSON.stringify({
        model: this.model,
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: userPrompt },
        ],
        temperature: 0.4,
      }),
    });

    if (!response.ok) {
      const errText = await response.text();
      throw new Error(`BU AI API Error (${response.status}): ${errText}`);
    }

    const data = await response.json();
    return data.choices?.[0]?.message?.content || '';
  }
}

export default {
  BUSEM_ROOMS,
  TIME_SLOTS,
  validateBUEmail,
  BusemsRoomBookingManager,
  BusemsAIAssistant,
};
