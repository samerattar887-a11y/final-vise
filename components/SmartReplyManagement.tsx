
import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { useDb, useAuth } from './Auth';
import { useIntegrationSettings, useMonitoredPosts } from '../hooks/useSupabase';
import { MonitoredPost, KeywordReply, CommentLog, FacebookPageSetting, IntegrationSettings } from '../types';
import { 
    PlusIcon, TrashIcon, FacebookIcon, InstagramIcon, TikTokIcon, 
    CloseIcon, ChevronLeftIcon, SmartReplyIcon, ChatIcon, 
    SparklesIcon, UsersIcon, TargetIcon, TrendingUpIcon, BoltIcon 
} from './Icons';
import { useLanguage } from '../i18n/LanguageContext';
import { useNotification } from '../contexts/NotificationContext';
import { useConfirmationModal } from '../contexts/ConfirmationModalContext';

// --- TYPES ---
interface FacebookPost {
    id: string;
    message?: string;
    created_time: string;
}
interface InstagramMedia {
    id:string;
    caption?: string;
    media_type: 'IMAGE' | 'VIDEO' | 'CAROUSEEL_ALBUM';
    timestamp: string;
}

// --- ICONS SPECIFIC TO THIS MODULE ---
const CommentIcon = ({ className = "w-6 h-6" }) => (
    <svg xmlns="http://www.w3.org/2000/svg" className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 8h10M7 12h4m1 8l-4-4H5a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v8a2 2 0 01-2 2h-3l-4 4z" />
    </svg>
);

const StoryIcon = ({ className = "w-6 h-6" }) => (
    <svg xmlns="http://www.w3.org/2000/svg" className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
    </svg>
);

const DmIcon = ({ className = "w-6 h-6" }) => (
    <svg xmlns="http://www.w3.org/2000/svg" className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 10h.01M12 10h.01M16 10h.01M9 16H5a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v8a2 2 0 01-2 2h-5l-5 5v-5z" />
    </svg>
);

// --- SHARED SUB-COMPONENTS ---
const KeywordReplyManager: React.FC<{ post: MonitoredPost; onUpdate: (updatedPost: MonitoredPost) => void; }> = ({ post, onUpdate }) => {
    const { t } = useLanguage();
    const [newKeywords, setNewKeywords] = useState('');
    const [newReply, setNewReply] = useState('');

    const replies = post.keywordReplies || [];

    const handleAddKeywordReply = () => {
        if (!newKeywords.trim() || !newReply.trim()) return;
        const newKeywordReply: KeywordReply = {
            id: `kr_${Date.now()}`,
            keywords: newKeywords.split(',').map(k => k.trim()).filter(Boolean),
            replyText: newReply,
        };
        onUpdate({ ...post, keywordReplies: [...replies, newKeywordReply] });
        setNewKeywords('');
        setNewReply('');
    };
    
    const handleDeleteKeywordReply = (id: string) => {
        onUpdate({ ...post, keywordReplies: replies.filter(kr => kr.id !== id) });
    };

    return (
        <div className="space-y-4">
            <h4 className="font-semibold text-gray-800 flex items-center gap-2">
                <TargetIcon className="w-5 h-5 text-indigo-600" />
                {t('customReplies')}
            </h4>
            <div className="space-y-3 border border-gray-200 p-4 rounded-xl bg-gray-50/50">
                <div>
                    <label className="text-xs font-semibold text-gray-500 uppercase mb-1 block">{t('keywordsPlaceholder')}</label>
                    <input
                        type="text"
                        placeholder="مثال: سعر، تفاصيل، حجز"
                        value={newKeywords}
                        onChange={(e) => setNewKeywords(e.target.value)}
                        className="w-full p-3 border border-gray-300 rounded-lg bg-white text-black focus:ring-2 focus:ring-indigo-500 focus:border-transparent outline-none transition"
                    />
                </div>
                <div>
                    <label className="text-xs font-semibold text-gray-500 uppercase mb-1 block">{t('customReplyPlaceholder')}</label>
                    <textarea
                        placeholder="اكتب الرد الذي سيتم إرساله عند تطابق الكلمات..."
                        value={newReply}
                        onChange={(e) => setNewReply(e.target.value)}
                        className="w-full p-3 border border-gray-300 rounded-lg bg-white text-black focus:ring-2 focus:ring-indigo-500 focus:border-transparent outline-none transition"
                        rows={2}
                    />
                </div>
                <button onClick={handleAddKeywordReply} className="w-full py-2 bg-gray-800 text-white rounded-lg hover:bg-gray-900 transition shadow-sm font-medium flex items-center justify-center gap-2">
                    <PlusIcon className="w-4 h-4" /> {t('addCustomReply')}
                </button>
            </div>
            <div className="space-y-3 max-h-60 overflow-y-auto pr-1">
                {replies.map(kr => (
                    <div key={kr.id} className="p-4 bg-white rounded-xl border border-gray-100 shadow-sm flex justify-between items-start group hover:border-indigo-200 transition">
                        <div>
                            <div className="flex flex-wrap gap-2 mb-2">
                                {kr.keywords.map((k, i) => (
                                    <span key={i} className="px-2 py-1 text-xs font-bold text-indigo-700 bg-indigo-50 rounded-md border border-indigo-100">
                                        {k}
                                    </span>
                                ))}
                            </div>
                            <p className="text-gray-700 text-sm leading-relaxed">{kr.replyText}</p>
                        </div>
                        <button onClick={() => handleDeleteKeywordReply(kr.id)} className="text-gray-400 hover:text-red-500 p-1 opacity-0 group-hover:opacity-100 transition">
                            <TrashIcon className="w-4 h-4" />
                        </button>
                    </div>
                ))}
            </div>
        </div>
    );
};


