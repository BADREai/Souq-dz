import { createServerFn } from "@tanstack/react-start";
import { authMiddleware } from "@/lib/auth/middleware";
import { getSql, type Sql } from "@/lib/db";
import { ensureSeed } from "./seed";
import type {
  AdminCategoryStat,
  AdminListing,
  AdminOverview,
  AdminReport,
  AdminUser,
  ApiResult,
  CategoryRow,
  ChatSummary,
  ChatThread,
  CommuneRow,
  Dashboard,
  HomeData,
  ListingCard,
  ListingDetail,
  MarketSettings,
  MyListing,
  NotificationItem,
  Profile,
  ReviewItem,
  SearchResult,
  SellerPublic,
  WilayaRow,
} from "./types";
import {
  cleanSearch,
  clip,
  containsBanned,
  isAllowedImage,
  normalizePhone,
  normalizeSearch,
  validateDraft,
} from "./validate";

const CARD = `
  l.id,
  l.title,
  l.price_dzd as "priceDzd",
  l.condition,
  l.wilaya_code as "wilayaCode",
  w.name_ar as "wilayaAr",
  w.name_fr as "wilayaFr",
  l.commune,
  coalesce(
    (select c.name_fr from communes c where c.wilaya_code = l.wilaya_code and c.name_ar = l.commune limit 1),
    l.commune
  ) as "communeFr",
  l.category_id as "categoryId",
  l.featured,
  l.negotiable,
  coalesce(sp.verified, false) as verified,
  l.views_count as "viewsCount",
  l.status,
  to_char(l.created_at at time zone 'utc', 'YYYY-MM-DD"T"HH24:MI:SS"Z"') as "createdAt",
  (select i.image_url from listing_images i where i.listing_id = l.id order by i.sort_order, i.id limit 1) as "imageUrl"
`;

const FROM = `from listings l join wilayas w on w.code = l.wilaya_code left join profiles sp on sp.user_id = l.seller_id`;

function num(value: unknown): number {
  const n = typeof value === "number" ? value : Number(value);
  return Number.isFinite(n) ? n : 0;
}

function bool(value: unknown): boolean {
  return value === true || value === "t" || value === "true";
}

function str(value: unknown): string {
  return value == null ? "" : String(value);
}

function mapCard(row: Record<string, unknown>): ListingCard {
  return {
    id: str(row.id),
    title: str(row.title),
    priceDzd: num(row.priceDzd),
    condition: row.condition === "new" ? "new" : "used",
    wilayaCode: num(row.wilayaCode),
    wilayaAr: str(row.wilayaAr),
    wilayaFr: str(row.wilayaFr),
    commune: str(row.commune),
    communeFr: str(row.communeFr),
    categoryId: str(row.categoryId),
    imageUrl: row.imageUrl ? str(row.imageUrl) : null,
    featured: bool(row.featured),
    negotiable: bool(row.negotiable),
    verified: bool(row.verified),
    viewsCount: num(row.viewsCount),
    status: str(row.status),
    createdAt: str(row.createdAt),
  };
}

const ACTIVE = `l.status = 'active' and not exists (
  select 1 from profiles p where p.user_id = l.seller_id and p.account_status <> 'active'
)`;

type Where = { sql: string; params: unknown[] };

function buildWhere(input: ReturnType<typeof cleanSearch>, opts?: { owner?: boolean }): Where {
  const params: unknown[] = [];
  const parts: string[] = [];
  const ph = (value: unknown) => {
    params.push(value);
    return `$${params.length}`;
  };
  if (!opts?.owner) parts.push(ACTIVE);
  if (input.featuredOnly) parts.push("l.featured = true");
  if (input.categoryId) parts.push(`l.category_id = ${ph(input.categoryId)}`);
  if (input.wilayaCode) parts.push(`l.wilaya_code = ${ph(input.wilayaCode)}`);
  if (input.commune) parts.push(`l.commune = ${ph(input.commune)}`);
  if (input.condition) parts.push(`l.condition = ${ph(input.condition)}`);
  if (input.minPrice) parts.push(`l.price_dzd >= ${ph(input.minPrice)}`);
  if (input.maxPrice) parts.push(`l.price_dzd <= ${ph(input.maxPrice)}`);
  if (input.sellerId) parts.push(`l.seller_id = ${ph(input.sellerId)}`);
  const tokens = normalizeSearch(input.q)
    .split(" ")
    .filter((token) => token.length > 1)
    .slice(0, 6);
  for (const token of tokens) {
    const loose = token.length > 4 ? token.slice(0, -1) : token;
    parts.push(
      `(l.search_text ilike ${ph(`%${token}%`)} or l.search_text ilike ${ph(`%${loose}%`)})`,
    );
  }
  return { sql: parts.length ? parts.join(" and ") : "true", params };
}

const ORDER: Record<string, string> = {
  new: "l.created_at desc",
  views: "l.views_count desc, l.created_at desc",
  price_asc: "l.price_dzd asc, l.created_at desc",
  price_desc: "l.price_dzd desc, l.created_at desc",
};

async function queryCards(sql: Sql, input: ReturnType<typeof cleanSearch>): Promise<SearchResult> {
  const where = buildWhere(input);
  const order = ORDER[input.sort] ?? ORDER.new;
  const limit = where.params.length;
  const rows = await sql.query<Record<string, unknown>>(
    `select ${CARD} ${FROM} where ${where.sql} order by ${order} limit $${limit + 1} offset $${limit + 2}`,
    [...where.params, input.limit, input.offset],
  );
  const totalRows = await sql.query<{ n: number }>(
    `select count(*)::int as n from listings l where ${where.sql}`,
    where.params,
  );
  return { items: rows.map(mapCard), total: num(totalRows[0]?.n) };
}

async function ready() {
  const sql = await getSql();
  await ensureSeed(sql);
  await sql`
    insert into app_meta (key, value) values
      ('review_required', '0'),
      ('notice_ar', ''),
      ('notice_fr', '')
    on conflict (key) do nothing
  `;
  return sql;
}

async function isMarketOwner(userId: string) {
  const { isMarketOwner: check } = await import("./owner.server");
  return check(userId);
}

async function publishStatus(sql: Sql, userId: string): Promise<"active" | "pending"> {
  if (await isMarketOwner(userId)) return "active";
  const rows = await sql<{ value: string }>`select value from app_meta where key = 'review_required'`;
  return rows[0]?.value === "1" ? "pending" : "active";
}

