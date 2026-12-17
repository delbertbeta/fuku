import { getDb, helpers } from "../db";

export interface User {
  id: number;
  email: string;
  sso_sub?: string | null;
  password_hash: string;
  created_at: string;
  updated_at: string;
}

export async function createUser(
  email: string,
  passwordHash = "",
  ssoSub?: string
): Promise<User> {
  const db = getDb();
  const columns = ssoSub
    ? ["email", "password_hash", "sso_sub"]
    : ["email", "password_hash"];
  const values = ssoSub ? [email, passwordHash, ssoSub] : [email, passwordHash];

  const user = (await helpers.insertAndGet(
    db,
    "users",
    columns,
    values
  )) as User;

  await createDefaultCategoriesForUser(user.id);

  return user;
}

async function createDefaultCategoriesForUser(userId: number): Promise<void> {
  const db = getDb();
  const defaultCategories = [
    { name: "上装" },
    { name: "外套" },
    { name: "下装" },
    { name: "鞋子" },
    { name: "未分类" },
  ];

  const insertCategory = db.prepare(
    "INSERT INTO clothing_categories (user_id, name, is_system) VALUES (?, ?, 1)"
  );

  for (const cat of defaultCategories) {
    await insertCategory.run([userId, cat.name]);
  }
}

export async function getUserByEmail(email: string): Promise<User | undefined> {
  const db = getDb();
  const stmt = db.prepare("SELECT * FROM users WHERE LOWER(email) = LOWER(?)");
  return (await stmt.get([email])) as User | undefined;
}

export async function getUserBySsoSub(sub: string): Promise<User | undefined> {
  const db = getDb();
  const stmt = db.prepare("SELECT * FROM users WHERE sso_sub = ?");
  return (await stmt.get([sub])) as User | undefined;
}

export async function getUserById(id: number): Promise<User | undefined> {
  const db = getDb();
  const stmt = db.prepare("SELECT * FROM users WHERE id = ?");
  return (await stmt.get([id])) as User | undefined;
}

export async function findOrCreateUserByOidc(input: {
  sub: string;
  email: string;
}): Promise<User> {
  const bySub = await getUserBySsoSub(input.sub);
  if (bySub) return bySub;

  const normalizedEmail = input.email.trim().toLowerCase();
  const byEmail = await getUserByEmail(normalizedEmail);
  if (byEmail) {
    const db = getDb();
    await db
      .prepare("UPDATE users SET sso_sub = ? WHERE id = ?")
      .run([input.sub, byEmail.id]);
    return { ...byEmail, sso_sub: input.sub };
  }

  return createUser(normalizedEmail, "", input.sub);
}
