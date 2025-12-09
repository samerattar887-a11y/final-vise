
export const UserRole = {
    SUPER_ADMIN: 'SUPER_ADMIN',
    PREMIUM_ADMIN: 'PREMIUM_ADMIN',
    REGULAR_ADMIN: 'REGULAR_ADMIN'
} as const;

export type UserRole = typeof UserRole[keyof typeof UserRole];

export type Language = 'ar' | 'en' | 'ku' | 'tr';

export type LocalizedString = Record<Language, string>;
export type LocalizedStringArray = Record<Language, string[]>;

export interface User {
    id: string;
    username: string;
    email?: string;
    role: UserRole;
    subscriptionStartDate?: string;
    subscriptionEndDate?: string;
    permissions?: string[];
    currentSessionId?: string;
    whatsappSenders?: { id: string; number: string }[];
    createdAt?: string;
}

export interface FunnelStep {
    id: string;
    videoUrl?: string;
    questions: QuizQuestion[];
    title?: string;
    description?: string;
    icon?: string;
}

export interface QuizQuestion {
    id: string;
    question: string;
    options: string[];
    correctAnswers: string[];
}

export interface Funnel {
    id: string;
    name: string;
    slug: string;
    ownerId: string;
    steps: FunnelStep[];
    ctaButtons: { label: string; url: string }[];
    chatbotInstructions?: string;
    // New fields for per-funnel bot settings
    botProvider?: 'google' | 'openai' | 'deepsearch';
    botApiKey?: string;
    
    showIntroPage?: boolean;
    introVideoUrl?: string; // Video displayed on the capture page
    showIntroVideo?: boolean; // Control visibility of the intro video
    webhookUrl?: string;
    webhookEnabled?: boolean;
    notifyOnLead?: boolean; 
    createdAt: string;
    visits?: number;
    conversionRate?: number;
}

export interface SalesFunnel {
    id: string;
    ownerId: string;
    name: string;
    slug: string;
    productName: string;
    productDescription: string;
    productImageId: string;
    priceBeforeDiscount?: number;
    priceAfterDiscount: number;
    createdAt: string;
    visits?: number;
}

export interface Order {
    id: string;
    salesFunnelId: string;
    ownerId: string;
    customerName: string;
    customerAddress: string;
    customerPhone: string;
    quantity: number;
    totalPrice: number;
    status: 'PENDING' | 'CONFIRMED' | 'SHIPPED' | 'CANCELLED';
    createdAt: string;
}

export interface InteractionEvent {
    type: 'form_interaction' | 'video_milestone' | 'cta_click' | 'step_view' | 'quiz_start';
    details: string;
    timestamp: string;
    stepId?: string;
}

export interface Lead {
    id: string;
    funnelId: string;
    ownerId?: string;
    name: string;
    country: string;
    phone: string;
    progress: {
        currentStep: number;
        completed: boolean;
        quizAnswers?: Record<string, any>;
        videoWatchTimes?: Record<string, number>;
        quizScores?: Record<string, { correct: number; total: number }>;
        interactionLog?: InteractionEvent[];
    };
    createdAt: string;
    lastActive?: string;
}

// --- NEW OFFER TYPES ---
export interface OfferFunnel {
    id: string;
    ownerId: string;
    name: string;
    slug: string;
    offerImageId: string;
    createdAt: string;
    visits?: number;
    participantCount?: number;
}

export interface OfferParticipant {
    id: string;
    offerFunnelId: string;
    ownerId: string;
    participantName: string;
    membershipNumber: string;
    receiptImageId?: string; 
    createdAt: string;
}
// -----------------------

export interface GeneralSettings {
    id?: string;
    facebookAppId?: string;
    introVideoId?: string;
}

export interface ColorSetting {
    type: 'solid' | 'gradient';
    color1: string;
    color2?: string;
    direction?: string;
}

export interface PageCustomizationSettings {
    id?: string;
    ownerId: string;
    title?: string;
    description?: string;
    featuredText?: string;
    
    pageBackground?: ColorSetting;
    cardBackground?: ColorSetting;
    buttonBackground?: ColorSetting;
    textColor?: string;
    secondaryTextColor?: string;
    accentColor?: string;
    buttonTextColor?: string;
    
