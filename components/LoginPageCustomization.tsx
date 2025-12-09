
import React, { useState, useEffect, useRef } from 'react';
import { useAuth, useDb, uploadFile, deleteFileByUrl } from './Auth';
import { useLoginPageSettings } from '../hooks/useSupabase';
import { ColorSetting, LoginPageSettings } from '../types';
import { useLanguage } from '../i18n/LanguageContext';
import { useNotification } from '../contexts/NotificationContext';
import { useConfirmationModal } from '../contexts/ConfirmationModalContext';
import { TrashIcon } from './Icons';

const gradientDirections = [
  { value: 'to top', label: 'للأعلى' },
  { value: 'to top right', label: 'للأعلى يمين' },
  { value: 'to right', label: 'لليمين' },
  { value: 'to bottom right', label: 'للأسفل يمين' },
  { value: 'to bottom', label: 'للأسفل' },
  { value: 'to bottom left', label: 'للأسفل يسار' },
  { value: 'to left', label: 'لليسار' },
  { value: 'to top left', label: 'للأعلى يسار' },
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
                <select value={setting.direction || 'to right'} onChange={(e) => onChange({...setting, direction: e.target.value})} className="w-full p-1 border border-gray-300 rounded bg-white text-sm text-black">
                    {gradientDirections.map(d => <option key={d.value} value={d.value}>{d.label}</option>)}
                </select>
            )}
        </div>
    );
}