async function syncOwnerRole(sql: Sql, userId: string) {
  const owner = await isMarketOwner(userId);
  if (owner) {
    await sql`
      update profiles set role = 'admin', account_status = 'active'
      where user_id = ${userId}
    `;
    await sql`update profiles set role = 'user' where role = 'admin' and user_id <> ${userId}`;
  } else {
    await sql`update profiles set role = 'user' where user_id = ${userId} and role = 'admin'`;
  }
  return owner;
}

function fail(error: string): ApiResult<never> {
  return { ok: false, error };
}

async function ensureProfile(sql: Sql, userId: string) {
  const rows = await sql<{ name: string; image: string | null; email: string }>`
    select name, image, email from "user" where id = ${userId}
  `;
  const name = rows[0]?.name ?? "";
  const image = rows[0]?.image ?? null;
  await sql`
    insert into profiles (user_id, full_name, avatar_url)
    values (${userId}, ${name}, ${image})
    on conflict (user_id) do nothing
  `;
  return rows[0] ?? null;
}

async function isAdmin(sql: Sql, userId: string) {
  return syncOwnerRole(sql, userId);
}

function searchTextOf(draft: {
  title: string;
  description: string;
  commune: string;
  categoryId: string;
}) {
  return normalizeSearch(`${draft.title} ${draft.description} ${draft.commune} ${draft.categoryId}`);
}

async function placeValid(sql: Sql, wilayaCode: number, commune: string) {
  const rows = await sql<{ ok: number }>`
    select 1 as ok from communes where wilaya_code = ${wilayaCode} and name_ar = ${commune} limit 1
  `;
  return rows.length > 0;
}

async function replaceImages(sql: Sql, listingId: string, images: string[]) {
  await sql`delete from listing_images where listing_id = ${listingId}`;
  for (let i = 0; i < images.length; i += 1) {
    await sql`
      insert into listing_images (listing_id, image_url, sort_order)
      values (${listingId}, ${images[i]}, ${i})
    `;
  }
}

async function loadSeller(sql: Sql, sellerId: string): Promise<SellerPublic> {
  const prof = await sql<Record<string, unknown>>`
    select
      p.full_name as name,
      p.wilaya_code as "wilayaCode",
      coalesce(w.name_ar, '') as "wilayaAr",
      coalesce(w.name_fr, '') as "wilayaFr",
      p.commune,
      p.avatar_url as "avatarUrl",
      coalesce(p.verified, false) as verified,
      to_char(p.created_at at time zone 'utc', 'YYYY-MM-DD') as "memberSince"
    from profiles p
    left join wilayas w on w.code = p.wilaya_code
    where p.user_id = ${sellerId} and p.account_status = 'active'
  `;
  const card = prof[0]
    ? null
    : (
        await sql<Record<string, unknown>>`
          select
            s.full_name as name,
            s.wilaya_code as "wilayaCode",
            coalesce(w.name_ar, '') as "wilayaAr",
            coalesce(w.name_fr, '') as "wilayaFr",
            s.commune,
            null as "avatarUrl",
            false as verified,
            to_char(s.created_at at time zone 'utc', 'YYYY-MM-DD') as "memberSince"
          from seller_cards s
          left join wilayas w on w.code = s.wilaya_code
          where s.seller_id = ${sellerId}
        `
      )[0];
  const row = prof[0] ?? card;
  let name = str(row?.name);
  if (!name) {
    const users = await sql<{ name: string }>`select name from "user" where id = ${sellerId}`;
    name = users[0]?.name ?? "";
  }
  const stats = await sql<{ rating: number; n: number; active: number }>`
    select
      coalesce((select avg(rating)::float from reviews where reviewed_user_id = ${sellerId}), 0) as rating,
      (select count(*)::int from reviews where reviewed_user_id = ${sellerId}) as n,
      (select count(*)::int from listings where seller_id = ${sellerId} and status = 'active') as active
  `;
  const reviewCount = num(stats[0]?.n);
  return {
    id: sellerId,
    name: name || "بائع",
    wilayaCode: row?.wilayaCode == null ? null : num(row.wilayaCode),
    wilayaAr: str(row?.wilayaAr),
    wilayaFr: str(row?.wilayaFr),
    commune: str(row?.commune),
    avatarUrl: row?.avatarUrl ? str(row.avatarUrl) : null,
    memberSince: str(row?.memberSince),
    isCatalog: sellerId.startsWith("catalog:"),
    verified: bool(row?.verified),
    rating: reviewCount ? num(stats[0]?.rating) : null,
    reviewCount,
    activeCount: num(stats[0]?.active),
  };
}

export const getHome = createServerFn({ method: "GET" }).handler(async (): Promise<HomeData> => {
  const sql = await ready();
  const base = { commune: "", condition: "" as const, minPrice: 0, maxPrice: 0, offset: 0, sellerId: "" };
  const [featured, latest, popular, affordable, categories, wilayas, notice] = await Promise.all([
    queryCards(sql, { ...base, q: "", categoryId: "", wilayaCode: 0, sort: "new", featuredOnly: true, limit: 4 }),
    queryCards(sql, { ...base, q: "", categoryId: "", wilayaCode: 0, sort: "new", featuredOnly: false, limit: 8 }),
    queryCards(sql, { ...base, q: "", categoryId: "", wilayaCode: 0, sort: "views", featuredOnly: false, limit: 8 }),
    queryCards(sql, { ...base, q: "", categoryId: "", wilayaCode: 0, sort: "price_asc", featuredOnly: false, limit: 4 }),
    sql<Record<string, unknown>>`
      select c.id, c.name_ar as "nameAr", c.name_fr as "nameFr", c.icon,
        (select count(*)::int from listings l where l.category_id = c.id and l.status = 'active') as count
      from categories c order by c.sort_order
    `,
    sql<Record<string, unknown>>`select code, name_ar as "nameAr", name_fr as "nameFr" from wilayas order by code`,
    sql<{ key: string; value: string }>`
      select key, value from app_meta where key in ('notice_ar', 'notice_fr')
    `,
  ]);
  const featuredIds = new Set(featured.items.map((item) => item.id));
  const latestItems = latest.items.filter((item) => !featuredIds.has(item.id)).slice(0, 4);
  return {
    categories: categories.map((row) => ({
      id: str(row.id),
      nameAr: str(row.nameAr),
      nameFr: str(row.nameFr),
      icon: str(row.icon),
      count: num(row.count),
    })) satisfies CategoryRow[],
    wilayas: wilayas.map((row) => ({
      code: num(row.code),
      nameAr: str(row.nameAr),
      nameFr: str(row.nameFr),
    })) satisfies WilayaRow[],
    featured: featured.items,
    latest: latestItems.length ? latestItems : latest.items.slice(0, 4),
    popular: popular.items.slice(0, 4),
    affordable: affordable.items,
    noticeAr: notice.find((row) => row.key === "notice_ar")?.value ?? "",
    noticeFr: notice.find((row) => row.key === "notice_fr")?.value ?? "",
  };
});

