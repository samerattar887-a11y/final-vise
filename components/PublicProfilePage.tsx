
import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { useDb, toCamel } from './Auth'; 
import { PageCustomizationSettings, User, Funnel, ColorSetting } from '../types';
import { FacebookIcon, InstagramIcon, SparklesIcon } from './Icons';
import { useLanguage } from '../i18n/LanguageContext';
import { supabase } from '../services/supabaseClient';


const getBackgroundCss = (setting: ColorSetting): React.CSSProperties => {
    if (setting.type === 'gradient' && setting.color1 && setting.color2) {
        return { background: `linear-gradient(${setting.direction}, ${setting.color1}, ${setting.color2})` };
    }
    return { backgroundColor: setting.color1 };
};

const ensureAbsoluteUrl = (url: string | undefined): string | undefined => {
    if (!url) return undefined;
    const trimmedUrl = url.trim();
    if (!trimmedUrl) return undefined;
    if (trimmedUrl.startsWith('http://') || trimmedUrl.startsWith('https://')) return trimmedUrl;
    return `https://${trimmedUrl}`;
};

const PublicProfilePage: React.FC = () => {
    const { username } = useParams<{ username: string }>();
    const { t } = useLanguage();

    const [owner, setOwner] = useState<User | null>(null);
    const [ownerFunnels, setOwnerFunnels] = useState<Funnel[]>([]);
    const [settings, setSettings] = useState<PageCustomizationSettings | null>(null);
    const [isLoading, setIsLoading] = useState(true);

    useEffect(() => {
        const loadPublicProfile = async () => {
            setIsLoading(true);
            try {
                const decodedUsername = username ? decodeURIComponent(username).toLowerCase() : '';
                
                // 1. Fetch User ID by username
                const { data: u, error: uError } = await supabase.from('profiles').select('*').ilike('username', decodedUsername).maybeSingle();
                
                if (uError || !u) {
                    console.error("User not found");
                    setOwner(null);
                    setIsLoading(false);
                    return;
                }
                const foundUser = toCamel(u);
                setOwner(foundUser);

                // 2. Fetch Funnels & Settings for this user
                const [funnelsRes, settingsRes] = await Promise.all([
                    supabase.from('funnels').select('*').eq('owner_id', u.id),
                    supabase.from('page_customization_settings').select('*').eq('owner_id', u.id).maybeSingle()
                ]);

                if (funnelsRes.data) {
                    setOwnerFunnels(funnelsRes.data.map(item => toCamel(item)));
                }

                const userSettings = settingsRes.data ? toCamel(settingsRes.data) : {};

                const defaultSettings: PageCustomizationSettings = {
                    ownerId: foundUser.id,
                    title: t('defaultPageTitle'),
                    description: t('defaultPageDescription'),
                    featuredText: t('defaultFeaturedText'),
                    pageBackground: { type: 'solid', color1: '#f3f4f6', color2: '#e5e7eb', direction: 'to bottom right' },
                    cardBackground: { type: 'solid', color1: '#ffffff', color2: '#ffffff', direction: 'to bottom' },
                    buttonBackground: { type: 'gradient', color1: '#8b5cf6', color2: '#6366f1', direction: 'to bottom right' },
                    textColor: '#1f2937',
                    buttonTextColor: '#ffffff',
                    backgroundImageId: undefined,
                    backgroundOverlayColor: '#000000',
                    backgroundOverlayOpacity: 0.3,
                    backgroundBlendMode: 'normal',
                    facebookUrl: '',
                    instagramUrl: '',
                };

                setSettings({ ...defaultSettings, ...userSettings });

            } catch (error) {
                console.error("Error loading profile:", error);
            } finally {
                setIsLoading(false);
            }
        };

        loadPublicProfile();
    }, [username, t]);

    if (isLoading) {
        return <div className="flex items-center justify-center min-h-screen"><div className="text-center p-10 text-gray-500">{t('loading')}</div></div>;
    }

    if (!owner || !settings) {
        return (
            <div className="flex items-center justify-center min-h-screen bg-gray-100">
                <div className="text-center p-10 text-red-500 bg-white rounded-lg shadow-md">
                    <h2 className="text-2xl font-bold mb-2">{t('error')}</h2>
                    <p>{t('profileNotFound')}</p>
                </div>
            </div>
        );
    }
    
    const logoUrl = settings?.logoId;
    const backgroundImageUrl = settings?.backgroundImageId;

    const fbUrl = ensureAbsoluteUrl(settings.facebookUrl);
    const igUrl = ensureAbsoluteUrl(settings.instagramUrl);

    return (
        <div className="relative min-h-screen p-4 flex items-center justify-center" style={getBackgroundCss(settings.pageBackground)}>
            {backgroundImageUrl && (
                 <div
                    className="absolute inset-0 bg-cover bg-center"
                    style={{
                        backgroundImage: `url(${backgroundImageUrl})`,
                        backgroundBlendMode: settings.backgroundBlendMode as any,
                    }}
                ></div>
            )}
             <div
                className="absolute inset-0"
                style={{
                    backgroundColor: settings.backgroundOverlayColor,
                    opacity: settings.backgroundOverlayOpacity,
                }}
            ></div>
            
            <div className="relative z-10 w-full max-w-2xl rounded-2xl shadow-2xl overflow-hidden my-8" style={getBackgroundCss(settings.cardBackground)}>
                <div className="p-8 space-y-6">
                    <div className="text-center space-y-4">
                        {logoUrl && <img src={logoUrl} alt="Company Logo" className="mx-auto h-24 w-auto object-contain" />}
                        <h1 className="text-3xl font-bold tracking-tight" style={{ color: settings.textColor }}>
                            {settings.title}
                        </h1>
                        <p className="text-lg" style={{ color: settings.textColor, opacity: 0.8 }}>
                            {settings.description}
                        </p>
                    </div>
                    
                    <div className="space-y-4 pt-4 border-t" style={{borderColor: `${settings.textColor}20`}}>
                        <h2 className="text-xl font-bold text-center" style={{ color: settings.textColor }}>{t('ourTrainingFunnels')}</h2>
                        {ownerFunnels.length > 0 ? (
                            <div className="space-y-3">
                                {ownerFunnels.map(funnel => (
                                    <Link 
                                        key={funnel.id} 
                                        // Update to /t/ for training funnels
                                        to={`/t/${encodeURIComponent(owner.username)}/${funnel.slug}`}
                                        className="block w-full text-center p-4 rounded-lg shadow-sm font-medium transition-transform transform hover:scale-105"
                                        style={{ ...getBackgroundCss(settings.buttonBackground), color: settings.buttonTextColor }}
                                    >
                                        {funnel.name}
                                    </Link>
                                ))}
                            </div>
                        ) : (
                            <p className="text-center p-4 bg-gray-100/50 rounded-md" style={{ color: settings.textColor, opacity: 0.7 }}>
                                {t('publicProfileNoFunnels')}
                            </p>
                        )}
                    </div>
                    
                    {(fbUrl || igUrl) && (
                        <div className="flex items-center justify-center space-x-4 space-x-reverse pt-4 border-t" style={{borderColor: `${settings.textColor}20`}}>
                            {fbUrl && (
                                <a href={fbUrl} target="_blank" rel="noopener noreferrer" className="text-gray-400 hover:text-gray-600">
                                    <FacebookIcon className="h-8 w-8 text-blue-600" />
                                </a>
                            )}
                            {igUrl && (
                                <a href={igUrl} target="_blank" rel="noopener noreferrer" className="text-gray-400 hover:text-gray-600">
                                    <InstagramIcon className="h-8 w-8 text-pink-500" />
                                </a>
                            )}
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
};

export default PublicProfilePage;
