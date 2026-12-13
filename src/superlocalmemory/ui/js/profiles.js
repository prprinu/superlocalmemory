
function slmProjectLabel(name,profiles) {
    function base(v) {
        const saved=profiles.find(p=>p.name===v);
        if(saved && saved.appLabel)return saved.appLabel;
        return v.replace(/-[0-9a-f]{12}$/i,'').replace(/-+$/,'') || v;
    }
    var label=base(name);
    var group=profiles.map(function(p){return p.name;}).filter(function(v){return base(v)===label;}).sort();
    return group.length>1 ? label+'（'+(group.indexOf(name)+1)+'）' : label;
}
// SuperLocalMemory V2 - Profile Management
// Depends on: core.js

function fillProjectGroups(select, profiles, active, views) {
    const clients = ['Codex', 'Claude Code', 'Antigravity', 'Gemini'];
    const groups = new Map(clients.map(label => [label, []]));
    const visible = profiles.filter(p => !p.testOnly);
    select.replaceChildren();
    if (!visible.some(p => p.name === active)) {
        const placeholder = new Option('选择项目', '', true, true);
        placeholder.disabled = true;
        select.append(placeholder);
    }
    for (const p of visible) {
        const sources = clients.filter(name => p.sources?.includes(name));
        const group = p.name === 'default' ? '系统' : sources.join(' + ') || '其他项目';
        if (!groups.has(group)) groups.set(group, []);
        const label = p.name === 'default' ? '默认空间' : slmProjectLabel(p.name,visible);
        const option = new Option(label,p.name,false,p.name===active);
        if (p.memoryOnlySources?.length) option.dataset.memoryOnly = p.memoryOnlySources.join('、');
        groups.get(group).push(option);
    }
    const combined = [...groups.keys()].filter(name => name.includes(' + ')).sort();
    for (const name of [...combined,...clients,'其他项目','系统']) {
        const options = groups.get(name) || [];
        options.sort((a,b) => a.text.localeCompare(b.text,'zh-CN'));
        if (views && (name==='Claude Code'||name==='Antigravity')) {
            const shortcut = new Option(name==='Claude Code'?'全部文件夹与子会话':'无文件夹会话','');
            shortcut.dataset.view=name==='Claude Code'?'claude':'loose';
            shortcut.dataset.source=name;
            options.unshift(shortcut);
        }
        if (!options.length) continue;
        const group=document.createElement('optgroup');
        group.label=name;
        group.append(...options);
        select.append(group);
    }
    if (!visible.some(p => p.name === active)) select.selectedIndex=0;
    window.mountProjectGlass?.(select);
}

async function loadProfiles() {
    try {
        const response=await fetch('/api/profiles',{headers:{'X-Local-Chat':'labels'},cache:'no-store'});
        if (!response.ok) throw Error('Profile list unavailable');
        const data=await response.json();
        const profiles=data.profiles||[];
        const active=data.active_profile||'default';
        for (const id of ['profile-select','project-picker']) {
            const select=document.getElementById(id);
            if (select) fillProjectGroups(select, profiles, active, id==='project-picker');
        }
    } catch (error) {
        console.error('Error loading profiles:',error);
    }
}

var PROFILE_NAME_RE = /^[a-zA-Z0-9_-]+$/;

// POST /api/profiles/create → { ok, status, detail }. Pure API step, no UI.
async function _postCreateProfile(name) {
    try {
        var response = await fetch('/api/profiles/create', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ profile_name: name })
        });
        var data = {};
        try { data = await response.json(); } catch (e) { /* empty body */ }
        return { ok: response.ok, status: response.status, detail: data.detail || '' };
    } catch (error) {
        console.error('Error creating profile:', error);
        return { ok: false, status: 0, detail: 'Network error creating profile' };
    }
}

// Refresh every profile-aware surface after a successful create.
function _afterProfileMutation() {
    // Small delay so the backend has persisted to both stores before re-read.
    setTimeout(function () {
        loadProfiles();
        if (typeof loadProfilesTable === 'function') loadProfilesTable();
    }, 300);
}

