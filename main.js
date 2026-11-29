/* ==========================================================================
   Page setup
   ========================================================================== */

// Flag that JavaScript is available (lets CSS target .js)
document.documentElement.className += ' js';

// Set the footer copyright year
document.getElementById('copyright-year').textContent = new Date().getFullYear();


/* ==========================================================================
   Webamp music player (loaded on demand)
   ========================================================================== */

(function () {
    var BUNDLE = '/files/webamp.bundle.min.js';
    var toggle = document.getElementById('webamp-toggle');
    var container = document.getElementById('app');
    var webamp = null;
    var loading = false;
    var toggle = document.getElementById('webamp-toggle');
    var container = document.getElementById('app');
    var attribution = document.getElementById('music-attribution');

    // ----- Player configuration: skins, track list, window layout -----
    var config = {
        initialSkin: {
            url: '/files/os-8.wsz'
        },
        availableSkins: [
            {
                url: '/files/os-8.wsz',
                name: 'OS8 AMP'
            },
            {
                url: '/files/c64.wsz',
                name: 'Commodore 64'
            },
            {
                url: '/files/amiamp20.wsz',
                name: 'AmiAMP'
            }
        ],
        initialTracks: [
            {
                metaData: {
                    artist: 'Brother Android',
                    title: 'the stars come out'
                },
                url: '/files/5 the stars come out.mp3',
                duration: 186.0
            }
        ],
        windowLayout: {
            main: {
                position: { top: 0, left: 0 },
                shadeMode: true,
                closed: false
            }
        }
    };

    // ----- Toggle button state -----
    function setActive(on) {
        toggle.className = on ? 'nav_link_active' : 'nav_link';
        toggle.setAttribute('aria-pressed', on ? 'true' : 'false');
    }

    // ----- Lazy-load the Webamp bundle -----
    function loadBundle(cb) {
        if (window.Webamp) return cb();

        var s = document.createElement('script');
        s.src = BUNDLE;
        s.onload = cb;
        s.onerror = function () {
            loading = false;
            setActive(false);
        };
        document.head.appendChild(s);
    }

    // ----- Open the player -----
    function open() {
        if (webamp || loading) return;

        loading = true;
        setActive(true);

        loadBundle(function () {
            webamp = new window.Webamp(config);
            webamp.onClose(close);

            webamp.renderWhenReady(container).then(function () {
                loading = false;
                attribution.hidden = false;

                // Hide the playlist and equalizer windows
                webamp.store.dispatch({
                    type: 'CLOSE_WINDOW',
                    windowId: 'playlist'
                });
                webamp.store.dispatch({
                    type: 'CLOSE_WINDOW',
                    windowId: 'equalizer'
                });

                // Full volume, repeat on, start playing
                webamp.store.dispatch({
                    type: 'SET_VOLUME',
                    volume: 100
                });
                webamp.store.dispatch({
                    type: 'TOGGLE_REPEAT'
                });
                webamp.play();
            }).catch(function () {
                close();
            });
        });
    }

    // ----- Close and clean up the player -----
    function close() {
        if (webamp) {
            webamp.dispose();
            webamp = null;
        }

        container.innerHTML = '';
        loading = false;
        setActive(false);
        attribution.hidden = true;
    }

    // ----- Toggle button click handler -----
    toggle.addEventListener('click', function (e) {
        e.preventDefault();

        if (webamp) close(); else open();
    });
})();


/* ==========================================================================
   Hash-based page navigation
   ========================================================================== */