    backgroundImageId?: string;
    backgroundOverlayColor?: string;
    backgroundOverlayOpacity?: number;
    backgroundBlendMode?: string;
    
    logoId?: string;
    
    facebookUrl?: string;
    instagramUrl?: string;
    
    // Personal Page
    profileImageId?: string;
    profileHeroHeadline?: LocalizedString;
    profileHeroSubheadline?: LocalizedString;
    profileCtaText?: LocalizedString;
    profileBenefit1?: LocalizedString;
    profileBenefit2?: LocalizedString;
    
    personalPageAboutImageId?: string;
    personalPageAboutTitle?: LocalizedString;
    personalPageAboutText?: LocalizedString;
    
    personalPageServicesImageId?: string;
    personalPageServicesTitle?: LocalizedString;
    personalPageServices?: PersonalPageService[];
    
    personalPageTestimonialsTitle?: LocalizedString;
    personalPageTestimonials?: PersonalPageTestimonial[];
    
    personalPageFacebookUrl?: string;
    personalPageInstagramUrl?: string;
    personalPageTiktokUrl?: string;
    
    personalPageFloatingCtaText?: LocalizedString;
    personalPageCtaFunnelId?: string;
    
    isPersonalPageBotEnabled?: boolean;
    personalPageBotName?: LocalizedString;
    personalPageBotWelcomeMessage?: LocalizedString;
    personalPageBotInstructions?: LocalizedString;
    // New fields for per-page bot settings
    personalPageBotProvider?: 'google' | 'openai' | 'deepsearch';
    personalPageBotApiKey?: string;

    personalPageBackgroundColor?: ColorSetting;
    personalPageTextColor?: string;
    personalPageAccentColor?: string;
    
    personalPageLogoId?: string;
}

export interface PersonalPageService {
    id: string;
    icon: string;
    title: LocalizedString;
    description: LocalizedString;
}

export interface PersonalPageTestimonial {
    id: string;
    name: LocalizedString;
    role: LocalizedString;
    content: LocalizedString;
    avatarId?: string;
}

export interface LoginPageSettings {
    id?: string;
    logoId?: string;
    backgroundImageId?: string;
    title?: string;
    welcomeMessage?: string;
    
    pageBackground?: ColorSetting;
    buttonBackground?: ColorSetting;
    textColor?: string;
    buttonTextColor?: string;
    
    backgroundOverlayColor?: string;
    backgroundOverlayOpacity?: number;
}

export interface Notification {
    id: string;
    ownerId: string;
    type: string;
    message: string;
    relatedId?: string;
    funnelId?: string;
    isRead: boolean;
    createdAt: string;
    leadName?: string;
    funnelName?: string;
}

export interface AdAccount {
    id: string;
    ownerId: string;
    name: string;
    facebookPixelId: string;
    facebookAdAccountId?: string;
    accessToken?: string;
}

export interface AdCampaign {
    id: string;
    name: string;
    status: string;
    reach: number;
    spend: number;
    results: number;
}

export interface BotSettings {
    id?: string;
    ownerId: string;
    provider: 'none' | 'google' | 'openai' | 'deepsearch';
    googleApiKey?: string;
    openaiApiKey?: string;
    deepsearchApiKey?: string;
    defaultInstructions?: string;
}

export interface MonitoredPost {
    id: string;
    platform: 'facebook' | 'instagram' | 'tiktok';
    pageId: string;
    postId: string;
    pageName: string;
    postMessage?: string;
    pageAccessToken: string;
    isEnabled: boolean;
    generalReply: string;
    keywordReplies: KeywordReply[];
}

export interface KeywordReply {
    id: string;
    keywords: string[];
    replyText: string;
}

export interface CommentLog {
    id: string;
    postId: string;
    commentId: string;
    commenterName: string;
    commentText: string;
    replyText: string;
    repliedAt: string;
}

export interface FacebookPageSetting {
    id: string;
    name: string;
    accessToken: string;
    instagramBusinessAccount?: {
        id: string;
        username: string;
        name?: string;
    };
}

