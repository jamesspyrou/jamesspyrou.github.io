// Get copyright year
document.getElementById('copyright-year').textContent = new Date().getFullYear();


// Scrollbars
function initialiseScrollbar(content, scrollbar) {
    if (!content || !scrollbar) return () => {};

    const track = scrollbar.querySelector('.scrollbar-track');
    const thumb = scrollbar.querySelector('.scrollbar-thumb');
    const scrollUp = scrollbar.querySelector('button[aria-label="Scroll up"]');
    const scrollDown = scrollbar.querySelector('button[aria-label="Scroll down"]');

    if (!track || !thumb || !scrollUp || !scrollDown) return () => {};

    let isDragging = false;
    let dragStartY = 0;
    let dragStartTop = 0;

    function updateScrollbar() {
        const scrollHeight = content.scrollHeight;
        const clientHeight = content.clientHeight;
        const trackHeight = track.clientHeight;

        const hasOverflow = scrollHeight > clientHeight + 1;
        const maxScroll = Math.max(0, scrollHeight - clientHeight);

        // Update disabled appearance.
        scrollbar.classList.toggle('disabled', !hasOverflow);

        scrollUp.disabled = !hasOverflow || content.scrollTop <= 0;
        scrollDown.disabled = !hasOverflow || content.scrollTop >= maxScroll - 1;

        // Hide thumb when there is nothing to scroll.
        if (!hasOverflow || trackHeight <= 0) {
            thumb.style.display = 'none';
            thumb.style.height = '0px';
            thumb.style.top = '0px';
            isDragging = false;
            return;
        }

        thumb.style.display = 'block';

        // Calculate thumb size.
        const thumbHeight = Math.min(
            trackHeight,
            Math.max(17, trackHeight * (clientHeight / scrollHeight))
        );

        const maxThumbPosition = trackHeight - thumbHeight;
        const scrollRatio = content.scrollTop / maxScroll;

        thumb.style.height = `${thumbHeight}px`;
        thumb.style.top = `${scrollRatio * maxThumbPosition}px`;
    }

    // Content scrolling.
    content.addEventListener('scroll', updateScrollbar);

    // Arrow buttons.
    scrollUp.addEventListener('click', () => {
        if (scrollbar.classList.contains('disabled')) return;

        content.scrollBy({ top: -40, behavior: 'smooth' });
    });

    scrollDown.addEventListener('click', () => {
        if (scrollbar.classList.contains('disabled')) return;

        content.scrollBy({ top: 40, behavior: 'smooth' });
    });

    // Track clicking.
    track.addEventListener('click', event => {
        if (scrollbar.classList.contains('disabled')) return;
        if (event.target === thumb) return;

        const rect = track.getBoundingClientRect();
        const clickPosition = event.clientY - rect.top;
        const thumbHeight = thumb.offsetHeight;
        const maxThumbPosition = track.clientHeight - thumbHeight;

        if (maxThumbPosition <= 0) return;

        const targetPosition = clickPosition - thumbHeight / 2;
        const ratio = Math.max(0, Math.min(1, targetPosition / maxThumbPosition));

        content.scrollTo({
            top: ratio * (content.scrollHeight - content.clientHeight),
            behavior: 'smooth'
        });
    });

    // Thumb dragging.
    thumb.addEventListener('pointerdown', event => {
        if (scrollbar.classList.contains('disabled')) return;
        if (event.button !== 0) return;

        event.preventDefault();

        isDragging = true;
        dragStartY = event.clientY;
        dragStartTop = thumb.offsetTop;

        thumb.setPointerCapture(event.pointerId);
    });

    thumb.addEventListener('pointermove', event => {
        if (!isDragging) return;

        const maxThumbPosition = track.clientHeight - thumb.offsetHeight;
        if (maxThumbPosition <= 0) return;

        const newPosition = Math.max(
            0,
            Math.min(
                maxThumbPosition,
                dragStartTop + event.clientY - dragStartY
            )
        );

        const ratio = newPosition / maxThumbPosition;

        content.scrollTop = ratio * (
            content.scrollHeight - content.clientHeight
        );
    });

    function stopDragging() {
        isDragging = false;
    }

    thumb.addEventListener('pointerup', stopDragging);
    thumb.addEventListener('pointercancel', stopDragging);
    thumb.addEventListener('lostpointercapture', stopDragging);

    // Observe content and container size changes.
    const resizeObserver = new ResizeObserver(updateScrollbar);
    resizeObserver.observe(content);
    resizeObserver.observe(track);

    // Observe dynamically loaded or replaced content.
    const mutationObserver = new MutationObserver(updateScrollbar);
    mutationObserver.observe(content, {
        childList: true,
        subtree: true,
        characterData: true,
        attributes: true
    });

    // Update when images and other resources load.
    content.addEventListener('load', updateScrollbar, true);

    // Update after viewport resizing.
    window.addEventListener('resize', updateScrollbar);

    // Initial calculation.
    updateScrollbar();

    return updateScrollbar;
}


	// Main website scrollbar
