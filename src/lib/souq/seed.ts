import type { Sql } from "@/lib/db";
import { CATEGORIES } from "./categories";
import { WILAYAS, communesFor } from "./geo";
import { normalizeSearch } from "./validate";

type SeedListing = {
  id: string;
  sellerId: string;
  title: string;
  description: string;
  categoryId: string;
  price: number;
  condition: "new" | "used";
  wilaya: number;
  commune: string;
  phone: string;
  negotiable: boolean;
  delivery: "handoff" | "delivery";
  featured: boolean;
  views: number;
  contacts: number;
  image: string;
  daysAgo: number;
};

const SELLERS = [
  { id: "catalog:karim", name: "كريم بن يوسف", wilaya: 16, commune: "حيدرة", days: 420 },
  { id: "catalog:amina", name: "أمينة بوعلام", wilaya: 31, commune: "وهران", days: 300 },
  { id: "catalog:walid", name: "وليد بن عودة", wilaya: 31, commune: "السانية", days: 180 },
  { id: "catalog:yacine", name: "ياسين قادري", wilaya: 25, commune: "قسنطينة", days: 250 },
  { id: "catalog:sara", name: "سارة حداد", wilaya: 9, commune: "البليدة", days: 140 },
  { id: "catalog:nassim", name: "نسيم لوكال", wilaya: 19, commune: "سطيف", days: 90 },
  { id: "catalog:houda", name: "هدى زروقي", wilaya: 17, commune: "الجلفة", days: 60 },
  { id: "catalog:leila", name: "ليلى عمران", wilaya: 6, commune: "بجاية", days: 200 },
  { id: "catalog:farid", name: "فريد منصور", wilaya: 23, commune: "عنابة", days: 110 },
];

