import { Routes, Route, Navigate } from 'react-router';
import { RequireAuth, RedirectIfAuthed } from '@/features/auth/guards';
import { AppShell, PhoneLayout } from '@/components/layout/AppShell';
import { ChatPopups } from '@/features/messaging/ChatPopups';

import { LandingPage } from '@/features/auth/LandingPage';
import { AuthScreen } from '@/features/auth/AuthScreen';
import { OnboardingScreen } from '@/features/auth/OnboardingScreen';
import { FeedScreen } from '@/features/feed/FeedScreen';
import { FeedPostScreen } from '@/features/feed/FeedPostScreen';
import { MapScreen } from '@/features/atlas/MapScreen';
import { MessagesScreen } from '@/features/messaging/MessagesScreen';
import { ChatRouteScreen } from '@/features/messaging/ChatRouteScreen';
import { NotificationsScreen } from '@/features/notifications/NotificationsScreen';
import { ProfileScreen } from '@/features/profile/ProfileScreen';
import { CreatePartnerRequestScreen } from '@/features/partner-requests/CreatePartnerRequestScreen';
import { RequestDetailScreen } from '@/features/partner-requests/RequestDetailScreen';
import { LogClimbScreen } from '@/features/climbs/LogClimbScreen';
import { CreateReviewScreen, EditReviewScreen } from '@/features/reviews/CreateReviewScreen';
import {
  CreatePostScreen,
  CreateRockScreen,
  CreateRouteScreen,
  CreateTrainingScreen,
  CreateEventScreen,
  CreateCertificationScreen,
} from '@/features/create/screens';

/** The full route tree, router-agnostic so it can be mounted under any Router. */
export function AppRoutes() {
  return (
    <div className="dark bg-background text-foreground min-h-[100dvh]">
      <Routes>
        {/* Focused flows: centered phone-width column (mobile-first, capped on desktop) */}
        <Route element={<PhoneLayout />}>
          <Route path="/" element={<RedirectIfAuthed><LandingPage /></RedirectIfAuthed>} />
          <Route path="/login" element={<RedirectIfAuthed><AuthScreen mode="login" /></RedirectIfAuthed>} />
          <Route path="/signup" element={<RedirectIfAuthed><AuthScreen mode="signup" /></RedirectIfAuthed>} />
          <Route path="/onboarding" element={<OnboardingScreen />} />
          <Route path="/requests/new" element={<RequireAuth><CreatePartnerRequestScreen /></RequireAuth>} />
          <Route path="/requests/:id" element={<RequireAuth><RequestDetailScreen /></RequireAuth>} />
          <Route path="/messages/:id" element={<RequireAuth><ChatRouteScreen /></RequireAuth>} />
          <Route path="/climbs/new" element={<RequireAuth><LogClimbScreen /></RequireAuth>} />
          <Route path="/sessions/new" element={<RequireAuth><LogClimbScreen /></RequireAuth>} />
          <Route path="/reviews/new/:userId" element={<RequireAuth><CreateReviewScreen /></RequireAuth>} />
          <Route path="/reviews/edit/:reviewId" element={<RequireAuth><EditReviewScreen /></RequireAuth>} />
          <Route path="/posts/new" element={<RequireAuth><CreatePostScreen /></RequireAuth>} />
          <Route path="/rocks/new" element={<RequireAuth><CreateRockScreen /></RequireAuth>} />
          <Route path="/routes/new" element={<RequireAuth><CreateRouteScreen /></RequireAuth>} />
          <Route path="/training/new" element={<RequireAuth><CreateTrainingScreen /></RequireAuth>} />
          <Route path="/events/new" element={<RequireAuth><CreateEventScreen /></RequireAuth>} />
          <Route path="/certifications/new" element={<RequireAuth><CreateCertificationScreen /></RequireAuth>} />
          <Route path="/credentials/new" element={<RequireAuth><CreateCertificationScreen /></RequireAuth>} />
        </Route>

        {/* Main app: bottom nav on mobile, sidebar + messages rail on desktop */}
        <Route element={<RequireAuth><AppShell /></RequireAuth>}>
          <Route path="/feed" element={<FeedScreen />} />
          <Route path="/feed/:kind/:id" element={<FeedPostScreen />} />
          <Route path="/map" element={<MapScreen />} />
          <Route path="/messages" element={<MessagesScreen />} />
          <Route path="/notifications" element={<NotificationsScreen />} />
          <Route path="/profile" element={<ProfileScreen />} />
          <Route path="/profile/:id" element={<ProfileScreen />} />
        </Route>

        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
      {/* Floating desktop chat windows, global so they persist across pages */}
      <ChatPopups />
    </div>
  );
}
