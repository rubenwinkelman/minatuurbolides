// Scroll-animatie: elementen met data-reveal komen rustig binnen zodra ze in beeld scrollen.
// De klasse html.reveal-ready wordt in de <head> gezet (zie Base.astro); zonder die klasse doet dit niets.
const root = document.documentElement;
(window as unknown as { mbReveal?: boolean }).mbReveal = true;

if (root.classList.contains("reveal-ready")) {
  const STAGGER = 80; // ms tussen elementen die tegelijk in beeld komen
  const MAX_STEPS = 5;
  let pending = [...document.querySelectorAll<HTMLElement>("[data-reveal]")];

  const reveal = (el: HTMLElement, step: number) => {
    el.style.setProperty("--d", `${step * STAGGER}ms`);
    el.classList.add("in");
    // na de animatie: vertraging weg, zodat hover-effecten direct reageren
    window.setTimeout(() => el.classList.add("settled"), 1400 + step * STAGGER);
  };

  // Alles wat in beeld is of er al voorbij is, wordt zichtbaar. Zo blijft er ook niets onzichtbaar
  // als iemand in één keer naar beneden springt (End-toets, ankerlink, terug-knop).
  const sweep = () => {
    const limit = window.innerHeight * 0.92;
    const due: HTMLElement[] = [];
    pending = pending.filter((el) => {
      if (el.hidden) return true; // weggefilterd: later
      const r = el.getBoundingClientRect();
      if (r.top < limit) {
        due.push(el);
        return false;
      }
      return true;
    });
    due
      .sort((a, b) => {
        const ra = a.getBoundingClientRect();
        const rb = b.getBoundingClientRect();
        return ra.top - rb.top || ra.left - rb.left;
      })
      .forEach((el, i) => {
        const above = el.getBoundingClientRect().bottom < 0;
        reveal(el, above ? 0 : Math.min(i, MAX_STEPS));
      });
    if (!pending.length) {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      document.removeEventListener("click", onClick);
    }
  };

  let queued = false;
  const onScroll = () => {
    if (queued) return;
    queued = true;
    window.setTimeout(() => {
      queued = false;
      sweep();
    }, 60);
  };
  // na een klik op een schaalfilter kunnen nieuwe kaarten in beeld komen
  const onClick = () => window.setTimeout(sweep, 0);

  window.addEventListener("scroll", onScroll, { passive: true });
  window.addEventListener("resize", onScroll, { passive: true });
  document.addEventListener("click", onClick);
  sweep();
}