const LoginPageCustomization: React.FC = () => {
    const { saveDoc } = useDb();
    const { data: loginPageSettings = {}, isLoading: dbLoading } = useLoginPageSettings();
    const { t } = useLanguage();
    const { showNotification } = useNotification();
    const { showConfirmation } = useConfirmationModal();

    const [tempLoginSettings, setTempLoginSettings] = useState<LoginPageSettings>(loginPageSettings);
    const [uploading, setUploading] = useState<'logo' | 'background' | null>(null);
    const [uploadProgress, setUploadProgress] = useState(0);
    const [isSaving, setIsSaving] = useState(false);
    const isInitialized = useRef(false);

    const fileInputLogoRef = useRef<HTMLInputElement>(null);
    const fileInputBgRef = useRef<HTMLInputElement>(null);

    const logoPreviewUrl = tempLoginSettings.logoId;
    const backgroundPreviewUrl = tempLoginSettings.backgroundImageId;

    useEffect(() => {
        if (!dbLoading && !isInitialized.current) {
             setTempLoginSettings(loginPageSettings);
             isInitialized.current = true;
        }
    }, [loginPageSettings, dbLoading]);

    // Backup ID sync: If DB refreshes and we see a new ID for the first time, apply it.
    useEffect(() => {
        if (loginPageSettings?.id && !tempLoginSettings.id) {
            setTempLoginSettings(prev => ({ ...prev, id: loginPageSettings.id }));
        }
    }, [loginPageSettings, tempLoginSettings.id]);

    const handleSave = async () => {
        showConfirmation(t('confirmSave'), async () => {
            setIsSaving(true);
            try {
                const savedData = await saveDoc('loginPageSettings', tempLoginSettings);
                if (savedData) {
                    setTempLoginSettings(savedData);
                }
                showNotification(t('settingsSaved'), 'success');
                
                // Refresh
                setTimeout(() => {
                    window.location.reload();
                }, 1000);

            } catch (e: any) {
                 const errorMsg = e.message || String(e);
                 showNotification(t('settingsSaveFailed', { error: errorMsg }), 'error');
                 setIsSaving(false);
            }
        });
    };

    const handleImageUpload = async (
        event: React.ChangeEvent<HTMLInputElement>,
        type: 'background' | 'logo'
    ) => {
        const file = event.target.files?.[0];
        if (!file) return;
    
        const limit = type === 'logo' ? 2 : 5;
        if (file.size > limit * 1024 * 1024) {
            showNotification(t('errorImageSize', { limit: limit.toString() }), 'error');
            if (type === 'logo' && fileInputLogoRef.current) fileInputLogoRef.current.value = '';
            if (type === 'background' && fileInputBgRef.current) fileInputBgRef.current.value = '';
            return;
        }
        
        setUploading(type);
        setUploadProgress(0);
        const field = type === 'background' ? 'backgroundImageId' : 'logoId';
        const currentUrl = tempLoginSettings[field];
    
        try {
            const newUrl = await uploadFile(
                file, 
                `login-assets/`,
                (progress) => setUploadProgress(progress),
                'images'
            );
            
            setTempLoginSettings(prev => ({ ...prev, [field]: newUrl }));

            if (currentUrl) {
                await deleteFileByUrl(currentUrl).catch(err => console.error("Non-critical: Failed to delete old image", err));
            }
            showNotification(t('imageUploadSuccess'), 'success');
    
        } catch (e: any) {
            const errorMsg = e.message || String(e);
            showNotification(t('uploadFailed', { error: errorMsg }), 'error');
            console.error(e);
        } finally {
            setUploading(null);
            setUploadProgress(0);
            if (type === 'logo' && fileInputLogoRef.current) fileInputLogoRef.current.value = '';
            if (type === 'background' && fileInputBgRef.current) fileInputBgRef.current.value = '';
        }
    };
    
    const handleRemoveImage = async (type: 'background' | 'logo') => {
        const field = type === 'background' ? 'backgroundImageId' : 'logoId';
        const currentUrl = tempLoginSettings[field];
        if (currentUrl) {
            try {
                await deleteFileByUrl(currentUrl);
                // Use 'null' explicitly so DB column is cleared. Supabase ignores 'undefined'.
                setTempLoginSettings(prev => ({ ...prev, [field]: null as any }));
                showNotification(t('imageRemoveSuccess'), 'success');
            } catch (error: any) {
                const errorMsg = error.message || String(error);
                showNotification(t('removeFailed', { error: errorMsg }), 'error');
                console.error(error);
            }
        }
    };

    const defaultColorSetting = { type: 'solid' as const, color1: '#ffffff', color2: '', direction: '' };
    
    if (dbLoading) return <div className="p-8 text-center">{t('loading')}</div>;

    return (
        <div>
            <h2 className="text-3xl font-bold mb-6 text-black">{t('loginPageSettingsMenu')}</h2>
            <div className="bg-white p-6 rounded-lg shadow-md mb-6">
                <h3 className="text-xl font-semibold mb-4 text-black border-b pb-2">{t('loginPageCustomization')}</h3>
                
                <div className="grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-6 mt-6">
                    {/* Column 1: Content & Logo */}
                    <div className="space-y-4">
                        <h4 className="font-semibold text-black">{t('pageContent')}</h4>
                        <div>
                            <label className="block text-sm font-medium text-black">{t('loginPageLogo')}</label>
                            <div className="flex items-center gap-4">
                                <input 
                                    ref={fileInputLogoRef}
                                    type="file" 
                                    accept="image/*" 
                                    onChange={e => handleImageUpload(e, 'logo')} 
                                    disabled={uploading === 'logo'} 
                                    className="mt-1 w-full text-sm text-gray-500 file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-sm file:font-semibold file:bg-indigo-100 file:text-indigo-700 hover:file:bg-indigo-200"
                                />
                            </div>
                            {uploading === 'logo' && (
                                <div className="w-full mt-2">
                                    <div className="w-full bg-gray-200 rounded-full h-1.5">
                                        <div className="bg-indigo-600 h-1.5 rounded-full" style={{ width: `${uploadProgress}%` }}></div>
                                    </div>
                                </div>
                            )}
                            {logoPreviewUrl && (
                                <div className="mt-2">
                                    <img src={logoPreviewUrl} alt="Logo Preview" className="h-16 w-auto border rounded-md p-1"/>
                                    <button onClick={() => handleRemoveImage('logo')} className="text-xs text-red-600 hover:underline mt-1 flex items-center gap-1"><TrashIcon className="h-3 w-3" /> {t('removePageLogo')}</button>
                                </div>
                            )}
                        </div>
                            <div>
                            <label className="block text-sm font-medium text-black">{t('loginPageTitleLabel')}</label>
                            <input type="text" value={tempLoginSettings.title || ''} onChange={e => setTempLoginSettings(p => ({...p, title: e.target.value}))} className="mt-1 w-full p-2 border border-gray-300 rounded bg-gray-50 text-black"/>
                        </div>
                        <div>
                            <label className="block text-sm font-medium text-black">{t('loginPageWelcomeLabel')}</label>
                            <input type="text" value={tempLoginSettings.welcomeMessage || ''} onChange={e => setTempLoginSettings(p => ({...p, welcomeMessage: e.target.value}))} className="mt-1 w-full p-2 border border-gray-300 rounded bg-gray-50 text-black"/>
                        </div>
                    </div>
                    {/* Column 2: Colors */}
                    <div className="space-y-4">
                            <h4 className="font-semibold text-black">{t('colors')}</h4>
                            <ColorControl label={t('loginPageBg')} setting={tempLoginSettings.pageBackground ?? defaultColorSetting} onChange={val => setTempLoginSettings(p => ({...p, pageBackground: val}))} />
                            <ColorControl label={t('loginButtonColor')} setting={tempLoginSettings.buttonBackground ?? defaultColorSetting} onChange={val => setTempLoginSettings(p => ({...p, buttonBackground: val}))} />
                            <div>
                            <label className="block text-sm font-medium text-black">{t('loginTextColor')}</label>
                            <input type="color" value={tempLoginSettings.textColor || '#ffffff'} onChange={e => setTempLoginSettings(p => ({...p, textColor: e.target.value}))} className="w-full h-10 p-1 border-none rounded bg-white cursor-pointer"/>
                            </div>
                            <div>
                            <label className="block text-sm font-medium text-black">{t('loginButtonTextColor')}</label>
                            <input type="color" value={tempLoginSettings.buttonTextColor || '#ffffff'} onChange={e => setTempLoginSettings(p => ({...p, buttonTextColor: e.target.value}))} className="w-full h-10 p-1 border-none rounded bg-white cursor-pointer"/>
                            </div>
                    </div>
                </div>

                <div className="mt-6 border-t pt-6">
                    <h4 className="font-semibold text-black">{t('loginPageBackgroundImage')}</h4>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-4 mt-4">
                        <div>
                            <div className="flex items-center gap-4">
                                <input 
                                    ref={fileInputBgRef}
                                    type="file" 
                                    accept="image/*" 
                                    onChange={e => handleImageUpload(e, 'background')} 
                                    disabled={uploading === 'background'} 
                                    className="w-full text-sm text-gray-500 file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-sm file:font-semibold file:bg-gray-100 hover:file:bg-gray-200"
                                />
                            </div>
                            {uploading === 'background' && (
                                <div className="w-full mt-2">
                                    <div className="w-full bg-gray-200 rounded-full h-1.5">
                                        <div className="bg-indigo-600 h-1.5 rounded-full" style={{ width: `${uploadProgress}%` }}></div>
                                    </div>
                                </div>
                            )}
                            {backgroundPreviewUrl && (
                                <div className="mt-2">
                                    <button onClick={() => handleRemoveImage('background')} className="text-xs text-red-600 hover:underline mt-1 flex items-center gap-1"><TrashIcon className="h-3 w-3"/> {t('removePageImage')}</button>
                                    <img src={backgroundPreviewUrl} alt="Background Preview" className="mt-2 rounded-md w-full max-w-sm h-auto border"/>
                                </div>
                            )}
                        </div>
                            <div className="space-y-4">
                            <div>
                                <label className="block text-sm font-medium text-black">{t('overlayColor')}</label>
                                <input type="color" value={tempLoginSettings.backgroundOverlayColor || '#000000'} onChange={e => setTempLoginSettings(p => ({...p, backgroundOverlayColor: e.target.value}))} className="w-full h-10 p-1 border-none rounded bg-white cursor-pointer"/>
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-black">{t('overlayOpacity', {opacity: Math.round((tempLoginSettings.backgroundOverlayOpacity || 0) * 100).toString()})}</label>
                                <input type="range" min="0" max="1" step="0.05" value={tempLoginSettings.backgroundOverlayOpacity || 0} onChange={e => setTempLoginSettings(p => ({...p, backgroundOverlayOpacity: parseFloat(e.target.value)}))} className="w-full"/>
                            </div>
                            </div>
                    </div>
                </div>

                <div className="mt-8 flex justify-end">
                    <button onClick={handleSave} disabled={isSaving} className="px-6 py-2 bg-gray-800 text-white rounded-lg hover:bg-gray-900 disabled:bg-gray-400 flex items-center">
                            {isSaving ? <span className="animate-pulse">{t('saving')}</span> : t('saveSettings')}
                    </button>
                </div>
            </div>
        </div>
    );
};

export default LoginPageCustomization;
