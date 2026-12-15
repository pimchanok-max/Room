import { useEffect, useState } from 'react';
import { AlertCircle, ShieldAlert, Trash2, X } from 'lucide-react';
import { formatThaiADDate } from '../utils/dateUtils.js';

export default function BookingDetailsModal({
  booking,
  currentUser,
  onClose,
  onCancelBooking,
}) {
  const [confirmingCancel, setConfirmingCancel] = useState(false);
  const [isCancelling, setIsCancelling] = useState(false);
  const [cancelError, setCancelError] = useState('');

  useEffect(() => {
    setConfirmingCancel(false);
    setIsCancelling(false);
    setCancelError('');
  }, [booking]);

  useEffect(() => {
    if (!booking) return undefined;
    function handleKeyDown(event) {
      if (event.key === 'Escape' && !isCancelling) {
        onClose();
      }
    }
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [booking, onClose, isCancelling]);

  if (!booking) return null;

  const isOwner = Boolean(currentUser && booking.ownerUid === currentUser.uid);
  const isAdmin = Boolean(currentUser?.isAdmin);
  const canCancel = isOwner || isAdmin;

  async function handleConfirmCancel() {
    if (isCancelling) return;
    setCancelError('');
    setIsCancelling(true);
    try {
      const result = await onCancelBooking(booking.id);
      if (result && !result.ok) {
        setCancelError(result.error);
        setConfirmingCancel(false);
      }
    } finally {
      setIsCancelling(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-40 flex items-end justify-center bg-navy-950/45 p-0 sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="booking-details-title"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget && !isCancelling) {
          onClose();
        }
      }}
    >
      <div className="w-full max-w-lg rounded-t-2xl border border-slate-200 bg-white p-5 shadow-xl sm:rounded-xl sm:p-6">
        <div className="flex items-start justify-between gap-3 border-b border-slate-100 pb-4">
          <div>
            <h2 id="booking-details-title" className="text-lg font-bold text-navy-900">
              รายละเอียดการจองห้อง
            </h2>
            <p className="mt-0.5 text-xs text-slate-500">
              สิทธิ์การยกเลิกบังคับใช้ผ่าน Firestore Security Rules
            </p>
          </div>
          <button
            type="button"
            disabled={isCancelling}
            onClick={onClose}
            className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 hover:text-navy-900 disabled:opacity-50 cursor-pointer"
            aria-label="ปิดรายละเอียดการจอง"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <dl className="mt-4 divide-y divide-slate-100 rounded-lg border border-slate-200 bg-slate-50/70 px-4 text-sm">
          <div className="flex flex-col gap-0.5 py-3 sm:flex-row sm:justify-between sm:gap-4">
            <dt className="text-slate-500">ห้อง</dt>
            <dd className="font-semibold text-navy-900 sm:text-right">{booking.roomName}</dd>
          </div>
          <div className="flex flex-col gap-0.5 py-3 sm:flex-row sm:justify-between sm:gap-4">
            <dt className="text-slate-500">วันที่ใช้งาน (ค.ศ.)</dt>
            <dd className="font-semibold text-navy-900 sm:text-right tabular-nums">
              {formatThaiADDate(booking.bookingDate)} ({booking.bookingDate})
            </dd>
          </div>
          <div className="flex flex-col gap-0.5 py-3 sm:flex-row sm:justify-between sm:gap-4">
            <dt className="text-slate-500">ช่วงเวลา</dt>
            <dd className="font-semibold text-navy-900 sm:text-right tabular-nums">
              {booking.slotLabel} ({booking.slotTimeRange})
            </dd>
          </div>
          <div className="flex flex-col gap-0.5 py-3 sm:flex-row sm:justify-between sm:gap-4">
            <dt className="text-slate-500">ผู้จอง</dt>
            <dd className="font-semibold text-navy-900 sm:text-right">
              {booking.ownerName}
              {isOwner ? ' · รายการของคุณ' : ''}
            </dd>
          </div>
          <div className="flex flex-col gap-0.5 py-3 sm:flex-row sm:justify-between sm:gap-4">
            <dt className="shrink-0 text-slate-500">วัตถุประสงค์</dt>
            <dd className="text-navy-900 sm:text-right">
              {booking.purpose ? booking.purpose : <span className="text-slate-400">ไม่ได้ระบุ</span>}
            </dd>
          </div>
          <div className="flex flex-col gap-0.5 py-3 sm:flex-row sm:justify-between sm:gap-4">
            <dt className="text-slate-500">จำนวนผู้เข้าร่วม</dt>
            <dd className="text-navy-900 sm:text-right tabular-nums">
              {booking.participantCount ? (
                `${booking.participantCount} คน`
              ) : (
                <span className="text-slate-400">ไม่ได้ระบุ</span>
              )}
            </dd>
          </div>
        </dl>

        {cancelError && (
          <div
            role="alert"
            className="mt-4 flex items-start gap-2 rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs text-rose-900 sm:text-sm"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" aria-hidden="true" />
            <span>{cancelError}</span>
          </div>
        )}

        {!canCancel && (
          <div className="mt-4 flex items-start gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-xs text-slate-600">
            <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-slate-500" aria-hidden="true" />
            <span>เฉพาะเจ้าของรายการหรือบัญชี Admin เท่านั้นที่สามารถยกเลิกการจองนี้ได้</span>
          </div>
        )}

        {canCancel && confirmingCancel && (
          <div
            role="alert"
            className="mt-4 rounded-lg border border-rose-200 bg-rose-50 p-3.5"
          >
            <p className="text-sm font-semibold text-rose-900">
              ยืนยันการยกเลิกการจองห้องนี้ใช่หรือไม่?
            </p>
            <p className="mt-1 text-xs text-rose-800">
              เมื่อยืนยัน รายการจองนี้จะถูกลบออกจากฐานข้อมูลและช่วงเวลาจะกลับมาว่างทันที
            </p>
            <div className="mt-3 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
              <button
                type="button"
                disabled={isCancelling}
                onClick={() => setConfirmingCancel(false)}
                className="inline-flex min-h-[40px] items-center justify-center rounded-lg border border-slate-300 bg-white px-3.5 py-1.5 text-sm font-medium text-navy-900 hover:bg-slate-50 disabled:opacity-50 cursor-pointer"
              >
                ไม่ยกเลิก
              </button>
              <button
                type="button"
                disabled={isCancelling}
                onClick={handleConfirmCancel}
                className="inline-flex min-h-[40px] items-center justify-center rounded-lg bg-rose-700 px-4 py-1.5 text-sm font-semibold text-white hover:bg-rose-800 disabled:opacity-50 cursor-pointer"
              >
                {isCancelling ? 'กำลังยกเลิก...' : 'ยืนยันยกเลิกการจอง'}
              </button>
            </div>
          </div>
        )}

        <div className="mt-5 flex flex-col-reverse gap-2.5 border-t border-slate-100 pt-4 sm:flex-row sm:items-center sm:justify-between">
          {canCancel && !confirmingCancel ? (
            <button
              type="button"
              onClick={() => setConfirmingCancel(true)}
              className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-lg border border-rose-300 bg-white px-4 py-2 text-sm font-semibold text-rose-700 hover:bg-rose-50 cursor-pointer"
            >
              <Trash2 className="h-4 w-4" aria-hidden="true" />
              <span>ยกเลิกการจอง</span>
            </button>
          ) : (
            <div />
          )}

          <button
            type="button"
            disabled={isCancelling}
            onClick={onClose}
            className="inline-flex min-h-[44px] items-center justify-center rounded-lg border border-slate-300 bg-white px-5 py-2 text-sm font-medium text-navy-900 hover:bg-slate-50 disabled:opacity-50 cursor-pointer"
          >
            ปิดหน้าต่าง
          </button>
        </div>
      </div>
    </div>
  );
}
