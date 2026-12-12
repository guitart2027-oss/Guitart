'use client';

import React, { createContext, useContext, useState, useEffect, useRef, useCallback } from 'react';
import {
  User,
  Lesson,
  LessonAccess,
  UserLessonProgress,
  Attendance,
  Product,
  CartItem,
  Order,
  HomepageSection,
  UserRole,
  StudentLevel,
  UserStatus,
  OrderStatus,
  PaymentStatus,
  PlatformSettings,
  Coupon,
  NoticeBoard,
  DeliveryFees,
  LegalPolicies,
  PolicyPageContent,
  StudentReview,
} from '@/lib/types';
import {
  DEFAULT_PLATFORM_SETTINGS,
  DEFAULT_CMS_SECTIONS,
  DEFAULT_DELIVERY_FEES,
  DEFAULT_NOTICE_BOARD,
  DEFAULT_LEGAL_POLICIES,
} from '@/lib/defaults';
import {
  SESSION_STORAGE_KEY,
  SESSION_TTL_MS,
  StoredSession,
  createTimedSession,
  isSessionExpired,
  getRemainingSessionMs,
  updateSessionUserPreservingExpiry,
  resolveFirebaseSessionExpiry,
} from '@/lib/session';
import {
  auth,
  isFirebaseConfigured,
  registerWithFirebase,
  loginWithFirebase,
  loginWithFirebaseGoogle,
  loginWithFirebaseApple,
  logoutFromFirebase,
} from '@/lib/firebase';
import { onAuthStateChanged, User as FirebaseUser } from 'firebase/auth';

export interface ToastMessage {
  id: string;
  type: 'success' | 'error' | 'info';
  message: string;
}

interface StoreContextType {
  currentUser: User | null;
  activeRole: 'student' | 'admin' | 'guest';
  adminName: string;
  isAuthLoading: boolean;
  isDataLoading: boolean;
  users: User[];
  lessons: Lesson[];
  lessonAccess: LessonAccess[];
  lessonProgress: UserLessonProgress[];
  attendance: Attendance[];
  products: Product[];
  orders: Order[];
  cart: CartItem[];
  cmsSections: HomepageSection[];
  toasts: ToastMessage[];

  // Toast actions
  addToast: (message: string, type?: 'success' | 'error' | 'info') => void;
  removeToast: (id: string) => void;

  // Real Authentication actions
  login: (
    email: string,
    password: string
  ) => Promise<{ success: boolean; user?: User; role?: UserRole; status?: UserStatus; error?: string }>;
  loginWithGoogle: () => Promise<{
    success: boolean;
    user?: User;
    role?: UserRole;
    status?: UserStatus;
    isNewUser?: boolean;
    notFound?: boolean;
    error?: string;
  }>;
  loginWithApple: () => Promise<{
    success: boolean;
    user?: User;
    role?: UserRole;
    status?: UserStatus;
    isNewUser?: boolean;
    notFound?: boolean;
    error?: string;
  }>;
  signup: (userData: Partial<User>) => Promise<{ success: boolean; status?: UserStatus; error?: string }>;
  signupWithGoogle: (extraData?: {
    level?: StudentLevel;
    mobile?: string;
    dateOfBirth?: string;
  }) => Promise<{
    success: boolean;
    user?: User;
    role?: UserRole;
    status?: UserStatus;
    isNewUser?: boolean;
    error?: string;
  }>;
  signupWithApple: (extraData?: {
    level?: StudentLevel;
    mobile?: string;
    dateOfBirth?: string;
  }) => Promise<{ success: boolean; user?: User; role?: UserRole; status?: UserStatus; error?: string }>;
  logout: () => Promise<void>;
  resetPassword: (email: string, newPassword?: string) => Promise<{ success: boolean; error?: string }>;
  requestPasswordResetLink: (
    email: string
  ) => Promise<{ success: boolean; resetUrl?: string; fullResetUrl?: string; token?: string; error?: string }>;
  verifyPasswordResetToken: (
    token: string,
    email?: string
  ) => Promise<{ success: boolean; valid: boolean; email?: string; remainingSeconds?: number; error?: string }>;
  completePasswordReset: (
    token: string,
    email: string,
    newPassword: string
  ) => Promise<{ success: boolean; error?: string }>;
  refreshCurrentUser: () => Promise<User | null>;
  refreshUsers: () => Promise<User[]>;
  refreshLessons: () => Promise<Lesson[]>;
  refreshLessonAccess: () => Promise<LessonAccess[]>;
  refreshLessonProgress: () => Promise<UserLessonProgress[]>;
  refreshAttendance: () => Promise<Attendance[]>;
  refreshCms: () => Promise<HomepageSection[]>;
  refreshBilling: () => Promise<void>;
  refreshAllData: () => Promise<void>;
  setUsers: React.Dispatch<React.SetStateAction<User[]>>;

  // Student profile & User management actions
  updateProfile: (data: Partial<User>) => Promise<{ success: boolean; error?: string }>;
  updateUserPassword: (
    currentPassword?: string,
    newPassword?: string
  ) => Promise<{ success: boolean; error?: string }>;
  updateUserStatus: (studentId: string, status: UserStatus) => Promise<{ success: boolean; error?: string }>;
  approveUser: (studentId: string) => Promise<{ success: boolean; error?: string }>;
  denyUser: (studentId: string, reason?: string) => Promise<{ success: boolean; error?: string }>;
  updateUser: (studentId: string, data: Partial<User>) => Promise<{ success: boolean; error?: string }>;
  deleteUser: (studentId: string) => Promise<{ success: boolean; error?: string }>;

  // Lesson actions
  toggleLessonAccess: (studentId: string, lessonId: string) => Promise<{ success: boolean; error?: string }>;
  bulkSetLessonAccess: (
    studentId: string,
    lessonIds: string[],
    isUnlocked: boolean
  ) => Promise<{ success: boolean; error?: string }>;
  markLessonProgress: (lessonId: string, status: 'Unlocked' | 'In Progress' | 'Completed') => Promise<void>;
  createLesson: (
    lesson: Omit<Lesson, 'id' | 'createdAt'>
  ) => Promise<{ success: boolean; lesson?: Lesson; error?: string }>;
  updateLesson: (
    id: string,
    lesson: Partial<Lesson>
  ) => Promise<{ success: boolean; lesson?: Lesson; error?: string }>;
  deleteLesson: (id: string) => Promise<{ success: boolean; error?: string }>;

  // Attendance actions
  recordAttendance: (
    attendanceData: Omit<Attendance, 'id'>
  ) => Promise<{ success: boolean; attendance?: Attendance; error?: string }>;
  deleteAttendance: (id: string) => Promise<{ success: boolean; error?: string }>;

  // Merchandise & Cart actions
  addToCart: (product: Product, quantity?: number) => void;
  removeFromCart: (productId: string) => void;
  updateCartQuantity: (productId: string, quantity: number) => void;
  clearCart: () => void;
  createProduct: (
    product: Omit<Product, 'id'>
  ) => Promise<{ success: boolean; product?: Product; error?: string }>;
  updateProduct: (
    id: string,
    product: Partial<Product>
  ) => Promise<{ success: boolean; product?: Product; error?: string }>;
  deleteProduct: (id: string) => Promise<{ success: boolean; error?: string }>;

  // Order actions
  placeOrder: (
    orderData: Omit<Order, 'id' | 'createdAt' | 'orderStatus' | 'paymentStatus'>
  ) => Promise<Order | null>;
  verifyBkashPayment: (orderId: string) => Promise<void>;
  updateOrderStatus: (orderId: string, orderStatus: OrderStatus) => Promise<void>;
  updatePaymentStatus: (orderId: string, paymentStatus: PaymentStatus) => Promise<void>;

  // CMS actions
  updateCmsSection: (
    id: string,
    data: Partial<HomepageSection>
  ) => Promise<{ success: boolean; section?: HomepageSection; error?: string }>;
  toggleCmsSection: (id: string) => Promise<{ success: boolean; error?: string }>;
  moveCmsSection: (id: string, direction: 'up' | 'down') => Promise<{ success: boolean; error?: string }>;
  reorderCmsSections: (orderedIds: string[]) => Promise<{ success: boolean; error?: string }>;
  resetCmsSection: (id: string) => Promise<{ success: boolean; error?: string }>;

  // Platform & Branding actions
  platformSettings: PlatformSettings;
  isPlatformLoading: boolean;
  updatePlatformSettings: (settings: Partial<PlatformSettings>) => Promise<void>;

  // Billings: Delivery Fees, Coupons & Notice Board
  deliveryFees: DeliveryFees;
  coupons: Coupon[];
  noticeBoard: NoticeBoard;
  updateDeliveryFees: (fees: DeliveryFees) => Promise<{ success: boolean; error?: string }>;
  createCoupon: (
    couponData: Omit<Coupon, 'id' | 'usageCount' | 'createdAt'>
  ) => Promise<{ success: boolean; coupon?: Coupon; error?: string }>;
  updateCoupon: (id: string, data: Partial<Coupon>) => Promise<{ success: boolean; error?: string }>;
  deleteCoupon: (id: string) => Promise<{ success: boolean; error?: string }>;
  toggleCouponStatus: (id: string) => Promise<{ success: boolean; error?: string }>;
  validateCoupon: (
    code: string,
    subtotal: number
  ) => { valid: boolean; coupon?: Coupon; discount: number; error?: string };
  updateNoticeBoard: (notice: Partial<NoticeBoard>) => Promise<{ success: boolean; error?: string }>;

  // Legal Policies CMS
  legalPolicies: LegalPolicies;
  updateLegalPolicy: (
    key: keyof LegalPolicies,
    data: Partial<PolicyPageContent>
  ) => Promise<{ success: boolean; error?: string }>;

  // Student Reviews
  reviews: StudentReview[];
  submitReview: (
    reviewData: Partial<StudentReview>
  ) => Promise<{ success: boolean; review?: StudentReview; error?: string }>;
  deleteReview: (id: string) => Promise<{ success: boolean; error?: string }>;
  refreshReviews: () => Promise<void>;
}

const StoreContext = createContext<StoreContextType | undefined>(undefined);

const LEGACY_STORAGE_KEY = 'guitart_store_v1';
const SYNC_CHANNEL_NAME = 'guitart_academy_sync_v2';

function sortLessons(list: Lesson[]): Lesson[] {
  return [...list].sort((a, b) => (a.lessonNumber || 0) - (b.lessonNumber || 0));
}

function readRawStoredSession(): StoredSession | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = localStorage.getItem(SESSION_STORAGE_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as StoredSession;
  } catch {
    return null;
  }
}

function readStoredSession(): StoredSession | null {
  const raw = readRawStoredSession();
  if (!raw || !raw.currentUser) return null;
  if (isSessionExpired(raw)) return null;
  return raw;
}

function writeStoredSession(session: StoredSession) {
  if (typeof window === 'undefined') return;
  try {
    if (!session.currentUser) {
      localStorage.removeItem(SESSION_STORAGE_KEY);
    } else {
      const normalized: StoredSession =
        typeof session.expiresAt === 'number' && Number.isFinite(session.expiresAt)
          ? session
          : {
              ...session,
              loginAt: session.loginAt ?? Date.now(),
              expiresAt: (session.loginAt ?? Date.now()) + SESSION_TTL_MS,
            };
      localStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(normalized));
    }
  } catch (e) {
    console.warn('Failed to persist session:', e);
  }
}

