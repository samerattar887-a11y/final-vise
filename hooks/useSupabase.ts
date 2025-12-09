
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '../services/supabaseClient';
import { useAuth, toCamel } from '../components/Auth';
import { 
    Funnel, Lead, SalesFunnel, OfferFunnel, DashboardStats, OfferParticipant,
    BotSettings, LoginPageSettings, IntegrationSettings, MonitoredPost, AdAccount, 
    PageCustomizationSettings, HomePageSettings, HomePageBotSettings, Order
} from '../types';

const mapToCamel = (data: any[]) => data?.map(toCamel) || [];

// --- CACHING CONSTANTS ---
const CACHE_TIME = {
    STATIC: Infinity,           
    LONG: 1000 * 60 * 60,       
    MEDIUM: 1000 * 60 * 30,     
    SHORT: 1000 * 60 * 2,       
    REALTIME: 0                 
};

interface HookOptions {
    enabled?: boolean;
}

export const useFunnels = (options?: HookOptions) => {
    const { user } = useAuth();
    return useQuery({
        queryKey: ['funnels', user?.id],
        queryFn: async () => {
            if (!user) return [];
            // CHANGED: Select '*' to get steps, introVideoUrl, etc. for editing
            const query = supabase.from('funnels').select('*').order('created_at', { ascending: false });
            if (user.role !== 'SUPER_ADMIN') query.eq('owner_id', user.id);
            const { data, error } = await query;
            if (error) throw error;
            return mapToCamel(data) as Funnel[];
        },
        enabled: !!user && (options?.enabled !== false),
        staleTime: CACHE_TIME.MEDIUM, 
        gcTime: CACHE_TIME.LONG,
    });
};

export const useSalesFunnels = (options?: HookOptions) => {
    const { user } = useAuth();
    return useQuery({
        queryKey: ['salesFunnels', user?.id],
        queryFn: async () => {
            if (!user) return [];
            // CHANGED: Select '*' to get product details, images, prices for editing
            const query = supabase.from('sales_funnels').select('*').order('created_at', { ascending: false });
            if (user.role !== 'SUPER_ADMIN') query.eq('owner_id', user.id);
            const { data, error } = await query;
            if (error) throw error;
            return mapToCamel(data) as SalesFunnel[];
        },
        enabled: !!user && (options?.enabled !== false),
        staleTime: CACHE_TIME.MEDIUM,
        gcTime: CACHE_TIME.LONG,
    });
};

export const useOfferFunnels = (options?: HookOptions) => {
    const { user } = useAuth();
    return useQuery({
        queryKey: ['offerFunnels', user?.id],
        queryFn: async () => {
            if (!user) return [];
            // CHANGED: Select '*' for offer details + participant count
            const query = supabase.from('offer_funnels')
                .select('*, offer_participants(count)')
                .order('created_at', { ascending: false });
            
            if (user.role !== 'SUPER_ADMIN') query.eq('owner_id', user.id);
            const { data, error } = await query;
            if (error) throw error;
            
            return data.map((item: any) => ({
                ...toCamel(item),
                participantCount: item.offer_participants?.[0]?.count || 0
            })) as OfferFunnel[];
        },
        enabled: !!user && (options?.enabled !== false),
        staleTime: 1000 * 30, 
    });
};

export const useUpsertOfferFunnel = () => {
    const queryClient = useQueryClient();
    const { user } = useAuth();

    return useMutation({
        mutationFn: async (funnel: Partial<OfferFunnel>) => {
            const snakeFunnel = {
                id: funnel.id,
                owner_id: funnel.ownerId,
                name: funnel.name,
                slug: funnel.slug,
                offer_image_id: funnel.offerImageId,
                created_at: funnel.createdAt
            };
            Object.keys(snakeFunnel).forEach(key => (snakeFunnel as any)[key] === undefined && delete (snakeFunnel as any)[key]);

            const { data, error } = await supabase
                .from('offer_funnels')
                .upsert(snakeFunnel)
                .select()
                .single();

            if (error) throw error;
            return toCamel(data);
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['offerFunnels'] });
            queryClient.invalidateQueries({ queryKey: ['dashboardStats'] });
        }
    });
};

