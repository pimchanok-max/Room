import { useEffect, useState } from 'react';
import { AlertCircle, CheckCircle2, Loader2, X } from 'lucide-react';
import { onAuthStateChanged, signInWithPopup, signOut } from 'firebase/auth';
import AppHeader from './components/AppHeader.jsx';
import BookingDetailsModal from './components/BookingDetailsModal.jsx';
import BookingFormModal from './components/BookingFormModal.jsx';
import DateSelector from './components/DateSelector.jsx';
import RoomAssistantPanel from './components/RoomAssistantPanel.jsx';
import RoomScheduleBoard from './components/RoomScheduleBoard.jsx';
import SignInScreen from './components/SignInScreen.jsx';
import { buildBookingKey } from './constants/rooms.js';
import {
  firebaseAuth,
  googleProvider,
  isFirebaseConfigured,
  missingFirebaseEnvKeys,
} from './lib/firebase.js';
import {
  cancelBookingInFirestore,
  createBookingInFirestore,
  getReadableFirestoreErrorMessage,
  subscribeBookingsForDate,
} from './services/bookingsService.js';
import { getAuthErrorMessage, validateAuthorizedUser } from './utils/authUtils.js';
import { formatShortADDate, getInitialBookableDate, isSunday } from './utils/dateUtils.js';

