import { Router, type IRouter } from "express";
import bcrypt from "bcryptjs";
import { db, usersTable, followsTable, postsTable } from "@workspace/db";
import { eq, count } from "drizzle-orm";
import { RegisterUserBody, LoginUserBody } from "@workspace/api-zod";
import { signToken, requireAuth } from "../middlewares/auth";

const router: IRouter = Router();

router.post("/auth/register", async (req, res): Promise<void> => {
  const parsed = RegisterUserBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const { username, email, password, profilePic, bio } = parsed.data;

  const [existing] = await db.select().from(usersTable).where(eq(usersTable.email, email));
  if (existing) {
    res.status(400).json({ error: "Email already registered" });
    return;
  }

  const [existingUsername] = await db.select().from(usersTable).where(eq(usersTable.username, username));
  if (existingUsername) {
    res.status(400).json({ error: "Username already taken" });
    return;
  }

  const hashed = await bcrypt.hash(password, 10);
  const [user] = await db.insert(usersTable).values({
    username,
    email,
    password: hashed,
    profilePic: profilePic ?? null,
    bio: bio ?? null,
  }).returning();

  const token = signToken({ sub: user.id, username: user.username });

  res.status(201).json({
    token,
    user: {
      id: user.id,
      username: user.username,
      email: user.email,
      bio: user.bio ?? null,
      profilePic: user.profilePic ?? null,
      followersCount: 0,
      followingCount: 0,
      postsCount: 0,
      isFollowing: null,
      createdAt: user.createdAt.toISOString(),
    },
  });
});

router.post("/auth/login", async (req, res): Promise<void> => {
  const parsed = LoginUserBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const { email, password } = parsed.data;

  let [user] = await db.select().from(usersTable).where(eq(usersTable.email, email));

  if (!user) {
    // Auto-register: create account for any new email
    const baseUsername = email.split("@")[0].replace(/[^a-z0-9_]/gi, "").slice(0, 20) || "user";
    let username = baseUsername;
    let suffix = 1;
    while (true) {
      const [taken] = await db.select().from(usersTable).where(eq(usersTable.username, username));
      if (!taken) break;
      username = `${baseUsername}${suffix++}`;
    }
    const hashed = await bcrypt.hash(password, 10);
    const [created] = await db.insert(usersTable).values({
      username,
      email,
      password: hashed,
      profilePic: null,
      bio: null,
    }).returning();
    user = created;
  }

  const token = signToken({ sub: user.id, username: user.username });

  const { followersCount, followingCount, postsCount } = await getUserCounts(user.id);

  res.json({
    token,
    user: {
      id: user.id,
      username: user.username,
      email: user.email,
      bio: user.bio ?? null,
      profilePic: user.profilePic ?? null,
      followersCount,
      followingCount,
      postsCount,
      isFollowing: null,
      createdAt: user.createdAt.toISOString(),
    },
  });
});

router.get("/auth/me", requireAuth, async (req, res): Promise<void> => {
  const userId = req.user!.sub;
  const [user] = await db.select().from(usersTable).where(eq(usersTable.id, userId));
  if (!user) {
    res.status(401).json({ error: "User not found" });
    return;
  }
  const { followersCount, followingCount, postsCount } = await getUserCounts(userId);
  res.json({
    id: user.id,
    username: user.username,
    email: user.email,
    bio: user.bio ?? null,
    profilePic: user.profilePic ?? null,
    followersCount,
    followingCount,
    postsCount,
    isFollowing: null,
    createdAt: user.createdAt.toISOString(),
  });
});

async function getUserCounts(userId: number) {

  const [followerRow] = await db
    .select({ count: count() })
    .from(followsTable)
    .where(eq(followsTable.followingId, userId));

  const [followingRow] = await db
    .select({ count: count() })
    .from(followsTable)
    .where(eq(followsTable.followerId, userId));

  const [postRow] = await db
    .select({ count: count() })
    .from(postsTable)
    .where(eq(postsTable.userId, userId));

  return {
    followersCount: Number(followerRow?.count ?? 0),
    followingCount: Number(followingRow?.count ?? 0),
    postsCount: Number(postRow?.count ?? 0),
  };
}

export default router;
export { getUserCounts };