export const StoreProvider: React.FC<{
  children: React.ReactNode;
  initialPlatformSettings?: PlatformSettings;
  initialCmsSections?: HomepageSection[];
  initialNoticeBoard?: NoticeBoard;
}> = ({ children, initialPlatformSettings, initialCmsSections, initialNoticeBoard }) => {
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [activeRole, setActiveRole] = useState<'student' | 'admin' | 'guest'>('guest');
  const [isAuthLoading, setIsAuthLoading] = useState(true);
  const [isDataLoading, setIsDataLoading] = useState(true);

  // All domain collections start empty and load strictly from MongoDB (zero demo data)
  const [users, setUsers] = useState<User[]>([]);
  const [lessons, setLessons] = useState<Lesson[]>([]);
  const [lessonAccess, setLessonAccess] = useState<LessonAccess[]>([]);
  const [lessonProgress, setLessonProgress] = useState<UserLessonProgress[]>([]);
  const [attendance, setAttendance] = useState<Attendance[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [cart, setCart] = useState<CartItem[]>([]);
  const [cmsSections, setCmsSections] = useState<HomepageSection[]>(
    initialCmsSections && initialCmsSections.length > 0 ? initialCmsSections : DEFAULT_CMS_SECTIONS
  );
  const [platformSettings, setPlatformSettings] = useState<PlatformSettings>(
    initialPlatformSettings || DEFAULT_PLATFORM_SETTINGS
  );
  const [isPlatformLoading, setIsPlatformLoading] = useState(!initialPlatformSettings);
  const [deliveryFees, setDeliveryFees] = useState<DeliveryFees>(DEFAULT_DELIVERY_FEES);
  const [coupons, setCoupons] = useState<Coupon[]>([]);
  const [noticeBoard, setNoticeBoard] = useState<NoticeBoard>(
    initialNoticeBoard
      ? { ...DEFAULT_NOTICE_BOARD, ...initialNoticeBoard, isActive: initialNoticeBoard.isActive === true }
      : DEFAULT_NOTICE_BOARD
  );
  const [legalPolicies, setLegalPolicies] = useState<LegalPolicies>(DEFAULT_LEGAL_POLICIES);
  const [reviews, setReviews] = useState<StudentReview[]>([]);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const currentUserRef = useRef<User | null>(null);
  currentUserRef.current = currentUser;

  const usersRef = useRef<User[]>([]);
  usersRef.current = users;

  const isExplicitAuthInProgressRef = useRef(false);
  const sessionExpiredOnBootRef = useRef(false);

  // Compute live Admin / Director Name from roster, settings, or current user
  const adminUser =
    users.find((u) => u.role === 'admin') || (currentUser?.role === 'admin' ? currentUser : null);
  const adminName = (
    platformSettings?.directorName ||
    adminUser?.fullName ||
    (currentUser?.role === 'admin' ? currentUser.fullName : '') ||
    'Ershad Zaman'
  ).trim();

  // Toast helpers
  const removeToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const addToast = useCallback(
    (message: string, type: 'success' | 'error' | 'info' = 'success') => {
      const id = 't-' + Date.now() + '-' + Math.random().toString(36).slice(2, 6);
      setToasts((prev) => [...prev, { id, message, type }]);
      setTimeout(() => {
        removeToast(id);
      }, 4000);
    },
    [removeToast]
  );

  // Cross-tab BroadcastChannel sync
  const broadcastSync = useCallback((payload: Record<string, unknown>) => {
    try {
      if (typeof window !== 'undefined' && 'BroadcastChannel' in window) {
        const channel = new BroadcastChannel(SYNC_CHANNEL_NAME);
        channel.postMessage({ type: 'SYNC_STATE', payload });
        channel.close();
      }
    } catch {
      // ignore unsupported browser environments
    }
  }, []);

  // Cart helpers (user-specific in localStorage; guest cart is memory-only)
  const loadUserCart = useCallback((userId?: string) => {
    if (!userId || typeof window === 'undefined') {
      setCart([]);
      return;
    }
    try {
      const savedCart = localStorage.getItem(`guitart_cart_${userId}`);
      setCart(savedCart ? JSON.parse(savedCart) : []);
    } catch {
      setCart([]);
    }
  }, []);

  const saveUserCart = useCallback((updatedCart: CartItem[], userId?: string) => {
    if (!userId || typeof window === 'undefined') return;
    try {
      localStorage.setItem(`guitart_cart_${userId}`, JSON.stringify(updatedCart));
    } catch (e) {
      console.warn('Failed to save user cart:', e);
    }
  }, []);

  // --- MongoDB Fetchers (always cache: 'no-store') ---

  const refreshLessons = useCallback(async (): Promise<Lesson[]> => {
    try {
      const res = await fetch('/api/lessons', { cache: 'no-store' });
      if (res.ok) {
        const data = await res.json();
        if (Array.isArray(data.lessons)) {
          const sorted = sortLessons(data.lessons);
          setLessons(sorted);
          return sorted;
        }
      }
    } catch (err) {
      console.warn('Lessons fetch error:', err);
    }
    return [];
  }, []);

  const refreshLessonAccess = useCallback(async (): Promise<LessonAccess[]> => {
    try {
      const res = await fetch('/api/lesson-access', { cache: 'no-store' });
      if (res.ok) {
        const data = await res.json();
        if (Array.isArray(data.lessonAccess)) {
          setLessonAccess(data.lessonAccess);
          return data.lessonAccess;
        }
      }
    } catch (err) {
      console.warn('Lesson access fetch error:', err);
    }
    return [];
  }, []);

  const refreshLessonProgress = useCallback(async (): Promise<UserLessonProgress[]> => {
    try {
      const res = await fetch('/api/lesson-progress', { cache: 'no-store' });
      if (res.ok) {
        const data = await res.json();
        if (Array.isArray(data.lessonProgress)) {
          setLessonProgress(data.lessonProgress);
          return data.lessonProgress;
        }
      }
    } catch (err) {
      console.warn('Lesson progress fetch error:', err);
    }
    return [];
  }, []);

  const refreshUsers = useCallback(async (): Promise<User[]> => {
    try {
      const res = await fetch('/api/users', { cache: 'no-store' });
      if (res.ok) {
        const data = await res.json();
        if (Array.isArray(data.users)) {
          const dbUsers: User[] = data.users;
          setUsers(dbUsers);

          const activeCurrent = currentUserRef.current;
          if (activeCurrent) {
            const fresh = dbUsers.find(
              (u) =>
                u.id === activeCurrent.id ||
                (u.firebaseUid && activeCurrent.firebaseUid && u.firebaseUid === activeCurrent.firebaseUid) ||
                (u.email && activeCurrent.email && u.email.toLowerCase() === activeCurrent.email.toLowerCase())
            );
            if (fresh) {
              const stored = readStoredSession();
              if (stored) {
                setCurrentUser(fresh);
                setActiveRole(fresh.role === 'admin' ? 'admin' : 'student');
                writeStoredSession(updateSessionUserPreservingExpiry(stored, fresh));
              }
            }
          }
          return dbUsers;
        }
      }
    } catch (err) {
      console.warn('Users fetch error:', err);
    }
    return usersRef.current;
  }, []);

  const refreshProducts = useCallback(async (): Promise<Product[]> => {
    try {
      const res = await fetch('/api/products?activeOnly=false', { cache: 'no-store' });
      if (res.ok) {
        const data = await res.json();
        if (Array.isArray(data.products)) {
          setProducts(data.products);
          return data.products;
        }
      }
    } catch (err) {
      console.warn('Products fetch error:', err);
    }
    return [];
  }, []);

  const refreshOrders = useCallback(async (): Promise<Order[]> => {
    try {
      const res = await fetch('/api/orders', { cache: 'no-store' });
      if (res.ok) {
        const data = await res.json();
        if (Array.isArray(data.orders)) {
          setOrders(data.orders);
          return data.orders;
        }
      }
    } catch (err) {
      console.warn('Orders fetch error:', err);
    }
    return [];
  }, []);

  const refreshAttendance = useCallback(async (): Promise<Attendance[]> => {
    try {
      const res = await fetch('/api/attendance', { cache: 'no-store' });
      if (res.ok) {
        const data = await res.json();
        if (Array.isArray(data.attendance)) {
          setAttendance(data.attendance);
          return data.attendance;
        }
      }
    } catch (err) {
      console.warn('Attendance fetch error:', err);
    }
    return [];
  }, []);

  const refreshReviews = useCallback(async () => {
    try {
      const res = await fetch('/api/reviews', { cache: 'no-store' });
      if (res.ok) {
        const data = await res.json();
        if (Array.isArray(data.reviews)) {
          setReviews(data.reviews);
        }
      }
    } catch (err) {
      console.warn('Reviews fetch error:', err);
    }
  }, []);

  const refreshBilling = useCallback(async () => {
    try {
      const res = await fetch('/api/billing', { cache: 'no-store' });
      if (res.ok) {
        const data = await res.json();
        if (data.platformSettings) {
          setPlatformSettings((prev) => ({ ...prev, ...data.platformSettings }));
        } else if (data.bKashNumber) {
          setPlatformSettings((prev) => ({ ...prev, bKashNumber: data.bKashNumber }));
        }
        if (data.deliveryFees) {
          setDeliveryFees(data.deliveryFees);
        }
        if (Array.isArray(data.coupons)) {
          setCoupons(data.coupons);
        }
        if (data.noticeBoard) {
          setNoticeBoard({
            ...DEFAULT_NOTICE_BOARD,
            ...data.noticeBoard,
            isActive: data.noticeBoard.isActive === true,
          });
        }
        if (data.legalPolicies) {
          setLegalPolicies(data.legalPolicies);
        }
      }
    } catch (err) {
      console.warn('Billing fetch error:', err);
    } finally {
      setIsPlatformLoading(false);
    }
  }, []);

  const refreshCms = useCallback(async (): Promise<HomepageSection[]> => {
    try {
      const res = await fetch('/api/cms', { cache: 'no-store' });
      if (res.ok) {
        const data = await res.json();
        if (Array.isArray(data.cmsSections) && data.cmsSections.length > 0) {
          const sorted = [...data.cmsSections].sort(
            (a: HomepageSection, b: HomepageSection) => a.order - b.order
          );
          setCmsSections(sorted);
          return sorted;
        }
      }
    } catch (err) {
      console.warn('CMS fetch error:', err);
    }
    return [];
  }, []);

  const refreshCurrentUser = useCallback(async (): Promise<User | null> => {
    const active = currentUserRef.current;
    if (!active) return null;

    try {
      const lookupKey = encodeURIComponent(active.email || active.firebaseUid || active.id);
      const res = await fetch(`/api/users/${lookupKey}`, { cache: 'no-store' });
      if (res.ok) {
        const data = await res.json();
        if (data.user) {
          const fresh = data.user as User;
          const stored = readStoredSession();
          if (!stored) {
            setCurrentUser(null);
            setActiveRole('guest');
            writeStoredSession({ currentUser: null, activeRole: 'guest' });
            return null;
          }
          setCurrentUser(fresh);
          setActiveRole(fresh.role === 'admin' ? 'admin' : 'student');
          writeStoredSession(updateSessionUserPreservingExpiry(stored, fresh));
          setUsers((prev) => {
            const exists = prev.some(
              (u) => u.id === fresh.id || u.email.toLowerCase() === fresh.email.toLowerCase()
            );
            return exists
              ? prev.map((u) =>
                  u.id === fresh.id || u.email.toLowerCase() === fresh.email.toLowerCase() ? fresh : u
                )
              : [fresh, ...prev];
          });
          return fresh;
        }
      } else if (res.status === 404) {
        // Account removed in MongoDB -> end session
        setCurrentUser(null);
        setActiveRole('guest');
        writeStoredSession({ currentUser: null, activeRole: 'guest' });
        return null;
      }
    } catch (err) {
      console.warn('refreshCurrentUser error:', err);
    }
    return active;
  }, []);

  const refreshAllData = useCallback(async () => {
    await Promise.allSettled([
      refreshLessons(),
      refreshLessonAccess(),
      refreshLessonProgress(),
      refreshUsers(),
      refreshProducts(),
      refreshOrders(),
      refreshAttendance(),
      refreshReviews(),
      refreshBilling(),
      refreshCms(),
    ]);
  }, [
    refreshLessons,
    refreshLessonAccess,
    refreshLessonProgress,
    refreshUsers,
    refreshProducts,
    refreshOrders,
    refreshAttendance,
    refreshReviews,
    refreshBilling,
    refreshCms,
  ]);

  // Expire active session immediately when 24-hour TTL has elapsed
  const expireSessionNow = useCallback(
    async (notify: boolean = true) => {
      sessionExpiredOnBootRef.current = true;
      setCart([]);
      setCurrentUser(null);
      setActiveRole('guest');
      writeStoredSession({ currentUser: null, activeRole: 'guest' });
      broadcastSync({ forceLogout: true });

      if (isFirebaseConfigured() && auth) {
        try {
          await logoutFromFirebase();
        } catch {
          // ignore
        }
      }

      if (notify) {
        addToast('Your 24-hour session has expired. Please log in again.', 'info');
      }
    },
    [addToast, broadcastSync]
  );

  // Initial mount: purge legacy keys, enforce 24-hour session TTL, restore active session, hydrate all MongoDB collections
  useEffect(() => {
    let active = true;

    if (typeof window !== 'undefined') {
      // Remove legacy localStorage keys (demo data cache & old 10-day remember-me flags)
      try {
        localStorage.removeItem(LEGACY_STORAGE_KEY);
        localStorage.removeItem('guitart_remember_me');
        localStorage.removeItem('guitart_remembered_email');
        localStorage.removeItem('guitart_session_expires_at');
      } catch {
        // ignore
      }

      const rawStored = readRawStoredSession();
      if (rawStored?.currentUser) {
        if (typeof rawStored.expiresAt !== 'number' || !Number.isFinite(rawStored.expiresAt)) {
          // One-time upgrade for sessions saved before 24h TTL was stamped
          const upgraded = createTimedSession(
            rawStored.currentUser,
            rawStored.authSource || 'firebase'
          );
          writeStoredSession(upgraded);
          setCurrentUser(upgraded.currentUser);
          setActiveRole(upgraded.activeRole);
          loadUserCart(rawStored.currentUser.id);
        } else if (isSessionExpired(rawStored)) {
          sessionExpiredOnBootRef.current = true;
          writeStoredSession({ currentUser: null, activeRole: 'guest' });
          setCurrentUser(null);
          setActiveRole('guest');
          setCart([]);
          if (isFirebaseConfigured() && auth) {
            logoutFromFirebase().catch(() => {});
          }
          addToast('Your 24-hour session has expired. Please log in again.', 'info');
        } else {
          setCurrentUser(rawStored.currentUser);
          setActiveRole(rawStored.activeRole || (rawStored.currentUser.role === 'admin' ? 'admin' : 'student'));
          loadUserCart(rawStored.currentUser.id);
        }
      } else {
        setCart([]);
      }
    }

    refreshAllData().finally(() => {
      if (active) setIsDataLoading(false);
    });

    return () => {
      active = false;
    };
  }, [addToast, loadUserCart, refreshAllData]);

  // Sync Firebase User with MongoDB backend (returning user + whether a new enrollment was created)
  const syncUserWithBackendDetailed = useCallback(
    async (
      fbUser: FirebaseUser,
      additionalData?: {
        mobile?: string;
        dateOfBirth?: string;
        level?: StudentLevel;
        fullName?: string;
        password?: string;
        isNewRegistration?: boolean;
        mode?: 'login' | 'signup';
        provider?: 'google' | 'apple' | 'email';
        allowCreate?: boolean;
      }
    ): Promise<{ user: User | null; isNewUser: boolean; googleDisabled?: boolean; error?: string }> => {
      const payload: any = {
        firebaseUid: fbUser.uid,
        email: fbUser.email || '',
        password: additionalData?.password,
        fullName:
          additionalData?.fullName ||
          fbUser.displayName ||
          (fbUser.email ? fbUser.email.split('@')[0] : 'Guitart Member'),
        mobile: additionalData?.mobile,
        dateOfBirth: additionalData?.dateOfBirth,
        avatarUrl: fbUser.photoURL || '',
        mode: additionalData?.mode || 'signup',
        provider: additionalData?.provider || 'email',
        allowCreate: Boolean(additionalData?.allowCreate),
      };
      if (additionalData?.isNewRegistration && additionalData?.level) {
        payload.level = additionalData.level;
      }

      const res = await fetch('/api/auth/sync', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      const data = await res.json().catch(() => ({}));
      if (res.ok && data.user) {
        return { user: data.user as User, isNewUser: Boolean(data.isNewUser) };
      }
      return {
        user: null,
        isNewUser: false,
        googleDisabled: Boolean(data.googleDisabled),
        error: typeof data.error === 'string' ? data.error : undefined,
      };
    },
    []
  );

  const syncUserWithBackend = useCallback(
    async (
      fbUser: FirebaseUser,
      additionalData?: {
        mobile?: string;
        dateOfBirth?: string;
        level?: StudentLevel;
        fullName?: string;
        password?: string;
        isNewRegistration?: boolean;
        mode?: 'login' | 'signup';
        provider?: 'google' | 'apple' | 'email';
        allowCreate?: boolean;
      }
    ): Promise<User | null> => {
      const result = await syncUserWithBackendDetailed(fbUser, additionalData);
      return result.user;
    },
    [syncUserWithBackendDetailed]
  );

  // Firebase Auth State Listener (enforcing 24-hour session TTL and preserving backend-authenticated sessions)
  useEffect(() => {
    if (auth && isFirebaseConfigured()) {
      const unsubscribe = onAuthStateChanged(auth, async (fbUser) => {
        setIsAuthLoading(true);
        if (fbUser && fbUser.email) {
          // If an explicit login/signup handler is currently running, let it write the fresh 24h session
          if (isExplicitAuthInProgressRef.current) {
            setIsAuthLoading(false);
            return;
          }

          const rawStored = readRawStoredSession();
          const expiryCheck = resolveFirebaseSessionExpiry(
            rawStored,
            fbUser.metadata?.lastSignInTime
          );

          if (sessionExpiredOnBootRef.current || expiryCheck.expired) {
            await expireSessionNow(!sessionExpiredOnBootRef.current);
            setIsAuthLoading(false);
            return;
          }

          try {
            const isGoogleSession = Boolean(
              fbUser.providerData?.some((p) => p?.providerId === 'google.com')
            );
            const syncRes = await syncUserWithBackendDetailed(fbUser, {
              mode: 'login',
              provider: isGoogleSession ? 'google' : 'email',
            });
            if (syncRes.user) {
              const syncedUser = syncRes.user;
              setCurrentUser(syncedUser);
              setActiveRole(syncedUser.role === 'admin' ? 'admin' : 'student');
              writeStoredSession({
                currentUser: syncedUser,
                activeRole: syncedUser.role === 'admin' ? 'admin' : 'student',
                authSource: 'firebase',
                loginAt: expiryCheck.loginAt,
                expiresAt: expiryCheck.expiresAt,
              });
              loadUserCart(syncedUser.id);
              refreshUsers();
            } else {
              setCurrentUser(null);
              setActiveRole('guest');
              writeStoredSession({ currentUser: null, activeRole: 'guest' });
              await logoutFromFirebase();
              if (syncRes.googleDisabled && syncRes.error) {
                addToast(syncRes.error, 'error');
              }
            }
          } catch (e) {
            console.error('Error hydrating Firebase user session:', e);
          }
        } else {
          // Only clear if the stored session was Firebase-backed; keep valid (<24h) backend sessions alive
          const stored = readStoredSession();
          if (stored?.currentUser && stored.authSource === 'backend') {
            currentUserRef.current = stored.currentUser;
            await refreshCurrentUser();
          } else {
            setCurrentUser(null);
            setActiveRole('guest');
            writeStoredSession({ currentUser: null, activeRole: 'guest' });
          }
        }
        setIsAuthLoading(false);
      });

      return () => unsubscribe();
    } else {
      const stored = readStoredSession();
      if (stored?.currentUser) {
        currentUserRef.current = stored.currentUser;
        refreshCurrentUser().finally(() => setIsAuthLoading(false));
      } else {
        setIsAuthLoading(false);
      }
    }
  }, [addToast, expireSessionNow, loadUserCart, refreshCurrentUser, refreshUsers, syncUserWithBackendDetailed]);

  // Live 24-hour session expiration timer + tab visibility check
  useEffect(() => {
    if (!currentUser) return;

    const checkSessionValidity = () => {
      const rawStored = readRawStoredSession();
      if (!rawStored || isSessionExpired(rawStored)) {
        expireSessionNow(true);
        return false;
      }
      return true;
    };

    const rawStored = readRawStoredSession();
    const remainingMs = getRemainingSessionMs(rawStored);
    if (remainingMs <= 0) {
      expireSessionNow(true);
      return;
    }

    const timer = window.setTimeout(() => {
      checkSessionValidity();
    }, remainingMs + 50);

    const handleVisibility = () => {
      if (document.visibilityState === 'visible') {
        checkSessionValidity();
      }
    };

    document.addEventListener('visibilitychange', handleVisibility);
    return () => {
      window.clearTimeout(timer);
      document.removeEventListener('visibilitychange', handleVisibility);
    };
  }, [currentUser, expireSessionNow]);

  // Cross-tab BroadcastChannel & window focus live MongoDB sync
  useEffect(() => {
    let channel: BroadcastChannel | null = null;
    try {
      if (typeof window !== 'undefined' && 'BroadcastChannel' in window) {
        channel = new BroadcastChannel(SYNC_CHANNEL_NAME);
        channel.onmessage = (event) => {
          const { type, payload } = event.data || {};
          if (type !== 'SYNC_STATE' || !payload) return;

          if (payload.forceLogout) {
            setCart([]);
            setCurrentUser(null);
            setActiveRole('guest');
            writeStoredSession({ currentUser: null, activeRole: 'guest' });
            return;
          }
          if (Array.isArray(payload.lessons)) setLessons(sortLessons(payload.lessons));
          if (Array.isArray(payload.lessonAccess)) setLessonAccess(payload.lessonAccess);
          if (Array.isArray(payload.lessonProgress)) setLessonProgress(payload.lessonProgress);
          if (Array.isArray(payload.products)) setProducts(payload.products);
          if (Array.isArray(payload.orders)) setOrders(payload.orders);
          if (Array.isArray(payload.attendance)) setAttendance(payload.attendance);
          if (Array.isArray(payload.reviews)) setReviews(payload.reviews);
          if (Array.isArray(payload.cmsSections)) setCmsSections(payload.cmsSections);
          if (payload.platformSettings) setPlatformSettings(payload.platformSettings);
          if (payload.deliveryFees) setDeliveryFees(payload.deliveryFees);
          if (Array.isArray(payload.coupons)) setCoupons(payload.coupons);
          if (payload.noticeBoard) {
            setNoticeBoard({
              ...DEFAULT_NOTICE_BOARD,
              ...payload.noticeBoard,
              isActive: payload.noticeBoard.isActive === true,
            });
          }
          if (payload.legalPolicies) setLegalPolicies(payload.legalPolicies);
          if (Array.isArray(payload.users)) {
            setUsers(payload.users);
            const active = currentUserRef.current;
            if (active) {
              const match = payload.users.find(
                (u: User) =>
                  u.id === active.id ||
                  (u.email && active.email && u.email.toLowerCase() === active.email.toLowerCase())
              );
              if (match) {
                setCurrentUser(match);
                setActiveRole(match.role === 'admin' ? 'admin' : 'student');
              }
            }
          }
        };
      }
    } catch {
      // ignore
    }

    const handleFocus = () => {
      const rawStored = readRawStoredSession();
      if (currentUserRef.current && (!rawStored || isSessionExpired(rawStored))) {
        expireSessionNow(true);
        return;
      }
      refreshCurrentUser();
      refreshAllData();
    };

    window.addEventListener('focus', handleFocus);
    return () => {
      window.removeEventListener('focus', handleFocus);
      if (channel) channel.close();
    };
  }, [expireSessionNow, refreshAllData, refreshCurrentUser]);

  // --- Auth Handlers ---

  const login = async (
    email: string,
    password: string
  ): Promise<{ success: boolean; user?: User; role?: UserRole; status?: UserStatus; error?: string }> => {
    const trimmedEmail = email.trim().toLowerCase();
    const trimmedPassword = password.trim();

    if (!trimmedEmail || !trimmedPassword) {
      return { success: false, error: 'Please enter both email and password.' };
    }

    // 1. Verify directly against MongoDB via /api/auth/login FIRST so reset passwords are always authoritative
    let backendNotFound = false;
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: trimmedEmail, password: trimmedPassword }),
      });
      const data = await res.json();
      if (res.ok && data.success && data.user) {
        const backendUser = data.user as User;
        // Clear any lingering Firebase session so backend password auth stays cleanly authoritative
        if (isFirebaseConfigured() && auth && auth.currentUser) {
          isExplicitAuthInProgressRef.current = true;
          try {
            await logoutFromFirebase();
          } catch {
            // ignore
          } finally {
            isExplicitAuthInProgressRef.current = false;
          }
        }
        sessionExpiredOnBootRef.current = false;
        const freshSession = createTimedSession(backendUser, 'backend');
        writeStoredSession(freshSession);
        setCurrentUser(backendUser);
        setActiveRole(freshSession.activeRole);
        loadUserCart(backendUser.id);
        await refreshAllData();
        addToast(`Welcome back, ${backendUser.fullName}!`, 'success');
        return { success: true, user: backendUser, role: backendUser.role, status: backendUser.status };
      }
      if (res.status !== 404) {
        return {
          success: false,
          error: data.error || 'Invalid email or password. Please verify and try again.',
        };
      }
      backendNotFound = true;
    } catch (apiErr: any) {
      return {
        success: false,
        error: apiErr?.message || 'Unable to connect to authentication server.',
      };
    }

    // 2. Only fall back to Firebase Auth if the email was not yet present in MongoDB
    if (backendNotFound && isFirebaseConfigured() && auth) {
      isExplicitAuthInProgressRef.current = true;
      sessionExpiredOnBootRef.current = false;
      try {
        const fbUser = await loginWithFirebase(trimmedEmail, trimmedPassword, true);
        const syncedUser = await syncUserWithBackend(fbUser, { password: trimmedPassword, mode: 'login' });
        if (syncedUser) {
          const freshSession = createTimedSession(syncedUser, 'firebase');
          writeStoredSession(freshSession);
          setCurrentUser(syncedUser);
          setActiveRole(freshSession.activeRole);
          loadUserCart(syncedUser.id);
          await refreshAllData();
          addToast(`Welcome back, ${syncedUser.fullName}!`, 'success');
          return { success: true, user: syncedUser, role: syncedUser.role, status: syncedUser.status };
        }
      } catch (err: any) {
        console.warn('Firebase fallback login notice:', err?.code || err);
      } finally {
        isExplicitAuthInProgressRef.current = false;
      }
    }

    return {
      success: false,
      error: 'Invalid email or password. Please verify and try again.',
    };
  };

  // Unified Continue with Google handler used by both Login and Signup pages:
  // - Existing enrolled student/admin -> logs into their existing account normally
  // - No account found for that Gmail -> creates a new Pending enrollment saving Google Name, Email & Picture
  const authenticateWithGoogle = async (): Promise<{
    success: boolean;
    user?: User;
    role?: UserRole;
    status?: UserStatus;
    isNewUser?: boolean;
    notFound?: boolean;
    error?: string;
  }> => {
    if (!isFirebaseConfigured() || !auth) {
      return { success: false, error: 'Google authentication is not configured.' };
    }
    isExplicitAuthInProgressRef.current = true;
    sessionExpiredOnBootRef.current = false;
    try {
      const fbUser = await loginWithFirebaseGoogle();
      const { user: syncedUser, isNewUser, googleDisabled, error: syncError } =
        await syncUserWithBackendDetailed(fbUser, {
          mode: 'login',
          provider: 'google',
          allowCreate: true,
        });

      if (!syncedUser) {
        await logoutFromFirebase();
        setCurrentUser(null);
        setActiveRole('guest');
        writeStoredSession({ currentUser: null, activeRole: 'guest' });
        const errMsg =
          syncError || 'Could not complete Google authentication. Please try again.';
        if (googleDisabled) {
          addToast(errMsg, 'error');
        }
        return {
          success: false,
          error: errMsg,
        };
      }

      const freshSession = createTimedSession(syncedUser, 'firebase');
      writeStoredSession(freshSession);
      setCurrentUser(syncedUser);
      setActiveRole(freshSession.activeRole);
      loadUserCart(syncedUser.id);
      await refreshAllData();
      const updatedUsers = await refreshUsers();
      broadcastSync({ users: updatedUsers });

      if (syncedUser.role === 'admin') {
        addToast(`Welcome back, Administrator ${syncedUser.fullName}!`, 'success');
      } else if (isNewUser) {
        addToast(
          'New enrollment submitted with Google! Please complete your profile info while waiting for admin approval.',
          'success'
        );
      } else if (syncedUser.status === 'Active') {
        addToast(`Welcome back, ${syncedUser.fullName}!`, 'success');
      } else {
        addToast(`Signed in as ${syncedUser.fullName} (Status: ${syncedUser.status}).`, 'info');
      }

      return {
        success: true,
        user: syncedUser,
        role: syncedUser.role,
        status: syncedUser.status,
        isNewUser,
      };
    } catch (err: any) {
      if (err.code === 'auth/popup-closed-by-user') {
        return { success: false, error: 'Google sign-in window closed.' };
      }
      return { success: false, error: err?.message || 'Google authentication failed.' };
    } finally {
      isExplicitAuthInProgressRef.current = false;
    }
  };

  const loginWithGoogle = async () => authenticateWithGoogle();

  const loginWithApple = async (): Promise<{
    success: boolean;
    user?: User;
    role?: UserRole;
    status?: UserStatus;
    notFound?: boolean;
    error?: string;
  }> => {
    if (!isFirebaseConfigured() || !auth) {
      return { success: false, error: 'Apple sign-in is not configured.' };
    }
    isExplicitAuthInProgressRef.current = true;
    sessionExpiredOnBootRef.current = false;
    try {
      const fbUser = await loginWithFirebaseApple();
      const syncedUser = await syncUserWithBackend(fbUser, { mode: 'login' });

      if (!syncedUser) {
        await logoutFromFirebase();
        setCurrentUser(null);
        setActiveRole('guest');
        writeStoredSession({ currentUser: null, activeRole: 'guest' });
        return {
          success: false,
          notFound: true,
          error: 'No account found with this Apple ID. Please complete enrollment first.',
        };
      }

      const freshSession = createTimedSession(syncedUser, 'firebase');
      writeStoredSession(freshSession);
      setCurrentUser(syncedUser);
      setActiveRole(freshSession.activeRole);
      loadUserCart(syncedUser.id);
      await refreshAllData();
      addToast(`Welcome, ${syncedUser.fullName}!`, 'success');
      return { success: true, user: syncedUser, role: syncedUser.role, status: syncedUser.status };
    } catch (err: any) {
      if (err.code === 'auth/popup-closed-by-user') {
        return { success: false, error: 'Apple sign-in window closed.' };
      }
      return { success: false, error: err?.message || 'Apple sign-in failed.' };
    } finally {
      isExplicitAuthInProgressRef.current = false;
    }
  };

  const signupWithGoogle = async () => authenticateWithGoogle();

  const signupWithApple = async (extraData?: {
    level?: StudentLevel;
    mobile?: string;
    dateOfBirth?: string;
  }): Promise<{ success: boolean; user?: User; role?: UserRole; status?: UserStatus; error?: string }> => {
    if (!isFirebaseConfigured() || !auth) {
      return { success: false, error: 'Apple enrollment is not configured.' };
    }
    isExplicitAuthInProgressRef.current = true;
    sessionExpiredOnBootRef.current = false;
    try {
      const fbUser = await loginWithFirebaseApple();
      const syncedUser = await syncUserWithBackend(fbUser, {
        mode: 'signup',
        isNewRegistration: true,
        level: extraData?.level || 'Beginner',
        mobile: extraData?.mobile,
        dateOfBirth: extraData?.dateOfBirth,
      });

      if (!syncedUser) {
        return { success: false, error: 'Apple enrollment could not be saved to database.' };
      }

      const freshSession = createTimedSession(syncedUser, 'firebase');
      writeStoredSession(freshSession);
      setCurrentUser(syncedUser);
      setActiveRole(freshSession.activeRole);
      loadUserCart(syncedUser.id);

      const updatedUsers = await refreshUsers();
      broadcastSync({ users: updatedUsers });

      addToast(
        syncedUser.role === 'admin'
          ? `Welcome, Administrator ${syncedUser.fullName}!`
          : 'Enrollment submitted via Apple! Waiting for academy admin approval.',
        'success'
      );
      return { success: true, user: syncedUser, role: syncedUser.role, status: syncedUser.status };
    } catch (err: any) {
      if (err.code === 'auth/popup-closed-by-user') {
        return { success: false, error: 'Apple sign-up window closed.' };
      }
      return { success: false, error: err?.message || 'Apple sign-up failed.' };
    } finally {
      isExplicitAuthInProgressRef.current = false;
    }
  };

  const signup = async (
    userData: Partial<User>
  ): Promise<{ success: boolean; status?: UserStatus; error?: string }> => {
    const email = (userData.email || '').trim().toLowerCase();
    const pass = userData.password || '';
    const fullName = (userData.fullName || 'Student').trim();

    if (!email || !pass) {
      return { success: false, error: 'Email and password are required.' };
    }

    if (isFirebaseConfigured() && auth) {
      isExplicitAuthInProgressRef.current = true;
      sessionExpiredOnBootRef.current = false;
      try {
        const fbUser = await registerWithFirebase(email, pass, fullName);
        const syncedUser = await syncUserWithBackend(fbUser, {
          fullName,
          password: pass,
          mobile: userData.mobile,
          dateOfBirth: userData.dateOfBirth,
          level: userData.level || 'Beginner',
          isNewRegistration: true,
          mode: 'signup',
        });

        if (!syncedUser) {
          return { success: false, error: 'Could not persist account in database. Please try again.' };
        }

        const freshSession = createTimedSession(syncedUser, 'firebase');
        writeStoredSession(freshSession);
        setCurrentUser(syncedUser);
        setActiveRole(freshSession.activeRole);

        const updatedUsers = await refreshUsers();
        broadcastSync({ users: updatedUsers });

        addToast('Student registration submitted! Waiting for academy admin approval.', 'success');
        return { success: true, status: syncedUser.status };
      } catch (err: any) {
        let msg = err?.message || 'Registration failed. Please try again.';
        if (err.code === 'auth/email-already-in-use') {
          msg = 'An account with this email already exists. Please log in.';
        } else if (err.code === 'auth/weak-password') {
          msg = 'Password should be at least 6 characters long.';
        }
        return { success: false, error: msg };
      } finally {
        isExplicitAuthInProgressRef.current = false;
      }
    }

    // Backend MongoDB signup when Firebase is unavailable
    try {
      const res = await fetch('/api/auth/sync', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          firebaseUid: `user-${Date.now()}`,
          email,
          password: pass,
          fullName,
          mobile: userData.mobile || '',
          dateOfBirth: userData.dateOfBirth || '',
          level: userData.level || 'Beginner',
          mode: 'signup',
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.user) {
        return { success: false, error: data.error || 'Registration failed.' };
      }
      const createdUser = data.user as User;
      sessionExpiredOnBootRef.current = false;
      const freshSession = createTimedSession(createdUser, 'backend');
      writeStoredSession(freshSession);
      setCurrentUser(createdUser);
      setActiveRole(freshSession.activeRole);
      const updatedUsers = await refreshUsers();
      broadcastSync({ users: updatedUsers });
      addToast('Student registration submitted! Waiting for academy admin approval.', 'success');
      return { success: true, status: createdUser.status };
    } catch (err: any) {
      return { success: false, error: err?.message || 'Registration failed.' };
    }
  };

  const logout = async () => {
    if (isFirebaseConfigured() && auth) {
      try {
        await logoutFromFirebase();
      } catch (e) {
        console.error('Firebase logout error:', e);
      }
    }
    if (typeof window !== 'undefined') {
      localStorage.removeItem('guitart_session_expires_at');
      localStorage.removeItem('guitart_remember_me');
      localStorage.removeItem('guitart_remembered_email');
    }
    setCart([]);
    setCurrentUser(null);
    setActiveRole('guest');
    writeStoredSession({ currentUser: null, activeRole: 'guest' });
    broadcastSync({ forceLogout: true });
    addToast('Signed out successfully', 'info');
  };

  const requestPasswordResetLink = async (
    email: string
  ): Promise<{ success: boolean; resetUrl?: string; fullResetUrl?: string; token?: string; error?: string }> => {
    const normalizedEmail = email.toLowerCase().trim();
    if (!normalizedEmail) {
      return { success: false, error: 'Email address is required.' };
    }

    try {
      const res = await fetch('/api/auth/reset-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'request-reset', email: normalizedEmail }),
      });
      const data = await res.json();
      if (res.ok && data.success) {
        addToast('Password reset link sent to your email! 📧', 'success');
        return {
          success: true,
          resetUrl: data.resetUrl,
          fullResetUrl: data.fullResetUrl,
          token: data.token,
        };
      }
      return {
        success: false,
        error: data.error || 'No registered account found with this email address.',
      };
    } catch (e: any) {
      return { success: false, error: e?.message || 'Failed to send password reset email.' };
    }
  };

  const resetPassword = async (email: string): Promise<{ success: boolean; error?: string }> => {
    const normalizedEmail = email.toLowerCase().trim();
    if (!normalizedEmail) {
      return { success: false, error: 'Email address is required.' };
    }
    return requestPasswordResetLink(normalizedEmail);
  };

  const verifyPasswordResetToken = async (
    token: string,
    email?: string
  ): Promise<{ success: boolean; valid: boolean; email?: string; remainingSeconds?: number; error?: string }> => {
    if (!token) return { success: false, valid: false, error: 'No reset token provided.' };
    try {
      const res = await fetch('/api/auth/reset-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'verify-token', token, email }),
      });
      const data = await res.json();
      return {
        success: data.success ?? false,
        valid: data.valid ?? false,
        email: data.email,
        remainingSeconds: data.remainingSeconds,
        error: data.error,
      };
    } catch (e: any) {
      return { success: false, valid: false, error: e?.message || 'Failed to verify reset token.' };
    }
  };

  const completePasswordReset = async (
    token: string,
    email: string,
    newPassword: string
  ): Promise<{ success: boolean; error?: string }> => {
    if (!newPassword || newPassword.length < 6) {
      return { success: false, error: 'Password must be at least 6 characters.' };
    }
    const normalizedEmail = email.toLowerCase().trim();

    try {
      const res = await fetch('/api/auth/reset-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'reset-password',
          token,
          email: normalizedEmail,
          newPassword,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        return { success: false, error: data.error || 'Password reset failed.' };
      }
      // Clear any active Google/Firebase session so user signs in cleanly with email + new password
      if (isFirebaseConfigured() && auth && auth.currentUser) {
        try {
          await logoutFromFirebase();
        } catch {
          // ignore
        }
      }
      setCart([]);
      setCurrentUser(null);
      setActiveRole('guest');
      writeStoredSession({ currentUser: null, activeRole: 'guest' });
      broadcastSync({ forceLogout: true });

      addToast(
        'Password updated! Please sign in with your email and new password (Continue with Google is now disabled). 🔒',
        'success'
      );
      return { success: true };
    } catch (e: any) {
      return { success: false, error: e?.message || 'Password reset failed.' };
    }
  };

  // --- Profile & User Management Actions (MongoDB-synced) ---

  const updateProfile = async (data: Partial<User>): Promise<{ success: boolean; error?: string }> => {
    if (!currentUser) return { success: false, error: 'No active user found.' };

    const isSelfStudent = currentUser.role !== 'admin';
    const sanitizedData: Partial<User> = { ...data };
    if (isSelfStudent) {
      delete sanitizedData.role;
      delete sanitizedData.status;
      delete sanitizedData.levelLocked;
      // Student may set Guitar Skill Level strictly ONE TIME if not yet locked; afterwards Admin only
      if (currentUser.levelLocked) {
        delete sanitizedData.level;
      }
    }

    try {
      const searchKey = encodeURIComponent(currentUser.id || currentUser.email);
      const res = await fetch(`/api/users/${searchKey}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...sanitizedData,
          email: currentUser.email,
          isSelfProfileUpdate: isSelfStudent,
        }),
      });
      const respData = await res.json();
      if (!res.ok || !respData.success || !respData.user) {
        const err = respData?.error || 'Failed to save profile to MongoDB.';
        addToast(err, 'error');
        return { success: false, error: err };
      }

      const savedUser = respData.user as User;
      const stored = readStoredSession();
      setCurrentUser(savedUser);
      if (stored) {
        writeStoredSession(updateSessionUserPreservingExpiry(stored, savedUser));
      }

      setUsers((prev) => {
        const next = prev.map((u) =>
          u.id === savedUser.id || u.email.toLowerCase() === savedUser.email.toLowerCase()
            ? savedUser
            : u
        );
        broadcastSync({ users: next });
        return next;
      });

      if (isFirebaseConfigured() && auth && auth.currentUser) {
        try {
          const { updateFirebaseUserInfo } = await import('@/lib/firebase');
          await updateFirebaseUserInfo(savedUser.fullName, savedUser.avatarUrl);
        } catch (fbErr) {
          console.warn('Firebase profile sync notice:', fbErr);
        }
      }

      addToast('Profile updated and synced to database! ✨', 'success');
      return { success: true };
    } catch (e: any) {
      const err = e?.message || 'Failed to save profile.';
      addToast(err, 'error');
      return { success: false, error: err };
    }
  };

  const updateUserPassword = async (
    currentPassword?: string,
    newPassword?: string
  ): Promise<{ success: boolean; error?: string }> => {
    const active = currentUserRef.current;
    if (!active) {
      return { success: false, error: 'You must be signed in to update your password.' };
    }
    if (!currentPassword || !currentPassword.trim()) {
      return { success: false, error: 'Please enter your current password.' };
    }
    if (!newPassword || newPassword.trim().length < 6) {
      return { success: false, error: 'New password must be at least 6 characters.' };
    }
    if (newPassword.trim() === currentPassword.trim()) {
      return { success: false, error: 'New password must be different from your current password.' };
    }

    try {
      const res = await fetch('/api/auth/change-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userId: active.id,
          email: active.email,
          currentPassword: currentPassword.trim(),
          newPassword: newPassword.trim(),
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.success) {
        const errMsg = data?.error || 'Failed to update password.';
        addToast(errMsg, 'error');
        return { success: false, error: errMsg };
      }

      // Best-effort sync to Firebase Auth if signed into Firebase directly
      if (isFirebaseConfigured() && auth && auth.currentUser) {
        try {
          const { changeFirebasePassword } = await import('@/lib/firebase');
          await changeFirebasePassword(newPassword.trim());
        } catch (fbErr: any) {
          console.warn('Firebase password sync notice:', fbErr?.code || fbErr);
        }
      }

      addToast('Password updated and synced to database! 🔒', 'success');
      return { success: true };
    } catch (err: any) {
      const errMsg = err?.message || 'Failed to update password.';
      addToast(errMsg, 'error');
      return { success: false, error: errMsg };
    }
  };

  const approveUser = async (studentId: string): Promise<{ success: boolean; error?: string }> => {
    const student = users.find((u) => u.id === studentId);
    if (!student) return { success: false, error: 'Student not found.' };

    try {
      const lookupKey = encodeURIComponent(student.id || student.email);
      const res = await fetch(`/api/users/${lookupKey}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: 'Active' }),
      });
      const data = await res.json();
      if (!res.ok || !data.success || !data.user) {
        const err = data?.error || 'Failed to approve student.';
        addToast(err, 'error');
        return { success: false, error: err };
      }

      const savedStudent = data.user as User;
      setUsers((prev) => {
        const next = prev.map((u) => (u.id === savedStudent.id ? savedStudent : u));
        broadcastSync({ users: next });
        return next;
      });

      // Unlock Lesson #1 in MongoDB if a Lesson #1 exists
      const lesson1 = lessons.find((l) => l.lessonNumber === 1);
      if (lesson1) {
        const aliasStudentIds = Array.from(
          new Set([student.firebaseUid, student.email?.toLowerCase()].filter(Boolean))
        ) as string[];
        await fetch('/api/lesson-access', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            studentId: savedStudent.id,
            aliasStudentIds,
            lessonId: lesson1.id,
            isUnlocked: true,
          }),
        });
        const freshAccess = await refreshLessonAccess();
        broadcastSync({ lessonAccess: freshAccess });
      }

      addToast(`Student ${savedStudent.fullName} has been approved and activated! 🎉`, 'success');
      return { success: true };
    } catch (err: any) {
      const msg = err?.message || 'Failed to approve student.';
      addToast(msg, 'error');
      return { success: false, error: msg };
    }
  };

  const denyUser = async (studentId: string): Promise<{ success: boolean; error?: string }> => {
    const student = users.find((u) => u.id === studentId);
    if (!student) return { success: false, error: 'Student not found.' };

    try {
      const lookupKey = encodeURIComponent(student.id || student.email);
      const res = await fetch(`/api/users/${lookupKey}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: 'Rejected' }),
      });
      const data = await res.json();
      if (!res.ok || !data.success || !data.user) {
        const err = data?.error || 'Failed to deny student.';
        addToast(err, 'error');
        return { success: false, error: err };
      }

      const savedStudent = data.user as User;
      setUsers((prev) => {
        const next = prev.map((u) => (u.id === savedStudent.id ? savedStudent : u));
        broadcastSync({ users: next });
        return next;
      });

      addToast(`Student application for ${savedStudent.fullName} was denied.`, 'info');
      return { success: true };
    } catch (err: any) {
      const msg = err?.message || 'Failed to deny student.';
      addToast(msg, 'error');
      return { success: false, error: msg };
    }
  };

  const updateUserStatus = async (
    studentId: string,
    status: UserStatus
  ): Promise<{ success: boolean; error?: string }> => {
    const student = users.find((u) => u.id === studentId);
    if (!student) return { success: false, error: 'Student not found.' };

    try {
      const lookupKey = encodeURIComponent(student.id || student.email);
      const res = await fetch(`/api/users/${lookupKey}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status }),
      });
      const data = await res.json();
      if (!res.ok || !data.success || !data.user) {
        const err = data?.error || 'Failed to update student status.';
        addToast(err, 'error');
        return { success: false, error: err };
      }

      const savedStudent = data.user as User;
      setUsers((prev) => {
        const next = prev.map((u) => (u.id === savedStudent.id ? savedStudent : u));
        broadcastSync({ users: next });
        return next;
      });

      addToast(`Student status updated to ${status} for ${savedStudent.fullName}`, 'success');
      return { success: true };
    } catch (err: any) {
      const msg = err?.message || 'Failed to update student status.';
      addToast(msg, 'error');
      return { success: false, error: msg };
    }
  };

  const updateUser = async (
    studentId: string,
    data: Partial<User>
  ): Promise<{ success: boolean; error?: string }> => {
    const target = users.find(
      (u) => u.id === studentId || (data.email && u.email.toLowerCase() === data.email.toLowerCase())
    );
    try {
      const lookupKey = encodeURIComponent(target?.id || studentId);
      const res = await fetch(`/api/users/${lookupKey}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      });
      const respData = await res.json();
      if (!res.ok || !respData.success || !respData.user) {
        const err = respData?.error || 'Failed to update student.';
        addToast(err, 'error');
        return { success: false, error: err };
      }

      const savedUser = respData.user as User;
      setUsers((prev) => {
        const next = prev.map((u) => (u.id === savedUser.id ? savedUser : u));
        broadcastSync({ users: next });
        return next;
      });

      addToast('Student details updated successfully', 'success');
      return { success: true };
    } catch (e: any) {
      const msg = e?.message || 'Failed to update student.';
      addToast(msg, 'error');
      return { success: false, error: msg };
    }
  };

  const deleteUser = async (studentId: string): Promise<{ success: boolean; error?: string }> => {
    const student = users.find((u) => u.id === studentId);
    try {
      const res = await fetch(`/api/users/${encodeURIComponent(studentId)}`, { method: 'DELETE' });
      const data = await res.json();
      if (!res.ok || !data.success) {
        const err = data?.error || 'Failed to delete student.';
        addToast(err, 'error');
        return { success: false, error: err };
      }

      const identifiers = new Set(
        [studentId, student?.id, student?.firebaseUid, student?.email?.toLowerCase()].filter(Boolean)
      );

      setUsers((prev) => {
        const next = prev.filter((u) => u.id !== studentId);
        broadcastSync({ users: next });
        return next;
      });
      setLessonAccess((prev) => {
        const next = prev.filter((la) => !identifiers.has(la.studentId));
        broadcastSync({ lessonAccess: next });
        return next;
      });
      setLessonProgress((prev) => {
        const next = prev.filter((lp) => !identifiers.has(lp.studentId));
        broadcastSync({ lessonProgress: next });
        return next;
      });
      setAttendance((prev) => {
        const next = prev.filter((a) => !identifiers.has(a.studentId));
        broadcastSync({ attendance: next });
        return next;
      });

      addToast(`Student ${student?.fullName || ''} deleted permanently`, 'info');
      return { success: true };
    } catch (e: any) {
      const msg = e?.message || 'Failed to delete student.';
      addToast(msg, 'error');
      return { success: false, error: msg };
    }
  };

  // --- Lesson Access, Progress & Curriculum CRUD (strictly MongoDB-synced) ---

  const toggleLessonAccess = async (
    studentId: string,
    lessonId: string
  ): Promise<{ success: boolean; error?: string }> => {
    const targetStudent = users.find(
      (u) =>
        u.id === studentId ||
        (u.email && studentId && u.email.toLowerCase() === studentId.toLowerCase())
    );
    const canonicalStudentId = targetStudent?.id || studentId;
    const aliasStudentIds = Array.from(
      new Set(
        [studentId, targetStudent?.email?.toLowerCase(), targetStudent?.firebaseUid].filter(
          (id): id is string => Boolean(id) && id !== canonicalStudentId
        )
      )
    );
    const allIds = [canonicalStudentId, ...aliasStudentIds];

    const existingCanonical = lessonAccess.find(
      (la) => la.studentId === canonicalStudentId && la.lessonId === lessonId
    );
    const existingAny =
      existingCanonical ||
      lessonAccess.find((la) => allIds.includes(la.studentId) && la.lessonId === lessonId);
    const newState = existingAny ? !existingAny.isUnlocked : true;

    try {
      const res = await fetch('/api/lesson-access', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          studentId: canonicalStudentId,
          aliasStudentIds,
          lessonId,
          isUnlocked: newState,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        const err = data?.error || 'Failed to update lesson access.';
        addToast(err, 'error');
        return { success: false, error: err };
      }

      const savedRecord: LessonAccess = Array.isArray(data.records)
        ? data.records[0]
        : data.lessonAccess;

      setLessonAccess((prev) => {
        const filtered = prev.filter(
          (la) => !(allIds.includes(la.studentId) && la.lessonId === lessonId)
        );
        const next = [...filtered, savedRecord];
        broadcastSync({ lessonAccess: next });
        return next;
      });

      addToast(`Lesson ${newState ? 'unlocked' : 'locked'} for student`, 'success');
      return { success: true };
    } catch (e: any) {
      const msg = e?.message || 'Failed to update lesson access.';
      addToast(msg, 'error');
      return { success: false, error: msg };
    }
  };

  const bulkSetLessonAccess = async (
    studentId: string,
    lessonIds: string[],
    isUnlocked: boolean
  ): Promise<{ success: boolean; error?: string }> => {
    if (!lessonIds.length) return { success: true };

    const targetStudent = users.find(
      (u) =>
        u.id === studentId ||
        (u.email && studentId && u.email.toLowerCase() === studentId.toLowerCase())
    );
    const canonicalStudentId = targetStudent?.id || studentId;
    const aliasStudentIds = Array.from(
      new Set(
        [studentId, targetStudent?.email?.toLowerCase(), targetStudent?.firebaseUid].filter(
          (id): id is string => Boolean(id) && id !== canonicalStudentId
        )
      )
    );
    const allIds = [canonicalStudentId, ...aliasStudentIds];

    try {
      const res = await fetch('/api/lesson-access', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          studentId: canonicalStudentId,
          aliasStudentIds,
          lessonIds,
          isUnlocked,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        const err = data?.error || 'Failed to update bulk lesson access.';
        addToast(err, 'error');
        return { success: false, error: err };
      }

      const savedRecords: LessonAccess[] = Array.isArray(data.records)
        ? data.records
        : [data.lessonAccess];

      setLessonAccess((prev) => {
        const filtered = prev.filter(
          (la) => !(allIds.includes(la.studentId) && lessonIds.includes(la.lessonId))
        );
        const next = [...filtered, ...savedRecords];
        broadcastSync({ lessonAccess: next });
        return next;
      });

      addToast(`Lessons ${isUnlocked ? 'unlocked' : 'locked'} in bulk`, 'success');
      return { success: true };
    } catch (e: any) {
      const msg = e?.message || 'Failed to update bulk lesson access.';
      addToast(msg, 'error');
      return { success: false, error: msg };
    }
  };

  const markLessonProgress = async (
    lessonId: string,
    status: 'Unlocked' | 'In Progress' | 'Completed'
  ) => {
    if (!currentUser) return;
    const rosterStudent = usersRef.current.find(
      (u) =>
        u.id === currentUser.id ||
        (currentUser.firebaseUid && u.firebaseUid === currentUser.firebaseUid) ||
        (u.email && currentUser.email && u.email.toLowerCase() === currentUser.email.toLowerCase())
    );
    const studentId = rosterStudent?.id || currentUser.id;
    const aliasStudentIds = Array.from(
      new Set(
        [
          currentUser.id,
          currentUser.firebaseUid,
          currentUser.email?.toLowerCase(),
          rosterStudent?.id,
          rosterStudent?.firebaseUid,
          rosterStudent?.email?.toLowerCase(),
        ].filter((val): val is string => Boolean(val) && val !== studentId)
      )
    );
    const allIds = [studentId, ...aliasStudentIds];

    try {
      const res = await fetch('/api/lesson-progress', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ studentId, aliasStudentIds, lessonId, status }),
      });
      const data = await res.json();
      if (!res.ok || !data.success || !data.lessonProgress) {
        addToast(data?.error || 'Failed to update lesson progress.', 'error');
        return;
      }

      const saved = data.lessonProgress as UserLessonProgress;
      setLessonProgress((prev) => {
        const cleaned = prev.filter(
          (lp) => !(allIds.includes(lp.studentId) && lp.lessonId === lessonId)
        );
        const next = [...cleaned, saved];
        broadcastSync({ lessonProgress: next });
        return next;
      });

      addToast(
        status === 'Completed'
          ? 'Lesson marked as completed! 🎉'
          : status === 'In Progress'
          ? 'Lesson status updated to In Progress ⏳'
          : 'Lesson status reset to Unlocked',
        'success'
      );
    } catch (e: any) {
      addToast(e?.message || 'Failed to save lesson progress.', 'error');
    }
  };

  const createLesson = async (
    lessonData: Omit<Lesson, 'id' | 'createdAt'>
  ): Promise<{ success: boolean; lesson?: Lesson; error?: string }> => {
    try {
      const res = await fetch('/api/lessons', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(lessonData),
      });
      const data = await res.json();
      if (!res.ok || !data.success || !data.lesson) {
        const err = data?.error || 'Failed to save lesson to MongoDB.';
        addToast(err, 'error');
        return { success: false, error: err };
      }

      const newLesson = data.lesson as Lesson;
      setLessons((prev) => {
        const next = sortLessons([...prev.filter((l) => l.id !== newLesson.id), newLesson]);
        broadcastSync({ lessons: next });
        return next;
      });

      addToast('New lesson created and synced with MongoDB!', 'success');
      return { success: true, lesson: newLesson };
    } catch (e: any) {
      const err = e?.message || 'Network error while creating lesson.';
      addToast(err, 'error');
      return { success: false, error: err };
    }
  };

  const updateLesson = async (
    id: string,
    lessonData: Partial<Lesson>
  ): Promise<{ success: boolean; lesson?: Lesson; error?: string }> => {
    try {
      const res = await fetch(`/api/lessons/${encodeURIComponent(id)}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(lessonData),
      });
      const data = await res.json();
      if (!res.ok || !data.success || !data.lesson) {
        const err = data?.error || 'Failed to update lesson in MongoDB.';
        addToast(err, 'error');
        return { success: false, error: err };
      }

      const savedLesson = data.lesson as Lesson;
      setLessons((prev) => {
        const next = sortLessons(prev.map((l) => (l.id === id ? savedLesson : l)));
        broadcastSync({ lessons: next });
        return next;
      });

      addToast('Lesson updated and synced!', 'success');
      return { success: true, lesson: savedLesson };
    } catch (e: any) {
      const err = e?.message || 'Network error while updating lesson.';
      addToast(err, 'error');
      return { success: false, error: err };
    }
  };

  const deleteLesson = async (id: string): Promise<{ success: boolean; error?: string }> => {
    try {
      const res = await fetch(`/api/lessons/${encodeURIComponent(id)}`, { method: 'DELETE' });
      const data = await res.json();
      if (!res.ok || !data.success) {
        const err = data?.error || 'Failed to delete lesson.';
        addToast(err, 'error');
        return { success: false, error: err };
      }

      setLessons((prev) => {
        const next = prev.filter((l) => l.id !== id);
        broadcastSync({ lessons: next });
        return next;
      });
      setLessonAccess((prev) => {
        const next = prev.filter((la) => la.lessonId !== id);
        broadcastSync({ lessonAccess: next });
        return next;
      });
      setLessonProgress((prev) => {
        const next = prev.filter((lp) => lp.lessonId !== id);
        broadcastSync({ lessonProgress: next });
        return next;
      });

      addToast('Lesson deleted from database', 'info');
      return { success: true };
    } catch (e: any) {
      const err = e?.message || 'Network error while deleting lesson.';
      addToast(err, 'error');
      return { success: false, error: err };
    }
  };

  // --- Attendance ---

  const recordAttendance = async (
    attendanceData: Omit<Attendance, 'id'>
  ): Promise<{ success: boolean; attendance?: Attendance; error?: string }> => {
    try {
      const res = await fetch('/api/attendance', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(attendanceData),
      });
      const data = await res.json();
      if (!res.ok || !data.success || !data.attendance) {
        const err = data?.error || 'Failed to record attendance.';
        addToast(err, 'error');
        return { success: false, error: err };
      }

      const newRecord = data.attendance as Attendance;
      setAttendance((prev) => {
        const filtered = prev.filter(
          (item) =>
            item.id !== newRecord.id &&
            !(item.studentId === newRecord.studentId && item.date === newRecord.date)
        );
        const next = [newRecord, ...filtered].sort((a, b) => b.date.localeCompare(a.date));
        broadcastSync({ attendance: next });
        return next;
      });

      addToast(`Saved attendance for ${attendanceData.studentName}`, 'success');
      return { success: true, attendance: newRecord };
    } catch (e: any) {
      const err = e?.message || 'Network error recording attendance.';
      addToast(err, 'error');
      return { success: false, error: err };
    }
  };

  const deleteAttendance = async (id: string): Promise<{ success: boolean; error?: string }> => {
    try {
      const res = await fetch(`/api/attendance?id=${encodeURIComponent(id)}`, {
        method: 'DELETE',
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        const err = data?.error || 'Failed to delete attendance record.';
        addToast(err, 'error');
        return { success: false, error: err };
      }

      setAttendance((prev) => {
        const next = prev.filter((item) => item.id !== id);
        broadcastSync({ attendance: next });
        return next;
      });

      addToast('Attendance record removed.', 'info');
      return { success: true };
    } catch (e: any) {
      const err = e?.message || 'Network error deleting attendance.';
      addToast(err, 'error');
      return { success: false, error: err };
    }
  };

  // --- Cart & Merchandise CRUD ---

  const addToCart = (product: Product, quantity = 1) => {
    const existing = cart.find((item) => item.product.id === product.id);
    const updatedCart = existing
      ? cart.map((item) =>
          item.product.id === product.id ? { ...item, quantity: item.quantity + quantity } : item
        )
      : [...cart, { product, quantity }];
    setCart(updatedCart);
    if (currentUser?.id) saveUserCart(updatedCart, currentUser.id);
    addToast(`Added ${product.name} to cart`, 'success');
  };

  const removeFromCart = (productId: string) => {
    const updatedCart = cart.filter((item) => item.product.id !== productId);
    setCart(updatedCart);
    if (currentUser?.id) saveUserCart(updatedCart, currentUser.id);
    addToast('Item removed from cart', 'info');
  };

  const updateCartQuantity = (productId: string, quantity: number) => {
    if (quantity <= 0) {
      removeFromCart(productId);
      return;
    }
    const updatedCart = cart.map((item) =>
      item.product.id === productId ? { ...item, quantity } : item
    );
    setCart(updatedCart);
    if (currentUser?.id) saveUserCart(updatedCart, currentUser.id);
  };

  const clearCart = () => {
    setCart([]);
    if (currentUser?.id && typeof window !== 'undefined') {
      try {
        localStorage.removeItem(`guitart_cart_${currentUser.id}`);
      } catch {
        // ignore
      }
    }
  };

  const createProduct = async (
    productData: Omit<Product, 'id'>
  ): Promise<{ success: boolean; product?: Product; error?: string }> => {
    try {
      const res = await fetch('/api/products', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(productData),
      });
      const data = await res.json();
      if (!res.ok || !data.success || !data.product) {
        const err = data?.error || 'Failed to add product to database.';
        addToast(err, 'error');
        return { success: false, error: err };
      }

      const newProduct = data.product as Product;
      setProducts((prev) => {
        const next = [newProduct, ...prev];
        broadcastSync({ products: next });
        return next;
      });
      addToast('Product added to merchandise catalog!', 'success');
      return { success: true, product: newProduct };
    } catch (e: any) {
      const err = e?.message || 'Network error adding product.';
      addToast(err, 'error');
      return { success: false, error: err };
    }
  };

  const updateProduct = async (
    id: string,
    productData: Partial<Product>
  ): Promise<{ success: boolean; product?: Product; error?: string }> => {
    try {
      const res = await fetch(`/api/products/${encodeURIComponent(id)}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(productData),
      });
      const data = await res.json();
      if (!res.ok || !data.success || !data.product) {
        const err = data?.error || 'Failed to update product.';
        addToast(err, 'error');
        return { success: false, error: err };
      }

      const savedProduct = data.product as Product;
      setProducts((prev) => {
        const next = prev.map((p) => (p.id === id ? savedProduct : p));
        broadcastSync({ products: next });
        return next;
      });
      addToast('Product updated successfully', 'success');
      return { success: true, product: savedProduct };
    } catch (e: any) {
      const err = e?.message || 'Network error updating product.';
      addToast(err, 'error');
      return { success: false, error: err };
    }
  };

  const deleteProduct = async (id: string): Promise<{ success: boolean; error?: string }> => {
    try {
      const res = await fetch(`/api/products/${encodeURIComponent(id)}`, { method: 'DELETE' });
      const data = await res.json();
      if (!res.ok || !data.success) {
        const err = data?.error || 'Failed to delete product.';
        addToast(err, 'error');
        return { success: false, error: err };
      }

      setProducts((prev) => {
        const next = prev.filter((p) => p.id !== id);
        broadcastSync({ products: next });
        return next;
      });
      addToast('Product deleted from store', 'info');
      return { success: true };
    } catch (e: any) {
      const err = e?.message || 'Network error deleting product.';
      addToast(err, 'error');
      return { success: false, error: err };
    }
  };

  // --- Orders ---

  const placeOrder = async (
    orderData: Omit<Order, 'id' | 'createdAt' | 'orderStatus' | 'paymentStatus'>
  ): Promise<Order | null> => {
    try {
      const res = await fetch('/api/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(orderData),
      });
      const data = await res.json();
      if (!res.ok || !data.success || !data.order) {
        addToast(data?.error || 'Failed to place order.', 'error');
        return null;
      }

      const savedOrder = data.order as Order;

      if (orderData.couponCode) {
        const cleanCode = orderData.couponCode.trim().toUpperCase();
        const updatedCoupons = coupons.map((c) =>
          c.code.toUpperCase() === cleanCode ? { ...c, usageCount: (c.usageCount || 0) + 1 } : c
        );
        setCoupons(updatedCoupons);
        broadcastSync({ coupons: updatedCoupons });
        fetch('/api/billing', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ action: 'updateCoupons', coupons: updatedCoupons }),
        }).catch(() => {});
      }

      setOrders((prev) => {
        const next = [savedOrder, ...prev];
        broadcastSync({ orders: next });
        return next;
      });
      clearCart();
      addToast('Order placed successfully!', 'success');
      return savedOrder;
    } catch (e: any) {
      addToast(e?.message || 'Network error placing order.', 'error');
      return null;
    }
  };

  const verifyBkashPayment = async (orderId: string) => {
    try {
      const res = await fetch(`/api/orders/${encodeURIComponent(orderId)}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ paymentStatus: 'Verified', orderStatus: 'Confirmed' }),
      });
      if (!res.ok) {
        addToast('Failed to verify payment in database.', 'error');
        return;
      }
      setOrders((prev) => {
        const next = prev.map((o) =>
          o.id === orderId
            ? { ...o, paymentStatus: 'Verified' as PaymentStatus, orderStatus: 'Confirmed' as OrderStatus }
            : o
        );
        broadcastSync({ orders: next });
        return next;
      });
      addToast(`bKash Payment Verified for order ${orderId}`, 'success');
    } catch {
      addToast('Failed to verify payment.', 'error');
    }
  };

  const updateOrderStatus = async (orderId: string, orderStatus: OrderStatus) => {
    try {
      const res = await fetch(`/api/orders/${encodeURIComponent(orderId)}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ orderStatus }),
      });
      if (!res.ok) {
        addToast('Failed to update order status.', 'error');
        return;
      }
      setOrders((prev) => {
        const next = prev.map((o) => (o.id === orderId ? { ...o, orderStatus } : o));
        broadcastSync({ orders: next });
        return next;
      });
      addToast(`Order status set to ${orderStatus}`, 'info');
    } catch {
      addToast('Failed to update order status.', 'error');
    }
  };

  const updatePaymentStatus = async (orderId: string, paymentStatus: PaymentStatus) => {
    try {
      const res = await fetch(`/api/orders/${encodeURIComponent(orderId)}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ paymentStatus }),
      });
      if (!res.ok) {
        addToast('Failed to update payment status.', 'error');
        return;
      }
      setOrders((prev) => {
        const next = prev.map((o) => (o.id === orderId ? { ...o, paymentStatus } : o));
        broadcastSync({ orders: next });
        return next;
      });
      addToast(`Payment status updated to ${paymentStatus} for order #${orderId.slice(-6)}`, 'success');
    } catch {
      addToast('Failed to update payment status.', 'error');
    }
  };

  // --- CMS Actions ---

  const updateCmsSection = async (
    id: string,
    data: Partial<HomepageSection>
  ): Promise<{ success: boolean; section?: HomepageSection; error?: string }> => {
    try {
      const res = await fetch(`/api/cms?key=${encodeURIComponent(id)}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      });
      const resp = await res.json().catch(() => ({}));
      if (!res.ok || !resp.success) {
        const errMsg = resp?.error || 'Failed to update homepage section.';
        addToast(errMsg, 'error');
        return { success: false, error: errMsg };
      }
      if (Array.isArray(resp.cmsSections) && resp.cmsSections.length > 0) {
        setCmsSections(resp.cmsSections);
        broadcastSync({ cmsSections: resp.cmsSections });
      } else if (resp.cmsSection) {
        setCmsSections((prev) => {
          const next = prev.map((sec) => (sec.id === id ? { ...sec, ...resp.cmsSection } : sec));
          broadcastSync({ cmsSections: next });
          return next;
        });
      }
      addToast('Section saved & synced live to MongoDB', 'success');
      return { success: true, section: resp.cmsSection };
    } catch (e: any) {
      const errMsg = e?.message || 'Failed to update homepage section.';
      addToast(errMsg, 'error');
      return { success: false, error: errMsg };
    }
  };

  const toggleCmsSection = async (id: string): Promise<{ success: boolean; error?: string }> => {
    const section = cmsSections.find((s) => s.id === id);
    if (!section) return { success: false, error: 'Section not found' };
    try {
      const res = await fetch(`/api/cms?key=${encodeURIComponent(id)}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ enabled: !section.enabled }),
      });
      const resp = await res.json().catch(() => ({}));
      if (!res.ok || !resp.success) {
        const errMsg = resp?.error || 'Failed to toggle section visibility.';
        addToast(errMsg, 'error');
        return { success: false, error: errMsg };
      }
      if (Array.isArray(resp.cmsSections) && resp.cmsSections.length > 0) {
        setCmsSections(resp.cmsSections);
        broadcastSync({ cmsSections: resp.cmsSections });
      } else {
        setCmsSections((prev) => {
          const next = prev.map((sec) => (sec.id === id ? { ...sec, enabled: !sec.enabled } : sec));
          broadcastSync({ cmsSections: next });
          return next;
        });
      }
      addToast(
        `${!section.enabled ? 'Enabled' : 'Hidden'} section & synced live`,
        'info'
      );
      return { success: true };
    } catch (e: any) {
      const errMsg = e?.message || 'Failed to toggle section visibility.';
      addToast(errMsg, 'error');
      return { success: false, error: errMsg };
    }
  };

  const reorderCmsSections = async (
    orderedIds: string[]
  ): Promise<{ success: boolean; error?: string }> => {
    if (!orderedIds.length) return { success: false, error: 'Empty section order' };

    // Optimistically apply order while awaiting atomic DB persistence
    const previous = cmsSections;
    const orderMap = new Map(orderedIds.map((id, i) => [id, i + 1]));
    const optimistic = [...cmsSections]
      .map((s) => ({ ...s, order: orderMap.get(s.id) ?? s.order }))
      .sort((a, b) => a.order - b.order);
    setCmsSections(optimistic);

    try {
      const res = await fetch('/api/cms', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'reorder', orderedIds }),
      });
      const resp = await res.json().catch(() => ({}));
      if (!res.ok || !resp.success || !Array.isArray(resp.cmsSections)) {
        setCmsSections(previous);
        const errMsg = resp?.error || 'Failed to save new section order.';
        addToast(errMsg, 'error');
        return { success: false, error: errMsg };
      }
      setCmsSections(resp.cmsSections);
      broadcastSync({ cmsSections: resp.cmsSections });
      addToast('Section order synced live to MongoDB', 'info');
      return { success: true };
    } catch (e: any) {
      setCmsSections(previous);
      const errMsg = e?.message || 'Failed to rearrange section order.';
      addToast(errMsg, 'error');
      return { success: false, error: errMsg };
    }
  };

  const moveCmsSection = async (
    id: string,
    direction: 'up' | 'down'
  ): Promise<{ success: boolean; error?: string }> => {
    const sorted = [...cmsSections].sort((a, b) => a.order - b.order);
    const idx = sorted.findIndex((s) => s.id === id);
    if (idx < 0) return { success: false, error: 'Section not found' };
    const targetIdx = direction === 'up' ? idx - 1 : idx + 1;
    if (targetIdx < 0 || targetIdx >= sorted.length) return { success: false, error: 'Out of bounds' };

    const reordered = [...sorted];
    const [moved] = reordered.splice(idx, 1);
    reordered.splice(targetIdx, 0, moved);

    return reorderCmsSections(reordered.map((s) => s.id));
  };

  const resetCmsSection = async (id: string): Promise<{ success: boolean; error?: string }> => {
    try {
      const res = await fetch('/api/cms', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'reset', key: id }),
      });
      const resp = await res.json().catch(() => ({}));
      if (!res.ok || !resp.success || !Array.isArray(resp.cmsSections)) {
        const errMsg = resp?.error || 'Failed to reset section to default.';
        addToast(errMsg, 'error');
        return { success: false, error: errMsg };
      }
      setCmsSections(resp.cmsSections);
      broadcastSync({ cmsSections: resp.cmsSections });
      addToast('Section restored to default & synced live', 'info');
      return { success: true };
    } catch (e: any) {
      const errMsg = e?.message || 'Failed to reset section.';
      addToast(errMsg, 'error');
      return { success: false, error: errMsg };
    }
  };

  // --- Platform, Billing, Coupons, Notice Board, Legal Policies ---

  const updatePlatformSettings = async (settings: Partial<PlatformSettings>) => {
    try {
      const res = await fetch('/api/billing', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'updatePlatformSettings', platformSettings: settings }),
      });
      if (res.ok) {
        const data = await res.json();
        if (data?.platformSettings) {
          setPlatformSettings(data.platformSettings);
          broadcastSync({ platformSettings: data.platformSettings });
        }
      }
    } catch (e) {
      console.warn('Platform settings DB sync failed:', e);
    }
  };

  const updateDeliveryFees = async (fees: DeliveryFees): Promise<{ success: boolean; error?: string }> => {
    const updatedFees = {
      insideDhaka: Number(fees.insideDhaka) || 0,
      outsideDhaka: Number(fees.outsideDhaka) || 0,
    };
    try {
      const res = await fetch('/api/billing', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'updateDeliveryFees', deliveryFees: updatedFees }),
      });
      if (!res.ok) {
        addToast('Failed to save delivery fees.', 'error');
        return { success: false, error: 'Failed to save delivery fees.' };
      }
      setDeliveryFees(updatedFees);
      broadcastSync({ deliveryFees: updatedFees });
      addToast('Delivery fees updated and synced live!', 'success');
      return { success: true };
    } catch (e: any) {
      addToast('Failed to save delivery fees.', 'error');
      return { success: false, error: e?.message };
    }
  };

  const createCoupon = async (
    couponData: Omit<Coupon, 'id' | 'usageCount' | 'createdAt'>
  ): Promise<{ success: boolean; coupon?: Coupon; error?: string }> => {
    const normalizedCode = couponData.code.trim().toUpperCase();
    if (!normalizedCode) {
      return { success: false, error: 'Coupon code cannot be empty.' };
    }
    if (coupons.some((c) => c.code.toUpperCase() === normalizedCode)) {
      return { success: false, error: `Coupon code "${normalizedCode}" already exists.` };
    }

    const newCoupon: Coupon = {
      ...couponData,
      id: `cpn-${Date.now()}`,
      code: normalizedCode,
      usageCount: 0,
      createdAt: new Date().toISOString().split('T')[0],
    };

    const updated = [newCoupon, ...coupons];
    try {
      const res = await fetch('/api/billing', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'updateCoupons', coupons: updated }),
      });
      if (!res.ok) {
        return { success: false, error: 'Failed to save coupon to database.' };
      }
      setCoupons(updated);
      broadcastSync({ coupons: updated });
      addToast(`Coupon "${normalizedCode}" created successfully!`, 'success');
      return { success: true, coupon: newCoupon };
    } catch (e: any) {
      return { success: false, error: e?.message || 'Failed to save coupon.' };
    }
  };

  const updateCoupon = async (
    id: string,
    data: Partial<Coupon>
  ): Promise<{ success: boolean; error?: string }> => {
    const updated = coupons.map((c) =>
      c.id === id ? { ...c, ...data, code: (data.code || c.code).trim().toUpperCase() } : c
    );
    try {
      const res = await fetch('/api/billing', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'updateCoupons', coupons: updated }),
      });
      if (!res.ok) return { success: false, error: 'Failed to update coupon.' };
      setCoupons(updated);
      broadcastSync({ coupons: updated });
      addToast('Coupon updated successfully', 'success');
      return { success: true };
    } catch (e: any) {
      return { success: false, error: e?.message };
    }
  };

  const deleteCoupon = async (id: string): Promise<{ success: boolean; error?: string }> => {
    const updated = coupons.filter((c) => c.id !== id);
    try {
      const res = await fetch('/api/billing', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'updateCoupons', coupons: updated }),
      });
      if (!res.ok) return { success: false, error: 'Failed to delete coupon.' };
      setCoupons(updated);
      broadcastSync({ coupons: updated });
      addToast('Coupon removed', 'info');
      return { success: true };
    } catch (e: any) {
      return { success: false, error: e?.message };
    }
  };

  const toggleCouponStatus = async (id: string): Promise<{ success: boolean; error?: string }> => {
    const target = coupons.find((c) => c.id === id);
    if (!target) return { success: false, error: 'Coupon not found' };
    const updated = coupons.map((c) => (c.id === id ? { ...c, isActive: !c.isActive } : c));
    try {
      const res = await fetch('/api/billing', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'updateCoupons', coupons: updated }),
      });
      if (!res.ok) return { success: false, error: 'Failed to toggle coupon.' };
      setCoupons(updated);
      broadcastSync({ coupons: updated });
      addToast(`Coupon ${target.code} is now ${!target.isActive ? 'Active' : 'Disabled'}`, 'info');
      return { success: true };
    } catch (e: any) {
      return { success: false, error: e?.message };
    }
  };

  const validateCoupon = (
    code: string,
    subtotal: number
  ): { valid: boolean; coupon?: Coupon; discount: number; error?: string } => {
    const clean = code.trim().toUpperCase();
    if (!clean) {
      return { valid: false, discount: 0, error: 'Please enter a coupon code.' };
    }

    const coupon = coupons.find((c) => c.code.toUpperCase() === clean);
    if (!coupon) {
      return { valid: false, discount: 0, error: `Invalid coupon code "${clean}".` };
    }

    if (!coupon.isActive) {
      return { valid: false, discount: 0, error: `Coupon "${clean}" is currently inactive.` };
    }

    if (coupon.expiryDate) {
      const exp = new Date(coupon.expiryDate);
      exp.setHours(23, 59, 59, 999);
      if (Date.now() > exp.getTime()) {
        return { valid: false, discount: 0, error: `Coupon "${clean}" has expired.` };
      }
    }

    if (coupon.usageLimit && (coupon.usageCount || 0) >= coupon.usageLimit) {
      return {
        valid: false,
        discount: 0,
        error: `Coupon "${clean}" has reached its maximum usage limit of ${coupon.usageLimit} redemptions.`,
      };
    }

    if (coupon.minOrderAmount && subtotal < coupon.minOrderAmount) {
      return {
        valid: false,
        discount: 0,
        error: `Coupon "${clean}" requires a minimum order of ৳${coupon.minOrderAmount}. (Current subtotal: ৳${subtotal})`,
      };
    }

    let discount = 0;
    if (coupon.discountType === 'percentage') {
      discount = Math.round((subtotal * coupon.discountValue) / 100);
      if (coupon.maxDiscount && discount > coupon.maxDiscount) {
        discount = coupon.maxDiscount;
      }
    } else {
      discount = Math.min(subtotal, coupon.discountValue);
    }

    return { valid: true, coupon, discount };
  };

  const updateNoticeBoard = async (
    notice: Partial<NoticeBoard>
  ): Promise<{ success: boolean; error?: string }> => {
    const nextIsActive =
      notice.isActive !== undefined ? notice.isActive === true : noticeBoard.isActive === true;
    const updated: NoticeBoard = {
      ...noticeBoard,
      ...notice,
      isActive: nextIsActive,
      updatedAt: new Date().toISOString(),
    };
    try {
      const res = await fetch('/api/billing', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'updateNoticeBoard', noticeBoard: updated }),
      });
      const resp = await res.json().catch(() => ({}));
      if (!res.ok || !resp.success) {
        addToast(resp?.error || 'Failed to update notice board.', 'error');
        return { success: false, error: resp?.error || 'Failed to update notice board.' };
      }
      const savedNotice: NoticeBoard = {
        ...DEFAULT_NOTICE_BOARD,
        ...(resp.noticeBoard || updated),
        isActive: (resp.noticeBoard ? resp.noticeBoard.isActive : updated.isActive) === true,
      };
      setNoticeBoard(savedNotice);
      broadcastSync({ noticeBoard: savedNotice });
      addToast(
        savedNotice.isActive
          ? 'Notice saved & live broadcast enabled!'
          : 'Notice saved — live broadcast is disabled.',
        savedNotice.isActive ? 'success' : 'info'
      );
      return { success: true };
    } catch (e: any) {
      addToast('Failed to update notice board.', 'error');
      return { success: false, error: e?.message };
    }
  };

  const updateLegalPolicy = async (
    key: keyof LegalPolicies,
    data: Partial<PolicyPageContent>
  ): Promise<{ success: boolean; error?: string }> => {
    const updated: LegalPolicies = {
      ...legalPolicies,
      [key]: {
        ...legalPolicies[key],
        ...data,
        lastUpdated:
          data.lastUpdated ||
          new Date().toLocaleDateString('en-US', { month: 'long', year: 'numeric' }),
      },
    };
    try {
      const res = await fetch('/api/billing', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'updateLegalPolicies', legalPolicies: updated }),
      });
      const resp = await res.json().catch(() => ({}));
      if (!res.ok || !resp.success) {
        const errMsg = resp?.error || 'Failed to save legal policy to database.';
        addToast(errMsg, 'error');
        return { success: false, error: errMsg };
      }
      const savedPolicies = resp.legalPolicies || updated;
      setLegalPolicies(savedPolicies);
      broadcastSync({ legalPolicies: savedPolicies });
      addToast(`Saved & synced "${savedPolicies[key]?.title || updated[key].title}"`, 'success');
      return { success: true };
    } catch (e: any) {
      const errMsg = e?.message || 'Failed to save legal policy.';
      addToast(errMsg, 'error');
      return { success: false, error: errMsg };
    }
  };

  // --- Student Reviews ---

  const submitReview = async (
    reviewData: Partial<StudentReview>
  ): Promise<{ success: boolean; review?: StudentReview; error?: string }> => {
    try {
      const res = await fetch('/api/reviews', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(reviewData),
      });
      const data = await res.json();
      if (!res.ok || !data.success || !data.review) {
        return { success: false, error: data?.error || 'Failed to submit review.' };
      }

      const savedRev: StudentReview = data.review;
      setReviews((prev) => {
        const exists = prev.some(
          (r) => r.id === savedRev.id || r.studentEmail === savedRev.studentEmail
        );
        const next = exists
          ? prev.map((r) =>
              r.id === savedRev.id || r.studentEmail === savedRev.studentEmail ? savedRev : r
            )
          : [savedRev, ...prev];
        broadcastSync({ reviews: next });
        return next;
      });
      addToast('Review submitted successfully! Thank you for your feedback! ⭐', 'success');
      return { success: true, review: savedRev };
    } catch (e: any) {
      return { success: false, error: e?.message || 'Failed to submit review.' };
    }
  };

  const deleteReview = async (id: string): Promise<{ success: boolean; error?: string }> => {
    try {
      const res = await fetch(`/api/reviews/${encodeURIComponent(id)}`, { method: 'DELETE' });
      const data = await res.json();
      if (!res.ok || !data.success) {
        const err = data?.error || 'Failed to delete review.';
        addToast(err, 'error');
        return { success: false, error: err };
      }
      setReviews((prev) => {
        const next = prev.filter((r) => r.id !== id);
        broadcastSync({ reviews: next });
        return next;
      });
      addToast('Review removed.', 'info');
      return { success: true };
    } catch (e: any) {
      const err = e?.message || 'Failed to delete review.';
      addToast(err, 'error');
      return { success: false, error: err };
    }
  };

  return (
    <StoreContext.Provider
      value={{
        currentUser,
        activeRole,
        adminName,
        isAuthLoading,
        isDataLoading,
        users,
        lessons,
        lessonAccess,
        lessonProgress,
        attendance,
        products,
        orders,
        cart,
        cmsSections,
        platformSettings,
        isPlatformLoading,
        deliveryFees,
        coupons,
        noticeBoard,
        legalPolicies,
        updateLegalPolicy,
        reviews,
        submitReview,
        deleteReview,
        refreshReviews,
        toasts,
        addToast,
        removeToast,
        login,
        loginWithGoogle,
        loginWithApple,
        signupWithGoogle,
        signupWithApple,
        logout,
        signup,
        resetPassword,
        requestPasswordResetLink,
        verifyPasswordResetToken,
        completePasswordReset,
        refreshCurrentUser,
        refreshUsers,
        refreshLessons,
        refreshLessonAccess,
        refreshLessonProgress,
        refreshAttendance,
        refreshCms,
        refreshBilling,
        refreshAllData,
        setUsers,
        updateProfile,
        updateUserPassword,
        updateUserStatus,
        approveUser,
        denyUser,
        updateUser,
        deleteUser,
        toggleLessonAccess,
        bulkSetLessonAccess,
        markLessonProgress,
        createLesson,
        updateLesson,
        deleteLesson,
        recordAttendance,
        deleteAttendance,
        addToCart,
        removeFromCart,
        updateCartQuantity,
        clearCart,
        createProduct,
        updateProduct,
        deleteProduct,
        placeOrder,
        verifyBkashPayment,
        updateOrderStatus,
        updatePaymentStatus,
        updateCmsSection,
        toggleCmsSection,
        moveCmsSection,
        reorderCmsSections,
        resetCmsSection,
        updatePlatformSettings,
        updateDeliveryFees,
        createCoupon,
        updateCoupon,
        deleteCoupon,
        toggleCouponStatus,
        validateCoupon,
        updateNoticeBoard,
      }}
    >
      {children}
    </StoreContext.Provider>
  );
};

export const useStore = () => {
  const context = useContext(StoreContext);
  if (!context) {
    throw new Error('useStore must be used within a StoreProvider');
  }
  return context;
};
