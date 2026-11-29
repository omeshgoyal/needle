export type Genre =
  | 'Ambient'
  | 'Indie Rock'
  | 'Electronic'
  | 'Jazz'
  | 'Lo-fi'
  | 'Alternative'
  | 'Folk'
  | 'Experimental';

export type Mood =
  | 'Dreamy'
  | 'Energetic'
  | 'Calm'
  | 'Melancholic'
  | 'Focused'
  | 'Atmospheric';

export type ReleaseFormat = 'digital' | 'vinyl' | 'cassette';

export type ExtendedReleaseFormat =
  | ReleaseFormat
  | 'cd'
  | 'merch'
  | 'bundle'
  | 'track';

export type RoleName = 'listener' | 'artist' | 'admin';

export type AccountStatus = 'active' | 'suspended' | 'banned' | 'deactivated';

export type ArtistApprovalStatus = 'pending' | 'approved' | 'rejected' | 'suspended';

export type ArtistApplicationStatus =
  | 'draft'
  | 'submitted'
  | 'under_review'
  | 'approved'
  | 'rejected'
  | 'suspended';

export type ContentVisibility =
  | 'public'
  | 'unpublished'
  | 'draft'
  | 'private'
  | 'scheduled';

export type StorefrontThemePreset =
  | 'editorial'
  | 'minimal'
  | 'midnight'
  | 'warm-analog'
  | 'brutalist'
  | 'custom';

export type ProductType =
  | 'digital_album'
  | 'digital_track'
  | 'vinyl'
  | 'cd'
  | 'cassette'
  | 'merch'
  | 'bundle';

export type FulfilmentStatus =
  | 'pending'
  | 'processing'
  | 'packed'
  | 'shipped'
  | 'in_transit'
  | 'delivered'
  | 'cancelled'
  | 'returned';

export type OrderFulfilmentStatus =
  | 'not_applicable'
  | 'unfulfilled'
  | 'partially_fulfilled'
  | 'fulfilled'
  | 'shipped'
  | 'delivered'
  | 'cancelled';

export type PreorderStatus = 'reserved' | 'fulfilled' | 'cancelled' | 'refunded';

export type ReportTargetType =
  | 'album'
  | 'track'
  | 'artist'
  | 'product'
  | 'comment'
  | 'review'
  | 'profile'
  | 'message'
  | 'listening_party';

export type ReportReason =
  | 'copyright'
  | 'spam'
  | 'harassment'
  | 'hate_speech'
  | 'impersonation'
  | 'explicit_untagged'
  | 'fraud'
  | 'other';

export type ReportStatus = 'open' | 'investigating' | 'resolved' | 'dismissed';

export type ModerationActionType =
  | 'warn'
  | 'hide_content'
  | 'unhide_content'
  | 'suspend_artist'
  | 'unsuspend_artist'
  | 'suspend_user'
  | 'unsuspend_user'
  | 'delete_comment'
  | 'dismiss_report';

export type NotificationType =
  | 'new_release'
  | 'announcement'
  | 'order_update'
  | 'shipment_update'
  | 'message'
  | 'listening_party'
  | 'subscription'
  | 'artist_application'
  | 'moderation'
  | 'system';

export type EmailDigestFrequency = 'instant' | 'daily' | 'weekly' | 'off';

export type DiscountType = 'percentage' | 'fixed_amount';

export type SubscriptionStatus = 'active' | 'paused' | 'cancelled' | 'expired';

export type ListeningPartyStatus = 'scheduled' | 'live' | 'ended' | 'cancelled';

export type ListeningPartyRole = 'host' | 'moderator' | 'listener';

export interface GenreInfo {
  id: string;
  name: Genre;
  slug: string;
  description: string;
}

export interface UserRole {
  id: string;
  userId: string;
  role: RoleName;
  grantedBy?: string | null;
  grantedAt: string;
  notes?: string;
}

