const gallery = document.querySelector(".gallery");
if (gallery) {
  const slides = gallery.querySelector(".slides");
  const button = gallery.querySelector(".playback");
  const byline = gallery.querySelector(".byline");
  const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
  let paused = reducedMotion.matches;
  let timer;
  let animation;

  const advance = () => {
    animation = slides.animate(
      [{ transform: "translateX(0)" }, { transform: "translateX(-100%)" }],
      { duration: 850, easing: "cubic-bezier(0.65, 0, 0.25, 1)" },
    );
    animation.onfinish = () => {
      const previous = slides.firstElementChild;
      previous.setAttribute("aria-hidden", "true");
      slides.append(previous);
      const current = slides.firstElementChild;
      current.removeAttribute("aria-hidden");
      byline.textContent = current.dataset.credit;
      animation = null;
      schedule();
    };
  };

  const schedule = () => {
    clearTimeout(timer);
    if (!paused && !document.hidden && !animation) {
      timer = setTimeout(advance, 5000);
    }
  };

  const setPaused = (value) => {
    paused = value;
    button.classList.toggle("paused", paused);
    button.setAttribute(
      "aria-label",
      paused ? "Play slideshow" : "Pause slideshow",
    );
    schedule();
  };

  button.hidden = false;
  button.addEventListener("click", () => setPaused(!paused));
  reducedMotion.addEventListener("change", () =>
    setPaused(reducedMotion.matches),
  );
  document.addEventListener("visibilitychange", schedule);
  setPaused(paused);
}