export const searchListings = createServerFn({ method: "GET" })
  .validator((input: unknown) => cleanSearch(input))
  .handler(async ({ data }): Promise<SearchResult> => {
    const sql = await ready();
    return queryCards(sql, data);
  });

export const listCommunes = createServerFn({ method: "GET" })
  .validator((input: unknown) => Math.trunc(Number((input as { wilayaCode?: number })?.wilayaCode) || 0))
  .handler(async ({ data }): Promise<CommuneRow[]> => {
    const sql = await ready();
    const rows = await sql<{ nameAr: string; nameFr: string }>`
      select name_ar as "nameAr", name_fr as "nameFr"
      from communes where wilaya_code = ${data} order by name_ar
    `;
    return rows;
  });

export const getListing = createServerFn({ method: "GET" })
  .validator((input: unknown) => {
    const id = clip((input as { id?: string })?.id, 80);
    if (!/^[a-zA-Z0-9:-]+$/.test(id)) throw new Error("notfound");
    return { id };
  })
  .handler(async ({ data }): Promise<ListingDetail | null> => {
    const sql = await ready();
    const rows = await sql.query<Record<string, unknown>>(
      `select ${CARD}, l.description, l.phone, l.show_phone as "showPhone", l.allow_chat as "allowChat",
        l.delivery, l.contacts_count as "contactsCount", l.seller_id as "sellerId"
       ${FROM} where l.id = $1 and (${ACTIVE} or l.status in ('paused', 'sold'))`,
      [data.id],
    );
    const row = rows[0];
    if (!row) return null;
    const images = await sql<{ image_url: string }>`
      select image_url from listing_images where listing_id = ${data.id} order by sort_order, id
    `;
    const seller = await loadSeller(sql, str(row.sellerId));
    const similar = await queryCards(sql, {
      ...cleanSearch({}),
      categoryId: str(row.categoryId),
      limit: 5,
    });
    const more = await queryCards(sql, {
      ...cleanSearch({}),
      sellerId: str(row.sellerId),
      limit: 5,
    });
    const reviews = await sql<Record<string, unknown>>`
      select r.id, r.rating, r.comment,
        to_char(r.created_at at time zone 'utc', 'YYYY-MM-DD"T"HH24:MI:SS"Z"') as "createdAt",
        coalesce(p.full_name, u.name, 'مشتري') as "reviewerName"
      from reviews r
      left join profiles p on p.user_id = r.reviewer_id
      left join "user" u on u.id = r.reviewer_id
      where r.reviewed_user_id = ${str(row.sellerId)}
      order by r.created_at desc
      limit 6
    `;
    const showPhone = bool(row.showPhone);
    return {
      ...mapCard(row),
      description: str(row.description),
      phone: showPhone ? str(row.phone) : null,
      showPhone,
      allowChat: bool(row.allowChat),
      delivery: row.delivery === "delivery" ? "delivery" : "handoff",
      contactsCount: num(row.contactsCount),
      images: images.map((image) => image.image_url),
      seller,
      similar: similar.items.filter((item) => item.id !== data.id).slice(0, 4),
      moreFromSeller: more.items.filter((item) => item.id !== data.id).slice(0, 4),
      reviews: reviews.map(
        (item): ReviewItem => ({
          id: str(item.id),
          rating: num(item.rating),
          comment: str(item.comment),
          createdAt: str(item.createdAt),
          reviewerName: str(item.reviewerName),
        }),
      ),
    };
  });

export const recordView = createServerFn({ method: "POST" })
  .validator((input: unknown) => clip((input as { id?: string })?.id, 80))
  .handler(async ({ data }) => {
    if (!data) return;
    const sql = await ready();
    await sql`update listings set views_count = views_count + 1 where id = ${data} and status = 'active'`;
  });

export const recordContact = createServerFn({ method: "POST" })
  .validator((input: unknown) => clip((input as { id?: string })?.id, 80))
  .handler(async ({ data }) => {
    if (!data) return;
    const sql = await ready();
    await sql`update listings set contacts_count = contacts_count + 1 where id = ${data}`;
  });

export const getMyProfile = createServerFn({ method: "GET" })
  .middleware([authMiddleware])
  .handler(async ({ context }): Promise<Profile> => {
    const sql = await ready();
    const authUser = await ensureProfile(sql, context.userId);
    const owner = await syncOwnerRole(sql, context.userId);
    const rows = await sql<Record<string, unknown>>`
      select user_id as "userId", full_name as "fullName", phone, avatar_url as "avatarUrl",
        wilaya_code as "wilayaCode", commune, role, account_status as "accountStatus",
        to_char(created_at at time zone 'utc', 'YYYY-MM-DD') as "createdAt"
      from profiles where user_id = ${context.userId}
    `;
    const row = rows[0] ?? {};
    return {
      userId: context.userId,
      fullName: str(row.fullName),
      phone: str(row.phone),
      avatarUrl: row.avatarUrl ? str(row.avatarUrl) : null,
      wilayaCode: row.wilayaCode == null ? null : num(row.wilayaCode),
      commune: str(row.commune),
      role: owner ? "admin" : "user",
      accountStatus: str(row.accountStatus) || "active",
      createdAt: str(row.createdAt),
      isOwner: owner,
      email: authUser?.email ?? "",
    };
  });

export const saveProfile = createServerFn({ method: "POST" })
  .middleware([authMiddleware])
  .validator((input: unknown) => {
    const raw = (input ?? {}) as {
      fullName?: string;
      phone?: string;
      wilayaCode?: number;
      commune?: string;
      avatarUrl?: string | null;
    };
    const fullName = clip(raw.fullName, 80);
    const phone = raw.phone ? normalizePhone(raw.phone) : "";
    if (fullName.length < 2) return fail("name");
    if (raw.phone && !phone) return fail("phone");
    const avatar = raw.avatarUrl ? clip(raw.avatarUrl, 380_000) : "";
    if (avatar && !isAllowedImage(avatar)) return fail("images");
    return {
      ok: true as const,
      data: {
        fullName,
        phone: phone || "",
        wilayaCode: Math.trunc(Number(raw.wilayaCode) || 0),
        commune: clip(raw.commune, 80),
        avatarUrl: avatar || null,
      },
    };
  })
  .handler(async ({ context, data }): Promise<ApiResult<{ saved: true }>> => {
    if (!data.ok) return data;
    const sql = await ready();
    await ensureProfile(sql, context.userId);
    const draft = data.data;
    if (draft.wilayaCode && !(await placeValid(sql, draft.wilayaCode, draft.commune))) {
      return fail("wilaya");
    }
    await sql`
      update profiles set
        full_name = ${draft.fullName},
        phone = ${draft.phone},
        wilaya_code = ${draft.wilayaCode || null},
        commune = ${draft.commune},
        avatar_url = ${draft.avatarUrl}
      where user_id = ${context.userId}
    `;
    return { ok: true, data: { saved: true } };
  });

