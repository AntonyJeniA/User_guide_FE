/**
 * User Guide App - Professional Onboarding (Frontend Only)
 */

class UserGuideApp {
    constructor() {
        // --- CONFIGURATION ---
        // Adjust this path if your backend is hosted on a different URL/port
        // Absolute path to the Backend running on port 8085
        this.API_URL = 'https://dev.mnserviceproviders.com/api/user_guided_tour/get_guides.php';

        this.objectives = [];
        this.currentGuide = null;
        this.activities = [];
        this.activeStepIndex = 0;
        this.isWorkflowActive = false;

        this.init();
    }

    async init() {
        await this.fetchObjectives();
        this.renderSidebar();


        window.addEventListener('resize', () => {
            if (this.isWorkflowActive) this.updateStepProgress();
        });

        // Search Logic
        document.getElementById('guide-search')?.addEventListener('input', (e) => {
            this.renderSidebar(e.target.value);
        });

        // Update spotlight on scroll (especially important for mobile)
        window.addEventListener('scroll', () => {
            if (this.isWorkflowActive) this.updateStepProgress(true);
        }, true);

        // Mobile Sidebar Toggle
        document.querySelector('.nav-toggle-btn')?.addEventListener('click', () => this.toggleSidebar());

        // Keyboard Shortcuts
        window.addEventListener('keydown', (e) => {
            if (!this.isWorkflowActive) return;

            if (e.key === 'Enter') {
                e.preventDefault();
                this.nextStep();
            } else if (e.key === 'Escape') {
                e.preventDefault();
                this.skipOnboarding();
            }
        });

        // 🚀 SMART AUTO-NEXT LOGIC
        document.addEventListener('change', (e) => {
            if (!this.isWorkflowActive) return;

            const currentActivity = this.activities[this.activeStepIndex];
            if (e.target.id === currentActivity.target_id) {
                // Blur and reset focus to close mobile native selectors/keyboards
                e.target.blur();

                // Extra safety for mobile: focus nothing to force picker dismissal
                if (window.innerWidth <= 1024) {
                    document.activeElement?.blur();
                }

                // Advance slightly after selection confirmation (600ms for comfort)
                setTimeout(() => {
                    if (this.isWorkflowActive) this.nextStep();
                }, 600);
            }
        });
    }

    toggleSidebar() {
        document.querySelector('.sidebar').classList.toggle('active');
    }

    toggleActivityList() {
        const switchEl = document.getElementById('onboarding-hud-switch');
        if (switchEl) {
            switchEl.checked = !switchEl.checked;
            this.toggleHUD(switchEl.checked);
        }
    }

    toggleHUD(isVisible) {
        const menu = document.getElementById('activity-menu');
        if (isVisible) {
            menu.classList.remove('minimized');
        } else {
            menu.classList.add('minimized');
        }
    }

    async fetchObjectives() {
        try {
            console.log('📡 Fetching objectives from:', this.API_URL);
            const response = await fetch(this.API_URL, {
                method: 'GET',
                mode: 'cors',
                headers: { 'Accept': 'application/json' }
            });

            if (response.ok) {
                const data = await response.json();
                if (Array.isArray(data)) {
                    this.objectives = data;
                    console.log('✅ Objectives loaded from Database:', this.objectives.length);
                } else {
                    console.error('❌ Data is not an array:', data);
                    this.objectives = [];
                }
            } else {
                throw new Error(`Backend Server Error: ${response.status}`);
            }
        } catch (error) {
            console.error('❌ Connection Error:', error.message);
            this.objectives = [];
        }
    }


    renderSidebar(filter = '') {
        const listContainer = document.getElementById('guide-list');
        listContainer.innerHTML = '';

        const filtered = this.objectives.filter(obj =>
            obj.objective.toLowerCase().includes(filter.toLowerCase()) ||
            obj.code.toLowerCase().includes(filter.toLowerCase())
        );

        if (filtered.length === 0) {
            listContainer.innerHTML = `<p style="padding: 20px; color: var(--text-muted); font-size: 13px;">No guides found for "${filter}"</p>`;
            return;
        }

        filtered.forEach((obj, idx) => {
            const item = document.createElement('div');
            item.className = 'guide-item';

            // Highlight the first available guide as the "Starting Point" if none selected
            if (idx === 0 && !this.currentGuide) {
                item.classList.add('pulse-start');
                item.id = 'starter-guide';
            }

            item.innerHTML = `
                <h3>${obj.objective}</h3>
                <p>${obj.code} • Action Workflow</p>
                ${idx === 0 && !this.currentGuide ? '<div class="start-hint">START HERE <span class="material-icons" style="font-size:14px">east</span></div>' : ''}
            `;
            // Highlight active if selected
            if (this.currentGuide && this.currentGuide.code === obj.code) {
                item.classList.add('active');
            }

            item.onclick = () => this.selectGuide(obj.code);
            listContainer.appendChild(item);
        });
    }

