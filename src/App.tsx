import { BrowserRouter, Routes, Route } from "react-router-dom";
import { TripStoreProvider } from "./store/tripStore";
import { ItineraryStoreProvider } from "./store/itineraryStore";
import { ThemeProvider } from "./store/themeStore";
import { AuthProvider } from "./store/authStore";
import LandingPage from "./pages/LandingPage";
import BottomTabBar from "./components/BottomTabBar";
import TripSidebar from "./components/TripSidebar";
import AppHeader from "./components/AppHeader";
import { lazy, Suspense, useEffect } from "react";
import { getSpaceBackground, preloadSpaceBackground } from "./lib/spaceBackgrounds";
import SpaceEffects from "./components/SpaceEffects";
import ErrorBoundary from "./components/ErrorBoundary";

const HomePage = lazy(() => import("./pages/HomePage"));
const IntakePage = lazy(() => import("./pages/IntakePage"));
const ItineraryPage = lazy(() => import("./pages/ItineraryPage"));
const JoinPage = lazy(() => import("./pages/JoinPage"));
const ThemePage = lazy(() => import("./pages/ThemePage"));
const TripsPage = lazy(() => import("./pages/TripsPage"));
const SettingsPage = lazy(() => import("./pages/SettingsPage"));
const AuthPage = lazy(() => import("./pages/AuthPage"));
const ExplorePage = lazy(() => import("./pages/ExplorePage"));
const TripDetailPage = lazy(() => import("./pages/TripDetailPage"));
const FeedPage = lazy(() => import("./pages/FeedPage"));
const OnboardingPage = lazy(() => import("./pages/OnboardingPage"));
const PhotoBookPage = lazy(() => import("./pages/PhotoBookPage"));
const PostcardPage = lazy(() => import("./pages/PostcardPage"));
const TripMoviePage = lazy(() => import("./pages/TripMoviePage"));
const SeedTripsPage = lazy(() => import("./pages/SeedTripsPage"));
const ApiTestPage = lazy(() => import("./pages/ApiTestPage"));
const ProfilePage = lazy(() => import("./pages/ProfilePage"));
const UnpackedPage = lazy(() => import("./pages/UnpackedPage"));
const ActiveTripPage = lazy(() => import("./pages/ActiveTripPage"));
const TripPlaybackPage = lazy(() => import("./pages/TripPlaybackPage"));

function PageFallback() {
  return (
    <div className="min-h-screen flex items-center justify-center" style={{ backgroundColor: "var(--td-bg)" }}>
      <div className="w-8 h-8 rounded-full border-2 border-current border-t-transparent animate-spin"
        role="status" aria-label="Loading page" style={{ color: "var(--td-accent)" }} />
    </div>
  );
}

function SpaceBackgroundSetter() {
  useEffect(() => {
    preloadSpaceBackground();
    const url = getSpaceBackground();
    document.documentElement.style.setProperty("--space-bg", `url('${url}')`);
  }, []);
  return null;
}

export default function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <TripStoreProvider>
          <ItineraryStoreProvider>
            <BrowserRouter>
              <SpaceBackgroundSetter />
              <SpaceEffects />
              <AppHeader />
              <ErrorBoundary>
                <Suspense fallback={<PageFallback />}>
                  <Routes>
                    <Route path="/" element={<ErrorBoundary><LandingPage /></ErrorBoundary>} />
                    <Route path="/home" element={<ErrorBoundary><HomePage /></ErrorBoundary>} />
                    <Route path="/auth" element={<ErrorBoundary><AuthPage /></ErrorBoundary>} />
                    <Route path="/intake" element={<ErrorBoundary><IntakePage /></ErrorBoundary>} />
                    <Route path="/itinerary" element={<ErrorBoundary><ItineraryPage /></ErrorBoundary>} />
                    <Route path="/join/:inviteCode" element={<ErrorBoundary><JoinPage /></ErrorBoundary>} />
                    <Route path="/theme" element={<ErrorBoundary><ThemePage /></ErrorBoundary>} />
                    <Route path="/trips" element={<ErrorBoundary><TripsPage /></ErrorBoundary>} />
                    <Route path="/settings" element={<ErrorBoundary><SettingsPage /></ErrorBoundary>} />
                    <Route path="/explore" element={<ErrorBoundary><ExplorePage /></ErrorBoundary>} />
                    <Route path="/trip/:tripId" element={<ErrorBoundary><TripDetailPage /></ErrorBoundary>} />
                    <Route path="/feed" element={<ErrorBoundary><FeedPage /></ErrorBoundary>} />
                    <Route path="/onboarding" element={<ErrorBoundary><OnboardingPage /></ErrorBoundary>} />
                    <Route path="/book/:tripId" element={<ErrorBoundary><PhotoBookPage /></ErrorBoundary>} />
                    <Route path="/postcard" element={<ErrorBoundary><PostcardPage /></ErrorBoundary>} />
                    <Route path="/movie" element={<ErrorBoundary><TripMoviePage /></ErrorBoundary>} />
                    <Route path="/admin/seed" element={<ErrorBoundary><SeedTripsPage /></ErrorBoundary>} />
                    <Route path="/admin/api-test" element={<ErrorBoundary><ApiTestPage /></ErrorBoundary>} />
                    <Route path="/profile/:userId" element={<ErrorBoundary><ProfilePage /></ErrorBoundary>} />
                    <Route path="/unpacked" element={<ErrorBoundary><UnpackedPage /></ErrorBoundary>} />
                    <Route path="/trip/:tripId/live" element={<ErrorBoundary><ActiveTripPage /></ErrorBoundary>} />
                    <Route path="/trip/:tripId/playback" element={<ErrorBoundary><TripPlaybackPage /></ErrorBoundary>} />
                  </Routes>
                </Suspense>
              </ErrorBoundary>
              <TripSidebar />
              <BottomTabBar />
            </BrowserRouter>
          </ItineraryStoreProvider>
        </TripStoreProvider>
      </AuthProvider>
    </ThemeProvider>
  );
}
