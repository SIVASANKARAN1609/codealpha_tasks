import { Router, type IRouter } from "express";
import { db, postsTable, usersTable, likesTable, commentsTable } from "@workspace/db";
import { count, desc, eq, and } from "drizzle-orm";
import { optionalAuth } from "../middlewares/auth";

const router: IRouter = Router();

router.get("/feed/stats", async (_req, res): Promise<void> => {
  const [postRow] = await db.select({ count: count() }).from(postsTable);
  const [userRow] = await db.select({ count: count() }).from(usersTable);
  const [likeRow] = await db.select({ count: count() }).from(likesTable);
  const [commentRow] = await db.select({ count: count() }).from(commentsTable);

  res.json({
    totalPosts: Number(postRow?.count ?? 0),
    totalUsers: Number(userRow?.count ?? 0),
    totalLikes: Number(likeRow?.count ?? 0),
    totalComments: Number(commentRow?.count ?? 0),
  });
});

router.get("/feed/trending", optionalAuth, async (req, res): Promise<void> => {
  const viewerId = req.user?.sub;

  const posts = await db
    .select()
    .from(postsTable)
    .orderBy(desc(postsTable.createdAt))
    .limit(50);

  const withLikes = await Promise.all(posts.map(async (post) => {
    const [likeRow] = await db.select({ count: count() }).from(likesTable).where(eq(likesTable.postId, post.id));
    return { post, likesCount: Number(likeRow?.count ?? 0) };
  }));

  const sorted = withLikes.sort((a, b) => b.likesCount - a.likesCount).slice(0, 10);

  const result = await Promise.all(sorted.map(async ({ post, likesCount }) => {
    const [user] = await db.select().from(usersTable).where(eq(usersTable.id, post.userId));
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
      likesCount,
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
  }));

  res.json(result);
});

export default router;
