
import React, { useState, useRef, useEffect } from 'react';
import { Lead, PageCustomizationSettings, ColorSetting } from '../types';
import { useLanguage } from '../i18n/LanguageContext';
import { ChevronDownIcon, XCircleIcon, PlayIcon, PauseIcon } from './Icons';
import { getFriendlyErrorMessage } from './Auth';

const countries = [
    "العراق", "السعودية", "مصر", "الإمارات", "الأردن", "الكويت", "قطر", "البحرين", 
    "عمان", "اليمن", "سوريا", "لبنان", "فلسطين", "ليبيا", "تونس", "الجزائر", 
    "المغرب", "موريتانيا", "السودان", "الصومال", "جيبوتي", "جزر القمر", "تركيا", 
    "ألمانيا", "السويد", "هولندا", "بريطانيا", "أمريكا", "كندا", "أستراليا", "أوروبا (أخرى)", "أخرى"
];

const getBackgroundCss = (setting?: ColorSetting): React.CSSProperties => {
    if (!setting) return {};
    if (setting.type === 'gradient' && setting.color1 && setting.color2) {
        return { background: `linear-gradient(${setting.direction}, ${setting.color1}, ${setting.color2})` };
    }
    return { backgroundColor: setting.color1 };
};

const SimpleVideoPlayer: React.FC<{ src: string; onPlay?: () => void }> = ({ src, onPlay }) => {
    const videoRef = useRef<HTMLVideoElement>(null);
    const [isPlaying, setIsPlaying] = useState(false);
    const [playbackRate, setPlaybackRate] = useState(1);
    const [showControls, setShowControls] = useState(true);
    const [viewerCount, setViewerCount] = useState(Math.floor(Math.random() * 150) + 100);

    useEffect(() => {
        const interval = setInterval(() => {
            setViewerCount(prev => {
                const change = Math.floor(Math.random() * 5) - 2;
                return Math.max(80, prev + change);
            });
        }, 3500);
        return () => clearInterval(interval);
    }, []);

    const togglePlay = (e?: React.MouseEvent) => {
        e?.stopPropagation();
        if (videoRef.current) {
            if (isPlaying) {
                videoRef.current.pause();
            } else {
                videoRef.current.play();
                onPlay?.();
            }
            setIsPlaying(!isPlaying);
        }
    };

    const changeSpeed = (rate: number, e: React.MouseEvent) => {
        e.stopPropagation();
        setPlaybackRate(rate);
        if (videoRef.current) {
            videoRef.current.playbackRate = rate;
        }
    };

    return (
        <div 
            className="relative rounded-xl overflow-hidden shadow-lg border border-gray-100/20 aspect-video bg-black group cursor-pointer"
            onMouseEnter={() => setShowControls(true)}
            onMouseLeave={() => isPlaying && setShowControls(false)}
            onClick={togglePlay}
        >
            <video 
                ref={videoRef}
                src={src}
                className="w-full h-full object-contain"
                onEnded={() => { setIsPlaying(false); setShowControls(true); }}
                playsInline
            />
            
            {/* Live Viewer Badge */}
            <div className="absolute top-3 left-3 z-20 flex items-center gap-2">
                <div className="bg-black/40 backdrop-blur-md text-white px-2 py-0.5 rounded-full flex items-center gap-1.5 text-[10px] font-bold border border-white/10 shadow-lg pointer-events-none">
                    <span className="relative flex h-2 w-2">
                        <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-500 opacity-75"></span>
                        <span className="relative inline-flex rounded-full h-2 w-2 bg-red-600"></span>
                    </span>
                    <span className="opacity-90 tracking-wider">LIVE</span>
                    <span className="w-[1px] h-3 bg-white/20 mx-1"></span>
                    <span className="font-mono tabular-nums">{viewerCount}</span>
                </div>
            </div>
            
            {/* Center Play Button Overlay */}
            {!isPlaying && (
                <div className="absolute inset-0 flex items-center justify-center bg-black/20 z-10 pointer-events-none">
                    <div className="bg-white/20 backdrop-blur-md p-4 rounded-full border border-white/30 shadow-xl animate-pulse">
                        <PlayIcon className="w-8 h-8 text-white ml-1" />
                    </div>
                </div>
            )}

            {/* Bottom Controls */}
            <div className={`absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/80 to-transparent p-4 flex justify-between items-end transition-opacity duration-300 z-20 ${showControls || !isPlaying ? 'opacity-100' : 'opacity-0'}`}>
                <button onClick={togglePlay} className="text-white hover:text-indigo-400 transition">
                    {isPlaying ? <PauseIcon className="w-6 h-6"/> : <PlayIcon className="w-6 h-6"/>}
                </button>

                <div className="flex bg-black/40 backdrop-blur-md rounded-lg p-1 gap-1 border border-white/10" onClick={e => e.stopPropagation()}>
                    {[1, 1.5, 2].map(rate => (
                        <button
                            key={rate}
                            onClick={(e) => changeSpeed(rate, e)}
                            className={`px-2 py-0.5 text-[10px] font-bold rounded transition ${playbackRate === rate ? 'bg-white/20 text-white' : 'text-gray-300 hover:text-white'}`}
                        >
                            {rate}x
                        </button>
                    ))}
                </div>
            </div>
        </div>
    );
};

