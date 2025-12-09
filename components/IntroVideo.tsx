
import React, { useState, useEffect, useRef } from 'react';
import { useAuth, useDb, uploadFile, deleteFileByUrl } from './Auth';
import { UserRole } from '../types';
import { useLanguage } from '../i18n/LanguageContext';
import { useNotification } from '../contexts/NotificationContext';
import { useConfirmationModal } from '../contexts/ConfirmationModalContext';

const IntroVideo: React.FC = () => {
    const { user } = useAuth();
    const { generalSettings, saveDoc, loading: isLoading } = useDb();
    const { t } = useLanguage();
    const { showNotification } = useNotification();
    const { showConfirmation } = useConfirmationModal();
    
    const [videoFile, setVideoFile] = useState<File | null>(null);
    const [isSaving, setIsSaving] = useState(false);
    const [uploadProgress, setUploadProgress] = useState(0);
    const fileInputRef = useRef<HTMLInputElement>(null);

    const resolvedVideoSrc = generalSettings.introVideoId;

    const isSuperAdmin = user?.role === UserRole.SUPER_ADMIN;


    const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
        const file = event.target.files?.[0];
        if (file) {
            if (file.size > 200 * 1024 * 1024) { // 200MB limit
                showNotification(t('videoSizeError'), 'error');
                return;
            }
            setVideoFile(file);
        }
    };

    const handleSave = async () => {
        if (!videoFile) return;
        
        showConfirmation(t('confirmSave'), async () => {
            setIsSaving(true);
            setUploadProgress(0);
            try {
                // Delete old video if it exists
                if (generalSettings.introVideoId) {
                    await deleteFileByUrl(generalSettings.introVideoId);
                }

                const newVideoUrl = await uploadFile(
                    videoFile, 
                    'intro-videos/',
                    (progress) => setUploadProgress(progress),
                    'videos'
                );
                
                await saveDoc('generalSettings', { ...generalSettings, introVideoId: newVideoUrl });
                
                showNotification(t('introVideoSaved'), 'success');
                setVideoFile(null); 
                if (fileInputRef.current) {
                    fileInputRef.current.value = "";
                }
                
                // Refresh
                setTimeout(() => {
                    window.location.reload();
                }, 1000);

            } catch (error: any) {
                console.error("Failed to save intro video:", error);
                showNotification(t('introVideoSaveFailed', { error: error.message }), 'error');
            } finally {
                setIsSaving(false);
                setUploadProgress(0);
            }
        });
    };
    
    return (
        <div className="space-y-6">
            <div className="flex justify-between items-center">
                <h2 className="text-3xl font-bold text-black">{t('introVideo')}</h2>
            </div>

            <div className="bg-white p-4 rounded-lg shadow-sm border-l-4 border-gray-800">
                <p className="text-black leading-relaxed">
                    {t('introVideoProfessionalDescription')}
                </p>
            </div>

            {isSuperAdmin && (
                <div className="bg-white p-4 md:p-6 rounded-lg shadow-md border border-gray-200">
                    <h3 className="text-lg font-semibold text-black mb-2">{t('introUploadNewVideo')}</h3>
                    <p className="text-sm text-gray-600 mb-4">
                        {t('introUploadVideoHint')}
                    </p>
                    <div className="flex flex-col sm:flex-row gap-4">
                        <input 
                            ref={fileInputRef}
                            type="file" 
                            accept="video/*" 
                            onChange={handleFileChange}
                            className="flex-grow w-full p-2 border border-gray-300 rounded bg-gray-50 text-black file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-sm file:font-semibold file:bg-gray-200 file:text-black hover:file:bg-gray-300"
                        />
                        <button 
                            onClick={handleSave} 
                            disabled={!videoFile || isSaving}
                            className="w-full sm:w-auto px-6 py-2 bg-gray-800 text-white rounded-md hover:bg-gray-900 disabled:bg-gray-400 disabled:cursor-not-allowed"
                        >
                            {isSaving ? `${t('saving')} ${Math.round(uploadProgress)}%` : t('introSaveAndUpload')}
                        </button>
                    </div>
                    {isSaving && (
                        <div className="w-full bg-gray-200 rounded-full h-2.5 mt-4">
                            <div className="bg-gray-800 h-2.5 rounded-full" style={{ width: `${uploadProgress}%` }}></div>
                        </div>
                    )}
                </div>
            )}

            <div className="bg-white p-4 md:p-6 rounded-lg shadow-md">
                {isLoading ? (
                    <div className="text-center text-gray-500 p-8">{t('loading')}</div>
                ) : resolvedVideoSrc ? (
                    <video key={resolvedVideoSrc} controls className="w-full max-w-3xl mx-auto rounded-lg">
                        <source src={resolvedVideoSrc} />
                        {t('videoTagNotSupported')}
                    </video>
                ) : (
                    <div className="text-center text-gray-500 p-8">
                        <h3 className="text-lg font-semibold text-black">{t('noIntroVideo')}</h3>
                        <p className="text-sm mt-1">
                            {isSuperAdmin ? t('noIntroVideoAdmin') : t('noIntroVideoUser')}
                        </p>
                    </div>
                )}
            </div>
        </div>
    );
};

export default IntroVideo;