export const useLeads = (options?: HookOptions) => {
    const { user } = useAuth();
    return useQuery({
        queryKey: ['leads', user?.id],
        queryFn: async () => {
            if (!user) return [];
            let query = supabase.from('leads')
                .select('id, funnel_id, name, country, phone, progress, created_at, last_active')
                .order('created_at', { ascending: false })
                .limit(50);
            
            if (user.role !== 'SUPER_ADMIN') {
                const { data: funnels } = await supabase.from('funnels').select('id').eq('owner_id', user.id);
                const funnelIds = funnels?.map(f => f.id) || [];
                if (funnelIds.length === 0) return []; 
                query = query.in('funnel_id', funnelIds);
            }
            
            const { data, error } = await query;
            if (error) throw error;
            return mapToCamel(data) as Lead[];
        },
        enabled: !!user && (options?.enabled !== false),
        staleTime: CACHE_TIME.SHORT,
    });
};

export const useOrders = (options?: HookOptions) => {
    const { user } = useAuth();
    return useQuery({
        queryKey: ['orders', user?.id],
        queryFn: async () => {
            if (!user) return [];
            let query = supabase.from('orders')
                .select('id, sales_funnel_id, owner_id, customer_name, customer_address, customer_phone, quantity, total_price, status, created_at, sales_funnels(name, product_name)')
                .order('created_at', { ascending: false })
                .limit(50);

            if (user.role !== 'SUPER_ADMIN') {
                query = query.eq('owner_id', user.id);
            }

            const { data, error } = await query;
            if (error) throw error;
            return mapToCamel(data) as Order[];
        },
        enabled: !!user && (options?.enabled !== false),
        staleTime: CACHE_TIME.SHORT,
    });
};

export const useDashboardStats = (options?: HookOptions) => {
    const { user } = useAuth();
    return useQuery({
        queryKey: ['dashboardStats', user?.id],
        queryFn: async () => {
            if (!user) return { totalLeads: 0, totalOrders: 0, totalSalesValue: 0, totalOfferParticipants: 0 };
            
            // Stats fetching logic...
            let leadsQuery = supabase.from('leads').select('id', { count: 'exact', head: true });
            if (user.role !== 'SUPER_ADMIN') {
                 const { data: funnels } = await supabase.from('funnels').select('id').eq('owner_id', user.id);
                 const funnelIds = funnels?.map(f => f.id) || [];
                 if (funnelIds.length > 0) leadsQuery = leadsQuery.in('funnel_id', funnelIds);
                 else leadsQuery = null as any;
            }

            let ordersQuery = supabase.from('orders').select('id', { count: 'exact', head: true });
            if (user.role !== 'SUPER_ADMIN') ordersQuery = ordersQuery.eq('owner_id', user.id);

            let participantsQuery = supabase.from('offer_participants').select('id', { count: 'exact', head: true });
            if (user.role !== 'SUPER_ADMIN') participantsQuery = participantsQuery.eq('owner_id', user.id);

            let salesValueQuery = supabase.from('orders').select('total_price');
            if (user.role !== 'SUPER_ADMIN') salesValueQuery = salesValueQuery.eq('owner_id', user.id);

            const [leadsRes, ordersRes, participantsRes, salesValueRes] = await Promise.all([
                leadsQuery ? leadsQuery : Promise.resolve({ count: 0 }),
                ordersQuery,
                participantsQuery,
                salesValueQuery
            ]);

            const totalSales = (salesValueRes.data || []).reduce((acc, curr) => acc + (curr.total_price || 0), 0);

            return {
                totalLeads: leadsRes.count || 0,
                totalOrders: ordersRes.count || 0,
                totalSalesValue: totalSales,
                totalOfferParticipants: participantsRes.count || 0
            } as DashboardStats;
        },
        enabled: !!user && (options?.enabled !== false),
        staleTime: 1000 * 60 * 5, 
    });
};