// Entry point used by the sidebar "+", the legacy Profiles-tab form, and the
// data-act-click="create-profile" button. Resolves a name from (a) an explicit
// override, (b) the legacy #new-profile-name input, or (c) an OD-styled modal —
// never the native prompt() (crude for the non-technical dashboard users).
async function createProfile(nameOverride) {
    var name = (typeof nameOverride === 'string' && nameOverride) ? nameOverride : '';
    if (!name) {
        var input = document.getElementById('new-profile-name');
        if (input && input.value.trim()) name = input.value.trim();
    }
    if (!name) {
        openCreateProfileModal();
        return;
    }
    if (!PROFILE_NAME_RE.test(name)) {
        showToast('Invalid name. Use letters, numbers, dashes, underscores.');
        return;
    }
    var res = await _postCreateProfile(name);
    if (res.status === 409) { showToast('Profile "' + name + '" already exists'); return; }
    if (!res.ok) { showToast(res.detail || 'Failed to create profile'); return; }
    showToast('Profile "' + name + '" created');
    var legacyInput = document.getElementById('new-profile-name');
    if (legacyInput) legacyInput.value = '';
    _afterProfileMutation();
}

// OD-styled create-profile dialog. Lazily built, reused across opens. Inline
// validation + 409 handling; ESC / backdrop / Cancel dismiss; Enter submits.
function _profileDialogFrame() {
    var overlay = document.createElement('div');
    overlay.id = 'od-create-profile-overlay';
    overlay.setAttribute('role', 'dialog');
    overlay.setAttribute('aria-modal', 'true');
    overlay.setAttribute('aria-label', 'Create a new profile');
    overlay.style.cssText =
        'position:fixed;inset:0;z-index:11000;display:flex;align-items:center;' +
        'justify-content:center;background:rgba(0,0,0,0.45);backdrop-filter:blur(2px);';

    var card = document.createElement('div');
    card.style.cssText =
        'width:min(420px,92vw);background:var(--card,#1a1f2e);color:var(--fg,#e8ecf3);' +
        'border:1px solid var(--border,rgba(255,255,255,0.1));border-radius:14px;' +
        'box-shadow:0 20px 60px rgba(0,0,0,0.4);padding:22px 22px 18px;';

    var h = document.createElement('h3');
    h.textContent = 'Create a new profile';
    h.style.cssText = 'margin:0 0 4px;font-size:1.05rem;font-weight:600;';
    var sub = document.createElement('p');
    sub.textContent = 'Each profile is a fully isolated memory space.';
    sub.style.cssText = 'margin:0 0 16px;font-size:0.8125rem;color:var(--fg-3,#8b93a7);';

    return {overlay:overlay, card:card, h:h, sub:sub};
}

function _profileDialogFields() {
    var input = document.createElement('input');
    input.type = 'text';
    input.maxLength = 32;
    input.placeholder = 'e.g. work, personal, project-x';
    input.setAttribute('aria-label', 'Profile name');
    input.style.cssText =
        'width:100%;box-sizing:border-box;padding:10px 12px;font-size:0.9rem;' +
        'background:var(--page,rgba(255,255,255,0.04));color:var(--fg,#e8ecf3);' +
        'border:1px solid var(--border,rgba(255,255,255,0.14));border-radius:8px;outline:none;';

    var err = document.createElement('div');
    err.id = 'od-profile-error';
    err.setAttribute('role', 'status');
    input.setAttribute('aria-describedby', err.id);
    err.style.cssText = 'min-height:18px;margin:6px 2px 0;font-size:0.75rem;color:#ff6b6b;';

    return {input:input, err:err};
}

function _profileDialogActions() {
    var actions = document.createElement('div');
    actions.style.cssText = 'display:flex;gap:8px;justify-content:flex-end;margin-top:16px;';

    var cancel = document.createElement('button');
    cancel.type = 'button';
    cancel.textContent = 'Cancel';
    cancel.style.cssText =
        'padding:8px 14px;font-size:0.85rem;border-radius:8px;cursor:pointer;' +
        'background:transparent;color:var(--fg-3,#8b93a7);' +
        'border:1px solid var(--border,rgba(255,255,255,0.14));';

    var create = document.createElement('button');
    create.type = 'button';
    create.textContent = 'Create profile';
    create.style.cssText =
        'padding:8px 16px;font-size:0.85rem;border-radius:8px;cursor:pointer;' +
        'background:var(--violet,#7c5cff);color:#fff;border:1px solid transparent;font-weight:600;';

    return {actions:actions, cancel:cancel, create:create};
}

function _closeProfileDialog(view) {
    var overlay=view.overlay, opener=view.opener;
        document.removeEventListener('keydown', view.onKey);
        overlay.remove();
        if (opener && opener.isConnected) opener.focus();
    }