    async selectGuide(code) {
        console.log(`Selecting Guide: ${code}`);
        try {
            const response = await fetch(`${this.API_URL}?objective_code=${code}`);
            if (response.ok) {
                const data = await response.json();
                if (data && data.activities) {
                    this.currentGuide = data;
                    this.activities = data.activities;
                    console.log('✅ Data fetched from Database');

                    // Refresh to clear START HERE hints
                    this.renderSidebar();
                } else {
                    throw new Error('Invalid Data Structure');
                }
            } else {
                throw new Error('Backend Server Error');
            }
        } catch (e) {
            console.error('❌ API Failed:', e.message);
            return;
        }

        // Professional Sort: Always ensure steps follow sort_order from DB
        this.activities.sort((a, b) => (parseInt(a.sort_order) || 0) - (parseInt(b.sort_order) || 0));

        this.startWorkflow();
    }

    startWorkflow() {
        this.isWorkflowActive = true;

        // Cleanup Discovery hint if it's there
        const spotlight = document.getElementById('guide-spotlight');
        spotlight.classList.remove('pulse');
        void spotlight.offsetWidth;

        // --- PHASE 1: Layout Adjustment ---
        document.getElementById('welcome-screen').classList.add('hidden');
        document.querySelector('.app-wrapper').classList.add('with-onboarding');

        // Automatically close the sidebar when starting a workflow
        document.querySelector('.sidebar').classList.remove('active');

        // Show the correct form based on guide code - Hard toggle
        const formDaily = document.getElementById('form-daily');
        const formTicket = document.getElementById('form-ticket');

        if (this.currentGuide.code === 'DAILY_LOG_01') {
            formDaily.classList.remove('hidden');
            formTicket.classList.add('hidden');
            formDaily.style.display = 'block';
            formTicket.style.display = 'none';
        } else {
            formTicket.classList.remove('hidden');
            formDaily.classList.add('hidden');
            formTicket.style.display = 'block';
            formDaily.style.display = 'none';
        }

        const menu = document.getElementById('activity-menu');
        const overlay = document.getElementById('guide-overlay');

        menu.classList.remove('hidden');
        overlay.classList.remove('hidden', 'no-mask'); // Activate dark mask for real workflow
        document.getElementById('current-guide-name').innerText = this.currentGuide?.objective || 'Workflow';

        document.getElementById('hud-toggle-ui').style.display = 'flex';

        // Keep HUD visible by default as requested ("keep the onboarding process")
        if (window.innerWidth <= 768) {
            const switchEl = document.getElementById('onboarding-hud-switch');
            if (switchEl) switchEl.checked = true;
            document.getElementById('activity-menu').classList.remove('minimized');
        }

        this.activeStepIndex = 0;
        this.renderActivities();

        // --- PHASE 2: Calculation (Wait for Layout) ---
        // Give the browser 400ms to finish any flex/margin transitions
        setTimeout(() => {
            this.updateStepProgress();

            // Second pass for absolute precision on the very first field
            setTimeout(() => this.updateStepProgress(), 100);
        }, 400);
    }

    skipOnboarding() {
        this.isWorkflowActive = false;
        document.querySelector('.app-wrapper').classList.remove('with-onboarding');
        document.getElementById('guide-overlay').classList.add('hidden');

        const menu = document.getElementById('activity-menu');
        menu.classList.add('hidden');
        menu.classList.remove('minimized');
        document.getElementById('hud-toggle-ui').style.display = 'none';

        document.querySelectorAll('.form-group').forEach(g => g.classList.remove('highlighted'));
    }

    endWorkflow() {
        this.isWorkflowActive = false;
        document.querySelector('.app-wrapper').classList.remove('with-onboarding');

        const overlay = document.getElementById('guide-overlay');
        overlay.classList.add('hidden');
        overlay.style.display = 'none'; // Hard reset

        const menu = document.getElementById('activity-menu');
        menu.classList.add('hidden');
        menu.classList.remove('minimized');
        document.getElementById('hud-toggle-ui').style.display = 'none';

        document.getElementById('form-ticket').classList.add('hidden');
        document.getElementById('form-daily').classList.add('hidden');
        document.getElementById('welcome-screen').classList.remove('hidden');
        document.querySelectorAll('.form-group').forEach(g => g.classList.remove('highlighted'));
    }

    renderActivities() {
        const container = document.getElementById('activity-steps');
        container.innerHTML = '';

        this.activities.forEach((act, index) => {
            const step = document.createElement('div');
            step.className = 'activity-step';
            step.id = `activity-step-${index}`;
            step.innerHTML = `
                <div class="step-icon">${index + 1}</div>
                <div class="step-label">${act.title}</div>
            `;
            container.appendChild(step);
        });
    }

