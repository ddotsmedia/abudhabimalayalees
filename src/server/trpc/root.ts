import { createTRPCRouter, createCallerFactory } from '@/server/trpc/trpc';
import { authRouter } from '@/server/trpc/routers/auth';
import { partnersRouter } from '@/server/trpc/routers/partners';
import { privilegeCardsRouter } from '@/server/trpc/routers/privilege-cards';
import { organisationsRouter } from '@/server/trpc/routers/organisations';
import { askRouter } from '@/server/trpc/routers/ask';
import { networkRouter } from '@/server/trpc/routers/network';
import { suggestionsRouter } from '@/server/trpc/routers/suggestions';
import { noticesRouter } from '@/server/trpc/routers/notices';
import { approvalsRouter } from '@/server/trpc/routers/approvals';
import { registrationsAdminRouter } from '@/server/trpc/routers/registrations-admin';
import { offersRouter } from '@/server/trpc/routers/offers';
import { healthRouter } from '@/server/trpc/routers/health';
import { membersRouter } from '@/server/trpc/routers/members';
import { businessesRouter } from '@/server/trpc/routers/businesses';
import { jobsRouter } from '@/server/trpc/routers/jobs';
import { galleryRouter } from '@/server/trpc/routers/gallery';
import { adminRouter } from '@/server/trpc/routers/admin';
import { eventsRouter } from '@/server/trpc/routers/events';
import { llhRegistrationsRouter } from '@/server/trpc/routers/llh-registrations';
import { classifiedsRouter } from '@/server/trpc/routers/classifieds';
import { newsRouter } from '@/server/trpc/routers/news';
import { admGroupRegistrationsRouter } from '@/server/trpc/routers/adm-group-registrations';
import { profileRouter } from '@/server/trpc/routers/profile';
import { vaultRouter } from '@/server/trpc/routers/vault';
import { geoRouter } from '@/server/trpc/routers/geo';
import { discoveryRouter } from '@/server/trpc/routers/discovery';
import { emailCampaignsRouter } from '@/server/trpc/routers/email-campaigns';
import { analyticsRouter } from '@/server/trpc/routers/analytics';
import { messagesRouter } from '@/server/trpc/routers/messages';
import { wishlistRouter } from '@/server/trpc/routers/wishlist';
import { bookingRouter } from '@/server/trpc/routers/booking';
import { quotesRouter } from '@/server/trpc/routers/quotes';
import { categoriesRouter } from '@/server/trpc/routers/categories';
import { searchRouter } from '@/server/trpc/routers/search';
import { pagesRouter } from '@/server/trpc/routers/pages';
import { inquiriesRouter } from '@/server/trpc/routers/inquiries';
import { featuredRouter } from '@/server/trpc/routers/featured';
import { comparisonRouter } from '@/server/trpc/routers/comparison';
import { feedRouter } from '@/server/trpc/routers/feed';
import { verificationRouter } from '@/server/trpc/routers/verification';
import { refereeRouter } from '@/server/trpc/routers/reference';
import { notificationRouter } from '@/server/trpc/routers/notification';
import { adminDashboardRouter } from '@/server/trpc/routers/admin-dashboard';
import { adminAnalyticsRouter } from '@/server/trpc/routers/admin-analytics';
import { adminAuditRouter } from '@/server/trpc/routers/admin-audit';
import { adminNewsletterRouter } from '@/server/trpc/routers/admin-newsletter';
import { adminReportsRouter } from '@/server/trpc/routers/admin-reports';
import { adminExportsRouter } from '@/server/trpc/routers/admin-exports';
import { adminSettingsRouter } from '@/server/trpc/routers/admin-settings';
import { professionsRouter } from '@/server/trpc/routers/professions';
import { seoRouter } from '@/server/trpc/routers/seo';
import { presenceRouter } from '@/server/trpc/routers/presence';
import { richTextRouter } from '@/server/trpc/routers/rich-text';
import { pwaRouter } from '@/server/trpc/routers/pwa';
import { bookmarksRouter } from '@/server/trpc/routers/bookmarks';
import { adminBusinessBadgesRouter } from '@/server/trpc/routers/admin-business-badges';
import { businessToursRouter } from '@/server/trpc/routers/business-tours';
import { businessAnalyticsRouter } from '@/server/trpc/routers/business-analytics';
import { infoRouter } from '@/server/trpc/routers/info';

export const appRouter = createTRPCRouter({
  wishlist: wishlistRouter,
  auth: authRouter,
  health: healthRouter,
  members: membersRouter,
  businesses: businessesRouter,
  jobs: jobsRouter,
  gallery: galleryRouter,
  admin: adminRouter,
  events: eventsRouter,
  llhRegistrations: llhRegistrationsRouter,
  classifieds: classifiedsRouter,
  offers: offersRouter,
  approvals: approvalsRouter,
  ask: askRouter,
  network: networkRouter,
  notices: noticesRouter,
  suggestions: suggestionsRouter,
  partners: partnersRouter,
  privilegeCards: privilegeCardsRouter,
  organisations: organisationsRouter,
  registrationsAdmin: registrationsAdminRouter,
  news: newsRouter,
  admGroupRegistrations: admGroupRegistrationsRouter,
  profile: profileRouter,
  vault: vaultRouter,
  geo: geoRouter,
  discovery: discoveryRouter,
  emailCampaigns: emailCampaignsRouter,
  analytics: analyticsRouter,
  messages: messagesRouter,
  booking: bookingRouter,
  quotes: quotesRouter,
  categories: categoriesRouter,
  search: searchRouter,
  pages: pagesRouter,
  inquiries: inquiriesRouter,
  featured: featuredRouter,
  comparison: comparisonRouter,
  feed: feedRouter,
  verification: verificationRouter,
  referee: refereeRouter,
  notification: notificationRouter,
  adminDashboard: adminDashboardRouter,
  adminAnalytics: adminAnalyticsRouter,
  adminAudit: adminAuditRouter,
  adminNewsletter: adminNewsletterRouter,
  adminReports: adminReportsRouter,
  adminExports: adminExportsRouter,
  adminSettings: adminSettingsRouter,
  professions: professionsRouter,
  seo: seoRouter,
  presence: presenceRouter,
  richText: richTextRouter,
  pwa: pwaRouter,
  bookmarks: bookmarksRouter,
  adminBusinessBadges: adminBusinessBadgesRouter,
  businessTours: businessToursRouter,
  businessAnalytics: businessAnalyticsRouter,
  info: infoRouter,
});

export type AppRouter = typeof appRouter;
export const createCaller = createCallerFactory(appRouter);