const MonitoredPostManager: React.FC<{ post: MonitoredPost; onSave: (post: MonitoredPost) => void; onClose: () => void; }> = ({ post, onSave, onClose }) => {
    const [editedPost, setEditedPost] = useState<MonitoredPost>(post);
    const { t } = useLanguage();
    const { showConfirmation } = useConfirmationModal();
    
    useEffect(() => {
        setEditedPost(post);
    }, [post]);

    const handleSave = () => {
        showConfirmation(t('confirmSave'), () => {
            onSave(editedPost);
        });
    };

    const getPostUrl = (p: MonitoredPost) => {
        switch(p.platform) {
            case 'facebook':
                return `https://facebook.com/${p.postId}`;
            case 'instagram':
                const shortcode = p.postId.split('_')[0]; // Heuristic
                return `https://www.instagram.com/p/${shortcode}/`;
            case 'tiktok':
                return `https://www.tiktok.com/@${p.pageName}/video/${p.postId}`;
            default:
                return '#';
        }
    };

    return (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4 animate-fade-in-up">
            <div className="bg-white rounded-2xl w-full max-w-5xl h-[90vh] shadow-2xl text-black flex flex-col overflow-hidden border border-gray-200">
                <header className="p-5 border-b border-gray-100 flex justify-between items-center bg-white">
                    <div>
                        <h3 className="text-xl font-bold text-gray-900">{t('managePost')}</h3>
                        <p className="text-sm text-gray-500">تكوين الردود التلقائية لهذا المنشور</p>
                    </div>
                    <button onClick={onClose} className="p-2 hover:bg-gray-100 rounded-full transition"><CloseIcon className="w-6 h-6 text-gray-500" /></button>
                </header>
                <main className="flex-1 p-6 overflow-y-auto bg-gray-50/50">
                    <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 h-full">
                        {/* Left Column: Post Preview */}
                        <div className="lg:col-span-1 space-y-6">
                            <div className="bg-white p-5 rounded-2xl shadow-sm border border-gray-200">
                                <div className="flex items-center mb-4">
                                    <div className={`p-2.5 rounded-full ${post.platform === 'instagram' ? 'bg-gradient-to-tr from-yellow-400 via-red-500 to-purple-500 text-white' : 'bg-blue-600 text-white'}`}>
                                        {post.platform === 'facebook' ? <FacebookIcon className="w-5 h-5" /> : <InstagramIcon className="w-5 h-5" />}
                                    </div>
                                    <div className="ltr:ml-3 rtl:mr-3">
                                        <p className="font-bold text-gray-900 text-sm">{post.pageName}</p>
                                        <p className="text-xs text-gray-500">Post ID: {post.postId}</p>
                                    </div>
                                </div>
                                <div className="bg-gray-100 rounded-xl p-4 mb-4 min-h-[100px] flex items-center justify-center text-gray-400 text-sm border border-dashed border-gray-300">
                                    {/* Placeholder for post image if available in future */}
                                    <span>No Image Preview</span>
                                </div>
                                <p className="text-gray-800 text-sm leading-relaxed mb-4 line-clamp-4">
                                    {post.postMessage || 'لا يوجد نص لهذا المنشور.'}
                                </p>
                                <a 
                                    href={getPostUrl(editedPost)}
                                    target="_blank" 
                                    rel="noopener noreferrer"
                                    className="w-full block text-center py-2 rounded-lg border border-gray-300 text-gray-600 text-sm font-medium hover:bg-gray-50 transition"
                                >
                                    {t('viewOriginalPost')}
                                </a>
                            </div>
                            
                            <div className="bg-white p-5 rounded-2xl shadow-sm border border-gray-200">
                                <label className="flex items-center justify-between cursor-pointer mb-2">
                                    <span className="text-base font-bold text-gray-900">{t('autoReplyEnabled')}</span>
                                    <div className="relative">
                                        <input type="checkbox" className="sr-only peer" checked={editedPost.isEnabled} onChange={e => setEditedPost(p => ({ ...p, isEnabled: e.target.checked }))} />
                                        <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-indigo-300 rounded-full peer peer-checked:after:translate-x-full rtl:peer-checked:after:-translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:start-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-indigo-600"></div>
                                    </div>
                                </label>
                                <p className="text-xs text-gray-500 leading-relaxed">
                                    عند التفعيل، سيقوم النظام بالرد تلقائياً على التعليقات الجديدة بناءً على القواعد أدناه.
                                </p>
                            </div>
                        </div>

                        {/* Right Column: Settings */}
                        <div className="lg:col-span-2 space-y-6">
                            <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-200">
                                <h4 className="font-semibold text-gray-800 mb-4 flex items-center gap-2">
                                    <SmartReplyIcon className="w-5 h-5 text-indigo-600" />
                                    {t('generalReply')}
                                </h4>
                                <p className="text-xs text-gray-500 mb-3">هذا الرد سيتم استخدامه إذا لم يتطابق التعليق مع أي من الكلمات المفتاحية.</p>
                                <textarea
                                    value={editedPost.generalReply}
                                    onChange={e => setEditedPost(p => ({ ...p, generalReply: e.target.value }))}
                                    className="w-full p-4 border border-gray-300 rounded-xl bg-gray-50 focus:bg-white text-black focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition outline-none resize-none"
                                    rows={3}
                                    placeholder={t('generalReplyPlaceholder')}
                                />
                            </div>
                            
                            <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-200">
                                <KeywordReplyManager post={editedPost} onUpdate={setEditedPost} />
                            </div>
                        </div>
                    </div>
                </main>
                <footer className="p-5 border-t border-gray-100 bg-white flex justify-end gap-3">
                    <button onClick={onClose} className="px-6 py-2.5 bg-white border border-gray-300 text-gray-700 rounded-xl hover:bg-gray-50 font-medium transition">{t('cancel')}</button>
                    <button onClick={handleSave} className="px-8 py-2.5 bg-indigo-600 text-white rounded-xl hover:bg-indigo-700 shadow-lg shadow-indigo-200 font-medium transition transform hover:-translate-y-0.5">{t('save')}</button>
                </footer>
            </div>
        </div>
    );
};

// --- DASHBOARD & CARDS COMPONENTS ---

const AutomationCard: React.FC<{
    title: string;
    description: string;
    icon: React.ReactNode;
    onClick: () => void;
    badge?: 'PRO' | 'NEW' | 'POPULAR' | null;
    colorClass?: string;
}> = ({ title, description, icon, onClick, badge, colorClass = "text-indigo-600 bg-indigo-50" }) => (
    <div 
        onClick={onClick} 
        className="group relative bg-white p-6 rounded-2xl border border-gray-200 shadow-sm hover:shadow-xl hover:-translate-y-1 transition-all duration-300 cursor-pointer overflow-hidden"
    >
        {badge && (
            <span className={`absolute top-4 right-4 text-[10px] font-bold px-2 py-1 rounded-full ${
                badge === 'POPULAR' ? 'bg-amber-100 text-amber-700' : 
                badge === 'NEW' ? 'bg-purple-100 text-purple-700' : 
                'bg-blue-100 text-blue-700'
            }`}>
                {badge}
            </span>
        )}
        <div className={`w-12 h-12 rounded-xl flex items-center justify-center mb-4 ${colorClass} group-hover:scale-110 transition-transform duration-300`}>
            {icon}
        </div>
        <h3 className="text-lg font-bold text-gray-900 mb-2 group-hover:text-indigo-600 transition-colors">{title}</h3>
        <p className="text-sm text-gray-500 leading-relaxed">{description}</p>
        <div className="mt-4 flex items-center text-indigo-600 font-medium text-sm opacity-0 group-hover:opacity-100 transition-opacity -translate-x-2 group-hover:translate-x-0">
            إعداد الآن <ChevronLeftIcon className="w-4 h-4 mr-1" />
        </div>
    </div>
);

