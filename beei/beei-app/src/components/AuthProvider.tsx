"use client";

import {
  createContext,
  useContext,
  useEffect,
  useState,
  useCallback,
  type ReactNode,
} from "react";
import { useRouter } from "next/navigation";
import { getCurrentUser, signIn, signUp, signOut as authSignOut, type AppwriteUser } from "@/lib/appwrite/auth";
import { isAppwriteConfigured } from "@/lib/appwrite/client";

interface AuthContextValue {
  user: AppwriteUser | null;
  loading: boolean;
  signIn: (email: string, password: string) => Promise<void>;
  signUp: (email: string, password: string, name: string) => Promise<void>;
  signOut: () => Promise<void>;
  /** Pseudo-user ID when Appwrite isn't configured (development mode) */
  userId: string;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be inside <AuthProvider>");
  return ctx;
}

const DEV_USER_ID = "dev-local-user";

export function AuthProvider({ children }: { children: ReactNode }) {
  const router = useRouter();
  const [user, setUser] = useState<AppwriteUser | null>(null);
  const [loading, setLoading] = useState(true);

  // Check session on mount
  useEffect(() => {
    if (!isAppwriteConfigured()) {
      // Dev-mode: skip auth, use local pseudo-user
      setLoading(false);
      return;
    }
    getCurrentUser()
      .then((u) => {
        setUser(u);
        if (!u) {
          router.replace("/login");
        } else if (!u.emailVerification) {
          // Email not verified — send to verification page
          router.replace("/verify-email");
        }
      })
      .finally(() => setLoading(false));
  }, [router]);

  const handleSignIn = useCallback(async (email: string, password: string) => {
    await signIn(email, password);
    const u = await getCurrentUser();
    setUser(u);
  }, []);

  const handleSignUp = useCallback(async (email: string, password: string, name: string) => {
    await signUp(email, password, name);
    const u = await getCurrentUser();
    setUser(u);
  }, []);

  const handleSignOut = useCallback(async () => {
    await authSignOut();
    setUser(null);
    router.replace("/login");
  }, [router]);

  const userId = user?.$id || DEV_USER_ID;

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="flex flex-col items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-amber-500 flex items-center justify-center animate-pulse">
            <span className="text-lg font-bold text-black">B</span>
          </div>
          <div className="w-5 h-5 border-2 border-amber-500/30 border-t-amber-500 rounded-full animate-spin" />
        </div>
      </div>
    );
  }

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        signIn: handleSignIn,
        signUp: handleSignUp,
        signOut: handleSignOut,
        userId,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}