function _profileDialogKey(view, e) {
    var input=view.input, cancel=view.cancel, create=view.create;
        if (e.key === 'Escape') { e.preventDefault(); _closeProfileDialog(view); }
        else if (e.key === 'Tab') {
            var fields = [input, cancel, create].filter(function (field) { return !field.disabled; });
            var first = fields[0], last = fields[fields.length - 1];
            if (fields.indexOf(document.activeElement) < 0) { e.preventDefault(); (e.shiftKey ? last : first).focus(); return; }
            if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
            else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
        } else if (e.key === 'Enter' && e.target === input) { e.preventDefault(); _submitProfileDialog(view); }
    }

async function _submitProfileDialog(view) {
    var input=view.input, err=view.err, create=view.create;
        if (create.disabled) return;
        var name = input.value.trim();
        if (!name) { err.textContent = 'Please enter a profile name.'; return; }
        if (!PROFILE_NAME_RE.test(name)) {
            err.textContent = 'Use only letters, numbers, dashes and underscores.';
            return;
        }
        create.disabled = true;
        create.textContent = 'Creating…';
        err.textContent = '';
        var res = await _postCreateProfile(name);
        if (res.status === 409) {
            err.textContent = 'A profile named "' + name + '" already exists.';
            create.disabled = false; create.textContent = 'Create profile';
            return;
        }
        if (!res.ok) {
            err.textContent = res.detail || 'Failed to create profile.';
            create.disabled = false; create.textContent = 'Create profile';
            return;
        }
        _closeProfileDialog(view);
        showToast('Profile "' + name + '" created');
        _afterProfileMutation();
    }


function openCreateProfileModal() {
    var existing = document.getElementById('od-create-profile-overlay');
    if (existing) return;
    var view = Object.assign({opener:document.activeElement}, _profileDialogFrame(),
        _profileDialogFields(), _profileDialogActions());
    var {overlay,card,h,sub,input,err,actions,cancel,create} = view;
    actions.appendChild(cancel);
    actions.appendChild(create);
    card.appendChild(h);
    card.appendChild(sub);
    card.appendChild(input);
    card.appendChild(err);
    card.appendChild(actions);
    overlay.appendChild(card);
    document.body.appendChild(overlay);
    setTimeout(function () { input.focus(); }, 30);

    view.onKey = function(e) {_profileDialogKey(view,e);};
    cancel.addEventListener('click', function(){_closeProfileDialog(view);});
    create.addEventListener('click', function(){_submitProfileDialog(view);});
    overlay.addEventListener('click', function(e){if(e.target===overlay)_closeProfileDialog(view);});
    document.addEventListener('keydown', view.onKey);
}

async function deleteProfile(name) {
    if (name === 'default') {
        showToast('Cannot delete the default profile');
        return;
    }
    var confirmed = await confirmDestructive({
        title: 'Delete profile',
        target: '"' + name + '"',
        consequence: 'Its memories will be moved to the default profile.',
        confirmLabel: 'Delete',
    });
    if (!confirmed) return;
    try {
        var response = await fetch('/api/profiles/' + encodeURIComponent(name), {
            method: 'DELETE'
        });
        var data = await response.json();
        if (!response.ok) {
            showToast(data.detail || 'Failed to delete profile');
            return;
        }
        showToast(data.message || 'Profile deleted');
        loadProfiles();
        loadProfilesTable();
        loadStats();
    } catch (error) {
        console.error('Error deleting profile:', error);
        showToast('Error deleting profile');
    }
}

