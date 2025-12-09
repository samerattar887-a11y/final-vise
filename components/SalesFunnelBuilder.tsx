
import React, { useState, useEffect } from 'react';
import { SalesFunnel } from '../types';
import { useAuth, useDb, uploadFile, deleteFileByUrl, getFriendlyErrorMessage } from './Auth';
import { useLanguage } from '../i18n/LanguageContext';
import { useNotification } from '../contexts/NotificationContext';
import { useConfirmationModal } from '../contexts/ConfirmationModalContext';
import { TrashIcon, CheckCircleIcon } from './Icons';

interface SalesFunnelBuilderProps {
    existingFunnel: SalesFunnel | null;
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

    const sets = [
        {to: 'a', from: '[àáâäæãåāăą]'},
        {to: 'c', from: '[çćč]'},
        {to: 'd', from: '[ďđ]'},
        {to: 'e', from: '[èéêëēėęě]'},
        {to: 'g', from: '[ğǵ]'},
        {to: 'i', from: '[ìíîïīį]'},
        {to: 'l', from: '[ł]'},
        {to: 'n', from: '[ñńǹň]'},
        {to: 'o', from: '[òóôöòóœøōõő]'},
        {to: 'r', from: '[ŕř]'},
        {to: 's', from: '[ßśšşș]'},
        {to: 't', from: '[ťț]'},
        {to: 'u', from: '[ùúûüūǘůűų]'},
        {to: 'y', from: '[ýÿ]'},
        {to: 'z', from: '[žźż]'},
        {to: '-', from: '[·/_,:;]'}
    ];

    sets.forEach(set => {
        text = text.replace(new RegExp(set.from, 'g'), set.to);
    });
    
    const charMap: { [key: string]: string } = {
        'ا': 'a', 'أ': 'a', 'إ': 'i', 'آ': 'a',
        'ب': 'b', 'ت': 't', 'ث': 'th',
        'ج': 'j', 'ح': 'h', 'خ': 'kh',
        'د': 'd', 'ذ': 'dh',
        'ر': 'r', 'ز': 'z',
        'س': 's', 'ش': 'sh',
        'ص': 's', 'ض': 'd',
        'ط': 't', 'ظ': 'z',
        'ع': 'a', 'غ': 'gh',
        'ف': 'f', 'ق': 'q', 'ك': 'k',
        'ل': 'l', 'م': 'm', 'ن': 'n',
        'ه': 'h', 'و': 'w', 'ي': 'y',
        'ى': 'a', 'ة': 'h',
        'پ': 'p', 'چ': 'ch', 'ژ': 'zh', 'گ': 'g'
    };

    text = text.split('').map(char => charMap[char] || char).join('');

    return text
        .replace(/\s+/g, '-') 
        .replace(/&/g, '-and-')
        .replace(/[^\w\-]+/g, '')
        .replace(/\-\-+/g, '-') 
        .replace(/^-+/, '') 
        .replace(/-+$/, ''); 
};


