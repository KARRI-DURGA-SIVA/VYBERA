import { useMemo, useState } from 'react';
import Icon from './Icon';
import { fmtINR } from '../lib/utils';

// BEE-OAK checkout: payment methods come from /v2/payments/methods (what is enabled on the PayU
// merchant account, with live bank status). Every option is wired to a real PayU flow.

export const UPI_APPS = [
  { key: 'phonepe', name: 'PhonePe', icon: '/pay/phonepe.svg', color: '#5f259f', pkg: 'com.phonepe.app', ios: 'phonepe://pay' },
  { key: 'gpay', name: 'Google Pay', icon: '/pay/googlepay.svg', color: '#1a73e8', pkg: 'com.google.android.apps.nbu.paisa.user', ios: 'tez://upi/pay' },
  { key: 'paytm', name: 'Paytm', icon: '/pay/paytm.svg', color: '#00baf2', pkg: 'net.one97.paytm', ios: 'paytmmp://pay' },
  { key: 'bhim', name: 'BHIM', icon: null, color: '#f47920', pkg: 'in.org.npci.upiapp', ios: 'upi://pay' },
];

const WALLET_STYLE = {
  PHONEPE: ['/pay/phonepe.svg', '#5f259f'], AMZPAY: [null, '#232f3e'], MOBIKWIK: [null, '#1e5bd8'],
  LAZYPAY: [null, '#e8505b'], TWID: [null, '#111111'],
};
const POPULAR_NB = ['162B', 'PNBB', 'CABB', 'UBIB', 'IDFCNB', 'INIB', 'YESB', 'BOINB', 'FEDB', 'INDB', 'CBIB', 'BOMB'];
const BANK_COLORS = ['#04331f', '#1d4ed8', '#b45309', '#7c3aed', '#be123c', '#0f766e', '#334155', '#a16207'];
const mono = (t) => String(t || '?').replace(/\(.*?\)/g, '').split(/\s+/).filter((w) => /^[A-Za-z]/.test(w) && !/^(of|and|the|bank|ltd\.?)$/i.test(w)).map((w) => w[0]).slice(0, 2).join('').toUpperCase() || String(t)[0];
const colorOf = (c) => BANK_COLORS[[...String(c)].reduce((a, ch) => a + ch.charCodeAt(0), 0) % BANK_COLORS.length];

export function Logo({ code, title, icon, color, size = 32 }) {
  const [src, col] = icon !== undefined ? [icon, color] : (WALLET_STYLE[code] || [null, colorOf(code)]);
  return (
    <span className="po-logo" style={{ '--c': col, width: size, height: size }}>
      {src ? <img src={src} alt="" /> : <b>{mono(title)}</b>}
    </span>
  );
}

export function CardNets({ nets = ['visa', 'mastercard', 'rupay'] }) {
  return (
    <span className="po-nets" aria-label={`Accepted: ${nets.join(', ')}`}>
      {nets.includes('visa') && <i className="po-net visa">VISA</i>}
      {nets.includes('mastercard') && <i className="po-net mc"><span /><span /></i>}
      {nets.includes('rupay') && <i className="po-net rupay">Ru<b>Pay</b></i>}
      {nets.includes('amex') && <i className="po-net amex">AMEX</i>}
      {nets.includes('diners') && <i className="po-net diners">Diners</i>}
    </span>
  );
}

export const EMI_MIN = 2500;
export function useMethodList(m) {
  return useMemo(() => {
    if (!m) return [];
    const out = [];
    if (m.upi?.intent || m.upi?.collect) out.push({ key: 'upi', label: 'UPI', ic: 'qr', sub: 'PhonePe, Google Pay, Paytm, BHIM or UPI ID' });
    out.push({ key: 'card', label: 'Debit / Credit card', ic: 'card', sub: 'Visa, Mastercard, RuPay' });
    if (m.netbanking?.length) out.push({ key: 'nb', label: 'Net banking', ic: 'globe', sub: `${m.netbanking.length} banks` });
    if (m.wallets?.length) out.push({ key: 'wallet', label: 'Wallets', ic: 'phone', sub: m.wallets.map((w) => w.title).join(', ') });
    if (m.paylater?.length) out.push({ key: 'paylater', label: 'Pay Later', ic: 'clock', sub: m.paylater.map((w) => w.title).join(', ') });
    if (m.emi?.length) out.push({ key: 'emi', label: 'EMI', ic: 'cal', sub: `Card EMI from ${m.emi.length} banks` });
    if (m.rewards?.length) out.push({ key: 'rewards', label: 'Pay by Rewards', ic: 'spark', sub: 'Use your card reward points' });
    return out;
  }, [m]);
}

const VPA_RE = /^[\w.-]{2,}@[a-zA-Z][\w.-]+$/;

