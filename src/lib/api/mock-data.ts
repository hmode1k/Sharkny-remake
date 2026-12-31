// Fake data for the mock API. Replaced by Supabase later; nothing outside src/lib/api imports this.
import type { Game, GameList, LibraryEntry, Profile, Review } from '../types';

type Base = Omit<Game, 'myEntry' | 'backdropUrl' | 'coverUrl' | 'screenshots'>;
const g = (b: Base): Game => ({ ...b, coverUrl: null, backdropUrl: null, screenshots: [null, null, null] as unknown as string[] });

export const games: Game[] = [
  g({ id: 1, slug: 'elden-ring', name: 'Elden Ring', releaseDate: '2022-02-25', developers: ['FromSoftware'], publishers: ['Bandai Namco'],
    genres: ['Action RPG', 'Open world'], modes: ['Single-player', 'Co-op', 'PvP'], platforms: ['PC', 'PS4', 'PS5', 'Xbox One', 'Xbox Series X|S'],
    summary: 'An open-world action RPG set in the Lands Between, created by Hidetaka Miyazaki with author George R. R. Martin. Explore on foot or horseback, build your character your way, and take on enormous bosses alone or with other players.',
    ratingAvg: 4.4, ratingCount: 12800, playingCount: 3100 }),
  g({ id: 2, slug: 'hades', name: 'Hades', releaseDate: '2020-09-17', developers: ['Supergiant Games'], publishers: ['Supergiant Games'],
    genres: ['Roguelike', 'Action'], modes: ['Single-player'], platforms: ['PC', 'Switch', 'PS5', 'Xbox Series X|S'],
    summary: 'Defy the god of the dead as you hack and slash out of the Underworld in this rogue-like dungeon crawler.',
    ratingAvg: 4.5, ratingCount: 9400, playingCount: 1200 }),
  g({ id: 3, slug: 'hollow-knight', name: 'Hollow Knight', releaseDate: '2017-02-24', developers: ['Team Cherry'], publishers: ['Team Cherry'],
    genres: ['Metroidvania', 'Platformer'], modes: ['Single-player'], platforms: ['PC', 'Switch', 'PS4', 'Xbox One'],
    summary: 'Explore a vast ruined kingdom of insects and heroes in this hand-drawn action adventure.',
    ratingAvg: 4.4, ratingCount: 8100, playingCount: 800 }),
  g({ id: 4, slug: 'dark-souls-iii', name: 'Dark Souls III', releaseDate: '2016-04-12', developers: ['FromSoftware'], publishers: ['Bandai Namco'],
    genres: ['Action RPG'], modes: ['Single-player', 'Co-op', 'PvP'], platforms: ['PC', 'PS4', 'Xbox One'],
    summary: 'The final chapter of the Dark Souls trilogy: a dark, punishing journey through a dying world.',
    ratingAvg: 4.3, ratingCount: 7600, playingCount: 540 }),
  g({ id: 5, slug: 'sekiro', name: 'Sekiro: Shadows Die Twice', releaseDate: '2019-03-22', developers: ['FromSoftware'], publishers: ['Activision'],
    genres: ['Action', 'Adventure'], modes: ['Single-player'], platforms: ['PC', 'PS4', 'Xbox One'],
    summary: 'Carve your own clever path to vengeance as a shinobi in Sengoku-era Japan.',
    ratingAvg: 4.3, ratingCount: 5200, playingCount: 310 }),
  g({ id: 6, slug: 'baldurs-gate-3', name: "Baldur's Gate 3", releaseDate: '2023-08-03', developers: ['Larian Studios'], publishers: ['Larian Studios'],
    genres: ['RPG', 'Turn-based'], modes: ['Single-player', 'Co-op'], platforms: ['PC', 'PS5', 'Xbox Series X|S'],
    summary: 'Gather your party and return to the Forgotten Realms in a tale of fellowship and betrayal.',
    ratingAvg: 4.7, ratingCount: 11200, playingCount: 2400 }),
  g({ id: 7, slug: 'celeste', name: 'Celeste', releaseDate: '2018-01-25', developers: ['Maddy Makes Games'], publishers: ['Maddy Makes Games'],
    genres: ['Platformer'], modes: ['Single-player'], platforms: ['PC', 'Switch', 'PS4', 'Xbox One'],
    summary: 'Help Madeline survive her inner demons on her journey to the top of Celeste Mountain.',
    ratingAvg: 4.4, ratingCount: 6000, playingCount: 260 }),
  g({ id: 8, slug: 'stardew-valley', name: 'Stardew Valley', releaseDate: '2016-02-26', developers: ['ConcernedApe'], publishers: ['ConcernedApe'],
    genres: ['Simulation', 'RPG'], modes: ['Single-player', 'Co-op'], platforms: ['PC', 'Switch', 'PS4', 'Xbox One', 'Android', 'iOS'],
    summary: 'Inherit your grandfather\'s old farm and build a new life in the valley.', ratingAvg: 4.6, ratingCount: 9900, playingCount: 1500 }),
  g({ id: 9, slug: 'disco-elysium', name: 'Disco Elysium', releaseDate: '2019-10-15', developers: ['ZA/UM'], publishers: ['ZA/UM'],
    genres: ['RPG'], modes: ['Single-player'], platforms: ['PC', 'Switch', 'PS5', 'Xbox Series X|S'],
    summary: 'A groundbreaking role-playing game where you are a detective with a unique skill system.', ratingAvg: 4.5, ratingCount: 4300, playingCount: 150 }),
  g({ id: 10, slug: 'outer-wilds', name: 'Outer Wilds', releaseDate: '2019-05-28', developers: ['Mobius Digital'], publishers: ['Annapurna Interactive'],
    genres: ['Adventure'], modes: ['Single-player'], platforms: ['PC', 'PS4', 'Xbox One'],
    summary: 'Explore a mysterious solar system trapped in an endless time loop.', ratingAvg: 4.8, ratingCount: 5100, playingCount: 220 }),
  g({ id: 11, slug: 'balatro', name: 'Balatro', releaseDate: '2024-02-20', developers: ['LocalThunk'], publishers: ['Playstack'],
    genres: ['Roguelike', 'Card'], modes: ['Single-player'], platforms: ['PC', 'Switch', 'Android', 'iOS'],
    summary: 'A poker-inspired roguelike deck builder.', ratingAvg: 4.5, ratingCount: 6100, playingCount: 900 }),
  g({ id: 12, slug: 'portal-2', name: 'Portal 2', releaseDate: '2011-04-19', developers: ['Valve'], publishers: ['Valve'],
    genres: ['Puzzle'], modes: ['Single-player', 'Co-op'], platforms: ['PC', 'PS3', 'Xbox 360'],
    summary: 'Solve puzzles with the portal gun, alone or with a friend.', ratingAvg: 4.7, ratingCount: 7700, playingCount: 400 }),
];