const updateMainScrollbar = initialiseScrollbar(
    document.getElementById('window-content'),
    document.querySelector('.main_tab_wrapper > .scrollbar')
);


	// Notepad scrollbar
const updateNotepadScrollbar = initialiseScrollbar(
    document.querySelector('.notepad-body'),
    document.querySelector('.notepad-vertical-scrollbar')
);

// Notepad
const notepadWindow = document.getElementById('notepad-window');
const notepadTitlebar = document.getElementById('notepad-titlebar');
const notepadContainer = document.getElementById('form_container');
const notepadTitle = document.getElementById('notepad-title');
const notepadContent = document.getElementById('notepad-content');
const notepadClose = document.getElementById('notepad-close');

const isMobile = window.matchMedia('(max-width: 700px)');

let isDragging = false;
let startPointerX = 0;
let startPointerY = 0;
let startWindowX = 0;
let startWindowY = 0;

async function openNotepad(file) {
    try {
        const response = await fetch(file);

        if (!response.ok) {
            throw new Error('Unable to load file: ' + file);
        }

        const content = await response.text();

        notepadTitle.textContent = file.split('/').pop() + ' - Notepad';
        notepadContent.innerHTML = content
		.replace(
			/\[([^\]]+)\]\(([^)]+)\)/g,
			'<a href="$2" data-notepad="$2">$1</a>'
		)
		.replace(
			/(?<!href=")(https?:\/\/[^\s<]+)/g,
			'<a href="$1" target="_blank" rel="noopener noreferrer">$1</a>'
		);

		document.querySelector('.notepad-body').scrollTop = 0;
		document.querySelector('.notepad-body').scrollLeft = 0;
		
		updateNotepadScrollbar();
		
        notepadWindow.hidden = false;
        centreNotepad();

    } catch (error) {
        console.error(error);
    }
}

notepadContent.addEventListener('click', event => {
    const link = event.target.closest('a[data-notepad]');

    if (!link) return;

    event.preventDefault();

    const file = new URL(link.dataset.notepad, window.location.href).pathname;
    openNotepad(file);
});

document.querySelectorAll('[data-notepad]').forEach(link => {
    link.addEventListener('click', event => {
        if (isMobile.matches) return;

        event.preventDefault();

        const file = link.dataset.notepad;
        const filename = file.split('/').pop();

        const currentFile = notepadTitle.textContent.replace(' - Notepad', '');
        if (!notepadWindow.hidden && filename === currentFile) {
            notepadWindow.hidden = true;
            return;
        }
        openNotepad(file);
    });
});

notepadClose.addEventListener('click', () => {
    notepadWindow.hidden = true;
});

function centreNotepad() {
    const rect = notepadContainer.getBoundingClientRect();

    const visibleTop = Math.max(0, rect.top);
    const visibleBottom = Math.min(window.innerHeight, rect.bottom);

    const centreX = window.scrollX + rect.left + rect.width / 2;
    const centreY = window.scrollY + (visibleTop + visibleBottom) / 2;

    notepadWindow.style.left = `${centreX}px`;
    notepadWindow.style.top = `${centreY}px`;
    notepadWindow.style.transform = 'translate(-50%, -50%)';
	
	document.querySelector('.notepad-body').scrollTop = 0;
	document.querySelector('.notepad-body').scrollLeft = 0;
}

notepadTitlebar.addEventListener('pointerdown', event => {

    if (event.target.closest('.title-bar-controls')) return;

    if (event.button !== 0) return;

    isDragging = true;

    const style = getComputedStyle(notepadWindow);

    startWindowX = parseFloat(style.left);
    startWindowY = parseFloat(style.top);

    startPointerX = event.clientX;
    startPointerY = event.clientY;

    notepadTitlebar.setPointerCapture(event.pointerId);

    event.preventDefault();
});

notepadTitlebar.addEventListener('pointermove', event => {
    if (!isDragging) return;

    const dx = event.clientX - startPointerX;
    const dy = event.clientY - startPointerY;

    notepadWindow.style.left = `${startWindowX + dx}px`;
    notepadWindow.style.top = `${startWindowY + dy}px`;
});

function stopDragging() {
    isDragging = false;
}
notepadTitlebar.addEventListener('pointerup', stopDragging);
notepadTitlebar.addEventListener('pointercancel', stopDragging);

