
import React, { useState, Suspense, useMemo, useEffect } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { useAuth, useDb } from './Auth';
import { useLanguage } from '../i18n/LanguageContext';
import { useNotification } from '../contexts/NotificationContext';
import { useConfirmationModal } from '../contexts/ConfirmationModalContext';
import {
    useDashboardStats, useFunnels, useSalesFunnels, useOfferFunnels,
    useOfferParticipants, useNotifications, useDeleteDoc
} from '../hooks/useSupabase';
import {
    DashboardIcon, UsersIcon, HomeIcon, SettingsIcon, LinkIcon, ShoppingCartIcon,
    GiftIcon, UsersGroupIcon, ChartBarIcon, MessageBotIcon, SmartReplyIcon,
    VideoCameraIcon, PlusIcon, CopyIcon, TrashIcon, ExcelIcon, BellIcon, CloseIcon, EyeIcon,
    SmartFunnelLogo, SparklesIcon, LeadsIcon, GlobeIcon, BoltIcon, EditIcon, UserCircleIcon, 
    ClockIcon, CheckCircleIcon, PlayIcon
} from './Icons';
import { DashboardView, UserRole, Funnel, SalesFunnel, OfferFunnel } from '../types';

// Lazy load components
const Settings = React.lazy(() => import('./Settings'));
const FunnelBuilder = React.lazy(() => import('./FunnelBuilder').then(m => ({ default: m.FunnelBuilder })));
const SalesFunnelBuilder = React.lazy(() => import('./SalesFunnelBuilder').then(m => ({ default: m.SalesFunnelBuilder })));
const OfferFunnelBuilder = React.lazy(() => import('./OfferFunnelBuilder').then(m => ({ default: m.OfferFunnelBuilder })));
const LeadManagement = React.lazy(() => import('./LeadManagement'));
const BulkMessaging = React.lazy(() => import('./BulkMessaging'));
const CustomerJourney = React.lazy(() => import('./CustomerJourney'));
const SmartReplyManagement = React.lazy(() => import('./SmartReplyManagement'));
const AdAccountManagement = React.lazy(() => import('./AdAccountManagement'));
const IntroVideo = React.lazy(() => import('./IntroVideo'));
const PageDesigner = React.lazy(() => import('./PageDesigner'));
const PersonalPageEditor = React.lazy(() => import('./PersonalPageEditor'));
const HomePageEditor = React.lazy(() => import('./HomePageEditor'));
const HomePageBotEditor = React.lazy(() => import('./HomePageBotEditor'));
const LoginPageCustomization = React.lazy(() => import('./LoginPageCustomization'));

// --- Professional 3D & White Glass UI Components ---

const StatCard: React.FC<{ title: string; value: string | number; icon: React.ReactNode; colorFrom: string; colorTo: string; subtext?: string }> = ({ title, value, icon, colorFrom, colorTo, subtext }) => (
    <div className="glass-card p-6 rounded-[24px] flex flex-col justify-between relative overflow-hidden group bg-white border border-white">
        <div className={`absolute -right-6 -top-6 w-32 h-32 rounded-full bg-gradient-to-br ${colorFrom} ${colorTo} opacity-[0.05] blur-2xl group-hover:opacity-[0.1] transition-opacity duration-500`}></div>
        
        <div className="flex justify-between items-start mb-4 relative z-10">
            <div>
                <p className="text-slate-400 text-xs font-bold uppercase tracking-wider mb-1.5">{title}</p>
                <h3 className="text-3xl font-black text-slate-800 tracking-tight">{value}</h3>
            </div>
            {/* 3D Icon Container */}
            <div className={`w-14 h-14 rounded-2xl bg-gradient-to-br ${colorFrom} ${colorTo} text-white shadow-lg flex items-center justify-center transform rotate-3 group-hover:rotate-6 group-hover:scale-110 transition-all duration-300 icon-3d-container`}>
                {icon}
            </div>
        </div>
        
        {subtext && (
            <div className="flex items-center gap-1.5 text-xs font-bold text-slate-500 mt-2">
                <span className={`w-2 h-2 rounded-full bg-gradient-to-br ${colorFrom} ${colorTo}`}></span>
                {subtext}
            </div>
        )}
    </div>
);

const QuickAction: React.FC<{ title: string; desc: string; icon: React.ReactNode; onClick: () => void; colorClass: string }> = ({ title, desc, icon, onClick, colorClass }) => (
    <button onClick={onClick} className="glass-card p-5 rounded-[24px] text-right flex flex-col h-full w-full group hover:border-indigo-100/50 bg-white">
        <div className={`w-14 h-14 rounded-2xl flex items-center justify-center mb-4 ${colorClass} text-white shadow-lg icon-3d-container group-hover:scale-110 transition-transform duration-300`}>
            {icon}
        </div>
        <h4 className="font-bold text-slate-900 text-lg mb-1 group-hover:text-indigo-600 transition-colors">{title}</h4>
        <p className="text-xs text-slate-500 font-medium leading-relaxed opacity-80">{desc}</p>
    </button>
);

