import React, { useState } from 'react';
import toast from 'react-hot-toast';
import { API_BASE_URL } from '../App';

interface QuestionDraft {
  text: string;
  options: string[];
  correctAnswer: number;
}

interface AddAssignmentModalProps {
  onClose: () => void;
  onSuccess: () => void;
  userData?: any;
}

const AddAssignmentModal: React.FC<AddAssignmentModalProps> = ({ onClose, onSuccess, userData }) => {
  const [title, setTitle] = useState('');
  const [subject, setSubject] = useState('');
  const [dueDate, setDueDate] = useState('');
  const [priority, setPriority] = useState<'Low' | 'Medium' | 'High'>('Medium');
  const [points, setPoints] = useState(100);
  const [targetSchools, setTargetSchools] = useState<string[]>(userData?.isSchoolAdmin ? [userData.schoolName] : ['General']);
  const [availableSchools, setAvailableSchools] = useState<string[]>([]);
  const [questions, setQuestions] = useState<QuestionDraft[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [showBulkImport, setShowBulkImport] = useState(false);
  const [bulkText, setBulkText] = useState('');

  React.useEffect(() => {
    const fetchSchools = async () => {
      try {
        const resp = await fetch(`${API_BASE_URL}/api/schools`);
        if (resp.ok) {
          const data = await resp.json();
          setAvailableSchools(data.map((s: any) => s.name));
        }
      } catch (err) {
        console.error('Failed to fetch schools', err);
      }
    };
    fetchSchools();
  }, []);

  const parseBulkQuestions = () => {
    if (!bulkText.trim()) return;

    try {
      const blocks = bulkText.split(/\n\s*\n/);
      const parsedStats: QuestionDraft[] = [];

      blocks.forEach(block => {
        const lines = block.split('\n').map(l => l.trim()).filter(l => l);

        let questionText = '';
        const options: string[] = ['', '', '', ''];
        let correctAnswer = 0;
        let foundOptions = false;

        lines.forEach(line => {
          if (line.match(/^[A-D][).]\s/)) {
            foundOptions = true;
            const index = line.toUpperCase().charCodeAt(0) - 65;
            if (index >= 0 && index < 4) {
              options[index] = line.replace(/^[A-D][).]\s/, '').trim();
            }
          } else if (line.match(/^Answer:\s*[A-D]/i)) {
            const match = line.match(/^Answer:\s*([A-D])/i);
            if (match) {
              correctAnswer = match[1].toUpperCase().charCodeAt(0) - 65;
            }
          } else if (!foundOptions) {
            questionText += (questionText ? ' ' : '') + line;
          }
        });

        if (questionText && options.every(o => o)) {
          parsedStats.push({ text: questionText, options, correctAnswer });
        }
      });

      if (parsedStats.length > 0) {
        setQuestions(prev => [...prev, ...parsedStats]);
        setBulkText('');
        setShowBulkImport(false);
        toast.success(`Imported ${parsedStats.length} questions!`);
      } else {
        toast.error('No valid questions found. Use A) B) C) D) and Answer: B format.');
      }
    } catch {
      toast.error('Error parsing pasted questions.');
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    // Filter out completely blank draft rows, validate partially filled ones
    const validQuestions = questions.filter(q => q.text.trim() !== '');
    for (let i = 0; i < validQuestions.length; i++) {
      if (validQuestions[i].options.some(opt => !opt.trim())) {
        toast.error(`Please fill all 4 options for Question ${i + 1}`);
        return;
      }
    }

    setIsLoading(true);
    try {
      const response = await fetch(`${API_BASE_URL}/api/assignments`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-auth-token': localStorage.getItem('token') || '',
        },
        body: JSON.stringify({
          title,
          subject,
          dueDate,
          priority,
          points,
          questions: validQuestions,
          targetSchools,
        }),
      });

      if (response.ok) {
        toast.success('Assignment published!');
        onSuccess();
        onClose();
      } else {
        const data = await response.json();
        toast.error(data.message || 'Failed to create assignment');
      }
    } catch {
      toast.error('Server connection error');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-xl animate-in fade-in duration-300">
      <div className="bg-slate-800 w-full max-w-2xl max-h-[90vh] flex flex-col rounded-[2.5rem] border border-slate-700 shadow-2xl overflow-hidden animate-in zoom-in-95 duration-300">
        <div className="p-6 md:p-8 border-b border-slate-700 flex justify-between items-center bg-slate-800/50">
          <h2 className="text-2xl font-black text-white tracking-tight">New Assignment</h2>
          <button onClick={onClose} aria-label="Close modal" className="p-2 text-slate-400 hover:text-white transition-colors">
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M6 18L18 6M6 6l12 12" /></svg>
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 md:p-8 space-y-6 overflow-y-auto flex-1">
          <div className="space-y-4">
            <div>
              <label htmlFor="assign-title" className="block text-xs font-black text-slate-400 uppercase tracking-widest mb-2 ml-1">Assignment Title</label>
              <input
                id="assign-title"
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Python Loops & Conditions Quiz"
                className="w-full bg-slate-900/50 border border-slate-700 rounded-2xl px-5 py-3.5 text-white placeholder-slate-500 focus:outline-none focus:border-indigo-500 transition-all font-medium"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="assign-subject" className="block text-xs font-black text-slate-400 uppercase tracking-widest mb-2 ml-1">Subject</label>
                <input
                  id="assign-subject"
                  type="text"
                  required
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  placeholder="e.g. Python"
                  className="w-full bg-slate-900/50 border border-slate-700 rounded-2xl px-5 py-3.5 text-white placeholder-slate-500 focus:outline-none focus:border-indigo-500 transition-all font-medium"
                />
              </div>
              <div>
                <label htmlFor="assign-due" className="block text-xs font-black text-slate-400 uppercase tracking-widest mb-2 ml-1">Due Date</label>
                <input
                  id="assign-due"
                  type="date"
                  required
                  value={dueDate}
                  onChange={(e) => setDueDate(e.target.value)}
                  className="w-full bg-slate-900/50 border border-slate-700 rounded-2xl px-5 py-3.5 text-white focus:outline-none focus:border-indigo-500 transition-all font-medium"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="assign-priority" className="block text-xs font-black text-slate-400 uppercase tracking-widest mb-2 ml-1">Priority</label>
                <select
                  id="assign-priority"
                  value={priority}
                  onChange={(e) => setPriority(e.target.value as 'Low' | 'Medium' | 'High')}
                  className="w-full bg-slate-900/50 border border-slate-700 rounded-2xl px-5 py-3.5 text-white focus:outline-none focus:border-indigo-500 transition-all font-medium"
                >
                  <option value="Low">Low</option>
                  <option value="Medium">Medium</option>
                  <option value="High">High</option>
                </select>
              </div>
              <div>
                <label htmlFor="assign-points" className="block text-xs font-black text-slate-400 uppercase tracking-widest mb-2 ml-1">XP Points</label>
                <input
                  id="assign-points"
                  type="number"
                  min={10}
                  max={1000}
                  required
                  value={points}
                  onChange={(e) => setPoints(parseInt(e.target.value, 10) || 50)}
                  className="w-full bg-slate-900/50 border border-slate-700 rounded-2xl px-5 py-3.5 text-white focus:outline-none focus:border-indigo-500 transition-all font-medium"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-black text-slate-400 uppercase tracking-widest mb-2 ml-1">Target Schools / Visibility</label>
              <div className="space-y-3">
                <div className="flex flex-wrap gap-2 p-3 bg-slate-900/50 border border-slate-700 rounded-2xl min-h-[48px]">
                  {targetSchools.map(school => (
                    <span key={school} className="px-3 py-1 bg-indigo-600 text-white text-[10px] font-black uppercase rounded-lg flex items-center gap-2">
                      {school}
                      {(targetSchools.length > 1 || school !== 'General') && (
                        <button
                          type="button"
                          onClick={() => setTargetSchools(targetSchools.filter(s => s !== school))}
                          className="hover:text-rose-200"
                        >
                          ×
                        </button>
                      )}
                    </span>
                  ))}
                  {targetSchools.length === 0 && <span className="text-slate-500 text-[10px] font-bold uppercase italic p-1">No schools selected</span>}
                </div>

                <select
                  aria-label="Add target school"
                  className="w-full bg-slate-900/50 border border-slate-700 rounded-2xl px-5 py-3.5 text-white focus:outline-none focus:border-indigo-500 transition-all font-medium cursor-pointer"
                  onChange={(e) => {
                    const val = e.target.value;
                    if (!val) return;
                    if (val === 'General') {
                      setTargetSchools(['General']);
                    } else if (!targetSchools.includes(val)) {
                      setTargetSchools(targetSchools.filter(s => s !== 'General').concat(val));
                    }
                    e.target.value = '';
                  }}
                >
                  <option value="">Add School...</option>
                  {(userData?.isAdmin || userData?.isInstructor) && <option value="General">General (All Schools)</option>}
                  {availableSchools.map(s => (
                    <option key={s} value={s}>{s}</option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          {/* Quiz Question Builder (Manual + Bulk Paste) */}
          <div className="p-5 bg-slate-900/50 rounded-2xl border border-slate-700/70 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h4 className="text-xs font-black text-white uppercase tracking-widest">Quiz Questions ({questions.length})</h4>
                <p className="text-xs text-slate-400 mt-0.5">Add questions manually or paste multiple questions at once.</p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setShowBulkImport(v => !v)}
                  className="px-3 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 text-[10px] font-black uppercase tracking-widest rounded-lg border border-slate-700 transition"
                >
                  {showBulkImport ? 'Hide Paste Import' : 'Bulk Paste'}
                </button>
                <button
                  type="button"
                  onClick={() => setQuestions([...questions, { text: '', options: ['', '', '', ''], correctAnswer: 0 }])}
                  className="px-3 py-2 bg-indigo-600 hover:bg-indigo-500 text-white text-[10px] font-black uppercase tracking-widest rounded-lg transition"
                >
                  + Add Question
                </button>
              </div>
            </div>

            {showBulkImport && (
              <div className="p-4 bg-slate-800 rounded-xl border border-slate-700 space-y-2">
                <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest">
                  Paste Questions (Separate blocks with a blank line)
                </label>
                <textarea
                  value={bulkText}
                  onChange={(e) => setBulkText(e.target.value)}
                  placeholder={`What does print("Hi") do in Python?\nA) Saves a file\nB) Displays Hi on screen\nC) Deletes Hi\nD) Creates a loop\nAnswer: B`}
                  className="w-full h-28 bg-slate-900 border border-slate-700 rounded-xl px-4 py-3 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-indigo-500 font-mono"
                />
                <div className="flex justify-end">
                  <button
                    type="button"
                    onClick={parseBulkQuestions}
                    disabled={!bulkText.trim()}
                    className="px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white text-[10px] font-black uppercase tracking-widest rounded-lg transition disabled:opacity-50"
                  >
                    Import Questions
                  </button>
                </div>
              </div>
            )}

            {questions.length > 0 && (
              <div className="space-y-4">
                {questions.map((q, i) => (
                  <div key={i} className="relative p-4 bg-slate-900 rounded-xl border border-slate-800 space-y-3">
                    <button
                      type="button"
                      onClick={() => setQuestions(questions.filter((_, idx) => idx !== i))}
                      aria-label={`Remove question ${i + 1}`}
                      className="absolute top-3 right-3 text-slate-500 hover:text-rose-400 transition"
                    >
                      ✕
                    </button>
                    <div className="flex items-center gap-2 pr-6">
                      <span className="px-2 py-0.5 bg-indigo-600/20 text-indigo-400 text-[10px] font-black rounded">Q{i + 1}</span>
                      <input
                        type="text"
                        value={q.text}
                        onChange={(e) => {
                          const next = [...questions];
                          next[i] = { ...next[i], text: e.target.value };
                          setQuestions(next);
                        }}
                        placeholder="Type your question..."
                        className="flex-1 bg-transparent border-b border-slate-800 focus:border-indigo-500 text-white text-sm font-semibold py-1 focus:outline-none"
                      />
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      {q.options.map((opt, optIdx) => (
                        <div key={optIdx} className="flex items-center gap-2">
                          <input
                            type="radio"
                            name={`correct-${i}`}
                            checked={q.correctAnswer === optIdx}
                            onChange={() => {
                              const next = [...questions];
                              next[i] = { ...next[i], correctAnswer: optIdx };
                              setQuestions(next);
                            }}
                            title="Mark as correct answer"
                            className="accent-emerald-500 cursor-pointer"
                          />
                          <input
                            type="text"
                            value={opt}
                            onChange={(e) => {
                              const next = [...questions];
                              const nextOpts = [...next[i].options];
                              nextOpts[optIdx] = e.target.value;
                              next[i] = { ...next[i], options: nextOpts };
                              setQuestions(next);
                            }}
                            placeholder={`Option ${String.fromCharCode(65 + optIdx)}`}
                            className="w-full bg-slate-800/70 border border-slate-700/70 rounded-lg px-3 py-2 text-xs text-slate-200 placeholder-slate-500 focus:outline-none focus:border-indigo-500"
                          />
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="pt-2">
            <button
              type="submit"
              disabled={isLoading}
              className="w-full py-4 bg-indigo-600 hover:bg-indigo-500 text-white font-black rounded-2xl shadow-xl shadow-indigo-600/20 transition-all active:scale-95 disabled:opacity-50 flex items-center justify-center space-x-3 text-base"
            >
              {isLoading ? (
                <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
              ) : (
                <span>Publish Assignment</span>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default AddAssignmentModal;
