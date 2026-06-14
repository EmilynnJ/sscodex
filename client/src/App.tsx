import {
  ArrowRight,
  Camera,
  Coins,
  Headphones,
  Heart,
  MessageCircle,
  Moon,
  ShieldCheck,
  Sparkles,
  Star,
  Users
} from 'lucide-react';
import { FormEvent, useEffect, useMemo, useState } from 'react';
import { Link, NavLink, Route, Routes, useNavigate, useParams } from 'react-router-dom';
import { api, formatMoney, ForumPost, Reader, Reading } from './api';
import { joinAgoraReading, AgoraSessionHandle } from './agora';
import { useSoulSeerAuth } from './auth';

const heroImage = 'https://i.postimg.cc/tRLSgCPb/HERO-IMAGE-1.jpg';
const founderImage = 'https://i.postimg.cc/s2ds9RtC/FOUNDER.jpg';

function useReaders(onlineOnly = false) {
  const [readers, setReaders] = useState<Reader[]>([]);
  const [error, setError] = useState('');

  useEffect(() => {
    let isMounted = true;
    const load = () =>
      (onlineOnly ? api.onlineReaders() : api.readers())
        .then((data) => isMounted && setReaders(data.readers))
        .catch((caught: Error) => isMounted && setError(caught.message));
    load();
    const interval = onlineOnly ? window.setInterval(load, 30_000) : undefined;
    return () => {
      isMounted = false;
      if (interval) window.clearInterval(interval);
    };
  }, [onlineOnly]);

  return { readers, error };
}

function Layout({ children }: { children: React.ReactNode }) {
  const auth = useSoulSeerAuth();
  return (
    <div className="app-shell">
      <header className="site-header">
        <Link to="/" className="brand" aria-label="SoulSeer home">
          SoulSeer
        </Link>
        <nav className="nav-links" aria-label="Primary navigation">
          <NavLink to="/readers">Readers</NavLink>
          <NavLink to="/community">Community</NavLink>
          <NavLink to="/about">About</NavLink>
          <NavLink to="/help">Help</NavLink>
          <NavLink to="/dashboard">Dashboard</NavLink>
          {auth.isAuthenticated ? (
            <button className="nav-button" onClick={auth.logout}>Logout</button>
          ) : (
            <button className="nav-button" onClick={auth.login}>Login</button>
          )}
        </nav>
      </header>
      <main>{children}</main>
    </div>
  );
}

function ReaderCard({ reader }: { reader: Reader }) {
  return (
    <article className="reader-card">
      <img src={reader.profileImage ?? heroImage} alt={`${reader.fullName} profile`} />
      <div className="reader-card__body">
        <div className="reader-card__topline">
          <h3>{reader.fullName}</h3>
          <span className={reader.isOnline ? 'badge badge--online' : 'badge'}>{reader.isOnline ? 'Online' : 'Offline'}</span>
        </div>
        <p>{reader.bio ?? 'Heart-centered spiritual guidance for clarity and healing.'}</p>
        <div className="specialties">{reader.specialties.map((item) => <span key={item}>{item}</span>)}</div>
        <div className="rates">
          <span><MessageCircle size={15} /> {formatMoney(reader.pricingChat)}/min</span>
          <span><Headphones size={15} /> {formatMoney(reader.pricingVoice)}/min</span>
          <span><Camera size={15} /> {formatMoney(reader.pricingVideo)}/min</span>
        </div>
        <Link className="button button--gold" to={`/readers/${reader.id}`}>
          Start Reading <ArrowRight size={16} />
        </Link>
      </div>
    </article>
  );
}

function Home() {
  const { readers } = useReaders(true);
  const [links, setLinks] = useState({ facebookGroupUrl: '#', discordInviteUrl: '#' });
  useEffect(() => {
    api.config().then(setLinks).catch(() => undefined);
  }, []);

  return (
    <Layout>
      <section className="hero">
        <div className="hero__copy">
          <h1>SoulSeer</h1>
          <p>A Community of Gifted Psychics</p>
          <div className="hero__actions">
            <Link className="button button--primary" to="/readers">Find Your Reader</Link>
            <Link className="button button--ghost" to="/community">Enter Community</Link>
          </div>
        </div>
        <img className="hero__image" src={heroImage} alt="Ethereal psychic reading scene" />
      </section>

      <section className="section">
        <div className="section-heading">
          <Sparkles />
          <h2>Currently Online</h2>
        </div>
        <div className="reader-grid">{readers.map((reader) => <ReaderCard key={reader.id} reader={reader} />)}</div>
      </section>

      <section className="community-band">
        <div>
          <h2>Stay in the Circle</h2>
          <p>Join the SoulSeer newsletter and community spaces for announcements, spiritual discussion, and launch updates.</p>
        </div>
        <form className="newsletter" onSubmit={(event) => event.preventDefault()}>
          <input aria-label="Email address" type="email" placeholder="you@example.com" />
          <button className="button button--primary">Sign Up</button>
        </form>
        <div className="community-actions">
          <a className="button button--ghost" href={links.facebookGroupUrl} target="_blank" rel="noreferrer">Facebook Group</a>
          <a className="button button--ghost" href={links.discordInviteUrl} target="_blank" rel="noreferrer">Discord Server</a>
        </div>
      </section>
    </Layout>
  );
}