const ConnectionHero: React.FC<{ onConnect: () => void, isConnecting: boolean }> = ({ onConnect, isConnecting }) => {
    const { t } = useLanguage();
    return (
        <div className="flex flex-col items-center justify-center py-16 text-center px-4">
            <div className="mb-8 relative">
                <div className="absolute inset-0 bg-indigo-500 blur-[60px] opacity-20 rounded-full"></div>
                <div className="relative bg-white p-6 rounded-3xl shadow-xl border border-gray-100 inline-flex gap-6 items-center">
                    <FacebookIcon className="w-12 h-12 text-blue-600" />
                    <div className="w-8 h-1 bg-gray-200 rounded-full animate-pulse"></div>
                    <div className="w-14 h-14 bg-indigo-600 rounded-2xl flex items-center justify-center text-white shadow-lg shadow-indigo-200">
                        <BoltIcon className="w-8 h-8" />
                    </div>
                    <div className="w-8 h-1 bg-gray-200 rounded-full animate-pulse"></div>
                    <InstagramIcon className="w-12 h-12 text-pink-500" />
                </div>
            </div>
            <h2 className="text-3xl md:text-4xl font-bold text-gray-900 mb-4">اربط حساباتك، أطلق العنان للأتمتة</h2>
            <p className="text-lg text-gray-600 max-w-2xl mb-10 leading-relaxed">
                قم بربط صفحات فيسبوك وإنستغرام الخاصة بك لتفعيل الرد الآلي على التعليقات، الرسائل الخاصة، والقصص.
            </p>
            <button 
                onClick={onConnect}
                disabled={isConnecting}
                className="group relative overflow-hidden bg-gray-900 text-white px-8 py-4 rounded-xl font-bold text-lg shadow-xl hover:shadow-2xl hover:bg-black transition-all disabled:opacity-70 disabled:cursor-wait"
            >
                <span className="relative z-10 flex items-center gap-3">
                    {isConnecting ? (
                        <>
                            <svg className="animate-spin h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path></svg>
                            جاري الاتصال الآمن...
                        </>
                    ) : (
                        <>
                            <FacebookIcon className="w-6 h-6 text-white" />
                            {t('connectFacebookAccount')}
                        </>
                    )}
                </span>
            </button>
            <p className="mt-6 text-sm text-gray-400 flex items-center gap-2">
                <svg className="w-4 h-4 text-green-500" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" /></svg>
                نستخدم API الرسمي المعتمد من Meta. بياناتك آمنة 100%.
            </p>
        </div>
    );
};

// --- MAIN COMPONENT ---

