import { Router, type IRouter } from "express";
import { db, usersTable, followsTable, postsTable, likesTable, commentsTable } from "@workspace/db";
import { eq, ilike, and, count } from "drizzle-orm";
import { requireAuth, optionalAuth } from "../middlewares/auth";
import { getUserCounts } from "./auth";

const router: IRouter = Router();

router.get("/users/search", optionalAuth, async (req, res): Promise<void> => {
  const q = req.query.q as string;
  if (!q) {
    res.status(400).json({ error: "Query parameter q is required" });
    return;
  }

  const viewerId = req.user?.sub;
  const users = await db
    .select()
    .from(usersTable)
    .where(ilike(usersTable.username, `%${q}%`))
    .limit(20);

  const result = await Promise.all(users.map(async (u) => {
    let isFollowing = null;
    if (viewerId && viewerId !== u.id) {
      const [follow] = await db
        .select()
        .from(followsTable)
        .where(and(eq(followsTable.followerId, viewerId), eq(followsTable.followingId, u.id)));
      isFollowing = !!follow;
    }
    return {
      id: u.id,
      username: u.username,
      profilePic: u.profilePic ?? null,
      bio: u.bio ?? null,
      isFollowing,
    };
  }));

  res.json(result);
});

router.get("/users/:userId", optionalAuth, async (req, res): Promise<void> => {
  const raw = Array.isArray(req.params.userId) ? req.params.userId[0] : req.params.userId;
  const userId = parseInt(raw, 10);
  if (isNaN(userId)) {
    res.status(400).json({ error: "Invalid userId" });
    return;
  }

  const [user] = await db.select().from(usersTable).where(eq(usersTable.id, userId));
  if (!user) {
    res.status(404).json({ error: "User not found" });
    return;
  }

  const { followersCount, followingCount, postsCount } = await getUserCounts(userId);

  const viewerId = req.user?.sub;
  let isFollowing = null;
  if (viewerId && viewerId !== userId) {
    const [follow] = await db
      .select()
      .from(followsTable)
      .where(and(eq(followsTable.followerId, viewerId), eq(followsTable.followingId, userId)));
    isFollowing = !!follow;
  }

  res.json({
    id: user.id,
    username: user.username,
    email: user.email,
    bio: user.bio ?? null,
    profilePic: user.profilePic ?? null,
    followersCount,
    followingCount,
    postsCount,
    isFollowing,
    createdAt: user.createdAt.toISOString(),
  });
});

router.patch("/users/:userId/update", requireAuth, async (req, res): Promise<void> => {
  const raw = Array.isArray(req.params.userId) ? req.params.userId[0] : req.params.userId;
  const userId = parseInt(raw, 10);
  if (isNaN(userId)) {
    res.status(400).json({ error: "Invalid userId" });
    return;
  }

  if (req.user!.sub !== userId) {
    res.status(403).json({ error: "Forbidden" });
    return;
  }

  const { bio, profilePic } = req.body as { bio?: string | null; profilePic?: string | null };

  const [updated] = await db
    .update(usersTable)
    .set({
      bio: bio !== undefined ? bio : undefined,
      profilePic: profilePic !== undefined ? profilePic : undefined,
    })
    .where(eq(usersTable.id, userId))
    .returning();

  if (!updated) {
    res.status(404).json({ error: "User not found" });
    return;
  }

  const { followersCount, followingCount, postsCount } = await getUserCounts(userId);

  res.json({
    id: updated.id,
    username: updated.username,
    email: updated.email,
    bio: updated.bio ?? null,
    profilePic: updated.profilePic ?? null,
    followersCount,
    followingCount,
    postsCount,
    isFollowing: null,
    createdAt: updated.createdAt.toISOString(),
  });
});

