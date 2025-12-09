
import React, { useState, useEffect } from 'react';
import { OfferFunnel } from '../types';
import { useAuth, uploadFile, deleteFileByUrl, getFriendlyErrorMessage, useDb } from './Auth';
import { useUpsertOfferFunnel } from '../hooks/useSupabase';
import { useLanguage } from '../i18n/LanguageContext';
import { useNotification } from '../contexts/NotificationContext';
import { useConfirmationModal } from '../contexts/ConfirmationModalContext';
import { TrashIcon, CheckCircleIcon } from './Icons';

interface OfferFunnelBuilderProps {
    existingFunnel: OfferFunnel | null;
    onSave: () => void;
}

// Helper to generate UUID
const generateUUID = () => {
    if (typeof crypto !== 'undefined' && crypto.randomUUID) {
        return crypto.randomUUID();
    }
    return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function(c) {
        var r = Math.random() * 16 | 0, v = c == 'x' ? r : (r & 0x3 | 0x8);
        return v.toString(16);
    });
};

const generateSlug = (text: string) => {
    text = text.toString().toLowerCase().trim();
    return text
        .replace(/\s+/g, '-') 
        .replace(/[^\w\-]+/g, '')
        .replace(/\-\-+/g, '-') 
        .replace(/^-+/, '') 
        .replace(/-+$/, ''); 
};