const SmartReplyManagement: React.FC = () => {
    const { t } = useLanguage();
    const { saveDoc, generalSettings } = useDb();
    const { data: integrationSettings = {
        facebook: { connected: false, availablePages: [], selectedPages: [] },
        instagram: { connected: false },
        tiktok: { connected: false }
    } as IntegrationSettings } = useIntegrationSettings();
    const { showNotification } = useNotification();
    const { showConfirmation } = useConfirmationModal();
    
    // Navigation State
    const [activeTab, setActiveTab] = useState<'facebook' | 'instagram' | 'tiktok'>('facebook');
    const [viewMode, setViewMode] = useState<'dashboard' | 'feature_comments' | 'feature_story' | 'feature_dm'>('dashboard');
    
    // Connection State
    const [isConnecting, setIsConnecting] = useState(false);
    
    // Feature Manager State
    const [isPageModalOpen, setIsPageModalOpen] = useState(false);
    const [tempSelectedPages, setTempSelectedPages] = useState<FacebookPageSetting[]>([]);

    const { connected, userName, availablePages, selectedPages } = integrationSettings?.facebook || { connected: false, userName: '', availablePages: [], selectedPages: [] };

    // Initialize Facebook SDK on mount
    useEffect(() => {
        if (typeof window !== 'undefined') {
            // Function to init SDK
            const initSDK = () => {
                if (window.FB && generalSettings.facebookAppId) {
                    window.FB.init({
                        appId: generalSettings.facebookAppId,
                        cookie: true,
                        xfbml: true,
                        version: 'v19.0'
                    });
                }
            };

            if (!window.FB) {
                const script = document.createElement('script');
                script.id = 'facebook-jssdk';
                script.src = "https://connect.facebook.net/en_US/sdk.js";
                script.async = true;
                script.defer = true;
                script.crossOrigin = "anonymous";
                script.onload = initSDK;
                document.body.appendChild(script);
            } else {
                initSDK();
            }
        }
    }, [generalSettings.facebookAppId]);

    const ensureFbInit = useCallback(() => {
        if (!generalSettings.facebookAppId) {
            showNotification(t('facebookAppIdNotConfigured'), 'error');
            return false;
        }
        
        if (typeof window.FB === 'undefined') {
            // Attempt to check if script exists but failed or loading
            if (document.getElementById('facebook-jssdk')) {
                 showNotification("جارٍ تحميل Facebook SDK... يرجى المحاولة بعد قليل.", 'info');
            } else {
                 showNotification(t('facebookSdkNotLoaded'), 'error');
            }
            return false;
        }
        
        // Ensure init
        window.FB.init({
            appId: generalSettings.facebookAppId,
            cookie: true,
            xfbml: true,
            version: 'v19.0'
        });
        return true;
    }, [generalSettings.facebookAppId, showNotification, t]);

    const fetchFacebookData = useCallback((userId: string, accessToken: string) => {
        window.FB.api('/me', { fields: 'name' }, (meResponse: any) => {
            if (meResponse && !meResponse.error) {
                window.FB.api(
                    `/${userId}/accounts`,
                    { fields: 'name,access_token,instagram_business_account{id,username,name}', access_token: accessToken, limit: 100 },
                    async (pagesResponse: any) => {
                        if (pagesResponse && !pagesResponse.error) {
                            try {
                                const camelCasedPages = pagesResponse.data.map((page: any) => ({
                                    id: page.id,
                                    name: page.name,
                                    accessToken: page.access_token,
                                    instagramBusinessAccount: page.instagram_business_account ? {
                                        id: page.instagram_business_account.id,
                                        username: page.instagram_business_account.username,
                                        name: page.instagram_business_account.name,
                                    } : undefined
                                }));

                                await saveDoc('integrationSettings', {
                                    ...integrationSettings,
                                    id: integrationSettings.id || 'singleton',
                                    facebook: {
                                        ...(integrationSettings.facebook || {}),
                                        connected: true,
                                        userName: meResponse.name,
                                        userId: userId,
                                        availablePages: camelCasedPages,
                                    }
                                });
                                showNotification(t('saveSuccess'), 'success');
                            } catch (e: any) {
                                showNotification(t('saveFailed', { error: e.message }), 'error');
                            } finally {
                                setIsConnecting(false);
                            }
                        } else {
                            console.error('Error fetching pages:', pagesResponse.error);
                            showNotification('Error fetching pages: ' + pagesResponse.error?.message, 'error');
                            setIsConnecting(false);
                        }
                    }
                );
            } else {
                console.error('Error fetching user info:', meResponse.error);
                showNotification('Error fetching user info: ' + meResponse.error?.message, 'error');
                setIsConnecting(false);
            }
        });
    }, [saveDoc, showNotification, t, integrationSettings]);

    const handleFacebookLogin = () => {
        const isLocalhost = window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1';
        const isHttps = window.location.protocol === 'https:';

        // Facebook SDK requires HTTPS for login flow. If on HTTP (e.g. preview), prevent call or offer bypass.
        if (!isHttps && !isLocalhost) {
             showNotification("Facebook Login requires HTTPS. Simulating Demo Login.", 'info');
             
             // --- SIMULATE LOGIN FOR DEMO PURPOSE IN PREVIEW ---
             const mockPages = [
                 { id: '123456', name: 'Demo Page', accessToken: 'mock_access_token', instagramBusinessAccount: { id: 'ig_123', username: 'demo_ig', name: 'Demo IG' } }
             ];
             
             saveDoc('integrationSettings', {
                ...integrationSettings,
                id: integrationSettings.id || 'singleton',
                facebook: {
                    ...(integrationSettings.facebook || {}),
                    connected: true,
                    userName: 'Demo User (Simulated)',
                    userId: 'demo_user_id',
                    availablePages: mockPages,
                }
            }).then(() => {
                showNotification(t('saveSuccess'), 'success');
            });
            return;
        }

        if (!ensureFbInit()) return;
        setIsConnecting(true);

        try {
            window.FB.login(
                (response: any) => {
                    if (response.authResponse) {
                        const { accessToken, userID } = response.authResponse;
                        fetchFacebookData(userID, accessToken);
                    } else {
                        showNotification(t('facebookLoginCancelled'), 'error');
                        setIsConnecting(false);
                    }
                },
                { scope: 'pages_show_list,pages_read_engagement,pages_manage_metadata,instagram_basic,instagram_manage_comments,pages_messaging' }
            );
        } catch (error: any) {
            console.error("FB.login call failed:", error);
            showNotification("Error starting Facebook Login: " + error.message, 'error');
            setIsConnecting(false);
        }
    };
    
    const clearFacebookState = useCallback(async () => {
        try {
            await saveDoc('integrationSettings', {
                ...integrationSettings,
                id: integrationSettings.id || 'singleton',
                facebook: { connected: false, userName: '', userId: '', availablePages: [], selectedPages: [] }
            });
            showNotification(t('disconnectSuccess'), 'success');
        } catch (e: any) {
            showNotification(t('disconnectFailed', { error: e.message }), 'error');
        }
    }, [saveDoc, showNotification, t, integrationSettings]);

    const handleFacebookLogout = () => {
        showConfirmation('هل أنت متأكد من إلغاء الربط؟ ستتوقف جميع الأتمتة.', () => {
            if (!ensureFbInit()) {
                clearFacebookState();
                return;
            }
            try {
                window.FB.getLoginStatus((response: any) => {
                    if (response.status === 'connected') {
                        window.FB.logout(() => {
                            clearFacebookState();
                        });
                    } else {
                        clearFacebookState();
                    }
                });
            } catch (e) {
                clearFacebookState();
            }
        });
    };

    const openPageModal = () => {
        setTempSelectedPages(selectedPages || []);
        setIsPageModalOpen(true);
    };

    const handlePageSelectionChange = (page: FacebookPageSetting, isSelected: boolean) => {
        setTempSelectedPages(prev => 
            isSelected ? [...prev, page] : prev.filter(p => p.id !== page.id)
        );
    };
    
    const savePageSelection = async () => {
        try {
            await saveDoc('integrationSettings', {
                ...integrationSettings,
                id: integrationSettings.id || 'singleton',
                facebook: {
                    ...(integrationSettings.facebook || {}),
                    selectedPages: tempSelectedPages
                }
            });
            showNotification(t('saveSuccess'), 'success');
            setIsPageModalOpen(false);
        } catch (e: any) {
            showNotification(t('saveFailed', { error: e.message }), 'error');
        }
    };

    return (
        <>
            {/* Required for Facebook SDK */}
            <div id="fb-root"></div>
            
            {!connected ? (
                <ConnectionHero onConnect={handleFacebookLogin} isConnecting={isConnecting} />
            ) : (
                viewMode === 'dashboard' ? (
                    <div className="space-y-8 animate-fade-in-up">
                        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 border-b border-gray-200 pb-6">
                            <div>
                                <h2 className="text-3xl font-bold text-gray-900">أهلاً بك، {userName} 👋</h2>
                                <p className="text-gray-500 mt-1">لديك {(selectedPages || []).length} صفحات نشطة. اختر أداة للبدء.</p>
                            </div>
                            <div className="flex gap-3">
                                <button onClick={openPageModal} className="px-4 py-2 bg-white border border-gray-300 text-gray-700 text-sm rounded-lg hover:bg-gray-50 transition font-medium">
                                    {t('selectPages')}
                                </button>
                                <button onClick={handleFacebookLogout} className="px-4 py-2 bg-red-50 text-red-600 border border-red-100 text-sm rounded-lg hover:bg-red-100 transition font-medium">
                                    {t('disconnect')}
                                </button>
                            </div>
                        </div>

                        {/* Platform Tabs */}
                        <div className="flex gap-4 overflow-x-auto pb-2">
                            <button onClick={() => setActiveTab('facebook')} className={`flex items-center gap-2 px-5 py-2.5 rounded-full text-sm font-bold transition ${activeTab === 'facebook' ? 'bg-blue-600 text-white shadow-lg shadow-blue-200' : 'bg-white text-gray-600 border hover:bg-gray-50'}`}>
                                <FacebookIcon className="w-4 h-4" /> فيسبوك
                            </button>
                            <button onClick={() => setActiveTab('instagram')} className={`flex items-center gap-2 px-5 py-2.5 rounded-full text-sm font-bold transition ${activeTab === 'instagram' ? 'bg-gradient-to-tr from-yellow-400 via-red-500 to-purple-500 text-white shadow-lg shadow-pink-200' : 'bg-white text-gray-600 border hover:bg-gray-50'}`}>
                                <InstagramIcon className="w-4 h-4" /> إنستغرام
                            </button>
                            <button onClick={() => setActiveTab('tiktok')} className={`flex items-center gap-2 px-5 py-2.5 rounded-full text-sm font-bold transition ${activeTab === 'tiktok' ? 'bg-black text-white shadow-lg shadow-gray-400' : 'bg-white text-gray-600 border hover:bg-gray-50'}`}>
                                <TikTokIcon className="w-4 h-4" /> تيك توك (قريباً)
                            </button>
                        </div>

                        {/* Automation Grid */}
                        {activeTab !== 'tiktok' ? (
                            <div>
                                <h3 className="text-xl font-bold text-gray-800 mb-6">حقق أهداف النمو الخاصة بك</h3>
                                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                                    <AutomationCard 
                                        title="الرد التلقائي على التعليقات"
                                        description="إرسال رد علني ورسالة خاصة (DM) تلقائياً عندما يعلق شخص ما على منشوراتك."
                                        icon={<CommentIcon className="w-6 h-6 text-white" />}
                                        colorClass="bg-gradient-to-br from-indigo-500 to-purple-600 text-white"
                                        badge="POPULAR"
                                        onClick={() => setViewMode('feature_comments')}
                                    />
                                    <AutomationCard 
                                        title="توليد عملاء من الستوري"
                                        description="إرسال عروض محدودة الوقت أو روابط عندما يرد شخص ما على قصصك (Stories)."
                                        icon={<StoryIcon className="w-6 h-6 text-white" />}
                                        colorClass="bg-gradient-to-br from-pink-500 to-rose-500 text-white"
                                        onClick={() => showNotification("هذه الميزة قادمة قريباً!", "success")}
                                    />
                                    <AutomationCard 
                                        title="الترحيب بالمتابعين الجدد"
                                        description="إرسال رسالة ترحيبية تلقائية للمتابعين الجدد لتعريفهم بخدماتك."
                                        icon={<UsersIcon className="w-6 h-6 text-white" />}
                                        colorClass="bg-gradient-to-br from-blue-400 to-blue-600 text-white"
                                        badge="NEW"
                                        onClick={() => showNotification("هذه الميزة قادمة قريباً!", "success")}
                                    />
                                    <AutomationCard 
                                        title="أتمتة المحادثات بالذكاء الاصطناعي"
                                        description="اجمع بيانات العميل وأجب عن استفساراته باستخدام الذكاء الاصطناعي."
                                        icon={<SparklesIcon className="w-6 h-6 text-white" />}
                                        colorClass="bg-gray-800 text-white"
                                        onClick={() => showNotification("انتقل إلى إعدادات البوت لتفعيل هذه الميزة.", "success")}
                                    />
                                </div>
                            </div>
                        ) : (
                            <div className="text-center py-20 bg-white rounded-2xl border border-dashed border-gray-300">
                                <TikTokIcon className="w-16 h-16 mx-auto text-gray-300 mb-4" />
                                <h3 className="text-xl font-bold text-gray-400">تكامل تيك توك قادم قريباً</h3>
                                <p className="text-gray-400 mt-2">نحن نعمل بجد لإضافة دعم تيك توك.</p>
                            </div>
                        )}
                        
                        {/* Page Selection Modal */}
                        {isPageModalOpen && (
                            <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
                                <div className="bg-white rounded-2xl w-full max-w-2xl shadow-2xl text-black flex flex-col overflow-hidden">
                                    <header className="p-5 border-b flex justify-between items-center bg-gray-50">
                                        <h3 className="text-lg font-bold text-black">{t('selectPagesToManage')}</h3>
                                        <button onClick={() => setIsPageModalOpen(false)}><CloseIcon /></button>
                                    </header>
                                    <main className="flex-1 p-6 overflow-y-auto max-h-[60vh]">
                                        <p className="text-sm text-gray-600 mb-4">{t('selectPagesHint')}</p>
                                        <div className="space-y-3">
                                            {(availablePages || []).length > 0 ? availablePages.map(page => (
                                                <label key={page.id} className={`flex items-center p-4 rounded-xl border cursor-pointer transition ${tempSelectedPages.some(p => p.id === page.id) ? 'border-indigo-600 bg-indigo-50' : 'border-gray-200 hover:bg-gray-50'}`}>
                                                    <input 
                                                        type="checkbox" 
                                                        checked={tempSelectedPages.some(p => p.id === page.id)}
                                                        onChange={e => handlePageSelectionChange(page, e.target.checked)}
                                                        className="w-5 h-5 rounded border-gray-300 text-indigo-600 focus:ring-indigo-500"
                                                    />
                                                    <div className="ltr:ml-3 rtl:mr-3 flex-1">
                                                        <span className="text-black font-bold block">{page.name}</span>
                                                        <span className="text-xs text-gray-500">ID: {page.id}</span>
                                                    </div>
                                                    {page.instagramBusinessAccount && (
                                                        <div className="flex items-center gap-1 bg-pink-50 px-2 py-1 rounded-md border border-pink-100">
                                                            <InstagramIcon className="w-4 h-4 text-pink-500"/>
                                                            <span className="text-xs text-pink-700 font-medium">Linked</span>
                                                        </div>
                                                    )}
                                                </label>
                                            )) : <p className="text-center text-gray-500 py-4">{t('noPagesFound')}</p>}
                                        </div>
                                    </main>
                                    <footer className="p-5 bg-gray-50 border-t flex justify-end gap-3">
                                        <button onClick={() => setIsPageModalOpen(false)} className="px-5 py-2 bg-white border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 font-medium">{t('cancel')}</button>
                                        <button onClick={savePageSelection} className="px-6 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 shadow-md font-medium">{t('save')}</button>
                                    </footer>
                                </div>
                            </div>
                        )}
                    </div>
                ) : viewMode === 'feature_comments' ? (
                    <div className="animate-fade-in-up">
                        <button 
                            onClick={() => setViewMode('dashboard')}
                            className="flex items-center text-gray-500 hover:text-gray-800 mb-6 transition font-medium"
                        >
                            <ChevronLeftIcon className="w-5 h-5 ltr:mr-1 rtl:ml-1" /> العودة للوحة التحكم
                        </button>
                        
                        <div className="mb-8">
                            <h2 className="text-2xl font-bold text-gray-900 flex items-center gap-3">
                                <div className="bg-indigo-100 p-2 rounded-lg"><CommentIcon className="w-6 h-6 text-indigo-600" /></div>
                                الرد التلقائي على التعليقات
                            </h2>
                            <p className="text-gray-500 mt-1 ltr:ml-12 rtl:mr-12">قم بإعداد ردود تلقائية للمنشورات المحددة لزيادة التفاعل وتحويل العملاء.</p>
                        </div>

                        {activeTab === 'facebook' && <FacebookManager ensureFbInit={ensureFbInit} />}
                        {activeTab === 'instagram' && <InstagramManager ensureFbInit={ensureFbInit} />}
                        {activeTab === 'tiktok' && <p className="text-center text-gray-500 py-10">تيك توك غير مدعوم لهذه الميزة حالياً.</p>}
                    </div>
                ) : null
            )}
        </>
    );
};