const WelcomeBanner: React.FC<{ username: string }> = ({ username }) => {
    const time = new Date().getHours();
    let greeting = 'صباح الخير';
    if (time >= 12 && time < 17) greeting = 'مساء الخير';
    if (time >= 17) greeting = 'مساء النور';

    return (
        <div className="relative glass-panel rounded-[32px] p-8 mb-8 overflow-hidden border border-white shadow-sm bg-gradient-to-r from-indigo-50 via-white to-purple-50">
            <div className="absolute top-0 right-0 w-64 h-64 bg-indigo-200/20 rounded-full blur-3xl -mr-16 -mt-16"></div>
            <div className="absolute bottom-0 left-0 w-64 h-64 bg-purple-200/20 rounded-full blur-3xl -ml-16 -mb-16"></div>
            
            <div className="relative z-10 flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
                <div>
                    <h1 className="text-3xl md:text-4xl font-black mb-2 text-slate-900 tracking-tight">
                        {greeting}، <span className="bg-clip-text text-transparent bg-gradient-to-r from-indigo-600 to-purple-600">{username}</span> 👋
                    </h1>
                    <p className="text-slate-500 text-sm md:text-base font-medium">
                        إليك نظرة عامة على نشاطك اليوم. كل شيء يبدو ممتازاً!
                    </p>
                </div>
                <div className="bg-white/60 backdrop-blur-md border border-white px-4 py-2 rounded-2xl shadow-sm flex items-center gap-3">
                    <div className="relative">
                        <div className="bg-emerald-500 w-2.5 h-2.5 rounded-full"></div>
                        <div className="bg-emerald-500 w-2.5 h-2.5 rounded-full absolute top-0 left-0 animate-ping opacity-75"></div>
                    </div>
                    <span className="font-bold text-xs text-slate-700">النظام يعمل بكفاءة</span>
                </div>
            </div>
        </div>
    );
};

const ComponentLoader = () => (
    <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-indigo-600"></div>
    </div>
);