router.post("/users/:userId/follow", requireAuth, async (req, res): Promise<void> => {
  const raw = Array.isArray(req.params.userId) ? req.params.userId[0] : req.params.userId;
  const targetId = parseInt(raw, 10);
  if (isNaN(targetId)) {
    res.status(400).json({ error: "Invalid userId" });
    return;
  }

  const followerId = req.user!.sub;
  if (followerId === targetId) {
    res.status(400).json({ error: "Cannot follow yourself" });
    return;
  }

  const [existing] = await db
    .select()
    .from(followsTable)
    .where(and(eq(followsTable.followerId, followerId), eq(followsTable.followingId, targetId)));

  if (existing) {
    await db
      .delete(followsTable)
      .where(and(eq(followsTable.followerId, followerId), eq(followsTable.followingId, targetId)));

    const [row] = await db.select({ count: count() }).from(followsTable).where(eq(followsTable.followingId, targetId));
    res.json({ following: false, followersCount: Number(row?.count ?? 0) });
  } else {
    await db.insert(followsTable).values({ followerId, followingId: targetId });
    const [row] = await db.select({ count: count() }).from(followsTable).where(eq(followsTable.followingId, targetId));
    res.json({ following: true, followersCount: Number(row?.count ?? 0) });
  }
});

router.get("/users/:userId/followers", optionalAuth, async (req, res): Promise<void> => {
  const raw = Array.isArray(req.params.userId) ? req.params.userId[0] : req.params.userId;
  const userId = parseInt(raw, 10);

  const rows = await db
    .select({ user: usersTable })
    .from(followsTable)
    .innerJoin(usersTable, eq(followsTable.followerId, usersTable.id))
    .where(eq(followsTable.followingId, userId));

  const viewerId = req.user?.sub;
  const result = await Promise.all(rows.map(async ({ user: u }) => {
    let isFollowing = null;
    if (viewerId && viewerId !== u.id) {
      const [follow] = await db
        .select()
        .from(followsTable)
        .where(and(eq(followsTable.followerId, viewerId), eq(followsTable.followingId, u.id)));
      isFollowing = !!follow;
    }
    return { id: u.id, username: u.username, profilePic: u.profilePic ?? null, bio: u.bio ?? null, isFollowing };
  }));

  res.json(result);
});

router.get("/users/:userId/following", optionalAuth, async (req, res): Promise<void> => {
  const raw = Array.isArray(req.params.userId) ? req.params.userId[0] : req.params.userId;
  const userId = parseInt(raw, 10);

  const rows = await db
    .select({ user: usersTable })
    .from(followsTable)
    .innerJoin(usersTable, eq(followsTable.followingId, usersTable.id))
    .where(eq(followsTable.followerId, userId));

  const viewerId = req.user?.sub;
  const result = await Promise.all(rows.map(async ({ user: u }) => {
    let isFollowing = null;
    if (viewerId && viewerId !== u.id) {
      const [follow] = await db
        .select()
        .from(followsTable)
        .where(and(eq(followsTable.followerId, viewerId), eq(followsTable.followingId, u.id)));
      isFollowing = !!follow;
    }
    return { id: u.id, username: u.username, profilePic: u.profilePic ?? null, bio: u.bio ?? null, isFollowing };
  }));

  res.json(result);
});

router.get("/users/:userId/posts", optionalAuth, async (req, res): Promise<void> => {
  const raw = Array.isArray(req.params.userId) ? req.params.userId[0] : req.params.userId;
  const userId = parseInt(raw, 10);

  const posts = await db
    .select()
    .from(postsTable)
    .where(eq(postsTable.userId, userId))
    .orderBy(postsTable.createdAt);

  const [user] = await db.select().from(usersTable).where(eq(usersTable.id, userId));
  if (!user) {
    res.json([]);
    return;
  }

  const viewerId = req.user?.sub;

  const result = await Promise.all(posts.map(async (post) => {
    const [likeRow] = await db.select({ count: count() }).from(likesTable).where(eq(likesTable.postId, post.id));
    const [commentRow] = await db.select({ count: count() }).from(commentsTable).where(eq(commentsTable.postId, post.id));

    let isLiked = null;
    if (viewerId) {
      const [like] = await db.select().from(likesTable).where(and(eq(likesTable.userId, viewerId), eq(likesTable.postId, post.id)));
      isLiked = !!like;
    }

    return {
      id: post.id,
      userId: post.userId,
      image: post.image ?? null,
      caption: post.caption,
      likesCount: Number(likeRow?.count ?? 0),
      commentsCount: Number(commentRow?.count ?? 0),
      isLiked,
      createdAt: post.createdAt.toISOString(),
      author: {
        id: user.id,
        username: user.username,
        profilePic: user.profilePic ?? null,
        bio: user.bio ?? null,
        isFollowing: null,
      },
    };
  }));

  res.json(result);
});

export default router;