    nextStep() {
        if (!this.isWorkflowActive) return;

        if (this.activeStepIndex < this.activities.length - 1) {
            // --- ELITE RESET PHASE ---
            // Clear current visuals to make the NEXT zoom more impactful
            const spotlight = document.getElementById('guide-spotlight');
            const popover = document.getElementById('guide-popover');

            if (spotlight) {
                spotlight.classList.remove('zoom-in', 'pulse');
                spotlight.classList.add('viewport-clear');
            }
            if (popover) popover.classList.add('fading');

            this.activeStepIndex++;

            // Wait for the "Clear" beat (300ms) before snapping to new coordinates
            setTimeout(() => {
                if (spotlight) {
                    spotlight.classList.remove('viewport-clear');
                    // Force a layout jump without transition for the invisible spotlight
                    spotlight.style.transition = 'none';
                }
                if (popover) popover.classList.remove('fading');

                this.updateStepProgress();

                // Restore transitions AFTER the jump
                setTimeout(() => {
                    if (spotlight) spotlight.style.transition = '';
                }, 50);
            }, 300);
        } else {
            this.finishGuide();
        }
    }

    finishGuide() {
        this.endWorkflow();
        this.showToast('Onboarding Journey Completed!');
    }

    showToast(message) {
        const toast = document.getElementById('toast');
        const toastMsg = document.getElementById('toast-message');
        toastMsg.innerText = message;
        toast.classList.add('show');
        setTimeout(() => {
            toast.classList.remove('show');
        }, 4000);
    }

    updateStepProgress(isScroll = false) {
        const steps = document.querySelectorAll('.activity-step');
        const formGroups = document.querySelectorAll('.form-group');
        const currentActivity = this.activities[this.activeStepIndex];

        if (!currentActivity) return;
        const targetElement = document.getElementById(currentActivity.target_id);

        if (!targetElement && !isScroll) return;

        // Use requestAnimationFrame to wait for the browser to finish any layout shifts/scrolls
        requestAnimationFrame(() => {
            requestAnimationFrame(() => {
                this._syncUI(targetElement, currentActivity, isScroll, steps, formGroups);
            });
        });
    }

    _syncUI(targetElement, currentActivity, isScroll, steps, formGroups) {
        // MATCH CSS BREAKPOINT (1024px)
        const isMobile = window.innerWidth <= 1024;
        const totalSteps = this.activities.length;
        const progressPercent = totalSteps > 1 ? (this.activeStepIndex / (totalSteps - 1)) * 100 : 100;
        const progressBar = document.getElementById('sidebar-progress');
        if (progressBar) progressBar.style.height = progressPercent + '%';

        // 2. Update Floating Menu UI & Badge
        const badge = document.getElementById('hud-step-badge');
        if (badge) badge.innerText = `${this.activeStepIndex + 1}/${totalSteps}`;

        steps.forEach((step, idx) => {
            step.classList.remove('active', 'completed');
            const icon = step.querySelector('.step-icon');
            if (idx < this.activeStepIndex) {
                step.classList.add('completed');
                icon.innerHTML = '<span class="material-icons" style="font-size:14px">check</span>';
            } else if (idx === this.activeStepIndex) {
                step.classList.add('active');
                icon.innerText = idx + 1;
                step.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
            } else {
                icon.innerText = idx + 1;
            }
        });

        // 3. Update Form Spotlight & Auto-fill
        formGroups.forEach(g => g.classList.remove('highlighted'));
        if (targetElement) {
            const group = targetElement.closest('.form-group');
            if (group && !isScroll) {
                group.classList.add('highlighted');

                // Scroll the field to the TOP (safe zone) on mobile
                const scrollBlock = isMobile ? 'start' : 'center';
                group.scrollIntoView({ behavior: 'smooth', block: scrollBlock });
            }

            if (currentActivity.sample_value && targetElement.value === "") {
                targetElement.value = currentActivity.sample_value;
                targetElement.dispatchEvent(new Event('change'));
            }

            // --- PREMIUM ZOOM EFFECT ---
            const spotlight = document.getElementById('guide-spotlight');
            if (spotlight && !isScroll) {
                spotlight.classList.remove('zoom-in', 'pulse');
                void spotlight.offsetWidth; // Force hardware reflow to restart animation
                spotlight.classList.add('zoom-in');

                // Activate subtle pulse after zoom-in completes
                setTimeout(() => {
                    if (this.isWorkflowActive) spotlight.classList.add('pulse');
                }, 850);
            }

            // --- SETTLING PHASE ---
            // We capture immediately for haptic feel, then again after 150ms for precision
            this.positionSpotlight(targetElement, currentActivity);
            this.positionPopover(targetElement, currentActivity);

            setTimeout(() => {
                this.positionSpotlight(targetElement, currentActivity);
                this.positionPopover(targetElement, currentActivity);
            }, 150);

            // Third pass after smooth scroll finished (usually 300ms)
            setTimeout(() => {
                this.positionSpotlight(targetElement, currentActivity);
                this.positionPopover(targetElement, currentActivity);
            }, 350);
        }
    }

