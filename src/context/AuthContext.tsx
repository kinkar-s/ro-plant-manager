import AsyncStorage from "@react-native-async-storage/async-storage";
import NetInfo from "@react-native-community/netinfo";
import React, {
    createContext,
    useCallback,
    useContext,
    useEffect,
    useMemo,
    useState,
} from "react";
import {
    loginWithMobileAndPin,
    verifyActiveUserOnline,
} from "../services/authService";
import { LocalUserSession } from "../types/models";

const SESSION_KEY = "ro_plant_user_session_v1";

interface AuthContextValue {
  session: LocalUserSession | null;
  initializing: boolean;
  isOnline: boolean;
  login: (mobileNumber: string, pin: string) => Promise<LocalUserSession>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [session, setSession] = useState<LocalUserSession | null>(null);
  const [initializing, setInitializing] = useState(true);
  const [isOnline, setIsOnline] = useState(true);

  useEffect(() => {
    const unsubscribe = NetInfo.addEventListener((state) => {
      setIsOnline(Boolean(state.isConnected));
    });
    return unsubscribe;
  }, []);

  useEffect(() => {
    const restoreSession = async () => {
      try {
        const stored = await AsyncStorage.getItem(SESSION_KEY);
        if (!stored) return;

        const parsed: LocalUserSession = JSON.parse(stored);
        setSession(parsed);

        const net = await NetInfo.fetch();
        setIsOnline(Boolean(net.isConnected));

        if (net.isConnected) {
          const fresh = await verifyActiveUserOnline(parsed.userId);
          if (!fresh) {
            await AsyncStorage.removeItem(SESSION_KEY);
            setSession(null);
          } else {
            await AsyncStorage.setItem(SESSION_KEY, JSON.stringify(fresh));
            setSession(fresh);
          }
        }
      } catch {
        // Keep cached session if Firestore is temporarily unreachable
      } finally {
        setInitializing(false);
      }
    };

    void restoreSession();
  }, []);

  const login = useCallback(async (mobileNumber: string, pin: string) => {
    const userSession = await loginWithMobileAndPin(mobileNumber, pin);
    await AsyncStorage.setItem(SESSION_KEY, JSON.stringify(userSession));
    setSession(userSession);
    return userSession;
  }, []);

  const logout = useCallback(async () => {
    await AsyncStorage.removeItem(SESSION_KEY);
    setSession(null);
  }, []);

  const value = useMemo(
    () => ({ session, initializing, isOnline, login, logout }),
    [session, initializing, isOnline, login, logout],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside AuthProvider");
  return ctx;
}
