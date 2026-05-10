import { Router, type IRouter } from "express";
import { db, postsTable, usersTable, likesTable, commentsTable } from "@workspace/db";
import { eq, and, count, desc } from "drizzle-orm";
import { requireAuth, optionalAuth } from "../middlewares/auth";
import { CreatePostBody } from "@workspace/api-zod";

const router: IRouter = Router();

async function formatPost(post: typeof postsTable.$inferSelect, viewerId?: number) {
  const [user] = await db.select().from(usersTable).where(eq(usersTable.id, post.userId));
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
      id: user?.id ?? post.userId,
      username: user?.username ?? "unknown",
      profilePic: user?.profilePic ?? null,
      bio: user?.bio ?? null,
      isFollowing: null,
    },
  };
}

router.get("/posts", optionalAuth, async (req, res): Promise<void> => {
  const page = parseInt((req.query.page as string) ?? "1", 10) || 1;
  const limit = parseInt((req.query.limit as string) ?? "20", 10) || 20;
  const offset = (page - 1) * limit;

  const posts = await db
    .select()
    .from(postsTable)
    .orderBy(desc(postsTable.createdAt))
    .limit(limit)
    .offset(offset);

  const viewerId = req.user?.sub;
  const result = await Promise.all(posts.map(p => formatPost(p, viewerId)));
  res.json(result);
});

router.post("/posts", requireAuth, async (req, res): Promise<void> => {
  const parsed = CreatePostBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const { caption, image } = parsed.data;
  const userId = req.user!.sub;

  const [post] = await db.insert(postsTable).values({
    userId,
    caption,
    image: image ?? null,
  }).returning();

  const formatted = await formatPost(post, userId);
  res.status(201).json(formatted);
});

router.get("/posts/:postId", optionalAuth, async (req, res): Promise<void> => {
  const raw = Array.isArray(req.params.postId) ? req.params.postId[0] : req.params.postId;
  const postId = parseInt(raw, 10);

  const [post] = await db.select().from(postsTable).where(eq(postsTable.id, postId));
  if (!post) {
    res.status(404).json({ error: "Post not found" });
    return;
  }

  const formatted = await formatPost(post, req.user?.sub);
  res.json(formatted);
});

router.delete("/posts/:postId", requireAuth, async (req, res): Promise<void> => {
  const raw = Array.isArray(req.params.postId) ? req.params.postId[0] : req.params.postId;
  const postId = parseInt(raw, 10);

  const [post] = await db.select().from(postsTable).where(eq(postsTable.id, postId));
  if (!post) {
    res.status(404).json({ error: "Post not found" });
    return;
  }

  if (post.userId !== req.user!.sub) {
    res.status(403).json({ error: "Forbidden" });
    return;
  }

  await db.delete(postsTable).where(eq(postsTable.id, postId));
  res.json({ success: true });
});

router.post("/posts/:postId/like", requireAuth, async (req, res): Promise<void> => {
  const raw = Array.isArray(req.params.postId) ? req.params.postId[0] : req.params.postId;
  const postId = parseInt(raw, 10);
  const userId = req.user!.sub;

  const [existing] = await db.select().from(likesTable).where(and(eq(likesTable.userId, userId), eq(likesTable.postId, postId)));

  if (existing) {
    await db.delete(likesTable).where(and(eq(likesTable.userId, userId), eq(likesTable.postId, postId)));
    const [row] = await db.select({ count: count() }).from(likesTable).where(eq(likesTable.postId, postId));
    res.json({ liked: false, likesCount: Number(row?.count ?? 0) });
  } else {
    await db.insert(likesTable).values({ userId, postId });
    const [row] = await db.select({ count: count() }).from(likesTable).where(eq(likesTable.postId, postId));
    res.json({ liked: true, likesCount: Number(row?.count ?? 0) });
  }
});

router.get("/posts/:postId/comments", optionalAuth, async (req, res): Promise<void> => {
  const raw = Array.isArray(req.params.postId) ? req.params.postId[0] : req.params.postId;
  const postId = parseInt(raw, 10);

  const comments = await db
    .select()
    .from(commentsTable)
    .where(eq(commentsTable.postId, postId))
    .orderBy(commentsTable.createdAt);

  const result = await Promise.all(comments.map(async (c) => {
    const [user] = await db.select().from(usersTable).where(eq(usersTable.id, c.userId));
    return {
      id: c.id,
      postId: c.postId,
      userId: c.userId,
      text: c.text,
      createdAt: c.createdAt.toISOString(),
      author: {
        id: user?.id ?? c.userId,
        username: user?.username ?? "unknown",
        profilePic: user?.profilePic ?? null,
        bio: user?.bio ?? null,
        isFollowing: null,
      },
    };
  }));

  res.json(result);
});

router.post("/posts/:postId/comments", requireAuth, async (req, res): Promise<void> => {
  const raw = Array.isArray(req.params.postId) ? req.params.postId[0] : req.params.postId;
  const postId = parseInt(raw, 10);
  const userId = req.user!.sub;

  const { text } = req.body as { text?: string };
  if (!text || typeof text !== "string" || text.trim() === "") {
    res.status(400).json({ error: "Comment text is required" });
    return;
  }

  const [comment] = await db.insert(commentsTable).values({ userId, postId, text: text.trim() }).returning();

  const [user] = await db.select().from(usersTable).where(eq(usersTable.id, userId));

  res.status(201).json({
    id: comment.id,
    postId: comment.postId,
    userId: comment.userId,
    text: comment.text,
    createdAt: comment.createdAt.toISOString(),
    author: {
      id: user?.id ?? userId,
      username: user?.username ?? "unknown",
      profilePic: user?.profilePic ?? null,
      bio: user?.bio ?? null,
      isFollowing: null,
    },
  });
});

export default router;
