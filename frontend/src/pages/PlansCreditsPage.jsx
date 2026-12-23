import { useState } from 'react';
import { motion } from 'motion/react';
import { Gem, CheckCircle2, Zap, ShieldCheck, ArrowUpRight } from 'lucide-react';
import { AnimatedCounter } from '../components/motion/MotionPrimitives';
import { LWD_EASE, LWD_SPRING_SNAPPY } from '../components/motion/motionTokens';
import { useWorkspace } from '../context/WorkspaceContext';
import { useAuth } from '../context/AuthContext';
import { SUBSCRIPTION_PLANS } from '../data/previewData';
import { plansApi } from '../services/api';

function loadRazorpayScript() {
  return new Promise((resolve) => {
    if (window.Razorpay) return resolve(true);
    const script = document.createElement('script');
    script.src = 'https://checkout.razorpay.com/v1/checkout.js';
    script.onload = () => resolve(true);
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });
}

export default function PlansCreditsPage() {
  const { credits, currentPlanId, transactions, contacts, topUpCredits, notify, company } = useWorkspace();
  const { permissions, user } = useAuth();
  const [processingPlan, setProcessingPlan] = useState(null);

  const handleRazorpayUpgrade = async (plan) => {
    setProcessingPlan(plan.id);
    try {
      const loaded = await loadRazorpayScript();
      if (!loaded) {
        notify('Failed to load Razorpay Checkout SDK.', 'error');
        return;
      }
      const { data } = await plansApi.checkout({ plan_slug: plan.id });
      const rzp = new window.Razorpay({
        key: data.keyId,
        amount: data.amount,
        currency: data.currency || 'INR',
        name: 'LWD Employer Portal',
        description: `${plan.name} Subscription`,
        order_id: data.orderId,
        prefill: {
          name: user?.name || company?.name || '',
          email: user?.email || '',
        },
        handler: async (response) => {
          try {
            await plansApi.verify({
              razorpay_order_id: response.razorpay_order_id,
              razorpay_payment_id: response.razorpay_payment_id,
              razorpay_signature: response.razorpay_signature,
              plan_slug: plan.id,
            });
            notify(`Upgraded to ${plan.name}! Credits added.`);
            window.location.reload();
          } catch (err) {
            notify(err.response?.data?.message || 'Payment verification failed.', 'error');
          }
        },
      });
      rzp.open();
    } catch (err) {
      notify(err.response?.data?.message || 'Unable to start Razorpay checkout.', 'error');
    } finally {
      setProcessingPlan(null);
    }
  };

  const currentPlan = SUBSCRIPTION_PLANS.find((p) => p.id === currentPlanId) || SUBSCRIPTION_PLANS[1];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold font-display" style={{ color: 'var(--lwd-text)' }}>
            Plans, Credits & Billing History
          </h1>
        </div>
        <span
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold border"
          style={{
            backgroundColor: 'var(--lwd-success-soft)',
            borderColor: 'var(--lwd-border)',
            color: 'var(--lwd-success)',
          }}
        >
          <ShieldCheck className="w-3.5 h-3.5" /> Secured by Razorpay
        </span>
      </div>

      {/* Credit Summary Banner */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="lwd-card p-6 flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-extrabold font-display" style={{ color: 'var(--lwd-text)' }}>
              {currentPlan.name}
            </h2>
            <span
              className="text-[10px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-full"
              style={{ backgroundColor: 'var(--lwd-success-soft)', color: 'var(--lwd-success)' }}
            >
              Active
            </span>
          </div>
          <div className="mt-4 space-y-2 text-xs">
            <div className="flex items-center justify-between">
              <span style={{ color: 'var(--lwd-text-muted)' }}>Monthly Rate</span>
              <span className="font-semibold" style={{ color: 'var(--lwd-text)' }}>{currentPlan.priceMonthly}</span>
            </div>
            <div className="flex items-center justify-between">
              <span style={{ color: 'var(--lwd-text-muted)' }}>Team Seats</span>
              <span className="font-semibold" style={{ color: 'var(--lwd-text)' }}>{currentPlan.seatsIncluded}</span>
            </div>
            <div className="flex items-center justify-between">
              <span style={{ color: 'var(--lwd-text-muted)' }}>Billing Cycle</span>
              <span className="font-semibold" style={{ color: 'var(--lwd-text)' }}>Monthly</span>
            </div>
          </div>
        </div>

        <div className="lwd-card p-5">
          <p className="text-xs font-bold uppercase tracking-wider" style={{ color: 'var(--lwd-text-muted)' }}>
            Available Contact Credits
          </p>
          <div className="flex items-baseline gap-2 mt-1">
            <span className="text-3xl font-extrabold font-display tabular-nums" style={{ color: 'var(--lwd-primary)' }}>
              <AnimatedCounter value={credits} />
            </span>
            <span className="text-xs" style={{ color: 'var(--lwd-text-muted)' }}>
              (1 credit = 1 unique unlock)
            </span>
          </div>
          <p className="text-xs mt-1 flex items-center gap-1" style={{ color: 'var(--lwd-success)' }}>
            <ShieldCheck className="w-3.5 h-3.5" /> Duplicate-safe unlock protection active
          </p>
        </div>

        <div className="lwd-card p-5 flex flex-col justify-between">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider" style={{ color: 'var(--lwd-text-muted)' }}>
              Instant Credit Top-Up
            </p>
            <p className="text-xs mt-1" style={{ color: 'var(--lwd-text-secondary)' }}>
              Used {contacts.length} unlocks this cycle. Add extra credits anytime.
            </p>
          </div>
          <div className="flex gap-2 mt-3">
            <motion.button
              type="button"
              whileHover={permissions.manageBilling ? { y: -2, scale: 1.02 } : undefined}
              whileTap={permissions.manageBilling ? { scale: 0.97 } : undefined}
              transition={LWD_SPRING_SNAPPY}
              disabled={!permissions.manageBilling}
              onClick={() => topUpCredits(50, '₹2,499')}
              className="flex-1 py-2 px-3 text-xs font-bold lwd-btn-primary disabled:opacity-40 cursor-pointer"
            >
              +50 Credits (₹2,499)
            </motion.button>
            <motion.button
              type="button"
              whileHover={permissions.manageBilling ? { y: -2, scale: 1.02 } : undefined}
              whileTap={permissions.manageBilling ? { scale: 0.97 } : undefined}
              transition={LWD_SPRING_SNAPPY}
              disabled={!permissions.manageBilling}
              onClick={() => topUpCredits(150, '₹6,499')}
              className="flex-1 py-2 px-3 text-xs font-bold rounded-xl border disabled:opacity-40 cursor-pointer"
              style={{ borderColor: 'var(--lwd-border-strong)', color: 'var(--lwd-text)' }}
            >
              +150 (₹6,499)
            </motion.button>
          </div>
        </div>
      </div>

      {/* Subscription Tiers */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        {SUBSCRIPTION_PLANS.map((plan, idx) => {
          const isCurrent = plan.id === currentPlanId;
          return (
            <motion.div
              key={plan.id}
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.35, delay: idx * 0.06, ease: LWD_EASE }}
              whileHover={{ y: -4 }}
              className="lwd-card p-6 flex flex-col justify-between relative"
              style={{
                borderColor: isCurrent ? 'var(--lwd-primary)' : 'var(--lwd-border)',
                borderWidth: isCurrent ? '2px' : '1px',
              }}
            >
              <div>
                <div className="flex items-center justify-between">
                  <h2 className="text-lg font-extrabold font-display" style={{ color: 'var(--lwd-text)' }}>
                    {plan.name}
                  </h2>
                  {plan.popular && (
                    <span
                      className="text-[10px] font-bold px-2.5 py-0.5 rounded-full flex items-center gap-1"
                      style={{ backgroundColor: 'var(--lwd-accent-soft)', color: 'var(--lwd-accent-text)' }}
                    >
                      <Zap className="w-3 h-3" /> Popular
                    </span>
                  )}
                </div>

                <div className="mt-3 flex items-baseline gap-1">
                  <span className="text-3xl font-extrabold font-display" style={{ color: 'var(--lwd-text)' }}>
                    {plan.priceMonthly}
                  </span>
                  <span className="text-xs" style={{ color: 'var(--lwd-text-muted)' }}>
                    / month
                  </span>
                </div>

                <ul className="mt-5 space-y-2.5 text-xs" style={{ color: 'var(--lwd-text-secondary)' }}>
                  {plan.features.map((feat) => (
                    <li key={feat} className="flex items-center gap-2">
                      <CheckCircle2 className="w-4 h-4 shrink-0" style={{ color: 'var(--lwd-success)' }} />
                      {feat}
                    </li>
                  ))}
                </ul>
              </div>

              <motion.button
                type="button"
                whileHover={permissions.manageBilling ? { y: -2, scale: 1.02 } : undefined}
                whileTap={permissions.manageBilling ? { scale: 0.97 } : undefined}
                transition={LWD_SPRING_SNAPPY}
                disabled={!permissions.manageBilling || processingPlan === plan.id}
                onClick={() => handleRazorpayUpgrade(plan)}
                className={`mt-6 w-full py-2.5 px-4 text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50 ${
                  isCurrent ? 'rounded-xl border' : 'lwd-btn-gradient'
                }`}
                style={
                  isCurrent
                    ? { borderColor: 'var(--lwd-primary)', color: 'var(--lwd-primary)' }
                    : undefined
                }
              >
                <Gem className="w-3.5 h-3.5" />
                {isCurrent ? `Renew ${plan.name} (${plan.priceMonthly})` : `Switch to ${plan.name}`}
                <ArrowUpRight className="w-3.5 h-3.5" />
              </motion.button>
            </motion.div>
          );
        })}
      </div>

      {/* Transaction History */}
      <div className="lwd-card p-5 overflow-x-auto">
        <h2 className="text-base font-bold font-display mb-3" style={{ color: 'var(--lwd-text)' }}>
          Credit & Billing Transaction Ledger
        </h2>
        <table className="w-full text-left text-xs">
          <thead>
            <tr className="border-b" style={{ borderColor: 'var(--lwd-border)', color: 'var(--lwd-text-muted)' }}>
              <th className="py-2.5 pr-4">Transaction ID</th>
              <th className="py-2.5 pr-4">Date</th>
              <th className="py-2.5 pr-4">Description</th>
              <th className="py-2.5 pr-4">Credits</th>
              <th className="py-2.5 pr-4">Amount</th>
              <th className="py-2.5">Status</th>
            </tr>
          </thead>
          <tbody>
            {transactions.length === 0 ? (
              <tr>
                <td colSpan={6} className="py-6 text-center text-xs" style={{ color: 'var(--lwd-text-muted)' }}>
                  No billing or credit transactions recorded yet. Switch plans or add credits above to log an entry.
                </td>
              </tr>
            ) : (
              transactions.map((txn) => (
                <tr key={txn.id} className="lwd-table-row border-b last:border-b-0" style={{ borderColor: 'var(--lwd-border)' }}>
                  <td className="py-3 pr-4 font-mono-code font-bold">{txn.id}</td>
                  <td className="py-3 pr-4">{txn.date}</td>
                  <td className="py-3 pr-4 font-medium">{txn.description}</td>
                  <td
                    className="py-3 pr-4 font-bold font-mono-code"
                    style={{ color: txn.credits > 0 ? 'var(--lwd-success)' : 'var(--lwd-danger)' }}
                  >
                    {txn.credits > 0 ? `+${txn.credits}` : txn.credits}
                  </td>
                  <td className="py-3 pr-4">{txn.amount}</td>
                  <td className="py-3">
                    <span
                      className="px-2 py-0.5 rounded-full text-[10px] font-bold"
                      style={{ backgroundColor: 'var(--lwd-success-soft)', color: 'var(--lwd-success)' }}
                    >
                      {txn.status}
                    </span>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