    positionSpotlight(element, activity) {
        const rect = element.getBoundingClientRect();
        const spotlight = document.getElementById('guide-spotlight');

        // Read configuration from DB (with fallbacks)
        const padding = parseInt(activity.padding) || 10;
        const radius = activity.shape === 'circle' ? '50%' : (parseInt(activity.radius) + 'px' || '12px');

        let width = rect.width + (padding * 2);
        let height = rect.height + (padding * 2);
        let top = rect.top - padding;
        let left = rect.left - padding;

        // Special handling for circle shape (equalize width/height)
        if (activity.shape === 'circle') {
            const size = Math.max(width, height);
            width = height = size;
            top = rect.top + (rect.height / 2) - (size / 2);
            left = rect.left + (rect.width / 2) - (size / 2);
        }

        spotlight.style.width = width + 'px';
        spotlight.style.height = height + 'px';
        spotlight.style.top = top + 'px';
        spotlight.style.left = left + 'px';
        spotlight.style.borderRadius = radius;

        // Position the Floating Hand above the field (Semantic Centering)
        const hand = document.getElementById('guide-hand');
        if (hand) {
            // Find the actual text label specifically
            const textElement = element.querySelector('h3') || element;
            const textRect = textElement.getBoundingClientRect();

            // Bring it even further DOWN: Use a tighter 30px gap
            hand.style.top = (textRect.top - 5) + 'px';
            hand.style.left = (textRect.left + (textRect.width / 2) - 22) + 'px';
        }
    }

    positionPopover(element, activity) {
        if (!this.isWorkflowActive) return; // FIX: Don't show if ended

        const rect = element.getBoundingClientRect();
        const popover = document.getElementById('guide-popover');
        const overlay = document.getElementById('guide-overlay');
        const padding = 25;

        document.getElementById('popover-title').innerText = activity.title || 'Instructions';
        document.getElementById('popover-desc').innerText = activity.description || 'Follow this step to continue.';

        // Force visibility
        overlay.classList.remove('hidden');
        overlay.style.display = 'block';
        popover.classList.remove('hidden');
        popover.style.display = 'block';

        // Handle show_hand (1/0)
        const hand = document.getElementById('guide-hand');
        if (hand) {
            if (parseInt(activity.show_hand) === 1) {
                hand.style.display = 'block';
            } else {
                hand.style.display = 'none';
            }
        }

        // Calculate Position based on 'align' column
        let top, left;
        let align = activity.align || 'right';

        const isMobile = window.innerWidth <= 1024;
        if (isMobile) {
            // ON MOBILE: Let the CSS handle fixed-bottom positioning for Skip/Next safety
            popover.style.removeProperty('top');
            popover.style.removeProperty('left');
            popover.style.removeProperty('bottom');

            // Just update text
            document.getElementById('popover-title').innerText = activity.title || 'Step Info';
            document.getElementById('popover-desc').innerText = activity.description || 'Follow this step to continue.';
            return;
        }

        switch (align) {
            case 'bottom':
                top = rect.bottom + padding;
                left = rect.left + (rect.width / 2) - (popover.offsetWidth / 2);
                break;
            case 'top':
                top = rect.top - popover.offsetHeight - padding;
                left = rect.left + (rect.width / 2) - (popover.offsetWidth / 2);
                break;
            case 'left':
                top = rect.top + (rect.height / 2) - (popover.offsetHeight / 2);
                left = rect.left - popover.offsetWidth - padding;
                break;
            case 'right':
            default:
                top = rect.top + (rect.height / 2) - (popover.offsetHeight / 2);
                left = rect.right + padding;
                break;
        }

        if (isMobile) {
            // ON MOBILE: Let the CSS handle fixed-bottom positioning for Skip/Next safety
            popover.style.removeProperty('top');
            popover.style.removeProperty('left');
            popover.style.removeProperty('bottom');
            return;
        }

        // Window Boundary Protection (Prevent popover from going off-screen on desktop)
        const safeTop = Math.max(10, Math.min(top, window.innerHeight - popover.offsetHeight - 20));
        const safeLeft = Math.max(10, Math.min(left, window.innerWidth - popover.offsetWidth - 20));

        popover.style.top = safeTop + 'px';
        popover.style.left = safeLeft + 'px';
        popover.style.bottom = 'auto';

        if (document.getElementById('popover-title').innerText === 'Step Title') {
            document.getElementById('popover-title').innerText = activity.title || 'Next Step';
        }
    }
}

let app;
window.onload = () => {
    app = new UserGuideApp();
};
