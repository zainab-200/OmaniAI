/**
 * Scroll reveal: any element with data-reveal="rise" | "train" gets the class
 * "is-visible" the first time it enters the screen, which starts its CSS animation
 * (see "Motion" in app.css). New elements added later (page changes) are picked up too.
 * Without IntersectionObserver everything is shown at once.
 */
export function startReveal(): void {
    if (typeof window === 'undefined') return;

    const show = (el: Element) => el.classList.add('is-visible');

    if (!('IntersectionObserver' in window)) {
        const showAll = () => document.querySelectorAll('[data-reveal]').forEach(show);
        showAll();
        new MutationObserver(showAll).observe(document.body, { childList: true, subtree: true });
        return;
    }

    // Safety net: a working observer reports every watched element right away. If it
    // never reports (e.g. the page is not being drawn), show everything instead of
    // leaving boxes invisible.
    let reported = false;
    window.setTimeout(() => {
        if (!reported) {
            io.disconnect();
            document.querySelectorAll('[data-reveal]').forEach(show);
            new MutationObserver(() => document.querySelectorAll('[data-reveal]:not(.is-visible)').forEach(show)).observe(document.body, {
                childList: true,
                subtree: true,
            });
        }
    }, 1500);

    const io = new IntersectionObserver(
        (entries) => {
            reported = true;
            entries.forEach((entry) => {
                if (entry.isIntersecting) {
                    show(entry.target);
                    io.unobserve(entry.target);
                }
            });
        },
        { rootMargin: '0px 0px -8% 0px', threshold: 0.08 },
    );

    const watch = (root: ParentNode) => {
        root.querySelectorAll('[data-reveal]:not(.is-visible)').forEach((el) => io.observe(el));
    };

    watch(document);
    new MutationObserver((mutations) => {
        mutations.forEach((m) =>
            m.addedNodes.forEach((node) => {
                if (node instanceof Element) {
                    if (node.matches('[data-reveal]:not(.is-visible)')) io.observe(node);
                    watch(node);
                }
            }),
        );
    }).observe(document.body, { childList: true, subtree: true });
}