const u = (id: string, username: string, displayName: string): Pick<Profile, 'id' | 'username' | 'displayName' | 'avatarUrl'> =>
  ({ id, username, displayName, avatarUrl: null });
export const users = [
  u('u1', 'nora', 'Nora'), u('u2', 'kareem', 'Kareem'), u('u3', 'lina', 'Lina'),
  u('u4', 'samer', 'Samer'), u('u5', 'maya', 'Maya'), u('u6', 'omar', 'Omar'),
];

const demoGame = (id: number) => games.find((x) => x.id === id)!;
const rv = (n: number, userIdx: number, gameId: number, body: string, rating: number, status: Review['status'], hours: number, likes: number, comments: number, platform = 'PC'): Review => {
  const gm = demoGame(gameId);
  return {
    id: `r${n}`, user: users[userIdx], game: { id: gm.id, slug: gm.slug, name: gm.name, coverUrl: null },
    body, hasSpoilers: false, platform, rating, status, hours, likeCount: likes, commentCount: comments, likedByMe: false,
    createdAt: new Date(Date.UTC(2026, 11, 20 - n)).toISOString(),
  };
};

export const reviews: Review[] = [
  rv(1, 0, 1, 'The scale of the world is unreal. Every time I thought I had seen it all, a new region opened up. Bosses can be brutal but it always feels fair.', 10, 'completed', 142, 482, 31),
  rv(2, 1, 1, 'Great combat and exploration, but some late bosses are more about spectacle than skill. Still one of the best games I have played.', 9, 'completed', 96, 310, 18, 'PS5'),
  rv(3, 2, 1, 'Still playing. Co-op summons made the hard parts way more fun.', 9, 'playing', 58, 205, 9),
  rv(4, 3, 1, 'Too much wandering with no direction for me. I respect it but I dropped it halfway.', 6, 'dropped', 24, 144, 42),
  rv(5, 4, 1, 'Mounted combat and the Spirit Ashes make it far more welcoming than earlier Souls games.', 9, 'completed', 80, 98, 6),
  rv(6, 5, 1, 'Put it on hold for the DLC. The base game alone is worth the price.', 8, 'on_hold', 70, 64, 3, 'Xbox Series X|S'),
  rv(7, 0, 2, 'Every run feels different and the story keeps moving even when you lose.', 10, 'completed', 60, 220, 12),
  rv(8, 1, 3, 'Atmosphere and music are unmatched. The map is a maze but worth it.', 9, 'completed', 45, 130, 8),
];

