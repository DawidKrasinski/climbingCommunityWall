// Hand-maintained to mirror supabase/migrations. Regenerate with:
//   supabase gen types typescript --local > src/lib/supabase/database.types.ts

export type ClimbingType =
  | 'sport' | 'boulder' | 'trad' | 'indoor' | 'multipitch' | 'alpine' | 'ice';
export type ExperienceLevel = 'beginner' | 'intermediate' | 'advanced' | 'expert';
export type RequestStatus = 'open' | 'closed' | 'cancelled';
export type VerificationStatus = 'unverified' | 'community' | 'verified';

// NOTE: these are `type` aliases (not `interface`) on purpose — supabase-js
// requires each table's Row/Insert/Update to be assignable to
// Record<string, unknown>, which interfaces are not (declaration merging).

export type Grades = {
  sport?: string;
  boulder?: string;
  trad?: string;
  [key: string]: string | undefined;
};

export type Profile = {
  id: string;
  name: string;
  avatar_color: string;
  avatar_url: string | null;
  location: string | null;
  bio: string | null;
  grades: Grades;
  experience_level: ExperienceLevel | null;
  verified: boolean;
  trust_score: number;
  preferred_language: string;
  onboarded: boolean;
  role: 'user' | 'moderator' | 'admin';
  banned: boolean;
  flagged: boolean;
  created_at: string;
  updated_at: string;
};

export type Area = {
  id: string;
  created_by: string | null;
  name: string;
  country: string | null;
  description: string | null;
  latitude: number | null;
  longitude: number | null;
  types: ClimbingType[];
  verification: VerificationStatus;
  created_at: string;
  updated_at: string;
};

export type Rock = {
  id: string;
  area_id: string | null;
  created_by: string | null;
  name: string;
  description: string | null;
  latitude: number | null;
  longitude: number | null;
  image_urls: string[];
  verification: VerificationStatus;
  created_at: string;
};

export type Route = {
  id: string;
  area_id: string | null;
  rock_id: string | null;
  created_by: string | null;
  name: string;
  grade: string | null;
  length_m: number | null;
  route_type: ClimbingType | null;
  protection: string | null;
  description: string | null;
  stars: number | null;
  photo_url: string | null;
  current_version_id: string | null;
  verification: VerificationStatus;
  created_at: string;
};

export type RouteVersionStatus = 'draft' | 'pending' | 'approved' | 'rejected';

export type RouteVersion = {
  id: string;
  route_id: string;
  version_number: number;
  status: RouteVersionStatus;
  created_by: string | null;
  photo_url: string;
  points: { x: number; y: number }[];
  curve_path: string;
  created_at: string;
  reviewed_by: string | null;
  reviewed_at: string | null;
};

export type PartnerRequest = {
  id: string;
  author_id: string;
  title: string | null;
  area_id: string | null;
  location_text: string | null;
  climbing_type: ClimbingType | null;
  grade_min: string | null;
  grade_max: string | null;
  experience_level: ExperienceLevel | null;
  date: string | null;
  has_gear: boolean | null;
  group_size: number | null;
  notes: string | null;
  status: RequestStatus;
  media_urls: string[];
  group_conversation_id: string | null;
  created_at: string;
  updated_at: string;
};

export type PartnerParticipantStatus = 'pending' | 'accepted' | 'declined';

export type PartnerRequestParticipant = {
  id: string;
  request_id: string;
  user_id: string;
  status: PartnerParticipantStatus;
  conversation_id: string | null;
  created_at: string;
};

export type Conversation = {
  id: string;
  partner_request_id: string | null;
  created_by: string | null;
  kind: 'direct' | 'partner_application' | 'partner_group';
  created_at: string;
};

export type ConversationParticipant = {
  conversation_id: string;
  user_id: string;
  last_read_at: string | null;
};

export type Message = {
  id: string;
  conversation_id: string;
  sender_id: string;
  body: string;
  deleted_at: string | null;
  client_id: string | null;
  created_at: string;
};

export type Block = {
  blocker_id: string;
  blocked_id: string;
  created_at: string;
};

export type Report = {
  id: string;
  reporter_id: string;
  target_type: 'user' | 'partner_request' | 'message' | 'route' | 'area' | 'climb' | 'review';
  target_id: string;
  reason: string | null;
  status: 'open' | 'reviewing' | 'resolved' | 'dismissed';
  created_at: string;
};

export type Post = {
  id: string;
  author_id: string;
  content: string;
  location_text: string | null;
  grade: string | null;
  session_id: string | null;
  activity_id: string | null;
  media_urls: string[];
  created_at: string;
};

export type FeedHelpful = {
  target_type: 'post' | 'session' | 'training' | 'event';
  target_id: string;
  user_id: string;
  created_at: string;
};

