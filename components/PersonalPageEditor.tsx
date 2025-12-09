
import React, { useState, useEffect } from 'react';
import { useAuth, useDb, uploadFile, deleteFileByUrl } from './Auth';
import { usePageCustomizationSettings, useFunnels } from '../hooks/useSupabase';
import { supabase } from '../services/supabaseClient';
import { PageCustomizationSettings, Language, LocalizedString, ColorSetting, PersonalPageService, PersonalPageTestimonial } from '../types';
import { useLanguage } from '../i18n/LanguageContext';
import { useNotification } from '../contexts/NotificationContext';
import { useConfirmationModal } from '../contexts/ConfirmationModalContext';
import { IntroPage } from './IntroPage';
import { PlusIcon, TrashIcon, iconList, EditIcon } from './Icons';

const LanguageTabs: React.FC<{ activeLang: Language, setActiveLang: (lang: Language) => void }> = ({ activeLang, setActiveLang }) => (
    <div className="flex items-center gap-2 border-b mb-4 overflow-x-auto">
        {(['ar', 'en', 'ku', 'tr'] as Language[]).map(lang => (
            <button
                key={lang}
                onClick={() => setActiveLang(lang)}
                className={`px-4 py-2 text-sm font-medium border-b-2 whitespace-nowrap ${activeLang === lang ? 'border-gray-800 text-gray-800' : 'border-transparent text-gray-500 hover:text-gray-700'}`}
            >
                {lang.toUpperCase()}
            </button>
        ))}
    </div>
);

const LocalizedInput: React.FC<{
    label: string;
    value?: LocalizedString;
    onChange: (newValue: LocalizedString) => void;
    activeLang: Language;
    isTextarea?: boolean;
    rows?: number;
    hint?: string;
}> = ({ label, value, onChange, activeLang, isTextarea = false, rows = 3, hint }) => {
    const Component = isTextarea ? 'textarea' : 'input';
    const inputClasses = "w-full p-2 border border-gray-300 rounded bg-white text-black";
    const val = value || { ar: '', en: '', ku: '', tr: '' };
    return (
        <div>
            <label className="block text-sm font-medium text-black mb-1">{label}</label>
            <Component
                value={val[activeLang] || ''}
                onChange={e => onChange({ ...val, [activeLang]: e.target.value })}
                className={inputClasses}
                rows={isTextarea ? rows : undefined}
            />
            {hint && <p className="text-xs text-gray-500 mt-1">{hint}</p>}
        </div>
    );
};

const ImageUploader: React.FC<{
    label: string,
    imageUrl?: string,
    onUpload: (file: File) => Promise<void>,
    onRemove: () => Promise<void>,
    uploading: boolean,
    progress: number
}> = ({ label, imageUrl, onUpload, onRemove, uploading, progress }) => {
    const { t } = useLanguage();
    const previewUrl = imageUrl;

    return (
        <div>
            <label className="block text-sm font-medium text-black mb-1">{label}</label>
            <input type="file" accept="image/*" onChange={e => e.target.files && onUpload(e.target.files[0])} disabled={uploading} className="w-full text-sm text-gray-500 file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-sm file:font-semibold file:bg-gray-200 file:text-black hover:file:bg-gray-300" />
            {uploading && <div className="w-full bg-gray-200 rounded-full h-1.5 mt-2"><div className="bg-gray-800 h-1.5 rounded-full" style={{ width: `${progress}%` }}></div></div>}
            {previewUrl && !uploading && (
                <div className="mt-2 relative inline-block">
                    <img src={previewUrl} alt="Preview" className="h-20 w-auto border rounded-md p-1 bg-white object-cover" />
                    <button onClick={onRemove} className="absolute -top-2 -right-2 bg-red-500 text-white p-1 rounded-full"><TrashIcon className="h-3 w-3" /></button>
                </div>
            )}
        </div>
    );
}