// --- SUB-MANAGERS (Reused from original code but cleaner) ---
const FacebookManager: React.FC<{ ensureFbInit: () => boolean }> = ({ ensureFbInit }) => {
    const { saveDoc, deleteDoc } = useDb();
    const { data: monitoredPosts = [] } = useMonitoredPosts();
    const { data: integrationSettings = {
        facebook: { connected: false, availablePages: [], selectedPages: [] },
        instagram: { connected: false },
        tiktok: { connected: false }
    } as IntegrationSettings } = useIntegrationSettings();
    const { t } = useLanguage();
    const { showNotification } = useNotification();
    const { showConfirmation } = useConfirmationModal();
    const [isAddPostModalOpen, setIsAddPostModalOpen] = useState(false);
    const [postsByPage, setPostsByPage] = useState<Record<string, FacebookPost[]>>({});
    const [selectedPost, setSelectedPost] = useState<MonitoredPost | null>(null);
    const [isLoading, setIsLoading] = useState(false);

    const fbSettings = integrationSettings.facebook;
    const selectedPages = fbSettings?.selectedPages || [];

    const fetchPosts = useCallback(async () => {
        if (!ensureFbInit()) return;
        if (selectedPages.length === 0) return;
        setIsLoading(true);
        const newPostsByPage: Record<string, FacebookPost[]> = {};
        for (const page of selectedPages) {
            window.FB.api(`/${page.id}/posts`, { fields: 'id,message,created_time', access_token: page.accessToken }, (response: any) => {
                if (response && !response.error) {
                    newPostsByPage[page.id] = response.data;
                    setPostsByPage(prev => ({...prev, ...newPostsByPage}));
                } else {
                    console.error(`Error fetching posts for page ${page.name}:`, response?.error);
                }
            });
        }
        setTimeout(() => setIsLoading(false), selectedPages.length * 500);
    }, [selectedPages, ensureFbInit]);
    
    useEffect(() => {
        if (selectedPages.length > 0) {
            fetchPosts();
        }
    }, [fetchPosts, selectedPages]);

    const handleAddPost = async (post: FacebookPost, page: FacebookPageSetting) => {
        const newMonitoredPost: MonitoredPost = {
            id: `mp_${post.id}`,
            platform: 'facebook',
            pageId: page.id,
            postId: post.id,
            pageName: page.name,
            postMessage: post.message,
            pageAccessToken: page.accessToken,
            isEnabled: true,
            generalReply: 'شكراً لتعليقك! سيتم التواصل معك قريباً.',
            keywordReplies: [],
        };
        try {
            await saveDoc('monitoredPosts', newMonitoredPost);
            showNotification(t('saveSuccess'), 'success');
            setIsAddPostModalOpen(false);
        } catch(e: any) {
            showNotification(t('saveFailed', {error: e.message}), 'error');
        }
    };

    const handleSavePost = async (updatedPost: MonitoredPost) => {
        try {
            await saveDoc('monitoredPosts', updatedPost);
            showNotification(t('saveSuccess'), 'success');
            setSelectedPost(null);
        } catch (e: any) {
            showNotification(t('saveFailed', {error: e.message}), 'error');
        }
    };

    const handleDeletePost = async (id: string) => {
        showConfirmation(t('removePostFromMonitoring'), async () => {
            try {
                await deleteDoc('monitoredPosts', id);
                showNotification(t('removeSuccess'), 'success');
            } catch (e: any) {
                showNotification(t('removeFailed', {error: e.message}), 'error');
            }
        });
    };
    
    const selectedPageIds = useMemo(() => new Set(selectedPages.map(p => p.id)), [selectedPages]);
    const facebookMonitoredPosts = useMemo(() => 
        monitoredPosts.filter(p => p.platform === 'facebook' && selectedPageIds.has(p.pageId))
    , [monitoredPosts, selectedPageIds]);

    if (selectedPages.length === 0) {
        return <div className="text-center py-12 bg-gray-50 rounded-xl border border-dashed border-gray-300"><p className="text-gray-500 font-medium">{t('noPagesSelected')}</p></div>;
    }

    return (
        <div className="space-y-6">
            <div className="flex justify-between items-center">
                <h3 className="text-lg font-bold text-gray-800">{t('monitoredPostsForSelectedPages')}</h3>
                <button onClick={() => setIsAddPostModalOpen(true)} className="flex items-center justify-center bg-gray-900 text-white px-5 py-2.5 rounded-xl hover:bg-black shadow-md font-medium transition">
                    <PlusIcon className="w-5 h-5 ltr:mr-2 rtl:ml-2" /> {t('addPostToMonitor')}
                </button>
            </div>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {facebookMonitoredPosts.map(post => (
                    <div key={post.id} className="bg-white p-5 rounded-2xl border border-gray-100 shadow-sm hover:shadow-md transition group relative">
                        <div className="flex justify-between items-start mb-3">
                            <div className="flex items-center gap-2">
                                <span className={`px-2 py-1 text-[10px] font-bold rounded-md ${post.isEnabled ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-500'}`}>
                                    {post.isEnabled ? t('active') : t('inactive')}
                                </span>
                                <span className="text-xs text-gray-400 truncate max-w-[100px]">{post.pageName}</span>
                            </div>
                            <div className="flex gap-1">
                                <button onClick={() => setSelectedPost(post)} className="p-2 text-gray-400 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg transition"><SmartReplyIcon className="w-5 h-5" /></button>
                                <button onClick={() => handleDeletePost(post.id)} className="p-2 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition"><TrashIcon className="w-5 h-5" /></button>
                            </div>
                        </div>
                        <p className="text-gray-800 font-medium text-sm line-clamp-2 mb-2 h-10">{post.postMessage || `منشور رقم ${post.postId}`}</p>
                        <div className="flex items-center text-xs text-gray-500 gap-4 mt-2 pt-3 border-t border-gray-50">
                            <span className="flex items-center gap-1"><TargetIcon className="w-3 h-3" /> {(post.keywordReplies || []).length} ردود مخصصة</span>
                        </div>
                        <button onClick={() => setSelectedPost(post)} className="absolute inset-0 w-full h-full opacity-0 cursor-pointer" aria-label="Edit Post"></button>
                    </div>
                ))}
                {facebookMonitoredPosts.length === 0 && (
                    <div className="col-span-full py-12 text-center bg-white rounded-2xl border border-gray-200">
                        <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4 text-gray-400"><SmartReplyIcon className="w-8 h-8"/></div>
                        <p className="text-gray-500 font-medium">{t('noMonitoredPosts')}</p>
                        <p className="text-gray-400 text-sm mt-1">اضغط على زر الإضافة أعلاه للبدء.</p>
                    </div>
                )}
            </div>

            {isAddPostModalOpen && (
                <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4">
                    <div className="bg-white rounded-2xl w-full max-w-4xl h-[80vh] shadow-2xl text-black flex flex-col">
                        <header className="p-5 border-b flex justify-between items-center">
                            <h3 className="text-xl font-bold text-black">{t('selectPostToMonitor')}</h3>
                            <button onClick={() => setIsAddPostModalOpen(false)}><CloseIcon /></button>
                        </header>
                        <main className="flex-1 p-6 overflow-y-auto bg-gray-50">
                           {isLoading ? (
                               <div className="flex flex-col items-center justify-center h-full">
                                   <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-indigo-600 mb-4"></div>
                                   <p className="text-gray-500">{t('loading')}</p>
                               </div>
                           ) : selectedPages.map(page => {
                               const availablePosts = (postsByPage[page.id] || []).filter(p => !monitoredPosts.some(mp => mp.postId === p.id));
                               return (
                                   <div key={page.id} className="mb-8">
                                       <h4 className="text-lg font-bold mb-3 flex items-center gap-2 text-gray-800">
                                           <div className="w-1 h-6 bg-blue-600 rounded-full"></div>
                                           {page.name}
                                       </h4>
                                       {availablePosts.length > 0 ? (
                                           <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                               {availablePosts.map(post => (
                                                   <div key={post.id} className="bg-white p-4 rounded-xl border border-gray-200 shadow-sm hover:border-blue-300 transition group">
                                                       <p className="text-sm text-gray-800 mb-3 line-clamp-3 h-14">{post.message || 'منشور بدون نص'}</p>
                                                       <div className="flex justify-between items-end mt-2">
                                                           <span className="text-xs text-gray-400 bg-gray-100 px-2 py-1 rounded-md">{new Date(post.created_time).toLocaleDateString()}</span>
                                                           <button onClick={() => handleAddPost(post, page)} className="px-4 py-1.5 bg-blue-50 text-blue-700 font-bold text-sm rounded-lg hover:bg-blue-100 transition">
                                                               {t('add')}
                                                           </button>
                                                       </div>
                                                   </div>
                                               ))}
                                           </div>
                                       ) : <p className="text-sm text-gray-500 italic bg-white p-4 rounded-xl border">{t('allPostsAdded')}</p>}
                                   </div>
                               )
                           })}
                        </main>
                    </div>
                </div>
            )}
            
            {selectedPost && <MonitoredPostManager post={selectedPost} onSave={handleSavePost} onClose={() => setSelectedPost(null)} />}
        </div>
    );
};

