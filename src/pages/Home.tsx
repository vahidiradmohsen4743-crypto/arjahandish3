import type { ComponentType } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowLeft,
  BookOpen,
  Bot,
  CheckCircle2,
  FlaskConical,
  GraduationCap,
  HeartHandshake,
  HeartPulse,
  Mail,
  Music,
  Palette,
  Presentation,
  Quote,
  ShieldCheck,
  Sparkles,
  TrendingUp,
} from 'lucide-react';
import { CampusArt, HeroArt, PathArt } from '../components/Art';
import { SiteHeader } from '../components/SiteHeader';
import { SiteFooter } from '../components/SiteFooter';
import { SCHOOL } from '../data/seed';
import { useData } from '../context/DataContext';
import { faDate } from '../lib/format';

interface PortalCard {
  role: 'student' | 'teacher' | 'parent';
  title: string;
  desc: string;
  tag: string;
  accent: string;
  cta: string;
  icon: ComponentType<{ size?: number | string; strokeWidth?: number | string }>;
}

const portalCards: PortalCard[] = [
  {
    role: 'student',
    title: 'ورود دانش‌آموز',
    desc: 'کارنامه، نمره‌های هر درس و اطلاعیه‌های مدرسه را یک‌جا ببین. مسیرت را با آگاهی انتخاب کن.',
    tag: 'دهم تا دوازدهم',
    accent: '#ef6a4b',
    cta: 'ورود دانش‌آموز',
    icon: GraduationCap,
  },
  {
    role: 'teacher',
    title: 'ورود دبیر',
    desc: 'نمره‌ها را تک‌تک یا گروهی ثبت کن، حضور و غیاب کلاس را بنویس و روند رشد دانش‌آموزان را ببین.',
    tag: 'ثبت نمره و حضور',
    accent: '#e0a83f',
    cta: 'ورود دبیر',
    icon: Presentation,
  },
  {
    role: 'parent',
    title: 'ورود ولی',
    desc: 'کارنامه، حضور و غیاب و پیام‌های مدرسه را ببین و در جریان مسیر تحصیلی فرزندت باش.',
    tag: 'پیگیری فرزند',
    accent: '#5fa596',
    cta: 'ورود اولیا',
    icon: HeartHandshake,
  },
];

const pillars = [
  {
    number: '۰۱',
    title: 'اندیشهٔ انتقادی',
    desc: 'پرسیدن، گفت‌وگو و آزمودن فرضیه‌ها؛ به‌جای حفظ کردن پاسخ‌های آماده.',
  },
  {
    number: '۰۲',
    title: 'مهارت‌های آینده',
    desc: 'پژوهش، برنامه‌نویسی، رباتیک و هنر دیجیتال در کنار درس‌های پایه.',
  },
  {
    number: '۰۳',
    title: 'شخصیت و سلامت',
    desc: 'اعتماد به نفس، کار گروهی و سلامت روان، بخشی از برنامه هفتگی مدرسه است.',
  },
  {
    number: '۰۴',
    title: 'همراهی خانواده',
    desc: 'اولیا با سامانه مدرسه، تصویری روشن و به‌روز از پیشرفت فرزندشان دارند.',
  },
];

const facilities = [
  { label: 'آزمایشگاه علوم', icon: FlaskConical },
  { label: 'استودیو هنر', icon: Palette },
  { label: 'باشگاه رباتیک', icon: Bot },
  { label: 'کتابخانه و پژوهش', icon: BookOpen },
  { label: 'تندرستی و ورزش', icon: HeartPulse },
  { label: 'گروه موسیقی', icon: Music },
];

const reportRows = [
  { subject: 'ریاضی', score: '۱۸٫۵', width: '92%', color: '#0f766e' },
  { subject: 'فیزیک', score: '۱۷٫۲۵', width: '86%', color: '#e2603f' },
  { subject: 'ادبیات فارسی', score: '۱۹٫۵', width: '98%', color: '#334e7a' },
  { subject: 'زبان انگلیسی', score: '۱۸٫۷۵', width: '94%', color: '#3a7ca5' },
];

