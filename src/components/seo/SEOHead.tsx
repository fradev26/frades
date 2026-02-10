import { useEffect } from "react";
import { useTranslation } from "react-i18next";
import { getBreadcrumbSchema } from "@/lib/structuredData";

const BASE_URL = "https://frades.lovable.app";
const SUPPORTED_LANGS = ["nl", "en", "fr", "de"];
const TOURIST_LANGS = ["ja", "zh", "ar", "ko", "pt", "es", "it", "ru"];
const DEFAULT_OG_IMAGE = `${BASE_URL}/frades-og.png`;

interface SEOHeadProps {
  title: string;
  description: string;
  path?: string;
  structuredData?: Record<string, unknown> | Record<string, unknown>[];
}

const SEOHead = ({ title, description, path = "/", structuredData }: SEOHeadProps) => {
  const { i18n } = useTranslation();
  const canonicalUrl = `${BASE_URL}${path}`;

  useEffect(() => {
    // Title
    document.title = title;

    // Helper to set/create meta tags
    const setMeta = (attr: string, key: string, content: string) => {
      let el = document.querySelector(`meta[${attr}="${key}"]`) as HTMLMetaElement | null;
      if (!el) {
        el = document.createElement("meta");
        el.setAttribute(attr, key);
        document.head.appendChild(el);
      }
      el.setAttribute("content", content);
    };

    // Helper to set/create link tags
    const setLink = (rel: string, key: string, href: string, extraAttrs?: Record<string, string>) => {
      const selector = extraAttrs
        ? `link[rel="${rel}"][${Object.entries(extraAttrs).map(([k, v]) => `${k}="${v}"`).join("][")}]`
        : `link[rel="${rel}"]`;
      let el = document.querySelector(selector) as HTMLLinkElement | null;
      if (!el) {
        el = document.createElement("link");
        el.setAttribute("rel", rel);
        if (extraAttrs) Object.entries(extraAttrs).forEach(([k, v]) => el!.setAttribute(k, v));
        document.head.appendChild(el);
      }
      el.setAttribute("href", href);
    };

    // Meta description
    setMeta("name", "description", description);

    // Open Graph
    setMeta("property", "og:title", title);
    setMeta("property", "og:description", description);
    setMeta("property", "og:url", canonicalUrl);
    setMeta("property", "og:image", DEFAULT_OG_IMAGE);
    setMeta("property", "og:type", "website");
    setMeta("property", "og:site_name", "FRADES");

    // Twitter
    setMeta("name", "twitter:title", title);
    setMeta("name", "twitter:description", description);
    setMeta("name", "twitter:image", DEFAULT_OG_IMAGE);

    // Canonical
    setLink("canonical", "", canonicalUrl);

    // Hreflang tags
    // Remove old hreflang links
    document.querySelectorAll('link[rel="alternate"][hreflang]').forEach((el) => el.remove());

    SUPPORTED_LANGS.forEach((lang) => {
      const link = document.createElement("link");
      link.setAttribute("rel", "alternate");
      link.setAttribute("hreflang", lang);
      link.setAttribute("href", `${BASE_URL}${path}?lang=${lang}`);
      document.head.appendChild(link);
    });

    // Tourist market hreflang tags (fallback to English)
    TOURIST_LANGS.forEach((langCode) => {
      const link = document.createElement("link");
      link.setAttribute("rel", "alternate");
      link.setAttribute("hreflang", langCode);
      link.setAttribute("href", `${BASE_URL}${path}?lang=en`);
      document.head.appendChild(link);
    });

    // x-default
    const xDefault = document.createElement("link");
    xDefault.setAttribute("rel", "alternate");
    xDefault.setAttribute("hreflang", "x-default");
    xDefault.setAttribute("href", `${BASE_URL}${path}`);
    document.head.appendChild(xDefault);

    // Structured Data (page-specific + breadcrumb)
    document.querySelectorAll('script[data-seo-ld]').forEach((el) => el.remove());

    const breadcrumbData = getBreadcrumbSchema(path, i18n.language);
    const pageSchemas = structuredData
      ? Array.isArray(structuredData) ? structuredData : [structuredData]
      : [];
    const allSchemas = [...pageSchemas, breadcrumbData];

    allSchemas.forEach((schema, index) => {
      const script = document.createElement("script");
      script.setAttribute("type", "application/ld+json");
      script.setAttribute("data-seo-ld", `true-${index}`);
      script.textContent = JSON.stringify(schema);
      document.head.appendChild(script);
    });

    return () => {
      // Cleanup structured data on unmount
      document.querySelectorAll('script[data-seo-ld]').forEach((el) => el.remove());
      // Cleanup hreflang
      document.querySelectorAll('link[rel="alternate"][hreflang]').forEach((el) => el.remove());
    };
  }, [title, description, canonicalUrl, structuredData, i18n.language, path]);

  return null;
};

export default SEOHead;
