import { firebaseAuth } from '../lib/firebase.js';

export class AiAssistantError extends Error {
  constructor(message, code = '') {
    super(message);
    this.name = 'AiAssistantError';
    this.code = code;
  }
}

async function getAuthHeaders() {
  const user = firebaseAuth?.currentUser;
  if (!user) {
    throw new AiAssistantError(
      'กรุณาเข้าสู่ระบบด้วยบัญชีมหาวิทยาลัยกรุงเทพก่อนใช้งานผู้ช่วยแนะนำห้อง',
      'UNAUTHENTICATED'
    );
  }

  const idToken = await user.getIdToken();
  return {
    'Content-Type': 'application/json',
    Authorization: `Bearer ${idToken}`,
  };
}

export async function fetchAiAssistantStatus() {
  const headers = await getAuthHeaders();
  const response = await fetch('/api/ai/status', {
    method: 'GET',
    headers,
  });

  if (!response.ok) {
    return { configured: false, model: '' };
  }

  return response.json();
}

export async function requestRoomRecommendation({ userPrompt, date, bookingsMap }) {
  const headers = await getAuthHeaders();

  const compactBookings = {};
  for (const [key, value] of Object.entries(bookingsMap || {})) {
    if (value && typeof value === 'object') {
      compactBookings[key] = {
        ownerName: value.ownerName || 'ผู้จอง',
      };
    }
  }

  const response = await fetch('/api/ai/recommend-room', {
    method: 'POST',
    headers,
    body: JSON.stringify({
      userPrompt,
      date,
      bookings: compactBookings,
    }),
  });

  let data = null;
  try {
    data = await response.json();
  } catch {
    data = null;
  }

  if (!response.ok) {
    throw new AiAssistantError(
      data?.error || 'ไม่สามารถขอคำแนะนำห้องจากผู้ช่วย BU AI ได้ในขณะนี้',
      data?.code || ''
    );
  }

  return {
    recommendation: data?.recommendation || '',
    model: data?.model || '',
  };
}
