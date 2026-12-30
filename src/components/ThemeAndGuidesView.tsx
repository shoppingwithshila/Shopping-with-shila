import { useMemo, useState } from 'react';
import { Check, CheckCircle2, Copy, Download, FileCode2, AlertCircle } from 'lucide-react';
import {
  ADMIN_PANEL_URL,
  DEFAULT_BLOGGER_ADMIN_URL,
  type SiteSettingsRecord,
} from '../types/store';
import {
  generateBloggerThemeXml,
  validateBloggerXml,
} from '../lib/bloggerThemeGenerator';
import { SETUP_GUIDES } from '../lib/guidesContent';

function triggerFileDownload(filename: string, content: string, mimeType: string) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

export function ThemeAndGuidesView({ settings }: { settings: SiteSettingsRecord }) {
  const [activeGuideId, setActiveGuideId] = useState(SETUP_GUIDES[0].id);
  const [copiedXml, setCopiedXml] = useState(false);
  const [adminPanelUrl, setAdminPanelUrl] = useState(DEFAULT_BLOGGER_ADMIN_URL);

  const xmlSource = useMemo(
    () => generateBloggerThemeXml(settings, adminPanelUrl),
    [settings, adminPanelUrl]
  );
  const validation = useMemo(() => validateBloggerXml(xmlSource), [xmlSource]);

  const activeGuide =
    SETUP_GUIDES.find((g) => g.id === activeGuideId) ?? SETUP_GUIDES[0];

  const handleCopyXml = async () => {
    try {
      await navigator.clipboard.writeText(xmlSource);
      setCopiedXml(true);
      setTimeout(() => setCopiedXml(false), 2000);
    } catch {
      setCopiedXml(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-10">
      {/* Header & Download */}
      <section className="bg-white border border-[#E5E5E5] rounded-xl p-6 sm:p-8">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6 border-b border-[#E5E5E5] pb-6">
          <div>
            <p className="text-xs font-semibold text-[#CF6A09] tracking-wide mb-1.5">
              Deliverable 1 · Blogger XML Template
            </p>
            <h1 className="font-display text-3xl font-bold text-[#222222]">
              Shopping_With_Shila_Premium_Theme.xml
            </h1>
            <p className="text-sm text-[#5C5C5C] mt-2 max-w-2xl">
              Complete, uploadable Blogger XML theme using your current brand settings, logo URL,
              Daraz affiliate link rules, live Blogger feed search, and structured JSON-LD SEO
              without fake ratings or reviews.
            </p>
          </div>
          <div className="flex flex-wrap gap-3 shrink-0">
            <button
              type="button"
              onClick={handleCopyXml}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg border border-[#D4D4D4] bg-white text-sm font-medium text-[#222222] hover:border-[#C6AC66] transition-colors cursor-pointer"
            >
              {copiedXml ? <Check className="w-4 h-4 text-[#333333]" /> : <Copy className="w-4 h-4" />}
              {copiedXml ? 'Copied XML' : 'Copy XML'}
            </button>
            <button
              type="button"
              onClick={() =>
                triggerFileDownload(
                  'Shopping_With_Shila_Premium_Theme.xml',
                  xmlSource,
                  'application/xml;charset=utf-8'
                )
              }
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#E97D15] text-white text-sm font-semibold hover:bg-[#CF6A09] transition-colors cursor-pointer"
            >
              <Download className="w-4 h-4" />
              Download XML Theme
            </button>
          </div>
        </div>

        {/* XML Validation Summary */}
        <div className="grid grid-cols-2 md:grid-cols-5 gap-4 py-5 border-b border-[#E5E5E5] text-sm tabular-nums">
          <div className="col-span-2 md:col-span-1 flex items-center gap-2 font-semibold">
            {validation.valid ? (
              <>
                <CheckCircle2 className="w-4 h-4 text-[#333333] shrink-0" />
                <span className="text-[#333333]">Valid XML</span>
              </>
            ) : (
              <>
                <AlertCircle className="w-4 h-4 text-[#E97D15] shrink-0" />
                <span className="text-[#E97D15]">Needs Attention</span>
              </>
            )}
          </div>
          <div>
            <span className="block text-xs text-[#5C5C5C]">File Size</span>
            <span className="font-semibold text-[#222222]">{validation.stats.sizeKb} KB</span>
          </div>
          <div>
            <span className="block text-xs text-[#5C5C5C]">Lines</span>
            <span className="font-semibold text-[#222222]">{validation.stats.lines}</span>
          </div>
          <div>
            <span className="block text-xs text-[#5C5C5C]">Blogger Sections</span>
            <span className="font-semibold text-[#222222]">{validation.stats.sections}</span>
          </div>
          <div>
            <span className="block text-xs text-[#5C5C5C]">Widgets</span>
            <span className="font-semibold text-[#222222]">{validation.stats.widgets}</span>
          </div>
        </div>

        {!validation.valid && (
          <div className="mt-4 p-4 rounded-lg bg-[#FFF3E6] border border-[#F2CBA5] text-xs text-[#CF6A09] space-y-1">
            {validation.errors.map((err, i) => (
              <p key={i}>{err}</p>
            ))}
          </div>
        )}

        <div className="mt-6 space-y-4">
          <div className="bg-[#FFF8F0] border border-[#F2CBA5] rounded-lg p-4 space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label className="block text-xs font-semibold text-[#222222]">
                Blogger &quot;Admin Login&quot; Button URL
              </label>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => setAdminPanelUrl(DEFAULT_BLOGGER_ADMIN_URL)}
                  className={`px-2.5 py-1 rounded text-[11px] font-semibold cursor-pointer transition-colors ${
                    adminPanelUrl === DEFAULT_BLOGGER_ADMIN_URL
                      ? 'bg-[#E97D15] text-white'
                      : 'bg-white border border-[#D4D4D4] text-[#333333] hover:border-[#E97D15]'
                  }`}
                >
                  Google Blogger Admin (Live Now)
                </button>
                <button
                  type="button"
                  onClick={() => setAdminPanelUrl(ADMIN_PANEL_URL)}
                  className={`px-2.5 py-1 rounded text-[11px] font-semibold cursor-pointer transition-colors ${
                    adminPanelUrl === ADMIN_PANEL_URL
                      ? 'bg-[#E97D15] text-white'
                      : 'bg-white border border-[#D4D4D4] text-[#333333] hover:border-[#E97D15]'
                  }`}
                >
                  Companion App (After Publish)
                </button>
              </div>
            </div>
            <input
              type="url"
              value={adminPanelUrl}
              onChange={(e) => setAdminPanelUrl(e.target.value)}
              placeholder="https://www.blogger.com/"
              className="w-full px-3 py-2 rounded-md border border-[#D4D4D4] bg-white text-xs font-mono text-[#222222] focus:outline-none focus:border-[#E97D15]"
            />
            {adminPanelUrl.includes('ais-pre-') && (
              <p className="text-xs font-medium text-[#CF6A09]">
                Note: The `ais-pre-` link returns 404 until you click Publish in AI Studio. Keep
                &quot;https://www.blogger.com/&quot; selected until after publishing.
              </p>
            )}
          </div>
          <div>
            <div className="flex items-center gap-2 text-xs text-[#5C5C5C] mb-2">
              <FileCode2 className="w-4 h-4" />
              <span>Live XML Theme Preview (generated from your saved Admin SEO &amp; Brand settings)</span>
            </div>
            <pre className="font-mono text-xs bg-[#1E242B] text-[#E6ECEF] rounded-lg p-4 overflow-x-auto max-h-[380px] leading-relaxed">
              {xmlSource}
            </pre>
          </div>
        </div>
      </section>

      {/* Setup & Documentation Guides */}
      <section id="setup-guides" className="bg-white border border-[#E5E5E5] rounded-xl overflow-hidden scroll-mt-20">
        <div className="px-6 py-5 border-b border-[#E5E5E5]">
          <p className="text-xs font-semibold text-[#CF6A09] tracking-wide mb-1">
            Deliverables 2–7 · Setup & Integration Documentation
          </p>
          <h2 className="font-display text-2xl font-bold text-[#222222]">
            Installation, Security & Affiliate Guides
          </h2>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12">
          <div className="lg:col-span-4 border-b lg:border-b-0 lg:border-r border-[#E5E5E5] divide-y divide-[#E5E5E5]">
            {SETUP_GUIDES.map((guide, idx) => (
              <button
                key={guide.id}
                type="button"
                onClick={() => setActiveGuideId(guide.id)}
                className={`w-full text-left p-5 transition-colors cursor-pointer ${
                  activeGuideId === guide.id
                    ? 'bg-[#FFF3E6] text-[#222222]'
                    : 'bg-white text-[#444444] hover:bg-[#F4F4F4]'
                }`}
              >
                <p className="text-xs font-medium text-[#CF6A09] mb-1">
                  0{idx + 1}. Guide
                </p>
                <p className="text-sm font-semibold text-[#222222]">{guide.title}</p>
                <p className="text-xs text-[#5C5C5C] mt-1">{guide.summary}</p>
              </button>
            ))}
          </div>

          <div className="lg:col-span-8 p-6 sm:p-8 flex flex-col">
            <div className="flex flex-wrap items-center justify-between gap-3 pb-4 mb-5 border-b border-[#E5E5E5]">
              <h3 className="font-display text-xl font-bold text-[#222222]">
                {activeGuide.title}
              </h3>
              <button
                type="button"
                onClick={() =>
                  triggerFileDownload(
                    activeGuide.filename,
                    activeGuide.markdown,
                    'text/markdown;charset=utf-8'
                  )
                }
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-[#D4D4D4] text-xs font-semibold text-[#222222] hover:border-[#C6AC66] transition-colors cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                Download .md
              </button>
            </div>
            <pre className="font-sans text-sm text-[#353C37] whitespace-pre-wrap leading-relaxed">
              {activeGuide.markdown}
            </pre>
          </div>
        </div>
      </section>
    </div>
  );
}