export const useOfferParticipants = (limit = 50, options?: HookOptions) => {
    const { user } = useAuth();
    return useQuery({
        queryKey: ['offerParticipants', user?.id],
        queryFn: async () => {
            if (!user) return [];
            const query = supabase.from('offer_participants')
                .select('id, offer_funnel_id, owner_id, participant_name, membership_number, receipt_image_id, created_at')
                .order('created_at', { ascending: false })
                .limit(limit);
            if (user.role !== 'SUPER_ADMIN') query.eq('owner_id', user.id);
            const { data, error } = await query;
            if (error) throw error;
            return mapToCamel(data) as OfferParticipant[];
        },
        enabled: !!user && (options?.enabled !== false),
        staleTime: CACHE_TIME.SHORT,
    });
};

export const useNotifications = (options?: HookOptions) => {
    const { user } = useAuth();
    return useQuery({
        queryKey: ['notifications', user?.id],
        queryFn: async () => {
            if (!user) return [];
            const { data, error } = await supabase.from('notifications')
                .select('id, owner_id, type, message, related_id, funnel_id, is_read, created_at')
                .eq('owner_id', user.id)
                .order('created_at', { ascending: false })
                .limit(10); 
            if (error) throw error;
            return mapToCamel(data);
        },
        enabled: !!user && (options?.enabled !== false),
        refetchInterval: 60000 * 2,
        staleTime: 60000,
    });
};

export const useBotSettings = (options?: HookOptions) => {
    const { user } = useAuth();
    return useQuery({
        queryKey: ['botSettings', user?.id],
        queryFn: async () => {
            if (!user) return { provider: 'none', ownerId: user?.id || '' } as BotSettings;
            const { data } = await supabase.from('bot_settings').select('*').eq('owner_id', user.id).maybeSingle();
            return (data ? toCamel(data) : { provider: 'none', ownerId: user.id }) as BotSettings;
        },
        enabled: !!user && (options?.enabled !== false),
        staleTime: CACHE_TIME.STATIC,
        gcTime: CACHE_TIME.STATIC,
    });
};

export const useLoginPageSettings = () => {
    return useQuery({
        queryKey: ['loginPageSettings'],
        queryFn: async () => {
            const { data } = await supabase.from('login_page_settings').select('*').maybeSingle();
            return (data ? toCamel(data) : {}) as LoginPageSettings;
        },
        staleTime: CACHE_TIME.STATIC,
        gcTime: CACHE_TIME.STATIC,
    });
};

export const useIntegrationSettings = (options?: HookOptions) => {
    const { user } = useAuth();
    return useQuery({
        queryKey: ['integrationSettings', user?.id],
        queryFn: async () => {
            const defaultSettings: IntegrationSettings = {
                facebook: { connected: false, availablePages: [], selectedPages: [] },
                instagram: { connected: false },
                tiktok: { connected: false }
            };
            if (!user) return defaultSettings;
            const { data } = await supabase.from('integration_settings').select('*').eq('owner_id', user.id).maybeSingle();
            return (data ? toCamel(data) : defaultSettings) as IntegrationSettings;
        },
        enabled: !!user && (options?.enabled !== false),
        staleTime: CACHE_TIME.STATIC,
    });
};

export const useMonitoredPosts = (options?: HookOptions) => {
    const { user } = useAuth();
    return useQuery({
        queryKey: ['monitoredPosts', user?.id],
        queryFn: async () => {
            if (!user) return [];
            const { data } = await supabase.from('monitored_posts')
                .select('id, platform, page_id, post_id, page_name, post_message, page_access_token, is_enabled, general_reply, keyword_replies');
            return mapToCamel(data || []) as MonitoredPost[];
        },
        enabled: !!user && (options?.enabled !== false),
        staleTime: CACHE_TIME.MEDIUM,
    });
};