export const SalesFunnelBuilder: React.FC<SalesFunnelBuilderProps> = ({ existingFunnel, onSave }) => {
    const { user } = useAuth();
    const { salesFunnels, saveDoc, deleteDoc } = useDb();
    const { t } = useLanguage();
    const { showNotification } = useNotification();
    const { showConfirmation } = useConfirmationModal();
    
    const [funnelId, setFunnelId] = useState(existingFunnel?.id || '');
    const [name, setName] = useState('');
    const [slug, setSlug] = useState('');
    const [isSlugManuallyEdited, setIsSlugManuallyEdited] = useState(false);
    const [productName, setProductName] = useState('');
    const [productDescription, setProductDescription] = useState('');
    const [productImageId, setProductImageId] = useState('');
    const [priceBeforeDiscount, setPriceBeforeDiscount] = useState<number | undefined>(undefined);
    const [priceAfterDiscount, setPriceAfterDiscount] = useState<number>(0);

    const [isUploading, setIsUploading] = useState(false);
    const [uploadProgress, setUploadProgress] = useState(0);
    const [isSaving, setIsSaving] = useState(false);
    
    const productImagePreviewUrl = productImageId;


    useEffect(() => {
        if (existingFunnel) {
            setName(existingFunnel.name);
            setSlug(existingFunnel.slug);
            setIsSlugManuallyEdited(true);
            setProductName(existingFunnel.productName);
            setProductDescription(existingFunnel.productDescription);
            setProductImageId(existingFunnel.productImageId);
            setPriceBeforeDiscount(existingFunnel.priceBeforeDiscount);
            setPriceAfterDiscount(existingFunnel.priceAfterDiscount);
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

        if (file.size > 5 * 1024 * 1024) { // 5MB limit
            showNotification(t('errorImageSize', { limit: '5' }), 'error');
            return;
        }

        setIsUploading(true);
        setUploadProgress(0);
        
        try {
            if (productImageId) {
                await deleteFileByUrl(productImageId).catch(err => console.error("Failed to delete old image", err));
            }
            const newUrl = await uploadFile(file, `product-images/${user?.id}/`, setUploadProgress, 'images');
            setProductImageId(newUrl);
            showNotification(t('imageUploadSuccess'), 'success');
        } catch (e: any) {
            const msg = getFriendlyErrorMessage(e);
            showNotification(t('uploadFailed', { error: msg }), 'error');
        } finally {
            setIsUploading(false);
        }
    };
    
    const handleRemoveImage = async () => {
        if (productImageId) {
            try {
                await deleteFileByUrl(productImageId);
                setProductImageId('');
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
                await deleteDoc('salesFunnels', funnelId);
                showNotification(t('removeSuccess'), 'success');
                onSave(); 
            } catch (e: any) {
                const msg = getFriendlyErrorMessage(e);
                showNotification(t('removeFailed', { error: msg }), 'error');
            }
        });
    };

    const handleSave = async () => {
        if (!name || !slug || !user || !productName || !productDescription || !productImageId || priceAfterDiscount <= 0) {
            showNotification(t('errorAllFieldsRequired'), 'error');
            return;
        }

        // Check duplicates if slug changed or new funnel
        const isSlugInUse = salesFunnels.some(f => 
            f.ownerId === user.id && 
            f.slug === slug && 
            f.id !== funnelId
        );

        if (isSlugInUse) {
            showNotification(t('errorSlugExists'), 'error');
            return;
        }
        
        showConfirmation(t('confirmSave'), async () => {
            setIsSaving(true);
            try {
                const currentId = funnelId || generateUUID();
                
                const funnelData: any = {
                    id: currentId,
                    ownerId: user.id,
                    name,
                    slug,
                    productName,
                    productDescription,
                    productImageId,
                    priceBeforeDiscount,
                    priceAfterDiscount,
                    createdAt: existingFunnel ? existingFunnel.createdAt : new Date().toISOString()
                };

                await saveDoc('salesFunnels', funnelData);
                
                // Update local ID to prevent creating duplicates on subsequent saves
                setFunnelId(currentId);
                
                showNotification(t('saveSuccess'), 'success');
                
                // Refresh
                setTimeout(() => {
                    window.location.reload();
                }, 1000);

            } catch (e: any) {
                 const msg = getFriendlyErrorMessage(e);
                 showNotification(t('saveFailed', { error: msg }), 'error');
                 setIsSaving(false);
            }
        });
    };

    const inputClasses = "w-full p-2 border border-gray-300 rounded bg-gray-50 text-black mt-1";
    const labelClasses = "block text-sm font-medium text-black";

    return (
        <div className="space-y-6 max-w-4xl mx-auto">
            <div className="flex justify-between items-center">
                <h2 className="text-3xl font-bold text-black">{existingFunnel ? t('editSalesFunnel') : t('createSalesFunnel')}</h2>
                <button onClick={onSave} className="px-6 py-2 border border-slate-300 rounded-lg text-slate-600 font-bold hover:bg-slate-50">{t('back')}</button>
            </div>
            
            <div className="bg-white p-6 rounded-lg border">
                <h3 className="text-xl font-semibold mb-4 text-black">{t('funnelInfo')}</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div>
                        <label className={labelClasses}>{t('funnelNameLabel')}</label>
                        <input type="text" value={name} onChange={e => setName(e.target.value)} className={inputClasses} />
                    </div>
                     <div>
                        <label className={labelClasses}>{t('funnelSlug')}</label>
                        <div dir="ltr" className="flex items-center mt-1">
                            <span className="inline-flex items-center px-3 rounded-l-md border border-r-0 border-gray-300 bg-gray-50 text-gray-500 text-sm">.../s/{user?.username}/</span>
                            <input type="text" value={slug} onChange={handleSlugChange} className="flex-1 min-w-0 block w-full px-3 py-2 rounded-none rounded-r-md border-gray-300 bg-gray-50 text-black" />
                        </div>
                    </div>
                </div>
            </div>

             <div className="bg-white p-6 rounded-lg border">
                <h3 className="text-xl font-semibold mb-4 text-black">{t('productDetails')}</h3>
                <div className="space-y-4">
                    <LocalizedInput label={t('productName')} value={productName} onChange={setProductName} />
                    <LocalizedInput label={t('productDescription')} value={productDescription} onChange={setProductDescription} isTextarea />
                    
                    <div>
                        <label className={labelClasses}>{t('productImage')}</label>
                        <input type="file" accept="image/*" onChange={e => handleImageUpload(e.target.files?.[0] || null)} className={`${inputClasses} file:mr-4 file:py-1 file:px-3 file:rounded-full file:border-0`} />
                        {isUploading && <div className="w-full bg-gray-200 rounded-full h-1.5 mt-2"><div className="bg-indigo-600 h-1.5 rounded-full" style={{ width: `${uploadProgress}%` }}></div></div>}
                        {productImagePreviewUrl && !isUploading && (
                            <div className="mt-2 relative inline-block">
                                <img src={productImagePreviewUrl} alt="Product Preview" className="h-32 w-auto border rounded" />
                                <button onClick={handleRemoveImage} className="absolute top-1 right-1 bg-white/70 p-1 rounded-full text-red-600 hover:bg-white"><TrashIcon className="h-4 w-4"/></button>
                            </div>
                        )}
                    </div>
                    
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-4 border-t">
                        <div>
                            <label className={labelClasses}>{t('priceBeforeDiscount')}</label>
                            <input type="number" value={priceBeforeDiscount || ''} onChange={e => setPriceBeforeDiscount(Number(e.target.value) || undefined)} className={inputClasses} placeholder="200000" />
                        </div>
                         <div>
                            <label className={labelClasses}>{t('priceAfterDiscount')}*</label>
                            <input type="number" value={priceAfterDiscount || ''} onChange={e => setPriceAfterDiscount(Number(e.target.value))} className={inputClasses} required placeholder="150000"/>
                        </div>
                    </div>
                </div>
            </div>

            <div className="flex justify-between items-center pt-6 border-t border-slate-200">
                {funnelId ? (
                    <button onClick={handleDelete} className="px-6 py-3 bg-red-50 text-red-600 font-bold rounded-lg hover:bg-red-100 flex items-center gap-2 transition-colors">
                        <TrashIcon className="w-5 h-5"/> {t('delete')}
                    </button>
                ) : <div></div>}
                
                <button onClick={handleSave} disabled={isSaving || isUploading} className="px-8 py-3 bg-gray-800 text-white font-bold rounded-lg hover:bg-gray-900 disabled:bg-gray-400 flex items-center gap-2">
                    {isSaving ? <span className="animate-spin w-4 h-4 border-2 border-white border-t-transparent rounded-full"></span> : null}
                    {isSaving ? t('saving') : t('save')}
                </button>
            </div>
        </div>
    );
};

// Helper for inputs that are not multilingual
const LocalizedInput: React.FC<{
    label: string;
    value: string;
    onChange: (newValue: string) => void;
    isTextarea?: boolean;
}> = ({ label, value, onChange, isTextarea = false }) => {
    const Component = isTextarea ? 'textarea' : 'input';
    const inputClasses = "w-full p-2 border border-gray-300 rounded bg-gray-50 text-black mt-1";
    return (
        <div>
            <label className="block text-sm font-medium text-black">{label}</label>
            <Component
                value={value}
                onChange={e => onChange(e.target.value)}
                className={inputClasses}
                rows={isTextarea ? 5 : undefined}
            />
        </div>
    );
};
