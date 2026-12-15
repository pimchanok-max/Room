import { useState } from 'react';
import { LogOut } from 'lucide-react';

export default function AppHeader({ currentUser, onSignOut, isSigningOut }) {
  const [avatarFailed, setAvatarFailed] = useState(false);

  const showPhoto = Boolean(currentUser?.photoURL) && !avatarFailed;

  return (
    <header className="border-b border-slate-200 bg-white">
      <div className="mx-auto flex max-w-5xl flex-col gap-3 px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between sm:gap-6 sm:px-6">
        <div className="min-w-0">
          <h1 className="truncate text-lg font-bold tracking-tight text-navy-900 sm:text-xl">
            BUSEM Room Booking
          </h1>
        </div>

        {currentUser && (
          <div className="flex flex-wrap items-center justify-between gap-3 sm:justify-end">
            <div className="flex min-w-0 items-center gap-2.5">
              {showPhoto ? (
                <img
                  src={currentUser.photoURL}
                  alt={currentUser.displayName}
                  referrerPolicy="no-referrer"
                  onError={() => setAvatarFailed(true)}
                  className="h-8 w-8 shrink-0 rounded-md border border-slate-200 object-cover"
                />
              ) : (
                <span
                  className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-navy-900 text-xs font-semibold text-white"
                  aria-hidden="true"
                >
                  {currentUser.initials}
                </span>
              )}

              <div className="min-w-0 leading-tight">
                <div className="flex items-center gap-1.5 text-xs sm:text-sm">
                  <span className="max-w-[160px] truncate font-semibold text-navy-900 sm:max-w-[220px]">
                    {currentUser.displayName}
                  </span>
                  <span aria-hidden="true" className="text-slate-300">
                    ·
                  </span>
                  <span
                    className={`shrink-0 font-semibold ${
                      currentUser.isAdmin ? 'text-academic-blue' : 'text-slate-600'
                    }`}
                  >
                    {currentUser.roleLabel}
                  </span>
                </div>
                <div className="max-w-[220px] truncate text-[11px] text-slate-500 sm:max-w-[260px]">
                  {currentUser.email}
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={onSignOut}
              disabled={isSigningOut}
              className="inline-flex min-h-[40px] shrink-0 items-center justify-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-navy-900 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-60 sm:text-sm whitespace-nowrap cursor-pointer"
            >
              <LogOut className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>{isSigningOut ? 'กำลังออก...' : 'ออกจากระบบ'}</span>
            </button>
          </div>
        )}
      </div>
    </header>
  );
}
