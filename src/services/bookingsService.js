import {
  deleteDoc,
  doc,
  onSnapshot,
  runTransaction,
  serverTimestamp,
} from 'firebase/firestore';
import { ROOMS, SLOTS, buildBookingKey } from '../constants/rooms.js';
import { db, firebaseAuth } from '../lib/firebase.js';

export const BOOKINGS_COLLECTION = 'bookings';

export const OperationType = {
  CREATE: 'create',
  UPDATE: 'update',
  DELETE: 'delete',
  LIST: 'list',
  GET: 'get',
  WRITE: 'write',
};

export class BookingConflictError extends Error {
  constructor(message) {
    super(message);
    this.name = 'BookingConflictError';
  }
}

export function handleFirestoreError(error, operationType, path) {
  const user = firebaseAuth?.currentUser;
  const errCode = error && typeof error.code === 'string' ? error.code : null;
  const errInfo = {
    error: error instanceof Error ? error.message : String(error),
    errorCode: errCode,
    authInfo: {
      userId: user?.uid ?? null,
      email: user?.email ?? null,
      emailVerified: user?.emailVerified ?? null,
      isAnonymous: user?.isAnonymous ?? null,
      tenantId: user?.tenantId ?? null,
      providerInfo:
        user?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };

  const serialized = JSON.stringify(errInfo);
  console.error('Firestore Error: ', serialized);
  const wrappedError = new Error(serialized);
  if (errCode) {
    wrappedError.code = errCode;
  }
  throw wrappedError;
}

function extractErrorCode(error) {
  if (error && typeof error.code === 'string') {
    return error.code;
  }
  if (error instanceof Error) {
    try {
      const parsed = JSON.parse(error.message);
      if (parsed && typeof parsed.errorCode === 'string') {
        return parsed.errorCode;
      }
    } catch {
      // Not JSON-serialized FirestoreErrorInfo
    }
  }
  return '';
}

export function getReadableFirestoreErrorMessage(error, fallbackMessage) {
  if (error instanceof BookingConflictError) {
    return error.message;
  }

  const rawMessage = error instanceof Error ? error.message : String(error || '');
  const code = extractErrorCode(error);

  if (
    code === 'permission-denied' ||
    rawMessage.includes('Missing or insufficient permissions') ||
    rawMessage.includes('PERMISSION_DENIED')
  ) {
    return 'Cloud Firestore ปฏิเสธสิทธิ์การเข้าถึง (permission-denied) กรุณากดลองใหม่อีกครั้ง หรือตรวจสอบสิทธิ์ใน Firestore Rules และโปรเจกต์ Firebase ที่เชื่อมต่อ';
  }

  if (code === 'unauthenticated' || rawMessage.includes('UNAUTHENTICATED')) {
    return 'เซสชันการเข้าสู่ระบบไม่สมบูรณ์หรือหมดอายุ กรุณาออกจากระบบแล้วเข้าสู่ระบบด้วย Google ใหม่อีกครั้ง';
  }

  if (code === 'failed-precondition') {
    if (rawMessage.toLowerCase().includes('index')) {
      return 'คำสั่งค้นหาใน Cloud Firestore ต้องสร้าง Index เพิ่มเติม กรุณาตรวจสอบ Console ของเบราว์เซอร์';
    }
    return 'เงื่อนไขของฐานข้อมูลยังไม่พร้อมสำหรับการดำเนินการนี้ (failed-precondition)';
  }

  if (code === 'invalid-argument') {
    return 'รูปแบบข้อมูลหรือคำสั่งค้นหาไม่ถูกต้องตามเงื่อนไขของ Cloud Firestore (invalid-argument)';
  }

  if (
    code === 'unavailable' ||
    code === 'deadline-exceeded' ||
    rawMessage.includes('the client is offline')
  ) {
    return 'ไม่สามารถเชื่อมต่อ Cloud Firestore ได้ในขณะนี้ กรุณาตรวจสอบอินเทอร์เน็ตแล้วลองใหม่อีกครั้ง';
  }

  if (
    code.startsWith('app/') ||
    rawMessage.includes('Firebase ยังไม่พร้อมใช้งาน') ||
    (rawMessage.toLowerCase().includes('project') && rawMessage.toLowerCase().includes('not found'))
  ) {
    return 'การตั้งค่าการเชื่อมต่อ Firebase / Firestore ไม่ถูกต้อง กรุณาตรวจสอบการตั้งค่าโปรเจกต์';
  }

  return fallbackMessage;
}

export function subscribeBookingsForDate(bookingDate, onData, onError) {
  if (!db || !firebaseAuth?.currentUser) {
    return () => {};
  }

  const slotKeys = [];
  for (const room of ROOMS) {
    for (const slot of SLOTS) {
      slotKeys.push(buildBookingKey(room.id, bookingDate, slot.id));
    }
  }

  let currentMap = {};
  const initializedKeys = new Set();
  let errorReported = false;

  const unsubscribes = slotKeys.map((bookingId) => {
    const docPath = `${BOOKINGS_COLLECTION}/${bookingId}`;
    const docRef = doc(db, BOOKINGS_COLLECTION, bookingId);

    return onSnapshot(
      docRef,
      (docSnap) => {
        if (docSnap.exists()) {
          const data = docSnap.data();
          currentMap = {
            ...currentMap,
            [docSnap.id]: {
              id: docSnap.id,
              roomId: data.roomId,
              roomName: data.roomName,
              bookingDate: data.bookingDate,
              slotId: data.slotId,
              slotLabel: data.slotLabel,
              slotTimeRange: data.slotTimeRange,
              purpose: data.purpose || '',
              participantCount:
                typeof data.participantCount === 'number' ? data.participantCount : null,
              ownerUid: data.ownerUid,
              ownerName: data.ownerName,
              createdAt: data.createdAt || null,
            },
          };
        } else if (bookingId in currentMap) {
          const updated = { ...currentMap };
          delete updated[bookingId];
          currentMap = updated;
        }

        initializedKeys.add(bookingId);
        if (initializedKeys.size === slotKeys.length) {
          onData(currentMap);
        }
      },
      (error) => {
        if (!errorReported && onError) {
          errorReported = true;
          onError(error);
        }
        try {
          handleFirestoreError(error, OperationType.GET, docPath);
        } catch {
          // Structured diagnostic logged to console; UI state updated via onError
        }
      }
    );
  });

  return () => {
    for (const unsubscribe of unsubscribes) {
      unsubscribe();
    }
  };
}

export async function createBookingInFirestore({
  room,
  slot,
  bookingDate,
  currentUser,
  purpose,
  participantCount,
}) {
  if (!db || !firebaseAuth?.currentUser) {
    throw new Error('Firebase ยังไม่พร้อมใช้งาน');
  }

  const bookingId = buildBookingKey(room.id, bookingDate, slot.id);
  const docPath = `${BOOKINGS_COLLECTION}/${bookingId}`;
  const bookingRef = doc(db, BOOKINGS_COLLECTION, bookingId);

  const trimmedPurpose = typeof purpose === 'string' ? purpose.trim().slice(0, 200) : '';
  const safeOwnerName =
    (typeof currentUser?.displayName === 'string' ? currentUser.displayName.trim() : '').slice(
      0,
      120
    ) || 'ผู้ใช้งาน';

  const payload = {
    roomId: room.id,
    roomName: room.name,
    bookingDate,
    slotId: slot.id,
    slotLabel: slot.label,
    slotTimeRange: slot.timeRange,
    ownerUid: currentUser.uid,
    ownerName: safeOwnerName,
    createdAt: serverTimestamp(),
  };

  if (trimmedPurpose.length > 0) {
    payload.purpose = trimmedPurpose;
  }

  if (
    typeof participantCount === 'number' &&
    Number.isInteger(participantCount) &&
    participantCount >= 1 &&
    participantCount <= 500
  ) {
    payload.participantCount = participantCount;
  }

  try {
    await runTransaction(db, async (transaction) => {
      const existingSnap = await transaction.get(bookingRef);
      if (existingSnap.exists()) {
        throw new BookingConflictError(
          'ช่วงเวลานี้ถูกจองแล้ว กรุณาเลือกห้องหรือช่วงเวลาอื่น'
        );
      }
      transaction.set(bookingRef, payload);
    });

    return bookingId;
  } catch (error) {
    if (error instanceof BookingConflictError) {
      throw error;
    }
    if (error && (error.code === 'already-exists' || error.code === 'aborted')) {
      throw new BookingConflictError(
        'ช่วงเวลานี้เพิ่งถูกจองไปเมื่อสักครู่ กรุณาตรวจสอบตารางล่าสุด'
      );
    }
    handleFirestoreError(error, OperationType.CREATE, docPath);
  }
}

export async function cancelBookingInFirestore(bookingId) {
  if (!db || !firebaseAuth?.currentUser) {
    throw new Error('Firebase ยังไม่พร้อมใช้งาน');
  }

  const docPath = `${BOOKINGS_COLLECTION}/${bookingId}`;
  try {
    await deleteDoc(doc(db, BOOKINGS_COLLECTION, bookingId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, docPath);
  }
}