export interface IntegrationSettings {
    id?: string;
    facebook: {
        connected: boolean;
        userName?: string;
        userId?: string;
        availablePages: FacebookPageSetting[];
        selectedPages: FacebookPageSetting[];
    };
    instagram: {
        connected: boolean;
        userName?: string;
        businessAccountId?: string;
    };
    tiktok: {
        connected: boolean;
        userName?: string;
        accessToken?: string;
    };
}

// HomePage types
export interface Feature {
    id: string;
    icon: string;
    title: LocalizedString;
    description: LocalizedString;
}

export interface TrustedByLogo {
    id: string;
    name: string;
    logoUrl: string;
}

export interface HowItWorksStep {
    id: string;
    icon: string;
    title: LocalizedString;
    description: LocalizedString;
}

export interface Testimonial {
    id: string;
    avatarUrl: string;
    name: LocalizedString;
    role: LocalizedString;
    quote: LocalizedString;
}

export interface PricingPlan {
    id: string;
    name: LocalizedString;
    price: LocalizedString;
    frequency: LocalizedString;
    features: LocalizedStringArray;
    isRecommended: boolean;
}

export interface FAQItem {
    id: string;
    question: LocalizedString;
    answer: LocalizedString;
}

export interface MapLocation {
    lat: number;
    lng: number;
    title?: string;
}

export interface HomePageSettings {
    id?: string;
    heroTitle: LocalizedString;
    heroSubtitle: LocalizedString;
    heroButtonText: LocalizedString;
    heroButtonUrl?: string;
    
    trustedByTitle: LocalizedString;
    trustedByLogos: TrustedByLogo[];

    mapTitle: LocalizedString;
    mapSubtitle: LocalizedString;
    mapLocations: MapLocation[];

    aboutTitle: LocalizedString;
    aboutDescription: LocalizedString;

    whyUsTitle: LocalizedString;
    whyUsSubtitle: LocalizedString;
    whyUsBenefits: Feature[];
    
    featuresTitle: LocalizedString;
    features: Feature[];

    howItWorksTitle: LocalizedString;
    howItWorksSubtitle: LocalizedString;
    howItWorksSteps: HowItWorksStep[];
    
    dashboardPreviewTitle: LocalizedString;
    dashboardPreviewSubtitle: LocalizedString;
    dashboardPreviewImageId: string;

    testimonialsTitle: LocalizedString;
    testimonials: Testimonial[];

    pricingTitle: LocalizedString;
    pricingSubtitle: LocalizedString;
    pricingPlans: PricingPlan[];

    faqTitle: LocalizedString;
    faqItems: FAQItem[];
    
    contactTitle: LocalizedString;
    contactSubtitle: LocalizedString;
    contactButtonText: LocalizedString;
}

export interface HomePageBotSettings {
    id?: string;
    isEnabled: boolean;
    name: LocalizedString;
    avatarId?: string;
    welcomeMessage: LocalizedString;
    apiProvider: 'gemini' | 'openai' | 'deepsearch' | 'custom';
    geminiInstructions: LocalizedString;
    openaiInstructions: LocalizedString;
    deepsearchInstructions: LocalizedString;
    geminiApiKey?: string;
    openaiApiKey?: string;
    deepsearchApiKey?: string;
    customApiUrl?: string;
    customApiAuthKey?: string;
}

export interface DashboardStats {
    totalLeads: number;
    totalOrders: number;
    totalSalesValue: number;
    totalOfferParticipants: number;
}

export type DashboardView = 'DASHBOARD' | 'USERS' | 'HOME_SETTINGS' | 'HOME_BOT_SETTINGS' | 'LOGIN_SETTINGS' | 'FUNNELS' | 'FUNNEL_BUILDER' | 'SALES_FUNNELS' | 'SALES_FUNNEL_BUILDER' | 'ORDERS' | 'PAGE_DESIGN' | 'PERSONAL_PAGE' | 'LEADS' | 'BULK_MESSAGING' | 'CUSTOMER_JOURNEY' | 'BOT' | 'SMART_REPLY' | 'AD_ACCOUNTS' | 'INTRO_VIDEO' | 'SETTINGS' | 'OFFER_FUNNELS' | 'OFFER_PARTICIPANTS' | 'OFFER_FUNNEL_BUILDER';

declare global {
    interface Window {
        fbq: any;
        XLSX: any;
        jspdf: any;
        FB: any;
    }
}