/* The body for one method (desktop right pane, or the expanded row on phones). */
export function MethodBody({ method, methods, busy, disabled, onPay, vpa, setVpa, mobile }) {
  const [q, setQ] = useState('');
  const off = busy || disabled;
  if (method === 'upi') {
    return (
      <div className="po-body">
        <p className="po-label">{mobile ? 'Pay with a UPI app' : 'Pay with any UPI app'}</p>
        <div className="po-apps">
          {UPI_APPS.map((a) => (
            <button key={a.key} type="button" disabled={off} onClick={() => onPay({ app: a })}>
              <Logo code={a.key} title={a.name} icon={a.icon} color={a.color} size={38} /><span>{a.name}</span>
            </button>
          ))}
        </div>
        <button type="button" className="po-row" disabled={off} onClick={() => onPay({ qr: true })}>
          <span className="po-ic"><Icon name="qr" size={20} /></span>
          <span><b>Scan QR code</b><small>Scan with any UPI app on your phone</small></span>
          <Icon name="chevR" size={16} />
        </button>
        {methods?.upi?.collect !== false && (
          <form className="po-vpa" onSubmit={(e) => { e.preventDefault(); if (VPA_RE.test(vpa)) onPay({ vpa }); }}>
            <label htmlFor={mobile ? 'po-vpa-m' : 'po-vpa'}>Pay with UPI ID</label>
            <div>
              <input id={mobile ? 'po-vpa-m' : 'po-vpa'} className="input" placeholder="yourname@okhdfcbank" value={vpa} onChange={(e) => setVpa(e.target.value.trim())} autoComplete="off" spellCheck={false} />
              <button className="btn btn-primary" disabled={off || !VPA_RE.test(vpa)}>Verify &amp; pay</button>
            </div>
          </form>
        )}
      </div>
    );
  }
  if (method === 'card') {
    return (
      <div className="po-body">
        <div className="po-card">
          <CardNets nets={methods?.cards?.networks} />
          <p>Credit and debit cards from all Indian banks. Your card network is detected automatically, and your bank may ask for an OTP.</p>
          <button type="button" className="btn btn-primary po-cta" disabled={off} onClick={() => onPay({ pg: 'CARD' })}><Icon name="lock" size={16} /> Enter card details</button>
          <small className="po-fine">Card details are entered on PayU’s PCI-DSS certified form and are never stored by BEE-OAK.</small>
        </div>
      </div>
    );
  }
  if (method === 'nb') {
    const all = methods?.netbanking || [];
    const popular = POPULAR_NB.map((c) => all.find((b) => b.code === c)).filter(Boolean).slice(0, 6);
    const list = all.filter((b) => !q || b.title.toLowerCase().includes(q.toLowerCase()));
    return (
      <div className="po-body">
        {!q && popular.length > 0 && (
          <>
            <p className="po-label">Popular banks</p>
            <div className="po-popular">
              {popular.map((b) => (
                <button key={b.code} type="button" disabled={off || !b.up} onClick={() => onPay({ pg: 'NB', bankcode: b.code, label: b.title })}>
                  <Logo code={b.code} title={b.title} size={36} /><span>{b.title.replace(/ Bank$/, '')}</span>
                </button>
              ))}
            </div>
          </>
        )}
        <div className="po-search"><Icon name="search" size={16} /><input className="input" placeholder="Search your bank" value={q} onChange={(e) => setQ(e.target.value)} /></div>
        <div className="po-list">
          {list.map((b) => (
            <button key={b.code} type="button" disabled={off || !b.up} onClick={() => onPay({ pg: 'NB', bankcode: b.code, label: b.title })}>
              <Logo code={b.code} title={b.title} size={30} /><span>{b.title}{!b.up && <small>Temporarily unavailable</small>}</span><Icon name="chevR" size={15} />
            </button>
          ))}
          {!list.length && <p className="po-empty">No bank matches “{q}”.</p>}
        </div>
      </div>
    );
  }
  if (method === 'wallet' || method === 'paylater' || method === 'rewards') {
    const items = methods?.[method === 'wallet' ? 'wallets' : method] || [];
    const pg = method === 'paylater' ? 'BNPL' : 'CASH';
    return (
      <div className="po-body">
        <div className="po-list">
          {items.map((w) => (
            <button key={w.code} type="button" disabled={off || !w.up} onClick={() => onPay({ pg, bankcode: w.code, label: w.title })}>
              <Logo code={w.code} title={w.title} size={34} />
              <span>{w.title}<small>{method === 'paylater' ? 'Buy now, pay later' : method === 'rewards' ? 'Use credit card reward points' : 'Pay from your wallet balance'}{!w.up && ' · temporarily unavailable'}</small></span>
              <Icon name="chevR" size={15} />
            </button>
          ))}
        </div>
      </div>
    );
  }
  if (method === 'emi') {
    const banks = methods?.emi || [];
    return (
      <div className="po-body">
        <p className="po-label">Credit card EMI available from</p>
        <div className="po-emi">
          {banks.slice(0, 12).map((b) => (
            <div key={b.bank}><Logo code={b.bank} title={b.bank} size={30} /><span><b>{b.bank}</b><small>{[...new Set(b.plans.map((p) => parseInt(p.title, 10)).filter(Boolean))].sort((x, y) => x - y).join(', ')} months</small></span></div>
          ))}
        </div>
        <button type="button" className="btn btn-primary po-cta" disabled={off} onClick={() => onPay({ pg: 'EMI' })}><Icon name="lock" size={16} /> Choose EMI plan &amp; pay</button>
        <small className="po-fine">Interest and eligibility are set by your bank. Card details are entered on PayU’s PCI-DSS certified form.</small>
      </div>
    );
  }
  return null;
}

