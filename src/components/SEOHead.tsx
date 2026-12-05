import React, { useEffect, useState } from 'react';
import { SEOMetadata } from '../utils/seoData';
import { Share2, Check, ExternalLink, ShieldCheck } from 'lucide-react';

interface SEOHeadProps {
  seo: SEOMetadata;
  showShareBadge?: boolean;
}

export const SEOHead: React.FC<SEOHeadProps> = ({ seo, showShareBadge = false }) => {
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    // 1. Update Document Title
    if (seo.title) {
      document.title = seo.title;
    }

    // Helper to safely set or create standard meta tags
    const setMetaTag = (attribute: 'name' | 'property', attrValue: string, content: string) => {
      if (!content) return;
      let el = document.querySelector(`meta[${attribute}="${attrValue}"]`) as HTMLMetaElement;
      if (!el) {
        el = document.createElement('meta');
        el.setAttribute(attribute, attrValue);
        document.head.appendChild(el);
      }
      el.setAttribute('content', content);
    };

    // 2. Standard Meta Tags
    setMetaTag('name', 'description', seo.description);
    setMetaTag('name', 'keywords', seo.keywords);
    setMetaTag('name', 'robots', seo.robots || 'index, follow');
    setMetaTag('name', 'author', 'PureSleep Pharma UK Pharmacy');
    setMetaTag('name', 'geo.region', 'GB');
    setMetaTag('name', 'geo.placename', 'London, United Kingdom');
    setMetaTag('name', 'geo.position', '51.5133;-0.1384');
    setMetaTag('name', 'ICBM', '51.5133, -0.1384');

    // 3. Open Graph Tags
    setMetaTag('property', 'og:title', seo.ogTitle || seo.title);
    setMetaTag('property', 'og:description', seo.ogDescription || seo.description);
    setMetaTag('property', 'og:type', seo.ogType || 'website');
    setMetaTag('property', 'og:url', seo.canonicalUrl);
    setMetaTag('property', 'og:image', seo.ogImage);
    setMetaTag('property', 'og:site_name', 'PureSleep Pharma');
    setMetaTag('property', 'og:locale', 'en_GB');

    // 4. Twitter Card Tags
    setMetaTag('name', 'twitter:card', seo.twitterCard || 'summary_large_image');
    setMetaTag('name', 'twitter:title', seo.ogTitle || seo.title);
    setMetaTag('name', 'twitter:description', seo.ogDescription || seo.description);
    setMetaTag('name', 'twitter:image', seo.ogImage);
    setMetaTag('name', 'twitter:site', '@PureSleepPharma');

    // 5. Canonical Link
    let canonicalLink = document.querySelector('link[rel="canonical"]') as HTMLLinkElement;
    if (!canonicalLink) {
      canonicalLink = document.createElement('link');
      canonicalLink.setAttribute('rel', 'canonical');
      document.head.appendChild(canonicalLink);
    }
    canonicalLink.setAttribute('href', seo.canonicalUrl);

    // 6. Structured Data (JSON-LD)
    if (seo.jsonLd && seo.jsonLd.length > 0) {
      let scriptTag = document.getElementById('seo-schema-jsonld') as HTMLScriptElement;
      if (!scriptTag) {
        scriptTag = document.createElement('script');
        scriptTag.id = 'seo-schema-jsonld';
        scriptTag.type = 'application/ld+json';
        document.head.appendChild(scriptTag);
      }
      scriptTag.text = JSON.stringify(
        seo.jsonLd.length === 1 ? seo.jsonLd[0] : { '@context': 'https://schema.org', '@graph': seo.jsonLd }
      );
    }
  }, [seo]);

  const handleCopyLink = () => {
    try {
      navigator.clipboard.writeText(seo.canonicalUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2200);
    } catch (e) {
      console.error('Failed to copy link', e);
    }
  };

  if (!showShareBadge && (!seo.breadcrumb || seo.breadcrumb.length <= 1)) {
    return null;
  }

  return (
    <div className="bg-[#0e1626] border-b border-slate-800/80 py-1.5 px-3 sm:px-4 text-xs">
      <div className="max-w-7xl mx-auto flex items-center justify-between gap-2">
        {/* Breadcrumb List for Visual and Semantic Crawling */}
        {seo.breadcrumb && seo.breadcrumb.length > 0 && (
          <nav aria-label="Breadcrumb" className="flex items-center space-x-1.5 text-slate-400 overflow-x-auto scrollbar-none py-0.5 min-w-0">
            {seo.breadcrumb.map((crumb, idx) => {
              const isLast = idx === seo.breadcrumb!.length - 1;
              return (
                <React.Fragment key={crumb.url + idx}>
                  {idx > 0 && <span className="text-slate-600 shrink-0">/</span>}
                  {isLast ? (
                    <span className="text-slate-200 font-semibold truncate max-w-[180px] sm:max-w-[280px]" aria-current="page">
                      {crumb.name}
                    </span>
                  ) : (
                    <a
                      href={crumb.url}
                      className="hover:text-[#60A5FA] transition-colors whitespace-nowrap shrink-0"
                    >
                      {crumb.name}
                    </a>
                  )}
                </React.Fragment>
              );
            })}
          </nav>
        )}

        {/* Share & Verified Permlink Action */}
        <div className="flex items-center gap-2.5 shrink-0">
          <span className="hidden md:flex items-center gap-1 text-[11px] text-[#60A5FA] font-medium whitespace-nowrap">
            <ShieldCheck className="w-3.5 h-3.5 text-[#16A34A]" />
            <span>GPhC Verified UK Link</span>
          </span>

          <button
            onClick={handleCopyLink}
            className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#172339] hover:bg-slate-800 text-slate-200 hover:text-white border border-slate-700/80 transition-all text-[11px] cursor-pointer whitespace-nowrap"
            title="Copy permanent shareable link"
          >
            {copied ? (
              <>
                <Check className="w-3 h-3 text-[#16A34A]" />
                <span>Copied</span>
              </>
            ) : (
              <>
                <Share2 className="w-3 h-3 text-[#60A5FA]" />
                <span className="hidden xs:inline sm:inline">Share</span>
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
};
