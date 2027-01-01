// THE ONLY PLACE the UI talks to data. Components and pages import from '@/lib/api' and nothing else.
// Frontend work: implement these functions in `mock.ts` (fake data, no network).
// Backend work (later): implement the same functions in `supabase.ts`.
// `index.ts` picks one with NEXT_PUBLIC_USE_MOCKS. Never import @supabase/* in components or pages.
import type * as T from '../types';

export interface SharknyApi {
  // ---- auth / session
  getSession(): Promise<{ userId: string; profile: T.Profile } | null>;
  signUp(input: { email: string; password: string; username: string }): Promise<void>;
  signIn(input: { identifier: string; password: string }): Promise<void>;
  signInWithProvider(provider: 'google' | 'discord'): Promise<void>;
  signOut(): Promise<void>;
  checkUsername(username: string): Promise<{ available: boolean }>;

  // ---- profiles
  getProfile(username: string): Promise<T.Profile | null>;
  updateProfile(patch: Partial<Pick<T.Profile, 'displayName' | 'bio' | 'tags' | 'platforms' | 'isPrivate' | 'libraryAudience' | 'showPlayingNow' | 'onboarded' | 'avatarUrl' | 'bannerUrl'>> & { username?: string }): Promise<T.Profile>;
  uploadImage(kind: 'avatar' | 'banner', file: File): Promise<string>;           // returns public URL
  getPins(username: string): Promise<{ games: T.Game[]; list: T.GameList | null }>;
  setPins(input: { gameIds: number[]; listId: string | null }): Promise<void>; // gameIds max 4, in order
  getLinkedAccounts(username: string): Promise<T.LinkedAccount[]>;
  setLinkedAccount(a: T.LinkedAccount): Promise<void>;
  removeLinkedAccount(provider: T.Provider): Promise<void>;

  // ---- follow, block
  follow(userId: string): Promise<void>;
  unfollow(userId: string): Promise<void>;
  removeFollower(userId: string): Promise<void>;
  block(userId: string): Promise<void>;
  unblock(userId: string): Promise<void>;
  listFollowers(username: string, opts: { q?: string; cursor?: string }): Promise<T.Page<T.Profile>>;
  listFollowing(username: string, opts: { q?: string; cursor?: string }): Promise<T.Page<T.Profile>>;
  listMutual(username: string, opts: { cursor?: string }): Promise<T.Page<T.Profile>>;
  suggestPeople(limit?: number): Promise<T.Profile[]>;                           // onboarding + "Who to follow"

  // ---- games
  searchGames(filters: T.GameFilters, cursor?: string): Promise<T.Page<T.Game> & { total: number }>;
  getGame(slug: string): Promise<T.Game | null>;
  getSimilarGames(gameId: number): Promise<T.Game[]>;
  getFriendsWhoPlay(gameId: number): Promise<{ user: Pick<T.Profile, 'id' | 'username' | 'displayName' | 'avatarUrl'>; status: T.LibraryStatus; rating: number | null }[]>;
  getListsWithGame(gameId: number): Promise<T.GameList[]>;
  getRatingDistribution(gameId: number): Promise<Record<1 | 2 | 3 | 4 | 5, number>>; // percentages
  requestGame(input: { name: string; link?: string }): Promise<void>;
  search(q: string): Promise<T.SearchResults>;                                   // top 3 / 2 / 1 for the dropdown
  searchPeople(q: string, cursor?: string): Promise<T.Page<T.Profile> & { total: number }>;
  searchLists(q: string, cursor?: string): Promise<T.Page<T.GameList> & { total: number }>;
  getRecentSearches(): Promise<string[]>;
  getTrendingSearches(): Promise<string[]>;
  addRecentSearch(q: string): Promise<void>;
  removeRecentSearch(q: string): Promise<void>;

  // ---- library
  getLibrary(username: string, opts: { status?: T.LibraryStatus; platform?: string; q?: string; sort?: 'updated' | 'rating' | 'name' | 'hours'; cursor?: string }): Promise<T.Page<T.LibraryEntry> & { counts: Record<T.LibraryStatus, number> }>;
  upsertLibraryEntry(gameId: number, entry: Partial<Omit<T.LibraryEntry, 'gameId' | 'game'>> & { status: T.LibraryStatus }): Promise<T.LibraryEntry>;
  removeLibraryEntry(gameId: number): Promise<void>;

  // ---- reviews
  getGameReviews(gameId: number, opts: { sort: 'popular' | 'recent' | 'friends'; cursor?: string }): Promise<T.Page<T.Review>>;
  getUserReviews(username: string, opts: { sort: 'newest' | 'liked' | 'rated'; cursor?: string }): Promise<T.Page<T.Review>>;
  getMyReview(gameId: number): Promise<T.Review | null>;
  saveReview(gameId: number, input: { body: string; hasSpoilers: boolean; platform?: string; rating?: number; shareToFeed: boolean }): Promise<T.Review>;
  deleteReview(reviewId: string): Promise<void>;

  // ---- lists
  getList(id: string): Promise<{ list: T.GameList; items: T.ListItem[] } | null>;
  getUserLists(username: string): Promise<T.GameList[]>;
  getSimilarLists(listId: string): Promise<T.GameList[]>;
  saveList(input: { id?: string; title: string; description: string; visibility: T.ListVisibility; isRanked: boolean; items: { gameId: number; note: string }[] }): Promise<T.GameList>; // items in order
  deleteList(id: string): Promise<void>;
  addGameToList(listId: string, gameId: number): Promise<void>;

  // ---- feed
  getFeed(tab: 'following' | 'trending', opts: { filter?: 'all' | 'library' | 'reviews' | 'lists'; cursor?: string }): Promise<T.Page<T.Activity>>;
  getUserActivity(username: string, opts: { filter?: string; cursor?: string }): Promise<T.Page<T.Activity>>;
  getUserYearStats(username: string): Promise<{ year: number; gamesFinished: number; hoursPlayed: number; reviewsWritten: number; listsMade: number }>;
  getContinuePlaying(): Promise<T.LibraryEntry[]>;
  getTrendingGames(): Promise<T.Game[]>;

  // ---- likes, comments, reports
  setLike(target: { type: T.TargetType; id: string }, liked: boolean): Promise<void>;
  getComments(target: { type: T.TargetType; id: string }, cursor?: string): Promise<T.Page<T.Comment>>;
  addComment(target: { type: T.TargetType; id: string }, body: string, parentId?: string): Promise<T.Comment>;
  deleteComment(id: string): Promise<void>;
  report(input: { targetType: T.TargetType | 'profile'; targetId: string; reason: T.ReportReason; details?: string }): Promise<void>;

  // ---- notifications
  getNotifications(opts: { tab?: 'all' | 'follows' | 'comments_likes'; cursor?: string }): Promise<T.Page<T.AppNotification>>;
  getUnreadCount(): Promise<number>;
  markNotificationsRead(ids?: string[]): Promise<void>;                         // no ids = all
  subscribeToNotifications(cb: (n: T.AppNotification) => void): () => void;    // returns unsubscribe

  // ---- settings
  changeEmail(email: string): Promise<void>;
  changePassword(password: string): Promise<void>;
  getBlockedUsers(): Promise<T.Profile[]>;
  getNotificationSettings(): Promise<Record<'follows' | 'likes_comments' | 'product_news', { inApp: boolean; email: boolean }>>;
  setNotificationSettings(s: Record<'follows' | 'likes_comments' | 'product_news', { inApp: boolean; email: boolean }>): Promise<void>;
  deleteAccount(): Promise<void>;
}
