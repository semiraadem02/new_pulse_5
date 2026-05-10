import AsyncStorage from "@react-native-async-storage/async-storage";
import React, { createContext, useContext, useEffect, useState } from "react";
import {
  supabase,
  getDoctorByUserId,
  getNotifications,
  markNotificationsRead,
  subscribeToNotifications,
} from "@/lib/supabase";

export type UserRole = "client" | "provider" | null;
export type Language = "en" | "am" | "om" | "ar";
export type ServiceType = "onsite" | "online" | "homecare";

export interface User {
  id: string;
  name: string;
  email: string;
  phone: string;
  role: UserRole;
  avatar?: string;
  doctorStatus?: string; // 'Pending' | 'Active' | 'Disabled' | 'Declined'
}

export interface Booking {
  id: string;
  providerId: string;
  providerName: string;
  specialty: string;
  serviceType: ServiceType;
  status: "pending" | "confirmed" | "completed" | "cancelled" | "scheduled" | "declined";
  date: string;
  time: string;
  amount: number;
  currency: string;
  rating?: number;
}

export interface Notification {
  id: string;
  title: string;
  body: string;
  read: boolean;
  createdAt: string;
  type: "booking" | "approval" | "cancellation" | "info";
}

interface AppContextType {
  user: User | null;
  userRole: UserRole;
  setUserRole: (role: UserRole) => Promise<void>;
  setUser: (user: User | null) => Promise<void>;
  bookings: Booking[];
  addBooking: (booking: Booking) => Promise<void>;
  updateBooking: (id: string, updates: Partial<Booking>) => Promise<void>;
  notifications: Notification[];
  addNotification: (n: Notification) => void;
  markAllRead: () => void;
  unreadCount: number;
  isDark: boolean;
  toggleTheme: () => void;
  language: Language;
  setLanguage: (lang: Language) => void;
  searchQuery: string;
  setSearchQuery: (q: string) => void;
  showAmbulance: boolean;
  setShowAmbulance: (v: boolean) => void;
  isSessionLoading: boolean;
}

