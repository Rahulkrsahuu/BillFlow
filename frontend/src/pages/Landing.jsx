import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import {
  ScanBarcode,
  ArrowRight,
  Receipt,
  Package,
  Users,
  BarChart3,
  Smartphone,
  CheckCircle2,
  Wallet,
  LayoutDashboard,
  ArrowUpRight,
  Menu,
  X,
  ChevronRight,
} from "lucide-react";
import Preferences from "../components/Preferences";
import LanguageSelect from "../components/LanguageSelect";
import { languageList, normalizeLanguage } from "../i18n/languages.mjs";
import "../landing-mobile.css";
const features = [ScanBarcode, Receipt, Package, Users, BarChart3, Smartphone];
export default function Landing({ user, store }) {
  const { t, i18n } = useTranslation();
  const dest = user ? (store ? "/dashboard" : "/onboarding") : "/register";
  const action = t(user ? "landOpen" : "landStart");
  const [menuOpen, setMenuOpen] = useState(false);
  const headerRef = useRef(null),
    menuButtonRef = useRef(null);
  const closeMenu = () => setMenuOpen(false);
  useEffect(() => {
    if (!menuOpen) return;
    const onKey = (e) => {
      if (e.key === "Escape") {
        setMenuOpen(false);
        menuButtonRef.current?.focus();
      }
    };
    const onOutside = (e) => {
      if (!headerRef.current?.contains(e.target)) setMenuOpen(false);
    };
    const desktop = window.matchMedia("(min-width: 961px)");
    const onResize = (e) => {
      if (e.matches) setMenuOpen(false);
    };
    document.addEventListener("keydown", onKey);
    document.addEventListener("pointerdown", onOutside);
    desktop.addEventListener("change", onResize);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("pointerdown", onOutside);
      desktop.removeEventListener("change", onResize);
    };
  }, [menuOpen]);
  const language = normalizeLanguage(i18n.language);
  const labels = [
    "landHome",
    "landOpenMenu",
    "landCloseMenu",
    "landPreferences",
    "landNavigation",
  ].map((k) => t(k));
  const brand = (
    <>
      <span className="land-mark">
        <ScanBarcode size={23} />
      </span>
      <strong>
        billflow<span>.</span>
      </strong>
    </>
  );
  return (
    <div className="bf-landing" id="land-top">
      <header ref={headerRef} className="land-header land-header-responsive">
        <div className="land-nav land-wrap">
          <Link
            to="/"
            className="land-brand"
            aria-label="BillFlow"
            onClick={closeMenu}
          >
            {brand}
          </Link>
          <nav className="land-desktop-links" aria-label={labels[4]}>
            <a href="#features">{t("landFeatures")}</a>
            <a href="#workflow">{t("landWorkflow")}</a>
          </nav>
          <div className="land-nav-actions land-desktop-actions">
            <LanguageSelect compact />
            {!user && (
              <Link className="land-signin" to="/login">
                {t("landSignIn")}
              </Link>
            )}
            <Link className="land-button" to={dest}>
              {action}
              <ArrowRight size={16} />
            </Link>
          </div>
          <button
            ref={menuButtonRef}
            type="button"
            className="land-menu-toggle"
            aria-label={menuOpen ? labels[2] : labels[1]}
            aria-controls="land-mobile-menu"
            aria-expanded={menuOpen}
            onClick={() => setMenuOpen((v) => !v)}
          >
            {menuOpen ? <X size={23} /> : <Menu size={23} />}
          </button>
        </div>
        <div
          className="land-mobile-menu land-wrap"
          id="land-mobile-menu"
          hidden={!menuOpen}
        >
          <nav aria-label={labels[4]} className="land-mobile-links">
            <a href="#land-top" onClick={closeMenu}>
              {labels[0]}
              <ChevronRight size={17} />
            </a>
            <a href="#features" onClick={closeMenu}>
              {t("landFeatures")}
              <ChevronRight size={17} />
            </a>
            <a href="#workflow" onClick={closeMenu}>
              {t("landWorkflow")}
              <ChevronRight size={17} />
            </a>
            <a href="#languages" onClick={closeMenu}>
              {t("landLanguageTitle")}
              <ChevronRight size={17} />
            </a>
          </nav>
          <div className="land-mobile-preferences">
            <span className="land-menu-label">{labels[3]}</span>
            <div className="land-pref-controls">
              <Preferences />
            </div>
          </div>
          <div className="land-mobile-actions">
            {!user && (
              <Link className="land-secondary" to="/login" onClick={closeMenu}>
                {t("landSignIn")}
              </Link>
            )}
            <Link className="land-button" to={dest} onClick={closeMenu}>
              {action}
              <ArrowRight size={17} />
            </Link>
          </div>
        </div>
      </header>
      <main>
        <section className="land-hero land-wrap">
          <div className="land-copy">
            <span className="land-kicker">
              <span />
              {t("landKicker")}
            </span>
            <h1>
              {t("landTitle")}
              <br />
              <em>{t("landTitle2")}</em>
            </h1>
            <p>{t("landIntro")}</p>
            <div className="land-actions">
              <Link className="land-button land-primary" to={dest}>
                {action}
                <ArrowRight size={19} />
              </Link>
              <a className="land-secondary" href="#features">
                {t("landSee")}
                <ArrowUpRight size={17} />
              </a>
            </div>
            <div className="land-traits">
              {[t("landGst"), t("landDevices"), t("languageClaim")].map((x) => (
                <span key={x}>
                  <CheckCircle2 size={15} />
                  {x}
                </span>
              ))}
            </div>
          </div>
          <div className="land-visual">
            <div className="land-window" aria-label={t("landDemo")}>
              <div className="land-window-top">
                <span />
                <span />
                <span />
                <small>BillFlow / Point of sale</small>
              </div>
              <div className="land-window-main">
                <aside>
                  <div className="land-mini-logo">
                    <ScanBarcode size={17} /> billflow.
                  </div>
                  {[LayoutDashboard, Receipt, Package, Users, BarChart3].map(
                    (Icon, i) => (
                      <div key={i} className={i === 1 ? "selected" : ""}>
                        <Icon size={16} />
                        <span>
                          {
                            [
                              "Overview",
                              "Billing",
                              "Products",
                              "Customers",
                              "Reports",
                            ][i]
                          }
                        </span>
                      </div>
                    ),
                  )}
                </aside>
                <div className="land-mock-content">
                  <div className="land-mock-head">
                    <div>
                      <small>YOUR STORE</small>
                      <h3>Point of sale</h3>
                    </div>
                    <span>
                      <span /> Connected
                    </span>
                  </div>
                  <div className="land-mock-stats">
                    <div>
                      <small>Cart items</small>
                      <b>3</b>
                    </div>
                    <div>
                      <small>Amount due</small>
                      <b>₹530.00</b>
                    </div>
                  </div>
                  <div className="land-mock-cart">
                    <div>
                      <b>Current cart</b>
                      <ScanBarcode size={16} />
                    </div>
                    {[
                      ["Rice", "1 kg", "₹80.00"],
                      ["Coffee", "1 pc", "₹250.00"],
                      ["Soap", "2 pcs", "₹200.00"],
                    ].map(([name, q, price]) => (
                      <div className="land-mock-line" key={name}>
                        <span className="land-mock-item">
                          <Package size={15} />
                        </span>
                        <span>
                          <b>{name}</b>
                          <small>{q}</small>
                        </span>
                        <strong>{price}</strong>
                      </div>
                    ))}
                    <div className="land-mock-total">
                      Total <b>₹530.00</b>
                    </div>
                    <span className="land-mock-pay">
                      <Wallet size={15} /> Complete sale
                    </span>
                  </div>
                </div>
              </div>
            </div>
            <div className="land-phone">
              <span className="land-phone-notch" />
              <div>
                <ScanBarcode size={18} />
                <b>Scan for billing</b>
              </div>
              <div className="land-scan-frame">
                <span />
                <span />
                <span />
                <span />
                <div className="land-barcode" />
              </div>
              <small>
                <CheckCircle2 size={13} /> Product added
              </small>
            </div>
            <span className="land-demo-note">{t("landDemo")}</span>
          </div>
        </section>
        <section id="features" className="land-features land-wrap">
          <span className="land-section-label">01 / {t("landFeatures")}</span>
          <h2>{t("landEverything")}</h2>
          <p>{t("landFeatureIntro")}</p>
          <div className="land-feature-grid">
            {features.map((Icon, i) => (
              <article key={i}>
                <span className="land-feature-icon">
                  <Icon size={25} />
                </span>
                <h3>{t("landF" + (i + 1))}</h3>
                <p>{t("landD" + (i + 1))}</p>
              </article>
            ))}
          </div>
        </section>
        <section id="workflow" className="land-workflow land-wrap">
          <div>
            <span className="land-section-label">02 / {t("landWorkflow")}</span>
            <h2>{t("landStepTitle")}</h2>
            <p>{t("landOnline")}</p>
          </div>
          <ol>
            {[1, 2, 3, 4].map((n) => (
              <li key={n}>
                <span>0{n}</span>
                <b>{t("landS" + n)}</b>
                <CheckCircle2 size={20} />
              </li>
            ))}
          </ol>
        </section>
        <section id="languages" className="land-language-list land-wrap">
          <h2>{t("landLanguageTitle")}</h2>
          <p>{t("languageClaim")}</p>
          <p className="bf-language-notice">{t("languageNotice")}</p>
          <div className="land-language-grid">
            {languageList.map((x) => (
              <button
                type="button"
                key={x.code}
                lang={x.code}
                dir="auto"
                aria-pressed={language === x.code}
                onClick={() => void i18n.changeLanguage(x.code)}
              >
                {x.native}
                <small lang="en">
                  {x.name}
                  {x.coverage === "fallback"
                    ? " · English fallback"
                    : x.coverage === "preview"
                      ? " · Preview"
                      : x.coverage === "core"
                        ? " · Partial"
                        : ""}
                </small>
              </button>
            ))}
          </div>
        </section>
        <section className="land-wrap">
          <div className="land-cta">
            <div>
              <ScanBarcode size={35} />
              <h2>{t("landCTA")}</h2>
            </div>
            <Link className="land-button" to={dest}>
              {action}
              <ArrowRight size={18} />
            </Link>
          </div>
        </section>
      </main>
      <footer className="land-footer land-wrap">
        <Link className="land-brand" to="/">
          {brand}
        </Link>
        <span>{t("landFooter")}</span>
        <Link to={user ? dest : "/login"}>
          {user ? t("landOpen") : t("landSignIn")} <ArrowUpRight size={14} />
        </Link>
      </footer>
    </div>
  );
}
