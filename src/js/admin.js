class AdminApp {
    constructor() {
        this.API_GET = 'https://dev.mnserviceproviders.com/api/user_guided_tour/get_guides.php';
        this.API_CRUD = 'https://dev.mnserviceproviders.com/api/user_guided_tour/crud_guides.php';
        this.objectives = [];
        this.currentAdminGuide = null;
        this.init();
    }

    init() {
        // Build style
        const style = document.createElement('style');
        style.innerHTML = `
            #admin-crud-wrapper { display: none; padding: 20px; background: var(--bg-light, #0d1117); color: var(--text-main, #f8fafc); height: 100%; overflow-y: auto; }
            .admin-header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 20px; }
            .admin-header h2 { font-size: 24px; color: var(--text-brand); }
            .admin-table { width: 100%; border-collapse: collapse; margin-bottom: 20px; background: rgba(15, 23, 42, 0.4); border-radius: 8px; overflow: hidden; }
            .admin-table th, .admin-table td { padding: 12px; text-align: left; border-bottom: 1px solid var(--border); }
            .admin-table th { background: rgba(15, 23, 42, 0.8); color: var(--text-muted); font-weight: 500; font-size: 13px; text-transform: uppercase; }
            .admin-table tbody tr:hover { background: rgba(255, 255, 255, 0.05); }
            .btn { cursor: pointer; padding: 8px 16px; border: none; border-radius: 6px; font-weight: 600; color: #fff; display: inline-flex; align-items: center; gap: 6px; transition: 0.2s; font-size: 13px; }
            .btn-primary { background: linear-gradient(135deg, #3b82f6, #2563eb); }
            .btn-primary:hover { background: linear-gradient(135deg, #2563eb, #1d4ed8); }
            .btn-danger { background: #ef4444; }
            .btn-danger:hover { background: #dc2626; }
            .btn-secondary { background: #64748b; }
            .btn-action { padding: 4px 8px; font-size: 12px; }
            .admin-modal { position: fixed; top: 0; left: 0; width: 100%; height: 100%; background: rgba(0,0,0,0.7); display: flex; justify-content: center; align-items: center; z-index: 1000; }
            .admin-modal-content { background: var(--card-bg, #161b22); padding: 24px; border-radius: 12px; width: 500px; max-width: 90%; border: 1px solid var(--border); box-shadow: 0 10px 30px rgba(0,0,0,0.5); max-height: 90vh; overflow-y: auto; position: relative; z-index: 1001; }
            .admin-modal-header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 20px; }
            .form-grid-admin { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; }
            .form-grid-admin > div.full-width { grid-column: span 2; }
            .form-grid-admin input, .form-grid-admin select, .form-grid-admin textarea { width: 100%; padding: 8px 10px; border-radius: 6px; border: 1px solid var(--border); background: rgba(15, 23, 42, 0.4); color: white; margin-top: 4px; font-size: 13px; }
            .form-grid-admin textarea { resize: vertical; height: 60px; }
            .form-grid-admin label { font-size: 12px; color: var(--text-muted); font-weight: 500; }
            .admin-actions { display: flex; gap: 10px; justify-content: flex-end; margin-top: 15px; }
            .hidden { display: none !important; }
        `;
        document.head.appendChild(style);

        // Inject UI
        const mainView = document.querySelector('.content-view') || document.body;
        const adminWrapper = document.createElement('div');
        adminWrapper.id = 'admin-crud-wrapper';
        adminWrapper.innerHTML = `
            <div id="admin-objectives-view">
                <div class="admin-header">
                    <h2><span class="material-icons" style="vertical-align: bottom;">menu_book</span> Manage Projects</h2>
                    <button class="btn btn-primary" onclick="adminApp.openObjectiveModal()"><span class="material-icons">add</span> Add Project</button>
                </div>
                <table class="admin-table">
                    <thead><tr><th>Code</th><th>Project</th><th>Objective</th><th>Remarks</th><th>Actions</th></tr></thead>
                    <tbody id="admin-objectives-tbody"></tbody>
                </table>
            </div>

            <div id="admin-activities-view" class="hidden">
                <div class="admin-header">
                    <h2><button class="btn btn-secondary" onclick="adminApp.backToObjectives()"><span class="material-icons">arrow_back</span></button> <span id="admin-current-objective-name"></span> - Activities</h2>
                    <button class="btn btn-primary" onclick="adminApp.openActivityModal()"><span class="material-icons">add</span> Add Activity</button>
                </div>
                <table class="admin-table" style="font-size: 11px;">
                    <thead><tr><th>Order</th><th>Code</th><th>Target ID</th><th>Title</th><th>Desc</th><th>Shape/Align</th><th>Pad/Rad</th><th>Hand</th><th>Sample</th><th>Actions</th></tr></thead>
                    <tbody id="admin-activities-tbody"></tbody>
                </table>
            </div>

            <!-- Objective Modal -->
            <div id="modal-objective" class="admin-modal hidden">
                <div class="admin-modal-content">
                    <div class="admin-modal-header"><h3 id="modal-obj-title">Objective</h3></div>
                    <div class="form-grid-admin">
                        <input type="hidden" id="obj-id">
                        <div><label>Code (Auto-generated)</label><input type="text" id="obj-code" readonly style="opacity: 0.6; pointer-events: none;"></div>
                        <div><label>Project Code</label><input type="text" id="obj-project"></div>
                        <div class="full-width"><label>Project Title (Objective)</label><input type="text" id="obj-title-input"></div>
                        <div class="full-width"><label>Remarks</label><textarea id="obj-remarks"></textarea></div>
                    </div>
                    <div class="admin-actions">
                        <button class="btn btn-secondary" onclick="adminApp.closeModal('modal-objective')">Cancel</button>
                        <button class="btn btn-primary" onclick="adminApp.saveObjective()">Save</button>
                    </div>
                </div>
            </div>

            <!-- Activity Modal -->
            <div id="modal-activity" class="admin-modal hidden">
                <div class="admin-modal-content" style="width: 600px; max-width: 95%;">
                    <div class="admin-modal-header"><h3 id="modal-act-title">Activity</h3></div>
                    <div class="form-grid-admin">
                        <input type="hidden" id="act-id">
                        <div><label>Code (Auto)</label><input type="text" id="act-code" readonly style="opacity: 0.6; pointer-events: none;"></div>
                        <div><label>Target HTML ID</label><input type="text" id="act-target"></div>
                        <div class="full-width"><label>Title</label><input type="text" id="act-title-input"></div>
                        <div class="full-width"><label>Description</label><textarea id="act-desc"></textarea></div>
                        <div><label>Shape</label>
                            <select id="act-shape">
                                <option value="rect">Rectangle</option>
                                <option value="circle">Circle</option>
                            </select>
                        </div>
                        <div><label>Align</label>
                            <select id="act-align">
                                <option value="right">Right</option>
                                <option value="left">Left</option>
                                <option value="top">Top</option>
                                <option value="bottom">Bottom</option>
                            </select>
                        </div>
                        <div><label>Padding</label><input type="number" id="act-padding" value="10"></div>
                        <div><label>Radius (px)</label><input type="number" id="act-radius" value="8"></div>
                        <div><label>Sort Order</label><input type="number" id="act-sort" value="1"></div>
                        <div><label>Show Hand Pointer</label>
                            <select id="act-hand">
                                <option value="1">Yes</option>
                                <option value="0">No</option>
                            </select>
                        </div>
                        <div class="full-width"><label>Sample Value (Auto-fill)</label><input type="text" id="act-sample"></div>
                    </div>
                    <div class="admin-actions">
                        <button class="btn btn-secondary" onclick="adminApp.closeModal('modal-activity')">Cancel</button>
                        <button class="btn btn-primary" onclick="adminApp.saveActivity()">Save</button>
                    </div>
                </div>
            </div>
        `;
        mainView.appendChild(adminWrapper);

        // Map settings button fallback (if they didn't map the onclick manually)
        const settingsBtn = document.querySelector('.nav-actions .material-icons:nth-child(2)');
        if (settingsBtn && !settingsBtn.getAttribute('onclick')) {
            settingsBtn.style.cursor = 'pointer';
            settingsBtn.title = 'Admin Control Panel';
            settingsBtn.addEventListener('click', () => this.toggleAdminView());
        }
    }

    async toggleAdminView() {
        const adminWrapper = document.getElementById('admin-crud-wrapper');
        if (!adminWrapper) return;
        const isHidden = adminWrapper.style.display !== 'block';

        if (isHidden) {
            // Hide all other forms
            document.querySelectorAll('.form-container, .welcome-screen').forEach(el => {
                if (el.id !== 'admin-crud-wrapper') {
                    el.classList.add('hidden');
                    el.style.display = 'none';
                }
            });
            adminWrapper.style.display = 'block';
            const titleEl = document.getElementById('current-guide-name');
            if (titleEl) titleEl.innerText = 'Admin Management';
            await this.loadObjectives();
        } else {
            adminWrapper.style.display = 'none';
            const welcomeEl = document.getElementById('welcome-screen');
            if (welcomeEl) {
                welcomeEl.classList.remove('hidden');
                welcomeEl.style.display = 'flex';
            }
            const titleEl = document.getElementById('current-guide-name');
            if (titleEl) titleEl.innerText = 'Workflow Canvas';
        }
    }

    async doAction(payload) {
        try {
            const res = await fetch(this.API_CRUD, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(payload)
            });
            const data = await res.json();
            if (data && data.status === 'error') {
                alert('Backend Error: ' + data.message);
                console.error(data.message);
            }
            return data;
        } catch (e) {
            alert('Network Error (Is the backend running?): ' + e.message);
            return { status: 'error', message: e.message };
        }
    }

    async loadObjectives() {
        try {
            const res = await fetch(this.API_GET);
            if (!res.ok) throw new Error('Network response was not ok');
            this.objectives = await res.json();
            const tbody = document.getElementById('admin-objectives-tbody');
            if (!tbody) return;
            tbody.innerHTML = '';
            this.objectives.forEach(obj => {
                tbody.innerHTML += `
                    <tr>
                        <td>${obj.code}</td>
                        <td>${obj.project_code}</td>
                        <td>${obj.objective}</td>
                        <td>${obj.remarks || ''}</td>
                        <td>
                            <button class="btn btn-primary btn-action" onclick="adminApp.viewActivities('${obj.code}', '${obj.objective.replace(/'/g, "\\'")}')">Activities</button>
                            <button class="btn btn-secondary btn-action" onclick='adminApp.openObjectiveModal(${JSON.stringify(obj)})'>Edit</button>
                            <button class="btn btn-danger btn-action" onclick="adminApp.deleteObjective(${obj.id})">Del</button>
                        </td>
                    </tr>
                `;
            });
        } catch (e) {
            alert("Error connecting to backend API. Please make sure the backend is running at " + this.API_GET + "\nDetails: " + e.message);
        }
    }

    openObjectiveModal(obj = null) {
        document.getElementById('modal-obj-title').innerText = obj ? 'Edit Project' : 'New Project';
        document.getElementById('obj-id').value = obj ? obj.id : '';
        document.getElementById('obj-code').value = obj ? obj.code : Math.random().toString(36).substring(2, 8).toUpperCase();
        document.getElementById('obj-project').value = obj ? obj.project_code : '';
        document.getElementById('obj-title-input').value = obj ? obj.objective : '';
        document.getElementById('obj-remarks').value = obj ? (obj.remarks || '') : '';
        document.getElementById('modal-objective').classList.remove('hidden');
    }

    async saveObjective() {
        const id = document.getElementById('obj-id').value;
        const payload = {
            action: id ? 'update_objective' : 'create_objective',
            id: id,
            code: document.getElementById('obj-code').value,
            project_code: document.getElementById('obj-project').value,
            objective: document.getElementById('obj-title-input').value,
            remarks: document.getElementById('obj-remarks').value
        };
        await this.doAction(payload);
        this.closeModal('modal-objective');
        this.loadObjectives();
        if (window.app) window.app.fetchObjectives().then(() => window.app.renderSidebar());
    }

    async deleteObjective(id) {
        if (!confirm('Are you sure you want to delete this objective?')) return;
        await this.doAction({ action: 'delete_objective', id: id });
        this.loadObjectives();
        if (window.app) window.app.fetchObjectives().then(() => window.app.renderSidebar());
    }

    async viewActivities(code, name) {
        this.currentAdminGuide = code;
        document.getElementById('admin-current-objective-name').innerText = name;
        document.getElementById('admin-objectives-view').classList.add('hidden');
        document.getElementById('admin-activities-view').classList.remove('hidden');
        await this.loadActivities();
    }

    backToObjectives() {
        this.currentAdminGuide = null;
        document.getElementById('admin-activities-view').classList.add('hidden');
        document.getElementById('admin-objectives-view').classList.remove('hidden');
    }

    async loadActivities() {
        if (!this.currentAdminGuide) return;
        try {
            const res = await fetch(this.API_GET + '?objective_code=' + this.currentAdminGuide);
            if (!res.ok) throw new Error('Network response was not ok');
            const data = await res.json();
            const acts = data.activities || [];
            const tbody = document.getElementById('admin-activities-tbody');
            if (!tbody) return;
            tbody.innerHTML = '';
            acts.forEach(act => {
                tbody.innerHTML += `
                    <tr>
                        <td>${act.sort_order}</td>
                        <td>${act.code}</td>
                        <td>${act.target_id}</td>
                        <td>${act.title}</td>
                        <td>${(act.description && act.description.length > 20) ? act.description.substring(0, 20) + '...' : (act.description || '-')}</td>
                        <td>${act.shape} / ${act.align}</td>
                        <td>${act.padding}px / ${act.radius}px</td>
                        <td>${String(act.show_hand) === '1' ? 'Yes' : 'No'}</td>
                        <td>${act.sample_value || '-'}</td>
                        <td style="min-width: 100px;">
                            <button class="btn btn-secondary btn-action" onclick='adminApp.openActivityModal(${JSON.stringify(act).replace(/'/g, "&#39;")})'>Edit</button>
                            <button class="btn btn-danger btn-action" onclick="adminApp.deleteActivity(${act.id})">Del</button>
                        </td>
                    </tr>
                `;
            });
        } catch (e) {
            alert("Error connecting to API. " + e.message);
        }
    }

    openActivityModal(act = null) {
        document.getElementById('modal-act-title').innerText = act ? 'Edit Activity' : 'New Activity';
        document.getElementById('act-id').value = act ? act.id : '';
        document.getElementById('act-code').value = act ? act.code : Math.random().toString(36).substring(2, 8).toUpperCase();
        document.getElementById('act-target').value = act ? act.target_id : '';
        document.getElementById('act-title-input').value = act ? act.title : '';
        document.getElementById('act-desc').value = act ? (act.description || '') : '';
        document.getElementById('act-shape').value = act ? act.shape : 'rect';
        document.getElementById('act-align').value = act ? act.align : 'right';
        document.getElementById('act-padding').value = act ? act.padding : '10';
        document.getElementById('act-radius').value = act ? act.radius : '8';
        document.getElementById('act-sort').value = act ? act.sort_order : '1';
        document.getElementById('act-hand').value = act ? act.show_hand : '1';
        document.getElementById('act-sample').value = act ? (act.sample_value || '') : '';
        document.getElementById('modal-activity').classList.remove('hidden');
    }

    async saveActivity() {
        const id = document.getElementById('act-id').value;
        const payload = {
            action: id ? 'update_activity' : 'create_activity',
            id: id,
            ug_tour_objective: this.currentAdminGuide,
            code: document.getElementById('act-code').value,
            target_id: document.getElementById('act-target').value,
            title: document.getElementById('act-title-input').value,
            description: document.getElementById('act-desc').value,
            shape: document.getElementById('act-shape').value,
            align: document.getElementById('act-align').value,
            padding: document.getElementById('act-padding').value,
            radius: document.getElementById('act-radius').value,
            sort_order: document.getElementById('act-sort').value,
            show_hand: document.getElementById('act-hand').value,
            sample_value: document.getElementById('act-sample').value
        };
        await this.doAction(payload);
        this.closeModal('modal-activity');
        this.loadActivities();
    }

    async deleteActivity(id) {
        if (!confirm('Are you sure you want to delete this activity?')) return;
        await this.doAction({ action: 'delete_activity', id: id });
        this.loadActivities();
    }

    closeModal(id) {
        document.getElementById(id).classList.add('hidden');
    }
}

// Initialize Admin App
window.adminApp = new AdminApp();
