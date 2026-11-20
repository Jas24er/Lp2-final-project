/**
 * stoNcks UI & Motion Engine
 * Follows impeccable, emil-design-eng, animate, choreograph, mobile-native & gsap-core
 */
(function () {
    'use strict';

    /* =========================================
       1. Toast Notification System (Sonner-style)
       ========================================= */
    function ensureToastStack() {
        let stack = document.getElementById('toastStack');
        if (!stack) {
            stack = document.createElement('div');
            stack.id = 'toastStack';
            stack.className = 'toast-stack';
            stack.setAttribute('aria-live', 'polite');
            stack.setAttribute('aria-atomic', 'true');
            document.body.appendChild(stack);
        }
        return stack;
    }

    window.mostrarToast = function (mensaje, tipo) {
        const stack = ensureToastStack();
        const toast = document.createElement('div');
        const variant = tipo || 'info';
        const iconMap = {
            success: 'fa-circle-check',
            error: 'fa-circle-exclamation',
            warn: 'fa-triangle-exclamation',
            info: 'fa-circle-info'
        };
        toast.className = 'toast toast-' + variant;
        toast.setAttribute('role', 'status');

        const icon = document.createElement('i');
        icon.className = 'fa-solid ' + (iconMap[variant] || iconMap.info);
        icon.setAttribute('aria-hidden', 'true');

        const text = document.createElement('span');
        text.textContent = mensaje;

        const closeBtn = document.createElement('button');
        closeBtn.type = 'button';
        closeBtn.className = 'toast-close';
        closeBtn.setAttribute('aria-label', 'Cerrar notificación');
        closeBtn.innerHTML = '&times;';

        toast.appendChild(icon);
        toast.appendChild(text);
        toast.appendChild(closeBtn);
        stack.appendChild(toast);

        requestAnimationFrame(function () {
            toast.classList.add('visible');
        });

        let removed = false;
        function dismiss() {
            if (removed) return;
            removed = true;
            toast.classList.remove('visible');
            toast.classList.add('leaving');
            setTimeout(function () {
                if (toast.parentNode) toast.parentNode.removeChild(toast);
            }, 320);
        }

        closeBtn.addEventListener('click', dismiss);
        setTimeout(dismiss, 3400);
    };

    /* =========================================
       2. Modals (animated enter/exit + a11y)
       ========================================= */
    let lastTriggerEl = null;

    window.abrirModal = function (id) {
        const el = document.getElementById(id);
        if (!el) return;
        lastTriggerEl = document.activeElement;
        el.classList.remove('closing');
        el.classList.add('open');
        document.body.style.overflow = 'hidden';

        const focusable = el.querySelector(
            'input:not([type="hidden"]):not([readonly]), select, textarea, button:not(.modal-close)'
        );
        if (focusable) {
            setTimeout(function () { focusable.focus(); }, 90);
        }
    };

    window.cerrarModal = function (id) {
        const el = document.getElementById(id);
        if (!el || !el.classList.contains('open')) return;
        el.classList.add('closing');
        el.classList.remove('open');

        setTimeout(function () {
            el.classList.remove('closing');
            if (!document.querySelector('.modal-backdrop.open')) {
                document.body.style.overflow = '';
            }
            if (lastTriggerEl && typeof lastTriggerEl.focus === 'function') {
                lastTriggerEl.focus();
                lastTriggerEl = null;
            }
        }, 180);
    };

    document.addEventListener('click', function (e) {
        if (e.target.classList && e.target.classList.contains('modal-backdrop') && e.target.classList.contains('open')) {
            window.cerrarModal(e.target.id);
        }
    });

    document.addEventListener('keydown', function (e) {
        if (e.key === 'Escape') {
            document.querySelectorAll('.modal-backdrop.open').forEach(function (m) {
                window.cerrarModal(m.id);
            });
            return;
        }

        // "/" focuses search box on operate pages when not typing in an input
        if (e.key === '/' && !e.ctrlKey && !e.metaKey && !e.altKey) {
            const tag = (document.activeElement && document.activeElement.tagName) || '';
            if (tag !== 'INPUT' && tag !== 'TEXTAREA' && tag !== 'SELECT') {
                const search = document.querySelector('.search-box input[name="buscar"]');
                if (search) {
                    e.preventDefault();
                    search.focus();
                    search.select();
                }
            }
        }
    });

    /* =========================================
       3. DOM Ready Behaviors + GSAP Choreography
       ========================================= */
    document.addEventListener('DOMContentLoaded', function () {
        // Password visibility toggles
        document.querySelectorAll('[data-toggle-pass]').forEach(function (btn) {
            btn.addEventListener('click', function () {
                const targetId = btn.getAttribute('data-toggle-pass');
                const input = document.getElementById(targetId);
                if (!input) return;
                const isHidden = input.type === 'password';
                input.type = isHidden ? 'text' : 'password';
                btn.setAttribute('aria-label', isHidden ? 'Ocultar contraseña' : 'Mostrar contraseña');
                btn.innerHTML = isHidden
                    ? '<i class="fa-solid fa-eye-slash" aria-hidden="true"></i>'
                    : '<i class="fa-solid fa-eye" aria-hidden="true"></i>';
            });
        });

        // Flash dismiss buttons
        document.querySelectorAll('.flash-close').forEach(function (btn) {
            btn.addEventListener('click', function () {
                const flash = btn.closest('.flash');
                if (!flash) return;
                flash.classList.add('flash-hiding');
                setTimeout(function () { flash.remove(); }, 200);
            });
        });

        // Mobile nav toggle
        const navToggle = document.getElementById('navToggle');
        const navGlobal = document.getElementById('navGlobal');
        if (navToggle && navGlobal) {
            navToggle.addEventListener('click', function () {
                const open = navGlobal.classList.toggle('open');
                navToggle.setAttribute('aria-expanded', open ? 'true' : 'false');
                navToggle.innerHTML = open
                    ? '<i class="fa-solid fa-xmark" aria-hidden="true"></i>'
                    : '<i class="fa-solid fa-bars" aria-hidden="true"></i>';
            });
        }

        // Prevent double submission on POST forms with loading feedback
        document.querySelectorAll('form[method="post"]').forEach(function (form) {
            form.addEventListener('submit', function () {
                const btn = form.querySelector('button[type="submit"]:not(.btn-logout)');
                if (!btn || btn.dataset.submitting === '1') return;
                btn.dataset.submitting = '1';
                btn.classList.add('is-loading');
                const icon = btn.querySelector('i');
                if (icon) {
                    icon.dataset.origClass = icon.className;
                    icon.className = 'fa-solid fa-spinner fa-spin';
                }
            });
        });

        window.addEventListener('pageshow', function (event) {
            if (!event.persisted) return;
            document.querySelectorAll('button.is-loading').forEach(function (btn) {
                btn.dataset.submitting = '0';
                btn.classList.remove('is-loading');
                const icon = btn.querySelector('i');
                if (icon && icon.dataset.origClass) {
                    icon.className = icon.dataset.origClass;
                }
            });
        });

        // GSAP Orchestration (strictly respects prefers-reduced-motion)
        if (typeof window.gsap !== 'undefined') {
            const mm = window.gsap.matchMedia();

            mm.add({
                reduceMotion: '(prefers-reduced-motion: reduce)',
                animateOk: '(prefers-reduced-motion: no-preference)'
            }, function (context) {
                const reduce = context.conditions.reduceMotion;

                // Auth split-screen focal entrance
                const authCard = document.querySelector('.auth-card');
                const showcaseItems = document.querySelectorAll('.showcase-brand, .showcase-body h2, .showcase-body p, .showcase-list li');
                if (authCard) {
                    if (reduce) {
                        window.gsap.fromTo(authCard, { opacity: 0 }, { opacity: 1, duration: 0.2, clearProps: 'opacity' });
                    } else {
                        if (showcaseItems.length > 0) {
                            window.gsap.from(showcaseItems, {
                                y: 12,
                                opacity: 0,
                                duration: 0.45,
                                stagger: 0.055,
                                ease: 'power3.out',
                                clearProps: 'transform,opacity'
                            });
                        }
                        window.gsap.from(authCard, {
                            y: 14,
                            scale: 0.985,
                            opacity: 0,
                            duration: 0.42,
                            ease: 'power3.out',
                            clearProps: 'transform,opacity'
                        });
                    }
                }

                // Dashboard panel entrance (only on home dashboard grid)
                const dashCards = document.querySelectorAll('.dashboard-grid > .card');
                if (dashCards.length > 0) {
                    if (reduce) {
                        window.gsap.fromTo(dashCards, { opacity: 0 }, { opacity: 1, duration: 0.18, clearProps: 'opacity' });
                    } else {
                        window.gsap.from(dashCards, {
                            y: 12,
                            opacity: 0,
                            duration: 0.36,
                            stagger: 0.045,
                            ease: 'power3.out',
                            clearProps: 'transform,opacity'
                        });
                    }
                }

                // Catalog cards stagger (capped to first 8 cards, total < 280ms)
                const catalogCards = Array.prototype.slice.call(document.querySelectorAll('.catalog-grid .product-card'), 0, 8);
                if (catalogCards.length > 0 && !reduce) {
                    window.gsap.from(catalogCards, {
                        y: 10,
                        opacity: 0,
                        duration: 0.3,
                        stagger: { each: 0.03, from: 'start' },
                        ease: 'power2.out',
                        clearProps: 'transform,opacity'
                    });
                }

                // KPI numeric count-up (home & movimientos)
                document.querySelectorAll('.kpi-value[data-count]').forEach(function (el) {
                    const targetVal = parseInt(el.getAttribute('data-count'), 10);
                    const prefix = el.getAttribute('data-prefix') || '';
                    if (isNaN(targetVal)) return;
                    if (reduce || targetVal === 0) {
                        el.textContent = prefix + targetVal;
                        return;
                    }
                    const state = { val: 0 };
                    window.gsap.to(state, {
                        val: targetVal,
                        duration: 0.65,
                        ease: 'power2.out',
                        onUpdate: function () {
                            el.textContent = prefix + Math.round(state.val);
                        }
                    });
                });

                // Stock health bar width reveal
                const healthFills = document.querySelectorAll('.stock-health-seg[data-pct]');
                if (healthFills.length > 0) {
                    healthFills.forEach(function (seg) {
                        const pct = parseFloat(seg.getAttribute('data-pct')) || 0;
                        if (reduce) {
                            seg.style.width = pct + '%';
                        } else {
                            window.gsap.fromTo(seg, { width: '0%' }, { width: pct + '%', duration: 0.6, ease: 'power3.out' });
                        }
                    });
                }
            });
        }
    });
})();