export const OfferFunnelBuilder: React.FC<OfferFunnelBuilderProps> = ({ existingFunnel, onSave }) => {
    const { user } = useAuth();
    const { deleteDoc } = useDb();
    const { t } = useLanguage();
    const { showNotification } = useNotification();
    const { showConfirmation } = useConfirmationModal();
    const upsertMutation = useUpsertOfferFunnel();
    
    const [funnelId, setFunnelId] = useState(existingFunnel?.id || '');
    const [name, setName] = useState('');
    const [slug, setSlug] = useState('');
    const [isSlugManuallyEdited, setIsSlugManuallyEdited] = useState(false);
    const [offerImageId, setOfferImageId] = useState('');

    const [isUploading, setIsUploading] = useState(false);
    const [uploadProgress, setUploadProgress] = useState(0);
    
    useEffect(() => {
        if (existingFunnel) {
            setName(existingFunnel.name);
            setSlug(existingFunnel.slug);
            setIsSlugManuallyEdited(true);
            setOfferImageId(existingFunnel.offerImageId);
        }
    }, [existingFunnel]);

     useEffect(() => {
        if (!isSlugManuallyEdited) {
            setSlug(generateSlug(name));
        }
    }, [name, isSlugManuallyEdited]);

    const handleSlugChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        setIsSlugManuallyEdited(true);
        setSlug(generateSlug(e.target.value));
    };

    const handleImageUpload = async (file: File | null) => {
        if (!file) return;

        if (file.size > 5 * 1024 * 1024) { 
            showNotification(t('errorImageSize', { limit: '5' }), 'error');
            return;
        }

        setIsUploading(true);
        setUploadProgress(0);
        
        try {
            if (offerImageId) {
                await deleteFileByUrl(offerImageId).catch(err => console.error("Failed to delete old image", err));
            }
            const newUrl = await uploadFile(file, `offer-images/${user?.id}/`, setUploadProgress, 'images');
            setOfferImageId(newUrl);
            showNotification(t('imageUploadSuccess'), 'success');
        } catch (e: any) {
            const msg = getFriendlyErrorMessage(e);
            showNotification(t('uploadFailed', { error: msg }), 'error');
        } finally {
            setIsUploading(false);
        }
    };
    
    const handleRemoveImage = async () => {
        if (offerImageId) {
            try {
                await deleteFileByUrl(offerImageId);
                setOfferImageId('');
                showNotification(t('imageRemoveSuccess'), 'success');
            } catch(e: any) {
                const msg = getFriendlyErrorMessage(e);
                showNotification(t('removeFailed', { error: msg }), 'error');
            }
        }
    }

    const handleDelete = () => {
        if (!funnelId) return;
        showConfirmation(t('deleteFunnelConfirm'), async () => {
            try {
                await deleteDoc('offerFunnels', funnelId);
                showNotification(t('removeSuccess'), 'success');
                onSave(); 
            } catch (e: any) {
                const msg = getFriendlyErrorMessage(e);
                showNotification(t('removeFailed', { error: msg }), 'error');
            }
        });
    };

    const handleSave = async () => {
        if (!name || !slug || !user || !offerImageId) {
            showNotification(t('errorAllFieldsRequired'), 'error');
            return;
        }

        showConfirmation(t('confirmSave'), async () => {
            const currentId = funnelId || generateUUID();
            const funnelData = {
                id: currentId,
                ownerId: user.id,
                name,
                slug,
                offerImageId,
                createdAt: existingFunnel ? existingFunnel.createdAt : new Date().toISOString(),
                visits: existingFunnel ? existingFunnel.visits : 0
            };

            try {
                await upsertMutation.mutateAsync(funnelData);
                setFunnelId(currentId);
                showNotification(t('saveSuccess'), 'success');
                
                // Refresh
                setTimeout(() => {
                    window.location.reload();
                }, 1000);

            } catch (e: any) {
                 const msg = getFriendlyErrorMessage(e);
                 showNotification(t('saveFailed', { error: msg }), 'error');
            }
        });
    };

    const inputClasses = "w-full p-2 border border-gray-300 rounded bg-gray-50 text-black mt-1";
    const labelClasses = "block text-sm font-medium text-black";

    return (
        <div className="space-y-6 max-w-4xl mx-auto">
            <div className="flex justify-between items-center">
                <h2 className="text-3xl font-bold text-black">{existingFunnel ? 'تعديل عرض' : 'إنشاء عرض جديد'}</h2>
                <button onClick={onSave} className="px-6 py-2 border border-slate-300 rounded-lg text-slate-600 font-bold hover:bg-slate-50">{t('back')}</button>
            </div>
            
            <div className="bg-white p-6 rounded-lg border">
                <h3 className="text-xl font-semibold mb-4 text-black">معلومات العرض</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div>
                        <label className={labelClasses}>اسم العرض</label>
                        <input type="text" value={name} onChange={e => setName(e.target.value)} className={inputClasses} placeholder="عرض الجمعة البيضاء" />
                    </div>
                     <div>
                        <label className={labelClasses}>{t('funnelSlug')}</label>
                        <div dir="ltr" className="flex items-center mt-1">
                            <span className="inline-flex items-center px-3 rounded-l-md border border-r-0 border-gray-300 bg-gray-50 text-gray-500 text-sm">.../o/{user?.username}/</span>
                            <input type="text" value={slug} onChange={handleSlugChange} className="flex-1 min-w-0 block w-full px-3 py-2 rounded-none rounded-r-md border-gray-300 bg-gray-50 text-black" />
                        </div>
                    </div>
                </div>
            </div>

             <div className="bg-white p-6 rounded-lg border">
                <h3 className="text-xl font-semibold mb-4 text-black">صورة العرض</h3>
                <div className="space-y-4">
                    <div>
                        <label className={labelClasses}>صورة الفلاير / العرض</label>
                        <input type="file" accept="image/*" onChange={e => handleImageUpload(e.target.files?.[0] || null)} className={`${inputClasses} file:mr-4 file:py-1 file:px-3 file:rounded-full file:border-0`} />
                        {isUploading && <div className="w-full bg-gray-200 rounded-full h-1.5 mt-2"><div className="bg-indigo-600 h-1.5 rounded-full" style={{ width: `${uploadProgress}%` }}></div></div>}
                        {offerImageId && !isUploading && (
                            <div className="mt-2 relative inline-block">
                                <img src={offerImageId} alt="Offer Preview" className="h-64 w-auto border rounded" />
                                <button onClick={handleRemoveImage} className="absolute top-1 right-1 bg-white/70 p-1 rounded-full text-red-600 hover:bg-white"><TrashIcon className="h-4 w-4"/></button>
                            </div>
                        )}
                    </div>
                </div>
            </div>

            <div className="flex justify-between items-center pt-6 border-t border-slate-200">
                {funnelId ? (
                    <button onClick={handleDelete} className="px-6 py-3 bg-red-50 text-red-600 font-bold rounded-lg hover:bg-red-100 flex items-center gap-2 transition-colors">
                        <TrashIcon className="w-5 h-5"/> {t('delete')}
                    </button>
                ) : <div></div>}

                <button onClick={handleSave} disabled={upsertMutation.isPending || isUploading} className="px-8 py-3 bg-gray-800 text-white font-bold rounded-lg hover:bg-gray-900 disabled:bg-gray-400 flex items-center gap-2">
                    {upsertMutation.isPending ? <span className="animate-spin w-4 h-4 border-2 border-white border-t-transparent rounded-full"></span> : null}
                    {upsertMutation.isPending ? t('saving') : t('save')}
                </button>
            </div>
        </div>
    );
};
