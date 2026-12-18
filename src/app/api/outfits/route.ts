import { NextRequest, NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { getDb, helpers } from "@/lib/db";
import { normalizePrice } from "@/lib/utils/normalizePrice";
import { z } from "zod";

const outfitSchema = z.object({
  name: z.string().min(1),
  description: z.string().nullable().optional(),
  clothing_ids: z.array(z.number().int().positive()).min(1),
});

async function loadCategoriesForItems(
  itemIds: number[]
): Promise<Map<number, { ids: number[]; names: string[] }>> {
  const db = getDb();
  if (itemIds.length === 0) {
    return new Map();
  }

  const placeholders = itemIds.map(() => "?").join(", ");
  const stmt = db.prepare(
    `SELECT cic.clothing_item_id, cc.id as category_id, cc.name as category_name
     FROM clothing_item_categories cic
     JOIN clothing_categories cc ON cic.category_id = cc.id
     WHERE cic.clothing_item_id IN (${placeholders})`
  );
  const rows = await stmt.all(itemIds);
  const map = new Map<number, { ids: number[]; names: string[] }>();

  for (const row of rows as any[]) {
    if (!map.has(row.clothing_item_id)) {
      map.set(row.clothing_item_id, { ids: [], names: [] });
    }
    const entry = map.get(row.clothing_item_id);
    entry?.ids.push(row.category_id);
    entry?.names.push(row.category_name);
  }

  return map;
}

export async function GET(request: NextRequest) {
  try {
    const sessionCookie = request.cookies.get("session");
    if (!sessionCookie) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const session = await getSession(sessionCookie.value);
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const db = getDb();
    const stmt = db.prepare(`
      SELECT o.id, o.name, o.description, o.created_at,
             ci.id as item_id, ci.name as item_name, ci.image_path,
             ci.price, ci.description as item_description,
             ci.category as item_category,
             cc.name as primary_category_name
      FROM outfits o
      LEFT JOIN outfit_items oi ON o.id = oi.outfit_id
      LEFT JOIN clothing_items ci ON oi.clothing_id = ci.id
      LEFT JOIN clothing_categories cc ON ci.category = cc.id
      WHERE o.user_id = ?
      ORDER BY o.created_at DESC
    `);
    const rows = (await stmt.all([session.user_id])) as any[];

    const itemIds = Array.from(
      new Set(rows.map((r) => r.item_id).filter((id): id is number => Boolean(id)))
    );
    const categoriesByItem = await loadCategoriesForItems(itemIds);

    const outfitsMap = new Map<number, any>();

    for (const row of rows) {
      if (!outfitsMap.has(row.id)) {
        outfitsMap.set(row.id, {
          id: row.id,
          name: row.name,
          description: row.description,
          created_at: row.created_at,
          clothing_items: [],
        });
      }

      if (row.item_id) {
        const categoryInfo = categoriesByItem.get(row.item_id);
        const ids = categoryInfo?.ids ?? (row.item_category ? [row.item_category] : []);
        const names =
          categoryInfo?.names && categoryInfo.names.length > 0
            ? categoryInfo.names
            : row.primary_category_name
              ? [row.primary_category_name]
              : [];

        outfitsMap.get(row.id).clothing_items.push({
          id: row.item_id,
          name: row.item_name,
          image_path: row.image_path,
          price: normalizePrice(row.price),
          description: row.item_description,
          category_name: row.primary_category_name || null,
          category_ids: ids,
          category_names: names,
        });
      }
    }

    const outfits = Array.from(outfitsMap.values());

    return NextResponse.json({ outfits });
  } catch (error) {
    console.error("Get outfits error:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const sessionCookie = request.cookies.get("session");
    if (!sessionCookie) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const session = await getSession(sessionCookie.value);
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await request.json();
    const result = outfitSchema.safeParse(body);
    if (!result.success) {
      return NextResponse.json(
        { error: result.error.errors[0].message },
        { status: 400 }
      );
    }

    const { name, description } = result.data;
    const clothingIds = Array.from(new Set(result.data.clothing_ids));

    const db = getDb();
    const placeholders = clothingIds.map(() => "?").join(", ");
    const ownedStmt = db.prepare(
      `SELECT id FROM clothing_items WHERE user_id = ? AND id IN (${placeholders})`
    );
    const ownedRows = (await ownedStmt.all([
      session.user_id,
      ...clothingIds,
    ])) as any[];

    if (ownedRows.length !== clothingIds.length) {
      return NextResponse.json(
        { error: "Invalid clothing item" },
        { status: 400 }
      );
    }

    const columns = ["user_id", "name", "description"];
    const values = [session.user_id, name.trim(), description?.trim() || null];

    let outfit: any;
    await db.transaction(async () => {
      outfit = await helpers.insertAndGet(db, "outfits", columns, values);
      const insertItemStmt = db.prepare(
        "INSERT INTO outfit_items (outfit_id, clothing_id) VALUES (?, ?)"
      );
      for (const clothingId of clothingIds) {
        await insertItemStmt.run([outfit.id, clothingId]);
      }
    });

    return NextResponse.json({ outfit }, { status: 201 });
  } catch (error) {
    console.error("Create outfit error:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
