
import React, { useState, useEffect, useContext } from 'react';
import { useAuth, useDb, uploadFile, deleteFileByUrl } from './Auth';
import { usePageCustomizationSettings } from '../hooks/useSupabase';
import { PageCustomizationSettings, ColorSetting } from '../types';
import { FacebookIcon, InstagramIcon, SparklesIcon, TrashIcon } from './Icons';
import { useLanguage } from '../i18n/LanguageContext';
import { useNotification } from '../contexts/NotificationContext';
import { useConfirmationModal } from '../contexts/ConfirmationModalContext';
import { supabase } from '../services/supabaseClient';


interface DesignerContextType {
    settings: PageCustomizationSettings;
    handleSettingChange: (field: keyof PageCustomizationSettings, value: any) => void;
    handleImageUpload: (type: 'logoId' | 'backgroundImageId', file: File) => Promise<void>;
    handleRemoveImage: (type: 'logoId' | 'backgroundImageId') => Promise<void>;
    uploading: 'logoId' | 'backgroundImageId' | null;
    uploadProgress: number;
}

const DesignerContext = React.createContext<DesignerContextType | null>(null);

const useDesigner = () => {
    const context = useContext(DesignerContext);
    if (!context) {
        throw new Error('useDesigner must be used within a DesignerProvider');
    }
    return context;
};

const ImageUploadControl: React.FC<{
    label: string;
    type: 'logoId' | 'backgroundImageId';
}> = ({ label, type }) => {
    const { settings, handleImageUpload, handleRemoveImage, uploading, uploadProgress } = useDesigner();
    const { t } = useLanguage();
    const currentUrl = settings[type];
    const isUploadingThis = uploading === type;

    return (
        <div>
            <label className="block text-sm font-medium text-black">{label}</label>
            <div className="flex items-center gap-4 mt-1">
                <input
                    type="file"
                    accept="image/*"
                    onChange={e => e.target.files && handleImageUpload(type, e.target.files[0])}
                    disabled={isUploadingThis}
                    className="w-full text-sm text-gray-500 file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-sm file:font-semibold file:bg-gray-200 file:text-black hover:file:bg-gray-300"
                />
            </div>
             {isUploadingThis && (
                <div className="w-full mt-2">
                    <div className="w-full bg-gray-200 rounded-full h-1.5">
                        <div className="bg-gray-800 h-1.5 rounded-full" style={{ width: `${uploadProgress}%` }}></div>
                    </div>
                </div>
            )}
            {currentUrl && !isUploadingThis && (
                <div className="mt-2">
                    <img src={currentUrl} alt="Preview" className="h-20 w-auto border rounded-md p-1 bg-white"/>
                    <button onClick={() => handleRemoveImage(type)} className="text-xs text-red-600 hover:underline mt-1 flex items-center gap-1">
                        <TrashIcon className="h-3 w-3" /> {t(type === 'logoId' ? 'removePageLogo' : 'removePageImage')}
                    </button>
                </div>
            )}
        </div>
    );
};


const ControlInput: React.FC<{ label: string; name: keyof PageCustomizationSettings; type?: string }> = ({ label, name, type = 'text' }) => {
    const { settings, handleSettingChange } = useDesigner();
    const { t } = useLanguage();

    const placeholderText = (key: keyof PageCustomizationSettings) => {
        switch(key) {
            case 'title': return t('mainHeadline');
            case 'description': return t('pageDescription');
            case 'featuredText': return t('featuredText');
            case 'facebookUrl': return 'https://facebook.com/username';
            case 'instagramUrl': return 'https://instagram.com/username';
            default: return '';
        }
    }

    return (
        <div>
            <label className="block text-sm font-medium text-black">{label}</label>
            <input
                type={type}
                value={(settings[name] as string) || ''}
                onChange={e => handleSettingChange(name, e.target.value)}
                placeholder={placeholderText(name)}
                className="mt-1 w-full p-2 border border-gray-300 rounded bg-gray-50 text-black"
            />
        </div>
    );
};