/* Payment status sheet: initiating → awaiting → processing → verifying → success / failed / cancelled / expired */
const STAGES = {
  initiating: ['Initiating payment', 'Setting up a secure payment for you…'],
  awaiting: ['Awaiting payment', ''],
  processing: ['Processing payment', 'Taking you to complete the payment securely…'],
  verifying: ['Verifying transaction', 'Confirming your payment with the bank…'],
  success: ['Payment successful', 'Your tickets are confirmed. Opening your ticket…'],
  failed: ['Payment failed', 'No money was taken for this booking. You can try again.'],
  cancelled: ['Payment cancelled', 'You cancelled this payment. Nothing was charged.'],
  expired: ['Payment expired', 'This payment request timed out. If money was debited, it is refunded automatically or your ticket appears in My bookings.'],
};
export function PayStatus({ st, onClose, onCancel, now }) {
  if (!st) return null;
  const [title, text] = STAGES[st.stage] || STAGES.initiating;
  const final = ['success', 'failed', 'cancelled', 'expired'].includes(st.stage);
  const left = st.expiresAt ? Math.max(0, Math.round((st.expiresAt - now) / 1000)) : 0;
  return (
    <div className="modal-scrim po-scrim">
      <div className={`modal po-status s-${st.stage}`} role="dialog" aria-modal="true" aria-label={title}>
        {(st.stage === 'awaiting' || final) && <button type="button" className="qr-x" onClick={st.stage === 'awaiting' ? onCancel : onClose} aria-label="Close"><Icon name="x" size={20} /></button>}
        {st.stage === 'awaiting' && st.qr ? (
          <>
            <h2>Scan &amp; pay {fmtINR(st.amount)}</h2>
            <p>Open any UPI app on your phone and scan this code.</p>
            <span className="qr-pay-box"><img src={st.qr} alt="UPI payment QR code" /></span>
            <span className="po-apps-row">{UPI_APPS.map((a) => <Logo key={a.key} code={a.key} title={a.name} icon={a.icon} color={a.color} size={30} />)}</span>
          </>
        ) : st.stage === 'awaiting' ? (
          <>
            <span className="po-anim"><img src="/logo.png" alt="" /></span>
            <h2>{st.vpa ? 'Approve in your UPI app' : `Complete the payment in ${st.app || 'your UPI app'}`}</h2>
            <p>{st.vpa ? <>We sent a request for {fmtINR(st.amount)} to <b>{st.vpa}</b>. Open your UPI app and enter your UPI PIN.</> : <>Approve {fmtINR(st.amount)} in {st.app || 'your UPI app'}, then come back here.</>}</p>
          </>
        ) : (
          <>
            <span className={`po-anim${final ? ' done' : ''}`}>
              {final ? <Icon name={st.stage === 'success' ? 'check' : st.stage === 'expired' ? 'clock' : 'x'} size={34} /> : <img src="/logo.png" alt="" />}
            </span>
            <h2>{title}</h2>
            <p>{st.message || (st.stage === 'processing' && st.label ? `Taking you to ${st.label} to complete the payment…` : text)}</p>
          </>
        )}
        {st.stage === 'awaiting' && (
          <span className="po-wait"><span className="po-dot" /> Waiting for payment{st.expiresAt ? <> · expires in <b>{Math.floor(left / 60)}:{String(left % 60).padStart(2, '0')}</b></> : '…'}</span>
        )}
        {final && st.stage !== 'success' && <button type="button" className="btn btn-primary po-cta" onClick={onClose}>Try again</button>}
        <small className="po-secure"><Icon name="shield" size={13} /> Secured by BEE-OAK · 256-bit encryption</small>
      </div>
    </div>
  );
}
