
import React, { useState, useMemo, useEffect } from 'react';
import { useOrders, useUpdateOrder, useDeleteDoc } from '../hooks/useSupabase';
import { Order, Lead, Funnel, FunnelStep } from '../types';
import { useLanguage } from '../i18n/LanguageContext';
import { useConfirmationModal } from '../contexts/ConfirmationModalContext';
import { useNotification } from '../contexts/NotificationContext';
import { SearchIcon, ExcelIcon, TrashIcon, ShoppingCartIcon, CheckCircleIcon, ClockIcon, CloseIcon, VideoCameraIcon, StarIcon, ChevronDownIcon, PlayIcon } from './Icons';
import { getFriendlyErrorMessage } from './Auth';

// Helper to format seconds into MM:SS
const formatDuration = (seconds: number) => {
    if (!seconds) return '0s';
    const m = Math.floor(seconds / 60);
    const s = Math.floor(seconds % 60);
    return `${m}m ${s}s`;
};

export const LeadJourneyModal: React.FC<{ lead: Lead; funnel?: Funnel; onClose: () => void }> = ({ lead, funnel, onClose }) => {
    const { t } = useLanguage();
    const [expandedStep, setExpandedStep] = useState<string | null>(null);

    if (!lead) return null;

    const toggleStep = (stepId: string) => {
        setExpandedStep(prev => prev === stepId ? null : stepId);
    };

    const renderStepContent = (step: FunnelStep, index: number) => {
        const isVideoStep = !!step.videoUrl;
        const isQuizStep = step.questions && step.questions.length > 0;
        
        // Data extraction
        const watchTime = lead.progress.videoWatchTimes?.[step.id] || 0;
        const quizScore = lead.progress.quizScores?.[step.id];
        const quizAnswers = lead.progress.quizAnswers?.[step.id];

        // Status Logic
        const currentLeadStepIndex = lead.progress.currentStep || 0;
        let status: 'completed' | 'current' | 'locked' = 'locked';
        
        if (lead.progress.completed) {
            status = 'completed';
        } else if (index < currentLeadStepIndex) {
            status = 'completed';
        } else if (index === currentLeadStepIndex) {
            status = 'current';
        }

        const isExpanded = expandedStep === step.id;

        return (
            <div key={step.id} className="relative flex gap-4 pb-8 last:pb-0">
                {/* Timeline Line */}
                <div className="absolute top-0 right-5 bottom-0 w-0.5 bg-slate-200 -z-10 last:hidden"></div>

                {/* Icon Marker */}
                <div className={`w-10 h-10 rounded-full flex items-center justify-center border-4 shrink-0 z-10 transition-colors ${
                    status === 'completed' ? 'bg-emerald-500 border-emerald-100 text-white' : 
                    status === 'current' ? 'bg-indigo-600 border-indigo-100 text-white animate-pulse' : 
                    'bg-white border-slate-200 text-slate-300'
                }`}>
                    {status === 'completed' ? <CheckCircleIcon className="w-5 h-5"/> : 
                     status === 'current' ? <PlayIcon className="w-4 h-4"/> :
                     <span className="text-sm font-bold">{index + 1}</span>}
                </div>

                {/* Content Card */}
                <div className={`flex-1 rounded-xl border transition-all duration-300 overflow-hidden ${
                    status === 'current' ? 'border-indigo-200 shadow-md bg-white' : 'border-slate-200 bg-slate-50/50'
                }`}>
                    {/* Card Header */}
                    <div 
                        className="p-4 flex justify-between items-center cursor-pointer hover:bg-slate-50"
                        onClick={() => toggleStep(step.id)}
                    >
                        <div>
                            <div className="flex items-center gap-2 mb-1">
                                <span className={`text-xs font-bold px-2 py-0.5 rounded-full ${
                                    status === 'completed' ? 'bg-emerald-100 text-emerald-700' :
                                    status === 'current' ? 'bg-indigo-100 text-indigo-700' :
                                    'bg-slate-200 text-slate-500'
                                }`}>
                                    {t('step')} {index + 1}
                                </span>
                                {isVideoStep && <span className="text-[10px] bg-blue-50 text-blue-600 px-1.5 rounded border border-blue-100 flex items-center gap-1"><VideoCameraIcon className="w-3 h-3"/> فيديو</span>}
                                {isQuizStep && <span className="text-[10px] bg-amber-50 text-amber-600 px-1.5 rounded border border-amber-100 flex items-center gap-1"><StarIcon className="w-3 h-3"/> اختبار</span>}
                            </div>
                            <h4 className={`font-bold ${status === 'locked' ? 'text-slate-400' : 'text-slate-800'}`}>
                                {step.title || t('stepTitle', { stepIndex: (index + 1).toString() })}
                            </h4>
                        </div>
                        <ChevronDownIcon className={`w-5 h-5 text-slate-400 transition-transform ${isExpanded ? 'rotate-180' : ''}`} />
                    </div>

                    {/* Card Body */}
                    {isExpanded && (
                        <div className="px-4 pb-4 border-t border-slate-100 bg-white">
                            
                            {/* Video Stats */}
                            {isVideoStep && (
                                <div className="mt-4 p-3 bg-blue-50/50 rounded-lg border border-blue-100">
                                    <div className="flex items-center justify-between mb-2">
                                        <span className="text-xs font-bold text-blue-800 flex items-center gap-1">
                                            <VideoCameraIcon className="w-4 h-4"/>
                                            {t('videoWatchTime')}
                                        </span>
                                        <span className="text-sm font-mono font-bold text-blue-600">{formatDuration(watchTime)}</span>
                                    </div>
                                    <div className="w-full bg-blue-200 rounded-full h-1.5">
                                        <div 
                                            className="bg-blue-600 h-1.5 rounded-full" 
                                            style={{ width: `${Math.min(100, (watchTime / 60) * 100)}%` }} // Rough estimate visual
                                        ></div>
                                    </div>
                                </div>
                            )}

                            {/* Quiz Stats */}
                            {isQuizStep && (
                                <div className="mt-4">
                                    <div className="flex items-center justify-between mb-3 p-3 bg-amber-50 rounded-lg border border-amber-100">
                                        <span className="text-xs font-bold text-amber-800 flex items-center gap-1">
                                            <StarIcon className="w-4 h-4"/>
                                            {t('quizScore')}
                                        </span>
                                        {quizScore ? (
                                            <span className={`text-sm font-bold ${quizScore.correct === quizScore.total ? 'text-green-600' : 'text-amber-600'}`}>
                                                {quizScore.correct} / {quizScore.total}
                                            </span>
                                        ) : (
                                            <span className="text-xs text-slate-400">{t('notRecorded')}</span>
                                        )}
                                    </div>

                                    {/* Detailed Answers */}
                                    {quizAnswers && (
                                        <div className="space-y-3 mt-2">
                                            {step.questions.map((q) => {
                                                const userAnswer = quizAnswers[q.id]?.[0];
                                                const isCorrect = q.correctAnswers.includes(userAnswer);
                                                return (
                                                    <div key={q.id} className="text-sm border-r-2 border-slate-200 pr-3 mr-1">
                                                        <p className="font-semibold text-slate-700 mb-1">{q.question}</p>
                                                        <div className="flex flex-col gap-1">
                                                            <div className="flex items-center gap-2 text-xs">
                                                                <span className="text-slate-500">{t('yourAnswer')}:</span>
                                                                {userAnswer ? (
                                                                    <span className={`font-bold px-2 py-0.5 rounded ${isCorrect ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}>
                                                                        {userAnswer}
                                                                    </span>
                                                                ) : <span className="text-slate-400 italic">{t('notAnswered')}</span>}
                                                            </div>
                                                            {!isCorrect && userAnswer && (
                                                                <div className="flex items-center gap-2 text-xs">
                                                                    <span className="text-slate-500">{t('correctAnswer')}:</span>
                                                                    <span className="font-bold text-green-700 bg-green-50 px-2 py-0.5 rounded">
                                                                        {q.correctAnswers[0]}
                                                                    </span>
                                                                </div>
                                                            )}
                                                        </div>
                                                    </div>
                                                );
                                            })}
                                        </div>
                                    )}
                                </div>
                            )}

                            {!isVideoStep && !isQuizStep && (
                                <p className="text-xs text-slate-400 italic mt-4 text-center">خطوة محتوى (بدون تفاعل مسجل)</p>
                            )}
                        </div>
                    )}
                </div>
            </div>
        );
    };

    return (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-[100] flex justify-end" onClick={onClose}>
            <div 
                className="w-full max-w-md bg-white h-full shadow-2xl overflow-hidden flex flex-col animate-fade-in-up"
                onClick={e => e.stopPropagation()}
            >
                {/* Header */}
                <div className="p-6 bg-slate-900 text-white shrink-0">
                    <div className="flex justify-between items-start mb-4">
                        <h3 className="text-xl font-bold">{t('leadJourneyDetailsTitle', { leadName: lead.name })}</h3>
                        <button onClick={onClose} className="p-1 hover:bg-white/10 rounded-full transition"><CloseIcon className="w-6 h-6 text-white"/></button>
                    </div>
                    <div className="flex items-center gap-4 text-sm text-slate-300">
                        <div className="flex items-center gap-1">
                            <span className="opacity-70">الهاتف:</span>
                            <span className="font-mono text-white" dir="ltr">{lead.phone}</span>
                        </div>
                        {lead.country && (
                            <div className="flex items-center gap-1">
                                <span className="opacity-70">الدولة:</span>
                                <span className="text-white">{lead.country}</span>
                            </div>
                        )}
                    </div>
                    <div className="mt-4 pt-4 border-t border-white/10 flex justify-between items-center text-xs">
                        <div>
                            <p className="opacity-60 mb-1">تاريخ التسجيل</p>
                            <p className="font-mono">{new Date(lead.createdAt).toLocaleDateString()}</p>
                        </div>
                        <div className="text-left">
                            <p className="opacity-60 mb-1">آخر ظهور</p>
                            <p className="font-mono text-emerald-400">{lead.lastActive ? new Date(lead.lastActive).toLocaleString() : '-'}</p>
                        </div>
                    </div>
                </div>

                {/* Funnel Info */}
                <div className="p-4 bg-indigo-50 border-b border-indigo-100 flex items-center justify-between shrink-0">
                    <div>
                        <p className="text-xs text-indigo-500 font-bold uppercase mb-1">المسار الحالي</p>
                        <p className="font-bold text-indigo-900">{funnel?.name || 'غير معروف'}</p>
                    </div>
                    <div className="text-center">
                        <span className={`inline-block px-3 py-1 rounded-lg text-xs font-bold ${lead.progress.completed ? 'bg-green-200 text-green-800' : 'bg-white text-indigo-600 border border-indigo-200'}`}>
                            {lead.progress.completed ? 'مكتمل ✅' : `الخطوة ${lead.progress.currentStep ? lead.progress.currentStep + 1 : 1}`}
                        </span>
                    </div>
                </div>

                {/* Timeline */}
                <div className="flex-1 overflow-y-auto p-6 bg-white custom-scrollbar">
                    {funnel ? (
                        <div className="space-y-0">
                            {funnel.steps.map((step, idx) => renderStepContent(step, idx))}
                        </div>
                    ) : (
                        <div className="text-center py-10 text-slate-400">
                            بيانات المسار غير متوفرة لعرض التفاصيل.
                        </div>
                    )}
                </div>

                {/* Footer Actions */}
                <div className="p-4 border-t border-slate-100 bg-slate-50 shrink-0 flex gap-3">
                    <button onClick={onClose} className="flex-1 py-3 bg-white border border-slate-300 text-slate-700 font-bold rounded-xl hover:bg-slate-100 transition">
                        إغلاق
                    </button>
                    <a 
                        href={`https://wa.me/${lead.phone.replace('+', '')}`} 
                        target="_blank" 
                        rel="noreferrer"
                        className="flex-1 py-3 bg-green-600 text-white font-bold rounded-xl hover:bg-green-700 transition flex items-center justify-center gap-2"
                    >
                        مراسلة واتساب
                    </a>
                </div>
            </div>
        </div>
    );
};

const OrderManagement: React.FC = () => {
    const { t } = useLanguage();
    const { data: orders = [], isLoading } = useOrders();
    const deleteMutation = useDeleteDoc();
    const updateOrderMutation = useUpdateOrder();
    const { showConfirmation } = useConfirmationModal();
    const { showNotification } = useNotification();

    const [filterName, setFilterName] = useState('');
    const [filterStatus, setFilterStatus] = useState<string>('all');

    const filteredOrders = useMemo(() => {
        let result = orders;
        if (filterName) {
            const lowerQuery = filterName.toLowerCase();
            result = result.filter(o => 
                o.customerName.toLowerCase().includes(lowerQuery) || 
                o.customerPhone.includes(lowerQuery)
            );
        }
        if (filterStatus !== 'all') {
            result = result.filter(o => o.status === filterStatus);
        }
        return result;
    }, [orders, filterName, filterStatus]);

    const handleDelete = (id: string) => {
        showConfirmation(t('confirmOrderDelete'), async () => {
            try {
                await deleteMutation.mutateAsync({ collection: 'orders', id });
                showNotification(t('removeSuccess'), 'success');
            } catch (error) {
                const msg = getFriendlyErrorMessage(error);
                showNotification(t('removeFailed', { error: msg }), 'error');
            }
        });
    };

    const handleStatusChange = async (id: string, newStatus: any) => {
        try {
            await updateOrderMutation.mutateAsync({ id, updates: { status: newStatus } });
            showNotification(t('saveSuccess'), 'success');
        } catch (error) {
            const msg = getFriendlyErrorMessage(error);
            showNotification(t('saveFailed', { error: msg }), 'error');
        }
    };

    const exportToExcel = () => {
        if (!window.XLSX) return;
        const data = filteredOrders.map(o => ({
            'العميل': o.customerName,
            'الهاتف': o.customerPhone,
            'العنوان': o.customerAddress,
            'المنتج': (o as any).salesFunnels?.product_name || '-',
            'السعر': o.totalPrice,
            'الكمية': o.quantity,
            'الحالة': t(o.status),
            'التاريخ': new Date(o.createdAt).toLocaleDateString()
        }));
        const ws = window.XLSX.utils.json_to_sheet(data);
        const wb = window.XLSX.utils.book_new();
        window.XLSX.utils.book_append_sheet(wb, ws, "Orders");
        window.XLSX.writeFile(wb, "orders.xlsx");
    };

    const statusColors: Record<string, string> = {
        'PENDING': 'bg-amber-100 text-amber-700 border-amber-200',
        'CONFIRMED': 'bg-blue-100 text-blue-700 border-blue-200',
        'SHIPPED': 'bg-purple-100 text-purple-700 border-purple-200',
        'CANCELLED': 'bg-red-100 text-red-700 border-red-200',
        'DELIVERED': 'bg-green-100 text-green-700 border-green-200',
    };

    const statusIcons: Record<string, any> = {
        'PENDING': ClockIcon,
        'CONFIRMED': CheckCircleIcon,
        'SHIPPED': ShoppingCartIcon,
        'CANCELLED': CloseIcon,
        'DELIVERED': CheckCircleIcon
    };

    return (
        <div className="space-y-6 animate-fade-in-up">
            <div className="flex flex-col md:flex-row justify-between items-center gap-4">
                <h2 className="text-3xl font-bold text-slate-900 flex items-center gap-2">
                    <ShoppingCartIcon className="w-8 h-8 text-indigo-600"/>
                    إدارة الطلبات
                </h2>
                <span className="bg-indigo-50 text-indigo-700 px-4 py-1.5 rounded-full font-bold shadow-sm border border-indigo-100">
                    الإجمالي: {filteredOrders.length}
                </span>
            </div>

            {/* Filters */}
            <div className="bg-white p-5 rounded-2xl shadow-sm border border-slate-200 flex flex-col md:flex-row gap-4">
                <div className="flex-1 relative group">
                    <input 
                        type="text" 
                        placeholder="بحث باسم العميل أو الهاتف..." 
                        value={filterName}
                        onChange={e => setFilterName(e.target.value)}
                        className="w-full pl-10 pr-4 py-3 bg-white border border-slate-300 rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none transition shadow-sm group-hover:border-indigo-300"
                    />
                    <SearchIcon className="absolute left-3 top-3.5 w-5 h-5 text-slate-400 group-hover:text-indigo-500 transition-colors" />
                </div>
                <div className="w-full md:w-64">
                    <select 
                        value={filterStatus}
                        onChange={e => setFilterStatus(e.target.value)}
                        className="w-full py-3 px-4 bg-white border border-slate-300 rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none shadow-sm cursor-pointer"
                    >
                        <option value="all">كل الحالات</option>
                        <option value="PENDING">{t('PENDING')}</option>
                        <option value="CONFIRMED">{t('CONFIRMED')}</option>
                        <option value="SHIPPED">{t('SHIPPED')}</option>
                        <option value="CANCELLED">{t('CANCELLED')}</option>
                    </select>
                </div>
                <button onClick={exportToExcel} className="flex items-center justify-center gap-2 bg-emerald-600 text-white px-6 py-3 rounded-xl hover:bg-emerald-700 shadow-md font-bold transition transform hover:-translate-y-0.5">
                    <ExcelIcon className="w-5 h-5" /> تصدير
                </button>
            </div>

            {/* Table */}
            <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
                {isLoading ? (
                    <div className="p-12 text-center text-slate-500 flex flex-col items-center">
                        <div className="animate-spin w-8 h-8 border-4 border-indigo-600 border-t-transparent rounded-full mb-4"></div>
                        جاري تحميل الطلبات...
                    </div>
                ) : filteredOrders.length === 0 ? (
                    <div className="p-16 text-center text-slate-400 flex flex-col items-center">
                        <ShoppingCartIcon className="w-16 h-16 mb-4 text-slate-200"/>
                        <p className="text-lg font-medium">لا توجد طلبات مطابقة</p>
                    </div>
                ) : (
                    <div className="overflow-x-auto">
                        <table className="w-full text-right">
                            <thead className="bg-slate-50 text-slate-600 font-bold border-b border-slate-200 text-sm">
                                <tr>
                                    <th className="p-4">العميل</th>
                                    <th className="p-4">العنوان</th>
                                    <th className="p-4">المنتج</th>
                                    <th className="p-4">السعر</th>
                                    <th className="p-4">الحالة</th>
                                    <th className="p-4">التاريخ</th>
                                    <th className="p-4 text-center">إجراءات</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100">
                                {filteredOrders.map(order => {
                                    const StatusIcon = statusIcons[order.status] || ClockIcon;
                                    return (
                                        <tr key={order.id} className="hover:bg-slate-50 transition-colors group">
                                            <td className="p-4">
                                                <div className="font-bold text-slate-900">{order.customerName}</div>
                                                <div className="text-xs text-slate-500 font-mono mt-1" dir="ltr">{order.customerPhone}</div>
                                            </td>
                                            <td className="p-4 text-sm text-slate-600 max-w-xs truncate" title={order.customerAddress}>{order.customerAddress}</td>
                                            <td className="p-4 text-sm text-slate-700 font-medium">{(order as any).salesFunnels?.product_name || 'منتج محذوف'}</td>
                                            <td className="p-4">
                                                <div className="font-bold text-indigo-600">{order.totalPrice.toLocaleString()}</div>
                                                <div className="text-xs text-slate-400">الكمية: {order.quantity}</div>
                                            </td>
                                            <td className="p-4">
                                                <div className="relative">
                                                    <select 
                                                        value={order.status}
                                                        onChange={(e) => handleStatusChange(order.id, e.target.value)}
                                                        className={`appearance-none w-full pl-8 pr-3 py-1.5 rounded-lg text-xs font-bold border cursor-pointer focus:outline-none focus:ring-2 focus:ring-offset-1 ${statusColors[order.status] || 'bg-slate-100 text-slate-600 border-slate-200'}`}
                                                    >
                                                        <option value="PENDING">{t('PENDING')}</option>
                                                        <option value="CONFIRMED">{t('CONFIRMED')}</option>
                                                        <option value="SHIPPED">{t('SHIPPED')}</option>
                                                        <option value="CANCELLED">{t('CANCELLED')}</option>
                                                    </select>
                                                    <StatusIcon className="w-3 h-3 absolute left-2.5 top-2 pointer-events-none opacity-70"/>
                                                </div>
                                            </td>
                                            <td className="p-4 text-xs text-slate-500">
                                                {new Date(order.createdAt).toLocaleDateString()}
                                                <div className="text-slate-400 mt-0.5">{new Date(order.createdAt).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}</div>
                                            </td>
                                            <td className="p-4 text-center">
                                                <button 
                                                    onClick={() => handleDelete(order.id)}
                                                    className="p-2 text-red-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors opacity-0 group-hover:opacity-100"
                                                    title={t('delete')}
                                                >
                                                    <TrashIcon className="w-5 h-5"/>
                                                </button>
                                            </td>
                                        </tr>
                                    );
                                })}
                            </tbody>
                        </table>
                    </div>
                )}
            </div>
        </div>
    );
};

export default OrderManagement;
