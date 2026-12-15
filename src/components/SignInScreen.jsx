import { AlertCircle, LogIn } from 'lucide-react';

export default function SignInScreen({
  onSignIn,
  isSigningIn,
  authError,
  isFirebaseConfigured,
  missingEnvKeys,
}) {
  return (
    <div className="flex min-h-screen flex-col justify-center bg-[#f6f8fb] px-4 py-10 sm:px-6">
      <main className="mx-auto w-full max-w-md">
        <div className="rounded-xl border border-slate-200 bg-white p-6 sm:p-8">
          <div className="border-b border-slate-100 pb-5">
            <p className="text-xs font-semibold tracking-wide text-academic-blue">
              BUSEM · ระบบภายในคณะ
            </p>
            <h1 className="mt-1.5 text-2xl font-bold tracking-tight text-navy-900">
              BUSEM Room Booking
            </h1>
            <p className="mt-2 text-sm leading-relaxed text-slate-600">
              ระบบจองห้องเรียนและห้องประชุม คณะการสร้างเจ้าของธุรกิจและการบริหารกิจการ
            </p>
          </div>

          <div className="mt-5 space-y-4">
            <div className="rounded-lg border border-slate-200 bg-slate-50 px-4 py-3 text-xs leading-relaxed text-slate-700 sm:text-sm">
              <div className="font-semibold text-navy-900">บัญชีที่ได้รับอนุญาตให้เข้าใช้งาน</div>
              <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-slate-600">
                <span>อาจารย์: @bu.ac.th</span>
                <span aria-hidden="true">·</span>
                <span>นักศึกษา: @bu.net</span>
              </div>
              <p className="mt-1 text-xs text-slate-500">
                ต้องเป็นบัญชี Google ที่ยืนยันอีเมลแล้วเท่านั้น
              </p>
            </div>

            {!isFirebaseConfigured && (
              <div
                role="alert"
                className="rounded-lg border border-amber-300 bg-amber-50 p-3.5 text-xs leading-relaxed text-amber-950 sm:text-sm"
              >
                <div className="flex items-start gap-2">
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" aria-hidden="true" />
                  <div>
                    <p className="font-semibold">ยังไม่ได้ตั้งค่า Firebase Web Configuration</p>
                    <p className="mt-1 text-xs text-amber-900">
                      กรุณากำหนดค่าตัวแปรสภาพแวดล้อมในไฟล์ <code className="font-mono">.env</code>{' '}
                      ให้ครบถ้วน ได้แก่:{' '}
                      <span className="font-mono">{missingEnvKeys.join(', ')}</span>
                    </p>
                  </div>
                </div>
              </div>
            )}

            {authError && (
              <div
                role="alert"
                className="flex items-start gap-2.5 rounded-lg border border-rose-200 bg-rose-50 p-3.5 text-xs leading-relaxed text-rose-900 sm:text-sm"
              >
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" aria-hidden="true" />
                <span>{authError}</span>
              </div>
            )}

            <button
              type="button"
              onClick={onSignIn}
              disabled={!isFirebaseConfigured || isSigningIn}
              className="inline-flex min-h-[48px] w-full items-center justify-center gap-2.5 rounded-lg bg-academic-blue px-4 py-2.5 text-sm font-semibold text-white hover:bg-academic-blue-hover disabled:cursor-not-allowed disabled:bg-slate-300 cursor-pointer"
            >
              <LogIn className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>
                {isSigningIn ? 'กำลังเข้าสู่ระบบด้วย Google...' : 'เข้าสู่ระบบด้วย Google'}
              </span>
            </button>
          </div>

          <p className="mt-6 border-t border-slate-100 pt-4 text-xs leading-relaxed text-slate-500">
            เชื่อมต่อระบบยืนยันตัวตน Firebase Google Sign-In และฐานข้อมูล Cloud Firestore แล้ว
          </p>
        </div>
      </main>
    </div>
  );
}
