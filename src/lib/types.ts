// Shared types. These match the database (supabase/migrations) but use camelCase.
// Rating is ALWAYS an integer 1..10 internally (5 stars with halves: 9 = 4.5 stars).
// Convert for display with: stars = rating / 2.

export type LibraryStatus = 'playing' | 'completed' | 'backlog' | 'on_hold' | 'dropped';
export type ListVisibility = 'public' | 'unlisted' | 'private';
export type Audience = 'everyone' | 'followers' | 'me';
export type Provider = 'steam' | 'discord' | 'xbox' | 'playstation' | 'nintendo';
export type ActivityType = 'started' | 'finished' | 'reviewed' | 'list_created';
export type NotificationType = 'follow' | 'review_like' | 'list_like' | 'comment' | 'reply' | 'game_request_approved';
export type TargetType = 'review' | 'list' | 'activity' | 'comment';
export type ReportReason = 'spam' | 'harassment' | 'inappropriate' | 'impersonation' | 'other';

export interface Profile {
  id: string;
  username: string;
  displayName: string;
  bio: string;
  avatarUrl: string | null;
  bannerUrl: string | null;
  tags: string[];                 // max 6
  platforms: string[];
  isPrivate: boolean;
  libraryAudience: Audience;
  showPlayingNow: boolean;
  onboarded: boolean;
  followersCount: number;
  followingCount: number;
  gamesCount: number;
  reviewsCount: number;
  listsCount: number;
  // Filled only when viewing someone else:
  viewer?: { follows: boolean; followedBy: boolean; blocked: boolean; mutualFollowers: string[]; gamesInCommon: number };
}

export interface Game {
  id: number;
  slug: string;
  name: string;
  coverUrl: string | null;
  backdropUrl: string | null;
  summary: string | null;
  releaseDate: string | null;
  developers: string[];
  publishers: string[];
  genres: string[];
  modes: string[];
  platforms: string[];
  screenshots: string[];
  ratingAvg: number;              // 0..5
  ratingCount: number;
  playingCount: number;
  // Filled for the signed-in user:
  myEntry?: LibraryEntry | null;
}

export interface LibraryEntry {
  gameId: number;
  game?: Pick<Game, 'id' | 'slug' | 'name' | 'coverUrl'>;
  status: LibraryStatus;
  rating: number | null;          // 1..10
  platform: string | null;
  hours: number | null;
  startedOn: string | null;
  finishedOn: string | null;
  shareToFeed: boolean;
}

export interface Review {
  id: string;
  user: Pick<Profile, 'id' | 'username' | 'displayName' | 'avatarUrl'>;
  game: Pick<Game, 'id' | 'slug' | 'name' | 'coverUrl'>;
  body: string;
  hasSpoilers: boolean;
  platform: string | null;
  rating: number | null;          // from the reviewer's library entry
  status: LibraryStatus | null;
  hours: number | null;
  likeCount: number;
  commentCount: number;
  likedByMe: boolean;
  createdAt: string;
}

export interface GameList {
  id: string;
  owner: Pick<Profile, 'id' | 'username' | 'displayName' | 'avatarUrl'>;
  title: string;
  description: string;
  visibility: ListVisibility;
  isRanked: boolean;
  itemCount: number;
  likeCount: number;
  commentCount: number;
  likedByMe: boolean;
  coverGames: Pick<Game, 'id' | 'coverUrl'>[];   // first 4, for the collage
  updatedAt: string;
}
export interface ListItem { game: Game; position: number; note: string; inMyLibrary: boolean }

export interface Activity {
  id: string;
  actor: Pick<Profile, 'id' | 'username' | 'displayName' | 'avatarUrl'>;
  type: ActivityType;
  game?: Pick<Game, 'id' | 'slug' | 'name' | 'coverUrl'>;
  review?: Review;
  list?: GameList;
  payload: { platform?: string; hours?: number; rating?: number };
  likeCount: number;
  commentCount: number;
  likedByMe: boolean;
  createdAt: string;
}

export interface Comment {
  id: string;
  user: Pick<Profile, 'id' | 'username' | 'displayName' | 'avatarUrl'>;
  targetType: TargetType;
  targetId: string;
  parentId: string | null;
  body: string;
  createdAt: string;
}

export interface AppNotification {
  id: string;
  type: NotificationType;
  actor: Pick<Profile, 'id' | 'username' | 'displayName' | 'avatarUrl'> | null;
  targetType: TargetType | null;
  targetId: string | null;
  payload: Record<string, unknown>;
  readAt: string | null;
  createdAt: string;
  // Filled for 'follow': whether I already follow the actor back.
  iFollowActor?: boolean;
}

export interface LinkedAccount { provider: Provider; handle: string; showOnProfile: boolean }
export interface Page<T> { items: T[]; nextCursor: string | null }
export interface GameFilters {
  q?: string; platforms?: string[]; genres?: string[]; modes?: string[];
  yearFrom?: number; yearTo?: number; minRating?: number;
  sort?: 'popular' | 'rating' | 'newest' | 'name';
}
export interface SearchResults { games: Game[]; people: Profile[]; lists: GameList[] }