(function () {
    var DEFAULT = 'about';

    // ----- Element references -----
    var pages = Array.prototype.slice.call(
        document.querySelectorAll('.page[data-page]')
    );

    var links = Array.prototype.slice.call(
        document.querySelectorAll('[data-link]')
    );

    var pageTitle = document.getElementById('page-title');
    var windowContent = document.getElementById('window-content');
    var titlebarIcon = document.getElementById('titlebar-icon');
    var statusPageTitle = document.getElementById('status-page-title');
    var statusPageIcon = document.getElementById('status-page-icon');

    // ----- Display titles for each page -----
    var titles = {
        about: 'About',
        publications: 'Publications',
        awards: 'Awards',
        presentations: 'Presentations',
        contact: 'Contact'
    };

    // ----- Show the page matching the current URL hash -----
    function showPage() {
        var id = window.location.hash.slice(1);

        var valid = pages.some(function (page) {
            return page.getAttribute('data-page') === id;
        });

        if (!valid) id = DEFAULT;

        // Show the selected page
        pages.forEach(function (page) {
            var active = page.getAttribute('data-page') === id;

            page.classList.toggle('active', active);

            if (active) {
                page.setAttribute('aria-current', 'page');
            } else {
                page.removeAttribute('aria-current');
            }
        });

        // Update navigation buttons
        links.forEach(function (link) {
            var active = link.getAttribute('data-link') === id;

            link.className = active ? 'nav_link_active' : 'nav_link';

            if (active) {
                link.setAttribute('aria-current', 'page');
            } else {
                link.removeAttribute('aria-current');
            }
        });

        // Update page titles
        var title = titles[id] || 'About';

        if (pageTitle) {
            pageTitle.textContent = title;
        }

        document.title = 'James Spyrou - ' + title;

        if (statusPageTitle) {
            statusPageTitle.textContent = title;
        }

        // Update title-bar and status-bar icons
        var activeLink = document.querySelector(
            '[data-link="' + id + '"]'
        );

        if (activeLink && activeLink.dataset.icon && titlebarIcon) {
            titlebarIcon.src = activeLink.dataset.icon;
        }

        if (titlebarIcon && statusPageIcon) {
            statusPageIcon.src = titlebarIcon.src;
        }

        // Reset content scroll position
        if (windowContent) {
            windowContent.scrollTop = 0;
        }
    }

    // Handle navigation and direct page refreshes
    window.addEventListener('hashchange', showPage);
    window.addEventListener('DOMContentLoaded', showPage);

    // Initialise the correct page on load
    showPage();
})();


/* ==========================================================================
   Status bar: back-to-top link
   ========================================================================== */

document.getElementById('status-back-to-top').addEventListener('click', function (event) {
    event.preventDefault();

    window.scrollTo({
        top: 0,
        behavior: 'smooth'
    });
});


/* ==========================================================================
   Mobile text fitting
   ========================================================================== */

// ----- Run all fitting routines -----
function fitMobileText() {
    fitSubtitle();
    fitButtonText();
}

window.addEventListener('load', fitMobileText);
window.addEventListener('resize', fitMobileText);

// ----- Shrink tab subtitles to fit their container (mobile only) -----
function fitSubtitle() {
    document.querySelectorAll('.main_tab .subtitle').forEach(subtitle => {
        const container = subtitle.parentElement;
        const maxSize = 14;
        const minSize = 8;

        // Restore default sizing on wider screens
        if (window.innerWidth > 700) {
            subtitle.style.fontSize = '';
            return;
        }

        let fontSize = maxSize;
        subtitle.style.fontSize = fontSize + 'px';

        const availableWidth = container.clientWidth - 2;

        while (
            subtitle.getBoundingClientRect().width > availableWidth &&
            fontSize > minSize
        ) {
            fontSize -= 0.1;
            subtitle.style.fontSize = fontSize + 'px';
        }
    });
}

// ----- Shrink nav button labels until none overflow (mobile only) -----
function fitButtonText() {
    const buttons = document.querySelectorAll('.nav_tab a');

    const maxSize = 11;
    const minSize = 8;

    // Restore default sizing on wider screens
    if (window.innerWidth > 700) {
        buttons.forEach(button => button.style.fontSize = '');
        return;
    }

    let fontSize = maxSize;

    buttons.forEach(button => {
        button.style.fontSize = maxSize + 'px';
    });

    while (fontSize > minSize) {
        const overflowing = [...buttons].some(button => {
            const range = document.createRange();
            range.selectNodeContents(button);

            const textWidth = range.getBoundingClientRect().width;
            const availableWidth = button.clientWidth;

            return textWidth > availableWidth;
        });

        if (!overflowing) break;

        fontSize -= 0.25;

        buttons.forEach(button => {
            button.style.fontSize = fontSize + 'px';
        });
    }
}