export interface Profile {
  id: string;
  username: string;
  displayName: string;
  avatarUrl?: string;
  bio?: string;
  location?: string;
  isArtist: boolean;
  publicCollection: boolean;
  email?: string;
  roles?: RoleName[];
  accountStatus?: AccountStatus;
  isSuspended?: boolean;
  suspensionReason?: string;
  suspendedAt?: string;
  suspendedBy?: string;
  createdAt: string;
  updatedAt: string;
}

export interface ArtistApplication {
  id: string;
  userId: string;
  artistName: string;
  slug?: string;
  bio: string;
  location: string;
  genres: string[];
  socialLinks: Record<string, string>;
  portfolioUrls: string[];
  sampleAudioUrl?: string;
  statement: string;
  status: ArtistApplicationStatus;
  reviewNotes?: string;
  rejectionReason?: string;
  reviewedBy?: string;
  submittedAt?: string;
  reviewedAt?: string;
  createdAt: string;
  updatedAt: string;
  applicantUsername?: string;
  applicantDisplayName?: string;
  applicantEmail?: string;
}

export interface AdminAuditLog {
  id: string;
  actorId?: string | null;
  actorUsername?: string;
  actorDisplayName?: string;
  action: string;
  targetType: string;
  targetId?: string | null;
  metadata: Record<string, unknown>;
  ipAddress?: string;
  createdAt: string;
}

export interface Report {
  id: string;
  reporterId: string;
  reporterUsername?: string;
  targetType: ReportTargetType;
  targetId: string;
  reason: ReportReason;
  details: string;
  status: ReportStatus;
  assignedTo?: string;
  resolutionNotes?: string;
  resolvedBy?: string;
  resolvedAt?: string;
  createdAt: string;
  updatedAt: string;
}

export interface ModerationAction {
  id: string;
  reportId?: string;
  moderatorId?: string;
  targetType: ReportTargetType;
  targetId: string;
  actionType: ModerationActionType;
  reason: string;
  expiresAt?: string;
  metadata: Record<string, unknown>;
  createdAt: string;
}

export interface Track {
  id: string;
  albumId?: string;
  title: string;
  trackNumber: number;
  duration: number; // in seconds
  audioUrl: string;
  previewUrl?: string;
  playCount?: number;
}

export interface Album {
  id: string;
  slug?: string;
  title: string;
  artistId: string;
  artistName: string;
  coverUrl: string;
  releaseDate: string;
  genre: Genre;
  secondaryGenres: string[];
  moods: Mood[];
  description: string;
  editorialNote: string;
  price: number; // digital price in USD
  cassettePrice?: number;
  vinylPrice?: number;
  cdPrice?: number;
  allowPwyw?: boolean;
  minPwywPrice?: number;
  visibility?: ContentVisibility;
  scheduledPublishAt?: string;
  isPreorder?: boolean;
  preorderReleaseDate?: string;
  isModeratedHidden?: boolean;
  moderationNote?: string;
  moderatedAt?: string;
  moderatedBy?: string;
  tracks: Track[];
  featured?: boolean;
  isPublished?: boolean;
  isSample?: boolean;
  tags: string[];
  playCount?: number;
  favoriteCount?: number;
  likeCount?: number;
  createdAt?: string;
  updatedAt?: string;
}

export interface Artist {
  id: string;
  ownerId?: string | null;
  slug?: string;
  name: string;
  bio: string;
  location: string;
  avatarUrl: string;
  headerUrl?: string;
  bannerUrl?: string;
  albumIds: string[];
  genres: Genre[];
  followerCount?: number;
  isSample?: boolean;
  approvalStatus?: ArtistApprovalStatus;
  isSuspended?: boolean;
  suspensionReason?: string;
  suspendedAt?: string;
  suspendedBy?: string;
  themePreset?: StorefrontThemePreset;
  accentColor?: string;
  backgroundColor?: string;
  textColor?: string;
  customCssVars?: Record<string, string>;
  featuredAlbumId?: string;
  featuredProductId?: string;
  storefrontTagline?: string;
  showMerchTab?: boolean;
  showSubscriptionsTab?: boolean;
  showCommunityTab?: boolean;
  links?: {
    website?: string;
    instagram?: string;
    twitter?: string;
    mastodon?: string;
  };
  createdAt?: string;
}

