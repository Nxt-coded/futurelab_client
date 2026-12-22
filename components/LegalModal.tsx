import React from 'react';

export type LegalTab = 'privacy' | 'terms' | 'refund';

interface LegalModalProps {
  initialTab?: LegalTab;
  onClose: () => void;
}

const LegalModal: React.FC<LegalModalProps> = ({ initialTab = 'privacy', onClose }) => {
  const [tab, setTab] = React.useState<LegalTab>(initialTab);

  return (
    <div
      className="fixed inset-0 z-[220] flex items-center justify-center p-4 bg-slate-950/85 backdrop-blur-md animate-in fade-in duration-200"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="FutureLab Legal Policies"
    >
      <div
        className="w-full max-w-2xl max-h-[85vh] bg-slate-900 border border-slate-700 rounded-3xl shadow-2xl flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="p-6 border-b border-slate-800 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2 flex-wrap">
            {([
              ['privacy', 'Privacy Policy'],
              ['terms', 'Terms of Service'],
              ['refund', 'Refund & Support'],
            ] as const).map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => setTab(key)}
                className={`px-4 py-2 rounded-xl text-xs font-black uppercase tracking-wider transition ${
                  tab === key
                    ? 'bg-indigo-600 text-white'
                    : 'bg-slate-800 text-slate-400 hover:text-white'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close policy dialog"
            className="p-2 rounded-xl bg-slate-800 text-slate-400 hover:text-white transition"
          >
            ✕
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-6 md:p-8 space-y-5 text-sm text-slate-300 leading-relaxed">
          {tab === 'privacy' && (
            <>
              <div>
                <h2 className="text-xl font-black text-white mb-1">FutureLab Privacy Policy & Child Data Protection</h2>
                <p className="text-xs text-slate-500">Effective Date: 2026 • Compliant with the Nigeria Data Protection Act (NDPA)</p>
              </div>
              <section className="space-y-2">
                <h3 className="text-sm font-black text-indigo-400 uppercase tracking-wider">1. Information We Collect</h3>
                <p>
                  We collect only the information needed to deliver coding education: learner full name, email address, grade/class level, school affiliation, learning progress, quiz scores, and XP activity logs.
                </p>
              </section>
              <section className="space-y-2">
                <h3 className="text-sm font-black text-indigo-400 uppercase tracking-wider">2. Children&apos;s Privacy & Guardian Consent</h3>
                <p>
                  FutureLab serves students ages 5–18. Accounts for learners under 18 must be created with verifiable parent/guardian permission or under an authorized partner school&apos;s supervision. We never sell student data or show third-party behavioral advertising to children.
                </p>
              </section>
              <section className="space-y-2">
                <h3 className="text-sm font-black text-indigo-400 uppercase tracking-wider">3. Sensitive Utilities & Shared School Computers</h3>
                <p>
                  Optional student utilities (such as the Period Cycle Tracker) are stored strictly under each learner&apos;s private account key on the local browser and are automatically wiped whenever the learner signs out.
                </p>
              </section>
              <section className="space-y-2">
                <h3 className="text-sm font-black text-indigo-400 uppercase tracking-wider">4. Data Access, Export & Deletion</h3>
                <p>
                  Parents, guardians, or school administrators may request access to, correction of, or permanent deletion of a student&apos;s account and learning records at any time by contacting{' '}
                  <a href="mailto:support@futurelab.ng" className="text-indigo-400 underline">support@futurelab.ng</a>.
                </p>
              </section>
            </>
          )}

          {tab === 'terms' && (
            <>
              <div>
                <h2 className="text-xl font-black text-white mb-1">FutureLab Terms of Service</h2>
                <p className="text-xs text-slate-500">FutureLab Academy • Powered by NEXT</p>
              </div>
              <section className="space-y-2">
                <h3 className="text-sm font-black text-indigo-400 uppercase tracking-wider">1. Account Eligibility</h3>
                <p>
                  School-sponsored learners join using an official institution code issued by their school administrator. Independent learners enroll via a paid subscription plan selected by a parent or adult learner.
                </p>
              </section>
              <section className="space-y-2">
                <h3 className="text-sm font-black text-indigo-400 uppercase tracking-wider">2. Acceptable Use</h3>
                <p>
                  Learners and staff agree to keep school access codes confidential, submit their own original code and quiz work, and treat instructors and peers respectfully across multiplayer arenas and classrooms.
                </p>
              </section>
              <section className="space-y-2">
                <h3 className="text-sm font-black text-indigo-400 uppercase tracking-wider">3. Academic Content & Availability</h3>
                <p>
                  FutureLab continuously updates interactive coding missions, curriculum guides, and classroom tools. Accounts that violate school or platform safety policies may be suspended by school or platform administrators.
                </p>
              </section>
            </>
          )}

          {tab === 'refund' && (
            <>
              <div>
                <h2 className="text-xl font-black text-white mb-1">Refund, Cancellation & Support Policy</h2>
                <p className="text-xs text-slate-500">Transparent billing for parents, independent learners, and partner schools</p>
              </div>
              <section className="space-y-2">
                <h3 className="text-sm font-black text-indigo-400 uppercase tracking-wider">1. Independent Learner Subscriptions</h3>
                <p>
                  Independent learners who sign up without a partner school code select a 3-month, 6-month, or 1-year subscription processed securely via Paystack. You may cancel auto-renewal before your next billing date with zero penalty.
                </p>
              </section>
              <section className="space-y-2">
                <h3 className="text-sm font-black text-indigo-400 uppercase tracking-wider">2. 7-Day Satisfaction Refund</h3>
                <p>
                  If you encounter a technical issue we cannot resolve or are unsatisfied within 7 days of an initial independent subscription payment, email{' '}
                  <a href="mailto:support@futurelab.ng" className="text-indigo-400 underline">support@futurelab.ng</a>{' '}
                  with your Paystack reference for a prompt review and refund.
                </p>
              </section>
              <section className="space-y-2">
                <h3 className="text-sm font-black text-indigo-400 uppercase tracking-wider">3. Contact Support</h3>
                <p>
                  Email: <a href="mailto:support@futurelab.ng" className="text-indigo-400 underline">support@futurelab.ng</a>
                  <br />
                  Partner Schools Onboarding: <a href="mailto:schools@futurelab.ng" className="text-indigo-400 underline">schools@futurelab.ng</a>
                </p>
              </section>
            </>
          )}
        </div>

        <div className="p-5 border-t border-slate-800 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="px-6 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-black uppercase tracking-wider transition"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};

export default LegalModal;
