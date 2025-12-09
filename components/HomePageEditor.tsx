
import React, { useState, useEffect } from 'react';
import { useAuth, useDb, uploadFile, deleteFileByUrl } from './Auth';
import { useHomePageSettings } from '../hooks/useSupabase';
import { HomePageSettings, Feature, HowItWorksStep, Testimonial, PricingPlan, FAQItem, Language, LocalizedString, LocalizedStringArray, TrustedByLogo } from '../types';
import { useLanguage } from '../i18n/LanguageContext';
import { useNotification } from '../contexts/NotificationContext';
import { useConfirmationModal } from '../contexts/ConfirmationModalContext';
import { iconList, PlusIcon, TrashIcon, CloseIcon, EditIcon } from './Icons';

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
    value: LocalizedString;
    onChange: (newValue: LocalizedString) => void;
    activeLang: Language;
    isTextarea?: boolean;
    rows?: number;
    hint?: string;
}> = ({ label, value, onChange, activeLang, isTextarea = false, rows, hint }) => {
    const Component = isTextarea ? 'textarea' : 'input';
    const inputClasses = "w-full p-2 border border-gray-300 rounded bg-white text-black";
    const safeValue = value || { ar: '', en: '', ku: '', tr: '' };
    return (
        <div>
            <label className="block text-sm font-medium text-black mb-1">{label}</label>
            <Component
                value={safeValue[activeLang] || ''}
                onChange={e => onChange({ ...safeValue, [activeLang]: e.target.value })}
                className={inputClasses}
                rows={isTextarea ? (rows || 3) : undefined}
            />
             {hint && <p className="text-xs text-gray-500 mt-1">{hint}</p>}
        </div>
    );
};

const LocalizedTextarea: React.FC<{
    label: string;
    value: LocalizedStringArray;
    onChange: (newValue: LocalizedStringArray) => void;
    activeLang: Language;
    hint?: string;
}> = ({ label, value, onChange, activeLang, hint }) => {
    const inputClasses = "w-full p-2 border border-gray-300 rounded bg-white text-black";
    const safeValue = value || { ar: [], en: [], ku: [], tr: [] };
    return (
        <div>
            <label className="block text-sm font-medium text-black mb-1">{label}</label>
            <textarea
                value={(safeValue[activeLang] || []).join('\n')}
                onChange={e => onChange({ ...safeValue, [activeLang]: e.target.value.split('\n') })}
                className={inputClasses}
                rows={4}
            />
            {hint && <p className="text-xs text-gray-500 mt-1">{hint}</p>}
        </div>
    )
}

const ImageUploader: React.FC<{
    label: string,
    imageUrl: string,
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
                    <img src={previewUrl} alt="Preview" className="h-20 w-auto border rounded-md p-1 bg-white object-contain" />
                    <button onClick={onRemove} className="absolute -top-2 -right-2 bg-red-500 text-white p-1 rounded-full"><TrashIcon className="h-3 w-3" /></button>
                </div>
            )}
        </div>
    );
};

