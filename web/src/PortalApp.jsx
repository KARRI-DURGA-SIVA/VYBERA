import { useState } from 'react';
import { Link, Navigate, Route, Routes, useNavigate } from 'react-router-dom';
import Icon from './components/Icon';
import { useApp } from './lib/store';
import { staffLogin, staffSession } from './lib/staff';
import CreatorLayout from './pages/creator/CreatorLayout';
import CreatorDashboard, { CreatorEvents, CreatorRevenue } from './pages/creator/CreatorHome';
import CreateEvent from './pages/creator/CreateEvent';
import Scanner from './pages/creator/Scanner';
import Staff from './pages/creator/Staff';
import OppManage from './pages/creator/OppManage';
import UpgradePlan from './pages/creator/UpgradePlan';
import { PaymentReturn, StaffDashboard, StaffHome, StaffJoin, StaffLayout } from './pages/staff/StaffPages';
import { AdminBookings, AdminCreators, AdminEvents, AdminLayout, AdminLogin, AdminOverview, AdminPayments, AdminUsers } from './pages/admin/AdminPages';
import { adminLogin } from './lib/admin';

// BEE-OAK Partners: a separate site for creators and staff only (no public pages).

function PortalShell({ children }) {
  const { toast } = useApp();
  return (
    <div className="pt">
      <header className="pt-top">
        <Link to="/" className="brand"><img src="/logo.png" alt="" /><span className="brand-name">BEE<b>·</b>OAK</span></Link>
        <span className="pt-tag">Partners</span>
      </header>
      <main className="pt-main">{children}</main>
      <footer className="pt-foot">© {new Date().getFullYear()} BEE-OAK · Partner access only</footer>
      {toast && <div className={`toast ${toast.tone === 'err' ? 'err' : ''}`} role="status"><span className="dot" />{toast.message}</div>}
    </div>
  );
}

function PortalHome() {
  const cards = [
    { to: '/creator', icon: 'spark', title: 'Creator', tag: 'Organizers', text: 'Publish events, sell tickets, track revenue and scan guests in at the gate.', points: ['Create & publish events', 'Plans, credits & payouts', 'Staff & QR check-in'], cta: 'Continue as creator' },
    { to: staffSession.token() ? '/staff' : '/staff/login', icon: 'users', title: 'Staff', tag: 'Opportunity events', text: 'Buy tickets from your organizer, sell to customers and grow your own team.', points: ['Buy & sell tickets', 'Share links & QR codes', 'Track your team'], cta: 'Continue as staff' },
  ];
  return (
    <PortalShell>
      <div className="pt-hero">
        <span className="pt-kicker">BEE-OAK Partners</span>
        <h1>Sign in to your workspace</h1>
        <p>Choose how you work with BEE-OAK.</p>
      </div>
      <div className="pt-cards two">
        {cards.map((c) => (
          <Link key={c.title} to={c.to} className="pt-card">
            <span className="pt-card-top"><span className="pt-ic"><Icon name={c.icon} size={24} /></span><em>{c.tag}</em></span>
            <b>{c.title}</b>
            <small>{c.text}</small>
            <ul>{c.points.map((t) => <li key={t}><Icon name="check" size={15} />{t}</li>)}</ul>
            <span className="pt-go">{c.cta} <Icon name="arrowR" size={16} /></span>
          </Link>
        ))}
      </div>
    </PortalShell>
  );
}

