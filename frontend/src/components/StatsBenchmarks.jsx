import React from 'react';
import { BarChart3, FlaskConical, CheckCircle2, Database } from 'lucide-react';

export default function StatsBenchmarks({ lang, stats, benchmarks }) {
  return (
    <div>
      {/* Platform Overview Statistics */}
      <div className="card" style={{ marginBottom: 18 }}>
        <div className="card-header">
          <h2 className="card-title">
            <BarChart3 size={19} />
            <span>{lang === 'ar' ? 'إحصائيات الفحص والأداء' : 'Platform Scan Statistics'}</span>
          </h2>
        </div>

        <div className="grid-4">
          <div className="kpi-card">
            <div className="kpi-label">{lang === 'ar' ? 'إجمالي الفحوص' : 'Total Scans'}</div>
            <div className="kpi-value">{stats?.total_scans ?? 0}</div>
            <div className="kpi-note">
              {lang === 'ar'
                ? `استلال: ${stats?.plagiarism_scans ?? 0} · ذكاء اصطناعي: ${stats?.ai_scans ?? 0}`
                : `Plagiarism: ${stats?.plagiarism_scans ?? 0} · AI: ${stats?.ai_scans ?? 0}`}
            </div>
          </div>

          <div className="kpi-card sim">
            <div className="kpi-label">{lang === 'ar' ? 'متوسط نسبة التشابه' : 'Avg. Similarity Index'}</div>
            <div className="kpi-value sim">{stats?.average_similarity ?? 0}%</div>
            <div className="kpi-note">{lang === 'ar' ? 'عبر فحوص الاستلال المكتملة' : 'Across plagiarism scans'}</div>
          </div>

          <div className="kpi-card ai">
            <div className="kpi-label">{lang === 'ar' ? 'متوسط مؤشر الذكاء الاصطناعي' : 'Avg. AI Indicator'}</div>
            <div className="kpi-value ai">{stats?.average_ai_indicator ?? 0}%</div>
            <div className="kpi-note">{lang === 'ar' ? 'عبر فحوص الذكاء الاصطناعي المستقلة' : 'Across independent AI scans'}</div>
          </div>

          <div className="kpi-card unmatched">
            <div className="kpi-label">{lang === 'ar' ? 'الكلمات المحلَّلة' : 'Words Analyzed'}</div>
            <div className="kpi-value unmatched">{(stats?.total_words_analyzed ?? 0).toLocaleString()}</div>
            <div className="kpi-note">
              {lang === 'ar'
                ? `القاعدة الداخلية: ${stats?.internal_repository_count ?? 0} بحث`
                : `Internal repo: ${stats?.internal_repository_count ?? 0} papers`}
            </div>
          </div>
        </div>
      </div>

      {/* Section 14 Scientific Evaluation Benchmarks (Arabic & English Separately) */}
      {benchmarks && (
        <div className="card">
          <div className="card-header">
            <h2 className="card-title">
              <FlaskConical size={19} />
              <span>
                {lang === 'ar'
                  ? 'معايير التقييم العلمي للمحركات (اختبارات مستقلة للعربية والإنجليزية)'
                  : 'Scientific Engine Evaluation Benchmarks (Separate AR & EN Suites)'}
              </span>
            </h2>
            <span className="badge badge-ok">
              <CheckCircle2 size={13} />
              <span>{lang === 'ar' ? 'تقييم مستقل لكل لغة' : 'Independent Per-Language Audit'}</span>
            </span>
          </div>

          <p style={{ marginTop: 0, fontSize: 13.5, color: 'var(--text-secondary)' }}>
            {lang === 'ar' ? benchmarks.methodology_note_ar : benchmarks.methodology_note_en}
          </p>

          <div className="grid-2" style={{ marginBottom: 18 }}>
            {[
              { key: 'arabic', titleAr: 'نتائج التقييم — اللغة العربية', titleEn: 'Arabic Evaluation Suite' },
              { key: 'english', titleAr: 'نتائج التقييم — اللغة الإنجليزية', titleEn: 'English Evaluation Suite' },
            ].map((suite) => {
              const plag = benchmarks[suite.key]?.plagiarism_engines || {};
              const ai = benchmarks[suite.key]?.ai_detection_engine || {};
              return (
                <div
                  key={suite.key}
                  style={{
                    padding: 18,
                    borderRadius: 'var(--radius-md)',
                    background: 'var(--bg-subtle)',
                    border: '1px solid var(--border-hairline)',
                  }}
                >
                  <h3 style={{ margin: '0 0 12px', fontSize: 15.5 }}>
                    {lang === 'ar' ? suite.titleAr : suite.titleEn}
                  </h3>
                  <div className="table-wrap">
                    <table className="epi-table">
                      <thead>
                        <tr>
                          <th>{lang === 'ar' ? 'المعيار العلمي' : 'Metric'}</th>
                          <th>{lang === 'ar' ? 'محركات الاستلال' : 'Plagiarism'}</th>
                          <th>{lang === 'ar' ? 'محرك AI' : 'AI Detector'}</th>
                        </tr>
                      </thead>
                      <tbody>
                        <tr>
                          <td>Precision ({lang === 'ar' ? 'الدقة' : 'Accuracy of positives'})</td>
                          <td className="mono">{plag.precision}%</td>
                          <td className="mono">{ai.precision}%</td>
                        </tr>
                        <tr>
                          <td>Recall ({lang === 'ar' ? 'الاسترجاع' : 'Detection recall'})</td>
                          <td className="mono">{plag.recall}%</td>
                          <td className="mono">{ai.recall}%</td>
                        </tr>
                        <tr>
                          <td>F1 Score ({lang === 'ar' ? 'التوازن' : 'Harmonic mean'})</td>
                          <td className="mono" style={{ fontWeight: 700 }}>{plag.f1_score}%</td>
                          <td className="mono" style={{ fontWeight: 700 }}>{ai.f1_score}%</td>
                        </tr>
                        <tr>
                          <td>False Positive Rate (FPR)</td>
                          <td className="mono">{plag.false_positive_rate}%</td>
                          <td className="mono">{ai.false_positive_rate}%</td>
                        </tr>
                        <tr>
                          <td>False Negative Rate (FNR)</td>
                          <td className="mono">{plag.false_negative_rate}%</td>
                          <td className="mono">{ai.false_negative_rate}%</td>
                        </tr>
                      </tbody>
                    </table>
                  </div>
                </div>
              );
            })}
          </div>

          <div className="alert alert-neutral">
            <Database size={17} style={{ flexShrink: 0, marginTop: 2 }} />
            <div>
              <strong>{lang === 'ar' ? 'تغطية المصادر المفتوحة المربوطة: ' : 'Integrated Open Source Coverage: '}</strong>
              {(benchmarks.source_coverage?.open_apis_integrated || []).join(' · ')}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
