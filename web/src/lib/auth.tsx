import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import {
  onAuthStateChanged,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signOut as fbSignOut,
  type User,
} from "firebase/auth";
import { auth, firebaseReady } from "./firebase";

export interface SessionUser {
  uid: string;
  email: string | null;
  name: string;
  demo?: boolean;
}

interface AuthState {
  user: SessionUser | null;
  loading: boolean;
  firebaseReady: boolean;
  signIn: (email: string, password: string) => Promise<void>;
  signUp: (email: string, password: string) => Promise<void>;
  signInDemo: () => void;
  signOut: () => Promise<void>;
}

const Ctx = createContext<AuthState | undefined>(undefined);

function toSession(u: User): SessionUser {
  return { uid: u.uid, email: u.email, name: u.displayName || u.email?.split("@")[0] || "User" };
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<SessionUser | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!firebaseReady || !auth) {
      const demo = sessionStorage.getItem("ekansh.demoUser");
      if (demo) setUser(JSON.parse(demo));
      setLoading(false);
      return;
    }
    return onAuthStateChanged(auth, (u) => {
      setUser(u ? toSession(u) : null);
      setLoading(false);
    });
  }, []);

  const signIn = async (email: string, password: string) => {
    if (!firebaseReady || !auth) {
      signInDemo(email);
      return;
    }
    await signInWithEmailAndPassword(auth, email, password);
  };

  const signUp = async (email: string, password: string) => {
    if (!firebaseReady || !auth) {
      signInDemo(email);
      return;
    }
    await createUserWithEmailAndPassword(auth, email, password);
  };

  const signInDemo = (email = "demo@ekansh.health") => {
    const demo: SessionUser = { uid: "demo", email, name: "Dr. A. Sharma", demo: true };
    sessionStorage.setItem("ekansh.demoUser", JSON.stringify(demo));
    setUser(demo);
  };

  const signOut = async () => {
    sessionStorage.removeItem("ekansh.demoUser");
    if (firebaseReady && auth) await fbSignOut(auth);
    setUser(null);
  };

  return (
    <Ctx.Provider value={{ user, loading, firebaseReady, signIn, signUp, signInDemo, signOut }}>
      {children}
    </Ctx.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error("useAuth must be used within <AuthProvider>");
  return ctx;
}