const HomePageEditor: React.FC = () => {
    const { user } = useAuth();
    const { saveDoc } = useDb();
    const { data: homePageSettings = {}, isLoading: dbLoading } = useHomePageSettings();
    const { t } = useLanguage();
    const { showNotification } = useNotification();
    const { showConfirmation } = useConfirmationModal();
    
    const [settings, setSettings] = useState<HomePageSettings>({} as any);
    const [isSaving, setIsSaving] = useState(false);
    const [activeLang, setActiveLang] = useState<Language>('ar');
    const [uploadingState, setUploadingState] = useState<Record<string, { inProgress: boolean, progress: number }>>({});

    useEffect(() => {
        if (!dbLoading) {
            setSettings(homePageSettings as HomePageSettings);
        }
    }, [dbLoading, homePageSettings]);

    const handleSave = async () => {
        showConfirmation(t('confirmSave'), async () => {
            setIsSaving(true);
            try {
                await saveDoc('homePageSettings', settings);
                showNotification(t('saveSuccess'), 'success');
                
                // Refresh
                setTimeout(() => {
                    window.location.reload();
                }, 1000);

            } catch (e: any) {
                showNotification(t('saveFailed', { error: e.message }), 'error');
                setIsSaving(false);
            }
        });
    };

    const handleImageAction = async (field: keyof HomePageSettings, action: 'upload' | 'remove', file?: File) => {
        setUploadingState(prev => ({ ...prev, [field]: { inProgress: true, progress: 0 } }));
        const currentUrl = settings[field] as string;

        try {
            if (action === 'remove') {
                if (currentUrl) await deleteFileByUrl(currentUrl);
                setSettings(p => ({...p, [field]: ''}));
                showNotification(t('imageRemoveSuccess'), 'success');
            } else if (file) {
                 if (currentUrl) await deleteFileByUrl(currentUrl);
                 const newUrl = await uploadFile(file, `home-assets/${user?.id}/`, (p) => {
                     setUploadingState(prev => ({...prev, [field]: { inProgress: true, progress: p}}))
                 }, 'images');
                 
                 setSettings(p => ({...p, [field]: newUrl}));
                 showNotification(t('imageUploadSuccess'), 'success');
            }
        } catch (e: any) {
             showNotification(t('uploadFailed', { error: e.message }), 'error');
        } finally {
             setUploadingState(prev => ({...prev, [field]: { inProgress: false, progress: 0}}));
        }
    };

    const handleArrayChange = (field: keyof HomePageSettings, index: number, subField: string, value: any) => {
        setSettings(prev => {
            const arr = [...(prev[field] as any[]) || []];
            arr[index] = { ...arr[index], [subField]: value };
            return { ...prev, [field]: arr };
        });
    };

    const addItem = (field: keyof HomePageSettings, item: any) => {
        setSettings(prev => ({ ...prev, [field]: [...(prev[field] as any[] || []), item] }));
    };

    const removeItem = (field: keyof HomePageSettings, index: number) => {
        setSettings(prev => ({ ...prev, [field]: (prev[field] as any[]).filter((_, i) => i !== index) }));
    };

    if (dbLoading) return <div className="text-center p-10">{t('loading')}</div>;

    const emptyLoc: LocalizedString = { ar: '', en: '', ku: '', tr: '' };

    return (
        <div className="space-y-8 max-w-5xl mx-auto pb-20">
            <div className="flex justify-between items-center sticky top-0 bg-gray-100 py-4 z-20 border-b border-gray-200">
                <h2 className="text-3xl font-bold text-black">{t('editHomePageTitle')}</h2>
                <div className="flex gap-4">
                    <button onClick={handleSave} disabled={isSaving} className="px-6 py-2 bg-gray-900 text-white rounded-lg hover:bg-black disabled:bg-gray-400 font-bold shadow-md transition">
                        {isSaving ? t('saving') : t('save')}
                    </button>
                </div>
            </div>

            <LanguageTabs activeLang={activeLang} setActiveLang={setActiveLang} />

            <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-200">
                <h3 className="text-xl font-bold text-black mb-4 border-b pb-2">{t('heroSection')}</h3>
                <div className="space-y-4">
                    <LocalizedInput label={t('heroTitleLabel')} value={settings.heroTitle} onChange={v => setSettings(s => ({...s, heroTitle: v}))} activeLang={activeLang} />
                    <LocalizedInput label={t('heroSubtitleLabel')} value={settings.heroSubtitle} onChange={v => setSettings(s => ({...s, heroSubtitle: v}))} activeLang={activeLang} isTextarea />
                    <LocalizedInput label={t('heroButtonTextLabel')} value={settings.heroButtonText} onChange={v => setSettings(s => ({...s, heroButtonText: v}))} activeLang={activeLang} />
                </div>
            </div>

            {/* Trusted By Logos */}
            <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-200">
                <h3 className="text-xl font-bold text-black mb-4 border-b pb-2">{t('trustedBySection')}</h3>
                <LocalizedInput label={t('trustedByTitleLabel')} value={settings.trustedByTitle} onChange={v => setSettings(s => ({...s, trustedByTitle: v}))} activeLang={activeLang} />
                
                <h4 className="font-semibold mt-4 mb-2 text-black">{t('manageLogos')}</h4>
                <div className="space-y-4">
                    {settings.trustedByLogos?.map((logo, i) => (
                        <div key={logo.id} className="p-4 border rounded-lg bg-gray-50 flex flex-col md:flex-row gap-4 items-start">
                            <div className="flex-1">
                                <label className="block text-xs font-bold text-gray-500 mb-1">{t('logoName')}</label>
                                <input type="text" value={logo.name} onChange={e => handleArrayChange('trustedByLogos', i, 'name', e.target.value)} className="w-full p-2 border rounded text-black"/>
                            </div>
                            <div className="flex-1">
                                <label className="block text-xs font-bold text-gray-500 mb-1">{t('logoImage')}</label>
                                <input type="text" value={logo.logoUrl} onChange={e => handleArrayChange('trustedByLogos', i, 'logoUrl', e.target.value)} className="w-full p-2 border rounded text-black font-mono text-sm" placeholder="https://..."/>
                                {logo.logoUrl && <img src={logo.logoUrl} className="h-8 mt-2 object-contain" alt="preview"/>}
                            </div>
                            <button onClick={() => removeItem('trustedByLogos', i)} className="text-red-500 mt-6"><TrashIcon /></button>
                        </div>
                    ))}
                    <button onClick={() => addItem('trustedByLogos', { id: Date.now().toString(), name: '', logoUrl: '' })} className="flex items-center gap-2 text-indigo-600 font-bold text-sm">
                        <PlusIcon className="w-4 h-4" /> {t('addLogo')}
                    </button>
                </div>
            </div>

            <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-200">
                <h3 className="text-xl font-bold text-black mb-4 border-b pb-2">{t('aboutUs')}</h3>
                <div className="space-y-4">
                    <LocalizedInput label={t('aboutTitleLabel')} value={settings.aboutTitle} onChange={v => setSettings(s => ({...s, aboutTitle: v}))} activeLang={activeLang} />
                    <LocalizedInput label={t('aboutDescriptionLabel')} value={settings.aboutDescription} onChange={v => setSettings(s => ({...s, aboutDescription: v}))} activeLang={activeLang} isTextarea rows={5} />
                </div>
            </div>

            {/* Features */}
            <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-200">
                <h3 className="text-xl font-bold text-black mb-4 border-b pb-2">{t('featuresSection')}</h3>
                <LocalizedInput label={t('homeFeaturesTitle')} value={settings.featuresTitle} onChange={v => setSettings(s => ({...s, featuresTitle: v}))} activeLang={activeLang} />
                
                <div className="mt-4 space-y-4">
                    {settings.features?.map((feature, i) => (
                        <div key={feature.id} className="p-4 border rounded-lg bg-gray-50 relative group">
                            <button onClick={() => removeItem('features', i)} className="absolute top-2 left-2 text-red-400 hover:text-red-600 opacity-0 group-hover:opacity-100 transition"><TrashIcon /></button>
                            <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
                                <div className="md:col-span-2">
                                    <label className="block text-xs font-bold text-gray-500 mb-1">{t('serviceIcon')}</label>
                                    <select value={feature.icon} onChange={e => handleArrayChange('features', i, 'icon', e.target.value)} className="w-full p-2 border rounded bg-white text-black">
                                        {iconList.map(icon => <option key={icon} value={icon}>{icon}</option>)}
                                    </select>
                                </div>
                                <div className="md:col-span-5">
                                    <LocalizedInput label={t('featureTitle')} value={feature.title} onChange={v => handleArrayChange('features', i, 'title', v)} activeLang={activeLang} />
                                </div>
                                <div className="md:col-span-5">
                                    <LocalizedInput label={t('featureDescription')} value={feature.description} onChange={v => handleArrayChange('features', i, 'description', v)} activeLang={activeLang} isTextarea rows={2}/>
                                </div>
                            </div>
                        </div>
                    ))}
                    <button onClick={() => addItem('features', { id: Date.now().toString(), icon: 'StarIcon', title: emptyLoc, description: emptyLoc })} className="flex items-center gap-2 text-indigo-600 font-bold text-sm">
                        <PlusIcon className="w-4 h-4" /> {t('addFeature')}
                    </button>
                </div>
            </div>

            {/* How It Works */}
            <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-200">
                <h3 className="text-xl font-bold text-black mb-4 border-b pb-2">{t('howItWorksSection')}</h3>
                <LocalizedInput label={t('howItWorksTitleLabel')} value={settings.howItWorksTitle} onChange={v => setSettings(s => ({...s, howItWorksTitle: v}))} activeLang={activeLang} />
                <LocalizedInput label={t('howItWorksSubtitleLabel')} value={settings.howItWorksSubtitle} onChange={v => setSettings(s => ({...s, howItWorksSubtitle: v}))} activeLang={activeLang} isTextarea />

                <div className="mt-4 space-y-4">
                    {settings.howItWorksSteps?.map((step, i) => (
                        <div key={step.id} className="p-4 border rounded-lg bg-gray-50 relative group">
                            <button onClick={() => removeItem('howItWorksSteps', i)} className="absolute top-2 left-2 text-red-400 hover:text-red-600 opacity-0 group-hover:opacity-100 transition"><TrashIcon /></button>
                            <span className="absolute top-2 right-2 bg-gray-200 text-gray-600 w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold">{i+1}</span>
                            
                            <div className="grid grid-cols-1 md:grid-cols-12 gap-4 mt-4">
                                <div className="md:col-span-2">
                                    <label className="block text-xs font-bold text-gray-500 mb-1">{t('serviceIcon')}</label>
                                    <select value={step.icon} onChange={e => handleArrayChange('howItWorksSteps', i, 'icon', e.target.value)} className="w-full p-2 border rounded bg-white text-black">
                                        {iconList.map(icon => <option key={icon} value={icon}>{icon}</option>)}
                                    </select>
                                </div>
                                <div className="md:col-span-5">
                                    <LocalizedInput label={t('howItWorksStepTitle')} value={step.title} onChange={v => handleArrayChange('howItWorksSteps', i, 'title', v)} activeLang={activeLang} />
                                </div>
                                <div className="md:col-span-5">
                                    <LocalizedInput label={t('howItWorksStepDescription')} value={step.description} onChange={v => handleArrayChange('howItWorksSteps', i, 'description', v)} activeLang={activeLang} isTextarea rows={2}/>
                                </div>
                            </div>
                        </div>
                    ))}
                    <button onClick={() => addItem('howItWorksSteps', { id: Date.now().toString(), icon: 'CheckCircleIcon', title: emptyLoc, description: emptyLoc })} className="flex items-center gap-2 text-indigo-600 font-bold text-sm">
                        <PlusIcon className="w-4 h-4" /> {t('addHowItWorksStepButton')}
                    </button>
                </div>
            </div>

            {/* Dashboard Preview */}
            <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-200">
                <h3 className="text-xl font-bold text-black mb-4 border-b pb-2">Dashboard Preview Section</h3>
                <LocalizedInput label="Section Title" value={settings.dashboardPreviewTitle} onChange={v => setSettings(s => ({...s, dashboardPreviewTitle: v}))} activeLang={activeLang} />
                <LocalizedInput label="Section Subtitle" value={settings.dashboardPreviewSubtitle} onChange={v => setSettings(s => ({...s, dashboardPreviewSubtitle: v}))} activeLang={activeLang} isTextarea />
                <div className="mt-4">
                    <ImageUploader 
                        label="Dashboard Image" 
                        imageUrl={settings.dashboardPreviewImageId} 
                        onUpload={f => handleImageAction('dashboardPreviewImageId', 'upload', f)} 
                        onRemove={() => handleImageAction('dashboardPreviewImageId', 'remove')} 
                        uploading={uploadingState['dashboardPreviewImageId']?.inProgress} 
                        progress={uploadingState['dashboardPreviewImageId']?.progress} 
                    />
                </div>
            </div>

            {/* Pricing */}
            <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-200">
                <h3 className="text-xl font-bold text-black mb-4 border-b pb-2">{t('pricingSection')}</h3>
                <LocalizedInput label={t('pricingTitleLabel')} value={settings.pricingTitle} onChange={v => setSettings(s => ({...s, pricingTitle: v}))} activeLang={activeLang} />
                <LocalizedInput label={t('pricingSubtitleLabel')} value={settings.pricingSubtitle} onChange={v => setSettings(s => ({...s, pricingSubtitle: v}))} activeLang={activeLang} isTextarea />

                <div className="mt-6 space-y-6">
                    {settings.pricingPlans?.map((plan, i) => (
                        <div key={plan.id} className="p-6 border rounded-xl bg-gray-50 relative">
                            <div className="absolute top-4 left-4 flex gap-2">
                                <label className="flex items-center gap-2 text-xs font-bold text-indigo-600 bg-indigo-50 px-2 py-1 rounded cursor-pointer border border-indigo-100">
                                    <input type="checkbox" checked={plan.isRecommended} onChange={e => handleArrayChange('pricingPlans', i, 'isRecommended', e.target.checked)} className="rounded text-indigo-600"/>
                                    {t('planRecommended')}
                                </label>
                                <button onClick={() => removeItem('pricingPlans', i)} className="text-red-400 hover:text-red-600 bg-white p-1 rounded border border-gray-200"><TrashIcon className="w-4 h-4"/></button>
                            </div>
                            
                            <h4 className="font-bold mb-4 text-gray-700">{t('plan')} {i+1}</h4>
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
                                <LocalizedInput label={t('planName')} value={plan.name} onChange={v => handleArrayChange('pricingPlans', i, 'name', v)} activeLang={activeLang} />
                                <div className="flex gap-2">
                                    <div className="flex-1"><LocalizedInput label={t('planPrice')} value={plan.price} onChange={v => handleArrayChange('pricingPlans', i, 'price', v)} activeLang={activeLang} /></div>
                                    <div className="flex-1"><LocalizedInput label={t('planFrequency')} value={plan.frequency} onChange={v => handleArrayChange('pricingPlans', i, 'frequency', v)} activeLang={activeLang} /></div>
                                </div>
                            </div>
                            <LocalizedTextarea label={t('planFeatures')} value={plan.features} onChange={v => handleArrayChange('pricingPlans', i, 'features', v)} activeLang={activeLang} hint={t('planFeaturesHint')} />
                        </div>
                    ))}
                    <button onClick={() => addItem('pricingPlans', { id: Date.now().toString(), name: emptyLoc, price: emptyLoc, frequency: emptyLoc, features: {ar:[],en:[],ku:[],tr:[]}, isRecommended: false })} className="flex items-center gap-2 text-indigo-600 font-bold text-sm">
                        <PlusIcon className="w-4 h-4" /> {t('addPlan')}
                    </button>
                </div>
            </div>

            {/* Testimonials */}
            <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-200">
                <h3 className="text-xl font-bold text-black mb-4 border-b pb-2">{t('testimonialsSection')}</h3>
                <LocalizedInput label={t('testimonialsTitleLabel')} value={settings.testimonialsTitle} onChange={v => setSettings(s => ({...s, testimonialsTitle: v}))} activeLang={activeLang} />
                
                <div className="mt-4 space-y-4">
                    {settings.testimonials?.map((tItem, i) => (
                        <div key={tItem.id} className="p-4 border rounded-lg bg-gray-50 relative group">
                            <button onClick={() => removeItem('testimonials', i)} className="absolute top-2 left-2 text-red-400 hover:text-red-600 opacity-0 group-hover:opacity-100 transition"><TrashIcon /></button>
                            <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
                                <div className="md:col-span-3">
                                    <label className="block text-xs font-bold text-gray-500 mb-1">{t('testimonialAvatar')}</label>
                                    <input type="text" value={tItem.avatarUrl} onChange={e => handleArrayChange('testimonials', i, 'avatarUrl', e.target.value)} className="w-full p-2 border rounded text-black font-mono text-sm" placeholder="URL..."/>
                                    {tItem.avatarUrl && <img src={tItem.avatarUrl} className="h-10 w-10 rounded-full mt-2 object-cover border" alt="avatar"/>}
                                </div>
                                <div className="md:col-span-9 space-y-4">
                                    <div className="grid grid-cols-2 gap-4">
                                        <LocalizedInput label={t('testimonialPersonName')} value={tItem.name} onChange={v => handleArrayChange('testimonials', i, 'name', v)} activeLang={activeLang} />
                                        <LocalizedInput label={t('testimonialPersonRole')} value={tItem.role} onChange={v => handleArrayChange('testimonials', i, 'role', v)} activeLang={activeLang} />
                                    </div>
                                    <LocalizedInput label={t('testimonialContent')} value={tItem.quote} onChange={v => handleArrayChange('testimonials', i, 'quote', v)} activeLang={activeLang} isTextarea />
                                </div>
                            </div>
                        </div>
                    ))}
                    <button onClick={() => addItem('testimonials', { id: Date.now().toString(), name: emptyLoc, role: emptyLoc, quote: emptyLoc, avatarUrl: '' })} className="flex items-center gap-2 text-indigo-600 font-bold text-sm">
                        <PlusIcon className="w-4 h-4" /> {t('addTestimonialButton')}
                    </button>
                </div>
            </div>

            {/* FAQ */}
            <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-200">
                <h3 className="text-xl font-bold text-black mb-4 border-b pb-2">{t('faqSection')}</h3>
                <LocalizedInput label={t('faqTitleLabel')} value={settings.faqTitle} onChange={v => setSettings(s => ({...s, faqTitle: v}))} activeLang={activeLang} />
                
                <div className="mt-4 space-y-4">
                    {settings.faqItems?.map((faq, i) => (
                        <div key={faq.id} className="p-4 border rounded-lg bg-gray-50 relative group">
                            <button onClick={() => removeItem('faqItems', i)} className="absolute top-2 left-2 text-red-400 hover:text-red-600 opacity-0 group-hover:opacity-100 transition"><TrashIcon /></button>
                            <LocalizedInput label={t('question')} value={faq.question} onChange={v => handleArrayChange('faqItems', i, 'question', v)} activeLang={activeLang} />
                            <div className="mt-2">
                                <LocalizedInput label={t('answer')} value={faq.answer} onChange={v => handleArrayChange('faqItems', i, 'answer', v)} activeLang={activeLang} isTextarea />
                            </div>
                        </div>
                    ))}
                    <button onClick={() => addItem('faqItems', { id: Date.now().toString(), question: emptyLoc, answer: emptyLoc })} className="flex items-center gap-2 text-indigo-600 font-bold text-sm">
                        <PlusIcon className="w-4 h-4" /> {t('addFaq')}
                    </button>
                </div>
            </div>

            {/* Contact */}
            <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-200">
                <h3 className="text-xl font-bold text-black mb-4 border-b pb-2">{t('contactSection')}</h3>
                <div className="space-y-4">
                    <LocalizedInput label={t('contactTitleLabel')} value={settings.contactTitle} onChange={v => setSettings(s => ({...s, contactTitle: v}))} activeLang={activeLang} />
                    <LocalizedInput label={t('contactSubtitleLabel')} value={settings.contactSubtitle} onChange={v => setSettings(s => ({...s, contactSubtitle: v}))} activeLang={activeLang} isTextarea />
                    <LocalizedInput label={t('contactButtonTextLabel')} value={settings.contactButtonText} onChange={v => setSettings(s => ({...s, contactButtonText: v}))} activeLang={activeLang} />
                </div>
            </div>
        </div>
    );
};

export default HomePageEditor;
