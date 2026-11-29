import { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import Icon from '../../components/Icon';
import { useApp } from '../../lib/store';
import { canPayUpiNative, payWithUpiApp, submitPayU, storage } from '../../lib/api';
import { useCreator } from '../../lib/creatorStore';
import QRCode from 'qrcode';
import { appUrl } from '../../lib/env';
import { planConfirm, planPay, planSimulate, planStart } from '../../lib/creator';

// Organizer plan paywall shown before creating an event. Spec: 4 plans, monthly or yearly billing,
// a monthly credit allowance (1 credit = 1 digital ticket), check-ins never use credits.
export const PENDING_PLAN = 'beeoak.web.pendingPlan';
const inr = (n) => '₹' + Number(n || 0).toLocaleString('en-IN');

const PLAN_FEATURES = {
  STARTER: { head: 'Run your events', sub: 'Everything to launch and sell your first events.', items: [
    ['cal', 'Event management', 'Create, publish, update & configure events'],
    ['ticket', 'Ticket management', 'Categories, pricing, limits & availability'],
    ['layers', 'Ticket inventory', 'Allocation, assignment, movement & tracking'],
    ['trend', 'Sales tracking', 'Sold tickets & remaining inventory'],
    ['users', 'Staff management', 'Manage event staff'],
    ['gear', 'Event operations', 'Control and monitor basic event operations'],
  ] },
  GROWTH: { head: 'Grow your staff network', sub: 'Build and track a multi-level selling team.', items: [
    ['check', 'Everything in Starter', ''],
    ['users', 'Staff hierarchy', 'Primary, secondary & subordinate staff'],
    ['hive', 'Branch management', 'Organize and manage staff branches'],
    ['share', 'Staff network', 'Manage the complete staff network'],
    ['layers', 'Staff inventory control', 'Allocate and monitor ticket inventory'],
    ['trend', 'Staff sales monitoring', 'Track staff sales and distributed tickets'],
    ['ticket', 'Ticket tracking', 'Sold, remaining & distributed visibility'],
    ['bell', 'Activity monitoring', 'Booking, event & inventory activity'],
    ['globe', 'Business visibility', 'Event-wide sales & booking monitoring'],
  ] },
  BUSINESS: { head: 'Full control & insight', sub: 'The complete BEE-OAK toolkit for serious organizers.', items: [
    ['check', 'Everything in Growth', ''],
    ['layers', 'Inventory monitoring', 'Complete inventory visibility'],
    ['users', 'Staff activity monitoring', 'Track staff activities'],
    ['file', 'Transaction history', 'Complete transaction records'],
    ['trend', 'Analytics', 'Business and event performance insights'],
    ['search', 'Audit & traceability', 'Track actions and changes'],
    ['shield', 'Role-based access', 'Control access by role'],
    ['lock', 'Permission control', 'Manage individual permissions'],
    ['globe', 'Branch & event visibility', 'Branch and event-level visibility'],
    ['gear', 'API access enforcement', 'Secure backend access and permissions'],
  ] },
  ENTERPRISE: { head: 'Built for high volume', sub: 'All Business features with the most capacity.', items: [
    ['check', 'Everything in Business', 'All 44 organizer features'],
    ['bolt', 'Highest credit capacity', '3,000 ticket credits every month'],
    ['trend', 'High-volume operations', 'Built for large and frequent events'],
  ] },
};


export default function PlanWall({ plans, trial, trialAvailable, onActivated, current = null }) {
  const { notify } = useApp();
  const [period, setPeriod] = useState('yearly');
  const all = useMemo(() => [...(trial && trialAvailable ? [trial] : []), ...plans], [trial, trialAvailable, plans]);
  const [pick, setPick] = useState(() => (current && plans.some((p) => p.id === current.planId) ? current.planId : trial && trialAvailable ? trial.id : (plans.find((p) => p.popular) || plans[0]).id));
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const [sim, setSim] = useState(null);
  const [checkout, setCheckout] = useState(null);
  const plan = all.find((p) => p.id === pick) || all[0];
  const yearly = period === 'yearly';

  const subscribe = async (pl = plan) => {
    setErr(''); setBusy(true); setPick(pl.id);
    const amt = pl.trial ? 0 : yearly ? pl.annualPrice : pl.monthlyPrice;
    try {
      if (!pl.trial) { setCheckout({ id: null, amount: amt, plan: pl, period }); setBusy(false); return; }
      const s = await planStart(pl.id, period);
      if (s.activated) { notify('Free trial started'); onActivated({ subscription: s.subscription, credits: s.credits }); return; }
      setCheckout({ id: s.subscriptionId, amount: s.amount, plan: pl, period }); setBusy(false);
    } catch (e) { setErr(e.message); setBusy(false); }
  };
  const simulate = async (outcome) => {
    setBusy(true);
    try {
      await planSimulate(sim.id, outcome);
      if (outcome === 'fail') { setSim(null); setErr('Payment failed. Your plan was not activated — you can try again.'); setBusy(false); return; }
      const r = await planConfirm(sim.id);
      storage.del(PENDING_PLAN);
      notify(`${r.subscription.plan} plan activated`);
      onActivated(r);
    } catch (e) { setErr(e.message); setSim(null); setBusy(false); }
  };

  return (
    <div className="pw">
      <div className="pw-head">
        <h1>BEE-OAK for organizers</h1>
        <p>Start free, then pick the plan that fits your events.</p>
        <div className="pw-toggle" role="radiogroup" aria-label="Billing period">
          <button type="button" role="radio" aria-checked={!yearly} className={!yearly ? 'on' : ''} onClick={() => setPeriod('monthly')}>Monthly</button>
          <button type="button" role="radio" aria-checked={yearly} className={yearly ? 'on' : ''} onClick={() => setPeriod('yearly')}>Yearly</button>
        </div>
      </div>

      {trial && trialAvailable && !current && (
        <div className="pu-trial">
          <span className="pu-trial-ic"><Icon name="gift" size={22} /></span>
          <span><b>Try BEE-OAK free for {trial.trialDays} days</b><small>{trial.monthlyCredits} ticket credits · no card needed · one-time</small></span>
          <button type="button" onClick={() => subscribe(trial)} disabled={busy}>{busy && pick === trial.id && <span className="spinner" />}Start free trial</button>
        </div>
      )}
      <div className="pu-grid">
        {plans.map((p) => {
          const mine = current?.planId === p.id;
          const f = PLAN_FEATURES[p.id] || { head: p.name, sub: '', items: [] };
          const amt = yearly ? p.annualPrice : p.monthlyPrice;
          return (
            <article key={p.id} className={`pu-card${p.popular ? ' pop' : ''}${mine ? ' mine' : ''}`}>
              {p.popular && <div className="pu-banner">Most popular · {p.monthlyCredits.toLocaleString('en-IN')} credits every month</div>}
              <div className="pu-in">
                <div className="pu-name">{p.name}</div>
                <h3>{f.head}</h3>
                <p className="pu-sub">{f.sub}</p>
                {mine ? <button type="button" className="pu-btn ghost" disabled>Your current plan</button>
                  : <button type="button" className="pu-btn" onClick={() => subscribe(p)} disabled={busy || !!current}><Icon name="spark" size={16} /> {current ? 'Available after current plan' : `Upgrade to ${p.name}`}</button>}
                <div className="pu-price"><sup>₹</sup>{amt.toLocaleString('en-IN')}<span>/ {yearly ? 'year' : 'month'}</span></div>
                <p className="pu-price-sub">{yearly ? `≈ ${inr(Math.round(p.annualPrice / 12))}/month · save ${inr(p.annualSaving)}` : `${inr(p.monthlyPrice * 12)} a year if paid monthly`}</p>
                <div className="pu-credit"><Icon name="ticket" size={18} /><span><b>{p.monthlyCredits.toLocaleString('en-IN')} ticket credits</b> / month</span></div>
                <ul className="pu-list">
                  {f.items.map(([ic, t, d]) => <li key={t}><Icon name={ic} size={19} /><span><b>{t}</b>{d && <small>{d}</small>}</span></li>)}
                </ul>
                <p className="pu-foot">1 credit = 1 digital ticket · check-ins are free</p>
              </div>
            </article>
          );
        })}
      </div>

      {err && <div className="alert err pw-err"><Icon name="info" />{err}</div>}
      {current && <div className="pw-current"><Icon name="info" size={18} /><span>You’re on <b>{current.plan}</b> until {new Date(current.renewalDate).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}. You can choose a new plan when it ends — mid-term upgrades open soon.</span></div>}

      {checkout && <Checkout {...checkout} onClose={() => setCheckout(null)} onActivated={(r) => { setCheckout(null); notify(`${r.subscription.plan} plan activated`); onActivated(r); }} />}
      {sim && (
        <div className="modal-scrim">
          <div className="modal" role="dialog" aria-modal="true" aria-label="Test payment" style={{ maxWidth: 440, textAlign: 'center' }}>
            <span className="eyebrow">Test payment gateway</span>
            <h2 style={{ margin: '8px 0 6px' }}>{inr(sim.amount)}</h2>
            <p className="muted" style={{ fontSize: 14 }}>The local server runs in payment-simulator mode, so no real money moves.</p>
            <div style={{ display: 'grid', gap: 10, marginTop: 20 }}>
              <button className="btn btn-primary btn-lg" onClick={() => simulate('success')} disabled={busy}>{busy && <span className="spinner" />}Pay {inr(sim.amount)}</button>
              <button className="btn btn-ghost" onClick={() => simulate('fail')} disabled={busy}>Simulate failed payment</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

const UPI_APPS = [
  { key: 'gpay', name: 'Google Pay', icon: '/pay/googlepay.svg', color: '#1a73e8', pkg: 'com.google.android.apps.nbu.paisa.user' },
  { key: 'phonepe', name: 'PhonePe', icon: '/pay/phonepe.svg', color: '#5f259f', pkg: 'com.phonepe.app' },
  { key: 'paytm', name: 'Paytm', icon: '/pay/paytm.svg', color: '#00baf2', pkg: 'net.one97.paytm' },
];
const isPhone = () => /Android|iPhone|iPad/i.test(navigator.userAgent);

// Checkout: order summary + PayU payment (UPI QR, UPI app, or card / net banking).
function Checkout({ amount, plan, period, onClose, onActivated }) {
  const { creator } = useCreator();
  const [method, setMethod] = useState(isPhone() ? 'app' : 'qr');
  const [name, setName] = useState(creator?.name || '');
  const [stage, setStage] = useState('form'); // form | qr | waiting | sim
  const [qr, setQr] = useState(''); const [subId, setSubId] = useState('');
  const [busy, setBusy] = useState(false); const [err, setErr] = useState('');
  const yearly = period === 'yearly';
  const label = `${plan.name} · ${yearly ? 'Yearly' : 'Monthly'}`;

  // Each payment attempt gets its own subscription id (PayU txnids are single-use).
  const fresh = async () => { const s = await planStart(plan.id, period); storage.set(PENDING_PLAN, s.subscriptionId); setSubId(s.subscriptionId); return s.subscriptionId; };
  const poll = async (id) => {
    for (let i = 0; i < 100; i++) {
      try { const r = await planConfirm(id); storage.del(PENDING_PLAN); onActivated(r); return; } catch (e) { if (e.status !== 402) { setErr(e.message); setStage('form'); setBusy(false); return; } }
      await new Promise((res) => setTimeout(res, 3000));
    }
    setErr('We haven’t received the payment yet. If money was debited, your plan activates within a few minutes.'); setStage('form'); setBusy(false);
  };

  const pay = async (app) => {
    setErr(''); setBusy(true);
    try {
      const id = await fresh();
      const ret = appUrl(`/creator/create?plan=${encodeURIComponent(id)}`);
      const viaUpi = method !== 'card';
      const p = await planPay(id, ret, { intent: viaUpi });
      if (p.mode === 'simulator') { setStage('sim'); setBusy(false); return; }
      if (p.mode === 'payu') { submitPayU(p.action, p.fields); return; }
      if (method === 'qr') { setQr(await QRCode.toDataURL(p.intentUrl, { width: 260, margin: 1, color: { dark: '#0b2a1c', light: '#ffffff' } })); setStage('qr'); poll(id); return; }
      setStage('waiting');
      if (canPayUpiNative()) await payWithUpiApp(p.intentUrl, app?.pkg); else window.location.href = p.intentUrl;
      poll(id);
    } catch (e) { setErr(e.message); setBusy(false); setStage('form'); }
  };
  const simulate = async (outcome) => {
    setBusy(true);
    try { await planSimulate(subId, outcome); if (outcome === 'fail') { setErr('Payment failed. Your plan was not activated.'); setStage('form'); setBusy(false); return; } const r = await planConfirm(subId); storage.del(PENDING_PLAN); onActivated(r); } catch (e) { setErr(e.message); setBusy(false); }
  };

  return createPortal(
    <div className="modal-scrim ck-scrim" onMouseDown={(e) => { if (e.target === e.currentTarget && !busy) onClose(); }}>
      <div className="ck" role="dialog" aria-modal="true" aria-label="Checkout">
        <div className="ck-top"><span className="ck-logo"><img src="/logo.png" alt="" /></span><b>Checkout</b><button type="button" className="ck-x" onClick={onClose} aria-label="Close"><Icon name="x" size={20} /></button></div>
        <div className="ck-body">
          <section className="ck-sum">
            <small>Subscribe to {plan.name}</small>
            <div className="ck-amt">{inr(amount)}<span>per<br />{yearly ? 'year' : 'month'}</span></div>
            <div className="ck-line"><span><b>{label}</b><small>{yearly ? 'Billed once for 12 months' : 'Billed monthly'}</small></span><b>{inr(amount)}</b></div>
            <div className="ck-line"><span><b>{plan.monthlyCredits.toLocaleString('en-IN')} ticket credits / month</b><small>1 credit = 1 digital ticket · check-ins free</small></span><b>Included</b></div>
            <div className="ck-line sub"><span>Subtotal</span><b>{inr(amount)}</b></div>
            <div className="ck-line gst"><span>GST (18% inclusive)</span><span>{'₹' + (amount - amount / 1.18).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span></div>
            <div className="ck-line tot"><span>Total due today</span><b>{inr(amount)}</b></div>
          </section>
          <section className="ck-pay">
            {stage === 'qr' ? (
              <div className="ck-qr">
                <h3>Authorize payment with your app</h3>
                <p>Scan this QR code with any UPI app and follow the steps to pay {inr(amount)}.</p>
                <span className="ck-qr-box"><img src={qr} alt="UPI payment QR code" /></span>
                <span className="ck-wait"><span className="spinner dark" /> Waiting for payment…</span>
                <small>UPI is supported in multiple apps</small>
                <span className="ck-apps">{UPI_APPS.map((a) => <i key={a.key} style={{ background: a.color }} title={a.name}><img src={a.icon} alt="" /></i>)}</span>
                <button type="button" className="ck-link" onClick={() => { setStage('form'); setBusy(false); }}>Use another method</button>
              </div>
            ) : stage === 'waiting' ? (
              <div className="ck-qr"><span className="spinner dark" style={{ width: 30, height: 30 }} /><h3>Complete the payment in your UPI app</h3><p>We’ll activate your plan as soon as PayU confirms it.</p><button type="button" className="ck-link" onClick={() => { setStage('form'); setBusy(false); }}>Cancel</button></div>
            ) : stage === 'sim' ? (
              <div className="ck-qr"><h3>Test payment gateway</h3><p>This local server simulates PayU — no real money moves.</p><button type="button" className="ck-btn" onClick={() => simulate('success')} disabled={busy}>{busy && <span className="spinner" />}Pay {inr(amount)}</button><button type="button" className="ck-link" onClick={() => simulate('fail')} disabled={busy}>Simulate failed payment</button></div>
            ) : (
              <>
                <h3>{method === 'card' ? 'Pay with card or bank' : 'Pay with UPI'}</h3>
                <div className="ck-field ro"><span>Email</span><b>{creator?.email || '—'}</b></div>
                <h4>Payment method</h4>
                <div className="ck-box">
                <div className="ck-methods" role="radiogroup" aria-label="Payment method">
                  {[['qr', 'qr', 'UPI · scan QR', 'Scan with any UPI app'], ['app', 'phone', 'UPI apps', 'Google Pay, PhonePe, Paytm'], ['card', 'card', 'Card / Net banking', 'Secure PayU checkout']].map(([k, ic, t, d]) => (
                    <button key={k} type="button" role="radio" aria-checked={method === k} className={method === k ? 'on' : ''} onClick={() => setMethod(k)}><Icon name={ic} size={20} /><span><b>{t}</b><small>{d}</small></span><i /></button>
                  ))}
                </div>
                {method === 'app' && <div className="ck-appbtns">{UPI_APPS.map((a) => <button key={a.key} type="button" disabled={busy || !name.trim()} onClick={() => pay(a)}><i style={{ background: a.color }}><img src={a.icon} alt="" /></i>{a.name}</button>)}</div>}
                <label className="ck-lbl" htmlFor="ck-name">Name</label>
                <input id="ck-name" className="ck-input" value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" />
                {method === 'qr' && <p className="ck-hint"><Icon name="scan" size={22} /> You will be shown a QR code to scan with your preferred payment app.</p>}
                {method === 'card' && <p className="ck-hint"><Icon name="card" size={20} /> You’ll continue to PayU’s secure page to pay by card, net banking or wallet.</p>}
                </div>
                {err && <div className="alert err"><Icon name="info" />{err}</div>}
                <p className="ck-fine">By subscribing, you authorize BEE-OAK to charge you according to the terms until you cancel.</p>
                {method !== 'app' && <button type="button" className="ck-btn" onClick={() => pay()} disabled={busy || !name.trim()}>{busy && <span className="spinner" />}Subscribe</button>}
                <p className="ck-pow">Powered by <b>PayU</b><i /> <span>Terms</span> <span>Privacy</span></p>
              </>
            )}
          </section>
        </div>
        <p className="ck-agree">Subscribe and agree to the <span>Subscription Policy</span> and <span>Terms of Service</span></p>
      </div>
    </div>,
    document.body,
  );
}

// Shown right after a plan is activated.
export function PlanActivated({ sub, credits, onContinue }) {
  return (
    <div className="pw pw-done">
      <span className="pw-ok" aria-hidden="true"><svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round"><path d="m5 12.5 4.5 4.5L19 7.5" /></svg></span>
      <h1>{sub.billingPeriod === 'trial' ? 'Your free trial is on' : `You’re on ${sub.plan}`}</h1>
      <p>{sub.billingPeriod === 'trial' ? 'Free trial' : sub.billingPeriod === 'yearly' ? 'Yearly plan' : 'Monthly plan'} · {sub.billingPeriod === 'trial' ? 'ends' : 'renews'} {new Date(sub.renewalDate).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}</p>
      <div className="pw-credit-row">
        <span><b>{credits.allocated.toLocaleString('en-IN')}</b><small>Allocated</small></span>
        <span><b>{credits.consumed.toLocaleString('en-IN')}</b><small>Used</small></span>
        <span><b>{credits.remaining.toLocaleString('en-IN')}</b><small>Remaining</small></span>
      </div>
      <button type="button" className="pw-cta" onClick={onContinue}>Continue to create event <Icon name="chevR" size={18} /></button>
    </div>
  );
}

// Resolves a PayU return (?plan=SUB-…) into an activated plan, retrying while PayU settles.
export function usePlanReturn(planId, onDone) {
  useEffect(() => {
    if (!planId) return undefined;
    let stop = false;
    (async () => {
      for (let i = 0; i < 8 && !stop; i++) {
        try { const r = await planConfirm(planId); storage.del(PENDING_PLAN); if (!stop) onDone(r, null); return; } catch (e) {
          if (e.status !== 402) { if (!stop) onDone(null, e.message); return; }
        }
        await new Promise((res) => setTimeout(res, 3000));
      }
      if (!stop) onDone(null, 'We haven’t received payment confirmation yet. If you were charged, refresh in a minute.');
    })();
    return () => { stop = true; };
  }, [planId]); // eslint-disable-line react-hooks/exhaustive-deps
}
