import React, { useEffect, useState } from 'react';
import { supabase, configured } from './supabase';
import {
  BookOpen, GraduationCap, Target, LogOut, LockKeyhole,
  Atom, Calculator, FlaskConical, Feather, ChevronRight,
  Menu, X, RefreshCw, ClipboardList, ChartNoAxesCombined,
  CheckCircle2, ArrowLeft, Save
} from 'lucide-react';

const subjects = [
  { name: 'Toán', slug: 'toan', icon: Calculator, desc: 'Tư duy logic · Giải quyết vấn đề' },
  { name: 'Vật lý', slug: 'vat-ly', icon: Atom, desc: 'Khám phá quy luật tự nhiên' },
  { name: 'Hóa học', slug: 'hoa-hoc', icon: FlaskConical, desc: 'Hiểu bản chất của vật chất' },
  { name: 'Ngữ văn', slug: 'ngu-van', icon: Feather, desc: 'Cảm thụ · Phân tích · Sáng tạo' }
];

function App() {
  const [session, setSession] = useState(null);
  const [profile, setProfile] = useState(null);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [page, setPage] = useState('home');
  const [grade, setGrade] = useState('10');
  const [subject, setSubject] = useState(subjects[0]);
  const [lessons, setLessons] = useState([]);
  const [activeLesson, setActiveLesson] = useState(null);
  const [exams, setExams] = useState([]);
  const [progress, setProgress] = useState([]);
  const [goal, setGoal] = useState(null);
  const [mobile, setMobile] = useState(false);

  const [goalForm, setGoalForm] = useState({
    desired_university: '',
    desired_major: '',
    admission_year: '2027',
    admission_method: '',
    target_score: ''
  });
  const [savingGoal, setSavingGoal] = useState(false);

  useEffect(() => {
    if (!supabase) return;
    supabase.auth.getSession().then(({ data }) => setSession(data.session));
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_e, s) => setSession(s));
    return () => subscription.unsubscribe();
  }, []);

  useEffect(() => {
    if (session) loadProfile();
    else setProfile(null);
  }, [session]);

  useEffect(() => {
    if (goal) {
      setGoalForm({
        desired_university: goal.desired_university || '',
        desired_major: goal.desired_major || '',
        admission_year: goal.admission_year ? String(goal.admission_year) : '2027',
        admission_method: goal.admission_method || '',
        target_score: goal.target_score !== null && goal.target_score !== undefined ? String(goal.target_score) : ''
      });
    }
  }, [goal]);

  async function loadProfile() {
    setError('');
    const { data, error: err } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', session.user.id)
      .maybeSingle();

    if (err) {
      setError('Không thể xác minh hồ sơ: ' + err.message);
      return;
    }
    if (!data) {
      await supabase.auth.signOut();
      setError('Tài khoản chưa được chủ sở hữu cấp quyền sử dụng Erina Academia.');
      return;
    }
    setProfile(data);
    loadSummary();
  }

  async function loadSummary() {
    const uid = session.user.id;
    const [p, g] = await Promise.all([
      supabase.from('study_progress').select('*').eq('user_id', uid),
      supabase.from('study_goals').select('*').eq('user_id', uid).order('created_at', { ascending: false }).limit(1).maybeSingle()
    ]);
    if (!p.error) setProgress(p.data || []);
    if (!g.error && g.data) setGoal(g.data);
  }

  async function signIn(e) {
    e.preventDefault();
    setBusy(true);
    setError('');
    const { error: err } = await supabase.auth.signInWithPassword({
      email: email.trim(),
      password
    });
    if (err) setError('Đăng nhập chưa thành công. ' + err.message);
    setBusy(false);
  }

  async function signOut() {
    await supabase.auth.signOut();
    setPage('home');
    setActiveLesson(null);
  }

  async function openSubject(s) {
    setSubject(s);
    setActiveLesson(null);
    setPage('lessons');
    setLessons([]);
    setError('');
    const { data, error: err } = await supabase
      .from('lessons')
      .select('*')
      .eq('grade', Number(grade))
      .eq('is_published', true)
      .order('sort_order');

    if (err) {
      setError('Chưa tải được bài giảng: ' + err.message);
      return;
    }
    const filtered = (data || []).filter((item) => {
      const subText = `${item.subject_slug || item.subject || ''} ${item.title || ''}`.toLowerCase();
      if (!item.subject_slug && !item.subject) return true;
      return subText.includes(s.slug) || subText.includes(s.name.toLowerCase());
    });
    setLessons(filtered);
  }

  async function markLessonCompleted(lessonItem) {
    if (!session?.user?.id || !lessonItem) return;
    const uid = session.user.id;
    const payload = {
      user_id: uid,
      lesson_id: lessonItem.id || null,
      status: 'completed',
      updated_at: new Date().toISOString()
    };
    const { error: err } = await supabase.from('study_progress').insert(payload);
    if (err) {
      setError('Chưa lưu được tiến độ: ' + err.message);
      return;
    }
    setNotice('Đã ghi nhận hoàn thành bài học.');
    loadSummary();
  }

  async function openExams() {
    setPage('exams');
    setExams([]);
    setError('');
    const { data, error: err } = await supabase
      .from('exam_sets')
      .select('*')
      .eq('is_published', true)
      .order('created_at', { ascending: false });

    if (err) setError('Chưa tải được ngân hàng đề: ' + err.message);
    else setExams(data || []);
  }

  async function saveGoal(e) {
    e.preventDefault();
    if (!session?.user?.id) return;
    setSavingGoal(true);
    setError('');
    setNotice('');

    const uid = session.user.id;
    const parsedScore = goalForm.target_score.trim() === ''
      ? null
      : Number(goalForm.target_score.trim().replace(',', '.'));

    if (parsedScore !== null && Number.isNaN(parsedScore)) {
      setError('Điểm mục tiêu phải là dạng số (ví dụ: 27.5).');
      setSavingGoal(false);
      return;
    }

    const record = {
      user_id: uid,
      desired_university: goalForm.desired_university.trim() || null,
      desired_major: goalForm.desired_major.trim() || null,
      admission_year: goalForm.admission_year ? Number(goalForm.admission_year) : null,
      admission_method: goalForm.admission_method.trim() || null,
      target_score: parsedScore
    };

    let res;
    if (goal?.id) {
      res = await supabase.from('study_goals').update(record).eq('id', goal.id).select().maybeSingle();
    } else {
      res = await supabase.from('study_goals').insert(record).select().maybeSingle();
    }

    if (res.error) {
      setError('Chưa lưu được mục tiêu: ' + res.error.message);
    } else {
      if (res.data) setGoal(res.data);
      setNotice('Đã lưu mục tiêu đại học.');
      loadSummary();
    }
    setSavingGoal(false);
  }

  if (!configured) {
    return (
      <main className="setup">
        <div className="seal">E</div>
        <p className="eyebrow">ERINA ACADEMIA</p>
        <h1>Chào mừng đến với<br /><i>Study with Erina</i></h1>
        <p className="muted">Ứng dụng đã được đóng gói. Cần cấu hình kết nối Supabase trước khi đăng nhập.</p>
        <div className="notice">
          <b>Thiết lập biến môi trường</b>
          <p>Tạo hai biến <code>VITE_SUPABASE_URL</code> và <code>VITE_SUPABASE_ANON_KEY</code> trên Vercel bằng Project URL và publishable/anon key của bạn.</p>
        </div>
      </main>
    );
  }

  if (!session) {
    return (
      <main className="login">
        <div className="login-art">
          <div className="seal">E</div>
          <p className="eyebrow">ERINA ACADEMIA</p>
          <h1>STUDY WITH<br /><i>ERINA</i></h1>
          <p className="tagline">A quiet place to grow brilliant minds.</p>
        </div>
        <form className="login-card" onSubmit={signIn}>
          <span className="eyebrow">WELCOME BACK</span>
          <h2>Erina Account</h2>
          <p className="muted">Đăng nhập để tiếp tục hành trình học tập.</p>
          <label>Email
            <input
              type="email"
              autoComplete="username"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Email tài khoản"
            />
          </label>
          <label>Mật khẩu
            <input
              type="password"
              autoComplete="current-password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Mật khẩu"
            />
          </label>
          {error && <p className="error">{error}</p>}
          <button className="primary" disabled={busy}>
            {busy ? 'Đang đăng nhập…' : 'Đăng nhập'} <ChevronRight size={18} />
          </button>
          <p className="tiny">
            <LockKeyhole size={13} /> Chỉ tài khoản được chủ sở hữu cấp quyền mới có thể truy cập.
          </p>
        </form>
      </main>
    );
  }

  if (!profile) {
    return (
      <main className="setup">
        <div className="seal">E</div>
        <h2>Đang xác minh Erina Account…</h2>
        {error && <p className="error">{error}</p>}
      </main>
    );
  }

  return (
    <div className="app">
      <aside className={mobile ? 'side open' : 'side'}>
        <div className="brand">
          <div className="mini-seal">E</div>
          <div>
            <b>ERINA</b>
            <small>ACADEMIA</small>
          </div>
          <button className="close" onClick={() => setMobile(false)}><X /></button>
        </div>
        <div className="nav-label">YOUR ACADEMY</div>
        <button className={page === 'home' ? 'nav active' : 'nav'} onClick={() => { setPage('home'); setMobile(false); }}>
          <GraduationCap /> Tổng quan
        </button>
        <button className={page === 'lessons' || page === 'subjects' ? 'nav active' : 'nav'} onClick={() => { setPage('subjects'); setMobile(false); }}>
          <BookOpen /> Bài giảng
        </button>
        <button className={page === 'exams' ? 'nav active' : 'nav'} onClick={() => { openExams(); setMobile(false); }}>
          <ClipboardList /> Ngân hàng đề
        </button>
        <button className={page === 'goals' ? 'nav active' : 'nav'} onClick={() => { setPage('goals'); setMobile(false); }}>
          <Target /> Mục tiêu đại học
        </button>
        <div className="side-bottom">
          <p>Small steps, bright future.</p>
          <button className="nav logout" onClick={signOut}><LogOut /> Đăng xuất</button>
        </div>
      </aside>

      <main className="main">
        <header>
          <button className="hamb" onClick={() => setMobile(true)}><Menu /></button>
          <div>
            <span className="eyebrow">STUDY WITH ERINA</span>
            <h2>
              {page === 'home' ? 'Chào mừng trở lại' :
               page === 'subjects' ? 'Không gian môn học' :
               page === 'lessons' ? 'Bài giảng' :
               page === 'exams' ? 'Ngân hàng đề' : 'Mục tiêu đại học'}
            </h2>
          </div>
          <div className="avatar">{(profile.display_name || session.user.email || 'E').slice(0, 1).toUpperCase()}</div>
        </header>

        {error && (
          <div className="inline-error">
            {error} <button onClick={() => setError('')}>×</button>
          </div>
        )}
        {notice && (
          <div className="inline-notice">
            {notice} <button onClick={() => setNotice('')}>×</button>
          </div>
        )}

        {page === 'home' && (
          <>
            <section className="welcome">
              <div>
                <span className="eyebrow">YOUR LEARNING JOURNEY</span>
                <h1>Tri thức lớn lên<br />từ những bước nhỏ.</h1>
                <p>Hôm nay, hãy dành một chút thời gian cho phiên bản tốt hơn của chính mình.</p>
              </div>
            </section>
            <div className="section-head">
              <div>
                <span className="eyebrow">EXPLORE</span>
                <h3>Chọn môn học</h3>
              </div>
              <select value={grade} onChange={(e) => setGrade(e.target.value)}>
                <option value="10">Lớp 10</option>
                <option value="11">Lớp 11</option>
                <option value="12">Lớp 12</option>
              </select>
            </div>
            <div className="subject-grid">
              {subjects.map((s) => (
                <button className="subject-card" key={s.slug} onClick={() => openSubject(s)}>
                  <div className="subject-icon"><s.icon /></div>
                  <b>{s.name}</b>
                  <small>{s.desc}</small>
                  <span className="card-arrow"><ChevronRight /></span>
                </button>
              ))}
            </div>
            <div className="lower-grid">
              <section className="panel">
                <div className="panel-title">
                  <ChartNoAxesCombined />
                  <h3>Tiến độ học tập</h3>
                </div>
                <p className="muted">Đã ghi nhận {progress.length} mục tiến độ. Hãy tiếp tục học đều đặn nhé!</p>
                <div className="progress-line">
                  <span style={{ width: progress.length ? `${Math.min(100, progress.length * 20)}%` : '4%' }} />
                </div>
                <small className="muted">Tiến độ sẽ được cập nhật khi dữ liệu học tập được ghi nhận.</small>
              </section>
              <section className="panel goal-panel">
                <Target />
                <h3>Mục tiêu của bạn</h3>
                <p>
                  {goal?.desired_major || goal?.desired_university
                    ? `${goal.desired_major || 'Chưa chọn ngành'}${goal.desired_university ? ' · ' + goal.desired_university : ''}${goal.target_score !== null && goal.target_score !== undefined ? ' (' + goal.target_score + ')' : ''}`
                    : 'Thiết lập trường, ngành, năm dự tuyển, phương thức xét tuyển và điểm mục tiêu.'}
                </p>
                <button className="text-button" onClick={() => setPage('goals')}>
                  {goal?.desired_major || goal?.desired_university ? 'Chỉnh sửa mục tiêu' : 'Thiết lập mục tiêu'} <ChevronRight size={15} />
                </button>
              </section>
            </div>
          </>
        )}

        {page === 'subjects' && (
          <>
            <div className="section-head">
              <h3>Bốn môn học cốt lõi</h3>
              <select value={grade} onChange={(e) => setGrade(e.target.value)}>
                <option value="10">Lớp 10</option>
                <option value="11">Lớp 11</option>
                <option value="12">Lớp 12</option>
              </select>
            </div>
            <div className="subject-grid">
              {subjects.map((s) => (
                <button className="subject-card" onClick={() => openSubject(s)} key={s.slug}>
                  <div className="subject-icon"><s.icon /></div>
                  <b>{s.name}</b>
                  <small>{s.desc}</small>
                </button>
              ))}
            </div>
          </>
        )}

        {page === 'lessons' && (
          <>
            <div className="section-head">
              <div>
                <span className="eyebrow">LỚP {grade}</span>
                <h3>{subject.name}</h3>
              </div>
              <button className="soft-button" onClick={() => { setActiveLesson(null); setPage('subjects'); }}>
                Đổi môn
              </button>
            </div>

            {activeLesson ? (
              <article className="panel lesson-detail">
                <button className="text-button" onClick={() => setActiveLesson(null)}>
                  <ArrowLeft size={15} /> Quay lại danh sách bài học
                </button>
                <h3>{activeLesson.title || 'Bài học'}</h3>
                <p className="muted">
                  {activeLesson.topic || activeLesson.description || 'Chuyên đề kiến thức'}
                  {activeLesson.source_name ? ` · Nguồn: ${activeLesson.source_name}` : ''}
                </p>
                <div className="lesson-body">
                  {activeLesson.content || activeLesson.summary || 'Nội dung chi tiết đang được cập nhật.'}
                </div>
                <button className="primary" onClick={() => markLessonCompleted(activeLesson)}>
                  <CheckCircle2 size={18} /> Đánh dấu đã hoàn thành
                </button>
              </article>
            ) : lessons.length ? (
              lessons.map((l, i) => (
                <article className="list-card" key={l.id || i} onClick={() => setActiveLesson(l)}>
                  <div className="list-number">{String(i + 1).padStart(2, '0')}</div>
                  <div>
                    <b>{l.title || 'Bài học'}</b>
                    <p>{l.topic || l.description || 'Chuyên đề kiến thức'}</p>
                    {l.source_name && <small>Nguồn: {l.source_name}</small>}
                  </div>
                  <ChevronRight />
                </article>
              ))
            ) : (
              <div className="empty">
                <BookOpen />
                <h3>Chưa có bài giảng được xuất bản</h3>
                <p>Nội dung bài giảng từ nguồn uy tín sẽ xuất hiện tại đây sau khi được nạp vào hệ thống.</p>
              </div>
            )}
          </>
        )}

        {page === 'exams' && (
          <>
            {exams.length ? (
              exams.map((e, i) => (
                <article className="list-card" key={e.id || i}>
                  <div className="list-number"><ClipboardList /></div>
                  <div>
                    <b>{e.title || e.name || 'Đề luyện tập'}</b>
                    <p>
                      {e.subject || 'Đề thi'}
                      {e.grade ? ` · Lớp ${e.grade}` : ''}
                      {e.duration_minutes ? ` · ${e.duration_minutes} phút` : ''}
                    </p>
                    <small>{e.source_name || e.source_url || 'Nguồn đề đang được cập nhật'}</small>
                  </div>
                  <ChevronRight />
                </article>
              ))
            ) : (
              <div className="empty">
                <ClipboardList />
                <h3>Ngân hàng đề đang được chuẩn bị</h3>
                <p>Đề luyện tập từ nguồn uy tín sẽ hiển thị tại đây sau khi được xuất bản.</p>
                <button className="soft-button" onClick={openExams}>
                  <RefreshCw size={15} /> Tải lại
                </button>
              </div>
            )}
          </>
        )}

        {page === 'goals' && (
          <>
            {goal && (goal.desired_university || goal.desired_major || goal.target_score !== null) && (
              <section className="panel goal-panel">
                <Target />
                <h3>Mục tiêu hiện tại</h3>
                <p>
                  <b>Trường:</b> {goal.desired_university || 'Chưa cập nhật'} ·{' '}
                  <b>Ngành:</b> {goal.desired_major || 'Chưa cập nhật'}
                </p>
                <p className="muted">
                  Năm dự tuyển: {goal.admission_year || '—'} ·{' '}
                  Phương thức: {goal.admission_method || '—'} ·{' '}
                  Điểm mục tiêu: {goal.target_score !== null && goal.target_score !== undefined ? goal.target_score : '—'}
                </p>
              </section>
            )}

            <form className="panel goal-form" onSubmit={saveGoal}>
              <div className="panel-title">
                <Target />
                <h3>Thiết lập mục tiêu đại học</h3>
              </div>
              <label>Trường đại học mục tiêu
                <input
                  type="text"
                  value={goalForm.desired_university}
                  onChange={(e) => setGoalForm({ ...goalForm, desired_university: e.target.value })}
                  placeholder="Ví dụ: ĐH Bách khoa Hà Nội / ĐH Ngoại thương"
                />
              </label>
              <label>Ngành học mong muốn
                <input
                  type="text"
                  value={goalForm.desired_major}
                  onChange={(e) => setGoalForm({ ...goalForm, desired_major: e.target.value })}
                  placeholder="Ví dụ: Khoa học máy tính / Kinh tế đối ngoại"
                />
              </label>
              <label>Năm dự tuyển
                <input
                  type="number"
                  value={goalForm.admission_year}
                  onChange={(e) => setGoalForm({ ...goalForm, admission_year: e.target.value })}
                  placeholder="2027"
                />
              </label>
              <label>Phương thức xét tuyển
                <input
                  type="text"
                  value={goalForm.admission_method}
                  onChange={(e) => setGoalForm({ ...goalForm, admission_method: e.target.value })}
                  placeholder="Ví dụ: Thi tốt nghiệp THPT / ĐGNL / Xét kết hợp"
                />
              </label>
              <label>Điểm mục tiêu
                <input
                  type="text"
                  inputMode="decimal"
                  value={goalForm.target_score}
                  onChange={(e) => setGoalForm({ ...goalForm, target_score: e.target.value })}
                  placeholder="Ví dụ: 27.5"
                />
              </label>
              <button className="primary" disabled={savingGoal}>
                <Save size={18} /> {savingGoal ? 'Đang lưu…' : 'Lưu mục tiêu đại học'}
              </button>
            </form>
          </>
        )}

        <footer>© 2026 ERINA ACADEMIA <span>LEARN · GROW · SHINE</span></footer>
      </main>
    </div>
  );
}

export default App;
