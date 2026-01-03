// ==UserScript==
// @name         YouTube Feed Purifier
// @namespace    http://tampermonkey.net/
// @version      2.0.0
// @description  Clean YouTube homepage from sponsored, low-view, and old content
// @author       Former Google YouTube Algorithm Expert
// @match        https://www.youtube.com/*
// @match        https://youtube.com/*
// @grant        GM_getValue
// @grant        GM_setValue
// @grant        GM_registerMenuCommand
// @grant        GM_addStyle
// @require      https://cdn.jsdelivr.net/npm/luxon@3.3.0/build/global/luxon.min.js
// ==/UserScript==

(function() {
    'use strict';

    const DateTime = luxon.DateTime;

    // Add custom CSS for our UI
    GM_addStyle(`
        .yt-purifier-settings-modal {
            position: fixed;
            top: 50%;
            left: 50%;
            transform: translate(-50%, -50%);
            background: #0f0f0f;
            color: #f1f1f1;
            border: 1px solid #3a3a3a;
            border-radius: 12px;
            padding: 20px;
            z-index: 10000;
            width: 90%;
            max-width: 500px;
            max-height: 80vh;
            overflow-y: auto;
            box-shadow: 0 8px 32px rgba(0,0,0,0.4);
            font-family: 'Roboto', 'Arial', sans-serif;
        }

        .yt-purifier-settings-overlay {
            position: fixed;
            top: 0;
            left: 0;
            right: 0;
            bottom: 0;
            background: rgba(0,0,0,0.7);
            z-index: 9999;
        }

        .yt-purifier-section {
            margin: 20px 0;
            padding: 15px;
            background: #1f1f1f;
            border-radius: 8px;
        }

        .yt-purifier-toggle {
            display: flex;
            align-items: center;
            justify-content: space-between;
            margin: 10px 0;
        }

        .yt-purifier-toggle label {
            display: flex;
            align-items: center;
            gap: 10px;
            cursor: pointer;
            user-select: none;
        }

        .yt-purifier-switch {
            position: relative;
            display: inline-block;
            width: 50px;
            height: 24px;
        }

        .yt-purifier-switch input {
            opacity: 0;
            width: 0;
            height: 0;
        }

        .yt-purifier-slider {
            position: absolute;
            cursor: pointer;
            top: 0;
            left: 0;
            right: 0;
            bottom: 0;
            background-color: #3a3a3a;
            transition: .4s;
            border-radius: 24px;
        }

        .yt-purifier-slider:before {
            position: absolute;
            content: "";
            height: 16px;
            width: 16px;
            left: 4px;
            bottom: 4px;
            background-color: white;
            transition: .4s;
            border-radius: 50%;
        }

        input:checked + .yt-purifier-slider {
            background-color: #3ea6ff;
        }

        input:checked + .yt-purifier-slider:before {
            transform: translateX(26px);
        }

        .yt-purifier-select {
            width: 100%;
            padding: 8px;
            margin: 5px 0;
            background: #2a2a2a;
            color: #f1f1f1;
            border: 1px solid #3a3a3a;
            border-radius: 4px;
        }

        .yt-purifier-input {
            width: 100%;
            padding: 8px;
            margin: 5px 0;
            background: #2a2a2a;
            color: #f1f1f1;
            border: 1px solid #3a3a3a;
            border-radius: 4px;
        }

        .yt-purifier-button {
            background: #3ea6ff;
            color: #0f0f0f;
            border: none;
            padding: 10px 20px;
            border-radius: 4px;
            cursor: pointer;
            font-weight: bold;
            margin: 5px;
            transition: opacity 0.2s;
        }

        .yt-purifier-button:hover {
            opacity: 0.9;
        }

        .yt-purifier-button-secondary {
            background: #3a3a3a;
            color: #f1f1f1;
        }

        .yt-purifier-indicator {
            position: absolute;
            top: 5px;
            right: 5px;
            background: rgba(255, 50, 50, 0.9);
            color: white;
            padding: 2px 6px;
            border-radius: 3px;
            font-size: 10px;
            z-index: 1000;
            cursor: help;
            backdrop-filter: blur(4px);
            border: 1px solid rgba(255, 255, 255, 0.2);
        }

        .yt-purifier-toast {
            position: fixed;
            bottom: 20px;
            left: 50%;
            transform: translateX(-50%);
            background: rgba(0, 0, 0, 0.9);
            color: white;
            padding: 12px 24px;
            border-radius: 8px;
            border: 1px solid #3a3a3a;
            z-index: 10001;
            backdrop-filter: blur(10px);
            display: flex;
            align-items: center;
            gap: 10px;
            animation: yt-purifier-slide-up 0.3s ease;
        }

        @keyframes yt-purifier-slide-up {
            from {
                transform: translate(-50%, 100%);
                opacity: 0;
            }
            to {
                transform: translate(-50%, 0);
                opacity: 1;
            }
        }

        .yt-purifier-stats {
            position: fixed;
            bottom: 20px;
            right: 20px;
            background: rgba(0, 0, 0, 0.85);
            color: white;
            padding: 10px;
            border-radius: 8px;
            font-size: 12px;
            z-index: 9998;
            backdrop-filter: blur(5px);
            border: 1px solid rgba(255, 255, 255, 0.1);
            min-width: 200px;
        }

        .yt-purifier-stats-header {
            display: flex;
            align-items: center;
            gap: 8px;
            margin-bottom: 8px;
            font-weight: bold;
        }

        .yt-purifier-stats-row {
            display: flex;
            justify-content: space-between;
            margin: 4px 0;
        }

        .yt-purifier-stats-percentage {
            font-weight: bold;
            color: #3ea6ff;
        }

        .yt-purifier-debug-panel {
            position: fixed;
            top: 20px;
            right: 20px;
            background: rgba(0, 0, 0, 0.9);
            color: #0f0;
            padding: 10px;
            border-radius: 8px;
            font-family: 'Courier New', monospace;
            font-size: 11px;
            z-index: 9997;
            max-height: 300px;
            overflow-y: auto;
            max-width: 500px;
            border: 1px solid #0f0;
            display: none;
        }

        .yt-purifier-debug-panel.visible {
            display: block;
        }

        .yt-purifier-debug-header {
            display: flex;
            justify-content: space-between;
            align-items: center;
            margin-bottom: 8px;
            padding-bottom: 4px;
            border-bottom: 1px solid #0f0;
        }

        .yt-purifier-debug-close {
            color: #0f0;
            background: none;
            border: none;
            cursor: pointer;
            font-size: 16px;
        }

        .yt-purifier-debug-log {
            margin: 4px 0;
            padding: 2px 0;
            border-bottom: 1px solid rgba(0, 255, 0, 0.2);
        }

        .yt-purifier-debug-timestamp {
            color: #8f8;
            margin-right: 8px;
        }

        .yt-purifier-debug-toggle {
            position: fixed;
            top: 10px;
            right: 10px;
            background: #0f0;
            color: #000;
            border: none;
            border-radius: 4px;
            padding: 4px 8px;
            font-size: 10px;
            font-weight: bold;
            cursor: pointer;
            z-index: 9996;
            opacity: 0.7;
        }

        .yt-purifier-debug-toggle:hover {
            opacity: 1;
        }
    `);

    // ====================
    // DEBUG LOGGER
    // ====================
    class DebugLogger {
        constructor() {
            this.logs = [];
            this.maxLogs = 100;
            this.panel = null;
            this.toggleButton = null;
            this.enabled = false;
        }

        init() {
            this.createDebugPanel();
            this.createToggleButton();
        }

        createDebugPanel() {
            this.panel = document.createElement('div');
            this.panel.className = 'yt-purifier-debug-panel';

            const header = document.createElement('div');
            header.className = 'yt-purifier-debug-header';

            const title = document.createElement('div');
            title.textContent = '🛠️ YouTube Purifier Debug Log';

            const closeButton = document.createElement('button');
            closeButton.className = 'yt-purifier-debug-close';
            closeButton.textContent = '×';
            closeButton.onclick = () => this.hidePanel();

            header.appendChild(title);
            header.appendChild(closeButton);
            this.panel.appendChild(header);

            document.body.appendChild(this.panel);
        }

        createToggleButton() {
            this.toggleButton = document.createElement('button');
            this.toggleButton.className = 'yt-purifier-debug-toggle';
            this.toggleButton.textContent = 'DEBUG';
            this.toggleButton.onclick = () => this.togglePanel();

            document.body.appendChild(this.toggleButton);
        }

        togglePanel() {
            if (this.panel.classList.contains('visible')) {
                this.hidePanel();
            } else {
                this.showPanel();
            }
        }

        showPanel() {
            this.panel.classList.add('visible');
            this.toggleButton.textContent = 'HIDE DEBUG';
            this.toggleButton.style.opacity = '1';
        }

        hidePanel() {
            this.panel.classList.remove('visible');
            this.toggleButton.textContent = 'DEBUG';
            this.toggleButton.style.opacity = '0.7';
        }

        log(message, data = null) {
            if (!this.enabled) return;

            const timestamp = new Date().toLocaleTimeString();
            const logEntry = document.createElement('div');
            logEntry.className = 'yt-purifier-debug-log';

            const timestampSpan = document.createElement('span');
            timestampSpan.className = 'yt-purifier-debug-timestamp';
            timestampSpan.textContent = `[${timestamp}]`;

            const messageSpan = document.createElement('span');
            messageSpan.textContent = message;

            logEntry.appendChild(timestampSpan);
            logEntry.appendChild(messageSpan);

            if (data) {
                const dataSpan = document.createElement('div');
                dataSpan.style.color = '#8ff';
                dataSpan.style.fontSize = '10px';
                dataSpan.style.marginTop = '2px';
                dataSpan.textContent = JSON.stringify(data, null, 2).slice(0, 200) + '...';
                logEntry.appendChild(dataSpan);
            }

            this.panel.appendChild(logEntry);
            this.logs.push({timestamp, message, data});

            // Keep only maxLogs entries
            while (this.logs.length > this.maxLogs) {
                this.logs.shift();
                if (this.panel.children.length > 1) {
                    this.panel.removeChild(this.panel.children[1]);
                }
            }

            // Auto-scroll to bottom
            this.panel.scrollTop = this.panel.scrollHeight;

            // Also log to console for development
            console.log(`[YouTube Purifier] ${message}`, data || '');
        }

        setEnabled(enabled) {
            this.enabled = enabled;
            if (enabled) {
                this.toggleButton.style.display = 'block';
                this.log('Debug logging enabled');
            } else {
                this.toggleButton.style.display = 'none';
                if (this.panel.classList.contains('visible')) {
                    this.hidePanel();
                }
            }
        }

        clear() {
            this.logs = [];
            // Remove all log entries except header
            while (this.panel.children.length > 1) {
                this.panel.removeChild(this.panel.lastChild);
            }
        }
    }

    // Create global debug logger instance
    const debugLogger = new DebugLogger();

    // ====================
    // CONFIGURATION SYSTEM
    // ====================
    const DEFAULT_CONFIG = {
        enabled: true,
        filters: {
            sponsored: {
                enabled: true,
                strictness: 'medium' // low, medium, high
            },
            lowViews: {
                enabled: true,
                threshold: 1000,
                exemptSubscriptions: true
            },
            oldContent: {
                enabled: true,
                maxAgeDays: 90,
                exemptCategories: ['Education', 'Science', 'Technology']
            }
        },
        ui: {
            showFilteredCount: true,
            showFilterIndicators: true,
            showToastNotifications: true,
            enableDebugLogging: false
        }
    };

    class ConfigManager {
        constructor() {
            this.config = this.loadConfig();
            debugLogger.log('Config loaded', this.config);
            this.initMenuCommands();
            this.toastTimeout = null;
        }

        loadConfig() {
            try {
                const saved = GM_getValue('yt_purifier_config');
                const config = saved ? {...DEFAULT_CONFIG, ...saved} : DEFAULT_CONFIG;
                debugLogger.setEnabled(config.ui.enableDebugLogging);
                return config;
            } catch (e) {
                debugLogger.log('Error loading config, using defaults', e);
                return DEFAULT_CONFIG;
            }
        }

        saveConfig() {
            GM_setValue('yt_purifier_config', this.config);
            debugLogger.setEnabled(this.config.ui.enableDebugLogging);
            debugLogger.log('Config saved', this.config);
        }

        initMenuCommands() {
            GM_registerMenuCommand('⚙️ YouTube Purifier Settings', () => this.openSettingsModal());
            GM_registerMenuCommand('🔄 Toggle Purifier', () => this.toggleEnabled());
            GM_registerMenuCommand('📊 Show Stats', () => this.showStats());
            GM_registerMenuCommand('🗑️ Reset Settings', () => this.resetSettings());
            GM_registerMenuCommand('🐛 Show Debug Panel', () => debugLogger.showPanel());
        }

        toggleEnabled() {
            this.config.enabled = !this.config.enabled;
            this.saveConfig();
            this.showToast(`YouTube Purifier ${this.config.enabled ? 'ENABLED' : 'DISABLED'}`);
            setTimeout(() => window.location.reload(), 1500);
        }

        showToast(message, duration = 3000) {
            if (!this.config.ui.showToastNotifications) return;

            // Remove existing toast
            const existingToast = document.querySelector('.yt-purifier-toast');
            if (existingToast) {
                existingToast.remove();
            }

            // Create new toast
            const toast = document.createElement('div');
            toast.className = 'yt-purifier-toast';

            const icon = document.createElement('span');
            icon.textContent = '🛡️';

            const text = document.createElement('span');
            text.textContent = message;

            toast.appendChild(icon);
            toast.appendChild(text);
            document.body.appendChild(toast);

            // Auto-remove after duration
            clearTimeout(this.toastTimeout);
            this.toastTimeout = setTimeout(() => {
                if (toast.parentNode) {
                    toast.remove();
                }
            }, duration);
        }

        openSettingsModal() {
            this.createSettingsModal();
        }

        showStats() {
            const stats = this.getStats();
            this.showToast(`📊 Filtered ${stats.filtered} videos out of ${stats.processed} (${stats.percentage}%)`);
        }

        getStats() {
            const stats = GM_getValue('yt_purifier_stats', { filtered: 0, processed: 0 });
            const percentage = stats.processed > 0
                ? Math.round((stats.filtered / stats.processed) * 100)
                : 0;
            return {...stats, percentage};
        }

        resetSettings() {
            if (confirm('Are you sure you want to reset all settings to default?')) {
                this.config = DEFAULT_CONFIG;
                this.saveConfig();
                this.showToast('Settings reset to default');
                setTimeout(() => window.location.reload(), 1000);
            }
        }

        createSettingsModal() {
            // Remove existing modal if any
            const existingModal = document.querySelector('.yt-purifier-settings-modal');
            const existingOverlay = document.querySelector('.yt-purifier-settings-overlay');
            if (existingModal) existingModal.remove();
            if (existingOverlay) existingOverlay.remove();

            // Create overlay
            const overlay = document.createElement('div');
            overlay.className = 'yt-purifier-settings-overlay';

            // Create modal
            const modal = document.createElement('div');
            modal.className = 'yt-purifier-settings-modal';

            // Header
            const header = document.createElement('h2');
            header.textContent = '🛡️ YouTube Purifier Settings';
            header.style.marginTop = '0';

            // Global toggle
            const globalSection = document.createElement('div');
            globalSection.className = 'yt-purifier-section';

            const globalToggle = this.createToggle(
                'Enabled',
                'enabled',
                this.config.enabled,
                'Enable or disable the entire purifier'
            );
            globalSection.appendChild(globalToggle);

            // Sponsored filter
            const sponsoredSection = document.createElement('div');
            sponsoredSection.className = 'yt-purifier-section';

            const sponsoredTitle = document.createElement('h3');
            sponsoredTitle.textContent = '🎯 Sponsored Content Filter';
            sponsoredSection.appendChild(sponsoredTitle);

            const sponsoredToggle = this.createToggle(
                'Filter sponsored content',
                'sponsored-enabled',
                this.config.filters.sponsored.enabled,
                'Hide videos marked as sponsored or containing promotion'
            );
            sponsoredSection.appendChild(sponsoredToggle);

            const strictnessLabel = document.createElement('label');
            strictnessLabel.textContent = 'Strictness level:';
            strictnessLabel.style.display = 'block';
            strictnessLabel.style.margin = '10px 0 5px 0';

            const strictnessSelect = document.createElement('select');
            strictnessSelect.className = 'yt-purifier-select';
            strictnessSelect.id = 'sponsored-strictness';

            const options = [
                {value: 'low', text: 'Low (only obvious ads)'},
                {value: 'medium', text: 'Medium (most promotions)'},
                {value: 'high', text: 'High (all promotional content)'}
            ];

            options.forEach(opt => {
                const option = document.createElement('option');
                option.value = opt.value;
                option.textContent = opt.text;
                if (opt.value === this.config.filters.sponsored.strictness) {
                    option.selected = true;
                }
                strictnessSelect.appendChild(option);
            });

            sponsoredSection.appendChild(strictnessLabel);
            sponsoredSection.appendChild(strictnessSelect);

            // Low views filter
            const viewsSection = document.createElement('div');
            viewsSection.className = 'yt-purifier-section';

            const viewsTitle = document.createElement('h3');
            viewsTitle.textContent = '👁️ Low Views Filter';
            viewsSection.appendChild(viewsTitle);

            const viewsToggle = this.createToggle(
                'Filter low-view videos',
                'lowviews-enabled',
                this.config.filters.lowViews.enabled,
                'Hide videos with view count below threshold'
            );
            viewsSection.appendChild(viewsToggle);

            const thresholdLabel = document.createElement('label');
            thresholdLabel.textContent = 'Minimum views:';
            thresholdLabel.style.display = 'block';
            thresholdLabel.style.margin = '10px 0 5px 0';

            const thresholdInput = document.createElement('input');
            thresholdInput.type = 'number';
            thresholdInput.className = 'yt-purifier-input';
            thresholdInput.id = 'lowviews-threshold';
            thresholdInput.value = this.config.filters.lowViews.threshold;
            thresholdInput.min = 0;
            thresholdInput.step = 100;

            const exemptLabel = document.createElement('label');
            exemptLabel.style.display = 'flex';
            exemptLabel.style.alignItems = 'center';
            exemptLabel.style.gap = '8px';
            exemptLabel.style.margin = '10px 0';

            const exemptCheckbox = document.createElement('input');
            exemptCheckbox.type = 'checkbox';
            exemptCheckbox.id = 'lowviews-exempt';
            exemptCheckbox.checked = this.config.filters.lowViews.exemptSubscriptions;

            const exemptText = document.createElement('span');
            exemptText.textContent = 'Exclude subscribed channels';

            exemptLabel.appendChild(exemptCheckbox);
            exemptLabel.appendChild(exemptText);

            viewsSection.appendChild(thresholdLabel);
            viewsSection.appendChild(thresholdInput);
            viewsSection.appendChild(exemptLabel);

            // Old content filter
            const ageSection = document.createElement('div');
            ageSection.className = 'yt-purifier-section';

            const ageTitle = document.createElement('h3');
            ageTitle.textContent = '📅 Old Content Filter';
            ageSection.appendChild(ageTitle);

            const ageToggle = this.createToggle(
                'Filter old content',
                'age-enabled',
                this.config.filters.oldContent.enabled,
                'Hide videos older than specified days'
            );
            ageSection.appendChild(ageToggle);

            const ageLabel = document.createElement('label');
            ageLabel.textContent = 'Maximum age (days):';
            ageLabel.style.display = 'block';
            ageLabel.style.margin = '10px 0 5px 0';

            const ageInput = document.createElement('input');
            ageInput.type = 'number';
            ageInput.className = 'yt-purifier-input';
            ageInput.id = 'age-maxdays';
            ageInput.value = this.config.filters.oldContent.maxAgeDays;
            ageInput.min = 1;
            ageInput.max = 3650;

            ageSection.appendChild(ageLabel);
            ageSection.appendChild(ageInput);

            // UI settings
            const uiSection = document.createElement('div');
            uiSection.className = 'yt-purifier-section';

            const uiTitle = document.createElement('h3');
            uiTitle.textContent = '🎨 UI Settings';
            uiSection.appendChild(uiTitle);

            const uiToggle1 = this.createToggle(
                'Show filtered count',
                'ui-showcount',
                this.config.ui.showFilteredCount,
                'Display stats indicator in corner'
            );
            uiSection.appendChild(uiToggle1);

            const uiToggle2 = this.createToggle(
                'Show filter indicators',
                'ui-showindicators',
                this.config.ui.showFilterIndicators,
                'Show why videos were filtered'
            );
            uiSection.appendChild(uiToggle2);

            const uiToggle3 = this.createToggle(
                'Show toast notifications',
                'ui-shownotifications',
                this.config.ui.showToastNotifications,
                'Show temporary notifications for actions'
            );
            uiSection.appendChild(uiToggle3);

            const uiToggle4 = this.createToggle(
                'Enable debug logging',
                'ui-debug',
                this.config.ui.enableDebugLogging,
                'Show detailed debug information (for troubleshooting)'
            );
            uiSection.appendChild(uiToggle4);

            // Buttons
            const buttonContainer = document.createElement('div');
            buttonContainer.style.display = 'flex';
            buttonContainer.style.justifyContent = 'flex-end';
            buttonContainer.style.marginTop = '20px';
            buttonContainer.style.gap = '10px';

            const saveButton = document.createElement('button');
            saveButton.className = 'yt-purifier-button';
            saveButton.textContent = 'Save';
            saveButton.onclick = () => this.saveSettings(modal, overlay);

            const cancelButton = document.createElement('button');
            cancelButton.className = 'yt-purifier-button yt-purifier-button-secondary';
            cancelButton.textContent = 'Cancel';
            cancelButton.onclick = () => {
                modal.remove();
                overlay.remove();
            };

            buttonContainer.appendChild(cancelButton);
            buttonContainer.appendChild(saveButton);

            // Assemble modal
            modal.appendChild(header);
            modal.appendChild(globalSection);
            modal.appendChild(sponsoredSection);
            modal.appendChild(viewsSection);
            modal.appendChild(ageSection);
            modal.appendChild(uiSection);
            modal.appendChild(buttonContainer);

            // Add to page
            overlay.appendChild(modal);
            document.body.appendChild(overlay);

            // Close on overlay click
            overlay.onclick = (e) => {
                if (e.target === overlay) {
                    modal.remove();
                    overlay.remove();
                }
            };
        }

        createToggle(labelText, id, checked, tooltip) {
            const container = document.createElement('div');
            container.className = 'yt-purifier-toggle';

            const label = document.createElement('label');
            label.title = tooltip;

            const switchContainer = document.createElement('div');
            switchContainer.className = 'yt-purifier-switch';

            const input = document.createElement('input');
            input.type = 'checkbox';
            input.id = id;
            input.checked = checked;

            const slider = document.createElement('span');
            slider.className = 'yt-purifier-slider';

            const textSpan = document.createElement('span');
            textSpan.textContent = labelText;

            switchContainer.appendChild(input);
            switchContainer.appendChild(slider);

            label.appendChild(switchContainer);
            label.appendChild(textSpan);

            container.appendChild(label);
            return container;
        }

        saveSettings(modal, overlay) {
            // Update config from form
            this.config.enabled = document.getElementById('enabled').checked;

            this.config.filters.sponsored.enabled = document.getElementById('sponsored-enabled').checked;
            this.config.filters.sponsored.strictness = document.getElementById('sponsored-strictness').value;

            this.config.filters.lowViews.enabled = document.getElementById('lowviews-enabled').checked;
            this.config.filters.lowViews.threshold = parseInt(document.getElementById('lowviews-threshold').value) || 1000;
            this.config.filters.lowViews.exemptSubscriptions = document.getElementById('lowviews-exempt').checked;

            this.config.filters.oldContent.enabled = document.getElementById('age-enabled').checked;
            this.config.filters.oldContent.maxAgeDays = parseInt(document.getElementById('age-maxdays').value) || 90;

            this.config.ui.showFilteredCount = document.getElementById('ui-showcount').checked;
            this.config.ui.showFilterIndicators = document.getElementById('ui-showindicators').checked;
            this.config.ui.showToastNotifications = document.getElementById('ui-shownotifications').checked;
            this.config.ui.enableDebugLogging = document.getElementById('ui-debug').checked;

            this.saveConfig();
            this.showToast('Settings saved! Reloading...');

            modal.remove();
            overlay.remove();

            setTimeout(() => window.location.reload(), 1000);
        }
    }

    // ====================
    // FILTERING ENGINE
    // ====================
    class YouTubeFilter {
        constructor(configManager) {
            this.config = configManager.config;
            this.stats = { filtered: 0, processed: 0 };
            this.loadStats();
            this.observer = null;
            this.processedItems = new WeakSet();
            this.configManager = configManager;
            debugLogger.log('YouTubeFilter initialized', {
                enabled: this.config.enabled,
                filters: this.config.filters
            });
        }

        loadStats() {
            try {
                const saved = GM_getValue('yt_purifier_stats');
                if (saved) this.stats = saved;
            } catch (e) {
                this.stats = { filtered: 0, processed: 0 };
            }
            debugLogger.log('Loaded stats', this.stats);
        }

        saveStats() {
            GM_setValue('yt_purifier_stats', this.stats);
        }

        init() {
            if (!this.config.enabled) {
                debugLogger.log('Script is disabled, skipping initialization');
                return;
            }

            debugLogger.log('Starting initialization...');

            // Initial cleanup
            this.cleanupFeed();

            // Set up observer for infinite scroll
            this.setupObserver();

            // Add stats indicator if enabled
            if (this.config.ui.showFilteredCount) {
                this.addStatsIndicator();
            }

            // Show welcome message
            if (this.config.ui.showToastNotifications) {
                setTimeout(() => {
                    this.configManager.showToast('YouTube Purifier is active', 2000);
                }, 1000);
            }

            debugLogger.log('Initialization complete');
        }

        setupObserver() {
            debugLogger.log('Setting up MutationObserver...');

            // Try multiple selectors for YouTube's content container
            const selectors = [
                '#contents',
                'ytd-rich-grid-renderer',
                '#primary',
                '#items',
                '#content',
                'ytd-browse[page-subtype="home"]'
            ];

            let targetNode = null;
            for (const selector of selectors) {
                targetNode = document.querySelector(selector);
                if (targetNode) {
                    debugLogger.log(`Found target node with selector: ${selector}`, {
                        nodeType: targetNode.nodeName,
                        id: targetNode.id,
                        className: targetNode.className
                    });
                    break;
                }
            }

            if (!targetNode) {
                debugLogger.log('No target node found, will retry in 1 second');
                setTimeout(() => this.setupObserver(), 1000);
                return;
            }

            this.observer = new MutationObserver((mutations) => {
                let shouldCleanup = false;
                for (const mutation of mutations) {
                    if (mutation.addedNodes.length > 0) {
                        debugLogger.log('Mutation detected with added nodes', {
                            addedNodes: mutation.addedNodes.length,
                            type: mutation.type
                        });
                        shouldCleanup = true;
                        break;
                    }
                }
                if (shouldCleanup) {
                    debugLogger.log('Scheduling cleanup...');
                    setTimeout(() => this.cleanupFeed(), 500);
                }
            });

            const observerConfig = {
                childList: true,
                subtree: true
            };

            this.observer.observe(targetNode, observerConfig);
            debugLogger.log('MutationObserver started on target node');
        }

        cleanupFeed() {
            if (!this.config.enabled) {
                debugLogger.log('Script disabled, skipping cleanup');
                return;
            }

            debugLogger.log('Starting cleanup...');

            // Try multiple selectors for video items
            const videoSelectors = [
                'ytd-rich-item-renderer',
                'ytd-video-renderer',
                '#dismissible',
                'ytd-grid-video-renderer'
            ];

            let videoItems = [];
            for (const selector of videoSelectors) {
                const items = document.querySelectorAll(selector);
                if (items.length > 0) {
                    videoItems = Array.from(items);
                    debugLogger.log(`Found ${items.length} video items with selector: ${selector}`);
                    break;
                }
            }

            if (videoItems.length === 0) {
                debugLogger.log('No video items found with any selector');
                return;
            }

            debugLogger.log(`Processing ${videoItems.length} video items`);

            videoItems.forEach((item, index) => {
                if (this.processedItems.has(item)) {
                    debugLogger.log(`Item ${index} already processed, skipping`);
                    return;
                }

                this.stats.processed++;
                let shouldHide = false;
                let reason = '';

                // Extract basic info for debugging
                const titleElement = item.querySelector('#video-title, .yt-core-attributed-string, #video-title-link');
                const title = titleElement ? titleElement.textContent.substring(0, 50) + '...' : 'No title';
                const videoId = item.getAttribute('href') || item.getAttribute('video-id') || 'unknown';

                debugLogger.log(`Processing item ${index}: ${title}`, {
                    id: videoId,
                    processed: this.stats.processed
                });

                if (this.config.filters.sponsored.enabled) {
                    const isSponsored = this.isSponsored(item);
                    debugLogger.log(`Sponsored check: ${isSponsored ? 'TRUE' : 'FALSE'}`, {
                        title: title,
                        result: isSponsored
                    });
                    if (isSponsored) {
                        shouldHide = true;
                        reason = 'Sponsored';
                    }
                }

                if (!shouldHide && this.config.filters.lowViews.enabled) {
                    const hasLowViews = this.hasLowViews(item);
                    debugLogger.log(`Low views check: ${hasLowViews ? 'TRUE' : 'FALSE'}`, {
                        title: title,
                        result: hasLowViews
                    });
                    if (hasLowViews) {
                        shouldHide = true;
                        reason = 'Low Views';
                    }
                }

                if (!shouldHide && this.config.filters.oldContent.enabled) {
                    const isTooOld = this.isTooOld(item);
                    debugLogger.log(`Old content check: ${isTooOld ? 'TRUE' : 'FALSE'}`, {
                        title: title,
                        result: isTooOld
                    });
                    if (isTooOld) {
                        shouldHide = true;
                        reason = 'Old Content';
                    }
                }

                if (shouldHide) {
                    debugLogger.log(`Hiding video: ${title} - Reason: ${reason}`);
                    this.hideVideo(item, reason);
                    this.stats.filtered++;
                } else {
                    debugLogger.log(`Keeping video: ${title} - Passed all filters`);
                }

                this.processedItems.add(item);
            });

            debugLogger.log('Cleanup complete', {
                processed: this.stats.processed,
                filtered: this.stats.filtered,
                percentage: this.stats.processed > 0 ? Math.round((this.stats.filtered / this.stats.processed) * 100) : 0
            });

            this.saveStats();
            this.updateStatsIndicator();
        }

        isSponsored(videoElement) {
            const strictness = this.config.filters.sponsored.strictness;
            let indicators = [];

            if (strictness === 'low') {
                indicators = ['[sponsored]', '#ad', 'paid partnership'];
            } else if (strictness === 'medium') {
                indicators = ['[sponsored]', '#ad', 'paid partnership', 'includes paid promotion', 'sponsored by'];
            } else { // high
                indicators = ['[sponsored]', '#ad', 'paid', 'promotion', 'sponsored', 'partner'];
            }

            // Check title
            const titleElement = videoElement.querySelector('#video-title, .yt-core-attributed-string, #video-title-link');
            if (titleElement) {
                const title = titleElement.textContent.toLowerCase();
                for (const indicator of indicators) {
                    if (title.includes(indicator.toLowerCase())) {
                        debugLogger.log(`Sponsored: Found indicator "${indicator}" in title`, {title: title.substring(0, 100)});
                        return true;
                    }
                }
            }

            // Check badges
            const badgeSelectors = [
                '.badge-style-type-ad',
                '[aria-label*="sponsored"]',
                '[aria-label*="paid"]',
                '.ytd-badge-supported-renderer',
                '.badge'
            ];

            for (const selector of badgeSelectors) {
                const badges = videoElement.querySelectorAll(selector);
                for (const badge of badges) {
                    const badgeText = badge.textContent?.toLowerCase() ||
                          badge.getAttribute('aria-label')?.toLowerCase() || '';
                    if (indicators.some(ind => badgeText.includes(ind))) {
                        debugLogger.log(`Sponsored: Found badge with text "${badgeText}"`);
                        return true;
                    }
                }
            }

            // Check for sponsor thumbnail label (from uBlock selector)
            const sponsorThumbnailSelectors = [
                '.sponsorThumbnailLabel',
                '.sponsorThumbnailLabelVisible',
                '[class*="sponsorThumbnail"]',
                // Try to match the pattern from the uBlock selector
                '.sponsorThumbnailLabelVisible.sponsorThumbnailLabel',
                // More generic selectors
                '[class*="sponsor"]',
                '[class*="ad-"]',
                '[class*="-ad"]'
            ];

            for (const selector of sponsorThumbnailSelectors) {
                const sponsorElements = videoElement.querySelectorAll(selector);
                if (sponsorElements.length > 0) {
                    debugLogger.log(`Sponsored: Found ${sponsorElements.length} elements with selector "${selector}"`);

                    // Also check if these elements are visible
                    for (const elem of sponsorElements) {
                        const style = window.getComputedStyle(elem);
                        if (style.display !== 'none' && style.visibility !== 'hidden' && style.opacity !== '0') {
                            debugLogger.log(`Sponsored: Visible sponsor element found with selector "${selector}"`);
                            return true;
                        }
                    }

                    // Even if not visible in CSS, the presence of the class might indicate sponsorship
                    return true;
                }
            }

            // Check metadata for sponsor text
            const metadataSelectors = [
                'div.yt-content-metadata-view-model__metadata-row',
                'div.yt-lockup-metadata-view-model__metadata',
                '#metadata-line',
                '.ytd-video-meta-block'
            ];

            for (const selector of metadataSelectors) {
                const metaElements = videoElement.querySelectorAll(selector);
                for (const meta of metaElements) {
                    const metaText = meta.textContent?.toLowerCase() || '';
                    if (indicators.some(ind => metaText.includes(ind.toLowerCase()))) {
                        debugLogger.log(`Sponsored: Found indicator in metadata: "${metaText.substring(0, 100)}"`);
                        return true;
                    }
                }
            }

            // Check for any element with sponsor-related text
            const allElements = videoElement.querySelectorAll('*');
            for (const elem of allElements) {
                const text = elem.textContent?.toLowerCase() || '';
                const ariaLabel = elem.getAttribute('aria-label')?.toLowerCase() || '';
                const titleAttr = elem.getAttribute('title')?.toLowerCase() || '';

                const allText = text + ' ' + ariaLabel + ' ' + titleAttr;

                if (indicators.some(ind => allText.includes(ind.toLowerCase()))) {
                    debugLogger.log(`Sponsored: Found sponsor text in element: "${allText.substring(0, 150)}"`);
                    return true;
                }
            }

            return false;
        }

        hasLowViews(videoElement) {
            // First try the specific selectors we found in diagnostics
            const metadataSelectors = [
                'div.yt-content-metadata-view-model__metadata-row',
                'div.yt-lockup-metadata-view-model__metadata',
                'yt-content-metadata-view-model.yt-content-metadata-view-model',
                '#metadata-line',
                '.ytd-video-meta-block'
            ];

            for (const selector of metadataSelectors) {
                const elements = videoElement.querySelectorAll(selector);
                for (const element of elements) {
                    const text = element.textContent || '';
                    debugLogger.log(`Checking views in ${selector}: "${text.substring(0, 100)}"`);

                    // View patterns in multiple languages
                    const viewPatterns = [
                        // Russian
                        /([\d,\.]+)\s*(тыс\.?|тысяч?|тыс\. просмотр)/i,
                        /([\d,\.]+[KMB]?)\s*просмотр/i,
                        // English
                        /([\d,\.]+[KMB]?)\s*views?/i,
                        // German
                        /([\d,\.]+[KMB]?)\s*Aufruf/i,
                        // French
                        /([\d,\.]+[KMB]?)\s*vue/i,
                        // Spanish
                        /([\d,\.]+[KMB]?)\s*visualizaci/i,
                        // Japanese
                        /([\d,\.]+[KMB]?)\s*次視聴/i,
                        // Generic
                        /([\d,\.]+[KMB]?)\s*watching/i,
                        /Live now/i
                    ];

                    for (const pattern of viewPatterns) {
                        const match = text.match(pattern);
                        if (match) {
                            let views = 0;
                            const viewStr = match[1].toUpperCase();

                            // Handle Russian "тыс" (thousand)
                            if (text.includes('тыс')) {
                                views = parseFloat(viewStr.replace(',', '.')) * 1000;
                            }
                            // Handle K, M, B suffixes
                            else if (viewStr.includes('K')) {
                                views = parseFloat(viewStr.replace('K', '')) * 1000;
                            } else if (viewStr.includes('M')) {
                                views = parseFloat(viewStr.replace('M', '')) * 1000000;
                            } else if (viewStr.includes('B')) {
                                views = parseFloat(viewStr.replace('B', '')) * 1000000000;
                            } else {
                                views = parseInt(viewStr.replace(/,/g, '')) || 0;
                            }

                            debugLogger.log(`Parsed view count: ${views} from "${viewStr}"`);

                            // Check subscription exemption
                            if (this.config.filters.lowViews.exemptSubscriptions) {
                                const subscribedSelectors = [
                                    '#notification-preference-button[subscribed]',
                                    '[subscribed]',
                                    '[aria-label*="subscribed"]',
                                    'ytd-subscription-notification-toggle-button-renderer'
                                ];

                                let isSubscribed = false;
                                for (const subSelector of subscribedSelectors) {
                                    if (videoElement.querySelector(subSelector)) {
                                        isSubscribed = true;
                                        break;
                                    }
                                }

                                if (isSubscribed) {
                                    debugLogger.log('User is subscribed, exempting from low views filter');
                                    return false;
                                }
                            }

                            const result = views < this.config.filters.lowViews.threshold;
                            debugLogger.log(`Low views result: ${result} (${views} < ${this.config.filters.lowViews.threshold})`);
                            return result;
                        }
                    }
                }
            }

            // If no view count found, check if it says "No views" or similar
            const allText = videoElement.textContent || '';
            if (allText.match(/no views|0 views|без просмотр/i)) {
                return this.config.filters.lowViews.threshold > 0;
            }

            debugLogger.log('No view count found in any metadata element');
            return false;
        }

        isTooOld(videoElement) {
            // Try the specific selectors we found in diagnostics
            const metadataSelectors = [
                'div.yt-content-metadata-view-model__metadata-row',
                'div.yt-lockup-metadata-view-model__metadata',
                'yt-content-metadata-view-model.yt-content-metadata-view-model',
                'span.yt-core-attributed-string',
                '#metadata-line',
                '.ytd-video-meta-block'
            ];

            for (const selector of metadataSelectors) {
                const elements = videoElement.querySelectorAll(selector);
                for (const element of elements) {
                    const text = element.textContent || '';
                    debugLogger.log(`Checking age in ${selector}: "${text.substring(0, 100)}"`);

                    // Age patterns in multiple languages
                    const agePatterns = [
                        // Russian
                        /(\d+)\s*(минут|час|день|недел|месяц|год)\s*назад/i,
                        /(\d+)\s*(минут|час|день|недел|месяц|год)/i,
                        // English
                        /(\d+)\s*(minutes?|hours?|days?|weeks?|months?|years?)\s*ago/i,
                        // German
                        /vor\s*(\d+)\s*(Minuten|Stunden|Tagen|Wochen|Monaten|Jahren)/i,
                        // French
                        /il\s*y\s*a\s*(\d+)\s*(minute|heure|jour|semaine|mois|an)/i,
                        // Spanish
                        /hace\s*(\d+)\s*(minuto|hora|día|semana|mes|año)/i
                    ];

                    for (const pattern of agePatterns) {
                        const match = text.match(pattern);
                        if (match) {
                            const amount = parseInt(match[1]);
                            const unit = match[2] ? match[2].toLowerCase() : '';

                            let days = 0;

                            // Russian units
                            if (unit.includes('год')) {
                                days = amount * 365;
                            } else if (unit.includes('месяц')) {
                                days = amount * 30;
                            } else if (unit.includes('недел')) {
                                days = amount * 7;
                            } else if (unit.includes('день')) {
                                days = amount;
                            } else if (unit.includes('час')) {
                                days = amount / 24;
                            } else if (unit.includes('минут')) {
                                days = amount / 1440;
                            }
                            // English units
                            else if (unit.includes('year')) {
                                days = amount * 365;
                            } else if (unit.includes('month')) {
                                days = amount * 30;
                            } else if (unit.includes('week')) {
                                days = amount * 7;
                            } else if (unit.includes('day')) {
                                days = amount;
                            } else if (unit.includes('hour')) {
                                days = amount / 24;
                            } else if (unit.includes('minute')) {
                                days = amount / 1440;
                            }
                            // German units
                            else if (unit.includes('jahr')) {
                                days = amount * 365;
                            } else if (unit.includes('monat')) {
                                days = amount * 30;
                            } else if (unit.includes('woche')) {
                                days = amount * 7;
                            } else if (unit.includes('tag')) {
                                days = amount;
                            } else if (unit.includes('stunde')) {
                                days = amount / 24;
                            } else if (unit.includes('minute')) {
                                days = amount / 1440;
                            }
                            // Default fallback
                            else {
                                const firstChar = unit.charAt(0);
                                if (firstChar === 'y') days = amount * 365;
                                else if (firstChar === 'm') {
                                    if (unit.includes('month') || unit.includes('месяц') || unit.includes('monat')) {
                                        days = amount * 30;
                                    } else {
                                        days = amount / (24 * 60);
                                    }
                                } else if (firstChar === 'w') days = amount * 7;
                                else if (firstChar === 'd') days = amount;
                                else if (firstChar === 'h') days = amount / 24;
                                else if (firstChar === 'n' || unit.includes('min')) days = amount / 1440;
                            }

                            debugLogger.log(`Age parsed: ${amount} ${unit} = ${days.toFixed(2)} days`);

                            const result = days > this.config.filters.oldContent.maxAgeDays;
                            debugLogger.log(`Too old result: ${result} (${days.toFixed(2)} > ${this.config.filters.oldContent.maxAgeDays})`);
                            return result;
                        }
                    }
                }
            }

            debugLogger.log('No age information found');
            return false;
        }

        hideVideo(videoElement, reason) {
            debugLogger.log(`Hiding video with reason: ${reason}`);

            // Hide the video
            videoElement.style.opacity = '0.2';
            videoElement.style.pointerEvents = 'none';
            videoElement.style.userSelect = 'none';

            // Add filter indicator if enabled
            if (this.config.ui.showFilterIndicators) {
                const existingIndicator = videoElement.querySelector('.yt-purifier-indicator');
                if (!existingIndicator) {
                    const indicator = document.createElement('div');
                    indicator.className = 'yt-purifier-indicator';
                    indicator.textContent = `🛡️ ${reason}`;
                    indicator.title = `Filtered: ${reason}`;

                    // Position absolutely within the video element
                    videoElement.style.position = 'relative';
                    videoElement.appendChild(indicator);

                    debugLogger.log(`Added filter indicator: ${reason}`);
                }
            }
        }

        addStatsIndicator() {
            const existing = document.querySelector('.yt-purifier-stats');
            if (existing) return;

            const statsContainer = document.createElement('div');
            statsContainer.className = 'yt-purifier-stats';

            const header = document.createElement('div');
            header.className = 'yt-purifier-stats-header';

            const icon = document.createElement('span');
            icon.textContent = '🛡️';

            const title = document.createElement('span');
            title.textContent = 'YouTube Purifier';

            header.appendChild(icon);
            header.appendChild(title);

            const processedRow = document.createElement('div');
            processedRow.className = 'yt-purifier-stats-row';

            const processedLabel = document.createElement('span');
            processedLabel.textContent = 'Processed:';

            const processedValue = document.createElement('span');
            processedValue.id = 'yt-purifier-processed';
            processedValue.textContent = this.stats.processed.toString();

            processedRow.appendChild(processedLabel);
            processedRow.appendChild(processedValue);

            const filteredRow = document.createElement('div');
            filteredRow.className = 'yt-purifier-stats-row';

            const filteredLabel = document.createElement('span');
            filteredLabel.textContent = 'Filtered:';

            const filteredValue = document.createElement('span');
            filteredValue.id = 'yt-purifier-filtered';
            filteredValue.textContent = this.stats.filtered.toString();

            filteredRow.appendChild(filteredLabel);
            filteredRow.appendChild(filteredValue);

            const percentageRow = document.createElement('div');
            percentageRow.className = 'yt-purifier-stats-row';

            const percentageLabel = document.createElement('span');
            percentageLabel.textContent = 'Filtered:';

            const percentageValue = document.createElement('span');
            percentageValue.id = 'yt-purifier-percentage';
            percentageValue.className = 'yt-purifier-stats-percentage';

            percentageRow.appendChild(percentageLabel);
            percentageRow.appendChild(percentageValue);

            const hint = document.createElement('div');
            hint.style.marginTop = '8px';
            hint.style.fontSize = '10px';
            hint.style.opacity = '0.7';
            hint.textContent = 'Right-click → Tampermonkey → Settings';

            statsContainer.appendChild(header);
            statsContainer.appendChild(processedRow);
            statsContainer.appendChild(filteredRow);
            statsContainer.appendChild(percentageRow);
            statsContainer.appendChild(hint);

            document.body.appendChild(statsContainer);
            this.updateStatsIndicator();

            debugLogger.log('Added stats indicator');
        }

        updateStatsIndicator() {
            if (!this.config.ui.showFilteredCount) return;

            const processedElem = document.getElementById('yt-purifier-processed');
            const filteredElem = document.getElementById('yt-purifier-filtered');
            const percentageElem = document.getElementById('yt-purifier-percentage');

            if (!processedElem || !filteredElem || !percentageElem) return;

            processedElem.textContent = this.stats.processed.toString();
            filteredElem.textContent = this.stats.filtered.toString();

            const percentage = this.stats.processed > 0
                ? Math.round((this.stats.filtered / this.stats.processed) * 100)
                : 0;
            percentageElem.textContent = `${percentage}%`;
        }
    }

    // ====================
    // INITIALIZATION
    // ====================
    function init() {
        // Initialize debug logger first
        debugLogger.init();
        debugLogger.log('=== YouTube Purifier Starting ===');

        // Wait for page to load
        if (!document.body) {
            debugLogger.log('Document body not ready, waiting...');
            setTimeout(init, 100);
            return;
        }

        debugLogger.log('Document body ready, initializing...');

        const configManager = new ConfigManager();
        const filter = new YouTubeFilter(configManager);

        // Initialize after a short delay
        setTimeout(() => {
            debugLogger.log('Delayed initialization starting...');
            filter.init();
        }, 2000);

        // Show initial notification
        if (configManager.config.enabled && configManager.config.ui.showToastNotifications) {
            setTimeout(() => {
                configManager.showToast('YouTube Purifier loaded successfully', 2000);
            }, 3000);
        }

        // Re-initialize on page changes (SPA navigation)
        let lastUrl = location.href;
        const pageObserver = new MutationObserver(() => {
            const url = location.href;
            if (url !== lastUrl) {
                debugLogger.log(`Page changed: ${lastUrl} -> ${url}`);
                lastUrl = url;
                setTimeout(() => {
                    debugLogger.log('Re-initializing after page change...');
                    debugLogger.clear();
                    filter.init();
                }, 1500);
            }
        });

        pageObserver.observe(document, {
            subtree: true,
            childList: true,
            attributes: true,
            attributeFilter: ['href']
        });

        debugLogger.log('Page observer set up');
    }

    // Start the script
    if (document.readyState === 'loading') {
        debugLogger.log('Document still loading, adding DOMContentLoaded listener');
        document.addEventListener('DOMContentLoaded', init);
    } else {
        debugLogger.log('Document already loaded, initializing now');
        init();
    }

})();