const LISTINGS: SeedListing[] = [
  {
    id: "cat-phone",
    sellerId: "catalog:karim",
    title: "هاتف ذكي 128 غيغا — بطارية ممتازة",
    description:
      "مستعمل بحالة جيدة، شاحن أصلي، دون كسر في الشاشة. يمكن المعاينة في حيدرة. السعر قابل للنقاش البسيط.",
    categoryId: "phones",
    price: 62000,
    condition: "used",
    wilaya: 16,
    commune: "حيدرة",
    phone: "0555000101",
    negotiable: true,
    delivery: "handoff",
    featured: true,
    views: 340,
    contacts: 18,
    image: "/listings/phone.jpg",
    daysAgo: 1,
  },
  {
    id: "cat-console",
    sellerId: "catalog:karim",
    title: "جهاز ألعاب الجيل الجديد مع يدين",
    description:
      "يعمل بشكل كامل، مع يدين أصليين وكابل HDMI. البيع يد بيد في باب الزوار أو حيدرة.",
    categoryId: "phones",
    price: 78000,
    condition: "used",
    wilaya: 16,
    commune: "باب الزوار",
    phone: "0555000101",
    negotiable: true,
    delivery: "handoff",
    featured: true,
    views: 860,
    contacts: 41,
    image: "/listings/console.jpg",
    daysAgo: 2,
  },
  {
    id: "cat-laptop",
    sellerId: "catalog:amina",
    title: "PC portable 15 pouces — 16 Go RAM",
    description:
      "Ordinateur utilisé pour les études. Processeur i5, SSD 512 Go, batterie correcte. Remise en main propre à Oran.",
    categoryId: "computers",
    price: 95000,
    condition: "used",
    wilaya: 31,
    commune: "وهران",
    phone: "0555000102",
    negotiable: true,
    delivery: "handoff",
    featured: false,
    views: 210,
    contacts: 9,
    image: "/listings/laptop.jpg",
    daysAgo: 3,
  },
  {
    id: "cat-car",
    sellerId: "catalog:walid",
    title: "سيارة مدينة 2016 — أول يد",
    description:
      "سيارة عائلية نظيفة، أوراق كاملة، كيلومترات معقولة. المعاينة في السانية بوهران. السعر قابل للتفاوض الجدي.",
    categoryId: "vehicles",
    price: 1890000,
    condition: "used",
    wilaya: 31,
    commune: "السانية",
    phone: "0555000103",
    negotiable: true,
    delivery: "handoff",
    featured: true,
    views: 1240,
    contacts: 63,
    image: "/listings/car.jpg",
    daysAgo: 4,
  },
  {
    id: "cat-flat",
    sellerId: "catalog:karim",
    title: "شقة F3 للبيع — حيدرة",
    description:
      "شقة ثلاث غرف في عمارة هادئة، طابق متوسط، قريبة من النقل. الزيارة بالاتفاق. وثائق جاهزة للمعاينة.",
    categoryId: "realestate",
    price: 22500000,
    condition: "used",
    wilaya: 16,
    commune: "حيدرة",
    phone: "0555000101",
    negotiable: true,
    delivery: "handoff",
    featured: true,
    views: 540,
    contacts: 22,
    image: "/listings/apartment.jpg",
    daysAgo: 5,
  },
  {
    id: "cat-sofa",
    sellerId: "catalog:yacine",
    title: "صالون 7 مقاعد — حالة نظيفة",
    description:
      "صالون قماش بلون هادئ، بدون تمزق. يمكن التوصيل داخل قسنطينة بالاتفاق على التكلفة.",
    categoryId: "furniture",
    price: 65000,
    condition: "used",
    wilaya: 25,
    commune: "قسنطينة",
    phone: "0555000104",
    negotiable: true,
    delivery: "delivery",
    featured: false,
    views: 96,
    contacts: 7,
    image: "/listings/sofa.jpg",
    daysAgo: 2,
  },
  {
    id: "cat-caftan",
    sellerId: "catalog:sara",
    title: "قفطان مناسبات — مقاس M",
    description:
      "قفطان جديد لم يُلبس، تطريز يدوي، مناسب للأعراس. التسليم في البليدة أو بوفاريك.",
    categoryId: "fashion",
    price: 14500,
    condition: "new",
    wilaya: 9,
    commune: "البليدة",
    phone: "0555000105",
    negotiable: false,
    delivery: "handoff",
    featured: false,
    views: 188,
    contacts: 14,
    image: "/listings/caftan.jpg",
    daysAgo: 1,
  },
  {
    id: "cat-washer",
    sellerId: "catalog:nassim",
    title: "Machine à laver 7 kg",
    description:
      "Lave-linge frontale en bon état, peu servie. Je peux la livrer à Sétif centre contre participation.",
    categoryId: "appliances",
    price: 42000,
    condition: "used",
    wilaya: 19,
    commune: "سطيف",
    phone: "0555000106",
    negotiable: true,
    delivery: "delivery",
    featured: false,
    views: 130,
    contacts: 6,
    image: "/listings/washer.jpg",
    daysAgo: 6,
  },
  {
    id: "cat-sheep",
    sellerId: "catalog:houda",
    title: "خروف علوش — جاهز",
    description:
      "علوش مربّى في الجلفة، وزن تقريبي جيد، المعاينة في عين المكان. لا توصيل خارج الولاية.",
    categoryId: "animals",
    price: 68000,
    condition: "new",
    wilaya: 17,
    commune: "الجلفة",
    phone: "0555000107",
    negotiable: true,
    delivery: "handoff",
    featured: true,
    views: 430,
    contacts: 27,
    image: "/listings/sheep.jpg",
    daysAgo: 3,
  },
  {
    id: "cat-olive",
    sellerId: "catalog:leila",
    title: "زيت زيتون بكر — 5 لترات",
    description:
      "زيت الموسم من بجاية، عصر بارد، معبّأ في قارورة 5 لتر. يمكن إرسال أكثر من قارورة بالاتفاق.",
    categoryId: "agriculture",
    price: 3200,
    condition: "new",
    wilaya: 6,
    commune: "بجاية",
    phone: "0555000108",
    negotiable: false,
    delivery: "delivery",
    featured: false,
    views: 150,
    contacts: 11,
    image: "/listings/olive.jpg",
    daysAgo: 0,
  },
  {
    id: "cat-stroller",
    sellerId: "catalog:farid",
    title: "عربة أطفال خفيفة قابلة للطي",
    description:
      "عربة مستعملة نظيفة، عجلات سليمة، حزام أمان يعمل. التسليم في عنابة.",
    categoryId: "kids",
    price: 8500,
    condition: "used",
    wilaya: 23,
    commune: "عنابة",
    phone: "0555000109",
    negotiable: true,
    delivery: "handoff",
    featured: false,
    views: 74,
    contacts: 4,
    image: "/listings/stroller.jpg",
    daysAgo: 7,
  },
  {
    id: "cat-tiles",
    sellerId: "catalog:sara",
    title: "Carrelage 60×60 — lot de 40 m²",
    description:
      "Lot de carrelage neuf restant d'un chantier à Blida. Environ 40 m², teinte pierre claire. À retirer sur place.",
    categoryId: "construction",
    price: 88000,
    condition: "new",
    wilaya: 9,
    commune: "البليدة",
    phone: "0555000105",
    negotiable: true,
    delivery: "handoff",
    featured: false,
    views: 64,
    contacts: 3,
    image: "/listings/tiles.jpg",
    daysAgo: 8,
  },
];