export type FeedComment = {
  id: string;
  target_type: 'post' | 'session' | 'training' | 'event';
  target_id: string;
  author_id: string;
  body: string;
  created_at: string;
};

export type TrainingSession = {
  id: string;
  user_id: string;
  title: string;
  category: 'strength' | 'endurance' | 'mobility' | 'technique' | 'hangboard' | 'campus';
  date: string;
  description: string | null;
  media_urls: string[];
  created_at: string;
};

export type Event = {
  id: string;
  organizer_id: string;
  title: string;
  kind: 'trip' | 'indoor' | 'competition' | 'meetup' | 'workshop';
  area_id: string | null;
  rock_id: string | null;
  location_text: string | null;
  date: string;
  description: string | null;
  capacity: number | null;
  media_urls: string[];
  created_at: string;
};

export type ClimbSession = {
  id: string;
  logged_by: string;
  title: string | null;
  area_id: string | null;
  rock_id: string | null;
  location_text: string | null;
  route_id: string | null;
  climbing_type: ClimbingType | null;
  grade: string | null;
  date: string;
  notes: string | null;
  confirmed: boolean;
  post_id: string | null;
  media_urls: string[];
  created_at: string;
};

/** @deprecated use ClimbSession */
export type Climb = ClimbSession;

export type SessionParticipant = {
  id: string;
  session_id: string;
  user_id: string;
  confirmed: boolean;
  confirmed_at: string | null;
  created_at: string;
};

/** @deprecated */
export type ClimbParticipant = SessionParticipant & { climb_id?: string };

export type Activity = {
  id: string;
  session_id: string;
  created_by: string;
  route_id: string | null;
  rock_id: string | null;
  climbing_type: ClimbingType | null;
  grade: string | null;
  difficulty: string | null;
  notes: string | null;
  created_at: string;
};

export type TagTargetType = 'post' | 'activity' | 'session';
export type TagInviteStatus = 'pending' | 'accepted' | 'rejected';

export type TagInvite = {
  id: string;
  target_type: TagTargetType;
  target_id: string;
  tagged_user_id: string;
  invited_by: string;
  status: TagInviteStatus;
  created_at: string;
  responded_at: string | null;
};

export type Review = {
  id: string;
  reviewer_id: string;
  reviewee_id: string;
  session_id: string | null;
  /** @deprecated use session_id */
  climb_id?: string | null;
  rating: number;
  tags: string[];
  comment: string | null;
  created_at: string;
};

export type CredentialKind = 'course' | 'achievement' | 'safety_training' | 'first_aid' | 'external';

export type Credential = {
  id: string;
  user_id: string;
  title: string;
  issuer: string | null;
  issued_on: string | null;
  kind: CredentialKind;
  verification: VerificationStatus;
  media_urls: string[];
  created_at: string;
};

/** @deprecated use Credential */
export type Certification = Credential;

export type AppNotification = {
  id: string;
  user_id: string;
  type: string;
  actor_id: string | null;
  body: string | null;
  link: string | null;
  target_label: string | null;
  read: boolean;
  created_at: string;
};

type TableDef<T> = {
  Row: T;
  Insert: Partial<T>;
  Update: Partial<T>;
  Relationships: [];
};

export type Database = {
  public: {
    Tables: {
      profiles: TableDef<Profile>;
      areas: TableDef<Area>;
      rocks: TableDef<Rock>;
      routes: TableDef<Route>;
      partner_requests: TableDef<PartnerRequest>;
      partner_request_participants: TableDef<PartnerRequestParticipant>;
      conversations: TableDef<Conversation>;
      conversation_participants: TableDef<ConversationParticipant>;
      messages: TableDef<Message>;
      climb_sessions: TableDef<ClimbSession>;
      session_participants: TableDef<SessionParticipant>;
      activities: TableDef<Activity>;
      tag_invites: TableDef<TagInvite>;
      route_versions: TableDef<RouteVersion>;
      reviews: TableDef<Review>;
      credentials: TableDef<Credential>;
      notifications: TableDef<AppNotification>;
      blocks: TableDef<Block>;
      reports: TableDef<Report>;
      posts: TableDef<Post>;
      feed_helpful: TableDef<FeedHelpful>;
      feed_comments: TableDef<FeedComment>;
      training_sessions: TableDef<TrainingSession>;
      events: TableDef<Event>;
    };
    Views: Record<string, never>;
    Functions: {
      join_partner_request: {
        Args: { p_request: string };
        Returns: string;
      };
      get_or_create_direct_conversation: {
        Args: { p_other_user: string };
        Returns: string;
      };
      recompute_trust_score: {
        Args: { p_user: string };
        Returns: undefined;
      };
    };
    Enums: {
      climbing_type: ClimbingType;
      experience_level: ExperienceLevel;
      request_status: RequestStatus;
      verification_status: VerificationStatus;
    };
    CompositeTypes: Record<string, never>;
  };
};
