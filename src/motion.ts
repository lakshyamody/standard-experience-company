import gsap from "gsap"
import { ScrollTrigger } from "gsap/ScrollTrigger"

gsap.registerPlugin(ScrollTrigger)

/** Entrances and scroll scenes. Everything is visible without it: with reduced motion nothing here runs. */
export function storyboard(root: HTMLElement) {
  const ctx = gsap.context(() => {
    const mm = gsap.matchMedia()
    mm.add("(prefers-reduced-motion: no-preference)", () => {
      const q = gsap.utils.selector(root)
      root.setAttribute("data-motion", "")

      /* arrival: the photo settles out of darkness, then the copy */
      gsap.timeline({ defaults: { ease: "expo.out" } })
        .fromTo(q(".hero-art img"), { opacity: 0, scale: 1.1 }, { opacity: 1, scale: 1, duration: 2.6 }, 0)
        .fromTo(q(".hero-copy > *"), { y: 34, opacity: 0 }, { y: 0, opacity: 1, duration: 1.4, stagger: 0.12 }, 0.35)
      gsap.timeline({ scrollTrigger: { trigger: q(".hero")[0], start: "top top", end: "bottom top", scrub: true } })
        .fromTo(q(".hero-art"), { yPercent: 0, scale: 1 }, { yPercent: 14, scale: 1.06, ease: "none" }, 0)

      /* headings rise word by word, blocks fade up */
      q("[data-split]").forEach((h: Element) =>
        gsap.fromTo(h.querySelectorAll("[data-w]"), { yPercent: 115 }, { yPercent: 0, duration: 1.2, stagger: 0.045, ease: "expo.out", scrollTrigger: { trigger: h, start: "top 88%", once: true } }),
      )
      const rv = q("[data-rv]")
      gsap.set(rv, { opacity: 0, y: 32 })
      ScrollTrigger.batch(rv, { start: "top 92%", once: true, onEnter: (b) => gsap.to(b, { opacity: 1, y: 0, duration: 1.1, stagger: 0.08, ease: "expo.out", overwrite: true }) })

      /* large photos ease back as they pass */
      q("[data-zoom]").forEach((z: Element) =>
        gsap.fromTo(z.querySelector("img"), { scale: 1.14 }, { scale: 1, ease: "none", scrollTrigger: { trigger: z, start: "top bottom", end: "bottom 40%", scrub: 0.6 } }),
      )

      /* finale: a framed window opens to the full screen */
      const fin = q(".fin")[0]
      gsap.timeline({ scrollTrigger: { trigger: fin, start: "top 80%", end: "bottom bottom", scrub: 0.8 } })
        .fromTo(fin.querySelector(".fin-window"), { "--in": "10%", "--r": "20px" }, { "--in": "0%", "--r": "0px", ease: "power2.inOut", duration: 0.6 }, 0)
        .fromTo(fin.querySelector("img"), { scale: 1.2 }, { scale: 1, ease: "power2.out", duration: 0.9 }, 0)
        .fromTo(fin.querySelector(".fin-copy"), { opacity: 0, y: 50 }, { opacity: 1, y: 0, duration: 0.35, ease: "power2.out" }, 0.3)

      const wm = q(".wordmark")[0]
      gsap.fromTo(wm.querySelectorAll(".ch"), { yPercent: 110 }, { yPercent: 0, duration: 1.3, stagger: 0.02, ease: "expo.out", scrollTrigger: { trigger: wm, start: "top 98%", once: true } })

      return () => root.removeAttribute("data-motion")
    })
  }, root)

  // fonts change heights after first paint
  const refresh = () => ScrollTrigger.refresh()
  document.fonts?.ready.then(refresh)
  window.addEventListener("load", refresh)
  return () => {
    window.removeEventListener("load", refresh)
    ctx.revert()
  }
}
