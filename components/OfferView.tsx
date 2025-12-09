
import React, { useState, useEffect, useRef } from 'react';
import { useParams } from 'react-router-dom';
import { supabase } from '../services/supabaseClient';
import { OfferFunnel } from '../types';
import { useNotification } from '../contexts/NotificationContext';
import { CheckCircleIcon, GiftIcon, UserCircleIcon, CameraIcon } from './Icons';
import { useDb, toCamel } from './Auth';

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

const OfferView: React.FC = () => {
    const { username, slug } = useParams<{ username?: string; slug?: string }>();
    const { showNotification } = useNotification();
    const { saveDoc } = useDb();

    const [offerFunnel, setOfferFunnel] = useState<OfferFunnel | null>(null);
    const [isLoading, setIsLoading] = useState(true);
    const [name, setName] = useState('');
    const [membershipNumber, setMembershipNumber] = useState('');
    const [receiptFile, setReceiptFile] = useState<File | null>(null);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [success, setSuccess] = useState(false);
    const visitIncremented = useRef(false);

    // Optimized Fetch: Direct Supabase call with exact match preference
    useEffect(() => {
        const loadOffer = async () => {
            setIsLoading(true);
            try {
                if (username && slug) {
                    let decodedUsername = username;
                    try { decodedUsername = decodeURIComponent(username).trim(); } catch {}

                    // 1. Get Owner ID
                    const { data: u, error: uErr } = await supabase
                        .from('profiles')
                        .select('id, username')
                        .ilike('username', decodedUsername)
                        .maybeSingle();

                    if (!u || uErr) throw new Error("User not found");

                    // 2. Fetch Specific Offer (Direct match)
                    const { data: matched, error: fErr } = await supabase
                        .from('offer_funnels')
                        .select('*')
                        .eq('owner_id', u.id)
                        .eq('slug', slug)
                        .maybeSingle();

                    let targetOffer = matched;

                    // 3. Fallback to fuzzy match if direct fails
                    if (!targetOffer) {
                        const { data: allOffers } = await supabase
                            .from('offer_funnels')
                            .select('id, name, slug')
                            .eq('owner_id', u.id);
                        
                        if (allOffers) {
                            const targetSlug = normalizeString(slug);
                            const fuzzyMatched = allOffers.find(f => normalizeString(f.slug) === targetSlug) ||
                                                 allOffers.find(f => normalizeString(f.name) === targetSlug);
                            if (fuzzyMatched) {
                                const { data: fullOffer } = await supabase.from('offer_funnels').select('*').eq('id', fuzzyMatched.id).single();
                                targetOffer = fullOffer;
                            }
                        }
                    }

                    if (!targetOffer) throw new Error("Offer not found");

                    setOfferFunnel(toCamel(targetOffer));

                    // Increment Visits (Execute only once per mount)
                    if (!visitIncremented.current) {
                        visitIncremented.current = true;
                        supabase.from('offer_funnels')
                            .update({ visits: (targetOffer.visits || 0) + 1 })
                            .eq('id', targetOffer.id)
                            .then(({ error }) => {
                                if(error) console.warn("Failed to increment visits for offer", error);
                            });
                    }
                }
            } catch (error) {
                console.error("Load Error:", error);
            } finally {
                setIsLoading(false);
            }
        };
        loadOffer();
    }, [username, slug]);

    const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (file) {
            if (file.size > 5 * 1024 * 1024) {
                showNotification('حجم الصورة كبير جداً (الحد الأقصى 5MB)', 'error');
                return;
            }
            setReceiptFile(file);
        }
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!offerFunnel || !name.trim() || !membershipNumber.trim()) {
            showNotification('يرجى ملء جميع الحقول المطلوبة', 'error');
            return;
        }
        
        setIsSubmitting(true);

        try {
            let receiptImageId = '';
            
            // 1. Upload Image (Public Upload)
            if (receiptFile) {
                const fileExt = receiptFile.name.split('.').pop();
                const fileName = `receipts/${offerFunnel.ownerId}/${Date.now()}_${Math.random().toString(36).substring(7)}.${fileExt}`;
                
                const { error: uploadError } = await supabase.storage
                    .from('images')
                    .upload(fileName, receiptFile, {
                        cacheControl: '3600',
                        upsert: false
                    });

                if (uploadError) throw uploadError;
                
                const { data: { publicUrl } } = supabase.storage.from('images').getPublicUrl(fileName);
                receiptImageId = publicUrl;
            }

            // 2. Insert Data (Crucial: Pass owner_id explicitely)
            const payload = {
                offer_funnel_id: offerFunnel.id,
                owner_id: offerFunnel.ownerId, 
                participant_name: name,
                membership_number: membershipNumber,
                receipt_image_id: receiptImageId,
                created_at: new Date().toISOString()
            };

            const { error: insertError } = await supabase
                .from('offer_participants')
                .insert(payload);

            if (insertError) throw insertError;

            // Notifications disabled to prevent RLS errors

            setSuccess(true);
        } catch (error: any) {
            console.error("Submission Error:", error);
            showNotification('فشل في الإرسال: ' + (error.message || 'خطأ غير معروف'), 'error');
        } finally {
            setIsSubmitting(false);
        }
    }

    if (isLoading) {
        return (
            <div className="flex items-center justify-center min-h-screen bg-slate-50">
                <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-600"></div>
            </div>
        );
    }

    if (!offerFunnel) {
        return (
            <div className="flex items-center justify-center min-h-screen bg-slate-50">
                <div className="text-center p-8 bg-white rounded-2xl shadow-lg max-w-md mx-4">
                    <div className="text-red-500 mb-4 text-5xl">⚠️</div>
                    <h2 className="text-2xl font-bold text-slate-800 mb-2">عفواً</h2>
                    <p className="text-slate-500">هذا العرض غير موجود أو تم حذفه.</p>
                </div>
            </div>
        );
    }
    
    if (success) {
        return (
             <div className="flex items-center justify-center min-h-screen bg-gradient-to-br from-emerald-50 to-teal-50 p-4">
                <div className="text-center p-10 bg-white rounded-3xl shadow-xl max-w-lg mx-auto border border-emerald-100 animate-fade-in-up">
                    <div className="w-24 h-24 bg-emerald-100 rounded-full flex items-center justify-center mx-auto mb-6">
                        <CheckCircleIcon className="w-12 h-12 text-emerald-600" />
                    </div>
                    <h2 className="text-3xl font-bold text-emerald-800 mb-4">تم التسجيل بنجاح!</h2>
                    <p className="text-slate-600 text-lg">شكراً لك، تم استلام بياناتك وإثبات العضوية بنجاح.</p>
                </div>
            </div>
        )
    }

    return (
        <div className="min-h-screen bg-[#f8fafc] py-8 px-4 sm:px-6 lg:px-8 flex flex-col items-center justify-center font-sans">
            <div className="max-w-md w-full bg-white rounded-[32px] shadow-2xl overflow-hidden border border-white">
                
                {/* Image Header */}
                <div className="relative h-48 sm:h-64 bg-slate-200">
                    {offerFunnel.offerImageId ? (
                        <img 
                            src={offerFunnel.offerImageId} 
                            alt={offerFunnel.name} 
                            className="w-full h-full object-cover"
                        />
                    ) : (
                        <div className="w-full h-full flex items-center justify-center bg-indigo-50 text-indigo-200">
                            <GiftIcon className="w-20 h-20" />
                        </div>
                    )}
                    <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent"></div>
                    <h1 className="absolute bottom-6 right-6 text-3xl font-bold text-white drop-shadow-md">
                        {offerFunnel.name}
                    </h1>
                </div>

                <div className="p-8">
                    <p className="text-slate-500 text-sm mb-6 flex items-center gap-2">
                        <UserCircleIcon className="w-5 h-5"/>
                        سجل بياناتك للمشاركة في هذا العرض الحصري
                    </p>

                    <form className="space-y-5" onSubmit={handleSubmit}>
                        <div className="space-y-1">
                            <label htmlFor="name" className="text-sm font-bold text-slate-700 block">الاسم الثلاثي</label>
                            <input 
                                type="text" 
                                id="name" 
                                value={name} 
                                onChange={e => setName(e.target.value)} 
                                required 
                                className="w-full px-4 py-3.5 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none transition-all text-slate-900 placeholder-slate-400" 
                                placeholder="اكتب اسمك الكامل"
                            />
                        </div>
                        <div className="space-y-1">
                            <label htmlFor="membership" className="text-sm font-bold text-slate-700 block">رقم العضوية</label>
                            <input 
                                type="text" 
                                id="membership" 
                                value={membershipNumber} 
                                onChange={e => setMembershipNumber(e.target.value)} 
                                required 
                                className="w-full px-4 py-3.5 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none transition-all text-slate-900 font-mono text-left" 
                                placeholder="DXNxxxxxxx"
                                dir="ltr"
                            />
                        </div>
                        
                        <div className="space-y-2 pt-2">
                            <label className="text-sm font-bold text-slate-700 block">صورة من السيستم (إثبات)</label>
                            <div className="relative group">
                                <input 
                                    type="file" 
                                    id="receipt" 
                                    accept="image/*"
                                    onChange={handleFileChange} 
                                    className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-10" 
                                />
                                <div className={`w-full px-4 py-4 border-2 border-dashed rounded-xl flex items-center justify-center gap-3 transition-all ${receiptFile ? 'border-emerald-400 bg-emerald-50 text-emerald-700' : 'border-slate-300 bg-slate-50 text-slate-500 group-hover:bg-slate-100'}`}>
                                    <CameraIcon className="w-6 h-6" />
                                    <span className="font-medium truncate max-w-[200px]">
                                        {receiptFile ? receiptFile.name : 'اضغط لرفع الصورة'}
                                    </span>
                                </div>
                            </div>
                            <p className="text-xs text-slate-400">يقبل صور .jpg, .png (الحد الأقصى 5 ميجا)</p>
                        </div>

                        <button 
                            type="submit" 
                            disabled={isSubmitting} 
                            className="w-full mt-4 flex justify-center items-center py-4 px-6 border border-transparent rounded-xl shadow-lg text-lg font-bold text-white bg-indigo-600 hover:bg-indigo-700 focus:outline-none focus:ring-4 focus:ring-indigo-200 disabled:bg-slate-300 disabled:cursor-not-allowed transition-all transform active:scale-95"
                        >
                            {isSubmitting ? (
                                <>
                                    <span className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin ml-2"></span>
                                    جاري الإرسال...
                                </>
                            ) : 'تأكيد وإرسال البيانات'}
                        </button>
                    </form>
                </div>
            </div>
            
            <div className="mt-8 text-slate-400 text-sm font-medium">
                Powered by Smart AI Automation
            </div>
        </div>
    );
};

export default OfferView;
