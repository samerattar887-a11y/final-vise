import React from 'react';
import { PageCustomizationSettings, LocalizedString, User, Funnel, ColorSetting } from '../types';
import { useLanguage } from '../i18n/LanguageContext';
import { CheckCircleIcon, FacebookIcon, InstagramIcon, TikTokIcon, DynamicIcon, QuoteIcon } from './Icons';
import { Link } from 'react-router-dom';
import PersonalPageChatbot from './PersonalPageChatbot';

const getBackgroundCss = (setting?: ColorSetting): React.CSSProperties => {
    if (!setting) return {};
    if (setting.type === 'gradient' && setting.color1 && setting.color2) {
        return { background: `linear-gradient(${setting.direction}, ${setting.color1}, ${setting.color2})` };
    }
    return { backgroundColor: setting.color1 };
};

// ... (ensureAbsoluteUrl, HeadlineRenderer, IntroPage component imports and structure kept same)

const ensureAbsoluteUrl = (url: string | undefined): string | undefined => {
    if (!url) return undefined;
    const trimmedUrl = url.trim();
    if (!trimmedUrl) return undefined;
    if (trimmedUrl.startsWith('http://') || trimmedUrl.startsWith('https://')) return trimmedUrl;
    return `https://${trimmedUrl}`;
};

const HeadlineRenderer: React.FC<{ text?: string, accentColor?: string }> = ({ text, accentColor }) => {
    if (!text) return null;
    const parts = text.split(/(\*.*?\*)/g).filter(part => part.length > 0);
    return (
        <h1 className="text-5xl sm:text-6xl lg:text-8xl font-black leading-none tracking-tight mb-6 font-amiri">
            {parts.map((part, index) => {
                if (part.startsWith('*') && part.endsWith('*')) {
                    const word = part.substring(1, part.length - 1);
                    return (
                        <span key={index} className="relative inline-block mx-2">
                            <span className="absolute inset-0 blur-xl opacity-40" style={{backgroundColor: accentColor || '#FBBF24'}}></span>
                            <span className="relative" style={{color: accentColor || '#FBBF24'}}>{word}</span>
                        </span>
                    );
                }
                return <span key={index}>{part}</span>;
            })}
        </h1>
    );
};