export const Dashboard: React.FC = () => {
    const { user, logout } = useAuth();
    const { t, dir } = useLanguage();
    const { showNotification } = useNotification();
    const { showConfirmation } = useConfirmationModal();
    const queryClient = useQueryClient();

    // State
    const [currentView, setCurrentView] = useState<DashboardView>('DASHBOARD');
    const [isSidebarOpen, setIsSidebarOpen] = useState(false);
    const [isRefreshing, setIsRefreshing] = useState(false);
    
    // Edit States
    const [editingFunnel, setEditingFunnel] = useState<Funnel | null>(null);
    const [editingSalesFunnel, setEditingSalesFunnel] = useState<SalesFunnel | null>(null);
    const [editingOfferFunnel, setEditingOfferFunnel] = useState<OfferFunnel | null>(null);

    // --- Optimized Data Fetching (Fetch ONLY what is needed for the current view) ---
    const { data: stats } = useDashboardStats({ enabled: currentView === 'DASHBOARD' }); 
    const { data: funnels = [] } = useFunnels({ enabled: currentView === 'FUNNELS' || currentView === 'FUNNEL_BUILDER' || currentView === 'CUSTOMER_JOURNEY' || currentView === 'BULK_MESSAGING' });
    const { data: salesFunnels = [] } = useSalesFunnels({ enabled: currentView === 'SALES_FUNNELS' || currentView === 'SALES_FUNNEL_BUILDER' || currentView === 'ORDERS' });
    const { data: offerFunnels = [] } = useOfferFunnels({ enabled: currentView === 'OFFER_FUNNELS' || currentView === 'OFFER_FUNNEL_BUILDER' || currentView === 'OFFER_PARTICIPANTS' });
    const { data: offerParticipants = [] } = useOfferParticipants(50, { enabled: currentView === 'OFFER_PARTICIPANTS' });
    
    const deleteMutation = useDeleteDoc();

    // Effect to clear memory when switching views
    useEffect(() => {
        // This is a manual trigger to ensure clean slate if needed, 
        // though react-query gcTime is handling the heavy lifting.
    }, [currentView]);

    const handleManualRefresh = async () => {
        setIsRefreshing(true);
        // Identify which query keys are relevant to the current view
        let keysToInvalidate: string[] = [];

        switch (currentView) {
            case 'DASHBOARD': keysToInvalidate = ['dashboardStats']; break;
            case 'FUNNELS': 
            case 'FUNNEL_BUILDER': keysToInvalidate = ['funnels']; break;
            case 'SALES_FUNNELS': 
            case 'SALES_FUNNEL_BUILDER': keysToInvalidate = ['salesFunnels']; break;
            case 'OFFER_FUNNELS': 
            case 'OFFER_FUNNEL_BUILDER': keysToInvalidate = ['offerFunnels', 'dashboardStats']; break;
            case 'ORDERS': keysToInvalidate = ['orders']; break;
            case 'LEADS':
            case 'CUSTOMER_JOURNEY': keysToInvalidate = ['leads', 'funnels']; break;
            case 'OFFER_PARTICIPANTS': keysToInvalidate = ['offerParticipants', 'offerFunnels']; break;
            case 'AD_ACCOUNTS': keysToInvalidate = ['adAccounts']; break;
            case 'SMART_REPLY': keysToInvalidate = ['monitoredPosts', 'integrationSettings']; break;
            case 'SETTINGS': keysToInvalidate = ['generalSettings']; break;
            // Add other cases as needed
            default: keysToInvalidate = []; // Refresh nothing specific, or refresh all
        }

        if (keysToInvalidate.length > 0) {
            await queryClient.invalidateQueries({ queryKey: keysToInvalidate });
            showNotification('تم تحديث البيانات بنجاح', 'success');
        } else {
            // If no specific key, maybe just reload the page or do nothing
            showNotification('الصفحة محدثة', 'info');
        }
        
        setTimeout(() => setIsRefreshing(false), 800);
    };

    const handleDelete = (collection: string, id: string) => {
        const message = collection === 'funnels' ? t('deleteFunnelConfirm') : t('deleteConfirm');
        showConfirmation(message, async () => {
            try {
                await deleteMutation.mutateAsync({ collection, id });
                showNotification(t('removeSuccess'), 'success');
            } catch (error) {
                showNotification(t('removeFailed'), 'error');
            }
        });
    };

    const copyToClipboard = (text: string) => {
        navigator.clipboard.writeText(text);
        showNotification(t('linkCopied'), 'success');
    };

    const menuItems = [
        { id: 'DASHBOARD', label: t('dashboard'), icon: DashboardIcon },
        
        { section: t('funnels') },
        { id: 'FUNNELS', label: t('funnels'), icon: SparklesIcon },
        { id: 'SALES_FUNNELS', label: t('salesFunnels'), icon: ShoppingCartIcon },
        { id: 'OFFER_FUNNELS', label: 'العروض', icon: GiftIcon },
        
        { section: 'إدارة البيانات' },
        { id: 'ORDERS', label: t('orders'), icon: ShoppingCartIcon }, 
        { id: 'CUSTOMER_JOURNEY', label: t('customerJourney'), icon: UsersIcon },
        { id: 'OFFER_PARTICIPANTS', label: 'المشاركين في العروض', icon: UsersGroupIcon },
        
        { section: 'الأتمتة والتسويق' },
        { id: 'BULK_MESSAGING', label: t('bulkMessaging'), icon: MessageBotIcon },
        { id: 'SMART_REPLY', label: t('smartReply'), icon: SmartReplyIcon },
        { id: 'AD_ACCOUNTS', label: t('adAccounts'), icon: ChartBarIcon },
        
        { section: 'تخصيص الموقع' },
        { id: 'PAGE_DESIGN', label: t('landingPageDesigner'), icon: EditIcon },
        { id: 'PERSONAL_PAGE', label: t('personalPageEditorTitle'), icon: UserCircleIcon },
        { id: 'INTRO_VIDEO', label: t('introVideo'), icon: VideoCameraIcon },
        
        ...(user?.role === UserRole.SUPER_ADMIN ? [
            { section: 'إعدادات الأدمن' },
            { id: 'HOME_SETTINGS', label: 'محرر الرئيسية', icon: HomeIcon },
            { id: 'HOME_BOT_SETTINGS', label: 'بوت الرئيسية', icon: MessageBotIcon },
            { id: 'LOGIN_SETTINGS', label: t('loginPageSettingsMenu'), icon: SettingsIcon },
            { id: 'USERS', label: t('users'), icon: UsersGroupIcon },
        ] : []),
        
        { section: 'عام' },
        { id: 'SETTINGS', label: t('settings'), icon: SettingsIcon },
    ];

    const OfferParticipantsList: React.FC<{ offerFunnels: any[], participants: any[] }> = ({ offerFunnels, participants }) => {
        const getFunnelName = (id: string) => offerFunnels.find(f => f.id === id)?.name || 'Unknown';

        const handleExport = async () => {
            try {
                const XLSX = await import('xlsx');
                const data = participants.map(p => ({
                    'الاسم': p.participantName, 'رقم العضوية': p.membershipNumber, 'العرض': getFunnelName(p.offerFunnelId),
                    'التاريخ': new Date(p.createdAt).toLocaleDateString()
                }));
                const ws = XLSX.utils.json_to_sheet(data); 
                const wb = XLSX.utils.book_new();
                XLSX.utils.book_append_sheet(wb, ws, "Participants"); 
                XLSX.writeFile(wb, "participants.xlsx");
            } catch (error) {
                console.error("Failed to load Excel library", error);
                showNotification("فشل تحميل مكتبة التصدير", "error");
            }
        };

        return (
            <div className="space-y-6 animate-fade-in-up">
                <div className="flex justify-between items-center glass-panel p-6 rounded-[24px]">
                    <h2 className="text-2xl font-bold text-slate-900">المشاركين في العروض</h2>
                    <button onClick={handleExport} className="flex items-center gap-2 bg-emerald-600 text-white px-5 py-2.5 rounded-xl hover:bg-emerald-700 shadow-lg font-bold text-sm transition-transform hover:-translate-y-0.5">
                        <ExcelIcon className="w-5 h-5" /> تصدير Excel
                    </button>
                </div>
                <div className="glass-panel rounded-[24px] overflow-hidden shadow-sm bg-white">
                    <table className="w-full text-right">
                        <thead className="bg-slate-50 text-slate-700 font-bold border-b border-slate-100">
                            <tr><th className="p-5">الاسم</th><th className="p-5">العضوية</th><th className="p-5">العرض</th><th className="p-5">الإثبات</th><th className="p-5">التاريخ</th></tr>
                        </thead>
                        <tbody className="divide-y divide-slate-50">
                            {participants.map(p => (
                                <tr key={p.id} className="hover:bg-indigo-50/30 transition-colors">
                                    <td className="p-5 font-bold text-slate-800">{p.participantName}</td>
                                    <td className="p-5 font-mono text-slate-600">{p.membershipNumber}</td>
                                    <td className="p-5 text-slate-600">{getFunnelName(p.offerFunnelId)}</td>
                                    <td className="p-5">{p.receiptImageId ? <a href={p.receiptImageId} target="_blank" className="text-indigo-600 hover:underline flex items-center gap-1 font-medium"><EyeIcon className="w-4 h-4"/> عرض</a> : <span className="text-slate-400">لا يوجد</span>}</td>
                                    <td className="p-5 text-slate-500 text-sm">{new Date(p.createdAt).toLocaleDateString()}</td>
                                </tr>
                            ))}
                            {participants.length === 0 && <tr><td colSpan={5} className="p-10 text-center text-slate-400">لا يوجد مشاركين حتى الآن</td></tr>}
                        </tbody>
                    </table>
                </div>
            </div>
        )
    };

    const renderContent = () => {
        // Each case is wrapped in Suspense to ensure fallback loading UI shows immediately 
        // while the fresh data is being fetched by the hook (due to queryClient config)
        switch (currentView) {
            case 'DASHBOARD':
                return (
                    <div className="space-y-8 animate-fade-in-up pb-10">
                        <WelcomeBanner username={user?.username || 'المستخدم'} />

                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                            <StatCard 
                                title={t('totalLeads')} 
                                value={stats?.totalLeads || 0} 
                                icon={<UsersIcon className="w-7 h-7" />} 
                                colorFrom="from-blue-500" colorTo="to-indigo-600"
                                subtext="المجموع الكلي"
                            />
                            <StatCard 
                                title={t('totalOrders')} 
                                value={stats?.totalOrders || 0} 
                                icon={<ShoppingCartIcon className="w-7 h-7" />} 
                                colorFrom="from-emerald-500" colorTo="to-teal-600"
                                subtext="الطلبات الناجحة"
                            />
                            <StatCard 
                                title={t('totalSales')} 
                                value={`${(stats?.totalSalesValue || 0).toLocaleString()} ${t('currency')}`} 
                                icon={<ChartBarIcon className="w-7 h-7" />} 
                                colorFrom="from-amber-500" colorTo="to-orange-600"
                                subtext="الإيرادات"
                            />
                            <StatCard 
                                title="المشاركين" 
                                value={stats?.totalOfferParticipants || 0} 
                                icon={<GiftIcon className="w-7 h-7" />} 
                                colorFrom="from-purple-500" colorTo="to-pink-600" 
                                subtext="في العروض"
                            />
                        </div>

                        <div className="space-y-4">
                            <h3 className="text-xl font-bold text-slate-800 flex items-center gap-2 px-1">
                                <BoltIcon className="w-6 h-6 text-amber-500"/>
                                إجراءات سريعة
                            </h3>
                            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                                <QuickAction 
                                    title={t('createFunnel')} 
                                    desc="بناء مسار جديد" 
                                    icon={<SparklesIcon className="w-6 h-6" />} 
                                    onClick={() => { setEditingFunnel(null); setCurrentView('FUNNEL_BUILDER'); }}
                                    colorClass="bg-gradient-to-br from-indigo-500 to-purple-600"
                                />
                                <QuickAction 
                                    title={t('createSalesFunnel')} 
                                    desc="بيع منتج" 
                                    icon={<ShoppingCartIcon className="w-6 h-6" />} 
                                    onClick={() => { setEditingSalesFunnel(null); setCurrentView('SALES_FUNNEL_BUILDER'); }}
                                    colorClass="bg-gradient-to-br from-emerald-500 to-teal-600"
                                />
                                <QuickAction 
                                    title="عرض جديد" 
                                    desc="مسابقة أو هدية" 
                                    icon={<GiftIcon className="w-6 h-6" />} 
                                    onClick={() => { setEditingOfferFunnel(null); setCurrentView('OFFER_FUNNEL_BUILDER'); }}
                                    colorClass="bg-gradient-to-br from-amber-500 to-orange-600"
                                />
                                <QuickAction 
                                    title={t('settings')} 
                                    desc="تعديل الحساب" 
                                    icon={<SettingsIcon className="w-6 h-6" />} 
                                    onClick={() => setCurrentView('SETTINGS')}
                                    colorClass="bg-gradient-to-br from-slate-600 to-slate-800"
                                />
                            </div>
                        </div>
                    </div>
                );
            case 'FUNNELS':
                return (
                    <div className="space-y-6 animate-fade-in-up">
                        <div className="flex justify-between items-center glass-panel p-4 rounded-[24px] bg-white">
                            <h2 className="text-2xl font-bold text-slate-900">{t('funnels')}</h2>
                            <button onClick={() => { setEditingFunnel(null); setCurrentView('FUNNEL_BUILDER'); }} className="bg-indigo-600 text-white px-5 py-2.5 rounded-xl font-bold flex items-center gap-2 hover:bg-indigo-700 transition shadow-lg shadow-indigo-200 transform hover:-translate-y-0.5">
                                <PlusIcon className="w-5 h-5" /> {t('createFunnel')}
                            </button>
                        </div>
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                            {funnels.map(funnel => (
                                <div key={funnel.id} className="glass-card p-6 rounded-[24px] group bg-white">
                                    <h3 className="font-bold text-lg mb-2 text-slate-800">{funnel.name}</h3>
                                    <p className="text-sm text-slate-500 mb-4 font-medium">{t('visits')}: <span className="text-indigo-600">{funnel.visits || 0}</span></p>
                                    <div className="flex gap-2 text-sm mt-4 opacity-80 group-hover:opacity-100 transition-opacity">
                                        <button onClick={() => copyToClipboard(`${window.location.origin}/#/t/${user?.username}/${funnel.slug}`)} className="flex-1 py-2 border border-slate-200 rounded-xl text-slate-600 hover:bg-slate-50 hover:border-slate-300 font-bold flex justify-center items-center gap-1 transition-colors"><CopyIcon className="w-4 h-4"/> {t('copyLink')}</button>
                                        <button onClick={() => { setEditingFunnel(funnel); setCurrentView('FUNNEL_BUILDER'); }} className="flex-1 py-2 bg-indigo-50 text-indigo-600 rounded-xl hover:bg-indigo-100 font-bold flex justify-center items-center gap-1 transition-colors"><EditIcon className="w-4 h-4"/> {t('edit')}</button>
                                        <button onClick={() => handleDelete('funnels', funnel.id)} className="p-2.5 bg-red-50 text-red-600 rounded-xl hover:bg-red-100 transition-colors"><TrashIcon className="w-4 h-4"/></button>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>
                );
            case 'FUNNEL_BUILDER':
                return <Suspense fallback={<ComponentLoader />}><div className="glass-panel p-6 rounded-[32px] bg-white"><FunnelBuilder existingFunnel={editingFunnel} onSave={() => setCurrentView('FUNNELS')} /></div></Suspense>;
            case 'SALES_FUNNELS':
                return (
                    <div className="space-y-6 animate-fade-in-up">
                        <div className="flex justify-between items-center glass-panel p-4 rounded-[24px] bg-white">
                            <h2 className="text-2xl font-bold text-slate-900">{t('salesFunnels')}</h2>
                            <button onClick={() => { setEditingSalesFunnel(null); setCurrentView('SALES_FUNNEL_BUILDER'); }} className="bg-indigo-600 text-white px-5 py-2.5 rounded-xl font-bold flex items-center gap-2 hover:bg-indigo-700 transition shadow-lg shadow-indigo-200 transform hover:-translate-y-0.5">
                                <PlusIcon className="w-5 h-5" /> {t('createSalesFunnel')}
                            </button>
                        </div>
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                            {salesFunnels.map(funnel => (
                                <div key={funnel.id} className="glass-card p-6 rounded-[24px] group bg-white">
                                    <h3 className="font-bold text-lg mb-1 text-slate-800">{funnel.name}</h3>
                                    <p className="text-xs text-slate-500 mb-3">{funnel.productName}</p>
                                    <div className="flex gap-2 text-sm mt-4 opacity-80 group-hover:opacity-100 transition-opacity">
                                        <button onClick={() => copyToClipboard(`${window.location.origin}/#/s/${user?.username}/${funnel.slug}`)} className="flex-1 py-2 border border-slate-200 rounded-xl text-slate-600 hover:bg-slate-50 font-bold flex justify-center items-center gap-1 transition-colors"><CopyIcon className="w-4 h-4"/> {t('copyLink')}</button>
                                        <button onClick={() => { setEditingSalesFunnel(funnel); setCurrentView('SALES_FUNNEL_BUILDER'); }} className="flex-1 py-2 bg-indigo-50 text-indigo-600 rounded-xl hover:bg-indigo-100 font-bold flex justify-center items-center gap-1 transition-colors"><EditIcon className="w-4 h-4"/> {t('edit')}</button>
                                        <button onClick={() => handleDelete('salesFunnels', funnel.id)} className="p-2.5 bg-red-50 text-red-600 rounded-xl hover:bg-red-100"><TrashIcon className="w-4 h-4"/></button>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>
                );
            case 'SALES_FUNNEL_BUILDER':
                return <Suspense fallback={<ComponentLoader />}><div className="glass-panel p-6 rounded-[32px] bg-white"><SalesFunnelBuilder existingFunnel={editingSalesFunnel} onSave={() => setCurrentView('SALES_FUNNELS')} /></div></Suspense>;
            case 'OFFER_FUNNELS':
                return (
                    <div className="space-y-6 animate-fade-in-up">
                        <div className="flex justify-between items-center glass-panel p-4 rounded-[24px] bg-white">
                            <h2 className="text-2xl font-bold text-slate-900">العروض الخاصة</h2>
                            <button onClick={() => { setEditingOfferFunnel(null); setCurrentView('OFFER_FUNNEL_BUILDER'); }} className="bg-indigo-600 text-white px-5 py-2.5 rounded-xl font-bold flex items-center gap-2 hover:bg-indigo-700 transition shadow-lg shadow-indigo-200 transform hover:-translate-y-0.5">
                                <PlusIcon className="w-5 h-5" /> إنشاء عرض
                            </button>
                        </div>
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                            {offerFunnels.length > 0 ? (
                                offerFunnels.map(funnel => {
                                    const visits = funnel.visits || 0;
                                    const participants = funnel.participantCount || 0;
                                    const conversionRate = visits > 0 ? ((participants / visits) * 100).toFixed(1) : '0.0';

                                    return (
                                        <div key={funnel.id} className="glass-card p-6 rounded-[24px] flex flex-col justify-between group bg-white">
                                            <div>
                                                <h3 className="font-bold text-lg mb-4 text-slate-800 truncate" title={funnel.name}>{funnel.name}</h3>
                                                
                                                <div className="grid grid-cols-3 gap-2 mb-6">
                                                    <div className="bg-indigo-50 rounded-xl p-3 text-center border border-indigo-100">
                                                        <span className="block text-[10px] text-indigo-400 font-bold mb-1 uppercase tracking-wider">الزيارات</span>
                                                        <span className="block text-xl font-black text-indigo-700">{visits}</span>
                                                    </div>
                                                    <div className="bg-emerald-50 rounded-xl p-3 text-center border border-emerald-100">
                                                        <span className="block text-[10px] text-emerald-400 font-bold mb-1 uppercase tracking-wider">المسجلين</span>
                                                        <span className="block text-xl font-black text-emerald-700">{participants}</span>
                                                    </div>
                                                    <div className="bg-amber-50 rounded-xl p-3 text-center border border-amber-100">
                                                        <span className="block text-[10px] text-amber-400 font-bold mb-1 uppercase tracking-wider">النسبة</span>
                                                        <span className="block text-xl font-black text-amber-700">{conversionRate}%</span>
                                                    </div>
                                                </div>
                                            </div>
                                            
                                            <div className="flex gap-2 text-sm mt-auto opacity-80 group-hover:opacity-100 transition-opacity">
                                                <button onClick={() => copyToClipboard(`${window.location.origin}/#/o/${user?.username}/${funnel.slug}`)} className="flex-1 py-2.5 border border-slate-200 rounded-xl text-slate-600 hover:bg-slate-50 font-bold flex justify-center items-center gap-2 transition-colors">
                                                    <CopyIcon className="w-4 h-4"/> <span className="hidden sm:inline">{t('copyLink')}</span>
                                                </button>
                                                <button onClick={() => { setEditingOfferFunnel(funnel); setCurrentView('OFFER_FUNNEL_BUILDER'); }} className="p-2.5 bg-indigo-50 text-indigo-600 rounded-xl hover:bg-indigo-100 transition-colors">
                                                    <EditIcon className="w-5 h-5"/>
                                                </button>
                                                <button onClick={() => handleDelete('offerFunnels', funnel.id)} className="p-2.5 bg-red-50 text-red-600 rounded-xl hover:bg-red-100 transition-colors">
                                                    <TrashIcon className="w-5 h-5"/>
                                                </button>
                                            </div>
                                        </div>
                                    );
                                })
                            ) : (
                                <div className="col-span-full py-16 text-center glass-panel rounded-[24px] border-2 border-dashed border-gray-300 bg-white">
                                    <div className="w-16 h-16 bg-slate-50 rounded-full flex items-center justify-center mx-auto mb-4 border border-slate-200">
                                        <GiftIcon className="w-8 h-8 text-gray-400" />
                                    </div>
                                    <h3 className="text-lg font-bold text-gray-700">لا توجد عروض حالياً</h3>
                                    <p className="text-gray-500 text-sm mt-1 mb-4">أنشئ عرضاً جديداً لزيادة تفاعل عملائك</p>
                                    <button onClick={() => { setEditingOfferFunnel(null); setCurrentView('OFFER_FUNNEL_BUILDER'); }} className="bg-indigo-600 text-white px-5 py-2.5 rounded-lg font-bold hover:bg-indigo-700 transition">
                                        إنشاء عرض جديد
                                    </button>
                                </div>
                            )}
                        </div>
                    </div>
                );
            case 'OFFER_FUNNEL_BUILDER':
                return <Suspense fallback={<ComponentLoader />}><div className="glass-panel p-6 rounded-[32px] bg-white"><OfferFunnelBuilder existingFunnel={editingOfferFunnel} onSave={() => setCurrentView('OFFER_FUNNELS')} /></div></Suspense>;
            case 'OFFER_PARTICIPANTS':
                return <OfferParticipantsList offerFunnels={offerFunnels} participants={offerParticipants} />;
            case 'ORDERS':
                return <Suspense fallback={<ComponentLoader />}><div className="glass-panel p-6 rounded-[32px] bg-white"><LeadManagement /></div></Suspense>;
            case 'CUSTOMER_JOURNEY':
            case 'LEADS': 
                return <Suspense fallback={<ComponentLoader />}><CustomerJourney /></Suspense>;
            case 'BULK_MESSAGING':
                return <Suspense fallback={<ComponentLoader />}><div className="glass-panel p-6 rounded-[32px] bg-white"><BulkMessaging /></div></Suspense>;
            case 'SMART_REPLY':
                return <Suspense fallback={<ComponentLoader />}><div className="glass-panel p-6 rounded-[32px] bg-white"><SmartReplyManagement /></div></Suspense>;
            case 'AD_ACCOUNTS':
                return <Suspense fallback={<ComponentLoader />}><div className="glass-panel p-6 rounded-[32px] bg-white"><AdAccountManagement /></div></Suspense>;
            case 'INTRO_VIDEO':
                return <Suspense fallback={<ComponentLoader />}><div className="glass-panel p-6 rounded-[32px] bg-white"><IntroVideo /></div></Suspense>;
            case 'PAGE_DESIGN':
                return <Suspense fallback={<ComponentLoader />}><div className="glass-panel p-6 rounded-[32px] overflow-hidden bg-white"><PageDesigner /></div></Suspense>;
            case 'PERSONAL_PAGE':
                return <Suspense fallback={<ComponentLoader />}><div className="glass-panel p-6 rounded-[32px] overflow-hidden bg-white"><PersonalPageEditor /></div></Suspense>;
            case 'HOME_SETTINGS':
                return <Suspense fallback={<ComponentLoader />}><div className="glass-panel p-6 rounded-[32px] bg-white"><HomePageEditor /></div></Suspense>;
            case 'HOME_BOT_SETTINGS':
                return <Suspense fallback={<ComponentLoader />}><div className="glass-panel p-6 rounded-[32px] bg-white"><HomePageBotEditor /></div></Suspense>;
            case 'LOGIN_SETTINGS':
                return <Suspense fallback={<ComponentLoader />}><div className="glass-panel p-6 rounded-[32px] bg-white"><LoginPageCustomization /></div></Suspense>;
            case 'SETTINGS':
                return <Suspense fallback={<ComponentLoader />}><div className="glass-panel p-6 rounded-[32px] bg-white"><Settings /></div></Suspense>;
            case 'USERS':
                return <div className="glass-panel p-10 rounded-[32px] text-center text-slate-500 bg-white">Users Management (Not Implemented in this demo)</div>;
            default:
                return <div className="glass-panel p-10 rounded-[32px] text-center text-slate-500 bg-white">404 View Not Found</div>;
        }
    };

    return (
        <div className="flex h-screen overflow-hidden font-sans" dir={dir}>
            <aside className={`fixed inset-y-0 z-40 w-72 glass-sidebar shadow-2xl transform transition-transform duration-300 ease-in-out lg:static lg:transform-none flex flex-col ${isSidebarOpen ? 'translate-x-0' : (dir === 'rtl' ? 'translate-x-full' : '-translate-x-full')}`}>
                <div className="h-24 flex items-center justify-center border-b border-gray-100">
                    <div className="flex items-center gap-3">
                        <div className="bg-indigo-600 p-2.5 rounded-2xl shadow-lg shadow-indigo-200">
                            <SmartFunnelLogo className="w-8 h-8 text-white" />
                        </div>
                        <span className="text-xl font-black bg-clip-text text-transparent bg-gradient-to-r from-indigo-700 to-purple-700">Smart AI</span>
                    </div>
                    <button onClick={() => setIsSidebarOpen(false)} className="lg:hidden absolute top-8 rtl:left-6 ltr:right-6 text-slate-400 hover:text-slate-800">
                        <CloseIcon className="w-6 h-6" />
                    </button>
                </div>

                <nav className="flex-1 overflow-y-auto p-4 space-y-1 custom-scrollbar">
                    {menuItems.map((item, index) => (
                        item.section ? (
                            <div key={index} className="pt-6 pb-2 px-4 text-[11px] font-bold text-slate-400 uppercase tracking-wider">
                                {item.section}
                            </div>
                        ) : (
                            <button
                                key={item.id}
                                onClick={() => { setCurrentView(item.id as DashboardView); setIsSidebarOpen(false); }}
                                className={`w-full flex items-center gap-3 px-4 py-3.5 rounded-xl text-sm font-bold transition-all duration-200 group relative overflow-hidden ${
                                    currentView === item.id 
                                        ? 'bg-gradient-to-r from-indigo-600 to-indigo-700 text-white shadow-lg shadow-indigo-200' 
                                        : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                                }`}
                            >
                                <item.icon className={`w-5 h-5 transition-colors ${currentView === item.id ? 'text-white' : 'text-slate-400 group-hover:text-slate-600'}`} />
                                {item.label}
                            </button>
                        )
                    ))}
                </nav>

                <div className="p-4 border-t border-gray-100 bg-gray-50/50">
                    <div className="flex items-center gap-3 mb-4 px-2">
                        <div className="w-10 h-10 rounded-full bg-gradient-to-tr from-indigo-500 to-purple-500 flex items-center justify-center text-white font-bold shadow-md ring-2 ring-white">
                            {user?.username.charAt(0).toUpperCase()}
                        </div>
                        <div className="overflow-hidden">
                            <p className="text-sm font-bold text-slate-900 truncate">{user?.username}</p>
                            <p className="text-xs text-slate-500 truncate">{user?.email || 'No Email'}</p>
                        </div>
                    </div>
                    <button onClick={logout} className="w-full py-2.5 rounded-xl border border-gray-200 bg-white text-slate-600 font-bold hover:bg-red-50 hover:text-red-600 hover:border-red-100 transition-all text-sm shadow-sm">
                        {t('logout')}
                    </button>
                </div>
            </aside>

            {isSidebarOpen && (
                <div onClick={() => setIsSidebarOpen(false)} className="fixed inset-0 z-30 bg-slate-900/30 backdrop-blur-sm lg:hidden transition-opacity"></div>
            )}

            <main className="flex-1 flex flex-col min-w-0 overflow-hidden relative">
                <header className="h-20 glass-panel border-b border-gray-100 flex items-center justify-between px-4 lg:px-8 shadow-sm z-20 sticky top-0 m-4 rounded-[24px] bg-white/80">
                    <div className="flex items-center gap-4">
                        <button onClick={() => setIsSidebarOpen(true)} className="lg:hidden p-2 text-slate-500 hover:bg-slate-100 rounded-lg transition-colors">
                            <DashboardIcon className="w-6 h-6" />
                        </button>
                        <h2 className="text-xl font-bold text-slate-800 hidden sm:block">
                            {menuItems.find(i => i.id === currentView)?.label || t('dashboard')}
                        </h2>
                    </div>

                    <div className="flex items-center gap-3 sm:gap-6">
                        {/* Manual Refresh Button */}
                        <button 
                            onClick={handleManualRefresh} 
                            disabled={isRefreshing}
                            className="flex items-center gap-2 bg-indigo-50 text-indigo-600 px-4 py-2 rounded-xl font-bold text-xs hover:bg-indigo-100 transition shadow-sm border border-indigo-100"
                            title="تحديث البيانات"
                        >
                            <ClockIcon className={`w-4 h-4 ${isRefreshing ? 'animate-spin' : ''}`} />
                            <span className="hidden sm:inline">تحديث الصفحة</span>
                        </button>

                        <div className="flex items-center gap-3 bg-slate-50 px-3 py-1.5 rounded-full border border-slate-100">
                            <span className="text-sm font-bold text-slate-700 hidden sm:block">{user?.username}</span>
                            <div className="w-8 h-8 rounded-full bg-indigo-100 flex items-center justify-center text-indigo-700 font-bold text-xs">
                                {user?.username.substring(0, 2).toUpperCase()}
                            </div>
                        </div>
                    </div>
                </header>

                <div className="flex-1 overflow-y-auto p-4 lg:p-8 custom-scrollbar">
                    <div className="max-w-7xl mx-auto">
                        <Suspense fallback={<ComponentLoader />}>
                            {renderContent()}
                        </Suspense>
                    </div>
                </div>
            </main>
        </div>
    );
};
