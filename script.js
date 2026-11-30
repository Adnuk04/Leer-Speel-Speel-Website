(function () {
    'use strict';

    /* ---------- Tap feedback on iPhones ----------
       Safari only applies :active (the squish when a button is pressed) on pages
       that listen for touches; this empty listener switches it on. */
    document.addEventListener('touchstart', function () {}, { passive: true });

    /* ---------- Footer year ---------- */
    var yearEl = document.getElementById('year');
    if (yearEl) yearEl.textContent = new Date().getFullYear();

    /* ---------- Years open ----------
       The school opened in 2003. Every [data-years-since="2003"] number is
       worked out from today's year, so "23 years" never goes stale; the number
       written in index.html is only the fallback for visitors without JavaScript. */
    document.querySelectorAll('[data-years-since]').forEach(function (el) {
        var since = parseInt(el.getAttribute('data-years-since'), 10);
        if (isNaN(since)) return;
        var years = new Date().getFullYear() - since;
        el.textContent = years;
        if (el.hasAttribute('data-count')) el.setAttribute('data-count', years); // the stat counts up to it
    });

    /* ---------- WhatsApp links ----------
       THE ONE PLACE TO CHANGE THE SCHOOL'S WHATSAPP NUMBER (country code first,
       no "+", spaces or leading zero). Every link marked data-whatsapp is
       pointed here; the same number is written into those links in index.html
       only as a fallback for visitors without JavaScript. */
    var WHATSAPP_NUMBER = '264812156444';
    var WHATSAPP_MESSAGE = 'Hi Leer Speel-Speel, I\'d like to ask about enrolment';
    var whatsappLink = function (message) {
        return 'https://wa.me/' + WHATSAPP_NUMBER + '?text=' + encodeURIComponent(message);
    };
    var whatsappUrl = whatsappLink(WHATSAPP_MESSAGE);
    document.querySelectorAll('a[data-whatsapp]').forEach(function (link) {
        link.href = whatsappUrl;
    });

    /* ---------- Email address ----------
       THE ONE PLACE TO CHANGE MRS. POTGIETER'S EMAIL ADDRESS. It is kept in two
       parts and joined here, so it never appears whole in index.html where simple
       spam bots look for addresses. Every [data-email-address] shows it. */
    var EMAIL_USER = 'potgieter';
    var EMAIL_DOMAIN = 'iway.na';
    var EMAIL_ADDRESS = EMAIL_USER + '@' + EMAIL_DOMAIN;
    var EMAIL_SUBJECT = 'Enquiry from the LSS website';
    document.querySelectorAll('[data-email-address]').forEach(function (el) {
        el.textContent = EMAIL_ADDRESS;
    });

    /* ---------- Jumps to #sections ----------
       For speed, style.css lets the browser skip laying out sections that are
       off screen, using an estimated height for each. A jump to a #section
       link needs the real heights, so the first in-page link click (or arriving
       with a #section in the address) switches the skipping off for good. */
    var root = document.documentElement;

    /* ---------- Notices menu item ----------
       notice-dates.js marks <html data-notices="on|off"> from today's date. While a
       notice is current the item jumps to the home page's Notice Board section;
       otherwise it opens /notices (which shows "No notices right now"). Runs before
       the jump and scroll-spy blocks below, which read the links' hrefs. */
    var noticesLink = document.querySelector('a[data-notices-link]');
    var noticesState = root.getAttribute('data-notices');
    if (noticesLink && noticesState) {
        var onHome = !!document.getElementById('notices');
        noticesLink.setAttribute('href', noticesState === 'on' ? (onHome ? '#notices' : '/#notices') : '/notices');
    }

    var useRealHeights = function () { root.classList.add('cv-off'); };
    document.addEventListener('click', function (event) {
        var link = event.target.closest && event.target.closest('a[href^="#"]');
        if (link && !/^#album-/.test(link.getAttribute('href'))) useRealHeights();
    }, true); // capture phase: runs before the browser starts the jump
    if (window.location.hash && !/^#album-/.test(window.location.hash)) {
        var hashTarget = document.getElementById(window.location.hash.slice(1));
        useRealHeights();
        if (hashTarget) hashTarget.scrollIntoView();
    }

    /* ---------- Logo: scroll to top ----------
       The header is position:sticky, so its own bounding box is always at
       y=0 once stuck — the browser's native #top anchor jump sees it as
       "already in view" and does nothing. Scroll explicitly instead. */
    var wordmark = document.querySelector('.wordmark');
    // Only on the home page: on /notices the logo is a normal link back home
    if (wordmark && wordmark.getAttribute('href') === '#top') {
        wordmark.addEventListener('click', function (event) {
            event.preventDefault();
            var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
            window.scrollTo({ top: 0, behavior: reduceMotion ? 'auto' : 'smooth' });
        });
    }

    /* ---------- Mobile nav ---------- */
    var navToggle = document.getElementById('navToggle');
    var primaryNav = document.getElementById('primaryNav');

    function closeNav() {
        if (!navToggle || !primaryNav) return;
        navToggle.setAttribute('aria-expanded', 'false');
        primaryNav.classList.remove('is-open');
    }

    function openNav() {
        if (!navToggle || !primaryNav) return;
        navToggle.setAttribute('aria-expanded', 'true');
        primaryNav.classList.add('is-open');
    }

    if (navToggle && primaryNav) {
        navToggle.addEventListener('click', function () {
            var expanded = navToggle.getAttribute('aria-expanded') === 'true';
            if (expanded) {
                closeNav();
            } else {
                openNav();
            }
        });

        primaryNav.querySelectorAll('a').forEach(function (link) {
            link.addEventListener('click', closeNav);
        });

        document.addEventListener('click', function (event) {
            if (navToggle.getAttribute('aria-expanded') !== 'true') return;
            if (primaryNav.contains(event.target) || navToggle.contains(event.target)) return;
            closeNav();
        });

        document.addEventListener('keydown', function (event) {
            if (event.key === 'Escape' && navToggle.getAttribute('aria-expanded') === 'true') {
                closeNav();
                navToggle.focus();
            }
        });
    }

    /* ---------- Nav: highlight the section in view ---------- */
    if (primaryNav && 'IntersectionObserver' in window) {
        var navLinks = Array.prototype.slice.call(primaryNav.querySelectorAll('.primary-nav-list a[href^="#"]'));
        var navLinkFor = {};
        navLinks.forEach(function (link) { navLinkFor[link.getAttribute('href').slice(1)] = link; });

        var sectionObserver = new IntersectionObserver(function (entries) {
            entries.forEach(function (entry) {
                if (!entry.isIntersecting) return;
                var current = navLinkFor[entry.target.id];
                navLinks.forEach(function (link) { link.classList.toggle('is-current', link === current); });
            });
        }, { rootMargin: '-45% 0px -50% 0px' });

        document.querySelectorAll('main > section').forEach(function (section) {
            sectionObserver.observe(section);
        });
    }

    /* ---------- Gallery albums (pop-up) ----------
       Album cards open a pop-up over the page showing that album's photos.
       The URL hash (#album-<name>) mirrors the open album, so shared links and
       the Back button work. Without JS the albums render inline in #gallery. */
    var gallery = document.getElementById('gallery');
    var albumModal = document.getElementById('albumModal');
    var albumModalBody = document.getElementById('albumModalBody');
    var albums = gallery ? Array.prototype.slice.call(gallery.querySelectorAll('.album')) : [];

    if (gallery && albumModal && albumModalBody && albums.length) {
        var albumPanel = albumModal.querySelector('.album-modal-panel');
        var albumTabs = Array.prototype.slice.call(albumModal.querySelectorAll('.album-tab'));
        var openAlbum = null;
        var openedFromPage = false;
        var albumReturnFocus = null;

        var albumById = function (id) {
            return albums.filter(function (album) { return album.id === id; })[0] || null;
        };

        albums.forEach(function (album) {
            var count = album.querySelectorAll('.gallery-item').length;
            var label = count === 0 ? 'Photos coming soon' : count + ' photo' + (count === 1 ? '' : 's');
            document.querySelectorAll('[data-album-count="' + album.id + '"]').forEach(function (el) {
                el.textContent = label;
            });

            // Give each album header a small copy of its card's illustration
            var cardArt = gallery.querySelector('.album-art[href="#' + album.id + '"] svg');
            var head = album.querySelector('.album-head');
            if (cardArt && head) {
                var art = document.createElement('span');
                art.className = 'album-head-art';
                art.setAttribute('aria-hidden', 'true');
                art.appendChild(cardArt.cloneNode(true));
                head.insertBefore(art, head.firstChild);
            }

            albumModalBody.appendChild(album);
        });
        var albumViews = gallery.querySelector('.album-views');
        if (albumViews) albumViews.parentNode.removeChild(albumViews);

        var showAlbum = function (album) {
            albums.forEach(function (a) { a.classList.toggle('is-active', a === album); });
            albumTabs.forEach(function (tab) {
                var isCurrent = tab.getAttribute('href') === '#' + album.id;
                tab.classList.toggle('is-current', isCurrent);
                if (isCurrent) tab.setAttribute('aria-current', 'true');
                else tab.removeAttribute('aria-current');
            });

            var title = album.querySelector('h3');
            if (title) albumPanel.setAttribute('aria-labelledby', title.id);
            albumModalBody.scrollTop = 0;

            if (!openAlbum) {
                albumReturnFocus = gallery.querySelector('.album-btn[href="#' + album.id + '"]');
                albumModal.hidden = false;
                document.body.style.overflow = 'hidden';
            }
            openAlbum = album;
            if (title) title.focus({ preventScroll: true });
        };

        var hideAlbum = function () {
            if (!openAlbum) return;
            openAlbum = null;
            openedFromPage = false;
            albumModal.hidden = true;
            document.body.style.overflow = '';
            if (albumReturnFocus) albumReturnFocus.focus({ preventScroll: true });
        };

        // X, backdrop, Esc and "All albums" all land back on the page with the album cards.
        var closeAlbum = function () {
            if (!openAlbum) return;
            if (openedFromPage) {
                history.back(); // undo the #album-… history entry; hashchange then hides the pop-up
            } else {
                // Arrived via a shared link: there's no page entry to go back to
                history.replaceState(null, '', window.location.pathname + window.location.search + '#gallery');
                hideAlbum();
                var picker = gallery.querySelector('.album-picker');
                if (picker) picker.scrollIntoView({ block: 'center' });
            }
        };

        var syncAlbumToHash = function () {
            var album = albumById(window.location.hash.slice(1));
            if (album) showAlbum(album);
            else hideAlbum();
        };

        gallery.querySelectorAll('a[href^="#album-"]').forEach(function (link) {
            link.addEventListener('click', function () { openedFromPage = true; });
        });

        // Switching albums inside the pop-up replaces the history entry instead of stacking them
        albumTabs.forEach(function (tab) {
            tab.addEventListener('click', function (event) {
                var album = albumById(tab.getAttribute('href').slice(1));
                if (!album) return;
                event.preventDefault();
                history.replaceState(null, '', '#' + album.id);
                showAlbum(album);
            });
        });

        albumModal.querySelectorAll('[data-album-close], .album-back').forEach(function (el) {
            el.addEventListener('click', function (event) {
                event.preventDefault();
                closeAlbum();
            });
        });

        document.addEventListener('keydown', function (event) {
            if (!openAlbum) return;
            var lightboxEl = document.getElementById('lightbox');
            if (lightboxEl && !lightboxEl.hidden) return; // the photo lightbox handles its own keys

            if (event.key === 'Escape') {
                closeAlbum();
            } else if (event.key === 'Tab') {
                var focusable = Array.prototype.slice.call(albumPanel.querySelectorAll('a[href], button')).filter(function (el) {
                    return el.getClientRects().length > 0;
                });
                if (!focusable.length) return;
                var first = focusable[0];
                var last = focusable[focusable.length - 1];
                if (event.shiftKey && (document.activeElement === first || !albumPanel.contains(document.activeElement))) {
                    event.preventDefault();
                    last.focus();
                } else if (!event.shiftKey && document.activeElement === last) {
                    event.preventDefault();
                    first.focus();
                }
            }
        });

        window.addEventListener('hashchange', syncAlbumToHash);
        syncAlbumToHash();
    }

    /* ---------- Gallery lightbox ----------
       Each [data-gallery-group] (the preview, or one album) is its own set:
       prev/next and the counter only move through the group that was clicked. */
    var lightbox = document.getElementById('lightbox');
    var lightboxCaption = document.getElementById('lightboxCaption');
    var lightboxCounter = document.getElementById('lightboxCounter');
    var lightboxImage = document.getElementById('lightboxImage');
    var lightboxVisual = document.getElementById('lightboxVisual');
    var lightboxPrev = document.getElementById('lightboxPrev');
    var lightboxNext = document.getElementById('lightboxNext');
    var activeItems = [];
    var currentIndex = 0;
    var lastFocusedTrigger = null;

    // Each photo has a 720px and a large copy, in AVIF (smaller) and WebP (see make-images.js).
    // A one-pixel AVIF tells us whether this browser shows AVIF; until it answers, WebP.
    var photoFormat = 'webp';
    var avifProbe = new Image();
    avifProbe.onload = function () { if (avifProbe.width > 0) photoFormat = 'avif'; };
    avifProbe.src = 'data:image/avif;base64,AAAAHGZ0eXBhdmlmAAAAAG1pZjFhdmlmbWlhZgAAANZtZXRhAAAAAAAAACFoZGxyAAAAAAAAAABwaWN0AAAAAAAAAAAAAAAAAAAAACJpbG9jAAAAAERAAAEAAQAAAAAA+gABAAAAAAAAAB0AAAAjaWluZgAAAAAAAQAAABVpbmZlAgAAAAABAABhdjAxAAAAAA5waXRtAAAAAAABAAAAVmlwcnAAAAA4aXBjbwAAAAxhdjFDgSACAAAAABRpc3BlAAAAAAAAAAEAAAABAAAAEHBpeGkAAAAAAwgICAAAABZpcG1hAAAAAAAAAAEAAQOBAgMAAAAlbWRhdBIACgc4AAaQENBpMhAcQmLk4AAWIgCQNZlG2Xsw';
    // Phones get the 720px copy (often already loaded for the tile), bigger screens the large one
    var LIGHTBOX_SIZES = '(max-width: 620px) 92vw, 1000px';

    function lightboxSources(item) {
        var file = item.getAttribute('data-file') || '';
        var match = file.match(/^(.*)-large\.webp$/);
        if (!match) return { src: file, srcset: '' };
        var base = match[1];
        var tile = item.querySelector('img');
        var w = tile ? parseInt(tile.getAttribute('width'), 10) : 0;
        var h = tile ? parseInt(tile.getAttribute('height'), 10) : 0;
        var largeWidth = w && h && h > w ? Math.round(1000 * w / h) : 1000; // the large copy fits in 1000 x 1000
        return {
            src: base + '-large.' + photoFormat,
            srcset: w ? base + '.' + photoFormat + ' ' + w + 'w, ' + base + '-large.' + photoFormat + ' ' + largeWidth + 'w' : ''
        };
    }

    // Give the photo its final on-screen size up front (the large copy, fitted into the panel
    // and 70% of the screen height, as style.css would), so the quick placeholder and the
    // sharp copy take exactly the same space and nothing jumps
    function sizeLightboxImage(item) {
        var tile = item.querySelector('img');
        var w = tile ? parseInt(tile.getAttribute('width'), 10) : 0;
        var h = tile ? parseInt(tile.getAttribute('height'), 10) : 0;
        if (!w || !h || !lightboxVisual) {
            lightboxImage.style.width = '';
            lightboxImage.style.height = '';
            return;
        }
        var ratio = w / h;
        var isPoster = item.hasAttribute('data-poster');
        // Notice posters: shown up to their own full width and as tall as the screen allows
        // (style.css keeps the same limits); photos: the large copy, 70% of the screen height
        var largeWidth = isPoster ? w : (h > w ? 1000 * ratio : 1000);
        var maxHeight = isPoster ? window.innerHeight - 190 : window.innerHeight * 0.7;
        var width = Math.min(largeWidth, lightboxVisual.clientWidth, maxHeight * ratio);
        lightboxImage.style.width = Math.round(width) + 'px';
        lightboxImage.style.height = Math.round(width / ratio) + 'px';
    }
    window.addEventListener('resize', function () {
        if (lightbox && !lightbox.hidden && activeItems[currentIndex]) sizeLightboxImage(activeItems[currentIndex]);
    });

    // Fetch the photos either side, so prev/next and swipes show them straight away
    function preloadAround(index) {
        if (activeItems.length < 2) return;
        [index - 1, index + 1].forEach(function (i) {
            var sources = lightboxSources(activeItems[(i + activeItems.length) % activeItems.length]);
            var img = new Image();
            img.sizes = LIGHTBOX_SIZES;
            if (sources.srcset) img.srcset = sources.srcset;
            img.src = sources.src;
        });
    }

    function showItem(index) {
        if (!activeItems.length) return;
        currentIndex = (index + activeItems.length) % activeItems.length;
        var item = activeItems[currentIndex];
        var caption = item.getAttribute('data-caption') || 'Photo';
        if (lightboxCaption) lightboxCaption.textContent = caption;
        if (lightboxCounter) {
            lightboxCounter.textContent = activeItems.length > 1 ? (currentIndex + 1) + ' / ' + activeItems.length : '';
        }
        if (lightboxImage && item.getAttribute('data-file')) {
            if (!lightbox.hidden) sizeLightboxImage(item); // openLightbox sizes it once shown
            var sources = lightboxSources(item);
            var tile = item.querySelector('img');
            var shown = function () { lightboxImage.classList.remove('is-loading'); };
            var showFull = function () {
                lightboxImage.onload = shown;
                lightboxImage.onerror = shown;
                lightboxImage.sizes = LIGHTBOX_SIZES;
                lightboxImage.srcset = sources.srcset;
                lightboxImage.src = sources.src;
                if (lightboxImage.complete && lightboxImage.naturalWidth) shown();
            };
            lightboxImage.alt = tile ? tile.alt : caption;
            if (tile && tile.complete && tile.naturalWidth && tile.currentSrc) {
                // Show the tile's picture (already downloaded) at once, then swap in the sharper
                // copy as soon as it has arrived, so opening a photo never waits on the network
                lightboxImage.classList.remove('is-loading');
                lightboxImage.removeAttribute('srcset');
                lightboxImage.onload = null;
                lightboxImage.src = tile.currentSrc;
                var full = new Image();
                full.sizes = LIGHTBOX_SIZES;
                full.onload = function () { if (activeItems[currentIndex] === item) showFull(); };
                if (sources.srcset) full.srcset = sources.srcset;
                full.src = sources.src;
            } else {
                // No tile picture yet: fade the photo in once it has loaded (style.css)
                lightboxImage.classList.add('is-loading');
                showFull();
            }
        }
        preloadAround(currentIndex);
    }

    function openLightbox(trigger) {
        if (!lightbox) return;
        var group = trigger.closest('[data-gallery-group]') || document;
        activeItems = Array.prototype.slice.call(group.querySelectorAll('.gallery-item'));
        lastFocusedTrigger = trigger;
        lightbox.classList.toggle('lightbox--poster', trigger.hasAttribute('data-poster'));

        var isSingle = activeItems.length < 2;
        if (lightboxPrev) lightboxPrev.hidden = isSingle;
        if (lightboxNext) lightboxNext.hidden = isSingle;

        showItem(activeItems.indexOf(trigger));
        lightbox.hidden = false;
        sizeLightboxImage(trigger);
        document.body.style.overflow = 'hidden';
        var firstFocus = isSingle ? lightbox.querySelector('.lightbox-close') : lightboxPrev;
        if (firstFocus) firstFocus.focus();
    }

    function closeLightbox() {
        if (!lightbox) return;
        lightbox.hidden = true;
        // Keep the page locked if the lightbox was opened from inside the album pop-up
        var albumStillOpen = document.querySelector('.album-modal:not([hidden])');
        document.body.style.overflow = albumStillOpen ? 'hidden' : '';
        if (lastFocusedTrigger) lastFocusedTrigger.focus();
    }

    document.querySelectorAll('.gallery-item').forEach(function (item) {
        item.addEventListener('click', function () {
            openLightbox(item);
        });
    });

    if (lightbox) {
        lightbox.querySelectorAll('[data-close]').forEach(function (el) {
            el.addEventListener('click', closeLightbox);
        });

        if (lightboxPrev) lightboxPrev.addEventListener('click', function () { showItem(currentIndex - 1); lightboxPrev.focus(); });
        if (lightboxNext) lightboxNext.addEventListener('click', function () { showItem(currentIndex + 1); lightboxNext.focus(); });

        // Swipe left/right on touch screens: the photo follows the finger, then the
        // next one fades in (or it slides back if the swipe was too short)
        if (lightboxVisual && lightboxImage) {
            var touchStartX = null;
            var touchStartY = null;
            var dragging = false;
            var resetDrag = function () {
                dragging = false;
                lightboxImage.classList.remove('is-dragging');
                lightboxImage.style.transform = '';
            };
            lightboxVisual.addEventListener('touchstart', function (event) {
                if (event.touches.length !== 1) return;
                touchStartX = event.touches[0].clientX;
                touchStartY = event.touches[0].clientY;
            }, { passive: true });
            lightboxVisual.addEventListener('touchmove', function (event) {
                if (touchStartX === null || activeItems.length < 2 || event.touches.length !== 1) return;
                var dx = event.touches[0].clientX - touchStartX;
                var dy = event.touches[0].clientY - touchStartY;
                if (!dragging && Math.abs(dx) > 8 && Math.abs(dx) > Math.abs(dy)) {
                    dragging = true;
                    lightboxImage.classList.add('is-dragging');
                }
                if (dragging) lightboxImage.style.transform = 'translateX(' + dx + 'px)';
            }, { passive: true });
            lightboxVisual.addEventListener('touchend', function (event) {
                if (touchStartX === null) return;
                var dx = event.changedTouches[0].clientX - touchStartX;
                var dy = event.changedTouches[0].clientY - touchStartY;
                touchStartX = null;
                resetDrag();
                if (activeItems.length > 1 && Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy)) {
                    showItem(currentIndex + (dx < 0 ? 1 : -1));
                }
            });
            lightboxVisual.addEventListener('touchcancel', function () { touchStartX = null; resetDrag(); });
        }

        document.addEventListener('keydown', function (event) {
            if (lightbox.hidden) return;
            if (event.key === 'Escape') {
                closeLightbox();
            } else if (event.key === 'ArrowLeft') {
                showItem(currentIndex - 1);
            } else if (event.key === 'ArrowRight') {
                showItem(currentIndex + 1);
            } else if (event.key === 'Tab') {
                var focusable = lightbox.querySelectorAll('button:not([hidden])');
                if (!focusable.length) return;
                var first = focusable[0];
                var last = focusable[focusable.length - 1];
                if (event.shiftKey && document.activeElement === first) {
                    event.preventDefault();
                    last.focus();
                } else if (!event.shiftKey && document.activeElement === last) {
                    event.preventDefault();
                    first.focus();
                }
            }
        });
    }

    /* ---------- "Read more" pop-ups on learning cards ----------
       THE ONE PLACE FOR THE POP-UP WORDING. Each entry is keyed by the card's
       data-more attribute in index.html. To give another card (e.g. Karate) a
       pop-up: add an entry here, then add data-more="<key>" and the hidden
       .learn-more button to that card. Optional fields can simply be left out.
       Use the provider's exact wording; don't add claims, prices or times. */
    var MORE_INFO = {
        coding: {
            title: 'Coding Classes with AlgoBuddy',
            label: 'For ages 6 to 10',
            image: 'assets/images/offer-coding-algobuddy-1100.webp',
            imageSrcset: 'assets/images/offer-coding-algobuddy.webp 600w, assets/images/offer-coding-algobuddy-1100.webp 1100w',
            imageAlt: 'Coding Classes for ages 6 to 10 with AlgoBuddy, beside a child in a blue shirt.',
            imageWidth: 1100,
            imageHeight: 758,
            intro: 'Discover the world of coding through play!',
            text: 'Children use tablets to code AlgoBuddy, a friendly robot. They learn to make it move, light up, make sounds and respond to a sensor.',
            stepsTitle: 'How it works',
            steps: ['Build commands', 'Press play', 'Make it move, light up and make sounds', 'Respond to a sensor'],
            runBy: { name: 'Phillip Kapia', org: 'Young Engineers Oshana' },
            contact: {
                name: 'Phillip Kapia',
                whatsapp: '264814305788',       // country code first, no "+" or spaces
                phone: '+264814305788',
                phoneText: '+264 81 430 5788',
                email: 'phillipkapia@youngengineersnamibia.com', // shown as text only, no link (Sean, 2026-11-26)
                facebook: { url: 'https://www.facebook.com/youngengineersoshana', text: 'youngengineersoshana' }
            }
        }
    };

    var moreModal = document.getElementById('moreModal');
    var moreBody = document.getElementById('moreBody');
    var morePanel = moreModal ? moreModal.querySelector('.more-panel') : null;

    if (moreModal && moreBody && morePanel) {
        var moreTrigger = null;
        var moreCloseTimer = null;
        var moreReduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

        // Small helper: make an element with optional class and text
        var make = function (tag, className, text) {
            var el = document.createElement(tag);
            if (className) el.className = className;
            if (text) el.textContent = text;
            return el;
        };
        var contactLine = function (label, link) {
            var li = make('li');
            li.appendChild(make('span', 'more-label', label + ': '));
            li.appendChild(link);
            return li;
        };
        var externalLink = function (href, text, srText) {
            var a = make('a', null, text);
            a.href = href;
            a.target = '_blank';
            a.rel = 'noopener noreferrer';
            a.appendChild(make('span', 'sr-only', srText || ' (opens in a new tab)'));
            return a;
        };

        var renderMore = function (info) {
            moreBody.textContent = '';
            if (info.image) {
                var img = make('img', 'more-photo');
                img.src = info.image;
                if (info.imageSrcset) {
                    img.srcset = info.imageSrcset;
                    img.sizes = '(min-width: 600px) 560px, 100vw';
                }
                img.alt = info.imageAlt || '';
                if (info.imageWidth) { img.width = info.imageWidth; img.height = info.imageHeight; }
                img.decoding = 'async';
                img.setAttribute('draggable', 'false');
                moreBody.appendChild(img);
            }
            var content = make('div', 'more-content');
            var title = make('h2', null, info.title);
            title.id = 'moreTitle';
            title.tabIndex = -1;
            content.appendChild(title);
            if (info.label) content.appendChild(make('p', 'location-tag', info.label));
            if (info.intro) content.appendChild(make('p', 'more-intro', info.intro));
            if (info.text) content.appendChild(make('p', null, info.text));
            if (info.steps && info.steps.length) {
                content.appendChild(make('h3', null, info.stepsTitle || 'How it works'));
                var ol = make('ol', 'more-steps');
                info.steps.forEach(function (step) { ol.appendChild(make('li', null, step)); });
                content.appendChild(ol);
            }
            if (info.runBy) {
                var runBy = make('p', null, 'Classes run by ');
                runBy.appendChild(make('strong', null, info.runBy.name));
                runBy.appendChild(document.createTextNode(info.runBy.org ? ', ' + info.runBy.org : ''));
                content.appendChild(runBy);
            }
            var c = info.contact;
            if (c) {
                content.appendChild(make('h3', null, 'Contact'));
                var list = make('ul', 'more-contact');
                if (c.name) list.appendChild(make('li', 'more-name', c.name));
                if (c.whatsapp) list.appendChild(contactLine('WhatsApp', externalLink('https://wa.me/' + c.whatsapp, c.phoneText)));
                if (c.phone) {
                    var tel = make('a', null, c.phoneText);
                    tel.href = 'tel:' + c.phone;
                    list.appendChild(contactLine('Phone', tel));
                }
                if (c.email) list.appendChild(contactLine('Email', make('span', 'more-email', c.email)));
                if (c.facebook) list.appendChild(contactLine('Facebook', externalLink(c.facebook.url, c.facebook.text)));
                content.appendChild(list);
            }
            moreBody.appendChild(content);
        };

        var openMore = function (card, trigger) {
            var info = MORE_INFO[card.getAttribute('data-more')];
            if (!info) return;
            window.clearTimeout(moreCloseTimer);
            moreModal.classList.remove('is-closing');
            // The pop-up takes the card's own accent colour
            var accent = (card.className.match(/accent-[a-z]+/) || [''])[0];
            morePanel.className = 'album-modal-panel more-panel ' + accent;
            renderMore(info);
            moreTrigger = trigger;
            moreModal.hidden = false;
            document.body.style.overflow = 'hidden';
            moreBody.scrollTop = 0;
            document.getElementById('moreTitle').focus({ preventScroll: true });
        };

        var closeMore = function () {
            if (moreModal.hidden || moreModal.classList.contains('is-closing')) return;
            var finish = function () {
                window.clearTimeout(moreCloseTimer);
                moreModal.removeEventListener('animationend', onEnd);
                moreModal.classList.remove('is-closing');
                moreModal.hidden = true;
                document.body.style.overflow = '';
                if (moreTrigger) moreTrigger.focus({ preventScroll: true });
            };
            var onEnd = function (event) { if (event.target === morePanel) finish(); };
            if (moreReduceMotion.matches) { finish(); return; }
            moreModal.classList.add('is-closing');
            moreModal.addEventListener('animationend', onEnd);
            moreCloseTimer = window.setTimeout(finish, 250); // in case the animation never runs
        };

        document.querySelectorAll('.learn-card[data-more]').forEach(function (card) {
            var button = card.querySelector('.learn-more');
            if (!button || !MORE_INFO[card.getAttribute('data-more')]) return;
            button.hidden = false; // without JavaScript the button stays hidden
            button.addEventListener('click', function () { openMore(card, button); });
        });

        moreModal.querySelectorAll('[data-more-close]').forEach(function (el) {
            el.addEventListener('click', closeMore);
        });

        document.addEventListener('keydown', function (event) {
            if (moreModal.hidden) return;
            if (event.key === 'Escape') {
                closeMore();
            } else if (event.key === 'Tab') {
                var focusable = Array.prototype.slice.call(morePanel.querySelectorAll('a[href], button')).filter(function (el) {
                    return el.getClientRects().length > 0;
                });
                if (!focusable.length) return;
                var first = focusable[0];
                var last = focusable[focusable.length - 1];
                if (event.shiftKey && (document.activeElement === first || !morePanel.contains(document.activeElement) || document.activeElement.id === 'moreTitle')) {
                    event.preventDefault();
                    last.focus();
                } else if (!event.shiftKey && document.activeElement === last) {
                    event.preventDefault();
                    first.focus();
                }
            }
        });
    }

    /* ---------- Photo protection ----------
       Stops casual saving: no right-click menu on pictures (text, links and
       forms keep theirs) and no dragging pictures out of the page. The CSS
       does the rest (no long-press "Save image" menu, a clear layer over gallery
       and lightbox photos). A screenshot can't be prevented; this only makes
       saving less easy. */
    var protectedSelector = 'img, .gallery-item, .lightbox-visual';
    document.querySelectorAll('img').forEach(function (img) {
        img.setAttribute('draggable', 'false');
    });
    document.addEventListener('contextmenu', function (event) {
        if (event.target.closest && event.target.closest(protectedSelector)) event.preventDefault();
    });
    document.addEventListener('dragstart', function (event) {
        if (event.target.closest && event.target.closest(protectedSelector)) event.preventDefault();
    });

    /* ---------- Motion: scroll reveals, count-up stats, doodles ----------
       All of it is skipped for visitors who prefer reduced motion (and in
       browsers without IntersectionObserver), so nothing is ever left hidden. */
    var motionOk = 'IntersectionObserver' in window &&
        !window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (motionOk) {
        // Scroll reveal: elements fade/slide in as they enter the screen.
        // Cards "pop"; everything else slides up. Siblings are staggered.
        var popSelector = '.offer-card, .learn-card, .album-card, .download-card, .location-card, .stat, .since-badge';
        var revealTargets = Array.prototype.slice.call(document.querySelectorAll(
            'main .section-heading, main .section-copy, main .art-frame, .hero-visual, .gallery-preview, .founder-photo, .founder-letter, ' +
            '.album-picker-heading, .downloads-group-title, .enquiry-form, ' + popSelector
        ));

        var revealObserver = new IntersectionObserver(function (entries) {
            entries.forEach(function (entry) {
                if (!entry.isIntersecting) return;
                entry.target.classList.add('is-visible');
                revealObserver.unobserve(entry.target);
            });
        }, { rootMargin: '0px 0px -8% 0px', threshold: 0.12 });

        revealTargets.forEach(function (el) {
            var isCard = el.matches(popSelector);
            if (isCard) {
                // Stagger cards by their position in the row (wraps after 4 so late cards don't lag)
                var index = Array.prototype.indexOf.call(el.parentNode.children, el);
                el.style.setProperty('--reveal-delay', (index % 4) * 0.09 + 's');
                el.classList.add('reveal--pop');
            }
            el.classList.add('reveal');
            revealObserver.observe(el);
        });

        // Stats: count up from zero the first time they scroll into view
        var counters = document.querySelectorAll('[data-count]');
        if (counters.length) {
            var countObserver = new IntersectionObserver(function (entries) {
                entries.forEach(function (entry) {
                    if (!entry.isIntersecting) return;
                    countObserver.unobserve(entry.target);
                    var el = entry.target;
                    var target = parseInt(el.getAttribute('data-count'), 10);
                    if (isNaN(target)) return; // placeholder such as [XX]: leave the text alone
                    var duration = 1100;
                    var startTime = null;
                    el.textContent = '0';
                    var tick = function (now) {
                        if (startTime === null) startTime = now;
                        var progress = Math.min((now - startTime) / duration, 1);
                        var eased = 1 - Math.pow(1 - progress, 3);
                        el.textContent = Math.round(target * eased);
                        if (progress < 1) window.requestAnimationFrame(tick);
                    };
                    window.requestAnimationFrame(tick);
                });
            }, { threshold: 0.6 });
            counters.forEach(function (el) { countObserver.observe(el); });
        }

        // Photos fade in softly once loaded (on their pale placeholder) instead of
        // popping in line by line. Only lazy-loaded pictures, so the hero is never held back.
        root.classList.add('img-fade');
        document.querySelectorAll('img[loading="lazy"]:not(.doodle)').forEach(function (img) {
            var loaded = function () { img.classList.add('is-loaded'); };
            if (img.complete) loaded(); // already loaded (or broken): show it now
            else {
                img.addEventListener('load', loaded);
                img.addEventListener('error', loaded);
            }
        });

        // Doodles: only animate the ones in sections that are on screen
        var doodleLayers = document.querySelectorAll('.doodle-layer');
        if (doodleLayers.length) {
            var doodleObserver = new IntersectionObserver(function (entries) {
                entries.forEach(function (entry) {
                    entry.target.classList.toggle('is-paused', !entry.isIntersecting);
                });
            }, { rootMargin: '80px 0px' });
            doodleLayers.forEach(function (layer) { doodleObserver.observe(layer); });
        }
    }

    /* ---------- Email: Copy buttons and Gmail links ----------
       Nothing on the site opens a mail app: a mailto: link lands in whatever
       app the device has (often none on phones), and on phones the Gmail app
       swallows Gmail web links and drops the address and message. So the
       address is shown with a Copy button everywhere, and on computers only
       (.desktop-only in style.css) [data-gmail] links open Gmail's compose
       page in a new tab, addressed and ready. */
    var gmailLink = function (subject, body) {
        var url = 'https://mail.google.com/mail/?view=cm&fs=1&to=' + encodeURIComponent(EMAIL_ADDRESS) +
            '&su=' + encodeURIComponent(subject || EMAIL_SUBJECT);
        if (body) url += '&body=' + encodeURIComponent(body);
        return url;
    };
    document.querySelectorAll('a[data-gmail]').forEach(function (link) {
        link.href = gmailLink(link.getAttribute('data-gmail-subject'));
    });

    var copyStatus = document.getElementById('copyStatus');
    document.querySelectorAll('[data-copy-email]').forEach(function (button) {
        var label = button.innerHTML;
        var timer = null;
        var announce = function (text) { if (copyStatus) copyStatus.textContent = text; };

        button.addEventListener('click', function () {
            var copied = function () {
                window.clearTimeout(timer);
                button.textContent = 'Copied!';
                announce('Email address copied');
                timer = window.setTimeout(function () {
                    button.innerHTML = label;
                    announce('');
                }, 2000);
            };
            var selectAddress = function () {
                // Copying isn't allowed here: select the address so it can be copied by hand
                var address = button.closest('li, p').querySelector('[data-email-address]');
                if (!address) return;
                var range = document.createRange();
                range.selectNodeContents(address);
                var selection = window.getSelection();
                selection.removeAllRanges();
                selection.addRange(range);
                announce('Email address selected. Use your device\'s copy option.');
            };
            if (navigator.clipboard && window.isSecureContext) {
                navigator.clipboard.writeText(EMAIL_ADDRESS).then(copied, selectAddress);
            } else {
                selectAddress();
            }
        });
    });

    /* ---------- Enquiry form ----------
       Nothing is sent from the site itself. "Send on WhatsApp" (the submit
       button) opens a WhatsApp chat with the message written out; "Send via
       Gmail" (computers only) opens Gmail's compose page with the same message. */
    var enquiryForm = document.getElementById('enquiryForm');
    if (enquiryForm) {
        var formNote = document.getElementById('formNote');
        var formNoteDefault = formNote ? formNote.textContent : '';
        var requiredFields = [document.getElementById('parentName'), document.getElementById('enquiryMessage')];

        // Returns the message text, or null (and points at the empty field) if something is missing
        var composeEnquiry = function () {
            var missing = requiredFields.filter(function (field) { return !field.value.trim(); });
            requiredFields.forEach(function (field) {
                if (missing.indexOf(field) > -1) field.setAttribute('aria-invalid', 'true');
                else field.removeAttribute('aria-invalid');
            });
            if (missing.length) {
                if (formNote) formNote.textContent = 'Please add your name and a message first.';
                missing[0].focus();
                return null;
            }
            if (formNote) formNote.textContent = formNoteDefault;

            var childName = document.getElementById('childName').value.trim();
            return [
                'Hi Leer Speel-Speel, I\'d like to ask about enrolment.',
                '',
                'Parent/guardian: ' + requiredFields[0].value.trim(),
                childName ? 'Child: ' + childName : null,
                '',
                requiredFields[1].value.trim()
            ].filter(function (line) { return line !== null; }).join('\n');
        };

        requiredFields.forEach(function (field) {
            field.addEventListener('input', function () {
                if (field.value.trim()) field.removeAttribute('aria-invalid');
            });
        });

        enquiryForm.addEventListener('submit', function (event) {
            event.preventDefault();
            var text = composeEnquiry();
            if (text) window.open(whatsappLink(text), '_blank', 'noopener');
        });

        var enquiryGmail = document.getElementById('enquiryGmail');
        if (enquiryGmail) {
            enquiryGmail.addEventListener('click', function () {
                var text = composeEnquiry();
                if (text) window.open(gmailLink('Enrolment enquiry from the LSS website', text), '_blank', 'noopener');
            });
        }
    }
})();