export const deleteMyAccount = createServerFn({ method: "POST" })
  .middleware([authMiddleware])
  .handler(async ({ context }): Promise<ApiResult<{ deleted: true }>> => {
    const sql = await ready();
    if (await isMarketOwner(context.userId)) return fail("owner");
    await sql`
      update profiles set account_status = 'deleted', full_name = '', phone = '', avatar_url = null
      where user_id = ${context.userId}
    `;
    await sql`update listings set status = 'removed' where seller_id = ${context.userId}`;
    return { ok: true, data: { deleted: true } };
  });

export const getDashboard = createServerFn({ method: "GET" })
  .middleware([authMiddleware])
  .handler(async ({ context }): Promise<{ stats: Dashboard; listings: MyListing[] }> => {
    const sql = await ready();
    await ensureProfile(sql, context.userId);
    const statsRow = await sql<Record<string, unknown>>`
      select
        count(*) filter (where status = 'active')::int as active,
        count(*) filter (where status = 'paused')::int as paused,
        count(*) filter (where status = 'sold')::int as sold,
        coalesce(sum(views_count), 0)::int as views,
        coalesce(sum(contacts_count), 0)::int as contacts
      from listings where seller_id = ${context.userId} and status <> 'removed'
    `;
    const fav = await sql<{ n: number }>`
      select count(*)::int as n from favorites where user_id = ${context.userId}
    `;
    const rows = await sql.query<Record<string, unknown>>(
      `select ${CARD}, l.contacts_count as "contactsCount"
       ${FROM}
       where l.seller_id = $1 and l.status <> 'removed'
       order by l.updated_at desc`,
      [context.userId],
    );
    const s = statsRow[0] ?? {};
    return {
      stats: {
        active: num(s.active),
        paused: num(s.paused),
        sold: num(s.sold),
        views: num(s.views),
        contacts: num(s.contacts),
        favorites: num(fav[0]?.n),
      },
      listings: rows.map((row) => ({ ...mapCard(row), contactsCount: num(row.contactsCount) })),
    };
  });

export const createListing = createServerFn({ method: "POST" })
  .middleware([authMiddleware])
  .validator((input: unknown) => validateDraft(input))
  .handler(async ({ context, data }): Promise<ApiResult<{ id: string; status: string }>> => {
    if (!data.ok) return data;
    const sql = await ready();
    const profile = await ensureProfile(sql, context.userId);
    const account = await sql<{ account_status: string }>`
      select account_status from profiles where user_id = ${context.userId}
    `;
    if (account[0]?.account_status !== "active") return fail("forbidden");
    const draft = data.data;
    if (!(await placeValid(sql, draft.wilayaCode, draft.commune))) return fail("wilaya");
    const id = crypto.randomUUID();
    const status = await publishStatus(sql, context.userId);
    await sql`
      insert into listings (
        id, seller_id, title, description, category_id, price_dzd, condition,
        wilaya_code, commune, phone, show_phone, allow_chat, negotiable, delivery,
        status, search_text
      ) values (
        ${id}, ${context.userId}, ${draft.title}, ${draft.description}, ${draft.categoryId},
        ${draft.priceDzd}, ${draft.condition}, ${draft.wilayaCode}, ${draft.commune},
        ${draft.phone}, ${draft.showPhone}, ${draft.allowChat}, ${draft.negotiable},
        ${draft.delivery}, ${status}, ${searchTextOf(draft)}
      )
    `;
    await replaceImages(sql, id, draft.images);
    if (profile && !profile.name) {
      /* name stays on profile separately */
    }
    return { ok: true, data: { id, status } };
  });

export const updateListing = createServerFn({ method: "POST" })
  .middleware([authMiddleware])
  .validator((input: unknown) => {
    const id = clip((input as { id?: string })?.id, 80);
    const draft = validateDraft(input);
    if (!draft.ok) return draft;
    return { ok: true as const, data: { id, draft: draft.data } };
  })
  .handler(async ({ context, data }): Promise<ApiResult<{ id: string; status: string }>> => {
    if (!data.ok) return data;
    const sql = await ready();
    const draft = data.data.draft;
    if (!(await placeValid(sql, draft.wilayaCode, draft.commune))) return fail("wilaya");
    const next = await publishStatus(sql, context.userId);
    const updated = await sql<{ id: string; status: string }>`
      update listings set
        title = ${draft.title},
        description = ${draft.description},
        category_id = ${draft.categoryId},
        price_dzd = ${draft.priceDzd},
        condition = ${draft.condition},
        wilaya_code = ${draft.wilayaCode},
        commune = ${draft.commune},
        phone = ${draft.phone},
        show_phone = ${draft.showPhone},
        allow_chat = ${draft.allowChat},
        negotiable = ${draft.negotiable},
        delivery = ${draft.delivery},
        search_text = ${searchTextOf(draft)},
        status = case
          when status = 'removed' then status
          when ${next} = 'pending' and status = 'active' then 'pending'
          else status
        end,
        updated_at = now()
      where id = ${data.data.id} and seller_id = ${context.userId} and status <> 'removed'
      returning id, status
    `;
    if (!updated.length) return fail("notfound");
    await replaceImages(sql, data.data.id, draft.images);
    return { ok: true, data: { id: data.data.id, status: str(updated[0]?.status) } };
  });

export const setListingStatus = createServerFn({ method: "POST" })
  .middleware([authMiddleware])
  .validator((input: unknown) => {
    const raw = (input ?? {}) as { id?: string; status?: string };
    const id = clip(raw.id, 80);
    const status = raw.status;
    if (!id || !status || !["active", "paused", "sold", "removed"].includes(status)) return fail("invalid");
    return { ok: true as const, data: { id, status } };
  })
  .handler(async ({ context, data }): Promise<ApiResult<{ status: string }>> => {
    if (!data.ok) return data;
    const sql = await ready();
    let next = data.data.status;
    if (next === "active") next = await publishStatus(sql, context.userId);
    const bump = next === "active";
    const updated = await sql<{ status: string }>`
      update listings set
        status = ${next},
        updated_at = now(),
        created_at = case when ${bump} then now() else created_at end
      where id = ${data.data.id} and seller_id = ${context.userId} and status <> 'removed'
      returning status
    `;
    if (!updated.length) return fail("notfound");
    return { ok: true, data: { status: data.data.status } };
  });

