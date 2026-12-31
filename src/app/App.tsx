import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { devWorldBypass } from "@/framework/config/appConfig";
import { AuthProvider, useAuth } from "@/framework/auth/AuthProvider";
import { Login } from "@/ui/Login";
import { Splash } from "@/ui/Splash";
import { CityScreen } from "@/ui/CityScreen";
import { CharacterGallery } from "@/ui/CharacterGallery";

const queryClient = new QueryClient({
  defaultOptions: { queries: { retry: 1, refetchOnWindowFocus: true } },
});

export function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <Root />
      </AuthProvider>
    </QueryClientProvider>
  );
}

function Root() {
  const { status } = useAuth();
  // dev-only; eliminated from prod builds
  if (import.meta.env.DEV && new URLSearchParams(location.search).has("characters")) {
    return <CharacterGallery />;
  }
  if (devWorldBypass) return <CityScreen />; // dev-only; eliminated from prod builds
  if (status === "loading") return <Splash line="Entering…" />;
  if (status === "signedIn") return <CityScreen />;
  return <Login />;
}
