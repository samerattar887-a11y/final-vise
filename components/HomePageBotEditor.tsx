
import React, { useState, useEffect } from 'react';
import { useAuth, useDb, uploadFile, deleteFileByUrl } from './Auth';
import { useHomePageBotSettings } from '../hooks/useSupabase';
import { HomePageBotSettings, Language, LocalizedString } from '../types';
import { useLanguage } from '../i18n/LanguageContext';
import { useNotification } from '../contexts/NotificationContext';
import { useConfirmationModal } from '../contexts/ConfirmationModalContext';

const LanguageTabs: React.FC<{ activeLang: Language, setActiveLang: (lang: Language) => void }> = ({ activeLang, setActiveLang }) => (
    <div className="flex items-center gap-2 border-b mb-4">
        {(['ar', 'en', 'ku'] as Language[]).map(lang => (
            <button
                key={lang}
                onClick={() => setActiveLang(lang)}
                className={`px-4 py-2 text-sm font-medium border-b-2 ${activeLang === lang ? 'border-gray-800 text-gray-800' : 'border-transparent text-gray-500 hover:text-gray-700'}`}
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
}> = ({ label, value, onChange, activeLang, isTextarea = false, rows = 3, hint }) => {
    const Component = isTextarea ? 'textarea' : 'input';
    const inputClasses = "w-full p-2 border border-gray-300 rounded bg-gray-50 text-black";
    const safeValue = value || { ar: '', en: '', ku: '', tr: '' };
    return (
        <div>
            <label className="block text-sm font-medium text-black mb-1">{label}</label>
            <Component
                value={safeValue[activeLang] || ''}
                onChange={e => onChange({ ...safeValue, [activeLang]: e.target.value })}
                className={inputClasses}
                rows={isTextarea ? rows : undefined}
            />
            {hint && <p className="text-xs text-gray-500 mt-1">{hint}</p>}
        </div>
    );
};


const HomePageBotEditor: React.FC = () => {
    const { saveDoc } = useDb();
    const { data: homePageBotSettings, isLoading: loading } = useHomePageBotSettings();
    const { t } = useLanguage();
    const { showNotification } = useNotification();
    const { showConfirmation } = useConfirmationModal();
    const [settings, setSettings] = useState<HomePageBotSettings | null>(null);
    const [isSaving, setIsSaving] = useState(false);
    const [activeLang, setActiveLang] = useState<Language>('ar');
    const [uploading, setUploading] = useState(false);
    const [uploadProgress, setUploadProgress] = useState(0);

    const avatarPreviewUrl = settings?.avatarId;

    useEffect(() => {
        if (homePageBotSettings) {
            setSettings(homePageBotSettings);
        }
    }, [homePageBotSettings]);

    const handleSave = async () => {
        if (!settings) return;
        showConfirmation(t('confirmSave'), async () => {
            setIsSaving(true);
            try {
                const savedData = await saveDoc('homePageBotSettings', settings);
                if (savedData) {
                    setSettings(savedData);
                }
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

     const handleImageUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
        if (!settings) return;
        const file = event.target.files?.[0];
        if (!file) return;
    
        if (file.size > 2 * 1024 * 1024) { // 2MB limit
            showNotification(t('botImgUploadErr'), 'error');
            return;
        }
        
        setUploading(true);
        setUploadProgress(0);
        const currentUrl = settings.avatarId;
    
        try {
            const newUrl = await uploadFile(
                file, 
                `bot-avatars/`,
                (progress) => setUploadProgress(progress),
                'images'
            );
            
            setSettings(prev => prev ? ({ ...prev, avatarId: newUrl }) : null);

            if (currentUrl && !currentUrl.includes('placehold.co')) {
                await deleteFileByUrl(currentUrl).catch(err => console.error("Non-critical: Failed to delete old image", err));
            }
            showNotification(t('imageUploadSuccess'), 'success');
    
        } catch (e: any) {
            showNotification(t('uploadFailed', { error: e.message }), 'error');
        } finally {
            setUploading(false);
            setUploadProgress(0);
        }
    };
    
    if (loading || !settings) return <p>{t('loading')}</p>;

    const providers = [
        { id: 'gemini', name: t('botGeminiProvider'), description: t('googleAIDescription') },
        { id: 'openai', name: t('botOpenaiProvider'), description: t('openAIDescription') },
        { id: 'deepsearch', name: t('botDeepsearchProvider'), description: t('deepSearchDescription') },
        { id: 'custom', name: t('botCustomApiProvider'), description: t('botCustomApiIsForAdvanced') },
    ];

    const sectionClasses = "bg-white p-6 rounded-lg shadow-md";
    const inputClasses = "w-full p-2 border border-gray-300 rounded bg-gray-50 text-black";
    const labelClasses = "block text-sm font-medium text-black mb-1";

    return (
        <div className="space-y-8 max-w-4xl mx-auto">
             <div className="flex justify-between items-center">
                <h2 className="text-3xl font-bold text-black">{t('homeBotSettings')}</h2>
                <button onClick={handleSave} disabled={isSaving || uploading} className="px-6 py-2 bg-gray-800 text-white rounded-md hover:bg-gray-900 disabled:bg-gray-400">
                    {isSaving ? t('saving') : t('save')}
                </button>
            </div>
            
            <div className="sticky top-0 bg-gray-100 py-2 z-10 -mt-4 -mx-6 px-6">
                <LanguageTabs activeLang={activeLang} setActiveLang={setActiveLang} />
            </div>

            {/* General Settings */}
            <div className={sectionClasses}>
                <div className="flex items-center justify-between pb-4 border-b">
                    <h3 className="text-xl font-semibold text-black">{t('generalSettingsTitle')}</h3>
                     <label className="relative inline-flex items-center cursor-pointer">
                        <input type="checkbox" checked={settings.isEnabled} onChange={e => setSettings(s => s ? ({...s, isEnabled: e.target.checked}) : null)} className="sr-only peer" />
                        <div className="w-11 h-6 bg-gray-200 rounded-full peer peer-focus:ring-4 peer-focus:ring-gray-300 peer-checked:after:translate-x-full rtl:peer-checked:after:-translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-0.5 after:start-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-gray-800"></div>
                        <span className="ms-3 text-sm font-medium text-black">{t('enableHomepageBot')}</span>
                    </label>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mt-6">
                    <LocalizedInput label={t('homeBotName')} value={settings.name} onChange={val => setSettings(p => p ? ({ ...p, name: val }) : null)} activeLang={activeLang} />
                    <div>
                        <label className={labelClasses}>{t('homeBotAvatar')}</label>
                        <input type="file" accept="image/*" onChange={handleImageUpload} disabled={uploading} className={`${inputClasses} file:mr-4 file:py-1 file:px-3 file:rounded-full file:border-0 file:text-sm file:font-semibold file:bg-gray-200 file:text-black hover:file:bg-gray-300`} />
                        {uploading && <div className="w-full bg-gray-200 rounded-full h-1.5 mt-2"><div className="bg-gray-800 h-1.5 rounded-full" style={{ width: `${uploadProgress}%` }}></div></div>}
                        {avatarPreviewUrl && !uploading && <img src={avatarPreviewUrl} alt="Avatar Preview" className="h-16 w-16 rounded-full mt-2 border" />}
                    </div>
                </div>
                 <div className="mt-6">
                     <LocalizedInput label={t('homeBotWelcomeMessage')} value={settings.welcomeMessage} onChange={val => setSettings(p => p ? ({ ...p, welcomeMessage: val }) : null)} activeLang={activeLang} isTextarea />
                 </div>
            </div>

             {/* API Settings */}
            <div className={sectionClasses}>
                 <h3 className="text-xl font-semibold mb-4 text-black border-b pb-2">{t('apiSettings')}</h3>
                 <div className="space-y-4">
                    <div>
                        <label className={labelClasses}>{t('apiProvider')}</label>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                            {providers.map(provider => (
                               <label key={provider.id} className={`p-4 border-2 rounded-lg cursor-pointer ${settings.apiProvider === provider.id ? 'border-gray-800 bg-gray-50' : 'border-gray-300'}`}>
                                   <input type="radio" name="apiProvider" value={provider.id} checked={settings.apiProvider === provider.id} onChange={e => setSettings(s=> s ? ({...s, apiProvider: e.target.value as any}) : null)} className="w-4 h-4 text-gray-800" />
                                   <span className="font-semibold text-black ltr:ml-2 rtl:mr-2">{provider.name}</span>
                                   <p className="text-xs text-gray-500 mt-1">{provider.description}</p>
                               </label>
                            ))}
                        </div>
                    </div>

                    {settings.apiProvider === 'gemini' && (
                        <div className="pt-4 border-t space-y-4">
                            <LocalizedInput 
                                label={t('botGeminiInstructions')} 
                                value={settings.geminiInstructions} 
                                onChange={v => setSettings(s => s ? ({...s, geminiInstructions: v}) : null)} 
                                activeLang={activeLang} 
                                isTextarea 
                                rows={5} 
                                hint={t('botGeminiInstructionsHint')} 
                            />
                            <div>
                                <label className={labelClasses}>{t('botGeminiApiKey')}</label>
                                <input type="password" value={settings.geminiApiKey || ''} onChange={e => setSettings(s => s ? ({...s, geminiApiKey: e.target.value}) : null)} className={inputClasses} placeholder="AIza..." dir="ltr"/>
                            </div>
                        </div>
                    )}

                    {settings.apiProvider === 'openai' && (
                        <div className="pt-4 border-t space-y-4">
                            <LocalizedInput 
                                label={t('botOpenaiInstructions')} 
                                value={settings.openaiInstructions} 
                                onChange={v => setSettings(s => s ? ({...s, openaiInstructions: v}) : null)} 
                                activeLang={activeLang} 
                                isTextarea 
                                rows={5} 
                            />
                            <div>
                                <label className={labelClasses}>{t('botOpenaiApiKey')}</label>
                                <input type="password" value={settings.openaiApiKey || ''} onChange={e => setSettings(s => s ? ({...s, openaiApiKey: e.target.value}) : null)} className={inputClasses} placeholder="sk-..." dir="ltr"/>
                            </div>
                        </div>
                    )}

                    {settings.apiProvider === 'deepsearch' && (
                        <div className="pt-4 border-t space-y-4">
                            <LocalizedInput 
                                label={t('botDeepsearchInstructions')} 
                                value={settings.deepsearchInstructions} 
                                onChange={v => setSettings(s => s ? ({...s, deepsearchInstructions: v}) : null)} 
                                activeLang={activeLang} 
                                isTextarea 
                                rows={5} 
                            />
                            <div>
                                <label className={labelClasses}>{t('botDeepsearchApiKey')}</label>
                                <input type="password" value={settings.deepsearchApiKey || ''} onChange={e => setSettings(s => s ? ({...s, deepsearchApiKey: e.target.value}) : null)} className={inputClasses} dir="ltr"/>
                            </div>
                        </div>
                    )}

                    {settings.apiProvider === 'custom' && (
                        <div className="pt-4 border-t space-y-4">
                            <div>
                                <label className={labelClasses}>{t('botCustomApiUrl')}</label>
                                <input type="text" value={settings.customApiUrl || ''} onChange={e => setSettings(s => s ? ({...s, customApiUrl: e.target.value}) : null)} className={inputClasses} placeholder="https://api.example.com/chat" dir="ltr"/>
                                <p className="text-xs text-gray-500 mt-1">{t('botCustomApiUrlHint')}</p>
                            </div>
                            <div>
                                <label className={labelClasses}>{t('botCustomApiAuthKey')}</label>
                                <input type="password" value={settings.customApiAuthKey || ''} onChange={e => setSettings(s => s ? ({...s, customApiAuthKey: e.target.value}) : null)} className={inputClasses} placeholder="Bearer token..." dir="ltr"/>
                                <p className="text-xs text-gray-500 mt-1">{t('botCustomApiAuthKeyHint')}</p>
                            </div>
                        </div>
                    )}
                 </div>
            </div>
        </div>
    );
};

export default HomePageBotEditor;