//Google Scholar
fetch('/data/scholar.json')
    .then(response => {
        if (!response.ok) {
            throw new Error('Unable to load Scholar data');
        }
        return response.json();
    })
    .then(data => {

        const table = data.cited_by.table;
        const graph = data.cited_by.graph;

        // Citation metrics

        document.getElementById('citations-all').textContent =
            table[0].citations.all;

        document.getElementById('citations-recent').textContent =
            table[0].citations.since_2021;

        document.getElementById('hindex-all').textContent =
            table[1].h_index.all;

        document.getElementById('hindex-recent').textContent =
            table[1].h_index.since_2021;

        document.getElementById('i10-all').textContent =
            table[2].i10_index.all;

        document.getElementById('i10-recent').textContent =
            table[2].i10_index.since_2021;


        // Citation graph

        const bars = document.getElementById('scholar-bars');
        const xAxis = document.getElementById('scholar-x-axis');
        const yAxis = document.getElementById('scholar-y-axis');

        const max = Math.max(
            ...graph.map(item => item.citations),
            1
        );

        const scale = Math.ceil(max / 2) * 2;

        // Y-axis labels

        [scale, scale / 2, 0].forEach(value => {

            const label = document.createElement('span');

            label.textContent = value;

            yAxis.appendChild(label);

        });


        // Annual citation bars

        graph.forEach(item => {

            const year = document.createElement('div');
            year.className = 'scholar-year';

            const bar = document.createElement('div');
            bar.className = 'scholar-bar';

            bar.style.height =
                `${(item.citations / scale) * 100}%`;

            bar.title =
                `${item.year}: ${item.citations} citations`;

            const label = document.createElement('span');
            label.className = 'scholar-year-label';
            label.textContent = item.year;

            year.appendChild(bar);

            bars.appendChild(year);

            xAxis.appendChild(label);

        });
		document.getElementById('scholar-cited-by').style.display = 'block';
    })
    .catch(error => {
        console.error('Google Scholar:', error);
    });

// Webamp 

(function () {
    var BUNDLE = '/files/webamp.bundle.min.js';
    var toggle = document.getElementById('webamp-toggle');
    var container = document.getElementById('app');
    var webamp = null;
    var loading = false;
    var toggle = document.getElementById('webamp-toggle');
    var container = document.getElementById('app');
    var attribution = document.getElementById('music-attribution');

    // Player configuration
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

    function setActive(on) {
        toggle.className = on ? 'webamp-link-active' : 'webamp-link';
        toggle.setAttribute('aria-pressed', on ? 'true' : 'false');
    }

    // Load Webamp bundle 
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

    // Open Webamp 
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

                webamp.store.dispatch({
                    type: 'CLOSE_WINDOW',
                    windowId: 'playlist'
                });
                webamp.store.dispatch({
                    type: 'CLOSE_WINDOW',
                    windowId: 'equalizer'
                });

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

    toggle.addEventListener('click', function (e) {
        e.preventDefault();

        if (webamp) close(); else open();
    });
})();


// Page Navigation

(function () {
    var DEFAULT = 'about';

    // Element references 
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

    // Display titles for each page 
    var titles = {
        about: 'About',
        publications: 'Publications',
        awards: 'Awards',
        presentations: 'Presentations',
        contact: 'Contact'
    };

    // Show the page matching the current URL hash 
    function showPage() {
        var id = window.location.hash.slice(1);

        var valid = pages.some(function (page) {
            return page.getAttribute('data-page') === id;
        });

        if (!valid) id = DEFAULT;

        // Show selected page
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

        // Reset scroll position
        if (windowContent) {
            windowContent.scrollTop = 0;
        }
    }

    window.addEventListener('hashchange', showPage);
    window.addEventListener('DOMContentLoaded', showPage);

    showPage();
})();


// Back-to-top link
document.getElementById('status-back-to-top').addEventListener('click', function (event) {
    event.preventDefault();
        document.getElementById('window-content').scrollTo({
            top: 0,
            behavior: 'smooth'
        });
});


// Mobile text re-sizing 

function fitMobileText() {
    fitSubtitle();
    fitButtonText();
}

window.addEventListener('load', fitMobileText);
window.addEventListener('resize', fitMobileText);

// Shrink main subtitle 
function fitSubtitle() {
    document.querySelectorAll('.main_tab .subtitle').forEach(subtitle => {
        const container = subtitle.parentElement;
        const maxSize = 14;
        const minSize = 8;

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

// Shrink navigation labels to fit buttons 
function fitButtonText() {
    const buttons = document.querySelectorAll('.nav_tab a');

    const maxSize = 11;
    const minSize = 8;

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