function ReadersPage() {
  const { readers } = useReaders(false);
  const [specialty, setSpecialty] = useState('all');
  const [type, setType] = useState('all');
  const [online, setOnline] = useState(false);
  const specialties = useMemo(() => ['all', ...new Set(readers.flatMap((reader) => reader.specialties))], [readers]);
  const filtered = readers.filter((reader) => {
    if (online && !reader.isOnline) return false;
    if (specialty !== 'all' && !reader.specialties.includes(specialty)) return false;
    if (type === 'chat' && !reader.pricingChat) return false;
    if (type === 'voice' && !reader.pricingVoice) return false;
    if (type === 'video' && !reader.pricingVideo) return false;
    return true;
  });

  return (
    <Layout>
      <section className="page-hero compact">
        <h1>Browse Readers</h1>
        <p>Online readers appear first, with clear rates for chat, voice, and video sessions.</p>
      </section>
      <section className="filters" aria-label="Reader filters">
        <select value={specialty} onChange={(event) => setSpecialty(event.target.value)} aria-label="Specialty">
          {specialties.map((item) => <option key={item} value={item}>{item === 'all' ? 'All specialties' : item}</option>)}
        </select>
        <select value={type} onChange={(event) => setType(event.target.value)} aria-label="Reading type">
          <option value="all">All reading types</option>
          <option value="chat">Chat</option>
          <option value="voice">Voice</option>
          <option value="video">Video</option>
        </select>
        <label className="toggle"><input type="checkbox" checked={online} onChange={(event) => setOnline(event.target.checked)} /> Online only</label>
      </section>
      <section className="reader-grid">{filtered.map((reader) => <ReaderCard key={reader.id} reader={reader} />)}</section>
    </Layout>
  );
}

function ReaderProfile() {
  const { id = '' } = useParams();
  const navigate = useNavigate();
  const [reader, setReader] = useState<Reader | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    api.reader(id).then((data) => setReader(data.reader)).catch((caught: Error) => setError(caught.message));
  }, [id]);

  const start = async (type: 'chat' | 'voice' | 'video') => {
    if (!reader) return;
    try {
      const response = await api.createReading(reader.id, type);
      navigate(`/reading/${response.reading.id}`);
    } catch (caught) {
      setError((caught as Error).message);
    }
  };

  if (!reader) return <Layout><section className="page-hero compact"><h1>{error || 'Loading reader...'}</h1></section></Layout>;

  return (
    <Layout>
      <section className="profile">
        <img src={reader.profileImage ?? heroImage} alt={`${reader.fullName} profile`} />
        <div>
          <span className={reader.isOnline ? 'badge badge--online' : 'badge'}>{reader.isOnline ? 'Available now' : 'Offline'}</span>
          <h1>{reader.fullName}</h1>
          <p>{reader.bio}</p>
          <div className="specialties">{reader.specialties.map((item) => <span key={item}>{item}</span>)}</div>
          <div className="rating"><Star fill="currentColor" /> 4.9 / 128 reviews</div>
          {error && <p className="error">{error}</p>}
          <div className="session-actions">
            <button className="button button--primary" onClick={() => start('chat')}>Chat {formatMoney(reader.pricingChat)}/min</button>
            <button className="button button--gold" onClick={() => start('voice')}>Voice {formatMoney(reader.pricingVoice)}/min</button>
            <button className="button button--ghost" onClick={() => start('video')}>Video {formatMoney(reader.pricingVideo)}/min</button>
          </div>
        </div>
      </section>
      <section className="section">
        <h2>Recent Reviews</h2>
        <div className="review-list">
          {['Insightful and kind.', 'The guidance felt deeply accurate.', 'A compassionate reader with clear energy.'].map((text) => (
            <article className="review" key={text}><Star fill="currentColor" /> <p>{text}</p><span>Client review</span></article>
          ))}
        </div>
      </section>
    </Layout>
  );
}