const InstagramManager: React.FC<{ ensureFbInit: () => boolean }> = ({ ensureFbInit }) => {
    const { saveDoc, deleteDoc } = useDb();
    const { data: monitoredPosts = [] } = useMonitoredPosts();
    const { data: integrationSettings = {
        facebook: { connected: false, availablePages: [], selectedPages: [] },
        instagram: { connected: false },
        tiktok: { connected: false }
    } as IntegrationSettings } = useIntegrationSettings();
    const { t } = useLanguage();
    const { showNotification } = useNotification();
    const { showConfirmation } = useConfirmationModal();
    const [isAddPostModalOpen, setIsAddPostModalOpen] = useState(false);
    const [postsByAccount, setPostsByAccount] = useState<Record<string, InstagramMedia[]>>({});
    const [selectedPost, setSelectedPost] = useState<MonitoredPost | null>(null);
    const [isLoading, setIsLoading] = useState(false);

    const fbSettings = integrationSettings.facebook;
    const selectedPages = fbSettings?.selectedPages || [];

    const pagesWithIg = useMemo(() =>
        selectedPages.filter(p => p.instagramBusinessAccount)
    , [selectedPages]);

    const fetchPosts = useCallback(async () => {
        if (!ensureFbInit()) return;
        if (pagesWithIg.length === 0) return;
        setIsLoading(true);

        const newPostsByAccount: Record<string, InstagramMedia[]> = {};
        for (const page of pagesWithIg) {
            if (page.instagramBusinessAccount) {
                 window.FB.api(`/${page.instagramBusinessAccount.id}/media`, { fields: 'id,caption,media_type,timestamp', access_token: page.accessToken }, (response: any) => {
                    if (response && !response.error) {
                        newPostsByAccount[page.instagramBusinessAccount!.id] = response.data;
                        setPostsByAccount(prev => ({...prev, ...newPostsByAccount}));
                    } else {
                        console.error(`Error fetching IG media for ${page.instagramBusinessAccount?.username}:`, response?.error);
                    }
                });
            }
        }
        setTimeout(() => setIsLoading(false), pagesWithIg.length * 500);
    }, [pagesWithIg, ensureFbInit]);

    useEffect(() => {
        if (pagesWithIg.length > 0) {
            fetchPosts();
        }
    }, [fetchPosts, pagesWithIg]);

    const handleAddPost = async (post: InstagramMedia, page: FacebookPageSetting) => {
        const newMonitoredPost: MonitoredPost = {
            id: `mp_ig_${post.id}`,
            platform: 'instagram',
            pageId: page.id,
            postId: post.id,
            pageName: page.instagramBusinessAccount!.username,
            postMessage: post.caption,
            pageAccessToken: page.accessToken,
            isEnabled: true,
            generalReply: 'Thanks for your comment!',
            keywordReplies: [],
        };
        try {
            await saveDoc('monitoredPosts', newMonitoredPost);
            showNotification(t('saveSuccess'), 'success');
            setIsAddPostModalOpen(false);
        } catch (e: any) {
             showNotification(t('saveFailed', {error: e.message}), 'error');
        }
    };
    
    const handleSavePost = async (updatedPost: MonitoredPost) => {
        try {
            await saveDoc('monitoredPosts', updatedPost);
            showNotification(t('saveSuccess'), 'success');
            setSelectedPost(null);
        } catch (e: any) {
            showNotification(t('saveFailed', {error: e.message}), 'error');
        }
    };

    const handleDeletePost = async (id: string) => {
        showConfirmation(t('removePostFromMonitoring'), async () => {
            try {
                await deleteDoc('monitoredPosts', id);
                showNotification(t('removeSuccess'), 'success');
            } catch (e: any) {
                showNotification(t('removeFailed', {error: e.message}), 'error');
            }
        });
    };
    
    const instagramMonitoredPosts = useMemo(() => 
        monitoredPosts.filter(p => p.platform === 'instagram' && pagesWithIg.some(page => page.id === p.pageId))
    , [monitoredPosts, pagesWithIg]);

    if (pagesWithIg.length === 0) {
        return <div className="text-center py-12 bg-gray-50 rounded-xl border border-dashed border-gray-300"><p className="text-gray-500 font-medium">{t('noIgPagesSelected')}</p></div>;
    }

     return (
        <div className="space-y-6">
            <div className="flex justify-between items-center">
                <h3 className="text-lg font-bold text-gray-800">{t('monitoredPostsForSelectedPages')}</h3>
                <button onClick={() => setIsAddPostModalOpen(true)} className="flex items-center justify-center bg-gray-900 text-white px-5 py-2.5 rounded-xl hover:bg-black shadow-md font-medium transition">
                    <PlusIcon className="w-5 h-5 ltr:mr-2 rtl:ml-2" /> {t('addPostToMonitor')}
                </button>
            </div>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {instagramMonitoredPosts.map(post => (
                    <div key={post.id} className="bg-white p-5 rounded-2xl border border-gray-100 shadow-sm hover:shadow-md transition group relative">
                        <div className="flex justify-between items-start mb-3">
                            <div className="flex items-center gap-2">
                                <span className={`px-2 py-1 text-[10px] font-bold rounded-md ${post.isEnabled ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-500'}`}>
                                    {post.isEnabled ? t('active') : t('inactive')}
                                </span>
                                <span className="text-xs text-gray-400 truncate max-w-[100px]">@{post.pageName}</span>
                            </div>
                            <div className="flex gap-1">
                                <button onClick={() => setSelectedPost(post)} className="p-2 text-gray-400 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg transition"><SmartReplyIcon className="w-5 h-5" /></button>
                                <button onClick={() => handleDeletePost(post.id)} className="p-2 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition"><TrashIcon className="w-5 h-5" /></button>
                            </div>
                        </div>
                        <p className="text-gray-800 font-medium text-sm line-clamp-2 mb-2 h-10">{post.postMessage || `Media ID ${post.postId}`}</p>
                        <div className="flex items-center text-xs text-gray-500 gap-4 mt-2 pt-3 border-t border-gray-50">
                            <span className="flex items-center gap-1"><TargetIcon className="w-3 h-3" /> {(post.keywordReplies || []).length} ردود مخصصة</span>
                        </div>
                        <button onClick={() => setSelectedPost(post)} className="absolute inset-0 w-full h-full opacity-0 cursor-pointer" aria-label="Edit Post"></button>
                    </div>
                ))}
                {instagramMonitoredPosts.length === 0 && (
                    <div className="col-span-full py-12 text-center bg-white rounded-2xl border border-gray-200">
                        <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4 text-gray-400"><SmartReplyIcon className="w-8 h-8"/></div>
                        <p className="text-gray-500 font-medium">{t('noMonitoredPosts')}</p>
                        <p className="text-gray-400 text-sm mt-1">اضغط على زر الإضافة أعلاه للبدء.</p>
                    </div>
                )}
            </div>

            {isAddPostModalOpen && (
                 <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4">
                     <div className="bg-white rounded-2xl w-full max-w-4xl h-[80vh] shadow-2xl text-black flex flex-col">
                         <header className="p-5 border-b flex justify-between items-center">
                             <h3 className="text-xl font-bold text-black">{t('selectPostToMonitor')}</h3>
                             <button onClick={() => setIsAddPostModalOpen(false)}><CloseIcon /></button>
                         </header>
                         <main className="flex-1 p-6 overflow-y-auto bg-gray-50">
                            {isLoading ? (
                                <div className="flex flex-col items-center justify-center h-full">
                                   <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-pink-600 mb-4"></div>
                                   <p className="text-gray-500">{t('loading')}</p>
                               </div>
                            ) : pagesWithIg.map(page => {
                                const igAccount = page.instagramBusinessAccount;
                                if (!igAccount) return null;
                                const availablePosts = (postsByAccount[igAccount.id] || []).filter(p => !monitoredPosts.some(mp => mp.postId === p.id));
                                return (
                                    <div key={igAccount.id} className="mb-8">
                                        <h4 className="text-lg font-bold mb-3 flex items-center gap-2 text-gray-800">
                                            <div className="w-1 h-6 bg-gradient-to-b from-purple-500 to-pink-500 rounded-full"></div>
                                            @{igAccount.username}
                                        </h4>
                                        {availablePosts.length > 0 ? (
                                             <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                                {availablePosts.map(post => (
                                                    <div key={post.id} className="bg-white p-4 rounded-xl border border-gray-200 shadow-sm hover:border-pink-300 transition group">
                                                        <p className="text-sm text-gray-800 mb-3 line-clamp-3 h-14">{post.caption || 'Media without caption'}</p>
                                                        <div className="flex justify-between items-end mt-2">
                                                            <span className="text-xs text-gray-400 bg-gray-100 px-2 py-1 rounded-md">{post.media_type}</span>
                                                            <button onClick={() => handleAddPost(post, page)} className="px-4 py-1.5 bg-pink-50 text-pink-700 font-bold text-sm rounded-lg hover:bg-pink-100 transition">
                                                                {t('add')}
                                                            </button>
                                                        </div>
                                                    </div>
                                                ))}
                                             </div>
                                        ) : <p className="text-sm text-gray-500 italic bg-white p-4 rounded-xl border">{t('allPostsAdded')}</p>}
                                    </div>
                                )
                            })}
                         </main>
                     </div>
                 </div>
             )}

            {selectedPost && <MonitoredPostManager post={selectedPost} onSave={handleSavePost} onClose={() => setSelectedPost(null)} />}
        </div>
     );
};

export default SmartReplyManagement;
