import { useEffect, useState } from 'react';
import { api, auth, show, gravePath } from './api';
import Records from './Records';
import MapPage from './MapPage';
import Reconciliation from './Reconciliation';
import parkLogo from '../assets/logo.png';

function SidebarIcon({ name }) {
  return (
    <svg
      className="rail-icon"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      {name === 'overview' && (
        <>
          <rect x="4" y="4" width="6" height="6" rx="1" />
          <rect x="14" y="4" width="6" height="6" rx="1" />
          <rect x="4" y="14" width="6" height="6" rx="1" />
          <rect x="14" y="14" width="6" height="6" rx="1" />
        </>
      )}
      {name === 'records' && (
        <>
          <path d="M8 4h10a2 2 0 0 1 2 2v13H8a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2Z" />
          <path d="M6 7H5a2 2 0 0 0-2 2v10a2 2 0 0 0 2 2h13" />
          <path d="M10 8h6M10 12h6M10 16h4" />
        </>
      )}
      {name === 'reconciliation' && (
        <>
          <rect x="5" y="5" width="14" height="16" rx="2" />
          <path d="M9 5V3h6v2M8.5 12l2 2 5-5M9 17h6" />
        </>
      )}
      {name === 'map' && (
        <>
          <path d="m3 6 6-3 6 3 6-3v15l-6 3-6-3-6 3z" />
          <path d="M9 3v15M15 6v15" />
        </>
      )}
      {name === 'admin' && (
        <>
          <circle cx="12" cy="8" r="3.25" />
          <path d="M5.5 20a6.5 6.5 0 0 1 13 0" />
        </>
      )}
    </svg>
  );
}

function Login({ onLogin }) {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [parkName, setParkName] = useState('');
  useEffect(() => {
    api('/cemetery').then((c) => setParkName(c.name)).catch(() => {});
  }, []);

  const submit = async (e) => {
    e.preventDefault();
    try {
      const r = await api('/login', { method: 'POST', body: { username, password } });
      auth.set(r);
      onLogin(r);
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <main className="login">
      <form onSubmit={submit}>
        <h1>GraveFinder admin</h1>
        <p className="muted">{parkName}</p>
        <label>
          Username
          <input value={username} onChange={(e) => setUsername(e.target.value)} autoFocus />
        </label>
        <label>
          Password
          <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} />
        </label>
        {error && <p className="error">{error}</p>}
        <button>Log in</button>
        {import.meta.env.DEV && <p className="muted">Demo account: admin / admin123</p>}
      </form>
    </main>
  );
}

function Overview({ go }) {
  const [s, setS] = useState(null);
  useEffect(() => {
    api('/stats').then(setS);
  }, []);
  if (!s) return null;
  const facts = [
    ['Burial records', s.totalRecords],
    ['Occupied graves', s.occupiedGraves],
    ['Available graves', s.availableGraves],
    ['Sections', s.totalSections],
  ];
  return (
    <>
      <header className="pagehead"><h1>Overview</h1></header>
      <dl className="facts">
        {facts.map(([label, n]) => (
          <div key={label}><dt>{label}</dt><dd>{n}</dd></div>
        ))}
      </dl>
      <h2>Recently added</h2>
      <div className="table-wrap">
        <table>
          <thead><tr><th>Name</th><th>Died</th><th>Location</th><th>Added</th></tr></thead>
          <tbody>
            {s.recentRecords.map((r) => (
              <tr key={r.id}>
                <td>{r.full_name}</td>
                <td>{r.date_of_death}</td>
                <td>{gravePath(r)}</td>
                <td>{show(r.created_at?.slice(0, 10))}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p><button className="link" onClick={() => go('records')}>Manage all records</button></p>
    </>
  );
}

export default function App() {
  const [user, setUser] = useState(auth.get());
  const [page, setPage] = useState('overview');
  const [cemetery, setCemetery] = useState(null);

  useEffect(() => {
    if (user) api('/cemetery').then(setCemetery);
  }, [user]);

  if (!user) return <Login onLogin={setUser} />;

  const logout = () => {
    api('/logout', { method: 'POST' }).catch(() => {});
    auth.clear();
    setUser(null);
    setCemetery(null);
  };
  const nav = [
    ['overview', 'Overview', 'overview'],
    ['records', 'Burial records', 'records'],
    ['reconciliation', 'Reconciliation', 'reconciliation'],
    ['map', 'Cemetery map', 'map'],
  ];

  return (
    <div className="shell">
      <nav className="rail">
        <div className="brand">
          <img className="brand-logo" src={parkLogo} alt="Hardin ng Alaala Memorial Park seal" />
          <span className="brand-copy">
            <strong>GraveFinder</strong>
            <small>PARK ADMINISTRATION</small>
          </span>
        </div>
        {nav.map(([k, label, icon]) => (
          <button key={k} className={page === k ? 'active' : ''} onClick={() => setPage(k)} aria-current={page === k ? 'page' : undefined}>
            <SidebarIcon name={icon} />
            <span>{label}</span>
          </button>
        ))}
        <span className="grow" />
        <div className="rail-user muted">
          <span className="rail-user-icon"><SidebarIcon name="admin" /></span>
          <span>{user.username}</span>
        </div>
        <button onClick={logout}>Log out</button>
      </nav>
      <main className="content">
        {!cemetery ? <p className="muted">Loading cemetery…</p> : (
          <>
            {page === 'overview' && <Overview go={setPage} />}
            {page === 'records' && <Records cemetery={cemetery} />}
            {page === 'map' && <MapPage cemetery={cemetery} onCemeteryChange={setCemetery} />}
            {page === 'reconciliation' && <Reconciliation />}
          </>
        )}
      </main>
    </div>
  );
}
