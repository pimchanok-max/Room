import { useEffect, useState } from 'react';
import { AlertCircle, X } from 'lucide-react';
import { buildBookingKey } from '../constants/rooms.js';
import { formatThaiADDate, isSunday } from '../utils/dateUtils.js';

export default function BookingFormModal({
  target,
  currentUser,
  bookingsMap,
  onClose,
  onSubmitBooking,
}) {
  const [purpose, setPurpose] = useState('');
  const [participantInput, setParticipantInput] = useState('');
  const [validationError, setValidationError] = useState('');
  const [submitError, setSubmitError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    setPurpose('');
    setParticipantInput('');
    setValidationError('');
    setSubmitError('');
    setIsSubmitting(false);
  }, [target]);

  useEffect(() => {
    if (!target) return undefined;
    function handleKeyDown(event) {
      if (event.key === 'Escape' && !isSubmitting) {
        onClose();
      }
    }
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [target, onClose, isSubmitting]);

  if (!target) return null;

  const { room, slot, bookingDate } = target;
  const bookingKey = buildBookingKey(room.id, bookingDate, slot.id);
  const alreadyBooked = Boolean(bookingsMap[bookingKey]);
  const sundayBlocked = isSunday(bookingDate);

  function validateParticipantCount(rawValue) {
    const trimmed = rawValue.trim();
    if (!trimmed) {
      return { valid: true, value: null };
    }
    if (!/^[1-9]\d*$/.test(trimmed)) {
      return {
        valid: false,
        error: 'จำนวนผู้เข้าร่วมต้องเป็นจำนวนเต็มบวกตั้งแต่ 1 คนขึ้นไป',
      };
    }
    const parsed = Number.parseInt(trimmed, 10);
    if (!Number.isSafeInteger(parsed) || parsed < 1) {
      return {
        valid: false,
        error: 'จำนวนผู้เข้าร่วมต้องเป็นจำนวนเต็มบวกตั้งแต่ 1 คนขึ้นไป',
      };
    }
    if (parsed > 500) {
      return {
        valid: false,
        error: 'จำนวนผู้เข้าร่วมต้องไม่เกิน 500 คน',
      };
    }
    return { valid: true, value: parsed };
  }

  async function handleSubmit(event) {
    event.preventDefault();
    if (isSubmitting) return;

    setValidationError('');
    setSubmitError('');

    if (sundayBlocked) {
      setSubmitError('วันอาทิตย์ไม่สามารถจองห้องได้ กรุณาเลือกวันจันทร์–วันเสาร์');
      return;
    }

    if (alreadyBooked) {
      setSubmitError('ช่วงเวลานี้ถูกจองแล้ว กรุณาเลือกห้องหรือช่วงเวลาอื่น');
      return;
    }

    const participantCheck = validateParticipantCount(participantInput);
    if (!participantCheck.valid) {
      setValidationError(participantCheck.error);
      return;
    }

    setIsSubmitting(true);
    try {
      const result = await onSubmitBooking({
        room,
        slot,
        bookingDate,
        purpose: purpose.trim(),
        participantCount: participantCheck.value,
      });

      if (!result.ok) {
        setSubmitError(result.error);
      }
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-40 flex items-end justify-center bg-navy-950/45 p-0 sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="booking-form-title"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget && !isSubmitting) {
          onClose();
        }
      }}
    >
      <div className="w-full max-w-lg rounded-t-2xl border border-slate-200 bg-white p-5 shadow-xl sm:rounded-xl sm:p-6">
        <div className="flex items-start justify-between gap-3 border-b border-slate-100 pb-4">
          <div>
            <h2 id="booking-form-title" className="text-lg font-bold text-navy-900">
              แบบฟอร์มจองห้อง
            </h2>
            <p className="mt-0.5 text-xs text-slate-500">
              บันทึกการจองลง Cloud Firestore พร้อมป้องกันการจองซ้ำอัตโนมัติ
            </p>
          </div>
          <button
            type="button"
            disabled={isSubmitting}
            onClick={onClose}
            className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 hover:text-navy-900 disabled:opacity-50 cursor-pointer"
            aria-label="ปิดแบบฟอร์มจองห้อง"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <form onSubmit={handleSubmit} noValidate className="mt-4 space-y-4">
          {/* Prefilled required fields */}
          <div className="rounded-lg border border-slate-200 bg-slate-50 p-3.5 text-sm">
            <dl className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              <div>
                <dt className="text-xs font-medium text-slate-500">ห้องที่เลือก *</dt>
                <dd className="mt-0.5 font-semibold text-navy-900">{room.name}</dd>
              </div>
              <div>
                <dt className="text-xs font-medium text-slate-500">ช่วงเวลา *</dt>
                <dd className="mt-0.5 font-semibold text-navy-900 tabular-nums">
                  {slot.label} ({slot.timeRange})
                </dd>
              </div>
              <div className="sm:col-span-2">
                <dt className="text-xs font-medium text-slate-500">วันที่ใช้งาน (ค.ศ.) *</dt>
                <dd className="mt-0.5 font-semibold text-navy-900 tabular-nums">
                  {formatThaiADDate(bookingDate)} ({bookingDate})
                </dd>
              </div>
              <div className="sm:col-span-2">
                <dt className="text-xs font-medium text-slate-500">ผู้จอง</dt>
                <dd className="mt-0.5 text-slate-700">
                  {currentUser?.displayName} ({currentUser?.email})
                </dd>
              </div>
            </dl>
          </div>

          {(alreadyBooked || submitError || sundayBlocked) && (
            <div
              role="alert"
              className="flex items-start gap-2.5 rounded-lg border border-rose-200 bg-rose-50 p-3 text-sm text-rose-900"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" aria-hidden="true" />
              <div>
                {submitError ||
                  (sundayBlocked
                    ? 'วันอาทิตย์ไม่สามารถจองห้องได้ กรุณาเลือกวันอื่น'
                    : 'ห้องและช่วงเวลานี้ถูกจองแล้ว ไม่สามารถจองซ้ำได้')}
              </div>
            </div>
          )}

          <div>
            <label
              htmlFor="booking-purpose"
              className="block text-sm font-medium text-navy-900"
            >
              วัตถุประสงค์การใช้ห้อง{' '}
              <span className="text-xs font-normal text-slate-500">(ไม่บังคับ)</span>
            </label>
            <textarea
              id="booking-purpose"
              rows={2}
              maxLength={200}
              value={purpose}
              onChange={(event) => setPurpose(event.target.value)}
              placeholder="เช่น บรรยายรายวิชา, ประชุมกลุ่มย่อย, ให้คำปรึกษานักศึกษา"
              disabled={alreadyBooked || sundayBlocked || isSubmitting}
              className="mt-1.5 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-navy-900 placeholder:text-slate-400 disabled:bg-slate-100 disabled:text-slate-400"
            />
          </div>

          <div>
            <label
              htmlFor="booking-participants"
              className="block text-sm font-medium text-navy-900"
            >
              จำนวนผู้เข้าร่วม (คน){' '}
              <span className="text-xs font-normal text-slate-500">(ไม่บังคับ)</span>
            </label>
            <input
              id="booking-participants"
              type="text"
              inputMode="numeric"
              value={participantInput}
              onChange={(event) => {
                setParticipantInput(event.target.value);
                if (validationError) setValidationError('');
              }}
              placeholder="ระบุจำนวนเต็มบวก เช่น 8"
              disabled={alreadyBooked || sundayBlocked || isSubmitting}
              className="mt-1.5 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm text-navy-900 placeholder:text-slate-400 tabular-nums disabled:bg-slate-100 disabled:text-slate-400"
            />
            {validationError && (
              <p role="alert" className="mt-1.5 text-xs font-medium text-rose-700">
                {validationError}
              </p>
            )}
          </div>

          <div className="flex flex-col-reverse gap-2.5 border-t border-slate-100 pt-4 sm:flex-row sm:justify-end">
            <button
              type="button"
              disabled={isSubmitting}
              onClick={onClose}
              className="inline-flex min-h-[44px] items-center justify-center rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-navy-900 hover:bg-slate-50 disabled:opacity-50 cursor-pointer"
            >
              ยกเลิก / กลับ
            </button>
            <button
              type="submit"
              disabled={alreadyBooked || sundayBlocked || isSubmitting}
              className="inline-flex min-h-[44px] items-center justify-center rounded-lg bg-academic-blue px-5 py-2 text-sm font-semibold text-white hover:bg-academic-blue-hover disabled:cursor-not-allowed disabled:bg-slate-300 cursor-pointer"
            >
              {isSubmitting ? 'กำลังบันทึกการจอง...' : 'ยืนยันการจอง'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
