
import React, { useState, useEffect, useRef } from 'react';
import { useParams } from 'react-router-dom';
import { useAuth, useDb, toCamel } from './Auth';
import { SalesFunnel, Order, User } from '../types';
import { useLanguage } from '../i18n/LanguageContext';
import { useNotification } from '../contexts/NotificationContext';
import { supabase } from '../services/supabaseClient';

// Helper to normalize strings for robust matching
const normalizeString = (str: string) => {
    if (!str) return '';
    try {
        let s = decodeURIComponent(str);
        try { s = decodeURIComponent(s); } catch {}
        return s.toLowerCase().trim().replace(/[\s\-_]+/g, '').replace(/[^\w\u0600-\u06FF]/g, '');
    } catch (e) {
        return str.toLowerCase().replace(/[\s\-_]+/g, '');
    }
};

const SalesFunnelView: React.FC = () => {
    const { username, funnelSlug } = useParams<{ username?: string; funnelSlug?: string }>();
    const { saveDoc } = useDb();
    const { t } = useLanguage();
    const { showNotification } = useNotification();

    const [salesFunnel, setSalesFunnel] = useState<SalesFunnel | null>(null);
    const [isLoading, setIsLoading] = useState(true);
    const [notFound, setNotFound] = useState(false);
    
    // Order form state
    const [quantity, setQuantity] = useState(1);
    const [customerName, setCustomerName] = useState('');
    const [customerAddress, setCustomerAddress] = useState('');
    const [customerPhone, setCustomerPhone] = useState('');
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [orderSuccess, setOrderSuccess] = useState(false);
    const visitIncremented = useRef(false);


    useEffect(() => {
        const loadPublicSalesFunnel = async () => {
            setIsLoading(true);
            try {
                if (username && funnelSlug) {
                    let decodedUsername = username;
                    try { decodedUsername = decodeURIComponent(username).trim(); } catch {}

                    // 1. Fetch User
                    const { data: u, error: uError } = await supabase.from('profiles').select('id').ilike('username', decodedUsername).maybeSingle();
                    
                    if (uError || !u) {
                        setNotFound(true);
                        setIsLoading(false);
                        return;
                    }

                    // 2. Fetch Specific Sales Funnel (Direct Match First)
                    const { data: matched, error: fError } = await supabase.from('sales_funnels')
                        .select('*')
                        .eq('owner_id', u.id)
                        .eq('slug', funnelSlug)
                        .maybeSingle();
                    
                    if (matched) {
                        setSalesFunnel(toCamel(matched));
                        setNotFound(false);
                        
                        // Increment Visits
                        if (!visitIncremented.current) {
                            visitIncremented.current = true;
                            supabase.from('sales_funnels')
                                .update({ visits: (matched.visits || 0) + 1 })
                                .eq('id', matched.id)
                                .then(({ error }) => {
                                    if(error) console.warn("Failed to increment visits", error);
                                });
                        }
                    } else {
                        // Fallback: Fetch all and fuzzy match (only if direct match failed)
                        const { data: allFunnels } = await supabase.from('sales_funnels').select('id, name, slug').eq('owner_id', u.id);
                        if (allFunnels) {
                            const targetSlug = normalizeString(funnelSlug);
                            const fuzzyMatched = allFunnels.find(f => normalizeString(f.slug) === targetSlug) ||
                                                 allFunnels.find(f => normalizeString(f.name) === targetSlug);
                            
                            if (fuzzyMatched) {
                                const { data: fullFunnel } = await supabase.from('sales_funnels').select('*').eq('id', fuzzyMatched.id).single();
                                setSalesFunnel(toCamel(fullFunnel));
                                setNotFound(false);
                            } else {
                                setNotFound(true);
                            }
                        } else {
                            setNotFound(true);
                        }
                    }
                } else {
                    setNotFound(true);
                }
            } catch (error) {
                console.error("Error loading sales funnel:", error);
                setNotFound(true);
            } finally {
                setIsLoading(false);
            }
        };

        loadPublicSalesFunnel();
    }, [username, funnelSlug]);

    const productImage = salesFunnel?.productImageId;

    const handleQuantityChange = (amount: number) => {
        setQuantity(prev => Math.max(1, prev + amount));
    };
    
    const handleSubmitOrder = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!salesFunnel || !customerName.trim() || !customerAddress.trim() || !customerPhone.trim()) {
            showNotification(t('errorAllFieldsRequired'), 'error');
            return;
        }
        setIsSubmitting(true);

        try {
            // Generate UUID on client to prevent null constraint error if DB default is missing
            const newOrderId = crypto.randomUUID();

            const newOrderData: any = {
                id: newOrderId,
                salesFunnelId: salesFunnel.id,
                ownerId: salesFunnel.ownerId,
                customerName,
                customerAddress,
                customerPhone,
                quantity,
                totalPrice: quantity * salesFunnel.priceAfterDiscount,
                status: 'PENDING',
                createdAt: new Date().toISOString()
            };
            
            await saveDoc('orders', newOrderData);
            
            // Notifications disabled to prevent RLS errors

            setOrderSuccess(true);
        } catch (error: any) {
            console.error(error);
            showNotification(t('saveFailed', { error: error.message }), 'error');
        } finally {
            setIsSubmitting(false);
        }
    }


    if (isLoading) {
        return <div className="flex items-center justify-center min-h-screen"><p>{t('loading')}</p></div>;
    }

    if (notFound || !salesFunnel) {
        return (
            <div className="flex items-center justify-center min-h-screen bg-gray-100">
                <div className="text-center p-10 text-red-500 bg-white rounded-lg shadow-md">
                    <h2 className="text-2xl font-bold mb-2">{t('error')}</h2>
                    <p>{t('funnelNotFound')}</p>
                </div>
            </div>
        );
    }
    
    if (orderSuccess) {
        return (
             <div className="flex items-center justify-center min-h-screen bg-green-50">
                <div className="text-center p-10 bg-white rounded-lg shadow-xl max-w-lg mx-auto">
                    <h2 className="text-3xl font-bold text-green-600 mb-4">{t('orderSuccessTitle')}</h2>
                    <p className="text-gray-700">{t('orderSuccessMessage')}</p>
                </div>
            </div>
        )
    }

    const total = (quantity * salesFunnel.priceAfterDiscount).toLocaleString();
    const hasDiscount = salesFunnel.priceBeforeDiscount && salesFunnel.priceBeforeDiscount > salesFunnel.priceAfterDiscount;

    return (
        <div className="bg-gray-50 min-h-screen py-8 px-4 sm:px-6 lg:px-8">
            <div className="max-w-4xl mx-auto">
                <div className="bg-white shadow-xl rounded-lg overflow-hidden md:grid md:grid-cols-2 md:gap-x-8">
                    {/* Product Image */}
                    <div className="md:col-span-1">
                        {productImage && <img src={productImage} alt={salesFunnel.productName} className="w-full h-full object-cover"/>}
                    </div>

                    {/* Product Details & Order Form */}
                    <div className="p-6 md:col-span-1 flex flex-col">
                        <h1 className="text-3xl font-bold text-gray-900">{salesFunnel.productName}</h1>
                        <p className="text-gray-600 mt-4 whitespace-pre-line">{salesFunnel.productDescription}</p>
                        
                        {/* Price */}
                        <div className="my-6">
                            <span className="text-4xl font-bold text-indigo-600">{salesFunnel.priceAfterDiscount.toLocaleString()} {t('currency')}</span>
                            {hasDiscount && (
                                <span className="ml-3 text-xl text-gray-400 line-through">{salesFunnel.priceBeforeDiscount?.toLocaleString()} {t('currency')}</span>
                            )}
                        </div>

                        {/* Order Form */}
                        <form onSubmit={handleSubmitOrder} className="space-y-6">
                            {/* Quantity */}
                            <div>
                                <label className="block text-sm font-medium text-gray-700">{t('quantity')}</label>
                                <div className="mt-1 flex items-center">
                                    <button type="button" onClick={() => handleQuantityChange(-1)} className="px-4 py-2 border rounded-l-md">-</button>
                                    <span className="w-16 text-center border-t border-b">{quantity}</span>
                                    <button type="button" onClick={() => handleQuantityChange(1)} className="px-4 py-2 border rounded-r-md">+</button>
                                </div>
                            </div>
                            
                            {/* Customer Info */}
                            <div>
                                <label htmlFor="name" className="block text-sm font-medium text-gray-700">{t('customerName')}</label>
                                <input type="text" id="name" value={customerName} onChange={e => setCustomerName(e.target.value)} required className="mt-1 block w-full border-gray-300 rounded-md shadow-sm" />
                            </div>
                             <div>
                                <label htmlFor="address" className="block text-sm font-medium text-gray-700">{t('customerAddress')}</label>
                                <input type="text" id="address" value={customerAddress} onChange={e => setCustomerAddress(e.target.value)} required className="mt-1 block w-full border-gray-300 rounded-md shadow-sm" />
                            </div>
                             <div>
                                <label htmlFor="phone" className="block text-sm font-medium text-gray-700">{t('customerPhone')}</label>
                                <input type="tel" id="phone" value={customerPhone} onChange={e => setCustomerPhone(e.target.value)} required className="mt-1 block w-full border-gray-300 rounded-md shadow-sm" />
                            </div>

                            {/* Total & Submit */}
                            <div className="pt-6 border-t">
                                <div className="flex justify-between items-center font-bold text-xl">
                                    <span>{t('totalPrice')}</span>
                                    <span>{total} {t('currency')}</span>
                                </div>
                                 <button type="submit" disabled={isSubmitting} className="mt-4 w-full bg-gray-800 text-white py-3 rounded-md font-semibold text-lg hover:bg-gray-900 disabled:bg-gray-400 flex items-center justify-center gap-2">
                                    {isSubmitting ? <span className="animate-spin w-5 h-5 border-2 border-white border-t-transparent rounded-full"></span> : null}
                                    {isSubmitting ? t('saving') : t('submitOrder')}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default SalesFunnelView;