export interface Announcement {
  id: string;
  artistId: string;
  authorId: string;
  title: string;
  body: string;
  createdAt: string;
}

export interface Comment {
  id: string;
  userId: string;
  albumId: string;
  username: string;
  displayName: string;
  avatarUrl?: string;
  content: string;
  rating?: number;
  isEdited?: boolean;
  editedAt?: string;
  isModeratedHidden?: boolean;
  verifiedPurchase?: boolean;
  createdAt: string;
}

export interface Review {
  id: string;
  userId: string;
  albumId: string;
  username?: string;
  displayName?: string;
  avatarUrl?: string;
  title: string;
  body: string;
  rating: number;
  verifiedPurchase: boolean;
  isEdited: boolean;
  editedAt?: string;
  isModeratedHidden: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface InventoryRecord {
  id: string;
  productId: string;
  variantId?: string | null;
  quantityAvailable: number;
  quantityReserved: number;
  lowStockThreshold: number;
  trackInventory: boolean;
  allowBackorder: boolean;
  updatedAt: string;
}

export interface ProductVariant {
  id: string;
  productId: string;
  sku?: string;
  title: string;
  optionValues: Record<string, string>;
  priceOverride?: number | null;
  imageUrl?: string;
  sortOrder: number;
  isActive: boolean;
  inventory?: InventoryRecord;
  createdAt: string;
  updatedAt: string;
}

export interface Product {
  id: string;
  artistId: string;
  artistName?: string;
  artistSlug?: string;
  albumId?: string | null;
  trackId?: string | null;
  slug: string;
  title: string;
  description: string;
  productType: ProductType;
  price: number;
  compareAtPrice?: number | null;
  allowPwyw: boolean;
  minPwywPrice?: number | null;
  currency: string;
  imageUrl?: string;
  galleryUrls: string[];
  visibility: ContentVisibility;
  scheduledPublishAt?: string;
  isPhysical: boolean;
  requiresShipping: boolean;
  shippingPriceUsd: number;
  isPreorder: boolean;
  preorderReleaseDate?: string;
  isLimitedEdition: boolean;
  editionSize?: number | null;
  tags: string[];
  metadata: Record<string, unknown>;
  isModeratedHidden: boolean;
  moderationNote?: string;
  moderatedAt?: string;
  moderatedBy?: string;
  variants?: ProductVariant[];
  inventory?: InventoryRecord;
  createdAt: string;
  updatedAt: string;
}

export interface ShippingAddress {
  id: string;
  userId: string;
  label: string;
  fullName: string;
  addressLine1: string;
  addressLine2?: string;
  city: string;
  stateProvince: string;
  postalCode: string;
  countryCode: string;
  phone?: string;
  isDefault: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface Shipment {
  id: string;
  orderId: string;
  orderItemId?: string | null;
  artistId: string;
  buyerId: string;
  shippingAddressId?: string | null;
  shippingSnapshot: Record<string, unknown>;
  fulfilmentStatus: FulfilmentStatus;
  carrier?: string;
  trackingNumber?: string;
  trackingUrl?: string;
  notes?: string;
  shippedAt?: string;
  estimatedDeliveryAt?: string;
  deliveredAt?: string;
  createdAt: string;
  updatedAt: string;
}

export interface Preorder {
  id: string;
  userId: string;
  artistId: string;
  albumId?: string | null;
  productId?: string | null;
  variantId?: string | null;
  orderId?: string | null;
  orderItemId?: string | null;
  format: Exclude<ExtendedReleaseFormat, 'track'>;
  quantity: number;
  pricePaid: number;
  releaseAt: string;
  status: PreorderStatus;
  fulfilledAt?: string;
  createdAt: string;
  updatedAt: string;
}

export interface CartItem {
  id: string;
  albumId: string;
  album: Album;
  productId?: string;
  variantId?: string;
  trackId?: string;
  product?: Product;
  variant?: ProductVariant;
  format: ReleaseFormat;
  itemFormat?: ExtendedReleaseFormat;
  quantity: number;
  unitPrice: number;
  customPrice?: number;
  shippingAmount?: number;
  isPreorder?: boolean;
  addedAt: string;
}

export interface OrderItem {
  id: string;
  orderId: string;
  albumId: string;
  artistId: string;
  productId?: string;
  variantId?: string;
  trackId?: string;
  albumTitle: string;
  itemTitle?: string;
  variantTitle?: string;
  artistName: string;
  coverUrl: string;
  format: ReleaseFormat;
  itemFormat?: ExtendedReleaseFormat;
  quantity: number;
  unitPrice: number;
  discountAmount?: number;
  shippingAmount?: number;
  isPreorder?: boolean;
}

export interface Order {
  id: string;
  userId: string;
  orderNumber: string;
  totalAmount: number;
  subtotalAmount?: number;
  shippingAmount?: number;
  discountAmount?: number;
  tipAmount?: number;
  discountCodeId?: string;
  shippingAddressId?: string;
  shippingSnapshot?: Record<string, unknown>;
  fulfilmentStatus?: OrderFulfilmentStatus;
  shipments?: Shipment[];
  currency: string;
  status: 'simulated_completed' | 'pending' | 'cancelled';
  isSimulated: boolean;
  buyerEmail: string;
  paymentProvider: 'simulated';
  items: OrderItem[];
  createdAt: string;
}

export interface WishlistItem {
  albumId: string;
  album?: Album;
  addedAt: string;
}

export interface CollectionItem {
  id: string;
  albumId: string;
  album: Album;
  productId?: string;
  trackId?: string;
  orderId?: string;
  purchasedAt: string;
  format: ReleaseFormat;
  itemFormat?: ExtendedReleaseFormat;
  pricePaid: number;
  currency: string;
  buyerEmail?: string;
  isHidden?: boolean;
}

export interface ListeningHistoryEntry {
  id: string;
  userId: string;
  albumId: string;
  trackId?: string;
  album?: Album;
  playedAt: string;
}

export interface PlaylistTrack {
  id: string;
  playlistId: string;
  trackId: string;
  albumId?: string;
  position: number;
  addedBy?: string;
  addedAt: string;
  track?: Track;
  album?: Album;
}

export interface Playlist {
  id: string;
  userId: string;
  title: string;
  slug?: string;
  description: string;
  coverUrl?: string;
  isPublic: boolean;
  trackCount?: number;
  tracks?: PlaylistTrack[];
  ownerUsername?: string;
  ownerDisplayName?: string;
  createdAt: string;
  updatedAt: string;
}

export interface Notification {
  id: string;
  userId: string;
  actorId?: string | null;
  type: NotificationType;
  title: string;
  body: string;
  linkUrl?: string;
  entityType?: string;
  entityId?: string;
  isRead: boolean;
  readAt?: string;
  metadata: Record<string, unknown>;
  createdAt: string;
}

export interface NotificationPreferences {
  userId: string;
  newReleases: boolean;
  artistAnnouncements: boolean;
  orderUpdates: boolean;
  directMessages: boolean;
  listeningParties: boolean;
  subscriptionUpdates: boolean;
  moderationAlerts: boolean;
  emailDigest: EmailDigestFrequency;
  updatedAt: string;
}

export interface DiscountCode {
  id: string;
  artistId: string;
  code: string;
  description: string;
  discountType: DiscountType;
  discountValue: number;
  minOrderAmount: number;
  appliesToAlbumId?: string | null;
  appliesToProductId?: string | null;
  maxUses?: number | null;
  maxUsesPerUser: number;
  usesCount: number;
  startsAt: string;
  expiresAt?: string | null;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface DownloadCode {
  id: string;
  artistId: string;
  albumId: string;
  code: string;
  batchName?: string;
  isRedeemed: boolean;
  redeemedBy?: string | null;
  redeemedAt?: string | null;
  expiresAt?: string | null;
  createdAt: string;
}

export interface Conversation {
  id: string;
  artistId?: string | null;
  participantAId: string;
  participantBId: string;
  subject: string;
  lastMessageAt: string;
  lastMessagePreview: string;
  unreadCount?: number;
  otherParticipant?: {
    id: string;
    username?: string;
    displayName?: string;
    avatarUrl?: string;
  };
  createdAt: string;
  updatedAt: string;
}

export interface Message {
  id: string;
  conversationId: string;
  senderId: string;
  body: string;
  isRead: boolean;
  readAt?: string | null;
  isModeratedHidden: boolean;
  createdAt: string;
}

export interface SubscriptionTier {
  id: string;
  artistId: string;
  name: string;
  description: string;
  priceMonthly: number;
  currency: string;
  perks: string[];
  isActive: boolean;
  sortOrder: number;
  createdAt: string;
  updatedAt: string;
}

export interface Subscription {
  id: string;
  userId: string;
  artistId: string;
  tierId: string;
  tier?: SubscriptionTier;
  status: SubscriptionStatus;
  isSimulated: boolean;
  startedAt: string;
  currentPeriodEnd: string;
  cancelledAt?: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface PrivateStreamLink {
  id: string;
  artistId: string;
  albumId: string;
  createdBy: string;
  token: string;
  label: string;
  maxPlays?: number | null;
  playCount: number;
  expiresAt?: string | null;
  isRevoked: boolean;
  createdAt: string;
}

export interface ListeningParty {
  id: string;
  artistId: string;
  albumId: string;
  hostId: string;
  title: string;
  description: string;
  scheduledStartAt: string;
  startedAt?: string | null;
  endedAt?: string | null;
  status: ListeningPartyStatus;
  currentTrackId?: string | null;
  playbackPositionSeconds: number;
  isPublic: boolean;
  isModeratedHidden: boolean;
  participantCount?: number;
  artistName?: string;
  albumTitle?: string;
  coverUrl?: string;
  createdAt: string;
  updatedAt: string;
}

export interface ListeningPartyParticipant {
  id: string;
  partyId: string;
  userId: string;
  role: ListeningPartyRole;
  lastMessage?: string | null;
  joinedAt: string;
  lastSeenAt: string;
}

export interface ListeningPartyMessage {
  id: string;
  partyId: string;
  userId: string;
  username?: string;
  displayName?: string;
  avatarUrl?: string;
  content: string;
  isModeratedHidden: boolean;
  createdAt: string;
}

export interface ArtistAnalytics {
  artistId: string;
  totalAlbums: number;
  publishedAlbums: number;
  totalTracks: number;
  totalPlays: number;
  totalLikes: number;
  totalFollowers: number;
  totalOrders: number;
  simulatedRevenueUsd: number;
}

export interface DiscoveryRequest {
  mood?: Mood;
  genre?: Genre;
  excludedAlbumIds?: string[];
  tempoPreference?: 'slow' | 'medium' | 'fast';
  prompt?: string;
}

export interface DiscoveryResult {
  album: Album;
  matchScore: number; // 0 - 100
  explanation: string;
  highlights: string[];
  recommendedTrack: Track;
}

export interface VoiceNarrationRequest {
  text?: string;
  albumId?: string;
  voiceId?: string;
  mood?: Mood;
}

export interface VoiceNarrationResponse {
  audioBase64?: string;
  audioContentType?: string;
  narrationText: string;
  voiceId: string;
  isSimulated: boolean;
  durationEstimateSeconds: number;
}

export interface WorkflowDiscoverRequest {
  mood: Mood;
  genre?: Genre;
  userContext?: string;
  excludedAlbumIds?: string[];
}

export interface WorkflowDiscoverResponse {
  runId: string;
  timestamp: string;
  mood: Mood;
  genre?: Genre;
  pipelineStages: Array<{
    stage: string;
    description: string;
    status: 'completed' | 'in_progress' | 'pending';
    durationMs: number;
    details?: string;
  }>;
  primaryRecommendation: DiscoveryResult;
  runnerUpRecommendations: DiscoveryResult[];
  curatorNote: string;
}