const getBackgroundCss = (setting?: ColorSetting): React.CSSProperties => {
    if (!setting) return {};
    if (setting.type === 'gradient' && setting.color1 && setting.color2) {
        return { background: `linear-gradient(${setting.direction}, ${setting.color1}, ${setting.color2})` };
    }
    return { backgroundColor: setting.color1 };
};

// --- Preview Component ---
const PagePreview: React.FC<{ settings: PageCustomizationSettings }> = ({ settings }) => {
    const { t } = useLanguage();
    const logoUrl = settings.logoId;
    const backgroundImageUrl = settings.backgroundImageId;

    return (
        <div className="w-full h-full p-4 flex items-center justify-center relative" style={getBackgroundCss(settings.pageBackground)}>
            {backgroundImageUrl && (
                <div
                    className="absolute inset-0 bg-cover bg-center"
                    style={{
                        backgroundImage: `url(${backgroundImageUrl})`,
                        backgroundBlendMode: settings.backgroundBlendMode as any,
                    }}
                ></div>
            )}
            {/* Background Overlay */}
            <div
                className="absolute inset-0 pointer-events-none"
                style={{
                    backgroundColor: settings.backgroundOverlayColor || 'transparent',
                    opacity: settings.backgroundOverlayOpacity ?? 0,
                }}
            ></div>
            
            <div className="relative z-10 w-full max-w-md rounded-2xl shadow-lg overflow-hidden" style={getBackgroundCss(settings.cardBackground)}>
                <div className="p-8 space-y-6">
                    <div className="text-center space-y-4">
                        {logoUrl && <img src={logoUrl} alt="Logo Preview" className="mx-auto h-20 w-auto object-contain" />}
                        <h1 className="text-2xl font-bold" style={{ color: settings.textColor }}>{settings.title}</h1>
                        <p className="text-base" style={{ color: settings.secondaryTextColor || settings.textColor, opacity: 0.9 }}>{settings.description}</p>
                    </div>
                    <div className="space-y-4">
                        <div className="w-full px-4 py-3 bg-gray-200/50 border border-gray-300/50 rounded-lg text-gray-500" style={{borderColor: settings.accentColor ? `${settings.accentColor}50` : undefined}}>{t('fullNamePlaceholder')}</div>
                        <div className="w-full px-4 py-3 bg-gray-200/50 border border-gray-300/50 rounded-lg text-gray-500" style={{borderColor: settings.accentColor ? `${settings.accentColor}50` : undefined}}>{t('countryPlaceholder')}</div>
                        <div className="w-full px-4 py-3 bg-gray-200/50 border border-gray-300/50 rounded-lg text-gray-500" style={{borderColor: settings.accentColor ? `${settings.accentColor}50` : undefined}}>{t('phonePlaceholder')}</div>
                        <div className="w-full py-3 px-4 rounded-lg font-medium text-center" style={{ ...getBackgroundCss(settings.buttonBackground), color: settings.buttonTextColor }}>
                            {t('videoAccessButton')}
                        </div>
                    </div>
                     {settings.featuredText && (
                        <p className="flex items-center justify-center gap-2 pt-4 text-center text-sm" style={{ color: settings.secondaryTextColor || settings.textColor, opacity: 0.9 }}>
                           <SparklesIcon className="h-4 w-4" style={{ color: settings.accentColor }} />
                           <span>{settings.featuredText}</span>
                        </p>
                    )}
                    {(settings.facebookUrl || settings.instagramUrl) && (
                        <div className="flex items-center justify-center space-x-4 space-x-reverse pt-4 border-t" style={{ borderColor: `${settings.textColor}20`}}>
                           {settings.facebookUrl && <FacebookIcon className="h-8 w-8 text-blue-600" />}
                           {settings.instagramUrl && <InstagramIcon className="h-8 w-8 text-pink-500" />}
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
};

// --- Main Designer Component ---

const gradientDirections = [
  { value: 'to top', label: 'للأعلى' }, { value: 'to top right', label: 'للأعلى يمين' }, { value: 'to right', label: 'لليمين' },
  { value: 'to bottom right', label: 'للأسفل يمين' }, { value: 'to bottom', label: 'للأسفل' }, { value: 'to bottom left', label: 'للأسفل يسار' },
  { value: 'to left', label: 'لليسار' }, { value: 'to top left', label: 'للأعلى يسار' },
];

const ColorControl: React.FC<{
    label: string;
    setting: ColorSetting;
    onChange: (newSetting: ColorSetting) => void;
}> = ({ label, setting, onChange }) => {
    const { t } = useLanguage();
    return (
        <div className="space-y-3 p-3 border rounded-md bg-gray-50/50">
            <label className="block text-sm font-semibold text-black">{label}</label>
            <div className="flex items-center gap-4 text-sm">
                 <label className='text-black'><input type="radio" value="solid" checked={setting.type === 'solid'} onChange={() => onChange({ ...setting, type: 'solid' })} className="ml-1"/> {t('solidColor')}</label>
                 <label className='text-black'><input type="radio" value="gradient" checked={setting.type === 'gradient'} onChange={() => onChange({ ...setting, type: 'gradient' })} className="ml-1"/> {t('gradient')}</label>
            </div>
            <div className="flex items-center gap-2">
                <input type="color" value={setting.color1 || '#ffffff'} onChange={(e) => onChange({ ...setting, color1: e.target.value })} className="w-full h-10 p-1 border-none rounded bg-white cursor-pointer"/>
                {setting.type === 'gradient' && (
                    <input type="color" value={setting.color2 || '#ffffff'} onChange={(e) => onChange({ ...setting, color2: e.target.value })} className="w-full h-10 p-1 border-none rounded bg-white cursor-pointer"/>
                )}
            </div>
            {setting.type === 'gradient' && (
                <select value={setting.direction} onChange={(e) => onChange({...setting, direction: e.target.value})} className="w-full p-1 border border-gray-300 rounded bg-white text-sm text-black">
                    {gradientDirections.map(d => <option key={d.value} value={d.value}>{d.label}</option>)}
                </select>
            )}
        </div>
    );
}

const PageDesigner: React.FC = () => {
    const { user } = useAuth();
    const { saveDoc } = useDb();
    const { data: pageCustomizationSettings = [], isLoading: dbLoading } = usePageCustomizationSettings();
    const { t } = useLanguage();
    const { showNotification } = useNotification();
    const { showConfirmation } = useConfirmationModal();
    
    const [settings, setSettings] = useState<PageCustomizationSettings | null>(null);
    const [isSaving, setIsSaving] = useState(false);
    const [uploading, setUploading] = useState<'logoId' | 'backgroundImageId' | null>(null);
    const [uploadProgress, setUploadProgress] = useState(0);

    useEffect(() => {
        if (!dbLoading && user) {
            const userSettings = pageCustomizationSettings.find(s => s.ownerId === user.id);
            const defaultSettings: PageCustomizationSettings = {
                ownerId: user.id, title: t('landingPageDefaultTitle'), description: t('landingPageDefaultDescription'),
                pageBackground: { type: 'solid', color1: '#F3F4F6' }, cardBackground: { type: 'solid', color1: '#FFFFFF' },
                buttonBackground: { type: 'gradient', color1: '#8b5cf6', color2: '#6366f1', direction: 'to bottom right' },
                backgroundOverlayOpacity: 0.3, backgroundBlendMode: 'normal', textColor: '#1f2937',
                secondaryTextColor: '#4B5563', accentColor: '#6366F1', buttonTextColor: '#ffffff',
                facebookUrl: '', instagramUrl: '', featuredText: t('defaultFeaturedText'),
            };
            setSettings({ ...defaultSettings, ...userSettings });
        }
    }, [dbLoading, user, pageCustomizationSettings, t]);

    const handleSettingChange = (field: keyof PageCustomizationSettings, value: any) => {
        if (settings) {
            setSettings({ ...settings, [field]: value });
        }
    };

    const handleImageUpload = async (type: 'logoId' | 'backgroundImageId', file: File) => {
        if (!settings) return;
        const limit = type === 'logoId' ? 2 : 5; // MB
        if (file.size > limit * 1024 * 1024) {
            showNotification(t('errorImageSize', { limit: limit.toString() }), 'error');
            return;
        }

        setUploading(type);
        setUploadProgress(0);
        const currentUrl = settings[type];

        try {
            const newUrl = await uploadFile(file, `page-assets/${user?.id}/`, setUploadProgress, 'images');
            handleSettingChange(type, newUrl);

            if (currentUrl) {
                await deleteFileByUrl(currentUrl).catch(err => console.error("Non-critical: Failed to delete old image", err));
            }
            showNotification(t('imageUploadSuccess'), 'success');
        } catch (e: any) {
            showNotification(t('uploadFailed', { error: e.message }), 'error');
        } finally {
            setUploading(null);
        }
    };
    
    const handleRemoveImage = async (type: 'logoId' | 'backgroundImageId') => {
         if (!settings) return;
        const currentUrl = settings[type];
        if (currentUrl) {
            try {
                await deleteFileByUrl(currentUrl);
                handleSettingChange(type, undefined);
                showNotification(t('imageRemoveSuccess'), 'success');
            } catch (error: any) {
                showNotification(t('removeFailed', { error: error.message }), 'error');
            }
        }
    };
    
    const handleSave = async () => {
        if (!settings || !user) return;
        showConfirmation(t('confirmSave'), async () => {
            setIsSaving(true);
            try {
                // Check for existing ID to handle upsert properly if client doesn't have it
                let currentId = settings.id;
                if (!currentId) {
                    const { data: existing } = await supabase.from('page_customization_settings').select('id').eq('owner_id', user.id).maybeSingle();
                    if (existing) currentId = existing.id;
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
                showNotification(t('saveFailed', { error: e.message }), 'error');
                setIsSaving(false);
            }
        });
    };

    if (dbLoading || !settings) {
        return <div className="text-center p-8 text-black">{t('loading')}</div>;
    }
    
    const designerContextValue: DesignerContextType = {
        settings,
        handleSettingChange,
        handleImageUpload,
        handleRemoveImage,
        uploading,
        uploadProgress
    };

    return (
        <DesignerContext.Provider value={designerContextValue}>
            <div className="flex flex-col lg:flex-row h-full bg-gray-100">
                {/* Controls Panel */}
                <div className="w-full lg:w-[400px] bg-white p-4 border-r overflow-y-auto flex-shrink-0">
                    <div className="flex justify-between items-center mb-4">
                        <h2 className="text-xl font-bold text-black">{t('landingPageDesigner')}</h2>
                        <button onClick={handleSave} disabled={isSaving || !!uploading} className="px-4 py-2 bg-gray-800 text-white rounded-md hover:bg-gray-900 disabled:bg-gray-400">
                            {isSaving ? t('saving') : t('save')}
                        </button>
                    </div>
                    <div className="space-y-6">
                        {/* Content Section */}
                        <div className="p-3 border rounded-md">
                            <h3 className="font-semibold mb-3 text-black">{t('pageContent')}</h3>
                            <div className="space-y-4">
                                <ImageUploadControl label={t('logoLabel')} type="logoId" />
                                <ControlInput label={t('mainHeadline')} name="title" />
                                <ControlInput label={t('pageDescription')} name="description" />
                                <ControlInput label={t('featuredText')} name="featuredText" />
                            </div>
                        </div>
                         {/* Background Section */}
                        <div className="p-3 border rounded-md">
                            <h3 className="font-semibold mb-3 text-black">{t('pageBackground')}</h3>
                            <div className="space-y-4">
                               <ColorControl label={t('backgroundColor')} setting={settings.pageBackground} onChange={val => handleSettingChange('pageBackground', val)} />
                               <ImageUploadControl label={t('backgroundImage')} type="backgroundImageId" />
                                <div>
                                    <label className="block text-sm font-medium text-black">{t('overlayColor')}</label>
                                    <input type="color" value={settings.backgroundOverlayColor || '#000000'} onChange={e => handleSettingChange('backgroundOverlayColor', e.target.value)} className="w-full h-10 p-1 border-none rounded bg-white cursor-pointer"/>
                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-black">{t('overlayOpacity', {opacity: Math.round((settings.backgroundOverlayOpacity || 0) * 100).toString()})}</label>
                                    <input type="range" min="0" max="1" step="0.05" value={settings.backgroundOverlayOpacity || 0} onChange={e => handleSettingChange('backgroundOverlayOpacity', parseFloat(e.target.value))} className="w-full"/>
                                </div>
                            </div>
                        </div>

                         {/* Colors Section */}
                        <div className="p-3 border rounded-md">
                            <h3 className="font-semibold mb-3 text-black">{t('colors')}</h3>
                            <div className="space-y-4">
                                <ColorControl label={t('cardBackground')} setting={settings.cardBackground} onChange={val => handleSettingChange('cardBackground', val)} />
                                <ColorControl label={t('buttonBackground')} setting={settings.buttonBackground} onChange={val => handleSettingChange('buttonBackground', val)} />
                                <div>
                                    <label className="block text-sm font-medium text-black">{t('primaryTextColor')}</label>
                                    <input type="color" value={settings.textColor || '#1f2937'} onChange={e => handleSettingChange('textColor', e.target.value)} className="w-full h-10 p-1 border-none rounded bg-white cursor-pointer"/>
                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-black">{t('secondaryTextColor')}</label>
                                    <input type="color" value={settings.secondaryTextColor || '#4B5563'} onChange={e => handleSettingChange('secondaryTextColor', e.target.value)} className="w-full h-10 p-1 border-none rounded bg-white cursor-pointer"/>
                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-black">{t('accentColor')}</label>
                                    <input type="color" value={settings.accentColor || '#6366F1'} onChange={e => handleSettingChange('accentColor', e.target.value)} className="w-full h-10 p-1 border-none rounded bg-white cursor-pointer"/>
                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-black">{t('buttonTextColor')}</label>
                                    <input type="color" value={settings.buttonTextColor || '#ffffff'} onChange={e => handleSettingChange('buttonTextColor', e.target.value)} className="w-full h-10 p-1 border-none rounded bg-white cursor-pointer"/>
                                </div>
                            </div>
                        </div>

                        {/* Social Links */}
                        <div className="p-3 border rounded-md">
                            <h3 className="font-semibold mb-3 text-black">{t('socialLinks')}</h3>
                            <div className="space-y-4">
                                <ControlInput label={t('facebookPageUrl')} name="facebookUrl" />
                                <ControlInput label={t('instagramPageUrl')} name="instagramUrl" />
                            </div>
                        </div>
                    </div>
                </div>

                {/* Preview Panel */}
                <div className="flex-1 bg-gray-200 overflow-hidden flex flex-col">
                    <div className="bg-gray-800 text-white text-center py-2 text-sm font-medium shadow-md z-10">
                        {t('livePreview')}
                    </div>
                    <div className="flex-1 overflow-y-auto">
                         <PagePreview settings={settings} />
                    </div>
                </div>
            </div>
        </DesignerContext.Provider>
    );
};

export default PageDesigner;
