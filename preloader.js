(() => {
    const root = document.documentElement;
    const navigation = performance.getEntriesByType('navigation')[0]?.type;
    const internalLink = document.referrer.startsWith(location.origin + '/');
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    // Replay on refresh, even when this tab has already shown the logo.
    if (navigation !== 'reload' && (internalLink || location.hash || navigation === 'back_forward')) return;

    root.classList.add('brand-intro');
    const artwork = new Image();
    const fallback = setTimeout(revealPage, 3000);
    function clearIntro() {
        clearTimeout(fallback);
        root.removeEventListener('animationend', onUnfold);
        root.classList.remove('brand-intro', 'intro-ready', 'intro-exit', 'intro-fade');
        for (const prop of ['--intro-x', '--intro-y', '--intro-scale']) root.style.removeProperty(prop);
    }

    function revealPage() {
        if (!root.classList.contains('brand-intro') || root.classList.contains('intro-exit')) return;
        const logo = document.querySelector('#header-placeholder nav img');
        const rect = logo?.getBoundingClientRect();
        if (logo?.naturalWidth && rect.width && rect.height && root.classList.contains('intro-ready')) {
            const width = parseFloat(getComputedStyle(root, '::after').width);
            root.style.setProperty('--intro-x', (rect.left + rect.width / 2 - root.clientWidth / 2) + 'px');
            root.style.setProperty('--intro-y', (rect.top + rect.height / 2 - root.clientHeight / 2) + 'px');
            root.style.setProperty('--intro-scale', rect.width / width);
        } else {
            root.classList.add('intro-fade');
        }
        root.classList.add('intro-exit');
        setTimeout(clearIntro, 580);
    }

    // Start the hold after the visible animation, independent of download time.
    let headerReady = false;
    let unfolded = false;
    let videoReady = false;

    function tryReveal() {
        if (unfolded && headerReady && videoReady) revealPage();
    }

    function markVideoReady() {
        if (videoReady) return;
        videoReady = true;
        tryReveal();
    }

    function waitForHeroVideo() {
        const heroVideo = document.querySelector('.hero-video');
        if (!heroVideo || getComputedStyle(heroVideo).display === 'none' || heroVideo.readyState >= 2) {
            markVideoReady();
            return;
        }
        const videoTimeout = setTimeout(markVideoReady, 2500);
        const done = () => {
            clearTimeout(videoTimeout);
            heroVideo.removeEventListener('loadeddata', done);
            heroVideo.removeEventListener('canplay', done);
            heroVideo.removeEventListener('error', done);
            markVideoReady();
        };
        heroVideo.addEventListener('loadeddata', done, { once: true });
        heroVideo.addEventListener('canplay', done, { once: true });
        heroVideo.addEventListener('error', done, { once: true });
    }

    function onUnfold(event) {
        if (event.animationName !== 'brand-unfold') return;
        root.removeEventListener('animationend', onUnfold);
        setTimeout(() => {
            unfolded = true;
            tryReveal();
        }, 250);
    }
    root.addEventListener('animationend', onUnfold);
    document.addEventListener('nompl-header-ready', () => {
        headerReady = true;
        waitForHeroVideo();
        tryReveal();
    }, { once: true });
    artwork.onload = () => {
        if (root.classList.contains('brand-intro')) root.classList.add('intro-ready');
    };
    artwork.onerror = clearIntro;
    artwork.src = 'assets/img/nompl-www-logo.png';
    window.addEventListener('pagehide', clearIntro, { once: true });
})();
