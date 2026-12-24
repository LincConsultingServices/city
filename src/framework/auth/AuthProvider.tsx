import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import type { User } from "firebase/auth";
import { onAuthChange } from "./firebase";
import { isConfigured } from "@/framework/config/appConfig";
import { reloadPage } from "@/lib/reload";

export type AuthStatus = "loading" | "signedIn" | "signedOut";

interface AuthState {
  user: User | null;
  status: AuthStatus;
  configured: boolean;
}

const AuthContext = createContext<AuthState>({
  user: null,
  status: "loading",
  configured: false,
});

export function AuthProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<AuthState>({
    user: null,
    status: isConfigured() ? "loading" : "signedOut",
    configured: isConfigured(),
  });

  const lastUid = useRef<string | null>(null);

  useEffect(() => {
    if (!isConfigured()) return; // no key → stay on login with a config message
    const unsub = onAuthChange((user) => {
      const was = lastUid.current;
      lastUid.current = user?.uid ?? null;
      setState({ user, status: user ? "signedIn" : "signedOut", configured: true });
      // The game holds a great deal in memory: who you are, your level, your
      // saves. The next person to sign in on this browser must find none of it,
      // and starting the page again is the one way to be sure of that. A moment
      // later, so the city has closed and sent its last save first.
      if (was !== null && was !== lastUid.current) window.setTimeout(reloadPage, 50);
    });
    return unsub;
  }, []);

  return <AuthContext.Provider value={state}>{children}</AuthContext.Provider>;
}

export const useAuth = (): AuthState => useContext(AuthContext);
