export type Lang = "ar" | "fr";

export type ListingCard = {
  id: string;
  title: string;
  priceDzd: number;
  condition: "new" | "used";
  wilayaCode: number;
  wilayaAr: string;
  wilayaFr: string;
  commune: string;
  communeFr: string;
  categoryId: string;
  imageUrl: string | null;
  featured: boolean;
  negotiable: boolean;
  verified: boolean;
  viewsCount: number;
  status: string;
  createdAt: string;
};

export type SellerPublic = {
  id: string;
  name: string;
  wilayaCode: number | null;
  wilayaAr: string;
  wilayaFr: string;
  commune: string;
  avatarUrl: string | null;
  memberSince: string;
  isCatalog: boolean;
  verified: boolean;
  rating: number | null;
  reviewCount: number;
  activeCount: number;
};

export type ReviewItem = {
  id: string;
  rating: number;
  comment: string;
  createdAt: string;
  reviewerName: string;
};

export type ListingDetail = ListingCard & {
  description: string;
  phone: string | null;
  showPhone: boolean;
  allowChat: boolean;
  delivery: "handoff" | "delivery";
  contactsCount: number;
  images: string[];
  seller: SellerPublic;
  similar: ListingCard[];
  moreFromSeller: ListingCard[];
  reviews: ReviewItem[];
};

export type CategoryRow = {
  id: string;
  nameAr: string;
  nameFr: string;
  icon: string;
  count: number;
};

export type WilayaRow = { code: number; nameAr: string; nameFr: string };
export type CommuneRow = { nameAr: string; nameFr: string };

export type HomeData = {
  categories: CategoryRow[];
  wilayas: WilayaRow[];
  featured: ListingCard[];
  latest: ListingCard[];
  popular: ListingCard[];
  affordable: ListingCard[];
  noticeAr: string;
  noticeFr: string;
};

export type SearchInput = {
  q: string;
  categoryId: string;
  wilayaCode: number;
  commune: string;
  minPrice: number;
  maxPrice: number;
  condition: "" | "new" | "used";
  sort: "new" | "views" | "price_asc" | "price_desc";
  featuredOnly: boolean;
  sellerId: string;
  limit: number;
  offset: number;
};

export type SearchResult = { items: ListingCard[]; total: number };

export type Profile = {
  userId: string;
  fullName: string;
  phone: string;
  avatarUrl: string | null;
  wilayaCode: number | null;
  commune: string;
  role: string;
  accountStatus: string;
  createdAt: string;
  isOwner: boolean;
  email: string;
};

export type MyListing = ListingCard & { contactsCount: number };

export type Dashboard = {
  active: number;
  paused: number;
  sold: number;
  views: number;
  contacts: number;
  favorites: number;
};

export type ChatSummary = {
  id: string;
  listingId: string;
  listingTitle: string;
  imageUrl: string | null;
  priceDzd: number;
  peerName: string;
  lastText: string;
  lastType: string;
  lastAt: string;
  unread: number;
  blockedBy: string | null;
  iAmBuyer: boolean;
};

export type ChatMessage = {
  id: string;
  senderId: string;
  messageType: string;
  messageText: string;
  imageUrl: string | null;
  offerDzd: number | null;
  createdAt: string;
  readAt: string | null;
  mine: boolean;
};

export type ChatThread = {
  id: string;
  listingId: string;
  listingTitle: string;
  imageUrl: string | null;
  priceDzd: number;
  sellerId: string;
  buyerId: string;
  peerName: string;
  blockedBy: string | null;
  catalogSeller: boolean;
  messages: ChatMessage[];
};

export type NotificationItem = {
  id: string;
  type: string;
  content: string;
  href: string;
  isRead: boolean;
  createdAt: string;
};

export type AdminOverview = {
  users: number;
  listings: number;
  active: number;
  pending: number;
  sold: number;
  chats: number;
  openReports: number;
  banned: number;
  verified: number;
};

export type AdminCategoryStat = {
  nameAr: string;
  nameFr: string;
  count: number;
};

export type MarketSettings = {
  noticeAr: string;
  noticeFr: string;
  reviewRequired: boolean;
};

export type AdminReport = {
  id: string;
  reason: string;
  details: string;
  status: string;
  createdAt: string;
  listingId: string | null;
  listingTitle: string | null;
  reportedUserId: string | null;
};

export type AdminUser = {
  userId: string;
  fullName: string;
  phone: string;
  accountStatus: string;
  role: string;
  verified: boolean;
  wilayaCode: number | null;
  createdAt: string;
};

export type AdminListing = {
  id: string;
  title: string;
  description: string;
  status: string;
  featured: boolean;
  priceDzd: number;
  sellerId: string;
  rejectReason: string;
  createdAt: string;
};

export type ApiOk<T> = { ok: true; data: T };
export type ApiFail = { ok: false; error: string };
export type ApiResult<T> = ApiOk<T> | ApiFail;

export type ListingDraft = {
  title: string;
  description: string;
  categoryId: string;
  priceDzd: number;
  condition: "new" | "used";
  wilayaCode: number;
  commune: string;
  phone: string;
  showPhone: boolean;
  allowChat: boolean;
  negotiable: boolean;
  delivery: "handoff" | "delivery";
  images: string[];
};
