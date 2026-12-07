// Start fetching global components immediately so they aren't blocked behind deferred/module scripts.
const headerFetch = fetch('header.html').then(r => {
    if (!r.ok) throw new Error('Failed to load header.html');
    return r.text();
});
const footerFetch = fetch('footer.html').then(r => {
    if (!r.ok) throw new Error('Failed to load footer.html');
    return r.text();
});

async function mountComponent(elementId, htmlPromise) {
    const el = document.getElementById(elementId);
    if (!el) return false;
    try {
        el.innerHTML = await htmlPromise;
        return true;
    } catch (error) {
        console.error(`Error loading ${elementId}:`, error);
        return false;
    }
}

function setActiveNavLinks() {
    // Clean URLs and static HTML files identify the same page.
    const page = path => path.replace(/\/+$/, '').split('/').pop().replace(/\.html$/i, '') || 'index';
    const current = page(location.pathname);
    const header = document.getElementById('header-placeholder');
    header.querySelectorAll('a[href]').forEach(link => {
        if (link.origin !== location.origin || page(link.pathname) !== current) return;
        link.setAttribute('aria-current', 'page');
        link.closest('[data-shopping]')?.querySelector('button').classList.add('active-section');
    });
}

function initGlobalComponents() {
    mountComponent('header-placeholder', headerFetch).then(loaded => {
        if (!loaded) return;
        setActiveNavLinks();
        document.dispatchEvent(new Event('nompl-header-ready'));
    });

    mountComponent('footer-placeholder', footerFetch).then(loaded => {
        if (!loaded) return;
        const yearSpan = document.getElementById('current-year');
        if (yearSpan) {
            yearSpan.textContent = new Date().getFullYear();
        }
    });
}

if (document.getElementById('header-placeholder') || document.getElementById('footer-placeholder') || document.readyState !== 'loading') {
    initGlobalComponents();
} else {
    document.addEventListener('DOMContentLoaded', initGlobalComponents, { once: true });
}