let pending: Promise<void> | null = null;

export function ensureSeed(sql: Sql): Promise<void> {
  pending ??= runSeed(sql).catch((error) => {
    pending = null;
    throw error;
  });
  return pending;
}

async function runSeed(sql: Sql) {
  const flag = await sql<{ value: string }>`select value from app_meta where key = 'catalog_v1'`;
  if (flag.length > 0) return;

  const catParams: unknown[] = [];
  const catValues = CATEGORIES.map((c) => {
    catParams.push(c.id, c.ar, c.fr, c.icon, c.sort);
    const n = catParams.length;
    return `($${n - 4}, $${n - 3}, $${n - 2}, $${n - 1}, $${n})`;
  });
  await sql.query(
    `insert into categories (id, name_ar, name_fr, icon, sort_order) values ${catValues.join(",")}
     on conflict (id) do update set name_ar = excluded.name_ar, name_fr = excluded.name_fr, icon = excluded.icon, sort_order = excluded.sort_order`,
    catParams,
  );

  const wParams: unknown[] = [];
  const wValues = WILAYAS.map((w) => {
    wParams.push(w.code, w.ar, w.fr);
    const n = wParams.length;
    return `($${n - 2}, $${n - 1}, $${n})`;
  });
  await sql.query(
    `insert into wilayas (code, name_ar, name_fr) values ${wValues.join(",")}
     on conflict (code) do update set name_ar = excluded.name_ar, name_fr = excluded.name_fr`,
    wParams,
  );

  for (const w of WILAYAS) {
    for (const c of communesFor(w.code)) {
      await sql`
        insert into communes (wilaya_code, name_ar, name_fr)
        values (${w.code}, ${c.ar}, ${c.fr})
        on conflict (wilaya_code, name_ar) do update set name_fr = excluded.name_fr
      `;
    }
  }

  for (const s of SELLERS) {
    await sql`
      insert into seller_cards (seller_id, full_name, wilaya_code, commune, created_at)
      values (
        ${s.id},
        ${s.name},
        ${s.wilaya},
        ${s.commune},
        now() - make_interval(days => ${s.days})
      )
      on conflict (seller_id) do nothing
    `;
  }

  for (const item of LISTINGS) {
    const search = normalizeSearch(
      `${item.title} ${item.description} ${item.commune} ${item.categoryId}`,
    );
    await sql`
      insert into listings (
        id, seller_id, title, description, category_id, price_dzd, condition,
        wilaya_code, commune, phone, show_phone, allow_chat, negotiable, delivery,
        status, featured, views_count, contacts_count, search_text, created_at, updated_at
      ) values (
        ${item.id},
        ${item.sellerId},
        ${item.title},
        ${item.description},
        ${item.categoryId},
        ${item.price},
        ${item.condition},
        ${item.wilaya},
        ${item.commune},
        ${item.phone},
        true,
        true,
        ${item.negotiable},
        ${item.delivery},
        'active',
        ${item.featured},
        ${item.views},
        ${item.contacts},
        ${search},
        now() - make_interval(days => ${item.daysAgo}),
        now() - make_interval(days => ${item.daysAgo})
      )
      on conflict (id) do nothing
    `;
    await sql`
      insert into listing_images (listing_id, image_url, sort_order)
      values (${item.id}, ${item.image}, 0)
      on conflict (listing_id, sort_order) do nothing
    `;
  }

  await sql`
    insert into app_meta (key, value) values ('catalog_v1', '1')
    on conflict (key) do nothing
  `;
}