export default function App() {
  const [authReady, setAuthReady] = useState(!isFirebaseConfigured);
  const [currentUser, setCurrentUser] = useState(null);
  const [authError, setAuthError] = useState('');
  const [isSigningIn, setIsSigningIn] = useState(false);
  const [isSigningOut, setIsSigningOut] = useState(false);

  const [selectedDate, setSelectedDate] = useState(() => getInitialBookableDate());
  const [bookingsMap, setBookingsMap] = useState({});
  const [bookingsLoading, setBookingsLoading] = useState(true);
  const [bookingsError, setBookingsError] = useState('');
  const [retryCounter, setRetryCounter] = useState(0);

  const [bookingFormTarget, setBookingFormTarget] = useState(null);
  const [selectedBookingId, setSelectedBookingId] = useState(null);
  const [sundayWarning, setSundayWarning] = useState('');
  const [feedback, setFeedback] = useState(null);

  useEffect(() => {
    if (!isFirebaseConfigured || !firebaseAuth) {
      setAuthReady(true);
      setCurrentUser(null);
      return undefined;
    }

    let isMounted = true;

    const unsubscribe = onAuthStateChanged(firebaseAuth, async (firebaseUser) => {
      if (!isMounted) return;

      if (!firebaseUser) {
        setCurrentUser(null);
        setBookingsMap({});
        setBookingFormTarget(null);
        setSelectedBookingId(null);
        setAuthReady(true);
        return;
      }

      const validation = validateAuthorizedUser(firebaseUser);
      if (!validation.authorized) {
        setCurrentUser(null);
        setBookingsMap({});
        setBookingFormTarget(null);
        setSelectedBookingId(null);
        setAuthError(validation.message);
        try {
          await signOut(firebaseAuth);
        } catch {
          // Stay gated on sign-in screen even if signOut fails
        } finally {
          if (isMounted) {
            setAuthReady(true);
          }
        }
        return;
      }

      setAuthError('');
      setCurrentUser(validation.user);
      setAuthReady(true);
    });

    return () => {
      isMounted = false;
      unsubscribe();
    };
  }, []);

  const currentUserUid = currentUser?.uid || '';

  useEffect(() => {
    if (!authReady || !currentUserUid) {
      setBookingsMap({});
      setBookingsLoading(false);
      setBookingsError('');
      return undefined;
    }

    setBookingsLoading(true);
    setBookingsError('');

    const unsubscribe = subscribeBookingsForDate(
      selectedDate,
      (nextMap) => {
        setBookingsMap(nextMap);
        setBookingsLoading(false);
        setBookingsError('');
      },
      (error) => {
        setBookingsLoading(false);
        setBookingsError(
          getReadableFirestoreErrorMessage(
            error,
            'เกิดข้อผิดพลาดในการโหลดข้อมูลการจองจาก Cloud Firestore'
          )
        );
      }
    );

    return unsubscribe;
  }, [authReady, currentUserUid, selectedDate, retryCounter]);

  async function handleGoogleSignIn() {
    if (!isFirebaseConfigured || !firebaseAuth || !googleProvider) {
      return;
    }

    setAuthError('');
    setIsSigningIn(true);

    try {
      const result = await signInWithPopup(firebaseAuth, googleProvider);
      const validation = validateAuthorizedUser(result.user);

      if (!validation.authorized) {
        setCurrentUser(null);
        setAuthError(validation.message);
        try {
          await signOut(firebaseAuth);
        } catch {
          // Ignore secondary signOut failure; access remains blocked
        }
      } else {
        setCurrentUser(validation.user);
      }
    } catch (error) {
      setAuthError(getAuthErrorMessage(error));
    } finally {
      setIsSigningIn(false);
    }
  }

  async function handleSignOut() {
    if (!firebaseAuth) return;

    setIsSigningOut(true);
    setFeedback(null);

    try {
      await signOut(firebaseAuth);
      setCurrentUser(null);
      setBookingsMap({});
      setBookingFormTarget(null);
      setSelectedBookingId(null);
      setAuthError('');
    } catch {
      setFeedback({
        type: 'error',
        message: 'ไม่สามารถออกจากระบบได้ในขณะนี้ กรุณาลองใหม่อีกครั้ง',
      });
    } finally {
      setIsSigningOut(false);
    }
  }

  if (!authReady) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#f6f8fb] px-4">
        <div
          role="status"
          className="flex items-center gap-3 rounded-xl border border-slate-200 bg-white px-5 py-4 text-sm font-medium text-navy-900"
        >
          <Loader2 className="h-5 w-5 animate-spin text-academic-blue" aria-hidden="true" />
          <span>กำลังตรวจสอบสถานะการเข้าสู่ระบบ...</span>
        </div>
      </div>
    );
  }

  if (!currentUser) {
    return (
      <SignInScreen
        onSignIn={handleGoogleSignIn}
        isSigningIn={isSigningIn}
        authError={authError}
        isFirebaseConfigured={isFirebaseConfigured}
        missingEnvKeys={missingFirebaseEnvKeys}
      />
    );
  }

  const activeBooking = selectedBookingId ? bookingsMap[selectedBookingId] || null : null;

  function handleSelectDate(nextDate) {
    if (!nextDate) return;
    if (isSunday(nextDate)) {
      setSundayWarning('วันอาทิตย์ไม่สามารถจองห้องได้ กรุณาเลือกวันจันทร์–วันเสาร์');
      return;
    }
    setSundayWarning('');
    setSelectedDate(nextDate);
  }

  function handleSelectAvailableSlot(room, slot) {
    if (isSunday(selectedDate)) {
      setSundayWarning('วันอาทิตย์ไม่สามารถจองห้องได้ กรุณาเลือกวันจันทร์–วันเสาร์');
      return;
    }

    const key = buildBookingKey(room.id, selectedDate, slot.id);
    if (bookingsMap[key]) {
      setFeedback({
        type: 'error',
        message: `ไม่สามารถจอง ${room.name} (${slot.label}) วันที่ ${formatShortADDate(selectedDate)} ได้ เนื่องจากมีรายการจองอยู่แล้ว`,
      });
      return;
    }

    setFeedback(null);
    setBookingFormTarget({
      room,
      slot,
      bookingDate: selectedDate,
    });
  }

  function handleSelectBookedSlot(booking) {
    setSelectedBookingId(booking.id);
  }

  async function handleSubmitBooking({ room, slot, bookingDate, purpose, participantCount }) {
    if (isSunday(bookingDate)) {
      return {
        ok: false,
        error: 'วันอาทิตย์ไม่สามารถจองห้องได้ กรุณาเลือกวันจันทร์–วันเสาร์',
      };
    }

    try {
      await createBookingInFirestore({
        room,
        slot,
        bookingDate,
        currentUser,
        purpose,
        participantCount,
      });

      setBookingFormTarget(null);
      setFeedback({
        type: 'success',
        message: `จอง ${room.name} (${slot.label} ${slot.timeRange}) วันที่ ${formatShortADDate(bookingDate)} เรียบร้อยแล้ว`,
      });
      return { ok: true };
    } catch (error) {
      return {
        ok: false,
        error: getReadableFirestoreErrorMessage(
          error,
          'ไม่สามารถบันทึกการจองได้ กรุณาลองใหม่อีกครั้ง'
        ),
      };
    }
  }

  async function handleCancelBooking(bookingId) {
    const target = bookingsMap[bookingId];
    if (!target) {
      setSelectedBookingId(null);
      return { ok: true };
    }

    const canCancel = target.ownerUid === currentUser.uid || currentUser.isAdmin;
    if (!canCancel) {
      return {
        ok: false,
        error: 'เฉพาะเจ้าของรายการหรือบัญชี Admin เท่านั้นที่สามารถยกเลิกการจองนี้ได้',
      };
    }

    try {
      await cancelBookingInFirestore(bookingId);
      setSelectedBookingId(null);
      setFeedback({
        type: 'success',
        message: `ยกเลิกการจอง ${target.roomName} (${target.slotLabel}) วันที่ ${formatShortADDate(target.bookingDate)} เรียบร้อยแล้ว`,
      });
      return { ok: true };
    } catch (error) {
      return {
        ok: false,
        error: getReadableFirestoreErrorMessage(
          error,
          'ไม่สามารถยกเลิกการจองได้ กรุณาลองใหม่อีกครั้ง'
        ),
      };
    }
  }

  return (
    <div className="min-h-screen bg-[#f6f8fb] text-navy-900">
      <AppHeader
        currentUser={currentUser}
        onSignOut={handleSignOut}
        isSigningOut={isSigningOut}
      />

      <main className="mx-auto max-w-5xl px-4 py-6 sm:px-6 sm:py-8">
        {feedback && (
          <div
            role="status"
            className={`mb-5 flex items-start justify-between gap-3 rounded-lg border px-4 py-3 text-sm ${
              feedback.type === 'error'
                ? 'border-rose-200 bg-rose-50 text-rose-900'
                : 'border-teal-border bg-teal-surface text-navy-900'
            }`}
          >
            <div className="flex items-start gap-2.5">
              {feedback.type === 'error' ? (
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" aria-hidden="true" />
              ) : (
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-teal-available" aria-hidden="true" />
              )}
              <span>{feedback.message}</span>
            </div>
            <button
              type="button"
              onClick={() => setFeedback(null)}
              className="shrink-0 rounded p-1 text-slate-500 hover:bg-white/60 hover:text-navy-900 cursor-pointer"
              aria-label="ปิดข้อความแจ้งเตือน"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        )}

        <DateSelector
          selectedDate={selectedDate}
          onSelectDate={handleSelectDate}
          sundayWarning={sundayWarning}
          onDismissSundayWarning={() => setSundayWarning('')}
        />

        <RoomAssistantPanel
          selectedDate={selectedDate}
          bookingsMap={bookingsMap}
          bookingsLoading={bookingsLoading}
          currentUserUid={currentUser.uid}
        />

        <RoomScheduleBoard
          selectedDate={selectedDate}
          bookingsMap={bookingsMap}
          loading={bookingsLoading}
          error={bookingsError}
          onRetry={() => setRetryCounter((prev) => prev + 1)}
          currentUserUid={currentUser.uid}
          onSelectAvailableSlot={handleSelectAvailableSlot}
          onSelectBookedSlot={handleSelectBookedSlot}
        />
      </main>

      <BookingFormModal
        target={bookingFormTarget}
        currentUser={currentUser}
        bookingsMap={bookingsMap}
        onClose={() => setBookingFormTarget(null)}
        onSubmitBooking={handleSubmitBooking}
      />

      <BookingDetailsModal
        booking={activeBooking}
        currentUser={currentUser}
        onClose={() => setSelectedBookingId(null)}
        onCancelBooking={handleCancelBooking}
      />
    </div>
  );
}