export function Home() {
  const { data } = useData();
  const news = [...data.announcements]
    .sort(
      (a, b) =>
        Number(b.pinned) - Number(a.pinned) || b.date.localeCompare(a.date),
    )
    .slice(0, 3);

  return (
    <div id="top" className="home-page">
      <SiteHeader />

      <main>
        {/* Hero */}
        <section className="hero">
          <div className="hero-pattern" aria-hidden="true" />
          <div className="container hero-grid">
            <div className="hero-copy">
              <div className="eyebrow">
                <span className="eyebrow-dot" />
                دبیرستان دخترانه · دوره اول و دوم متوسطه
              </div>
              <h1 className="hero-title">
                اینجا، دخترها
                <br />
                آینده را <span className="mark">طراحی</span> می‌کنند.
              </h1>
              <p className="hero-lead">
                ارجح اندیش ۳ فقط جایی برای گذراندن امتحان نیست. اینجا هر
                دانش‌آموز یاد می‌گیرد خوب فکر کند، جسورانه بپرسد و مسیر خودش را
                با پشتیبانی دبیران و خانواده بسازد.
              </p>
              <div className="hero-actions">
                <Link to="/login" className="btn btn--primary btn--lg">
                  ورود به سامانه
                  <ArrowLeft size={19} />
                </Link>
                <a href="#about" className="btn btn--ghost btn--lg">
                  آشنایی با مدرسه
                </a>
              </div>
              <div className="hero-meta">
                <span>
                  <Sparkles size={17} />
                  مسیرهای علوم، ریاضی و فناوری، هنر و رسانه
                </span>
                <span>
                  <CheckCircle2 size={17} />
                  کارنامه و حضور آنلاین برای خانواده‌ها
                </span>
              </div>
            </div>

            <div className="hero-visual">
              <div className="hero-art-frame">
                <HeroArt className="hero-art" />
              </div>

              <div className="float-card float-card--score" aria-hidden="true">
                <span className="float-icon float-icon--coral">
                  <TrendingUp size={19} />
                </span>
                <span>
                  <small>میانگین نیمسال</small>
                  <strong>۱۸٫۷۵</strong>
                </span>
                <span className="spark-bars">
                  <i style={{ height: '38%' }} />
                  <i style={{ height: '62%' }} />
                  <i style={{ height: '48%' }} />
                  <i style={{ height: '86%' }} />
                </span>
              </div>

              <div
                className="float-card float-card--attendance"
                aria-hidden="true"
              >
                <span className="float-icon float-icon--teal">
                  <CheckCircle2 size={19} />
                </span>
                <span>
                  <strong>حضور امروز ثبت شد</strong>
                  <small>پیام تازه برای خانواده</small>
                </span>
              </div>
            </div>
          </div>
        </section>

        {/* Portals */}
        <section className="portal" id="portals">
          <div className="container">
            <div className="section-heading section-heading--light">
              <div>
                <div className="eyebrow eyebrow--light">
                  <span className="eyebrow-dot" />
                  سامانه یکپارچهٔ مدرسه
                </div>
                <h2>
                  هر نقش،
                  <br />
                  یک درِ روشن.
                </h2>
              </div>
              <p>
                دانش‌آموز، دبیر و ولی هر کدام وارد فضای مخصوص خود می‌شوند؛ با
                اطلاعاتی دقیق، ساده و به‌روز. یک حساب، تصویری کامل از مسیر
                یادگیری.
              </p>
            </div>

            <div className="portal-grid">
              {portalCards.map((card) => {
                const Icon = card.icon;
                return (
                  <Link
                    key={card.role}
                    to={`/login?role=${card.role}`}
                    className="portal-card"
                    style={{ ['--accent' as string]: card.accent }}
                  >
                    <div className="portal-card-top">
                      <span className="portal-icon">
                        <Icon size={26} />
                      </span>
                      <span className="portal-arrow">
                        <ArrowLeft size={18} />
                      </span>
                    </div>
                    <span className="portal-tag">{card.tag}</span>
                    <h3>{card.title}</h3>
                    <p>{card.desc}</p>
                    <span className="portal-cta">
                      {card.cta}
                      <ArrowLeft size={16} />
                    </span>
                  </Link>
                );
              })}
            </div>

            <Link to="/login?role=admin" className="portal-admin">
              <span className="portal-admin-icon">
                <ShieldCheck size={22} />
              </span>
              <span className="portal-admin-text">
                <strong>مدیریت سایت</strong>
                <small>
                  انتشار اطلاعیه‌ها، مشاهدهٔ دانش‌آموزان و مدیریت اطلاعات
                  نمایشی
                </small>
              </span>
              <span className="portal-admin-link">
                ورود مدیر
                <ArrowLeft size={16} />
              </span>
            </Link>

            <p className="portal-note">
              این نسخه برای نمایش طراحی است؛ حساب‌های آزمایشی در صفحهٔ ورود قرار
              دارند.
            </p>
          </div>
        </section>

        {/* Manifesto */}
        <section className="manifesto" id="about">
          <div className="container manifesto-grid">
            <div className="manifesto-copy">
              <div className="eyebrow">
                <span className="eyebrow-dot" />
                چرا ارجح اندیش ۳؟
              </div>
              <h2 className="section-title">
                ما برای زندگی آموزش می‌دهیم،
                <br />
                نه فقط برای کارنامه.
              </h2>
              <p className="lead">
                مدرسه خوب، جایی است که دانش‌آموز در آن دیده می‌شود. در ارجح
                اندیش ۳ یادگیری از پرسش شروع می‌شود و با تجربه ادامه پیدا
                می‌کند؛ از آزمایشگاه و کارگاه تا گفت‌وگو دربارهٔ یک کتاب.
              </p>
              <p>
                ما مسیرهای آموزشی را جدی می‌گیریم، اما شخصیت، سلامت و اعتماد به
                نفس دخترها را مهم‌تر از نمرهٔ خام می‌دانیم. خانواده هم در این
                مسیر تنها نیست؛ سامانهٔ مدرسه، پیوند خانه و کلاس را روشن و
                شفاف نگه می‌دارد.
              </p>

              <blockquote className="manifesto-quote">
                <Quote size={26} aria-hidden="true" />
                <p>
                  آموزش، روشن کردن چراغِ اندیشیدن است؛ نه پر کردن ظرفِ حافظه.
                </p>
                <cite>بیانیهٔ تربیتی ارجح اندیش ۳</cite>
              </blockquote>
            </div>

            <div className="manifesto-side">
              <div className="manifesto-art-card">
                <CampusArt className="manifesto-art-img" />
                <div className="manifesto-badge">
                  <span className="manifesto-badge-num">۳</span>
                  <span>
                    <strong>مسیرهای یادگیری</strong>
                    <small>علوم · ریاضی · هنر · انسانی</small>
                  </span>
                </div>
              </div>

              <div className="pillars">
                {pillars.map((pillar) => (
                  <article className="pillar" key={pillar.number}>
                    <span className="pillar-num">{pillar.number}</span>
                    <h3>{pillar.title}</h3>
                    <p>{pillar.desc}</p>
                  </article>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* Learning paths */}
        <section className="paths" id="paths">
          <div className="container">
            <div className="section-heading">
              <div>
                <div className="eyebrow">
                  <span className="eyebrow-dot" />
                  مسیرهای یادگیری
                </div>
                <h2>
                  استعدادها یکی نیستند؛
                  <br />
                  مسیرها هم نباید یکی باشند.
                </h2>
              </div>
              <p>
                از پایه دهم، هر دانش‌آموز در کنار درس‌های پایه، در کارگاه‌ها و
                باشگاه‌های تخصصی شرکت می‌کند و تجربهٔ واقعی می‌سازد.
              </p>
            </div>

            <div className="paths-grid">
              <article className="path-card path-card--cream">
                <div className="path-copy">
                  <span className="path-kicker">مسیر ۰۱</span>
                  <h3>علوم و فناوری</h3>
                  <p>
                    آزمایشگاه‌های فعال، پروژه‌های پژوهشی و باشگاه رباتیک؛ جایی
                    که کنجکاوی به کشف تبدیل می‌شود.
                  </p>
                  <div className="tag-row">
                    <span>آزمایشگاه</span>
                    <span>رباتیک</span>
                    <span>پژوهش</span>
                  </div>
                </div>
                <PathArt variant="science" className="path-art" />
              </article>

              <article className="path-card path-card--gold">
                <div className="path-copy">
                  <span className="path-kicker">مسیر ۰۲</span>
                  <h3>ریاضی و مهندسی</h3>
                  <p>
                    استدلال، حل مسئله و تفکر الگوریتمی؛ با کارگاه‌های هندسه،
                    برنامه‌نویسی و چالش‌های تیمی.
                  </p>
                  <div className="tag-row">
                    <span>حل مسئله</span>
                    <span>برنامه‌نویسی</span>
                    <span>هندسه</span>
                  </div>
                </div>
                <PathArt variant="math" className="path-art" />
              </article>

              <article className="path-card path-card--coral">
                <div className="path-copy">
                  <span className="path-kicker">مسیر ۰۳</span>
                  <h3>هنر و رسانه</h3>
                  <p>
                    طراحی، تصویرسازی، عکاسی و تئاتر؛ فضایی برای پیدا کردن صدای
                    خود و بیان خلاقانهٔ آن.
                  </p>
                  <div className="tag-row">
                    <span>طراحی</span>
                    <span>عکاسی</span>
                    <span>تئاتر</span>
                  </div>
                </div>
                <PathArt variant="art" className="path-art" />
              </article>

              <article className="path-card path-card--dark">
                <div className="path-copy">
                  <span className="path-kicker">مسیر ۰۴</span>
                  <h3>انسان و جامعه</h3>
                  <p>
                    ادبیات، تاریخ و گفت‌وگوی جمعی؛ تمرین شنیدن، پرسیدن و نگاه
                    کردن به جهان از زاویه‌های تازه.
                  </p>
                  <div className="tag-row">
                    <span>ادبیات</span>
                    <span>تاریخ</span>
                    <span>گفت‌وگو</span>
                  </div>
                </div>
                <PathArt variant="humanities" className="path-art" />
              </article>
            </div>
          </div>
        </section>

        {/* Campus life */}
        <section className="campus" id="campus">
          <div className="container">
            <div className="section-heading">
              <div>
                <div className="eyebrow">
                  <span className="eyebrow-dot" />
                  زندگی در مدرسه
                </div>
                <h2>
                  روزها اینجا،
                  <br />
                  فقط درس نیستند.
                </h2>
              </div>
              <p>
                حیاطی که جای گفت‌وگو است، آزمایشگاهی که در آن خطا کردن بخشی از
                یادگیری است و باشگاه‌هایی که هر هفته یک مهارت تازه می‌سازند.
              </p>
            </div>

            <div className="campus-stage">
              <CampusArt className="campus-art" />
              <div className="campus-quote">
                <Quote size={24} aria-hidden="true" />
                <p>
                  «مدرسه جایی است که هر دختر یاد می‌گیرد صدای خودش را پیدا کند
                  و با اعتماد به نفس از آن استفاده کند.»
                </p>
                <span>گروه مشاوره و تربیت ارجح اندیش ۳</span>
              </div>
            </div>

            <div className="campus-chips">
              {facilities.map((item) => {
                const Icon = item.icon;
                return (
                  <span className="campus-chip" key={item.label}>
                    <Icon size={18} />
                    {item.label}
                  </span>
                );
              })}
            </div>
          </div>
        </section>

        {/* Family portal showcase */}
        <section className="family" id="families">
          <div className="family-pattern" aria-hidden="true" />
          <div className="container family-grid">
            <div className="family-copy">
              <div className="eyebrow eyebrow--light">
                <span className="eyebrow-dot" />
                همراهی خانواده
              </div>
              <h2>
                خانواده در جریان است؛
                <br />
                همیشه.
              </h2>
              <p>
                نمره‌ها و حضور و غیاب فرزند شما، همان روزی که ثبت می‌شود در
                پنل اولیا قابل مشاهده است. لازم نیست منتظر کارنامهٔ پایان
                نیمسال بمانید.
              </p>

              <ul className="family-list">
                <li>
                  <CheckCircle2 size={20} />
                  کارنامهٔ شفاف با نمرهٔ هر درس و میانگین نیمسال
                </li>
                <li>
                  <CheckCircle2 size={20} />
                  گزارش حضور و غیاب با ثبت روزانهٔ دبیر
                </li>
                <li>
                  <CheckCircle2 size={20} />
                  اطلاعیه‌ها و برنامه‌های مدرسه در یک جا
                </li>
              </ul>

              <div className="family-actions">
                <Link to="/login?role=parent" className="btn btn--coral btn--lg">
                  ورود اولیا به سامانه
                  <ArrowLeft size={18} />
                </Link>
                <Link to="/login?role=student" className="btn btn--ghost-light btn--lg">
                  ورود دانش‌آموز
                </Link>
              </div>
            </div>

            <div className="report-wrap">
              <div className="report-float">
                <CheckCircle2 size={18} />
                نمرهٔ ریاضی توسط دبیر ثبت شد
              </div>

              <div className="report-mock" aria-label="نمونهٔ کارنامهٔ دانش‌آموز">
                <div className="report-head">
                  <div>
                    <span className="report-kicker">کارنامهٔ نیمسال اول</span>
                    <h3>نگار احمدی</h3>
                    <small>پایه دهم تجربی · سال تحصیلی {SCHOOL.year}</small>
                  </div>
                  <span className="report-demo">نمونهٔ نمایشی</span>
                </div>

                <div className="report-attendance">
                  <div className="report-attendance-row">
                    <span>
                      <strong>حضور در کلاس</strong>
                      <small>۲۳ روز از ۲۴ روز</small>
                    </span>
                    <span className="report-attendance-value">۹۶٪</span>
                  </div>
                  <div className="report-progress">
                    <span style={{ width: '96%' }} />
                  </div>
                </div>

                <div className="report-rows">
                  {reportRows.map((row) => (
                    <div className="report-row" key={row.subject}>
                      <span className="report-subject">{row.subject}</span>
                      <span className="report-bar">
                        <i
                          style={{ width: row.width, background: row.color }}
                        />
                      </span>
                      <strong>{row.score}</strong>
                    </div>
                  ))}
                </div>

                <div className="report-foot">
                  <span>
                    <small>میانگین نیمسال</small>
                    <strong>۱۸٫۷۵</strong>
                  </span>
                  <span className="badge badge--excellent">
                    <CheckCircle2 size={15} />
                    وضعیت عالی
                  </span>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* News */}
        <section className="news" id="news">
          <div className="container">
            <div className="section-heading news-heading">
              <div>
                <div className="eyebrow">
                  <span className="eyebrow-dot" />
                  از مدرسه
                </div>
                <h2>تازه‌ترین خبرها و اطلاعیه‌ها</h2>
              </div>
              <Link to="/login?role=student" className="text-link">
                مشاهدهٔ همهٔ اطلاعیه‌ها در سامانه
                <ArrowLeft size={17} />
              </Link>
            </div>

            <div className="news-grid">
              {news.map((item, index) => (
                <article
                  className={`news-card${index === 0 ? ' news-card--featured' : ''}`}
                  key={item.id}
                >
                  <div className="news-meta">
                    <span className="news-category">{item.category}</span>
                    <span className="news-date">{faDate(item.date)}</span>
                  </div>
                  {item.pinned && <span className="news-pin">مهم</span>}
                  <h3>{item.title}</h3>
                  <p>{item.body}</p>
                  <Link
                    to="/login?role=student"
                    className="news-link"
                    aria-label={`مشاهدهٔ اطلاعیه ${item.title} در سامانه`}
                  >
                    <span>مشاهده در سامانه</span>
                    <ArrowLeft size={16} />
                  </Link>
                </article>
              ))}
            </div>
          </div>
        </section>

        {/* CTA */}
        <section className="cta-band" id="cta">
          <div className="cta-shape cta-shape--one" aria-hidden="true" />
          <div className="cta-shape cta-shape--two" aria-hidden="true" />
          <div className="container cta-inner">
            <div>
              <div className="eyebrow">
                <span className="eyebrow-dot" />
                دیدار حضوری
              </div>
              <h2>مسیر رشد دخترتان از یک گفت‌وگو شروع می‌شود.</h2>
            </div>
            <div className="cta-actions">
              <a
                href={`mailto:${SCHOOL.email}?subject=${encodeURIComponent('درخواست بازدید حضوری از مدرسه')}`}
                className="btn btn--ink btn--lg"
              >
                <Mail size={18} />
                درخواست بازدید حضوری
              </a>
              <Link to="/login" className="btn btn--ghost btn--lg">
                ورود به سامانه
              </Link>
            </div>
          </div>
        </section>
      </main>

      <SiteFooter />
    </div>
  );
}
