
import React, { useState, useMemo, useEffect, useRef } from 'react';
import { useAuth } from './Auth';
import { useFunnels } from '../hooks/useSupabase';
import { useLanguage } from '../i18n/LanguageContext';
import { WhatsAppIcon, CheckCircleIcon, TrashIcon, PlusIcon, SettingsIcon, UsersIcon, SendIcon, CloseIcon, ClockIcon, XCircleIcon, ChevronLeftIcon, ChevronDownIcon } from './Icons';
import { useNotification } from '../contexts/NotificationContext';
import { supabase } from '../services/supabaseClient';

// --- Constants ---
const countryDialCodes: Record<string, string> = {
    "العراق": "964", "السعودية": "966", "مصر": "20", "الإمارات": "971", "الأردن": "962",
    "الكويت": "965", "قطر": "974", "البحرين": "973", "عمان": "968", "اليمن": "967",
    "سوريا": "963", "لبنان": "961", "فلسطين": "970", "ليبيا": "218", "تونس": "216",
    "الجزائر": "213", "المغرب": "212", "موريتانيا": "222", "السودان": "249",
    "الصومال": "252", "جيبوتي": "253", "جزر القمر": "269", "تركيا": "90"
};

// --- Types ---
type SendingMode = 'browser' | 'api';
type Contact = { 
    id: string; 
    name: string; 
    phone: string; 
    country?: string;
    status?: 'pending' | 'sending' | 'sent' | 'failed';
    log?: string;
    completed?: boolean;
};

const ITEMS_PER_PAGE = 50;

