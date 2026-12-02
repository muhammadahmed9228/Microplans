import { useCallback, useEffect, useRef, useState } from "react";

const ScrollToTopButton = ({ targetId, fixedCorner = false }) => {
  const [visible, setVisible] = useState(false);
  const [position, setPosition] = useState({ right: 20, bottom: 20 });
  const dragState = useRef(null);
  const wasDragged = useRef(false);
  const getScrollTarget = useCallback(() => {
    const container = targetId ? document.getElementById(targetId) : null;
    return container && container.scrollHeight > container.clientHeight ? container : window;
  }, [targetId]);

  useEffect(() => {
    const container = targetId ? document.getElementById(targetId) : null;
    const handleScroll = () => {
      const target = getScrollTarget();
      setVisible((target === window ? window.scrollY : target.scrollTop) > 240);
    };
    window.addEventListener("scroll", handleScroll, { passive: true });
    container?.addEventListener("scroll", handleScroll, { passive: true });
    handleScroll();
    return () => { window.removeEventListener("scroll", handleScroll); container?.removeEventListener("scroll", handleScroll); };
  }, [getScrollTarget, targetId]);

  const scrollToTop = () => getScrollTarget()?.scrollTo({ top: 0, behavior: "smooth" });
  useEffect(() => {
    const move = (event) => {
      if (!dragState.current) return;
      const { startX, startY, startRight, startBottom } = dragState.current;
      if (Math.abs(event.clientX - startX) > 4 || Math.abs(event.clientY - startY) > 4) wasDragged.current = true;
      setPosition({
        right: Math.max(8, Math.min(window.innerWidth - 52, startRight - (event.clientX - startX))),
        bottom: Math.max(8, Math.min(window.innerHeight - 52, startBottom - (event.clientY - startY))),
      });
    };
    const stop = () => { dragState.current = null; };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", stop);
    return () => { window.removeEventListener("pointermove", move); window.removeEventListener("pointerup", stop); };
  }, []);

  const startDrag = (event) => {
    if (fixedCorner) return;
    wasDragged.current = false;
    dragState.current = { startX: event.clientX, startY: event.clientY, startRight: position.right, startBottom: position.bottom };
    event.currentTarget.setPointerCapture?.(event.pointerId);
  };

  const handleClick = () => {
    if (wasDragged.current) {
      wasDragged.current = false;
      return;
    }
    scrollToTop();
  };

  return <button type="button" onPointerDown={startDrag} onClick={handleClick} aria-label="Scroll to top" title="Scroll to top" style={{ right: fixedCorner ? 12 : position.right, bottom: fixedCorner ? 12 : position.bottom, touchAction: fixedCorner ? "auto" : "none" }} className={`portal-scroll-top fixed z-50 flex h-11 w-11 ${fixedCorner ? "cursor-pointer" : "cursor-grab active:cursor-grabbing"} items-center justify-center rounded-full bg-slate-900 text-white shadow-lg ring-4 ring-white/70 transition hover:-translate-y-0.5 hover:bg-blue-700 ${visible ? "opacity-100" : "opacity-60"}`}><svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="h-5 w-5"><path d="m5 12 7-7 7 7M12 19V6" /></svg></button>;
};

export default ScrollToTopButton;