export const useAdAccounts = (options?: HookOptions) => {
    const { user } = useAuth();
    return useQuery({
        queryKey: ['adAccounts', user?.id],
        queryFn: async () => {
            if (!user) return [];
            const { data } = await supabase.from('ad_accounts')
                .select('id, name, facebook_pixel_id, facebook_ad_account_id, owner_id')
                .eq('owner_id', user.id);
            return mapToCamel(data || []) as AdAccount[];
        },
        enabled: !!user && (options?.enabled !== false),
        staleTime: CACHE_TIME.MEDIUM,
    });
};

export const usePageCustomizationSettings = (options?: HookOptions) => {
    const { user } = useAuth();
    return useQuery({
        queryKey: ['pageCustomizationSettings', user?.id],
        queryFn: async () => {
            if (!user) return [];
            const { data } = await supabase.from('page_customization_settings').select('*');
            return mapToCamel(data || []) as PageCustomizationSettings[];
        },
        enabled: !!user && (options?.enabled !== false),
        staleTime: CACHE_TIME.LONG,
    });
};

export const useHomePageSettings = () => {
    return useQuery({
        queryKey: ['homePageSettings'],
        queryFn: async () => {
            const { data } = await supabase.from('home_page_settings').select('*').maybeSingle();
            return (data ? toCamel(data) : {}) as HomePageSettings;
        },
        staleTime: CACHE_TIME.STATIC,
        gcTime: CACHE_TIME.STATIC,
    });
};

export const useHomePageBotSettings = () => {
    return useQuery({
        queryKey: ['homePageBotSettings'],
        queryFn: async () => {
            const { data } = await supabase.from('home_page_bot_settings').select('*').maybeSingle();
            return (data ? toCamel(data) : { isEnabled: false }) as HomePageBotSettings;
        },
        staleTime: CACHE_TIME.STATIC,
        gcTime: CACHE_TIME.STATIC,
    });
};

export const useDeleteDoc = () => {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: async ({ collection, id }: { collection: string, id: string }) => {
            const tableMap: Record<string, string> = {
                'funnels': 'funnels',
                'salesFunnels': 'sales_funnels',
                'offerFunnels': 'offer_funnels',
                'adAccounts': 'ad_accounts',
                'monitoredPosts': 'monitored_posts',
                'orders': 'orders'
            };
            const table = tableMap[collection] || collection;
            const { error } = await supabase.from(table).delete().eq('id', id);
            if (error) throw error;
            return { collection, id };
        },
        onSuccess: (data) => {
            const queryMap: Record<string, string> = {
                'funnels': 'funnels',
                'salesFunnels': 'salesFunnels',
                'offerFunnels': 'offerFunnels',
                'adAccounts': 'adAccounts',
                'monitoredPosts': 'monitoredPosts',
                'orders': 'orders'
            };
            const key = queryMap[data.collection] || data.collection;
            queryClient.invalidateQueries({ queryKey: [key] });
            queryClient.invalidateQueries({ queryKey: ['dashboardStats'] });
        }
    });
};

export const useUpdateOrder = () => {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: async ({ id, updates }: { id: string; updates: Partial<Order> }) => {
            const snakeUpdates: any = {};
            Object.keys(updates).forEach(key => {
                const snakeKey = key.replace(/[A-Z]/g, letter => `_${letter.toLowerCase()}`);
                snakeUpdates[snakeKey] = (updates as any)[key];
            });

            const { error } = await supabase.from('orders').update(snakeUpdates).eq('id', id);
            if (error) throw error;
            return { id, updates };
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['orders'] });
            queryClient.invalidateQueries({ queryKey: ['dashboardStats'] });
        }
    });
};