const ColorControl: React.FC<{
    label: string;
    setting?: ColorSetting;
    onChange: (newSetting: ColorSetting) => void;
}> = ({ label, setting, onChange }) => {
    const { t } = useLanguage();
    const currentSetting = setting || { type: 'solid', color1: '#ffffff' };
    
    return (
        <div className="space-y-3 p-3 border rounded-md bg-gray-50/50">
            <label className="block text-sm font-semibold text-black">{label}</label>
            <div className="flex items-center gap-4 text-sm">
                 <label className='text-black'><input type="radio" value="solid" checked={currentSetting.type === 'solid'} onChange={() => onChange({ ...currentSetting, type: 'solid' })} className="ml-1"/> {t('solidColor')}</label>
                 <label className='text-black'><input type="radio" value="gradient" checked={currentSetting.type === 'gradient'} onChange={() => onChange({ ...currentSetting, type: 'gradient' })} className="ml-1"/> {t('gradient')}</label>
            </div>
            <div className="flex items-center gap-2">
                <input type="color" value={currentSetting.color1 || '#ffffff'} onChange={(e) => onChange({ ...currentSetting, color1: e.target.value })} className="w-full h-10 p-1 border-none rounded bg-white cursor-pointer"/>
                {currentSetting.type === 'gradient' && (
                    <input type="color" value={currentSetting.color2 || '#ffffff'} onChange={(e) => onChange({ ...currentSetting, color2: e.target.value })} className="w-full h-10 p-1 border-none rounded bg-white cursor-pointer"/>
                )}
            </div>
        </div>
    );
}


