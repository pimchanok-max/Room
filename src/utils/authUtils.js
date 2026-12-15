export const ALLOWED_EMAIL_DOMAINS = ['bu.ac.th', 'bu.net'];
export const ADMIN_EMAIL = 'pimchanok.ch@bu.ac.th';

export function extractEmailDomain(email) {
  if (typeof email !== 'string') return '';
  const trimmed = email.trim();
  const parts = trimmed.split('@');
  if (parts.length !== 2) return '';
  const [localPart, domainPart] = parts;
  if (!localPart || !domainPart) return '';
  return domainPart.toLowerCase();
}

export function isAllowedDomain(email) {
  const domain = extractEmailDomain(email);
  return ALLOWED_EMAIL_DOMAINS.includes(domain);
}

export function isAdminEmail(email) {
  if (typeof email !== 'string') return false;
  return email.trim().toLowerCase() === ADMIN_EMAIL.toLowerCase();
}

export function getDisplayNameFallback(firebaseUser) {
  if (!firebaseUser) return 'ผู้ใช้งาน';
  const displayName =
    typeof firebaseUser.displayName === 'string' ? firebaseUser.displayName.trim() : '';
  if (displayName) return displayName;

  const email = typeof firebaseUser.email === 'string' ? firebaseUser.email.trim() : '';
  if (email) {
    const localPart = email.split('@')[0];
    return localPart || email;
  }
  return 'ผู้ใช้งาน';
}

export function getUserInitials(nameOrEmail) {
  const source = (nameOrEmail || '').trim();
  if (!source) return 'BU';
  const words = source.split(/\s+/).filter(Boolean);
  if (words.length >= 2) {
    return `${words[0][0]}${words[1][0]}`.toUpperCase();
  }
  return source.slice(0, 2).toUpperCase();
}

export function validateAuthorizedUser(firebaseUser) {
  if (!firebaseUser) {
    return {
      authorized: false,
      reason: 'signed_out',
      message: '',
    };
  }

  const rawEmail = typeof firebaseUser.email === 'string' ? firebaseUser.email.trim() : '';
  if (!rawEmail) {
    return {
      authorized: false,
      reason: 'missing_email',
      email: '',
      message:
        'ไม่พบอีเมลในบัญชี Google นี้ อนุญาตเฉพาะบัญชี @bu.ac.th และ @bu.net ที่ยืนยันอีเมลแล้วเท่านั้น',
    };
  }

  if (firebaseUser.emailVerified !== true) {
    return {
      authorized: false,
      reason: 'unverified_email',
      email: rawEmail,
      message: `บัญชี ${rawEmail} ยังไม่ได้ยืนยันอีเมล อนุญาตเฉพาะบัญชี @bu.ac.th และ @bu.net ที่ยืนยันอีเมลแล้วเท่านั้น`,
    };
  }

  if (!isAllowedDomain(rawEmail)) {
    return {
      authorized: false,
      reason: 'unauthorized_domain',
      email: rawEmail,
      message: `บัญชี ${rawEmail} ไม่มีสิทธิ์เข้าใช้งาน ระบบอนุญาตเฉพาะบัญชี @bu.ac.th และ @bu.net ที่ยืนยันอีเมลแล้วเท่านั้น`,
    };
  }

  const normalizedEmail = rawEmail.toLowerCase();
  const admin = isAdminEmail(normalizedEmail);
  const displayName = getDisplayNameFallback(firebaseUser);

  return {
    authorized: true,
    user: {
      uid: firebaseUser.uid,
      email: rawEmail,
      normalizedEmail,
      displayName,
      photoURL: firebaseUser.photoURL || '',
      initials: getUserInitials(displayName),
      isAdmin: admin,
      roleLabel: admin ? 'Admin' : 'ผู้ใช้งาน',
    },
  };
}

export function getAuthErrorMessage(error) {
  const code = error && typeof error.code === 'string' ? error.code : '';

  switch (code) {
    case 'auth/popup-closed-by-user':
      return 'ยกเลิกการเข้าสู่ระบบ เนื่องจากคุณปิดหน้าต่าง Google Sign-In ก่อนเสร็จสิ้น';
    case 'auth/cancelled-popup-request':
      return 'คำขอเข้าสู่ระบบถูกยกเลิก กรุณากดปุ่มเข้าสู่ระบบด้วย Google อีกครั้ง';
    case 'auth/popup-blocked':
      return 'เบราว์เซอร์บล็อกหน้าต่างป๊อปอัป กรุณาอนุญาตป๊อปอัปสำหรับเว็บไซต์นี้แล้วลองใหม่อีกครั้ง';
    case 'auth/network-request-failed':
      return 'ไม่สามารถเชื่อมต่อเครือข่ายได้ กรุณาตรวจสอบอินเทอร์เน็ตแล้วลองใหม่อีกครั้ง';
    case 'auth/unauthorized-domain':
      return 'โดเมนของเว็บไซต์นี้ยังไม่ได้รับอนุญาตใน Firebase Authentication (Authorized domains)';
    case 'auth/operation-not-allowed':
      return 'ยังไม่ได้เปิดใช้งาน Google Sign-In ใน Firebase Console';
    case 'auth/user-disabled':
      return 'บัญชีผู้ใช้นี้ถูกระงับการใช้งานในระบบ';
    case 'auth/too-many-requests':
      return 'มีการพยายามเข้าสู่ระบบหลายครั้งเกินไป กรุณารอสักครู่แล้วลองใหม่';
    default:
      return 'ไม่สามารถเข้าสู่ระบบด้วย Google ได้ กรุณาลองใหม่อีกครั้ง';
  }
}
