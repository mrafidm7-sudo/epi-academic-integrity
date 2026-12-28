import React from 'react';
import { ShieldCheck, Cpu, BookOpen, Lock, Award } from 'lucide-react';

export default function PlatformInfo({ t, lang, info }) {
  const engines = info?.engines || [];
  const privacy = info?.privacy_commitments || [];

  return (
    <div>
      <section className="epi-hero" style={{ marginBottom: 18 }}>
        <div className="epi-hero-main">
          <div className="epi-hero-eyebrow">OFFICIAL PLATFORM SPECIFICATION · V{info?.identity?.version || '1.0.0'}</div>
          <h2 className="epi-hero-title">EPI — Electronic Plagiarism &amp; Integrity</h2>
          <div className="epi-hero-developer">{t.developer}</div>
          <p className="epi-hero-desc">{t.heroDesc}</p>
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          <span className="badge badge-ok" style={{ fontSize: 12.5, padding: '6px 12px' }}>
            <Award size={14} />
            <span>{t.freeBadge}</span>
          </span>
          <span className="badge badge-neutral" style={{ fontSize: 12, padding: '6px 12px' }}>
            {t.slogan}
          </span>
        </div>
      </section>

      <div className="card" style={{ marginBottom: 18 }}>
        <div className="card-header">
          <h2 className="card-title">
            <Cpu size={19} />
            <span>{lang === 'ar' ? 'البنية المعيارية للمحركات السبعة في منصة EPI' : 'EPI Modular Seven-Engine Architecture'}</span>
          </h2>
        </div>

        <div className="grid-2">
          {engines.map((eng) => (
            <div
              key={eng.id}
              style={{
                padding: 16,
                borderRadius: 'var(--radius-md)',
                background: 'var(--bg-subtle)',
                border: '1px solid var(--border-hairline)',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 6 }}>
                <span className="source-rank-badge" style={{ backgroundColor: '#1e232b' }}>
                  {eng.id}
                </span>
                <strong style={{ fontSize: 14.5 }}>
                  {lang === 'ar' ? eng.name_ar : eng.name_en}
                </strong>
              </div>
              <p style={{ margin: 0, fontSize: 13, color: 'var(--text-secondary)' }}>
                {lang === 'ar' ? eng.desc_ar : eng.desc_en}
              </p>
            </div>
          ))}
        </div>
      </div>

      <div className="grid-2">
        <div className="card">
          <div className="card-header">
            <h3 className="card-title">
              <Lock size={18} />
              <span>{lang === 'ar' ? 'ميثاق الخصوصية وحماية حقوق الباحثين' : 'Privacy & Researcher Rights Charter'}</span>
            </h3>
          </div>
          <ul style={{ margin: 0, paddingInlineStart: 18, display: 'flex', flexDirection: 'column', gap: 10, fontSize: 13.5 }}>
            {privacy.map((p, idx) => (
              <li key={idx}>{lang === 'ar' ? p.ar : p.en}</li>
            ))}
          </ul>
        </div>

        <div className="card">
          <div className="card-header">
            <h3 className="card-title">
              <BookOpen size={18} />
              <span>{lang === 'ar' ? 'المصادر الأكاديمية والتقنيات المجانية' : 'Open Academic Sources & Free Stack'}</span>
            </h3>
          </div>
          <p style={{ marginTop: 0, fontSize: 13.5, color: 'var(--text-secondary)' }}>
            {lang === 'ar'
              ? 'تعتمد منصة EPI حصرياً على برمجيات مفتوحة المصدر (Python، FastAPI، React، SQLite / PostgreSQL + pgvector) وواجهات قواعد البيانات العلمية المفتوحة قانونياً: OpenAlex، Crossref، Semantic Scholar، DOAJ، OpenAIRE، CORE، arXiv، وWikipedia — مع الإفصاح الصريح عن قواعد البيانات المغلقة التي تتطلب ترخيصاً مؤسسياً مثل Scopus وWeb of Science.'
              : 'EPI is built exclusively on free open-source technologies (Python, FastAPI, React, SQLite / PostgreSQL + pgvector) and legal open scholarly APIs (OpenAlex, Crossref, Semantic Scholar, DOAJ, OpenAIRE, CORE, arXiv, Wikipedia), with transparent disclosure for licensed databases such as Scopus and Web of Science.'}
          </p>
          <div className="alert alert-neutral">
            <ShieldCheck size={17} style={{ flexShrink: 0, marginTop: 2 }} />
            <span>
              <strong>EPI</strong> — {t.developer} · {t.slogan}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