const PersonalPageEditor: React.FC = () => {
    const { user } = useAuth();
    const { saveDoc } = useDb();
    const { data: pageCustomizationSettings = [], isLoading: settingsLoading } = usePageCustomizationSettings();
    const { data: funnels = [], isLoading: funnelsLoading } = useFunnels();
    const { t } = useLanguage();
    const { showNotification } = useNotification();
    const { showConfirmation } = useConfirmationModal();
    
    const [settings, setSettings] = useState<PageCustomizationSettings | null>(null);
    const [isSaving, setIsSaving] = useState(false);
    const [activeLang, setActiveLang] = useState<Language>('ar');
    const [uploadingState, setUploadingState] = useState<Record<string, { inProgress: boolean, progress: number }>>({});

    const loading = settingsLoading || funnelsLoading;

    useEffect(() => {
        if (!loading && user) {
             const userSettings = pageCustomizationSettings.find(s => s.ownerId === user.id);
             const defaultSettings: PageCustomizationSettings = {
                ownerId: user.id,
                pageBackground: { type: 'solid', color1: '#111827' }, // Dark default for creative look
                cardBackground: { type: 'solid', color1: '#ffffff' },
                buttonBackground: { type: 'gradient', color1: '#8b5cf6', color2: '#6366f1', direction: 'to bottom right' },
                backgroundOverlayOpacity: 0.3,
                textColor: '#ffffff',
                personalPageTextColor: '#ffffff',
                personalPageAccentColor: '#FBBF24',
                isPersonalPageBotEnabled: false,
                personalPageServices: [],
                personalPageTestimonials: []
             };
             setSettings({ ...defaultSettings, ...userSettings });
        }
    }, [loading, user, pageCustomizationSettings]);


    const handleSave = async () => {
        if (!settings) return;
        showConfirmation(t('confirmSave'), async () => {
            setIsSaving(true);
            try {
                // Check for existing record by ownerId if ID is missing to prevent duplicate key error
                let currentId = settings.id;
                if (!currentId && user?.id) {
                    const { data: existing } = await supabase
                        .from('page_customization_settings')
                        .select('id')
                        .eq('owner_id', user.id)
                        .maybeSingle();
                    
                    if (existing) {
                        currentId = existing.id;
                    }
                }

                const payload = { ...settings, id: currentId };

                const savedData = await saveDoc('pageCustomizationSettings', payload);
                if (savedData) {
                    setSettings(savedData);
                }
                showNotification(t('saveSuccess'), 'success');
                
                // Refresh
                setTimeout(() => {
                    window.location.reload();
                }, 1000);

            } catch (e: any) {
                console.error("Save failed:", e);
                showNotification(t('saveFailed', { error: e.message || String(e) }), 'error');
                setIsSaving(false);
            }
        });
    };

     const handleImageAction = async (
        id: string,
        action: 'upload' | 'remove',
        file?: File
    ) => {
        if (!settings) return;
        setUploadingState(prev => ({ ...prev, [id]: { inProgress: true, progress: 0 } }));
        
        let currentUrl: string | undefined;
        // Handle direct settings fields
        currentUrl = (settings as any)[id];

        try {
            if (action === 'remove') {
                if (currentUrl) await deleteFileByUrl(currentUrl);
                setSettings(p => p ? ({...p, [id]: undefined}) : null);
                showNotification(t('imageRemoveSuccess'), 'success');
            } else if (file) {
                 if (currentUrl) await deleteFileByUrl(currentUrl);
                 const newUrl = await uploadFile(file, `personal-page-assets/${user?.id}/`, (p) => {
                     setUploadingState(prev => ({...prev, [id]: { inProgress: true, progress: p}}))
                 }, 'images');
                 
                 setSettings(p => p ? ({...p, [id]: newUrl}) : null);
                 showNotification(t('imageUploadSuccess'), 'success');
            }
        } catch (e: any) {
             showNotification(t('uploadFailed', { error: e.message }), 'error');
        } finally {
             setUploadingState(prev => ({...prev, [id]: { inProgress: false, progress: 0}}));
        }
    };

    const handleTestimonialImage = async (testimonialIndex: number, action: 'upload' | 'remove', file?: File) => {
        if (!settings || !settings.personalPageTestimonials) return;
        const testimonialId = settings.personalPageTestimonials[testimonialIndex].id;
        const uniqueKey = `testimonial_avatar_${testimonialId}`;

        setUploadingState(prev => ({ ...prev, [uniqueKey]: { inProgress: true, progress: 0 } }));
        
        const currentTestimonial = settings.personalPageTestimonials[testimonialIndex];
        const currentUrl = currentTestimonial.avatarId;

        try {
            if (action === 'remove') {
                if (currentUrl) await deleteFileByUrl(currentUrl);
                const updatedTestimonials = [...settings.personalPageTestimonials];
                updatedTestimonials[testimonialIndex] = { ...currentTestimonial, avatarId: undefined };
                setSettings({ ...settings, personalPageTestimonials: updatedTestimonials });
                showNotification(t('imageRemoveSuccess'), 'success');
            } else if (file) {
                if (currentUrl) await deleteFileByUrl(currentUrl);
                const newUrl = await uploadFile(file, `personal-page-testimonials/${user?.id}/`, (p) => {
                    setUploadingState(prev => ({...prev, [uniqueKey]: { inProgress: true, progress: p}}))
                }, 'images');

                const updatedTestimonials = [...settings.personalPageTestimonials];
                updatedTestimonials[testimonialIndex] = { ...currentTestimonial, avatarId: newUrl };
                setSettings({ ...settings, personalPageTestimonials: updatedTestimonials });
                showNotification(t('imageUploadSuccess'), 'success');
            }
        } catch (e: any) {
             showNotification(t('uploadFailed', { error: e.message }), 'error');
        } finally {
             setUploadingState(prev => ({...prev, [uniqueKey]: { inProgress: false, progress: 0}}));
        }
    }

    // Array Helpers
    const addService = () => {
        const newService: PersonalPageService = { id: `svc_${Date.now()}`, icon: 'StarIcon', title: { ar: '', en: '', ku: '', tr: '' }, description: { ar: '', en: '', ku: '', tr: '' } };
        setSettings(s => s ? ({ ...s, personalPageServices: [...(s.personalPageServices || []), newService] }) : null);
    };
    const updateService = (id: string, field: keyof PersonalPageService, value: any) => {
        setSettings(s => s ? ({ ...s, personalPageServices: s.personalPageServices?.map(svc => svc.id === id ? { ...svc, [field]: value } : svc) }) : null);
    };
    const removeService = (id: string) => {
        setSettings(s => s ? ({ ...s, personalPageServices: s.personalPageServices?.filter(svc => svc.id !== id) }) : null);
    };

    const addTestimonial = () => {
        const newTestimonial: PersonalPageTestimonial = { id: `test_${Date.now()}`, name: { ar: '', en: '', ku: '', tr: '' }, role: { ar: '', en: '', ku: '', tr: '' }, content: { ar: '', en: '', ku: '', tr: '' } };
        setSettings(s => s ? ({ ...s, personalPageTestimonials: [...(s.personalPageTestimonials || []), newTestimonial] }) : null);
    };
    const updateTestimonial = (id: string, field: keyof PersonalPageTestimonial, value: any) => {
        setSettings(s => s ? ({ ...s, personalPageTestimonials: s.personalPageTestimonials?.map(t => t.id === id ? { ...t, [field]: value } : t) }) : null);
    };
    const removeTestimonial = (id: string) => {
        setSettings(s => s ? ({ ...s, personalPageTestimonials: s.personalPageTestimonials?.filter(t => t.id !== id) }) : null);
    };


    if (loading || !settings) return <p>{t('loading')}</p>;
    
    const myFunnels = funnels.filter(f => f.ownerId === user?.id);

    return (
        <div className="flex flex-col lg:flex-row h-screen bg-gray-100 overflow-hidden">
             {/* Controls Panel */}
            <div className="w-full lg:w-[500px] bg-white p-4 border-r overflow-y-auto flex-shrink-0 shadow-xl z-10">
                <div className="flex justify-between items-center mb-4 sticky top-0 bg-white py-2 z-20">
                    <h2 className="text-2xl font-bold text-black">{t('personalPageEditorTitle')}</h2>
                    <button onClick={handleSave} disabled={isSaving} className="px-4 py-2 bg-gray-800 text-white rounded-md hover:bg-gray-900 disabled:bg-gray-400">
                        {isSaving ? t('saving') : t('save')}
                    </button>
                </div>
                
                <LanguageTabs activeLang={activeLang} setActiveLang={setActiveLang} />

                <div className="space-y-4 pb-10">
                    {/* Styling */}
                    <details className="bg-gray-50 p-4 rounded-lg border">
                        <summary className="font-bold text-lg cursor-pointer text-black">{t('personalPageStyling')}</summary>
                        <div className="mt-4 space-y-4">
                             <ColorControl label={t('pageBackground')} setting={settings.personalPageBackgroundColor} onChange={val => setSettings(s => s ? ({...s, personalPageBackgroundColor: val}) : null)} />
                             <div>
                                <label className="block text-sm font-medium text-black">{t('textColor')}</label>
                                <input type="color" value={settings.personalPageTextColor || '#ffffff'} onChange={e => setSettings(s => s ? ({...s, personalPageTextColor: e.target.value}) : null)} className="w-full h-10 p-1 border-none rounded bg-white cursor-pointer"/>
                             </div>
                             <div>
                                <label className="block text-sm font-medium text-black">{t('accentColor')}</label>
                                <input type="color" value={settings.personalPageAccentColor || '#FBBF24'} onChange={e => setSettings(s => s ? ({...s, personalPageAccentColor: e.target.value}) : null)} className="w-full h-10 p-1 border-none rounded bg-white cursor-pointer"/>
                             </div>
                        </div>
                    </details>

                    {/* Hero Section */}
                    <details className="bg-gray-50 p-4 rounded-lg border">
                        <summary className="font-bold text-lg cursor-pointer text-black">{t('personalPageHeroSection')}</summary>
                        <div className="mt-4 space-y-4">
                            <ImageUploader 
                                label={t('pageLogo')} 
                                imageUrl={settings.personalPageLogoId} 
                                onUpload={f => handleImageAction('personalPageLogoId', 'upload', f)} 
                                onRemove={() => handleImageAction('personalPageLogoId', 'remove')}
                                uploading={uploadingState['personalPageLogoId']?.inProgress}
                                progress={uploadingState['personalPageLogoId']?.progress}
                            />
                            <ImageUploader 
                                label={t('heroImageLabel')} 
                                imageUrl={settings.profileImageId} 
                                onUpload={f => handleImageAction('profileImageId', 'upload', f)} 
                                onRemove={() => handleImageAction('profileImageId', 'remove')}
                                uploading={uploadingState['profileImageId']?.inProgress}
                                progress={uploadingState['profileImageId']?.progress}
                            />
                            <LocalizedInput label={t('heroHeadline')} value={settings.profileHeroHeadline} onChange={v => setSettings(s => s ? ({...s, profileHeroHeadline: v}) : null)} activeLang={activeLang} hint={t('heroHeadlineHint')} />
                            <LocalizedInput label={t('subheadline')} value={settings.profileHeroSubheadline} onChange={v => setSettings(s => s ? ({...s, profileHeroSubheadline: v}) : null)} activeLang={activeLang} isTextarea />
                            <LocalizedInput label={t('ctaButtonText')} value={settings.profileCtaText} onChange={v => setSettings(s => s ? ({...s, profileCtaText: v}) : null)} activeLang={activeLang} />
                            <LocalizedInput label={t('benefit1')} value={settings.profileBenefit1} onChange={v => setSettings(s => s ? ({...s, profileBenefit1: v}) : null)} activeLang={activeLang} />
                            <LocalizedInput label={t('benefit2')} value={settings.profileBenefit2} onChange={v => setSettings(s => s ? ({...s, profileBenefit2: v}) : null)} activeLang={activeLang} />
                        </div>
                    </details>

                    {/* About Me Section */}
                    <details className="bg-gray-50 p-4 rounded-lg border">
                        <summary className="font-bold text-lg cursor-pointer text-black">{t('aboutMeSection')}</summary>
                        <div className="mt-4 space-y-4">
                            <ImageUploader 
                                label={t('aboutImage')} 
                                imageUrl={settings.personalPageAboutImageId} 
                                onUpload={f => handleImageAction('personalPageAboutImageId', 'upload', f)} 
                                onRemove={() => handleImageAction('personalPageAboutImageId', 'remove')}
                                uploading={uploadingState['personalPageAboutImageId']?.inProgress}
                                progress={uploadingState['personalPageAboutImageId']?.progress}
                            />
                            <LocalizedInput label={t('aboutMeTitle')} value={settings.personalPageAboutTitle} onChange={v => setSettings(s => s ? ({...s, personalPageAboutTitle: v}) : null)} activeLang={activeLang} />
                            <LocalizedInput label={t('aboutMeText')} value={settings.personalPageAboutText} onChange={v => setSettings(s => s ? ({...s, personalPageAboutText: v}) : null)} activeLang={activeLang} isTextarea rows={5} />
                        </div>
                    </details>

                    {/* Services Section */}
                    <details className="bg-gray-50 p-4 rounded-lg border">
                        <summary className="font-bold text-lg cursor-pointer text-black">{t('servicesSection')}</summary>
                        <div className="mt-4 space-y-4">
                            <LocalizedInput label={t('servicesTitle')} value={settings.personalPageServicesTitle} onChange={v => setSettings(s => s ? ({...s, personalPageServicesTitle: v}) : null)} activeLang={activeLang} />
                            <ImageUploader 
                                label={t('servicesImage')} 
                                imageUrl={settings.personalPageServicesImageId} 
                                onUpload={f => handleImageAction('personalPageServicesImageId', 'upload', f)} 
                                onRemove={() => handleImageAction('personalPageServicesImageId', 'remove')}
                                uploading={uploadingState['personalPageServicesImageId']?.inProgress}
                                progress={uploadingState['personalPageServicesImageId']?.progress}
                            />
                            
                            {settings.personalPageServices?.map((service, index) => (
                                <div key={service.id} className="p-3 bg-white border rounded-md space-y-3">
                                    <div className="flex justify-between">
                                        <span className="font-semibold text-black">Service {index + 1}</span>
                                        <button onClick={() => removeService(service.id)} className="text-red-500"><TrashIcon /></button>
                                    </div>
                                    <div>
                                        <label className="text-xs text-gray-500 block mb-1">{t('serviceIcon')}</label>
                                        <select value={service.icon} onChange={e => updateService(service.id, 'icon', e.target.value)} className="w-full p-2 border rounded bg-white text-black">
                                            {iconList.map(i => <option key={i} value={i}>{i}</option>)}
                                        </select>
                                    </div>
                                    <LocalizedInput label={t('serviceTitle')} value={service.title} onChange={v => updateService(service.id, 'title', v)} activeLang={activeLang} />
                                    <LocalizedInput label={t('serviceDescription')} value={service.description} onChange={v => updateService(service.id, 'description', v)} activeLang={activeLang} isTextarea />
                                </div>
                            ))}
                            <button onClick={addService} className="flex items-center gap-2 text-indigo-600 font-semibold"><PlusIcon className="h-4 w-4" /> {t('addService')}</button>
                        </div>
                    </details>

                    {/* Testimonials Section */}
                    <details className="bg-gray-50 p-4 rounded-lg border">
                        <summary className="font-bold text-lg cursor-pointer text-black">{t('testimonialsSection')}</summary>
                        <div className="mt-4 space-y-4">
                            <LocalizedInput label={t('testimonialsTitleLabel')} value={settings.personalPageTestimonialsTitle} onChange={v => setSettings(s => s ? ({...s, personalPageTestimonialsTitle: v}) : null)} activeLang={activeLang} />
                            
                            {settings.personalPageTestimonials?.map((testi, index) => (
                                <div key={testi.id} className="p-3 bg-white border rounded-md space-y-3">
                                    <div className="flex justify-between">
                                        <span className="font-semibold text-black">{t('testimonial')} {index + 1}</span>
                                        <button onClick={() => removeTestimonial(testi.id)} className="text-red-500"><TrashIcon /></button>
                                    </div>
                                    <ImageUploader 
                                        label={t('testimonialAvatar')} 
                                        imageUrl={testi.avatarId} 
                                        onUpload={f => handleTestimonialImage(index, 'upload', f)}
                                        onRemove={() => handleTestimonialImage(index, 'remove')}
                                        uploading={uploadingState[`testimonial_avatar_${testi.id}`]?.inProgress}
                                        progress={uploadingState[`testimonial_avatar_${testi.id}`]?.progress}
                                    />
                                    <LocalizedInput label={t('testimonialPersonName')} value={testi.name} onChange={v => updateTestimonial(testi.id, 'name', v)} activeLang={activeLang} />
                                    <LocalizedInput label={t('testimonialPersonRole')} value={testi.role} onChange={v => updateTestimonial(testi.id, 'role', v)} activeLang={activeLang} />
                                    <LocalizedInput label={t('testimonialContent')} value={testi.content} onChange={v => updateTestimonial(testi.id, 'content', v)} activeLang={activeLang} isTextarea />
                                </div>
                            ))}
                            <button onClick={addTestimonial} className="flex items-center gap-2 text-indigo-600 font-semibold"><PlusIcon className="h-4 w-4" /> {t('addTestimonialButton')}</button>
                        </div>
                    </details>

                    {/* Social & Links Section */}
                    <details className="bg-gray-50 p-4 rounded-lg border">
                        <summary className="font-bold text-lg cursor-pointer text-black">{t('socialMediaLinks')}</summary>
                        <div className="mt-4 space-y-4">
                            <div>
                                <label className="block text-sm font-medium text-black mb-1">{t('facebookPageUrl')}</label>
                                <input type="text" value={settings.personalPageFacebookUrl || ''} onChange={e => setSettings(s => s ? ({...s, personalPageFacebookUrl: e.target.value}) : null)} className="w-full p-2 border rounded bg-white text-black" placeholder="https://facebook.com/..." />
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-black mb-1">{t('instagramPageUrl')}</label>
                                <input type="text" value={settings.personalPageInstagramUrl || ''} onChange={e => setSettings(s => s ? ({...s, personalPageInstagramUrl: e.target.value}) : null)} className="w-full p-2 border rounded bg-white text-black" placeholder="https://instagram.com/..." />
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-black mb-1">{t('tiktokUrl')}</label>
                                <input type="text" value={settings.personalPageTiktokUrl || ''} onChange={e => setSettings(s => s ? ({...s, personalPageTiktokUrl: e.target.value}) : null)} className="w-full p-2 border rounded bg-white text-black" placeholder="https://tiktok.com/..." />
                            </div>
                            
                            <hr className="my-4"/>
                            <h4 className="font-semibold text-black mb-2">{t('floatingCta')}</h4>
                            <LocalizedInput label={t('floatingCtaText')} value={settings.personalPageFloatingCtaText} onChange={v => setSettings(s => s ? ({...s, personalPageFloatingCtaText: v}) : null)} activeLang={activeLang} />
                            <div>
                                <label className="block text-sm font-medium text-black mb-1">{t('floatingCtaFunnel')}</label>
                                <select 
                                    value={settings.personalPageCtaFunnelId || ''} 
                                    onChange={e => setSettings(s => s ? ({...s, personalPageCtaFunnelId: e.target.value}) : null)}
                                    className="w-full p-2 border rounded bg-white text-black"
                                >
                                    <option value="">{t('selectFunnel')}</option>
                                    {myFunnels.map(f => <option key={f.id} value={f.id}>{f.name}</option>)}
                                </select>
                            </div>
                        </div>
                    </details>

                    {/* Personal Bot Section */}
                    <details className="bg-gray-50 p-4 rounded-lg border">
                        <summary className="font-bold text-lg cursor-pointer text-black">{t('personalPageChatbot')}</summary>
                        <div className="mt-4 space-y-4">
                            <label className="flex items-center space-x-3 rtl:space-x-reverse cursor-pointer">
                                <input 
                                    type="checkbox" 
                                    checked={settings.isPersonalPageBotEnabled || false} 
                                    onChange={e => setSettings(s => s ? ({...s, isPersonalPageBotEnabled: e.target.checked}) : null)}
                                    className="w-5 h-5 rounded border-gray-300 text-indigo-600 focus:ring-indigo-500"
                                />
                                <span className="text-black font-medium">{t('activated')}</span>
                            </label>
                            
                            {settings.isPersonalPageBotEnabled && (
                                <>
                                    <LocalizedInput label={t('botNameLabel')} value={settings.personalPageBotName} onChange={v => setSettings(s => s ? ({...s, personalPageBotName: v}) : null)} activeLang={activeLang} />
                                    <LocalizedInput label={t('botWelcomeMessageLabel')} value={settings.personalPageBotWelcomeMessage} onChange={v => setSettings(s => s ? ({...s, personalPageBotWelcomeMessage: v}) : null)} activeLang={activeLang} isTextarea />
                                    <LocalizedInput label={t('personalPageBotInstructionsLabel')} value={settings.personalPageBotInstructions} onChange={v => setSettings(s => s ? ({...s, personalPageBotInstructions: v}) : null)} activeLang={activeLang} isTextarea rows={5} hint={t('personalPageBotInstructionsHint')} />
                                </>
                            )}
                        </div>
                    </details>
                </div>
            </div>

            {/* Preview Panel */}
            <div className="flex-1 bg-gray-200 overflow-hidden flex flex-col">
                <div className="bg-gray-800 text-white text-center py-2 text-sm font-medium shadow-md z-10">
                    {t('livePreview')}
                </div>
                <div className="flex-1 overflow-y-auto">
                     <IntroPage 
                        settings={settings} 
                        isPreview={true} 
                        owner={user} 
                        allFunnels={myFunnels} 
                        onProceed={() => {}} // Dummy function for preview
                    />
                </div>
            </div>
        </div>
    );
};

export default PersonalPageEditor;
