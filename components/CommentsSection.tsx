
import React, { useState, useRef, useEffect } from 'react';
import { useLanguage } from '../i18n/LanguageContext';
import { ThreeDLikeIcon, SendIcon, UserCircleIcon } from './Icons';

interface Comment {
    id: number;
    name: string;
    text: string;
    time: string;
    likes: number;
    country: string;
    isNew?: boolean;
    isLiked?: boolean;
    avatarColor?: string;
}

// Extended pool of realistic comments
const fakeCommentsPool = [
    { name: 'أحمد علي', text: 'منتج رائع جداً، أنصح به بشدة!', country: '🇪🇬' },
    { name: 'سالم الدوسري', text: 'تم الاشتراك، شكراً لكم على المصداقية', country: '🇸🇦' },
    { name: 'ليلى محمود', text: 'شرح ممتاز وواضح، استمروا', country: '🇯🇴' },
    { name: 'Omar Khaled', text: 'Amazing opportunity! Just signed up.', country: '🇦🇪' },
    { name: 'نور الهدى', text: 'ممكن تفاصيل أكثر عن طريقة الدفع؟', country: '🇩🇿' },
    { name: 'Hassan', text: 'هل العرض مازال ساري اليوم؟', country: '🇲🇦' },
    { name: 'Zainab', text: 'تحمست جداً للفكرة، جاري التجربة', country: '🇮🇶' },
    { name: 'Fahad', text: 'Done ✅', country: '🇰🇼' },
    { name: 'Sara', text: 'يعطيكم العافية، مجهود جبار', country: '🇸🇾' },
    { name: 'Mahmoud', text: 'يا جماعة اللي جرب يقلنا رأيه', country: '🇪🇬' },
    { name: 'Rana', text: 'فكرة ممتازة وتستحق الدعم', country: '🇱🇧' },
    { name: 'Yousef', text: 'السعر مناسب جداً مقارنة بالجودة', country: '🇴🇲' },
    { name: 'Khaled', text: 'هل يوجد ضمان؟', country: '🇸🇦' },
    { name: 'Mona', text: 'أخيراً لقيت شي حقيقي ومفيد', country: '🇪🇬' },
    { name: 'Ali', text: 'تم الطلب، بانتظار التواصل', country: '🇮🇶' },
    { name: 'Noor', text: 'مبدعين كالعادة 👏', country: '🇦🇪' },
    { name: 'Huda', text: 'كيف اتواصل مع الدعم الفني؟', country: '🇯🇴' },
    { name: 'Majed', text: 'المنتج وصلني، الجودة ممتازة', country: '🇸🇦' },
    { name: 'Layla', text: 'I recommend this 100%', country: '🇺🇸' },
    { name: 'Samir', text: 'هل التوصيل متاح لكل المحافظات؟', country: '🇮🇶' },
    { name: 'Reem', text: 'حبيت طريقة العرض جداً', country: '🇰🇼' },
    { name: 'Tarek', text: 'سجلت بياناتي، متى يتم الرد؟', country: '🇪🇬' },
    { name: 'Amal', text: 'شكراً لكم', country: '🇧🇭' },
    { name: 'Nasser', text: '👍👍👍', country: '🇶🇦' },
    { name: 'Zein', text: 'هل يمكن التقسيط؟', country: '🇱🇧' },
    { name: 'Fatima', text: 'تجربة ممتازة حتى الآن', country: '🇦🇪' },
];

const avatarColors = [
    'bg-gradient-to-tr from-blue-500 to-indigo-600',
    'bg-gradient-to-tr from-emerald-500 to-teal-600',
    'bg-gradient-to-tr from-orange-500 to-pink-600',
    'bg-gradient-to-tr from-purple-500 to-indigo-500',
    'bg-gradient-to-tr from-rose-500 to-red-600',
    'bg-gradient-to-tr from-cyan-500 to-blue-500',
];