function About() {
  return (
    <Layout>
      <section className="about">
        <img src={founderImage} alt="Founder Emilynn" />
        <div>
          <h1>About SoulSeer</h1>
          <p>At SoulSeer, we are dedicated to providing ethical, compassionate, and judgment-free spiritual guidance. Our mission is twofold: to offer clients genuine, heart-centered readings and to uphold fair, ethical standards for our readers.</p>
          <p>Founded by psychic medium Emilynn, SoulSeer was created as a response to the corporate greed that dominates many psychic platforms. Unlike other apps, our readers keep the majority of what they earn and play an active role in shaping the platform.</p>
          <p>SoulSeer is more than just an app — it's a soul tribe. A community of gifted psychics united by our life's calling: to guide, heal, and empower those who seek clarity on their journey.</p>
        </div>
      </section>
    </Layout>
  );
}

function Community() {
  const [posts, setPosts] = useState<ForumPost[]>([]);
  const [links, setLinks] = useState({ facebookGroupUrl: '#', discordInviteUrl: '#' });
  const [form, setForm] = useState({ title: '', content: '', category: 'General' });

  useEffect(() => {
    api.posts().then((data) => setPosts(data.posts)).catch(() => undefined);
    api.config().then(setLinks).catch(() => undefined);
  }, []);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    const response = await api.createPost(form);
    setPosts((existing) => [response.post, ...existing]);
    setForm({ title: '', content: '', category: 'General' });
  };

  return (
    <Layout>
      <section className="page-hero compact">
        <h1>Community Hub</h1>
        <p>Read public posts, join off-platform circles, and connect through spiritual discussion.</p>
        <div className="hero__actions">
          <a className="button button--primary" href={links.facebookGroupUrl} target="_blank" rel="noreferrer">Join our Facebook Group</a>
          <a className="button button--ghost" href={links.discordInviteUrl} target="_blank" rel="noreferrer">Join our Discord Server</a>
        </div>
      </section>
      <section className="forum-layout">
        <form className="forum-form" onSubmit={submit}>
          <h2>Create a Post</h2>
          <input value={form.title} onChange={(event) => setForm({ ...form, title: event.target.value })} placeholder="Post title" />
          <select value={form.category} onChange={(event) => setForm({ ...form, category: event.target.value })}>
            {['General', 'Readings', 'Spiritual Growth', 'Ask a Reader', 'Announcements'].map((item) => <option key={item}>{item}</option>)}
          </select>
          <textarea value={form.content} onChange={(event) => setForm({ ...form, content: event.target.value })} placeholder="Share with the circle" />
          <button className="button button--gold">Post</button>
        </form>
        <div className="post-list">
          {posts.map((post) => (
            <article className="post" key={post.id}>
              <span>{post.category}</span>
              <h3>{post.title}</h3>
              <p>{post.content}</p>
              <small>{new Date(post.createdAt).toLocaleString()} / {post.flagCount} flags</small>
            </article>
          ))}
        </div>
      </section>
    </Layout>
  );
}

function Login() {
  const auth = useSoulSeerAuth();
  return (
    <Layout>
      <section className="page-hero compact">
        <h1>Login / Sign Up</h1>
        <p>Production authentication is handled by Auth0 Universal Login with email, Google, and Apple providers configured in Auth0.</p>
        <button className="button button--primary" onClick={auth.login}>Continue with Auth0</button>
        <Link className="button button--ghost" to="/dashboard">Development Dashboard</Link>
      </section>
    </Layout>
  );
}

function Dashboard() {
  const [role, setRole] = useState(localStorage.getItem('soulseer-demo-user') ?? '1');
  const [messages, setMessages] = useState<Array<{ id: number; content: string; responseContent: string | null; responsePrice: number; isLocked: boolean }>>([]);

  useEffect(() => {
    localStorage.setItem('soulseer-demo-user', role);
    api.premiumMessages().then((data) => setMessages(data.messages)).catch(() => setMessages([]));
  }, [role]);

  return (
    <Layout>
      <section className="dashboard">
        <aside className="dashboard-rail">
          <h1>Dashboard</h1>
          <label>Demo Role</label>
          <select value={role} onChange={(event) => setRole(event.target.value)}>
            <option value="1">Client</option>
            <option value="2">Reader</option>
            <option value="3">Admin</option>
          </select>
          <div className="balance-card"><Coins /> Balance <strong>{role === '1' ? '$50.00' : '$0.00'}</strong></div>
          <button className="button button--primary">Add Funds</button>
        </aside>
        <section className="dashboard-main">
          <h2>{role === '1' ? 'Client' : role === '2' ? 'Reader' : 'Admin'} Control Room</h2>
          <div className="metric-grid">
            <article><Heart /> Active readings <strong>0</strong></article>
            <article><Moon /> Pending payouts <strong>$0.00</strong></article>
            <article><ShieldCheck /> Moderation queue <strong>0</strong></article>
          </div>
          <div className="dashboard-panel">
            <h3>Premium Follow-Up Responses</h3>
            <p>Clients may message readers for free; readers decide whether each response is free or paid before the client can unlock it.</p>
            {messages.length === 0 ? <p className="muted">No premium responses yet.</p> : messages.map((message) => (
              <article className="message-row" key={message.id}>
                <p>{message.content}</p>
                <span>{message.isLocked ? `Locked / ${formatMoney(message.responsePrice)}` : message.responseContent ?? 'Awaiting response'}</span>
              </article>
            ))}
          </div>
        </section>
      </section>
    </Layout>
  );
}

