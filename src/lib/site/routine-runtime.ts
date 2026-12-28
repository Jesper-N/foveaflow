import { setPreviewPlaying } from "./preview-motion";

export const initRoutineLead = () => {
  const list = document.querySelector<HTMLElement>("[data-routine-list]");

  if (!list) {
    return;
  }

  const links = [
    ...list.querySelectorAll<HTMLAnchorElement>("[data-step-idx]"),
  ];

  const setActive = (activeIdx: number | null) => {
    list.toggleAttribute("data-has-active", activeIdx !== null);

    for (const [index, link] of links.entries()) {
      const active = activeIdx === index;
      link.toggleAttribute("data-active", active);
      setPreviewPlaying(
        link.querySelector<SVGSVGElement>("svg.preview"),
        active
      );
    }
  };

  list.addEventListener("pointerleave", () => {
    setActive(null);
  });

  for (const [index, link] of links.entries()) {
    link.addEventListener("pointerenter", (e) => {
      if (e.pointerType !== "touch") {
        setActive(index);
      }
    });
    link.addEventListener("focus", () => {
      if (link.matches(":focus-visible")) {
        setActive(index);
      }
    });
    link.addEventListener("blur", () => {
      setActive(null);
    });
  }
};