export const IntroPage: React.FC<{
    settings: PageCustomizationSettings;
    onProceed: () => void;
    isPreview?: boolean;
    owner?: User | null;
    allFunnels?: Funnel[];
    currentFunnelId?: string;
}> = ({ settings, onProceed, isPreview = false, owner, allFunnels, currentFunnelId }) => {
    const { t, language } = useLanguage();
    const profileImageUrl = settings.profileImageId;
    const aboutImageUrl = settings.personalPageAboutImageId;
    const servicesImageUrl = settings.personalPageServicesImageId;
    const logoUrl = settings.personalPageLogoId;
    const allOwnerFunnels = allFunnels?.filter(f => f.ownerId === owner?.id && f.id !== currentFunnelId) || [];
    const ctaFunnel = allFunnels?.find(f => f.id === settings.personalPageCtaFunnelId);

    const getLocalizedString = (ls?: LocalizedString) => {
        if (!ls) return '';
        return ls[language] || ls['ar'] || '';
    }

    const handleProceed = () => {
        if (!isPreview) onProceed();
    }
    
    const textColorStyle = { color: settings.personalPageTextColor || '#ffffff' };
    const accentColor = settings.personalPageAccentColor || '#FBBF24';

    const fbUrl = ensureAbsoluteUrl(settings.personalPageFacebookUrl);
    const igUrl = ensureAbsoluteUrl(settings.personalPageInstagramUrl);
    const ttUrl = ensureAbsoluteUrl(settings.personalPageTiktokUrl);

    return (
        <div style={{...getBackgroundCss(settings.personalPageBackgroundColor), ...textColorStyle}} className="min-h-screen">
            
            <header className="container mx-auto px-6 py-8 flex justify-between items-center">
                {logoUrl ? <img src={logoUrl} alt="Logo" className="h-12"/> : <div />}
                <div className="flex items-center gap-4">
                    {fbUrl && <a href={fbUrl} target="_blank" rel="noopener noreferrer"><FacebookIcon className="h-6 w-6"/></a>}
                    {igUrl && <a href={igUrl} target="_blank" rel="noopener noreferrer"><InstagramIcon className="h-6 w-6"/></a>}
                    {ttUrl && <a href={ttUrl} target="_blank" rel="noopener noreferrer"><TikTokIcon className="h-6 w-6"/></a>}
                </div>
            </header>

            <main className="container mx-auto px-6">
                {/* Hero Section */}
                <section className="py-20 text-center">
                    {profileImageUrl && <img src={profileImageUrl} alt="Profile" className="w-40 h-40 rounded-full mx-auto mb-8 object-cover border-4 border-white shadow-lg"/>}
                    <HeadlineRenderer text={getLocalizedString(settings.profileHeroHeadline)} accentColor={accentColor} />
                    <p className="text-xl sm:text-2xl max-w-3xl mx-auto opacity-80 mb-8 font-tajawal">{getLocalizedString(settings.profileHeroSubheadline)}</p>
                    <button onClick={handleProceed} className="px-12 py-4 rounded-full font-bold text-lg transition transform hover:scale-105 shadow-lg glow-pulse-animation" style={{backgroundColor: accentColor, color: '#111827'}}>
                        {getLocalizedString(settings.profileCtaText) || t('bookYourSeat')}
                    </button>
                    <div className="mt-8 flex justify-center items-center gap-x-8 gap-y-2 flex-wrap">
                        {getLocalizedString(settings.profileBenefit1) && <div className="flex items-center gap-2 opacity-80"><CheckCircleIcon className="h-5 w-5" style={{color: accentColor}}/><span>{getLocalizedString(settings.profileBenefit1)}</span></div>}
                        {getLocalizedString(settings.profileBenefit2) && <div className="flex items-center gap-2 opacity-80"><CheckCircleIcon className="h-5 w-5" style={{color: accentColor}}/><span>{getLocalizedString(settings.profileBenefit2)}</span></div>}
                    </div>
                </section>

                {/* About Section */}
                {getLocalizedString(settings.personalPageAboutText) && (
                     <section className="py-20 grid md:grid-cols-2 gap-12 items-center">
                        <div className="order-2 md:order-1">
                            <h2 className="text-4xl font-bold mb-6 font-amiri">{getLocalizedString(settings.personalPageAboutTitle)}</h2>
                            <p className="opacity-80 leading-relaxed font-tajawal whitespace-pre-line">{getLocalizedString(settings.personalPageAboutText)}</p>
                        </div>
                        {aboutImageUrl && <div className="order-1 md:order-2"><img src={aboutImageUrl} alt="About me" className="rounded-2xl shadow-xl w-full h-auto object-cover"/></div>}
                    </section>
                )}

                 {/* Services Section */}
                {(settings.personalPageServices || []).length > 0 && (
                     <section className="py-20">
                         <div className="text-center mb-12">
                             <h2 className="text-4xl font-bold font-amiri">{getLocalizedString(settings.personalPageServicesTitle)}</h2>
                         </div>
                         <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8">
                             {settings.personalPageServices?.map(service => (
                                 <div key={service.id} className="bg-white/5 p-8 rounded-2xl border border-white/10 backdrop-blur-lg">
                                     <div className="mb-4" style={{color: accentColor}}><DynamicIcon name={service.icon} className="h-10 w-10"/></div>
                                     <h3 className="text-2xl font-bold mb-2 font-amiri">{getLocalizedString(service.title)}</h3>
                                     <p className="opacity-80 font-tajawal">{getLocalizedString(service.description)}</p>
                                 </div>
                             ))}
                         </div>
                     </section>
                )}
                
                {/* Other Funnels */}
                {allOwnerFunnels.length > 0 && (
                     <section className="py-20">
                         <div className="text-center mb-12">
                            <h2 className="text-4xl font-bold font-amiri">{t('ourTrainingFunnels')}</h2>
                         </div>
                         <div className="grid md:grid-cols-2 gap-6 max-w-4xl mx-auto">
                            {allOwnerFunnels.map(funnel => (
                                <Link key={funnel.id} to={`/p/${encodeURIComponent(owner!.username)}/${funnel.slug}`} className="block text-center p-6 rounded-lg font-medium transition-transform transform hover:scale-105" style={{backgroundColor: accentColor, color: '#111827'}}>
                                    {funnel.name}
                                </Link>
                            ))}
                         </div>
                     </section>
                )}

                {/* Testimonials */}
                {(settings.personalPageTestimonials || []).length > 0 && (
                    <section className="py-20">
                         <div className="text-center mb-12">
                             <h2 className="text-4xl font-bold font-amiri">{getLocalizedString(settings.personalPageTestimonialsTitle)}</h2>
                         </div>
                         <div className="grid lg:grid-cols-2 gap-8 max-w-5xl mx-auto">
                            {settings.personalPageTestimonials?.map(testi => {
                                const avatar = testi.avatarId;
                                return (
                                     <div key={testi.id} className="bg-white/5 p-8 rounded-2xl border border-white/10 backdrop-blur-lg flex flex-col justify-between">
                                        <QuoteIcon className="h-12 w-12 opacity-10 mb-4"/>
                                        <p className="flex-grow text-lg opacity-80 font-tajawal leading-relaxed">"{getLocalizedString(testi.content)}"</p>
                                        <div className="flex items-center mt-6 pt-6 border-t border-white/10">
                                            {avatar && <img src={avatar} alt={getLocalizedString(testi.name)} className="h-14 w-14 rounded-full object-cover"/>}
                                            <div className="rtl:mr-4 ltr:ml-4">
                                                <p className="font-bold">{getLocalizedString(testi.name)}</p>
                                                <p className="text-sm opacity-70">{getLocalizedString(testi.role)}</p>
                                            </div>
                                        </div>
                                    </div>
                                );
                            })}
                         </div>
                    </section>
                )}
            </main>

             {/* Floating CTA */}
             {getLocalizedString(settings.personalPageFloatingCtaText) && ctaFunnel && (
                <div className={`sticky bottom-0 z-40 p-4 bg-black/30 backdrop-blur-md mt-20 ${isPreview ? 'absolute' : ''}`}>
                    <div className="container mx-auto flex flex-col sm:flex-row justify-center items-center gap-4 text-center">
                        <p className="text-lg font-semibold">{getLocalizedString(settings.personalPageFloatingCtaText)}</p>
                        <Link to={isPreview ? '#' : `/p/${encodeURIComponent(owner!.username)}/${ctaFunnel.slug}`} className="px-8 py-3 rounded-full font-bold text-md transition transform hover:scale-105 shadow-lg" style={{backgroundColor: accentColor, color: '#111827'}}>
                            {ctaFunnel.name}
                        </Link>
                    </div>
                </div>
            )}
            
             {settings.isPersonalPageBotEnabled && (
                <PersonalPageChatbot 
                    settings={{geminiInstructions: settings.personalPageBotInstructions}}
                    botName={getLocalizedString(settings.personalPageBotName)}
                    welcomeMessage={getLocalizedString(settings.personalPageBotWelcomeMessage)}
                    isPreview={isPreview}
                    // Pass specific bot settings
                    provider={settings.personalPageBotProvider}
                    apiKey={settings.personalPageBotApiKey}
                />
            )}
        </div>
    );
};