export const getOwnedListing = createServerFn({ method: "GET" })
  .middleware([authMiddleware])
  .validator((input: unknown) => clip((input as { id?: string })?.id, 80))
  .handler(async ({ context, data }) => {
    const sql = await ready();
    const rows = await sql<Record<string, unknown>>`
      select id, title, description, category_id as "categoryId", price_dzd as "priceDzd",
        condition, wilaya_code as "wilayaCode", commune, phone, show_phone as "showPhone",
        allow_chat as "allowChat", negotiable, delivery, status
      from listings
      where id = ${data} and seller_id = ${context.userId} and status <> 'removed'
    `;
    if (!rows[0]) return null;
    const images = await sql<{ image_url: string }>`
      select image_url from listing_images where listing_id = ${data} order by sort_order, id
    `;
    const row = rows[0];
    return {
      id: str(row.id),
      title: str(row.title),
      description: str(row.description),
      categoryId: str(row.categoryId),
      priceDzd: num(row.priceDzd),
      condition: row.condition === "new" ? "new" : "used",
      wilayaCode: num(row.wilayaCode),
      commune: str(row.commune),
      phone: str(row.phone),
      showPhone: bool(row.showPhone),
      allowChat: bool(row.allowChat),
      negotiable: bool(row.negotiable),
      delivery: row.delivery === "delivery" ? "delivery" : "handoff",
      status: str(row.status),
      images: images.map((image) => image.image_url),
    };
  });

export const myFavoriteIds = createServerFn({ method: "GET" })
  .middleware([authMiddleware])
  .handler(async ({ context }) => {
    const sql = await ready();
    const rows = await sql<{ listing_id: string }>`
      select listing_id from favorites where user_id = ${context.userId}
    `;
    return rows.map((row) => row.listing_id);
  });

export const listFavorites = createServerFn({ method: "GET" })
  .middleware([authMiddleware])
  .handler(async ({ context }): Promise<ListingCard[]> => {
    const sql = await ready();
    const rows = await sql.query<Record<string, unknown>>(
      `select ${CARD} ${FROM}
       join favorites f on f.listing_id = l.id
       where f.user_id = $1 and ${ACTIVE}
       order by f.created_at desc`,
      [context.userId],
    );
    return rows.map(mapCard);
  });

export const toggleFavorite = createServerFn({ method: "POST" })
  .middleware([authMiddleware])
  .validator((input: unknown) => clip((input as { id?: string })?.id, 80))
  .handler(async ({ context, data }): Promise<ApiResult<{ on: boolean }>> => {
    const sql = await ready();
    const existing = await sql<{ listing_id: string }>`
      select listing_id from favorites where user_id = ${context.userId} and listing_id = ${data}
    `;
    if (existing.length) {
      await sql`delete from favorites where user_id = ${context.userId} and listing_id = ${data}`;
      return { ok: true, data: { on: false } };
    }
    const listing = await sql`select id from listings where id = ${data} and status = 'active'`;
    if (!listing.length) return fail("notfound");
    await sql`insert into favorites (user_id, listing_id) values (${context.userId}, ${data})`;
    return { ok: true, data: { on: true } };
  });

export const startChat = createServerFn({ method: "POST" })
  .middleware([authMiddleware])
  .validator((input: unknown) => clip((input as { listingId?: string })?.listingId, 80))
  .handler(async ({ context, data }): Promise<ApiResult<{ id: string }>> => {
    const sql = await ready();
    const rows = await sql<{ seller_id: string; allow_chat: boolean; status: string; title: string }>`
      select seller_id, allow_chat, status, title from listings where id = ${data}
    `;
    const listing = rows[0];
    if (!listing || listing.status !== "active") return fail("notfound");
    if (!listing.allow_chat) return fail("forbidden");
    if (listing.seller_id === context.userId) return fail("own");
    await ensureProfile(sql, context.userId);
    const existing = await sql<{ id: string }>`
      select id from chats where listing_id = ${data} and buyer_id = ${context.userId}
    `;
    if (existing[0]) return { ok: true, data: { id: existing[0].id } };
    const id = crypto.randomUUID();
    await sql`
      insert into chats (id, listing_id, buyer_id, seller_id)
      values (${id}, ${data}, ${context.userId}, ${listing.seller_id})
    `;
    await sql`update listings set contacts_count = contacts_count + 1 where id = ${data}`;
    if (!listing.seller_id.startsWith("catalog:")) {
      await sql`
        insert into notifications (id, user_id, type, content, href)
        values (${crypto.randomUUID()}, ${listing.seller_id}, 'chat', ${listing.title}, ${`/chats/${id}`})
      `;
    }
    return { ok: true, data: { id } };
  });

export const listChats = createServerFn({ method: "GET" })
  .middleware([authMiddleware])
  .handler(async ({ context }): Promise<ChatSummary[]> => {
    const sql = await ready();
    const rows = await sql<Record<string, unknown>>`
      select
        c.id,
        c.listing_id as "listingId",
        c.buyer_id as "buyerId",
        c.seller_id as "sellerId",
        c.blocked_by as "blockedBy",
        l.title as "listingTitle",
        l.price_dzd as "priceDzd",
        (select i.image_url from listing_images i where i.listing_id = l.id order by i.sort_order, i.id limit 1) as "imageUrl",
        (select m.message_text from messages m where m.chat_id = c.id order by m.created_at desc limit 1) as "lastText",
        (select m.message_type from messages m where m.chat_id = c.id order by m.created_at desc limit 1) as "lastType",
        coalesce(
          (select to_char(m.created_at at time zone 'utc', 'YYYY-MM-DD"T"HH24:MI:SS"Z"')
           from messages m where m.chat_id = c.id order by m.created_at desc limit 1),
          to_char(c.created_at at time zone 'utc', 'YYYY-MM-DD"T"HH24:MI:SS"Z"')
        ) as "lastAt",
        (select count(*)::int from messages m
          where m.chat_id = c.id and m.sender_id <> ${context.userId} and m.read_at is null) as unread
      from chats c
      join listings l on l.id = c.listing_id
      where c.buyer_id = ${context.userId} or c.seller_id = ${context.userId}
      order by coalesce((select max(m.created_at) from messages m where m.chat_id = c.id), c.created_at) desc
    `;
    const summaries: ChatSummary[] = [];
    for (const row of rows) {
      const iAmBuyer = str(row.buyerId) === context.userId;
      const peerId = iAmBuyer ? str(row.sellerId) : str(row.buyerId);
      const seller = await loadSeller(sql, peerId);
      const peerProfile = seller.name;
      summaries.push({
        id: str(row.id),
        listingId: str(row.listingId),
        listingTitle: str(row.listingTitle),
        imageUrl: row.imageUrl ? str(row.imageUrl) : null,
        priceDzd: num(row.priceDzd),
        peerName: peerProfile,
        lastText: str(row.lastText),
        lastType: str(row.lastType) || "text",
        lastAt: str(row.lastAt),
        unread: num(row.unread),
        blockedBy: row.blockedBy ? str(row.blockedBy) : null,
        iAmBuyer,
      });
    }
    return summaries;
  });

