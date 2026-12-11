import Link from "next/link";
import NextImage from "next/image";
import { DeviceDate } from "@/components/DeviceDate";
import {
  ArrowDown,
  ArrowRight,
  Camera,
  ChevronRight,
  Download,
  Plane,
  ScanFace,
  Sparkles,
} from "lucide-react";

const steps = [
  { number: "01", title: "Find your light", copy: "Allow camera access and get comfortable in the frame." },
  { number: "02", title: "Make it yours", copy: "Choose a film-inspired look and a frame to match your mood." },
  { number: "03", title: "Keep the moment", copy: "Capture your set, then download your finished strip." },
];

export default function Home() {
  return (
    <main className="landing">
      <header className="site-header">
        <Link className="brand-lockup" href="/" aria-label="Cekrekin Photobooth by Hilmy">
          <NextImage className="brand-logo" src="/cekrekin-logo.png" alt="Cekrekin Photobooth by Hilmy" width={52} height={52} priority />
          <span className="brand-name">Cekrekin Photobooth<small>by Hilmy</small></span>
        </Link>
        <nav className="main-nav" aria-label="Main navigation">
          <a href="#how-it-works">The experience</a>
          <a href="#frames">Frames</a>
          <Link className="nav-cta" href="/studio">Open studio <ArrowRight size={15} /></Link>
        </nav>
        <span className="event-note">Cekrekin Make moment everywhere</span>
      </header>

      <section className="hero-section">
        <div className="hero-copy">
          <p className="eyebrow"><span /> AN OPEN-AIR PHOTO STUDIO <span>TODAY · <DeviceDate format="short" /></span></p>
          <h1>Capture your<br /><em>moment.</em></h1>
          <p className="hero-description">
            A little flash, a little nostalgia. Create your own vintage photobooth
            memories, right here in your browser.
          </p>
          <div className="hero-actions">
            <Link href="/studio" className="button-primary">START PHOTOBOOTH <ArrowRight size={17} /></Link>
            <a href="#how-it-works" className="text-link">How it works <ArrowDown size={15} /></a>
          </div>
          <div className="hero-meta">
            <div className="avatar-stack" aria-hidden="true"><i>01</i><i>02</i><i>03</i></div>
            <p><strong>A moment, made yours.</strong><br />No account. No uploads. Just you.</p>
          </div>
        </div>

        <div className="hero-art" aria-label="Illustrated preview of a photobooth print">
          <div className="sky-label"><Sparkles size={14} /> YOUR MOMENT, IN PRINT</div>
          <div className="orbit orbit-one" /><div className="orbit orbit-two" />
          <div className="print-card">
            <div className="print-topline"><span>CEKREKIN</span><span>NO. 026</span></div>
            <div className="print-window print-window-one"><span className="sun-disc" /><span className="hill hill-back" /><span className="hill hill-front" /></div>
            <div className="print-window print-window-two"><span className="sun-disc" /><span className="hill hill-back" /><span className="hill hill-front" /></div>
            <div className="print-window print-window-three"><span className="sun-disc" /><span className="hill hill-back" /><span className="hill hill-front" /></div>
            <div className="print-footer"><span>CEKREKIN MAKE MOMENT EVERYWHERE</span><span><DeviceDate format="short" /></span></div>
          </div>
          <div className="floating-stamp"><ScanFace size={18} /><span>MADE<br />OF MOMENTS</span></div>
          <div className="art-caption"><span>FIG. 01</span> A keepsake from the in-between.</div>
        </div>
      </section>

      <section className="ticker" aria-label="Photobooth features">
        <div>THOUGHTFULLY MADE FOR YOU <span><Sparkles size={12} /></span> YOUR CAMERA, YOUR RULES <span><Sparkles size={12} /></span> A LITTLE BIT ANALOG <span><Sparkles size={12} /></span> THOUGHTFULLY MADE FOR YOU <span><Sparkles size={12} /></span></div>
      </section>

      <section id="how-it-works" className="steps-section">
        <div className="section-heading">
          <div><p className="eyebrow">A SIMPLE LITTLE RITUAL</p><h2>Three steps.<br /><em>One good memory.</em></h2></div>
          <p className="section-aside">All the charm of a photo strip, with nothing to install. Your photos stay in your browser until you choose to save them.</p>
        </div>
        <div className="steps-grid">{steps.map((step) => <article key={step.number} className="step-card"><span className="step-number">{step.number}</span><div><h3>{step.title}</h3><p>{step.copy}</p></div><ChevronRight size={18} /></article>)}</div>
      </section>

      <section className="frames-teaser" id="frames">
        <div className="frame-teaser-copy"><p className="eyebrow">PRINT YOUR PERSONALITY</p><h2>Made for the<br /><em>little details.</em></h2><p>From deep burgundy borders to a boarding pass for somewhere lovely, choose a frame that feels like you.</p><Link href="/studio" className="text-link">Explore the studio <ArrowRight size={15} /></Link></div>
        <div className="mini-frames" aria-hidden="true"><div className="mini-frame mini-frame-burgundy"><span>CEKREKIN</span><i /><i /><i /><small>MAKE MOMENT EVERYWHERE</small></div><div className="mini-frame mini-frame-ticket"><b>CEKREKIN <Plane size={9} /> USA&nbsp; CN</b><i /><i /><i /><small>DESTINATION · YOURS</small></div></div>
      </section>

      <footer className="site-footer">
        <Link className="brand-lockup" href="/" aria-label="Cekrekin Photobooth by Hilmy"><NextImage className="brand-logo" src="/cekrekin-logo.png" alt="Cekrekin Photobooth by Hilmy" width={52} height={52} /><span className="brand-name">Cekrekin Photobooth<small>by Hilmy</small></span></Link>
        <span>Cekrekin Make moment everywhere</span>
        <Link href="/studio" className="footer-link"><Camera size={15} /> Enter studio <Download size={14} /></Link>
      </footer>
    </main>
  );
}