const entry = (gameId: number, e: Partial<LibraryEntry> & { status: LibraryEntry['status'] }): LibraryEntry => {
  const gm = demoGame(gameId);
  return { gameId, game: { id: gm.id, slug: gm.slug, name: gm.name, coverUrl: null }, rating: null, platform: null, hours: null, startedOn: null, finishedOn: null, shareToFeed: true, ...e };
};
export const initialLibrary: LibraryEntry[] = [
  entry(1, { status: 'playing', rating: 9, platform: 'PC', hours: 86 }),
  entry(2, { status: 'completed', rating: 10, platform: 'PC', hours: 60 }),
];

/** Who plays what, for "Friends who play this". */
export const friendsByGame: Record<number, { userIdx: number; status: NonNullable<Review['status']>; rating: number | null }[]> = {
  1: [{ userIdx: 0, status: 'completed', rating: 10 }, { userIdx: 1, status: 'playing', rating: 9 }, { userIdx: 2, status: 'backlog', rating: null }],
  2: [{ userIdx: 0, status: 'completed', rating: 10 }],
};

export const ratingDistribution: Record<number, Record<1 | 2 | 3 | 4 | 5, number>> = {
  1: { 5: 68, 4: 21, 3: 7, 2: 3, 1: 1 },
};
export const defaultDistribution: Record<1 | 2 | 3 | 4 | 5, number> = { 5: 55, 4: 28, 3: 11, 2: 4, 1: 2 };

export const listsByGame: Record<number, GameList[]> = {
  1: [
    { id: 'l1', owner: users[0], title: 'Hardest bosses ever', description: '', visibility: 'public', isRanked: true, itemCount: 24, likeCount: 310, commentCount: 14, likedByMe: false, coverGames: [], updatedAt: '2026-12-01T00:00:00Z' },
    { id: 'l2', owner: users[1], title: 'Open worlds worth your time', description: '', visibility: 'public', isRanked: false, itemCount: 18, likeCount: 120, commentCount: 5, likedByMe: false, coverGames: [], updatedAt: '2026-11-20T00:00:00Z' },
  ],
};

export const similarByGame: Record<number, number[]> = { 1: [4, 5, 3], 2: [3, 7, 1], 3: [7, 2, 1] };