export const getChat = createServerFn({ method: "GET" })
  .middleware([authMiddleware])
  .validator((input: unknown) => clip((input as { id?: string })?.id, 80))
  .handler(async ({ context, data }): Promise<ChatThread | null> => {
    const sql = await ready();
    const chats = await sql<Record<string, unknown>>`
      select c.id, c.listing_id as "listingId", c.buyer_id as "buyerId", c.seller_id as "sellerId",
        c.blocked_by as "blockedBy", l.title as "listingTitle", l.price_dzd as "priceDzd",
        (select i.image_url from listing_images i where i.listing_id = l.id order by i.sort_order, i.id limit 1) as "imageUrl"
      from chats c join listings l on l.id = c.listing_id
      where c.id = ${data} and (c.buyer_id = ${context.userId} or c.seller_id = ${context.userId})
    `;
    const chat = chats[0];
    if (!chat) return null;
    await sql`
      update messages set read_at = now()
      where chat_id = ${data} and sender_id <> ${context.userId} and read_at is null
    `;
    const messages = await sql<Record<string, unknown>>`
      select id, sender_id as "senderId", message_type as "messageType", message_text as "messageText",
        image_url as "imageUrl", offer_dzd as "offerDzd",
        to_char(created_at at time zone 'utc', 'YYYY-MM-DD"T"HH24:MI:SS"Z"') as "createdAt",
        to_char(read_at at time zone 'utc', 'YYYY-MM-DD"T"HH24:MI:SS"Z"') as "readAt"
      from messages where chat_id = ${data} order by created_at asc
    `;
    const iAmBuyer = str(chat.buyerId) === context.userId;
    const peerId = iAmBuyer ? str(chat.sellerId) : str(chat.buyerId);
    const peer = await loadSeller(sql, peerId);
    return {
      id: str(chat.id),
      listingId: str(chat.listingId),
      listingTitle: str(chat.listingTitle),
      imageUrl: chat.imageUrl ? str(chat.imageUrl) : null,
      priceDzd: num(chat.priceDzd),
      sellerId: str(chat.sellerId),
      buyerId: str(chat.buyerId),
      peerName: peer.name,
      blockedBy: chat.blockedBy ? str(chat.blockedBy) : null,
      catalogSeller: str(chat.sellerId).startsWith("catalog:"),
      messages: messages.map((message) => ({
        id: str(message.id),
        senderId: str(message.senderId),
        messageType: str(message.messageType),
        messageText: str(message.messageText),
        imageUrl: message.imageUrl ? str(message.imageUrl) : null,
        offerDzd: message.offerDzd == null ? null : num(message.offerDzd),
        createdAt: str(message.createdAt),
        readAt: message.readAt ? str(message.readAt) : null,
        mine: str(message.senderId) === context.userId,
      })),
    };
  });

export const sendMessage = createServerFn({ method: "POST" })
  .middleware([authMiddleware])
  .validator((input: unknown) => {
    const raw = (input ?? {}) as {
      chatId?: string;
      messageType?: string;
      messageText?: string;
      imageUrl?: string;
      offerDzd?: number;
    };
    const chatId = clip(raw.chatId, 80);
    const messageType = raw.messageType === "image" || raw.messageType === "offer" ? raw.messageType : "text";
    const messageText = clip(raw.messageText, 2000);
    const imageUrl = raw.imageUrl ? clip(raw.imageUrl, 380_000) : "";
    const offerDzd = Math.trunc(Number(raw.offerDzd) || 0);
    if (!chatId) return fail("invalid");
    if (messageType === "text" && messageText.length < 1) return fail("invalid");
    if (messageType === "image" && !isAllowedImage(imageUrl)) return fail("images");
    if (messageType === "offer" && (offerDzd < 1 || offerDzd > 2_000_000_000)) return fail("price");
    if (containsBanned(messageText)) return fail("banned");
    return { ok: true as const, data: { chatId, messageType, messageText, imageUrl: imageUrl || null, offerDzd } };
  })
  .handler(async ({ context, data }): Promise<ApiResult<{ id: string }>> => {
    if (!data.ok) return data;
    const sql = await ready();
    const chats = await sql<{ buyer_id: string; seller_id: string; blocked_by: string | null; listing_id: string }>`
      select buyer_id, seller_id, blocked_by, listing_id from chats
      where id = ${data.data.chatId} and (buyer_id = ${context.userId} or seller_id = ${context.userId})
    `;
    const chat = chats[0];
    if (!chat) return fail("notfound");
    if (chat.blocked_by) return fail("blocked");
    const titles = await sql<{ title: string }>`select title from listings where id = ${chat.listing_id}`;
    const id = crypto.randomUUID();
    await sql`
      insert into messages (id, chat_id, sender_id, message_type, message_text, image_url, offer_dzd)
      values (
        ${id}, ${data.data.chatId}, ${context.userId}, ${data.data.messageType},
        ${data.data.messageText}, ${data.data.imageUrl},
        ${data.data.messageType === "offer" ? data.data.offerDzd : null}
      )
    `;
    const peer = chat.buyer_id === context.userId ? chat.seller_id : chat.buyer_id;
    if (!peer.startsWith("catalog:")) {
      await sql`
        insert into notifications (id, user_id, type, content, href)
        values (
          ${crypto.randomUUID()}, ${peer}, 'message', ${titles[0]?.title ?? ""}, ${`/chats/${data.data.chatId}`}
        )
      `;
    }
    return { ok: true, data: { id } };
  });

export const setChatBlock = createServerFn({ method: "POST" })
  .middleware([authMiddleware])
  .validator((input: unknown) => {
    const raw = (input ?? {}) as { chatId?: string; block?: boolean };
    return { chatId: clip(raw.chatId, 80), block: Boolean(raw.block) };
  })
  .handler(async ({ context, data }): Promise<ApiResult<{ blocked: boolean }>> => {
    const sql = await ready();
    if (data.block) {
      const updated = await sql`
        update chats set blocked_by = ${context.userId}
        where id = ${data.chatId} and (buyer_id = ${context.userId} or seller_id = ${context.userId})
        returning id
      `;
      if (!updated.length) return fail("notfound");
      return { ok: true, data: { blocked: true } };
    }
    const updated = await sql`
      update chats set blocked_by = null
      where id = ${data.chatId} and blocked_by = ${context.userId}
      returning id
    `;
    if (!updated.length) return fail("forbidden");
    return { ok: true, data: { blocked: false } };
  });

