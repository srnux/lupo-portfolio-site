import { useCallback, useEffect, useRef, useState, type RefObject } from "react";
import { COPY, SITE, WORKS, type Lang, type Work } from "./content";
import { DustCanvas } from "./components/DustCanvas";
import { Gallery } from "./components/Gallery";
import { Header } from "./components/Header";
import { Lightbox } from "./components/Lightbox";
import { useHideOnScroll } from "./hooks/useHideOnScroll";
import { readWorkParam, withWorkParam } from "./share";

type LightboxState = { works: Work[]; index: number } | null;

/** Opens the lightbox straight away when the page was loaded with a known ?work=<slug>. */
function lightboxFromUrl(): LightboxState {
  const slug = readWorkParam(window.location.search);
  const index = slug ? WORKS.findIndex((w) => w.slug === slug) : -1;
  return index >= 0 ? { works: WORKS, index } : null;
}

export default function App() {
  const [lang, setLang] = useState<Lang>("en");
  const [menuOpen, setMenuOpen] = useState(false);
  const [contactOpen, setContactOpen] = useState(false);
  const [videoFailed, setVideoFailed] = useState(false);
  const [lightbox, setLightbox] = useState<LightboxState>(lightboxFromUrl);

  const scroller = useRef<HTMLDivElement>(null);
  const s1 = useRef<HTMLElement>(null);
  const s2 = useRef<HTMLElement>(null);
  const s4 = useRef<HTMLElement>(null);
  const aboutCopy = useRef<HTMLDivElement>(null);

  const t = COPY[lang];
  const barHidden = useHideOnScroll(scroller, () => setMenuOpen(false));

  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);

  // The portrait matches the height of the about text; CSS can't express that
  // because the text's height depends on the width the portrait leaves it.
  useEffect(() => {
    const copy = aboutCopy.current;
    const body = copy?.parentElement;
    if (!copy || !body) return;
    let frame = 0;
    const observer = new ResizeObserver(() => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        body.style.setProperty("--about-copy-h", `${copy.offsetHeight}px`);
      });
    });
    observer.observe(copy);
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
    };
  }, []);

  const goTo = (ref: RefObject<HTMLElement | null>) => {
    const el = scroller.current;
    const target = ref.current;
    if (el && target) el.scrollTo({ top: target.offsetTop, behavior: "smooth" });
    setMenuOpen(false);
  };

  // Keep ?work= in step with the open work, so the address bar always links to it.
  const openSlug = lightbox ? lightbox.works[lightbox.index]?.slug ?? null : null;
  useEffect(() => {
    const next = withWorkParam(window.location.href, openSlug);
    const current = window.location.pathname + window.location.search + window.location.hash;
    if (next !== current) window.history.replaceState(window.history.state, "", next);
  }, [openSlug]);

  const closeLightbox = useCallback(() => setLightbox(null), []);
  const setLightboxIndex = useCallback(
    (index: number) => setLightbox((lb) => (lb ? { ...lb, index } : lb)),
    [],
  );

  return (
    <div ref={scroller} className="scroller">
      <div className="grain" aria-hidden="true" />

      <Header
        t={t}
        lang={lang}
        hidden={barHidden}
        menuOpen={menuOpen}
        onLang={setLang}
        onToggleMenu={() => setMenuOpen((o) => !o)}
        onHome={() => goTo(s1)}
        onGallery={() => goTo(s2)}
        onAbout={() => goTo(s4)}
      />

      <main>
        <section ref={s1} className="section hero" aria-label="Lupo">
          {!videoFailed && (
            <video
              className="hero__layer hero__video"
              src={SITE.heroVideo}
              poster={SITE.heroPoster}
              autoPlay
              muted
              loop
              playsInline
              aria-hidden="true"
              onError={() => setVideoFailed(true)}
            />
          )}
          <div className="hero__shade" />
          <DustCanvas className="hero__layer hero__dust" />
          <div className="hero__text">
            <p className="hero__label">{t.heroLabel}</p>
            <h1 className="hero__title">
              {t.heroTitle.split("\n").map((line, i) => (
                <span key={line}>
                  {i > 0 && <br />}
                  {line}
                </span>
              ))}
            </h1>
            <p className="hero__intro">{t.heroIntro}</p>
          </div>
        </section>

        <section ref={s2} className="section gallery" aria-label={t.navGallery}>
          <Gallery works={WORKS} onOpen={(works, index) => setLightbox({ works, index })} />
        </section>

        <section ref={s4} className="section about" aria-labelledby="about-title">
          <div className="about__body">
            <div ref={aboutCopy} className="about__copy">
              <h2 id="about-title" className="about__label">
                {t.aboutTitle}
              </h2>
              <p className="about__lead">{t.aboutLead}</p>
              <div className="about__text">
                {t.aboutBody.split("\n\n").map((para) => (
                  <p key={para}>{para}</p>
                ))}
              </div>
            </div>
            <img className="about__portrait" src={SITE.profileImage} alt="Portrait of Lupo" loading="lazy" />
          </div>

          <footer className="footer">
            <a className="footer__download" href={SITE.portfolioFile} download>
              {t.download}
            </a>
            <button type="button" className="logo" onClick={() => goTo(s1)} title={t.backToStart}>
              <span className="logo__dot" aria-hidden="true" />Lupo<span className="logo__dot" aria-hidden="true" />
            </button>
            <div className="footer__contact">
              {contactOpen && <a href={`mailto:${SITE.email}`}>{SITE.email}</a>}
              <button type="button" onClick={() => setContactOpen((o) => !o)} aria-expanded={contactOpen}>
                {t.contact}
              </button>
            </div>
            <p className="footer__legal">
              © {new Date().getFullYear()} {SITE.author}. {t.rights} {t.legal}
            </p>
          </footer>
        </section>
      </main>

      {lightbox && (
        <Lightbox
          works={lightbox.works}
          index={lightbox.index}
          closeLabel={t.close}
          keysHint={t.keysHint}
          shareLabel={t.share}
          copiedLabel={t.linkCopied}
          copyLabel={t.copyLink}
          author={SITE.author}
          onClose={closeLightbox}
          onIndex={setLightboxIndex}
        />
      )}
    </div>
  );
}
