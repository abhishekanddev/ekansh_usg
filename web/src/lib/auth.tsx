import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import {
  onAuthStateChanged,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signOut as fbSignOut,
  type User,
} from "firebase/auth";
import { auth, db, firebaseReady } from "./firebase";
import { doc, getDoc } from "firebase/firestore";
import { bootstrapHospital } from "./callables";

export interface SessionUser {
  uid: string;
  email: string | null;
  name: string;
  hospitalId: string | null;
  role: string | null;
  isActive: boolean;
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
  createHospital: (orgName: string, prefix: string, address?: string, phone?: string) => Promise<string>;
}

const Ctx = createContext<AuthState | undefined>(undefined);

function toSession(u: User): SessionUser {
  return {
    uid: u.uid,
    email: u.email,
    name: u.displayName || u.email?.split("@")[0] || "User",
    hospitalId: null,
    role: null,
    isActive: false,
  };
}

async function resolveProfile(u: User): Promise<SessionUser> {
  const base: SessionUser = toSession(u);
  if (!db) return base;
  try {
    const snap = await getDoc(doc(db, "users", u.uid));
    if (snap.exists()) {
      const d = snap.data();
      return {
        ...base,
        name: d.name || base.name,
        hospitalId: d.hospital_id || null,
        role: d.role || null,
        isActive: d.is_active !== false,
      };
    }
  } catch (err) {
    console.error("Error resolving profile:", err);
  }
  return base;
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<SessionUser | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const _auth = auth;
    if (!firebaseReady || !_auth) {
      const demo = sessionStorage.getItem("ekansh.demoUser");
      if (demo) setUser(JSON.parse(demo));
      setLoading(false);
      return;
    }
    return onAuthStateChanged(_auth, async (u) => {
      if (u) {
        const profile = await resolveProfile(u);
        setUser(profile);
      } else {
        setUser(null);
      }
      setLoading(false);
    });
  }, []);

  const signIn = async (email: string, password: string) => {
    const _auth = auth;
    if (!firebaseReady || !_auth) {
      signInDemo(email);
      return;
    }
    await signInWithEmailAndPassword(_auth, email, password);
  };

  const signUp = async (email: string, password: string) => {
    const _auth = auth;
    if (!firebaseReady || !_auth) {
      signInDemo(email);
      return;
    }
    await createUserWithEmailAndPassword(_auth, email, password);
  };

  const signInDemo = (email = "demo@ekansh.health") => {
    const demo: SessionUser = {
      uid: "demo",
      email,
      name: "Dr. A. Sharma",
      hospitalId: "demo",
      role: "hospital",
      isActive: true,
      demo: true,
    };
    sessionStorage.setItem("ekansh.demoUser", JSON.stringify(demo));
    setUser(demo);
  };

  const signOut = async () => {
    sessionStorage.removeItem("ekansh.demoUser");
    const _auth = auth;
    if (firebaseReady && _auth) await fbSignOut(_auth);
    setUser(null);
  };

  const createHospital = async (
    orgName: string,
    prefix: string,
    address?: string,
    phone?: string
  ): Promise<string> => {
    const _auth = auth;
    if (!_auth?.currentUser) throw new Error("Not signed in");

    const res = await bootstrapHospital({
      hospitalName: orgName.trim(),
      uhidPrefix: prefix.toUpperCase().trim(),
      address: address?.trim() || undefined,
      contactNumber: phone?.trim() || undefined,
    });

    // Force token refresh so that direct client calls/Firestore rules pick up new claims
    await _auth.currentUser.getIdToken(true);

    const profile = await resolveProfile(_auth.currentUser);
    setUser(profile);

    return res.data.hospitalId;
  };

  return (
    <Ctx.Provider value={{ user, loading, firebaseReady, signIn, signUp, signInDemo, signOut, createHospital }}>
      {children}
    </Ctx.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error("useAuth must be used within <AuthProvider>");
  return ctx;
}
