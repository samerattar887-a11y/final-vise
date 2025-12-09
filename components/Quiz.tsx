import React, { useState } from 'react';
import { QuizQuestion } from '../types';
import { useLanguage } from '../i18n/LanguageContext';

const Quiz: React.FC<{ questions: QuizQuestion[]; onComplete: (answers: any) => void; }> = ({ questions, onComplete }) => {
    const { t } = useLanguage();
    const [answers, setAnswers] = useState<any>({});
    return (
        <div className="max-w-3xl mx-auto my-8 p-6 bg-white rounded-lg shadow-lg">
            <h2 className="text-2xl font-bold mb-6">{t('quizTitle')}</h2>
            {questions.map((q, i) => (
                <div key={q.id} className="mb-6 p-4 border rounded-lg">
                    <p className="font-bold mb-3">{i + 1}. {q.question}</p>
                    {q.options.map(opt => (
                        <label key={opt} className="flex items-center gap-2 p-2 cursor-pointer hover:bg-gray-50 rounded">
                            <input type="radio" name={q.id} value={opt} onChange={() => setAnswers({...answers, [q.id]: [opt]})} checked={answers[q.id]?.[0] === opt} />
                            {opt}
                        </label>
                    ))}
                </div>
            ))}
            <button onClick={() => onComplete(answers)} className="w-full py-3 bg-indigo-600 text-white rounded-lg font-bold">{t('submit')}</button>
        </div>
    );
}

export default Quiz;