function ReadingSession() {
  const { id = '1' } = useParams();
  const [reading, setReading] = useState<Reading | null>(null);
  const [elapsed, setElapsed] = useState(0);
  const [status, setStatus] = useState('Connecting to Agora...');
  const [agoraHandle, setAgoraHandle] = useState<AgoraSessionHandle | null>(null);

  useEffect(() => {
    const numericId = Number(id);
    let handle: AgoraSessionHandle | null = null;
    api.reading(numericId)
      .then(async (detail) => {
        setReading(detail.reading);
        const token = await api.agoraToken(numericId);
        try {
          handle = await joinAgoraReading(detail.reading.type, token, detail.reading.clientId);
          setAgoraHandle(handle);
          setStatus(`Joined Agora channel: ${token.channelName}`);
        } catch (caught) {
          setStatus(`Agora reconnecting: ${(caught as Error).message}`);
        }
        return api.startReading(numericId);
      })
      .then((response) => setReading(response.reading))
      .catch((caught: Error) => setStatus(caught.message));
    const timer = window.setInterval(() => setElapsed((value) => value + 1), 1000);
    return () => {
      window.clearInterval(timer);
      void handle?.leave();
    };
  }, [id]);

  return (
    <Layout>
      <section className="reading-room">
        <div className="reading-stage">
          <Sparkles />
          <h1>Live Reading Session</h1>
          <p>{status}</p>
          <div className="session-clock">{String(Math.floor(elapsed / 60)).padStart(2, '0')}:{String(elapsed % 60).padStart(2, '0')}</div>
          <p>Running cost: {formatMoney(Math.ceil(elapsed / 60) * (reading?.pricePerMinute ?? 0))}</p>
        </div>
        <div className="session-controls">
          <button className="button button--ghost"><MessageCircle /> Chat</button>
          <button className="button button--ghost"><Headphones /> Mute</button>
          <button className="button button--ghost"><Camera /> Camera</button>
          <button className="button button--primary" onClick={() => {
            void agoraHandle?.leave();
            api.endReading(Number(id)).then((response) => setReading(response.reading));
          }}>End Session</button>
        </div>
        {reading?.status === 'completed' && <div className="summary">Session complete. Duration: {reading.duration} billed minutes. Total: {formatMoney(reading.totalPrice)}.</div>}
      </section>
    </Layout>
  );
}

function Help() {
  return (
    <Layout>
      <section className="page-hero compact">
        <h1>Help / FAQ</h1>
        <div className="faq">
          <article><h2>How billing works</h2><p>Clients prepay, readings start with at least $5.00 available, and billing is calculated per minute on the server.</p></article>
          <article><h2>Reader payouts</h2><p>Readers keep 70% of reading and premium-response charges. Admins trigger Stripe Connect payouts manually.</p></article>
          <article><h2>Community safety</h2><p>Posts and comments can be flagged for admin review. Announcements are admin-only.</p></article>
        </div>
      </section>
    </Layout>
  );
}

export function AppRoutes() {
  return (
    <Routes>
      <Route path="/" element={<Home />} />
      <Route path="/readers" element={<ReadersPage />} />
      <Route path="/readers/:id" element={<ReaderProfile />} />
      <Route path="/about" element={<About />} />
      <Route path="/community" element={<Community />} />
      <Route path="/login" element={<Login />} />
      <Route path="/dashboard" element={<Dashboard />} />
      <Route path="/reading/:id" element={<ReadingSession />} />
      <Route path="/help" element={<Help />} />
      <Route path="*" element={<Layout><section className="page-hero compact"><h1>Page not found</h1><p>This feature is not part of the initial SoulSeer launch.</p></section></Layout>} />
    </Routes>
  );
}