const DynamicLeadCapturePage: React.FC<{ 
    settings: PageCustomizationSettings;
    funnelName: string;
    funnelId: string;
    introVideoUrl?: string; 
    showIntroVideo?: boolean; // New Prop
    onLeadSubmit: (leadData: Omit<Lead, 'id' | 'progress' | 'createdAt' | 'funnelId'>) => Promise<void>;
    onInteraction?: (type: 'form_interaction', details: string) => void;
}> = ({ settings, funnelName, funnelId, introVideoUrl, showIntroVideo, onLeadSubmit, onInteraction }) => {
    const { t } = useLanguage();
    const [name, setName] = useState('');
    const [phoneNumber, setPhoneNumber] = useState('');
    const [country, setCountry] = useState('');
    const [error, setError] = useState('');
    const [isSubmitting, setIsSubmitting] = useState(false);
    
    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setError('');
        if (!name.trim() || !phoneNumber.trim() || !country.trim()) { setError("يرجى ملء جميع البيانات (الاسم، الهاتف، الدولة)"); return; }
        setIsSubmitting(true);
        try {
            await onLeadSubmit({ name, country, phone: phoneNumber.trim() });
        } catch (err: any) {
             console.error("Submission error:", err);
             const friendlyMsg = getFriendlyErrorMessage(err);
             setError(friendlyMsg);
             setIsSubmitting(false);
        }
    };

    const handleFocus = (field: string) => {
        if (onInteraction) {
            onInteraction('form_interaction', `Focused on field: ${field}`);
        }
    };

    return (
        <div className="relative min-h-screen p-4 flex items-center justify-center" style={getBackgroundCss(settings.pageBackground)}>
            <div className="absolute inset-0 bg-cover bg-center" style={{ backgroundImage: `url(${settings.backgroundImageId})` }}></div>
            <div className="absolute inset-0" style={{ backgroundColor: settings.backgroundOverlayColor, opacity: settings.backgroundOverlayOpacity }}></div>
            <div className="relative z-10 w-full max-w-lg rounded-2xl shadow-2xl overflow-hidden" style={getBackgroundCss(settings.cardBackground)}>
                <div className="p-8 space-y-6">
                    <div className="text-center space-y-4">
                        {settings.logoId && <img src={settings.logoId} alt="Logo" className="mx-auto h-24 w-auto object-contain" />}
                        <h1 className="text-3xl font-bold" style={{ color: settings.textColor }}>{settings.title || funnelName}</h1>
                        <p className="text-lg" style={{ color: settings.secondaryTextColor }}>{settings.description}</p>
                    </div>
                    
                    {/* Intro Video with Custom Player */}
                    {introVideoUrl && showIntroVideo !== false && (
                        <div className="mb-2">
                            <SimpleVideoPlayer 
                                src={introVideoUrl} 
                                onPlay={() => onInteraction?.('form_interaction', 'Started Intro Video')} 
                            />
                        </div>
                    )}

                    {error && (
                        <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-xl flex items-center gap-2 text-sm font-bold animate-pulse">
                            <XCircleIcon className="w-5 h-5 flex-shrink-0" />
                            <span>{error}</span>
                        </div>
                    )}

                    <form className="space-y-5" onSubmit={handleSubmit}>
                        <div>
                            <label htmlFor="name" className="sr-only">{t('fullNamePlaceholder')}</label>
                            <input 
                                id="name" 
                                type="text" 
                                placeholder={t('fullNamePlaceholder')} 
                                value={name} 
                                onChange={e => setName(e.target.value)} 
                                onFocus={() => handleFocus('Name')}
                                required 
                                className="w-full px-4 py-3 border border-slate-300 rounded-xl bg-slate-50 focus:bg-white focus:ring-2 focus:ring-indigo-500 outline-none transition" 
                                disabled={isSubmitting} 
                            />
                        </div>
                        <div>
                            <label htmlFor="phone" className="sr-only">{t('phonePlaceholder')}</label>
                            <input 
                                id="phone" 
                                type="tel" 
                                placeholder={t('phonePlaceholder')} 
                                value={phoneNumber} 
                                onChange={e => setPhoneNumber(e.target.value)} 
                                onFocus={() => handleFocus('Phone')}
                                required 
                                className="w-full px-4 py-3 border border-slate-300 rounded-xl bg-slate-50 focus:bg-white focus:ring-2 focus:ring-indigo-500 outline-none transition" 
                                dir="ltr" 
                                disabled={isSubmitting} 
                            />
                        </div>
                        <div className="relative">
                            <label htmlFor="country" className="sr-only">{t('countryPlaceholder')}</label>
                            <select 
                                id="country"
                                value={country} 
                                onChange={e => setCountry(e.target.value)} 
                                onFocus={() => handleFocus('Country')}
                                required
                                className="w-full px-4 py-3 border border-slate-300 rounded-xl bg-slate-50 text-slate-700 appearance-none focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition cursor-pointer"
                                disabled={isSubmitting}
                            >
                                <option value="" disabled>{t('countryPlaceholder')}</option>
                                {countries.map(c => <option key={c} value={c}>{c}</option>)}
                            </select>
                            <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center px-3 text-slate-400">
                                <ChevronDownIcon className="w-5 h-5" />
                            </div>
                        </div>

                        <button type="submit" disabled={isSubmitting} className="w-full py-3.5 rounded-xl font-bold text-lg flex items-center justify-center gap-2 disabled:opacity-70 disabled:cursor-not-allowed" style={{ ...getBackgroundCss(settings.buttonBackground), color: settings.buttonTextColor }}>
                            {isSubmitting ? (
                                <>
                                    <span className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></span>
                                    {t('saving')}
                                </>
                            ) : t('videoAccessButton')}
                        </button>
                    </form>
                </div>
            </div>
        </div>
    );
};

export default DynamicLeadCapturePage;