const CommentsSection: React.FC = () => {
    const { t } = useLanguage();
    const [newComment, setNewComment] = useState('');
    const [isSubmitting, setIsSubmitting] = useState(false);
    
    // Initial Comments Data
    const [comments, setComments] = useState<Comment[]>([
        { id: 1, name: 'محمد العراقي', text: 'عاشت ايدك والله، الشرح كلش واضح واستفاديت هواي.', time: '2 د', likes: 12, country: '🇮🇶', avatarColor: avatarColors[0] },
        { id: 2, name: 'سارة أحمد', text: 'الفيديو بجد تحفة! فكرة المشروع هايلة.', time: '5 د', likes: 8, country: '🇪🇬', avatarColor: avatarColors[1] },
        { id: 3, name: 'فهد القحطاني', text: 'ما شاء الله تبارك الله، بالتوفيق.', time: '10 د', likes: 25, country: '🇸🇦', avatarColor: avatarColors[2] },
    ]);

    const handlePostComment = (e: React.FormEvent) => {
        e.preventDefault();
        if (!newComment.trim()) return;

        setIsSubmitting(true);

        setTimeout(() => {
            const comment: Comment = {
                id: Date.now(),
                name: 'أنت',
                text: newComment,
                time: 'الآن',
                likes: 0,
                country: '📍',
                isNew: true,
                isLiked: false,
                avatarColor: 'bg-indigo-600'
            };

            setComments(prev => [comment, ...prev]);
            setNewComment('');
            setIsSubmitting(false);
        }, 600);
    };

    const toggleLike = (commentId: number) => {
        setComments(prev => prev.map(c => {
            if (c.id === commentId) {
                const newIsLiked = !c.isLiked;
                return { 
                    ...c, 
                    isLiked: newIsLiked, 
                    likes: newIsLiked ? c.likes + 1 : Math.max(0, c.likes - 1)
                };
            }
            return c;
        }));
    };

    // --- Fast Comment Generation Logic ---
    useEffect(() => {
        let timeoutId: any;

        const addRandomComment = () => {
            const delay = Math.floor(Math.random() * 3200) + 1500; // 1.5s - 4.7s

            timeoutId = setTimeout(() => {
                const randomComment = fakeCommentsPool[Math.floor(Math.random() * fakeCommentsPool.length)];
                const randomColor = avatarColors[Math.floor(Math.random() * avatarColors.length)];
                
                const newFakeComment: Comment = {
                    id: Date.now() + Math.random(),
                    name: randomComment.name,
                    text: randomComment.text,
                    time: 'الآن',
                    likes: 0, 
                    country: randomComment.country,
                    isNew: true,
                    isLiked: false,
                    avatarColor: randomColor
                };

                setComments(prev => {
                    const updatedPrev = prev.map(c => ({...c, isNew: false}));
                    return [newFakeComment, ...updatedPrev].slice(0, 30); 
                });

                addRandomComment();
            }, delay);
        };

        addRandomComment();
        return () => clearTimeout(timeoutId);
    }, []);

    // --- Live Like Counter Simulation ---
    useEffect(() => {
        const interval = setInterval(() => {
            setComments(prev => {
                if (prev.length === 0) return prev;
                const randomIndex = Math.floor(Math.random() * prev.length);
                const newComments = [...prev];
                const target = newComments[randomIndex];
                
                const likesToAdd = Math.floor(Math.random() * 2) + 1;
                
                newComments[randomIndex] = {
                    ...target,
                    likes: target.likes + likesToAdd
                };
                return newComments;
            });
        }, 1200); 

        return () => clearInterval(interval);
    }, []);

    return (
        <div className="bg-white md:rounded-3xl border-t md:border border-slate-100 mt-0 md:mt-6 overflow-hidden animate-fade-in-up pb-20 md:pb-0">
            {/* Header */}
            <div className="px-4 py-3 border-b border-slate-50 bg-white sticky top-0 z-10 flex items-center justify-between">
                <h3 className="font-bold text-base md:text-lg text-slate-800 flex items-center gap-2">
                    التعليقات
                    <span className="text-xs font-normal text-slate-400 bg-slate-50 px-2 py-0.5 rounded-full">
                        {comments.length}+
                    </span>
                </h3>
                <div className="flex items-center gap-1.5">
                    <span className="relative flex h-2 w-2">
                      <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-green-400 opacity-75"></span>
                      <span className="relative inline-flex rounded-full h-2 w-2 bg-green-500"></span>
                    </span>
                    <span className="text-[10px] text-slate-400">تفاعل مباشر</span>
                </div>
            </div>
            
            {/* Comments List */}
            <div className="max-h-[350px] md:max-h-[500px] overflow-y-auto custom-scrollbar p-3 md:p-4 scroll-smooth bg-slate-50/50">
                <div className="space-y-4">
                    {comments.map((comment) => (
                        <div 
                            key={comment.id} 
                            className={`flex gap-3 items-start transition-all duration-700 ease-out transform ${comment.isNew ? 'animate-fade-in-up translate-y-0 opacity-100' : 'translate-y-0 opacity-100'}`}
                        >
                            {/* Avatar */}
                            <div className={`w-9 h-9 rounded-full flex items-center justify-center font-bold text-white text-xs shrink-0 shadow-sm mt-0.5 border border-white ${comment.avatarColor || 'bg-gray-400'}`}>
                                {comment.name.charAt(0)}
                            </div>
                            
                            {/* Content Bubble */}
                            <div className="flex-1 max-w-[90%]">
                                <div className={`px-3.5 py-2.5 rounded-2xl rounded-tr-none text-sm inline-block shadow-sm border border-transparent transition-colors duration-1000 bg-white`}>
                                    <div className="flex items-baseline gap-2 mb-0.5">
                                        <h4 className="font-bold text-slate-900 text-sm">
                                            {comment.name}
                                        </h4>
                                        <span className="text-[10px] text-slate-400 font-normal">{comment.time}</span>
                                    </div>
                                    <p className="text-slate-700 leading-relaxed font-medium text-sm">{comment.text}</p>
                                </div>
                                
                                {/* Actions Line */}
                                <div className="flex items-center gap-4 mt-1 px-1">
                                    <button 
                                        onClick={() => toggleLike(comment.id)}
                                        className={`text-[11px] font-semibold transition-all duration-200 transform active:scale-90 flex items-center gap-1 group ${comment.isLiked ? 'text-indigo-600' : 'text-slate-400 hover:text-indigo-600'}`}
                                    >
                                        <span>{comment.isLiked ? 'أعجبني' : 'إعجاب'}</span>
                                        {comment.likes > 0 && (
                                            <div className="flex items-center gap-0.5 text-slate-500">
                                                <span className="text-[10px]">•</span>
                                                <span className="text-[10px] tabular-nums">{comment.likes}</span>
                                            </div>
                                        )}
                                    </button>
                                    <button className="text-[11px] font-semibold text-slate-400 hover:text-indigo-600 transition-colors">رد</button>
                                </div>
                            </div>
                        </div>
                    ))}
                </div>
            </div>

            {/* Input Area - Floating on mobile */}
            <div className="p-3 bg-white border-t border-slate-100 md:relative">
                <form onSubmit={handlePostComment} className="flex items-center gap-2">
                    <div className="w-8 h-8 rounded-full bg-slate-100 flex items-center justify-center text-slate-400 shrink-0">
                        <UserCircleIcon className="w-5 h-5" />
                    </div>
                    <div className="flex-1 relative">
                        <input 
                            type="text" 
                            value={newComment}
                            onChange={(e) => setNewComment(e.target.value)}
                            placeholder="أضف تعليقاً..." 
                            className="w-full bg-slate-50 border border-slate-200 rounded-full pl-10 pr-4 py-2.5 text-sm focus:ring-1 focus:ring-indigo-500 focus:bg-white focus:border-indigo-500 outline-none transition-all placeholder-slate-400"
                            disabled={isSubmitting}
                        />
                        <button 
                            type="submit" 
                            disabled={!newComment.trim() || isSubmitting}
                            className="absolute left-1.5 top-1.5 bottom-1.5 w-7 h-7 bg-indigo-600 text-white rounded-full flex items-center justify-center hover:bg-indigo-700 disabled:bg-slate-200 disabled:cursor-not-allowed transition-all shadow-sm"
                        >
                            {isSubmitting ? <span className="w-3 h-3 border-2 border-white border-t-transparent rounded-full animate-spin"></span> : <SendIcon className="w-3 h-3 rtl:rotate-180" />}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
};

export default CommentsSection;
