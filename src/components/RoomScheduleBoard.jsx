import { AlertCircle, CheckCircle2, Clock, Lock, RefreshCw } from 'lucide-react';
import { ROOMS, SLOTS, buildBookingKey } from '../constants/rooms.js';

export default function RoomScheduleBoard({
  selectedDate,
  bookingsMap,
  loading,
  error,
  onRetry,
  currentUserUid,
  onSelectAvailableSlot,
  onSelectBookedSlot,
}) {
  const totalSlots = ROOMS.length * SLOTS.length;
  const bookedCount = ROOMS.reduce((acc, room) => {
    return (
      acc +
      SLOTS.filter((slot) => Boolean(bookingsMap[buildBookingKey(room.id, selectedDate, slot.id)]))
        .length
    );
  }, 0);
  const availableCount = totalSlots - bookedCount;

  return (
    <section aria-label="ตารางสถานะห้องเรียนและห้องประชุม" className="mt-6">
      <div className="mb-3 flex flex-col gap-1 sm:flex-row sm:items-baseline sm:justify-between">
        <h3 className="text-base font-bold text-navy-900 sm:text-lg">
          ตารางห้องทั้ง 5 ห้อง
        </h3>
        {!loading && !error && (
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-600 sm:text-sm tabular-nums">
            <span>ทั้งหมด {ROOMS.length} ห้อง</span>
            <span aria-hidden="true">·</span>
            <span className="font-semibold text-teal-available">
              ว่าง {availableCount} ช่วงเวลา
            </span>
            <span aria-hidden="true">·</span>
            <span className="font-medium text-slate-700">
              จองแล้ว {bookedCount} ช่วงเวลา
            </span>
          </div>
        )}
      </div>

      {error ? (
        <div
          role="alert"
          className="rounded-xl border border-rose-200 bg-rose-50 p-5 text-sm text-rose-900"
        >
          <div className="flex items-start gap-2.5">
            <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-rose-600" aria-hidden="true" />
            <div className="flex-1">
              <p className="font-semibold">ไม่สามารถโหลดข้อมูลการจองห้องได้</p>
              <p className="mt-1 text-xs text-rose-800 sm:text-sm">{error}</p>
              <button
                type="button"
                onClick={onRetry}
                className="mt-3 inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-rose-300 bg-white px-3.5 py-1.5 text-xs font-semibold text-rose-800 hover:bg-rose-100 cursor-pointer"
              >
                <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                <span>ลองใหม่อีกครั้ง</span>
              </button>
            </div>
          </div>
        </div>
      ) : (
        <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
          {/* Desktop table header */}
          <div className="hidden border-b border-slate-200 bg-slate-50 md:grid md:grid-cols-[minmax(190px,1fr)_minmax(0,1.4fr)_minmax(0,1.4fr)]">
            <div className="px-5 py-3 text-xs font-semibold text-slate-600">
              ชื่อห้อง
            </div>
            {SLOTS.map((slot) => (
              <div
                key={slot.id}
                className="border-l border-slate-200 px-5 py-3 text-xs font-semibold text-slate-600 tabular-nums"
              >
                {slot.label} ({slot.timeRange})
              </div>
            ))}
          </div>

          {/* Room rows */}
          <div className="divide-y divide-slate-200">
            {ROOMS.map((room) => (
              <div
                key={room.id}
                className="grid grid-cols-1 md:grid-cols-[minmax(190px,1fr)_minmax(0,1.4fr)_minmax(0,1.4fr)]"
              >
                {/* Room title column */}
                <div className="flex flex-col justify-center border-b border-slate-100 bg-slate-50/50 px-4 py-3 md:border-b-0 md:bg-white md:px-5 md:py-4">
                  <div className="text-base font-bold text-navy-900">{room.name}</div>
                  <div className="mt-0.5 text-xs text-slate-500 tabular-nums">
                    รองรับ {room.capacity} คน · {room.type}
                  </div>
                </div>

                {/* Morning & Afternoon slot columns */}
                {SLOTS.map((slot) => {
                  if (loading) {
                    return (
                      <div
                        key={slot.id}
                        className="border-t border-slate-100 p-4 first-of-type:border-t-0 md:border-l md:border-t-0 md:border-slate-200 md:p-4"
                      >
                        <div className="h-[112px] animate-pulse rounded-lg border border-slate-200 bg-slate-100/80" />
                      </div>
                    );
                  }

                  const bookingKey = buildBookingKey(room.id, selectedDate, slot.id);
                  const booking = bookingsMap[bookingKey];
                  const isOwnBooking = Boolean(
                    booking && currentUserUid && booking.ownerUid === currentUserUid
                  );

                  return (
                    <div
                      key={slot.id}
                      className="border-t border-slate-100 p-4 first-of-type:border-t-0 md:border-l md:border-t-0 md:border-slate-200 md:p-4"
                    >
                      {/* Mobile slot label */}
                      <div className="mb-2 flex items-center gap-1.5 text-xs font-medium text-slate-500 md:hidden tabular-nums">
                        <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>
                          {slot.label} ({slot.timeRange})
                        </span>
                      </div>

                      {booking ? (
                        <div className="flex h-full flex-col justify-between gap-3 rounded-lg border border-slate-200 bg-slate-50 p-3.5">
                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-700">
                                <Lock className="h-3.5 w-3.5 text-slate-500" aria-hidden="true" />
                                <span>จองแล้ว</span>
                              </span>
                              {isOwnBooking && (
                                <span className="text-xs font-medium text-academic-blue">
                                  รายการของคุณ
                                </span>
                              )}
                            </div>

                            <div className="mt-1.5 truncate text-sm font-semibold text-navy-900">
                              {booking.ownerName}
                            </div>

                            {booking.purpose ? (
                              <p className="mt-0.5 line-clamp-1 text-xs text-slate-600">
                                {booking.purpose}
                              </p>
                            ) : (
                              <p className="mt-0.5 text-xs text-slate-400">
                                ไม่ได้ระบุวัตถุประสงค์
                              </p>
                            )}

                            {booking.participantCount ? (
                              <p className="mt-1 text-xs text-slate-500 tabular-nums">
                                ผู้เข้าร่วม {booking.participantCount} คน
                              </p>
                            ) : null}
                          </div>

                          <div className="flex justify-end">
                            <button
                              type="button"
                              onClick={() => onSelectBookedSlot(booking)}
                              className="inline-flex min-h-[40px] w-full items-center justify-center rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm font-medium text-navy-900 hover:bg-slate-100 sm:w-auto whitespace-nowrap cursor-pointer"
                            >
                              ดูรายละเอียด
                            </button>
                          </div>
                        </div>
                      ) : (
                        <div className="flex h-full flex-col justify-between gap-3 rounded-lg border border-teal-border bg-teal-surface p-3.5">
                          <div>
                            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-teal-available">
                              <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                              <span>ว่าง</span>
                            </span>
                            <p className="mt-1.5 text-sm text-slate-700 tabular-nums">
                              ช่วงเวลา {slot.timeRange} พร้อมให้บริการ
                            </p>
                          </div>

                          <div className="flex justify-end">
                            <button
                              type="button"
                              onClick={() => onSelectAvailableSlot(room, slot)}
                              className="inline-flex min-h-[44px] w-full items-center justify-center rounded-lg bg-academic-blue px-4 py-2 text-sm font-semibold text-white hover:bg-academic-blue-hover sm:min-h-[40px] sm:w-auto whitespace-nowrap cursor-pointer"
                            >
                              จองห้อง
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}