export const createReport = createServerFn({ method: "POST" })
  .middleware([authMiddleware])
  .validator((input: unknown) => {
    const raw = (input ?? {}) as {
      listingId?: string;
      reportedUserId?: string;
      chatId?: string;
      reason?: string;
      details?: string;
    };
    const reason = clip(raw.reason, 40);
    if (!["fraud", "prohibited", "spam", "harassment", "other"].includes(reason)) return fail("invalid");
    return {
      ok: true as const,
      data: {
        listingId: clip(raw.listingId, 80) || null,
        reportedUserId: clip(raw.reportedUserId, 80) || null,
        chatId: clip(raw.chatId, 80) || null,
        reason,
        details: clip(raw.details, 500),
      },
    };
  })
  .handler(async ({ context, data }): Promise<ApiResult<{ id: string }>> => {
    if (!data.ok) return data;
    const sql = await ready();
    const id = crypto.randomUUID();
    await sql`
      insert into reports (id, reporter_id, listing_id, reported_user_id, chat_id, reason, details)
      values (
        ${id}, ${context.userId}, ${data.data.listingId}, ${data.data.reportedUserId},
        ${data.data.chatId}, ${data.data.reason}, ${data.data.details}
      )
    `;
    return { ok: true, data: { id } };
  });

export const createReview = createServerFn({ method: "POST" })
  .middleware([authMiddleware])
  .validator((input: unknown) => {
    const raw = (input ?? {}) as { listingId?: string; rating?: number; comment?: string };
    const listingId = clip(raw.listingId, 80);
    const rating = Math.trunc(Number(raw.rating) || 0);
    const comment = clip(raw.comment, 400);
    if (!listingId || rating < 1 || rating > 5) return fail("invalid");
    if (containsBanned(comment)) return fail("banned");
    return { ok: true as const, data: { listingId, rating, comment } };
  })
  .handler(async ({ context, data }): Promise<ApiResult<{ id: string }>> => {
    if (!data.ok) return data;
    const sql = await ready();
    const listings = await sql<{ seller_id: string }>`
      select seller_id from listings where id = ${data.data.listingId}
    `;
    const sellerId = listings[0]?.seller_id;
    if (!sellerId) return fail("notfound");
    if (sellerId === context.userId) return fail("own");
    const id = crypto.randomUUID();
    const inserted = await sql<{ id: string }>`
      insert into reviews (id, reviewer_id, reviewed_user_id, listing_id, rating, comment)
      values (${id}, ${context.userId}, ${sellerId}, ${data.data.listingId}, ${data.data.rating}, ${data.data.comment})
      on conflict (reviewer_id, listing_id) do nothing
      returning id
    `;
    if (!inserted.length) return fail("exists");
    if (!sellerId.startsWith("catalog:")) {
      await sql`
        insert into notifications (id, user_id, type, content, href)
        values (${crypto.randomUUID()}, ${sellerId}, 'review', ${data.data.listingId}, ${`/listing/${data.data.listingId}`})
      `;
    }
    return { ok: true, data: { id } };
  });

export const listNotifications = createServerFn({ method: "GET" })
  .middleware([authMiddleware])
  .handler(async ({ context }): Promise<{ items: NotificationItem[]; unread: number }> => {
    const sql = await ready();
    const rows = await sql<Record<string, unknown>>`
      select id, type, content, href, is_read as "isRead",
        to_char(created_at at time zone 'utc', 'YYYY-MM-DD"T"HH24:MI:SS"Z"') as "createdAt"
      from notifications where user_id = ${context.userId}
      order by created_at desc limit 30
    `;
    const unread = rows.filter((row) => !bool(row.isRead)).length;
    return {
      unread,
      items: rows.map((row) => ({
        id: str(row.id),
        type: str(row.type),
        content: str(row.content),
        href: str(row.href),
        isRead: bool(row.isRead),
        createdAt: str(row.createdAt),
      })),
    };
  });

export const markNotificationsRead = createServerFn({ method: "POST" })
  .middleware([authMiddleware])
  .handler(async ({ context }) => {
    const sql = await ready();
    await sql`update notifications set is_read = true where user_id = ${context.userId} and is_read = false`;
    return { ok: true as const };
  });