function StaffLogin() {
  const { notify } = useApp();
  const nav = useNavigate();
  const [id, setId] = useState('');
  const [pw, setPw] = useState('');
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  if (staffSession.token()) return <Navigate to="/staff" replace />;
  const submit = async (e) => {
    e.preventDefault();
    setErr(''); setBusy(true);
    try {
      let d;
      try { d = await staffLogin(id, pw); } catch (staffErr) {
        // Admin credentials entered here → sign in as admin and open the admin dashboard.
        try { const a = await adminLogin(id, pw); notify(`Signed in as ${a.role || 'admin'}`); nav('/admin', { replace: true }); return; } catch { throw staffErr; }
      }
      notify(`Welcome back, ${String(d.user?.name || 'there').split(' ')[0]}`);
      nav(d.memberships.length === 1 ? `/staff/m/${d.memberships[0].memberId}` : '/staff', { replace: true });
    } catch (ex) { setErr(ex.message); setBusy(false); }
  };
  return (
    <div className="cr-shell oh">
      <header className="cr-top oh-top">
        <div className="cr-top-in">
          <Link to="/" className="oh-brand"><b>BEE-OAK</b><small>Staff hub</small></Link>
          <div className="cr-top-right"><Link to="/creator" className="btn btn-ghost btn-sm"><Icon name="spark" size={14} /> Creator login</Link></div>
        </div>
      </header>
      <div className="cr-body bare">
        <main className="cr-main">
          <div className="cr-auth">
            <div className="cr-auth-art">
              <span className="eyebrow">BEE-OAK for staff</span>
              <h1>Buy it. Share it. <em>Sell it.</em></h1>
              <p>Opportunity event staff: buy tickets from your organizer, sell them through your own link and QR, and grow a team under you — all from your staff dashboard.</p>
              <ul>
                {[['ticket', 'Buy ticket stock from your organizer or team lead'], ['share', 'Personal booking link and QR for your customers'], ['users', 'Recruit staff below you and track their sales'], ['trend', 'Live progress: allocated, sold and remaining']].map(([i, t]) => (
                  <li key={t}><span><Icon name={i} size={16} /></span>{t}</li>
                ))}
              </ul>
            </div>
            <div className="cr-auth-form">
              <form className="st-form" onSubmit={submit} noValidate>
                <h2>Sign in as staff</h2>
                <p className="muted">Use the account you registered with through your event’s recruitment link.</p>
                <div className="field">
                  <label htmlFor="s-id">Email or mobile number</label>
                  <input id="s-id" className="input" value={id} onChange={(e) => setId(e.target.value)} autoComplete="username" autoFocus />
                </div>
                <div className="field">
                  <label htmlFor="s-pw">Password</label>
                  <div className="pw-wrap">
                    <input id="s-pw" className="input" type={show ? 'text' : 'password'} value={pw} onChange={(e) => setPw(e.target.value)} autoComplete="current-password" style={{ paddingRight: 64 }} />
                    <button type="button" onClick={() => setShow((v) => !v)}>{show ? 'Hide' : 'Show'}</button>
                  </div>
                </div>
                {err && <div className="alert err"><Icon name="info" />{err}</div>}
                <button className="btn btn-primary btn-lg btn-block" disabled={busy || !id || !pw}>{busy && <span className="spinner" />}Sign in to staff dashboard <Icon name="arrowR" size={16} /></button>
                <p className="muted st-note">New staff? Open the recruitment link your organizer or team lead shared to create your staff account.</p>
              </form>
            </div>
          </div>
        </main>
      </div>
    </div>
  );
}

export default function PortalApp() {
  return (
    <Routes>
      <Route index element={<PortalHome />} />
      <Route path="creator" element={<CreatorLayout />}>
        <Route index element={<CreatorDashboard />} />
        <Route path="events" element={<CreatorEvents />} />
        <Route path="create" element={<CreateEvent />} />
        <Route path="revenue" element={<CreatorRevenue />} />
        <Route path="scanner" element={<Scanner />} />
        <Route path="staff" element={<Staff />} />
        <Route path="opportunity/:id" element={<OppManage />} />
        <Route path="plans" element={<UpgradePlan />} />
        <Route path="*" element={<CreatorDashboard />} />
      </Route>
      <Route path="staff/login" element={<StaffLogin />} />
      <Route path="admin/login" element={<PortalShell><AdminLogin /></PortalShell>} />
      <Route path="admin" element={<AdminLayout />}>
        <Route index element={<AdminOverview />} />
        <Route path="creators" element={<AdminCreators />} />
        <Route path="events" element={<AdminEvents />} />
        <Route path="users" element={<AdminUsers />} />
        <Route path="bookings" element={<AdminBookings />} />
        <Route path="payments" element={<AdminPayments />} />
      </Route>
      <Route path="staff" element={<StaffLayout />}>
        <Route index element={<StaffHome />} />
        <Route path="m/:memberId" element={<StaffDashboard />} />
      </Route>
      {/* Staff recruitment link + PayU return for staff ticket purchases */}
      <Route path="opportunity/event/:id/join" element={<PortalShell><StaffJoin /></PortalShell>} />
      <Route path="payment/return" element={<PortalShell><PaymentReturn /></PortalShell>} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