export const AppContext = createContext<AppContextType | null>(null);

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [user, setUserState] = useState<User | null>(null);
  const [userRole, setUserRoleState] = useState<UserRole>(null);
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [isDark, setIsDark] = useState(false);
  const [language, setLanguageState] = useState<Language>("en");
  const [searchQuery, setSearchQuery] = useState("");
  const [showAmbulance, setShowAmbulance] = useState(true);
  const [isSessionLoading, setIsSessionLoading] = useState(true);

  useEffect(() => {
    let mounted = true;
    let notifUnsub: (() => void) | null = null;

    const restoreSession = async () => {
      try {
        const [darkRaw, langRaw, bookingsRaw] = await Promise.all([
          AsyncStorage.getItem("isDark"),
          AsyncStorage.getItem("language"),
          AsyncStorage.getItem("bookings"),
        ]);
        if (darkRaw === "true") setIsDark(true);
        if (langRaw) setLanguageState(langRaw as Language);
        if (bookingsRaw) setBookings(JSON.parse(bookingsRaw));

        const { data: { session } } = await supabase.auth.getSession();

        if (session?.user && mounted) {
          // Determine role: if user has a doctors row they are a provider
          let doctorProfile: any = null;
          try {
            doctorProfile = await getDoctorByUserId(session.user.id);
          } catch {
            // No doctors row = client
          }

          const role: UserRole = doctorProfile ? "provider" : "client";
          const name = doctorProfile?.name ?? session.user.user_metadata?.name ?? session.user.email?.split("@")[0] ?? "User";

          const restored: User = {
            id: session.user.id,
            name,
            email: session.user.email ?? "",
            phone: doctorProfile?.phone ?? "",
            role,
            avatar: undefined,
            doctorStatus: doctorProfile?.status ?? undefined,
          };
          if (mounted) {
            setUserState(restored);
            setUserRoleState(role);
          }

          // Load notifications
          try {
            const remoteNotifs = await getNotifications(session.user.id);
            if (remoteNotifs.length > 0 && mounted) {
              setNotifications(
                remoteNotifs.map((n: any) => ({
                  id: n.id,
                  title: n.title,
                  body: n.body,
                  read: n.read,
                  createdAt: n.created_at,
                  type: (n.type ?? "info") as Notification["type"],
                }))
              );
            }
          } catch {}

          // Realtime notifications
          if (mounted) {
            const notifChannel = subscribeToNotifications(session.user.id, (n: any) => {
              if (!mounted) return;
              setNotifications((prev) => [
                {
                  id: n.id,
                  title: n.title,
                  body: n.body,
                  read: false,
                  createdAt: n.created_at,
                  type: (n.type ?? "info") as Notification["type"],
                },
                ...prev,
              ]);
            });
            notifUnsub = () => notifChannel.unsubscribe();
          }
        } else if (mounted) {
          const userRaw = await AsyncStorage.getItem("user");
          const roleRaw = await AsyncStorage.getItem("userRole");
          if (userRaw) setUserState(JSON.parse(userRaw));
          if (roleRaw) setUserRoleState(roleRaw as UserRole);
        }
      } catch {
        try {
          const [userRaw, roleRaw] = await Promise.all([
            AsyncStorage.getItem("user"),
            AsyncStorage.getItem("userRole"),
          ]);
          if (userRaw && mounted) setUserState(JSON.parse(userRaw));
          if (roleRaw && mounted) setUserRoleState(roleRaw as UserRole);
        } catch {}
      } finally {
        if (mounted) setIsSessionLoading(false);
      }
    };

    restoreSession();

    const { data: { subscription } } = supabase.auth.onAuthStateChange(async (event, session) => {
      if (!mounted) return;

      if (event === "SIGNED_IN" && session?.user) {
        let doctorProfile: any = null;
        try { doctorProfile = await getDoctorByUserId(session.user.id); } catch {}

        const role: UserRole = doctorProfile ? "provider" : "client";
        const name = doctorProfile?.name ?? session.user.user_metadata?.name ?? session.user.email?.split("@")[0] ?? "User";

        const newUser: User = {
          id: session.user.id,
          name,
          email: session.user.email ?? "",
          phone: doctorProfile?.phone ?? "",
          role,
          avatar: undefined,
          doctorStatus: doctorProfile?.status ?? undefined,
        };
        setUserState(newUser);
        setUserRoleState(role);
        await AsyncStorage.setItem("user", JSON.stringify(newUser));
        await AsyncStorage.setItem("userRole", role ?? "client");
      }

      if (event === "SIGNED_OUT") {
        setUserState(null);
        setUserRoleState(null);
        setBookings([]);
        setNotifications([]);
        await AsyncStorage.multiRemove(["user", "userRole", "bookings"]);
      }
    });

    return () => {
      mounted = false;
      subscription.unsubscribe();
      if (notifUnsub) notifUnsub();
    };
  }, []);

  const setUserRole = async (role: UserRole) => {
    setUserRoleState(role);
    if (role) await AsyncStorage.setItem("userRole", role);
    else await AsyncStorage.removeItem("userRole");
  };

  const setUser = async (u: User | null) => {
    setUserState(u);
    if (u) await AsyncStorage.setItem("user", JSON.stringify(u));
    else await AsyncStorage.removeItem("user");
  };

  const addBooking = async (booking: Booking) => {
    const updated = [...bookings, booking];
    setBookings(updated);
    await AsyncStorage.setItem("bookings", JSON.stringify(updated));
  };

  const updateBooking = async (id: string, updates: Partial<Booking>) => {
    const updated = bookings.map((b) => (b.id === id ? { ...b, ...updates } : b));
    setBookings(updated);
    await AsyncStorage.setItem("bookings", JSON.stringify(updated));
  };

  const addNotification = (n: Notification) => {
    setNotifications((prev) => [n, ...prev]);
  };

  const markAllRead = async () => {
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
    if (user?.id) {
      try { await markNotificationsRead(user.id); } catch {}
    }
  };

  const toggleTheme = async () => {
    const next = !isDark;
    setIsDark(next);
    await AsyncStorage.setItem("isDark", next ? "true" : "false");
  };

  const setLanguage = async (lang: Language) => {
    setLanguageState(lang);
    await AsyncStorage.setItem("language", lang);
  };

  const unreadCount = notifications.filter((n) => !n.read).length;

  return (
    <AppContext.Provider
      value={{
        user,
        userRole,
        setUserRole,
        setUser,
        bookings,
        addBooking,
        updateBooking,
        notifications,
        addNotification,
        markAllRead,
        unreadCount,
        isDark,
        toggleTheme,
        language,
        setLanguage,
        searchQuery,
        setSearchQuery,
        showAmbulance,
        setShowAmbulance,
        isSessionLoading,
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error("useApp must be used inside AppProvider");
  return ctx;
}