export const getAdminData = createServerFn({ method: "GET" })
  .middleware([authMiddleware])
  .handler(async ({ context }): Promise<ApiResult<{
    overview: AdminOverview;
    reports: AdminReport[];
    users: AdminUser[];
    listings: AdminListing[];
    categories: AdminCategoryStat[];
    settings: MarketSettings;
  }>> => {
    const sql = await ready();
    await ensureProfile(sql, context.userId);
    if (!(await isAdmin(sql, context.userId))) return fail("forbidden");
    const overviewRow = await sql<Record<string, unknown>>`
      select
        (select count(*)::int from profiles) as users,
        (select count(*)::int from listings where status <> 'removed') as listings,
        (select count(*)::int from listings where status = 'active') as active,
        (select count(*)::int from listings where status = 'pending') as pending,
        (select count(*)::int from listings where status = 'sold') as sold,
        (select count(*)::int from chats) as chats,
        (select count(*)::int from reports where status = 'open') as "openReports",
        (select count(*)::int from profiles where account_status = 'banned') as banned,
        (select count(*)::int from profiles where verified = true) as verified
    `;
    const o = overviewRow[0] ?? {};
    const reports = await sql<Record<string, unknown>>`
      select r.id, r.reason, r.details, r.status,
        to_char(r.created_at at time zone 'utc', 'YYYY-MM-DD"T"HH24:MI:SS"Z"') as "createdAt",
        r.listing_id as "listingId", l.title as "listingTitle", r.reported_user_id as "reportedUserId"
      from reports r
      left join listings l on l.id = r.listing_id
      order by case when r.status = 'open' then 0 else 1 end, r.created_at desc limit 40
    `;
    const users = await sql<Record<string, unknown>>`
      select user_id as "userId", full_name as "fullName", phone, account_status as "accountStatus",
        role, verified, wilaya_code as "wilayaCode",
        to_char(created_at at time zone 'utc', 'YYYY-MM-DD') as "createdAt"
      from profiles order by created_at desc limit 40
    `;
    const listings = await sql<Record<string, unknown>>`
      select id, title, description, status, featured, price_dzd as "priceDzd", seller_id as "sellerId",
        reject_reason as "rejectReason",
        to_char(created_at at time zone 'utc', 'YYYY-MM-DD"T"HH24:MI:SS"Z"') as "createdAt"
      from listings
      where status <> 'removed'
      order by case when status = 'pending' then 0 else 1 end, created_at desc
      limit 40
    `;
    const categories = await sql<Record<string, unknown>>`
      select c.name_ar as "nameAr", c.name_fr as "nameFr",
        (select count(*)::int from listings l where l.category_id = c.id and l.status = 'active') as count
      from categories c
      order by count desc, c.sort_order
      limit 8
    `;
    const settings = await sql<{ key: string; value: string }>`
      select key, value from app_meta where key in ('notice_ar', 'notice_fr', 'review_required')
    `;
    const setting = (key: string) => settings.find((row) => row.key === key)?.value ?? "";
    return {
      ok: true,
      data: {
        overview: {
          users: num(o.users),
          listings: num(o.listings),
          active: num(o.active),
          pending: num(o.pending),
          sold: num(o.sold),
          chats: num(o.chats),
          openReports: num(o.openReports),
          banned: num(o.banned),
          verified: num(o.verified),
        },
        reports: reports.map((row) => ({
          id: str(row.id),
          reason: str(row.reason),
          details: str(row.details),
          status: str(row.status),
          createdAt: str(row.createdAt),
          listingId: row.listingId ? str(row.listingId) : null,
          listingTitle: row.listingTitle ? str(row.listingTitle) : null,
          reportedUserId: row.reportedUserId ? str(row.reportedUserId) : null,
        })),
        users: users.map((row) => ({
          userId: str(row.userId),
          fullName: str(row.fullName),
          phone: str(row.phone),
          accountStatus: str(row.accountStatus),
          role: str(row.role),
          verified: bool(row.verified),
          wilayaCode: row.wilayaCode == null ? null : num(row.wilayaCode),
          createdAt: str(row.createdAt),
        })),
        listings: listings.map((row) => ({
          id: str(row.id),
          title: str(row.title),
          description: str(row.description),
          status: str(row.status),
          featured: bool(row.featured),
          priceDzd: num(row.priceDzd),
          sellerId: str(row.sellerId),
          rejectReason: str(row.rejectReason),
          createdAt: str(row.createdAt),
        })),
        categories: categories.map((row) => ({
          nameAr: str(row.nameAr),
          nameFr: str(row.nameFr),
          count: num(row.count),
        })),
        settings: {
          noticeAr: setting("notice_ar"),
          noticeFr: setting("notice_fr"),
          reviewRequired: setting("review_required") === "1",
        },
      },
    };
  });

const ADMIN_ACTIONS = [
  "remove",
  "feature",
  "unfeature",
  "ban",
  "unban",
  "resolve",
  "approve",
  "reject",
  "verify",
  "unverify",
] as const;

export const adminAct = createServerFn({ method: "POST" })
  .middleware([authMiddleware])
  .validator((input: unknown) => {
    const raw = (input ?? {}) as { action?: string; id?: string };
    const action = clip(raw.action, 40);
    const id = clip(raw.id, 80);
    if (!id || !ADMIN_ACTIONS.includes(action as (typeof ADMIN_ACTIONS)[number])) return fail("invalid");
    return { ok: true as const, data: { action, id } };
  })
  .handler(async ({ context, data }): Promise<ApiResult<{ done: true }>> => {
    if (!data.ok) return data;
    const sql = await ready();
    if (!(await isAdmin(sql, context.userId))) return fail("forbidden");
    const { action, id } = data.data;
    if (action === "remove" || action === "reject") {
      await sql`
        update listings set status = ${action === "reject" ? "rejected" : "removed"},
          featured = false,
          reject_reason = ${action === "reject" ? "rejected" : ""},
          updated_at = now()
        where id = ${id}
      `;
    } else if (action === "approve") {
      await sql`
        update listings set status = 'active', reject_reason = '', updated_at = now()
        where id = ${id} and status in ('pending', 'rejected', 'paused')
      `;
    } else if (action === "feature") {
      await sql`update listings set featured = true where id = ${id} and status = 'active'`;
    } else if (action === "unfeature") {
      await sql`update listings set featured = false where id = ${id}`;
    } else if (action === "ban") {
      if (id === context.userId || (await isMarketOwner(id))) return fail("owner");
      await sql`update profiles set account_status = 'banned', role = 'user' where user_id = ${id}`;
      await sql`update listings set status = 'removed' where seller_id = ${id}`;
    } else if (action === "unban") {
      if (await isMarketOwner(id)) return fail("owner");
      await sql`update profiles set account_status = 'active' where user_id = ${id}`;
    } else if (action === "verify") {
      await sql`update profiles set verified = true where user_id = ${id} and account_status = 'active'`;
    } else if (action === "unverify") {
      await sql`update profiles set verified = false where user_id = ${id}`;
    } else if (action === "resolve") {
      await sql`update reports set status = 'resolved' where id = ${id}`;
    }
    return { ok: true, data: { done: true } };
  });

export const saveMarketSettings = createServerFn({ method: "POST" })
  .middleware([authMiddleware])
  .validator((input: unknown) => {
    const raw = (input ?? {}) as { noticeAr?: string; noticeFr?: string; reviewRequired?: boolean };
    const noticeAr = clip(raw.noticeAr, 180);
    const noticeFr = clip(raw.noticeFr, 180);
    if (containsBanned(`${noticeAr} ${noticeFr}`)) return fail("banned");
    return {
      ok: true as const,
      data: { noticeAr, noticeFr, reviewRequired: raw.reviewRequired === true },
    };
  })
  .handler(async ({ context, data }): Promise<ApiResult<{ saved: true }>> => {
    if (!data.ok) return data;
    const sql = await ready();
    if (!(await isAdmin(sql, context.userId))) return fail("forbidden");
    const { noticeAr, noticeFr, reviewRequired } = data.data;
    await sql`
      insert into app_meta (key, value) values ('notice_ar', ${noticeAr})
      on conflict (key) do update set value = excluded.value
    `;
    await sql`
      insert into app_meta (key, value) values ('notice_fr', ${noticeFr})
      on conflict (key) do update set value = excluded.value
    `;
    await sql`
      insert into app_meta (key, value) values ('review_required', ${reviewRequired ? "1" : "0"})
      on conflict (key) do update set value = excluded.value
    `;
    return { ok: true, data: { saved: true } };
  });