const BulkMessaging: React.FC = () => {
    const { user } = useAuth();
    const { data: funnels = [], isLoading: isLoadingFunnels } = useFunnels();
    const { t } = useLanguage();
    const { showNotification } = useNotification();

    // --- State: Configuration ---
    const [step, setStep] = useState<1 | 2 | 3>(1);
    const [sendingMode, setSendingMode] = useState<SendingMode>('browser');
    
    // API Config (Green-API)
    const [apiInstanceId, setApiInstanceId] = useState('');
    const [apiToken, setApiToken] = useState('');
    const [isApiValid, setIsApiValid] = useState(false);
    const [checkingApi, setCheckingApi] = useState(false);

    // --- State: Audience (Step 1) ---
    const [selectedFunnels, setSelectedFunnels] = useState<string[]>([]);
    const [leadStatusFilter, setLeadStatusFilter] = useState<'all' | 'completed' | 'in-progress'>('all');
    const [contacts, setContacts] = useState<Contact[]>([]);
    const [selectedContactIds, setSelectedContactIds] = useState<Set<string>>(new Set());
    const [isLoadingContacts, setIsLoadingContacts] = useState(false);
    const [currentPage, setCurrentPage] = useState(1);

    // --- State: Message (Step 2) ---
    const [message, setMessage] = useState('');
    
    // --- State: Campaign (Step 3) ---
    const [isCampaignRunning, setIsCampaignRunning] = useState(false);
    const [campaignProgress, setCampaignProgress] = useState(0);
    const [processedCount, setProcessedCount] = useState(0);
    const [successCount, setSuccessCount] = useState(0);
    const [failCount, setFailCount] = useState(0);
    const stopCampaignRef = useRef(false);

    // --- Helpers ---
    const myFunnels = useMemo(() => funnels, [funnels]);

    const formatPhoneNumber = (phone: string, country?: string) => {
        let p = phone.replace(/[^0-9]/g, '');
        if (country && countryDialCodes[country]) {
            const code = countryDialCodes[country];
            if (p.startsWith('0')) p = p.substring(1);
            if (!p.startsWith(code)) {
                p = code + p;
            }
        }
        return p;
    };

    // --- Step 1 Logic: Fetch & Select Contacts ---
    const fetchContacts = async () => {
        setIsLoadingContacts(true);
        try {
            let query = supabase.from('leads').select('id, name, phone, country, funnel_id, progress, created_at');
            
            if (user?.role !== 'SUPER_ADMIN') {
                const myFunnelIds = myFunnels.map(f => f.id);
                if (myFunnelIds.length > 0) {
                    query = query.in('funnel_id', myFunnelIds);
                } else {
                    setContacts([]);
                    setIsLoadingContacts(false);
                    return;
                }
            }

            if (selectedFunnels.length > 0) {
                query = query.in('funnel_id', selectedFunnels);
            }

            // PERFORMANCE: Safety limit to prevent browser crash
            query = query.limit(2000);

            const { data, error } = await query;
            if (error) throw error;

            let filtered = (data || []).map((l: any) => ({
                id: l.id,
                name: l.name || 'عميل',
                phone: l.phone,
                country: l.country,
                status: 'pending' as const,
                completed: l.progress?.completed
            }));

            if (leadStatusFilter === 'completed') filtered = filtered.filter(l => l.completed);
            if (leadStatusFilter === 'in-progress') filtered = filtered.filter(l => !l.completed);

            filtered = filtered.filter(l => l.phone && l.phone.length > 5);

            setContacts(filtered);
            setSelectedContactIds(new Set(filtered.map(c => c.id)));
            setCurrentPage(1); // Reset to first page
            
            if (filtered.length >= 2000) {
                showNotification("تم جلب آخر 2000 عميل للحفاظ على الأداء", "info");
            }

        } catch (err: any) {
            console.error(err);
            showNotification(t('errorFetchingLeads'), 'error');
        } finally {
            setIsLoadingContacts(false);
        }
    };

    const toggleContact = (id: string) => {
        const newSet = new Set(selectedContactIds);
        if (newSet.has(id)) newSet.delete(id);
        else newSet.add(id);
        setSelectedContactIds(newSet);
    };

    const toggleAllContacts = () => {
        if (selectedContactIds.size === contacts.length) {
            setSelectedContactIds(new Set());
        } else {
            setSelectedContactIds(new Set(contacts.map(c => c.id)));
        }
    };

    const toggleCurrentPageContacts = () => {
        const start = (currentPage - 1) * ITEMS_PER_PAGE;
        const currentContacts = contacts.slice(start, start + ITEMS_PER_PAGE);
        const allSelected = currentContacts.every(c => selectedContactIds.has(c.id));
        
        const newSet = new Set(selectedContactIds);
        currentContacts.forEach(c => {
            if (allSelected) newSet.delete(c.id);
            else newSet.add(c.id);
        });
        setSelectedContactIds(newSet);
    }

    // --- Step 2 Logic: API Validation ---
    const validateGreenApi = async () => {
        if (!apiInstanceId || !apiToken) {
            showNotification("يرجى إدخال بيانات الربط", 'error');
            return;
        }
        setCheckingApi(true);
        try {
            const url = `https://api.green-api.com/waInstance${apiInstanceId}/getStateInstance/${apiToken}`;
            const response = await fetch(url);
            const data = await response.json();
            
            if (data.stateInstance === 'authorized') {
                setIsApiValid(true);
                showNotification("تم الاتصال بواتساب بنجاح ✅", 'success');
            } else {
                setIsApiValid(false);
                showNotification(`الحالة: ${data.stateInstance}. يرجى مسح كود QR في حساب Green-API`, 'error');
            }
        } catch (e) {
            setIsApiValid(false);
            showNotification("فشل الاتصال بالخادم. تأكد من البيانات.", 'error');
        } finally {
            setCheckingApi(false);
        }
    };

    // --- Step 3 Logic: Campaign Runner ---
    const startCampaign = async () => {
        if (selectedContactIds.size === 0) return;
        
        stopCampaignRef.current = false;
        setIsCampaignRunning(true);
        setProcessedCount(0);
        setSuccessCount(0);
        setFailCount(0);

        const targets = contacts.filter(c => selectedContactIds.has(c.id));
        
        for (let i = 0; i < targets.length; i++) {
            if (stopCampaignRef.current) break;

            const contact = targets[i];
            
            setContacts(prev => prev.map(c => c.id === contact.id ? { ...c, status: 'sending' } : c));

            const personalization = { '{name}': contact.name, '{phone}': contact.phone };
            let finalMsg = message;
            Object.entries(personalization).forEach(([key, val]) => {
                finalMsg = finalMsg.replace(new RegExp(key, 'g'), val);
            });

            const phone = formatPhoneNumber(contact.phone, contact.country);
            
            try {
                if (sendingMode === 'api') {
                    const url = `https://api.green-api.com/waInstance${apiInstanceId}/sendMessage/${apiToken}`;
                    const payload = {
                        chatId: `${phone}@c.us`,
                        message: finalMsg
                    };
                    
                    const res = await fetch(url, {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify(payload)
                    });
                    
                    if (res.ok) {
                        setContacts(prev => prev.map(c => c.id === contact.id ? { ...c, status: 'sent', log: 'تم الإرسال بنجاح' } : c));
                        setSuccessCount(prev => prev + 1);
                    } else {
                        throw new Error('API Error');
                    }
                    
                    await new Promise(r => setTimeout(r, 2000)); 

                } else {
                    const url = `https://wa.me/${phone}?text=${encodeURIComponent(finalMsg)}`;
                    const win = window.open(url, '_blank');
                    
                    setContacts(prev => prev.map(c => c.id === contact.id ? { ...c, status: 'sent', log: 'تم فتح المحادثة' } : c));
                    setSuccessCount(prev => prev + 1);

                    await new Promise(r => setTimeout(r, 1500)); 
                }
            } catch (err) {
                console.error(err);
                setContacts(prev => prev.map(c => c.id === contact.id ? { ...c, status: 'failed', log: 'فشل الإرسال' } : c));
                setFailCount(prev => prev + 1);
            }

            setProcessedCount(prev => prev + 1);
            setCampaignProgress(Math.round(((i + 1) / targets.length) * 100));
        }

        setIsCampaignRunning(false);
        if (!stopCampaignRef.current) {
            showNotification("اكتملت الحملة!", 'success');
        }
    };

    const stopCampaign = () => {
        stopCampaignRef.current = true;
        setIsCampaignRunning(false);
    };

    // Pagination Calculation
    const totalPages = Math.ceil(contacts.length / ITEMS_PER_PAGE);
    const paginatedContacts = useMemo(() => {
        const start = (currentPage - 1) * ITEMS_PER_PAGE;
        return contacts.slice(start, start + ITEMS_PER_PAGE);
    }, [contacts, currentPage]);

    const renderStep1 = () => (
        <div className="space-y-6 animate-fade-in-up">
            <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200">
                <h3 className="text-lg font-bold text-slate-800 mb-4 flex items-center gap-2">
                    <UsersIcon className="w-5 h-5 text-indigo-600"/> 
                    1. تحديد الجمهور
                </h3>
                
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
                    <div>
                        <label className="block text-sm font-medium text-slate-700 mb-1">المسارات (Funnels)</label>
                        {isLoadingFunnels ? (
                            <div className="text-center p-4 border border-slate-300 rounded-lg bg-slate-50 text-slate-500 text-sm flex items-center justify-center gap-2">
                                <span className="animate-spin w-4 h-4 border-2 border-slate-400 border-t-transparent rounded-full"></span>
                                جاري تحميل المسارات...
                            </div>
                        ) : myFunnels.length === 0 ? (
                            <div className="text-center p-4 border border-slate-300 rounded-lg bg-slate-50 text-slate-500 text-sm">لا توجد مسارات متاحة</div>
                        ) : (
                            <div className="max-h-32 overflow-y-auto border border-slate-300 rounded-lg p-2 bg-slate-50">
                                {myFunnels.map(f => (
                                    <label key={f.id} className="flex items-center gap-2 p-1 hover:bg-slate-100 rounded cursor-pointer">
                                        <input 
                                            type="checkbox" 
                                            checked={selectedFunnels.includes(f.id)}
                                            onChange={() => {
                                                setSelectedFunnels(prev => prev.includes(f.id) ? prev.filter(id => id !== f.id) : [...prev, f.id]);
                                            }}
                                            className="rounded text-indigo-600 focus:ring-indigo-500"
                                        />
                                        <span className="text-sm text-slate-700 truncate">{f.name}</span>
                                    </label>
                                ))}
                            </div>
                        )}
                    </div>
                    <div>
                        <label className="block text-sm font-medium text-slate-700 mb-1">حالة العميل</label>
                        <select 
                            value={leadStatusFilter} 
                            onChange={e => setLeadStatusFilter(e.target.value as any)}
                            className="w-full p-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none"
                        >
                            <option value="all">الكل</option>
                            <option value="completed">أكملوا المسار</option>
                            <option value="in-progress">لم يكملوا المسار</option>
                        </select>
                    </div>
                    <div className="flex items-end">
                        <button 
                            onClick={fetchContacts} 
                            disabled={isLoadingContacts}
                            className="w-full bg-slate-900 text-white py-2.5 rounded-lg hover:bg-black font-bold transition flex items-center justify-center gap-2"
                        >
                            {isLoadingContacts ? <span className="animate-spin h-4 w-4 border-2 border-white border-t-transparent rounded-full"></span> : <UsersIcon className="w-4 h-4"/>}
                            جلب العملاء
                        </button>
                    </div>
                </div>

                {contacts.length > 0 && (
                    <div className="border rounded-xl overflow-hidden shadow-sm">
                        <div className="bg-slate-50 px-4 py-3 border-b flex justify-between items-center">
                            <span className="font-bold text-sm text-slate-600">تم العثور على {contacts.length} عميل (محدد: {selectedContactIds.size})</span>
                            <div className="flex gap-2">
                                <button onClick={toggleCurrentPageContacts} className="text-xs bg-white border px-2 py-1 rounded hover:bg-gray-50">
                                    تحديد الصفحة الحالية
                                </button>
                                <button onClick={toggleAllContacts} className="text-xs bg-indigo-50 text-indigo-600 px-2 py-1 rounded hover:bg-indigo-100 font-bold">
                                    {selectedContactIds.size === contacts.length ? 'إلغاء الكل' : 'تحديد الكل'}
                                </button>
                            </div>
                        </div>
                        <div className="min-h-[300px]">
                            <table className="w-full text-right text-sm">
                                <thead className="bg-white border-b">
                                    <tr>
                                        <th className="p-3 w-10">#</th>
                                        <th className="p-3">الاسم</th>
                                        <th className="p-3">الهاتف</th>
                                        <th className="p-3">الدولة</th>
                                        <th className="p-3">الحالة</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-100 bg-white">
                                    {paginatedContacts.map(c => (
                                        <tr key={c.id} className={`hover:bg-slate-50 transition-colors ${selectedContactIds.has(c.id) ? 'bg-indigo-50/30' : ''}`}>
                                            <td className="p-3"><input type="checkbox" checked={selectedContactIds.has(c.id)} onChange={() => toggleContact(c.id)} /></td>
                                            <td className="p-3 font-medium text-slate-800">{c.name}</td>
                                            <td className="p-3 font-mono dir-ltr text-slate-500">{c.phone}</td>
                                            <td className="p-3 text-slate-600">{c.country || '-'}</td>
                                            <td className="p-3">
                                                {c.completed ? <span className="text-green-600 text-xs font-bold bg-green-50 px-2 py-0.5 rounded-full">مكتمل</span> : <span className="text-amber-600 text-xs font-bold bg-amber-50 px-2 py-0.5 rounded-full">جاري</span>}
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                        
                        {/* Pagination Controls */}
                        {totalPages > 1 && (
                            <div className="bg-white px-4 py-3 border-t flex justify-between items-center">
                                <button 
                                    onClick={() => setCurrentPage(p => Math.max(1, p - 1))} 
                                    disabled={currentPage === 1}
                                    className="p-2 border rounded-lg hover:bg-slate-50 disabled:opacity-50 disabled:cursor-not-allowed"
                                >
                                    <ChevronLeftIcon className="w-4 h-4 rotate-180" /> {/* Right arrow for RTL prev */}
                                </button>
                                <span className="text-sm font-bold text-slate-600">
                                    صفحة {currentPage} من {totalPages}
                                </span>
                                <button 
                                    onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))} 
                                    disabled={currentPage === totalPages}
                                    className="p-2 border rounded-lg hover:bg-slate-50 disabled:opacity-50 disabled:cursor-not-allowed"
                                >
                                    <ChevronLeftIcon className="w-4 h-4" /> {/* Left arrow for RTL next */}
                                </button>
                            </div>
                        )}
                    </div>
                )}
            </div>
            
            <div className="flex justify-end">
                <button 
                    onClick={() => setStep(2)} 
                    disabled={selectedContactIds.size === 0}
                    className="bg-indigo-600 text-white px-8 py-3 rounded-xl font-bold hover:bg-indigo-700 disabled:bg-slate-300 disabled:cursor-not-allowed transition flex items-center gap-2 shadow-lg hover:shadow-indigo-200 transform hover:-translate-y-0.5"
                >
                    التالي: كتابة الرسالة <SendIcon className="w-4 h-4 rtl:rotate-180"/>
                </button>
            </div>
        </div>
    );

    const renderStep2 = () => (
        <div className="space-y-6 animate-fade-in-up">
            <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200">
                <h3 className="text-lg font-bold text-slate-800 mb-4 flex items-center gap-2">
                    <SendIcon className="w-5 h-5 text-indigo-600"/> 
                    2. إعداد الرسالة وطريقة الإرسال
                </h3>

                <div className="mb-6">
                    <label className="block text-sm font-medium text-slate-700 mb-2">نص الرسالة</label>
                    <textarea 
                        value={message}
                        onChange={e => setMessage(e.target.value)}
                        className="w-full p-4 border border-slate-300 rounded-xl h-40 focus:ring-2 focus:ring-indigo-500 outline-none"
                        placeholder="مرحباً {name}، لدينا عرض خاص لك..."
                    />
                    <div className="mt-2 flex gap-2">
                        <button onClick={() => setMessage(prev => prev + ' {name} ')} className="text-xs bg-slate-100 hover:bg-slate-200 px-2 py-1 rounded text-slate-600 font-bold border border-slate-300 transition">+ اسم العميل</button>
                        <button onClick={() => setMessage(prev => prev + ' {phone} ')} className="text-xs bg-slate-100 hover:bg-slate-200 px-2 py-1 rounded text-slate-600 font-bold border border-slate-300 transition">+ رقم الهاتف</button>
                    </div>
                </div>

                <div className="border-t pt-6">
                    <label className="block text-sm font-bold text-slate-800 mb-4">طريقة الإرسال (الربط)</label>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div 
                            onClick={() => setSendingMode('browser')}
                            className={`p-4 rounded-xl border-2 cursor-pointer transition flex items-start gap-3 ${sendingMode === 'browser' ? 'border-indigo-600 bg-indigo-50' : 'border-slate-200 hover:border-indigo-200'}`}
                        >
                            <div className="bg-white p-2 rounded-full shadow-sm"><WhatsAppIcon className="w-6 h-6 text-green-500"/></div>
                            <div>
                                <h4 className="font-bold text-slate-900">إرسال عبر المتصفح (مجاني)</h4>
                                <p className="text-xs text-slate-500 mt-1">يفتح واتساب ويب لكل عميل. يتطلب منك الضغط على "إرسال" أو الانتظار.</p>
                            </div>
                            {sendingMode === 'browser' && <CheckCircleIcon className="w-6 h-6 text-indigo-600 ms-auto"/>}
                        </div>

                        <div 
                            onClick={() => setSendingMode('api')}
                            className={`p-4 rounded-xl border-2 cursor-pointer transition flex items-start gap-3 ${sendingMode === 'api' ? 'border-indigo-600 bg-indigo-50' : 'border-slate-200 hover:border-indigo-200'}`}
                        >
                            <div className="bg-white p-2 rounded-full shadow-sm"><SettingsIcon className="w-6 h-6 text-purple-500"/></div>
                            <div>
                                <h4 className="font-bold text-slate-900">ربط حقيقي (Green-API)</h4>
                                <p className="text-xs text-slate-500 mt-1">إرسال في الخلفية تلقائياً. يتطلب اشتراك رمزي في خدمة Green-API.</p>
                            </div>
                            {sendingMode === 'api' && <CheckCircleIcon className="w-6 h-6 text-indigo-600 ms-auto"/>}
                        </div>
                    </div>

                    {sendingMode === 'api' && (
                        <div className="mt-4 p-4 bg-slate-50 rounded-xl border border-slate-200 animate-fade-in-up">
                            <h5 className="font-bold text-sm mb-3">إعدادات Green-API</h5>
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-3">
                                <div>
                                    <label className="text-xs font-bold text-slate-500">Instance ID</label>
                                    <input type="text" value={apiInstanceId} onChange={e => setApiInstanceId(e.target.value)} className="w-full p-2 border rounded-lg" placeholder="1101xxxxxx" />
                                </div>
                                <div>
                                    <label className="text-xs font-bold text-slate-500">API Token</label>
                                    <input type="password" value={apiToken} onChange={e => setApiToken(e.target.value)} className="w-full p-2 border rounded-lg" placeholder="ApiTokenInstance..." />
                                </div>
                            </div>
                            <div className="flex items-center gap-3">
                                <button 
                                    onClick={validateGreenApi} 
                                    disabled={checkingApi}
                                    className="px-4 py-2 bg-purple-600 text-white text-xs font-bold rounded-lg hover:bg-purple-700 disabled:opacity-50"
                                >
                                    {checkingApi ? 'جاري التحقق...' : 'فحص الاتصال'}
                                </button>
                                {isApiValid && <span className="text-green-600 text-xs font-bold flex items-center gap-1"><CheckCircleIcon className="w-4 h-4"/> متصل</span>}
                                {!isApiValid && !checkingApi && apiInstanceId && <span className="text-red-500 text-xs">غير متصل</span>}
                                <a href="https://green-api.com/en" target="_blank" className="text-xs text-indigo-600 underline ms-auto">الحصول على حساب Green-API</a>
                            </div>
                        </div>
                    )}
                </div>
            </div>

            <div className="flex justify-between">
                <button onClick={() => setStep(1)} className="px-6 py-3 border border-slate-300 rounded-xl font-bold text-slate-600 hover:bg-slate-50">رجوع</button>
                <button 
                    onClick={() => setStep(3)} 
                    disabled={!message || (sendingMode === 'api' && !isApiValid)}
                    className="bg-indigo-600 text-white px-8 py-3 rounded-xl font-bold hover:bg-indigo-700 disabled:bg-slate-300 disabled:cursor-not-allowed transition flex items-center gap-2"
                >
                    التالي: تنفيذ الحملة <SendIcon className="w-4 h-4 rtl:rotate-180"/>
                </button>
            </div>
        </div>
    );

    const renderStep3 = () => {
        const targets = contacts.filter(c => selectedContactIds.has(c.id));
        
        return (
            <div className="space-y-6 animate-fade-in-up">
                <div className="bg-white p-6 rounded-2xl shadow-lg border border-indigo-100">
                    <div className="flex justify-between items-center mb-6">
                        <div>
                            <h2 className="text-2xl font-bold text-slate-900">تنفيذ الحملة</h2>
                            <p className="text-slate-500 text-sm">أنت على وشك إرسال رسائل لـ <span className="font-bold text-indigo-600">{targets.length}</span> عميل.</p>
                        </div>
                        <div className="text-end">
                            <span className={`inline-block px-3 py-1 rounded-full text-xs font-bold ${sendingMode === 'api' ? 'bg-purple-100 text-purple-700' : 'bg-blue-100 text-blue-700'}`}>
                                {sendingMode === 'api' ? 'وضع API (خلفية)' : 'وضع المتصفح'}
                            </span>
                        </div>
                    </div>

                    <div className="mb-6">
                        <div className="flex justify-between text-xs font-bold text-slate-600 mb-2">
                            <span>التقدم: {Math.round(campaignProgress)}%</span>
                            <span>{processedCount} / {targets.length}</span>
                        </div>
                        <div className="w-full bg-slate-100 rounded-full h-4 overflow-hidden">
                            <div className="bg-indigo-600 h-full transition-all duration-500 ease-out flex items-center justify-end pr-1" style={{width: `${campaignProgress}%`}}>
                                {campaignProgress > 5 && <span className="text-[8px] text-white animate-pulse">●</span>}
                            </div>
                        </div>
                    </div>

                    <div className="grid grid-cols-3 gap-4 mb-8">
                        <div className="bg-green-50 p-4 rounded-xl border border-green-100 text-center">
                            <p className="text-green-600 font-bold text-2xl">{successCount}</p>
                            <p className="text-xs text-green-700 uppercase font-bold">ناجح</p>
                        </div>
                        <div className="bg-red-50 p-4 rounded-xl border border-red-100 text-center">
                            <p className="text-red-600 font-bold text-2xl">{failCount}</p>
                            <p className="text-xs text-red-700 uppercase font-bold">فشل</p>
                        </div>
                        <div className="bg-slate-50 p-4 rounded-xl border border-slate-100 text-center">
                            <p className="text-slate-600 font-bold text-2xl">{targets.length - processedCount}</p>
                            <p className="text-xs text-slate-500 uppercase font-bold">متبقي</p>
                        </div>
                    </div>

                    <div className="flex justify-center gap-4">
                        {!isCampaignRunning ? (
                            <button 
                                onClick={startCampaign} 
                                disabled={processedCount === targets.length && targets.length > 0}
                                className="bg-green-600 text-white px-10 py-3 rounded-xl font-bold hover:bg-green-700 shadow-lg shadow-green-200 transition transform hover:-translate-y-1 flex items-center gap-2 disabled:bg-slate-300 disabled:shadow-none disabled:transform-none"
                            >
                                <SendIcon className="w-5 h-5 rtl:rotate-180"/>
                                {processedCount > 0 ? 'استئناف الحملة' : 'بدء الحملة'}
                            </button>
                        ) : (
                            <button 
                                onClick={stopCampaign} 
                                className="bg-red-500 text-white px-10 py-3 rounded-xl font-bold hover:bg-red-600 shadow-lg shadow-red-200 transition flex items-center gap-2"
                            >
                                <CloseIcon className="w-5 h-5"/>
                                إيقاف مؤقت
                            </button>
                        )}
                        <button onClick={() => setStep(2)} disabled={isCampaignRunning} className="px-6 py-3 border border-slate-200 rounded-xl font-bold text-slate-500 hover:bg-slate-50">تعديل الإعدادات</button>
                    </div>
                </div>

                <div className="bg-white rounded-xl border border-slate-200 overflow-hidden shadow-sm">
                    <div className="bg-slate-50 px-6 py-3 border-b font-bold text-sm text-slate-700">سجل الإرسال المباشر</div>
                    <div className="max-h-60 overflow-y-auto">
                        <table className="w-full text-right text-sm">
                            <thead className="bg-white sticky top-0 border-b">
                                <tr>
                                    <th className="p-3 text-slate-500 font-medium">الاسم</th>
                                    <th className="p-3 text-slate-500 font-medium">الهاتف</th>
                                    <th className="p-3 text-slate-500 font-medium">الحالة</th>
                                    <th className="p-3 text-slate-500 font-medium">الملاحظات</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-50">
                                {targets.map(c => (
                                    <tr key={c.id} className={c.status === 'sending' ? 'bg-indigo-50 animate-pulse' : ''}>
                                        <td className="p-3 font-bold text-slate-800">{c.name}</td>
                                        <td className="p-3 font-mono text-slate-500" dir="ltr">{c.phone}</td>
                                        <td className="p-3">
                                            {c.status === 'pending' && <span className="text-slate-400 bg-slate-100 px-2 py-0.5 rounded text-xs">انتظار</span>}
                                            {c.status === 'sending' && <span className="text-indigo-600 font-bold text-xs flex items-center gap-1"><ClockIcon className="w-3 h-3 animate-spin"/> جاري..</span>}
                                            {c.status === 'sent' && <span className="text-green-600 bg-green-50 px-2 py-0.5 rounded text-xs font-bold flex items-center gap-1 w-fit"><CheckCircleIcon className="w-3 h-3"/> تم</span>}
                                            {c.status === 'failed' && <span className="text-red-600 bg-red-50 px-2 py-0.5 rounded text-xs font-bold flex items-center gap-1 w-fit"><XCircleIcon className="w-3 h-3"/> فشل</span>}
                                        </td>
                                        <td className="p-3 text-xs text-slate-500">{c.log || '-'}</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </div>
            </div>
        );
    };

    return (
        <div className="max-w-5xl mx-auto pb-20">
            <h2 className="text-3xl font-bold text-slate-900 mb-2">{t('bulkMessagingTitle')}</h2>
            <p className="text-slate-500 mb-8">إرسال رسائل واتساب للعملاء (يدوي أو عبر API)</p>

            <div className="flex items-center justify-center mb-8 relative">
                <div className="absolute left-0 right-0 top-1/2 h-1 bg-slate-200 -z-10"></div>
                <div className={`w-10 h-10 rounded-full flex items-center justify-center font-bold text-lg border-4 transition-colors ${step >= 1 ? 'bg-indigo-600 text-white border-indigo-100' : 'bg-white text-slate-400 border-slate-200'}`}>1</div>
                <div className={`w-24 h-1 transition-colors ${step >= 2 ? 'bg-indigo-600' : 'bg-slate-200'}`}></div>
                <div className={`w-10 h-10 rounded-full flex items-center justify-center font-bold text-lg border-4 transition-colors ${step >= 2 ? 'bg-indigo-600 text-white border-indigo-100' : 'bg-white text-slate-400 border-slate-200'}`}>2</div>
                <div className={`w-24 h-1 transition-colors ${step >= 3 ? 'bg-indigo-600' : 'bg-slate-200'}`}></div>
                <div className={`w-10 h-10 rounded-full flex items-center justify-center font-bold text-lg border-4 transition-colors ${step >= 3 ? 'bg-indigo-600 text-white border-indigo-100' : 'bg-white text-slate-400 border-slate-200'}`}>3</div>
            </div>

            {step === 1 && renderStep1()}
            {step === 2 && renderStep2()}
            {step === 3 && renderStep3()}
        </div>
    );
};

export default BulkMessaging;