async function loadProfilesTable() {
    var container = document.getElementById('profiles-table');
    if (!container) return;
    try {
        var response = await fetch('/api/profiles',{headers:{'X-Local-Chat':'labels'},cache:'no-store'});
        var data = await response.json();
        var profiles = data.profiles || [];
        var active = data.active_profile || 'default';

        if (profiles.length === 0) {
            showEmpty('profiles-table', 'people', 'No profiles found.');
            return;
        }

        var table = document.createElement('table');
        table.className = 'table table-sm mb-0';
        var thead = document.createElement('thead');
        var headRow = document.createElement('tr');
        ['Name', 'Memories', 'Status', 'Actions'].forEach(function(h) {
            var th = document.createElement('th');
            th.textContent = h;
            headRow.appendChild(th);
        });
        thead.appendChild(headRow);
        table.appendChild(thead);

        var tbody = document.createElement('tbody');
        profiles.forEach(function(p) {
            var row = document.createElement('tr');

            var nameCell = document.createElement('td');
            var nameIcon = document.createElement('i');
            nameIcon.className = 'bi bi-person me-1';
            nameCell.appendChild(nameIcon);
            nameCell.appendChild(document.createTextNode(slmProjectLabel(p.name,profiles)));
            row.appendChild(nameCell);

            var countCell = document.createElement('td');
            countCell.textContent = (p.memory_count || 0) + ' memories';
            row.appendChild(countCell);

            var statusCell = document.createElement('td');
            if (p.name === active) {
                var badge = document.createElement('span');
                badge.className = 'badge bg-success';
                badge.textContent = 'Active';
                statusCell.appendChild(badge);
            } else {
                var switchBtn = document.createElement('button');
                switchBtn.className = 'btn btn-sm btn-outline-primary';
                switchBtn.textContent = 'Switch';
                switchBtn.addEventListener('click', (function(n) {
                    return function() { switchProfile(n); };
                })(p.name));
                statusCell.appendChild(switchBtn);
            }
            row.appendChild(statusCell);

            var actionsCell = document.createElement('td');
            if (p.name !== 'default') {
                var delBtn = document.createElement('button');
                delBtn.className = 'btn btn-sm btn-outline-danger btn-delete-profile';
                delBtn.title = 'Delete profile';
                var delIcon = document.createElement('i');
                delIcon.className = 'bi bi-trash';
                delBtn.appendChild(delIcon);
                delBtn.addEventListener('click', (function(n) {
                    return function() { deleteProfile(n); };
                })(p.name));
                actionsCell.appendChild(delBtn);
            } else {
                var protectedBadge = document.createElement('span');
                protectedBadge.className = 'badge bg-secondary';
                protectedBadge.textContent = 'Protected';
                actionsCell.appendChild(protectedBadge);
            }
            row.appendChild(actionsCell);

            tbody.appendChild(row);
        });
        table.appendChild(tbody);

        container.textContent = '';
        container.appendChild(table);
    } catch (error) {
        console.error('Error loading profiles table:', error);
        showEmpty('profiles-table', 'exclamation-triangle', 'Failed to load profiles');
    }
}

var profileBusy = false;
async function switchProfile(profileName) {
    if (profileBusy) return false;
    profileBusy = true;
    var controls = document.querySelectorAll('#profile-select,#project-picker');
    controls.forEach(function(c){c.disabled = true;});
    var notice = document.createElement('div');
    notice.setAttribute('role','status');
    notice.style.cssText = 'position:fixed;top:14px;left:50%;transform:translateX(-50%);padding:12px 20px;background:#332474;color:white;border-radius:10px;z-index:99999';
    notice.textContent = '正在切换项目，请稍候…';
    document.body.appendChild(notice);
    var timer = setTimeout(function(){notice.textContent = '正在等待后台整理完当前记忆，稍后自动切换…';},2000);
    try {
        for (var attempt=0; attempt<3; attempt++) {
        var response = await fetch('/api/profiles/' + encodeURIComponent(profileName) + '/switch', {
            method: 'POST'
        });
        var data = await response.json();
        if (response.status === 503 && /in-flight operation/.test(String(data.detail)) && attempt < 2) continue;
        break;
        }
        var acknowledged = response.ok && data.success === true &&
            data.active_profile === profileName && Number.isInteger(data.generation);
        if (acknowledged) {
            // A profile switch is a full context change: reload the whole
            // dashboard so EVERY pane, KPI, graph, and table reflects the new
            // profile. Piecemeal per-pane refresh (the legacy loadX pile) left
            // stale cross-profile data in any pane that wasn't re-fetched, and
            // the OD dashboard's panes aren't driven by those legacy loaders.
            showToast('项目已切换，正在刷新…');
            setTimeout(function () {
                try { window.location.reload(); } catch (e) { /* headless/jsdom */ }
            }, 350);
            return true;
        } else {
            showToast(data.detail || 'Daemon did not acknowledge the requested profile');
            // Restore the selector from daemon runtime truth after any failure
            // or mismatched acknowledgement.
            loadProfiles();
            return false;
        }
    } catch (error) {
        console.error('Error switching profile:', error);
        showToast('切换失败，请检查本地服务');
        loadProfiles();
        return false;
    } finally {
        clearTimeout(timer);
        if (!acknowledged) {
            notice.remove();
            profileBusy = false;
            controls.forEach(function(c){c.disabled = false;});
        } else notice.textContent = '已切换，正在刷新…';
    }
}
