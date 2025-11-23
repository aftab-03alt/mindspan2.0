
import { getSession, signUp, signIn, signOut, getTopics, getTopic, addTopic, updateTopic, deleteTopic, calculateNextDueDate } from './database.js?v=13';

// --- ICONS ---
const ICONS = {
    allTopics: `<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 6h16M4 12h16M4 18h16"/></svg>`,
    addTopic: `<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 5v14M5 12h14"/></svg>`,
    dueTopics: `<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 0 0 2-2V7a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2zM7 15h.01M10 15h.01M13 15h.01"/></svg>`,
    calendar: `<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="18" rx="2" ry="2"></rect><line x1="16" y1="2" x2="16" y2="6"></line><line x1="8" y1="2" x2="8" y2="6"></line><line x1="3" y1="10" x2="21" y2="10"></line></svg>`,
    settings: `<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12.22 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.73l-.43.25a2 2 0 0 1-2 0l-.15-.08a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.15.1a2 2 0 0 1 0 2l-.15.08a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.15-.08a2 2 0 0 1 2 0l.43.25a2 2 0 0 1 1 1.73V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.73l.43-.25a2 2 0 0 1 2 0l.15.08a2 2 0 0 0 2.73-.73l-.22-.38a2 2 0 0 0-.73-2.73l-.15-.08a2 2 0 0 1 0-2l.15-.08a2 2 0 0 0 .73-2.73l-.22-.38a2 2 0 0 0-2.73-.73l-.15.08a2 2 0 0 1-2 0l-.43-.25a2 2 0 0 1-1-1.73V4a2 2 0 0 0-2-2z"></path><circle cx="12" cy="12" r="3"></circle></svg>`
};

const applyTheme = (theme) => {
    document.documentElement.dataset.theme = theme;
    localStorage.setItem('mindsprout-theme', theme);
};

const loadTheme = () => {
    const savedTheme = localStorage.getItem('mindsprout-theme') || 'light';
    applyTheme(savedTheme);
};

const truncate = (str, words) => {
    if (!str) return '';
    return str.split(' ').slice(0, words).join(' ') + (str.split(' ').length > words ? '...' : '');
};

class AuthView extends HTMLElement {
    constructor() {
        super();
        this.attachShadow({ mode: 'open' });
        this.isLogin = true;
    }
    connectedCallback() { this.render(); }
    render() {
        this.shadowRoot.innerHTML = `
            <style>@import 'style.css'; .auth-container { max-width: 400px; margin: 5rem auto; padding: 2.5rem; background: var(--card); border-radius: 16px; box-shadow: 0 8px 24px var(--shadow); text-align: center; } h2 { color: var(--text); margin-bottom: 2rem; } form { display: flex; flex-direction: column; gap: 1.5rem; } button { background-color: var(--primary); color: white; } .toggle-auth { background: none; border: none; color: var(--primary); cursor: pointer; padding: 0.5rem; margin-top: 1.5rem; } .error-message { color: #f44336; margin-top: 1rem; font-size: 0.9rem; display: none; }</style>
            <div class="auth-container">
                <h2>${this.isLogin ? 'Sign In' : 'Sign Up'}</h2>
                <form id="auth-form">
                    <input type="email" id="email" placeholder="Email" required>
                    <input type="password" id="password" placeholder="Password" required>
                    <button type="submit">${this.isLogin ? 'Sign In' : 'Sign Up'}</button>
                </form>
                <p id="error-message" class="error-message"></p>
                <button id="toggle-auth" class="toggle-auth">${this.isLogin ? 'Need an account? Sign Up' : 'Have an account? Sign In'}</button>
            </div>`;
        this.addEventListeners();
    }
    addEventListeners() {
        this.shadowRoot.getElementById('auth-form').addEventListener('submit', async (e) => {
            e.preventDefault();
            const errEl = this.shadowRoot.getElementById('error-message');
            errEl.style.display = 'none';
            const email = this.shadowRoot.getElementById('email').value;
            const password = this.shadowRoot.getElementById('password').value;
            const { error } = this.isLogin ? await signIn(email, password) : await signUp(email, password);
            if (error) {
                errEl.textContent = error.message;
                errEl.style.display = 'block';
            } else {
                window.location.reload();
            }
        });
        this.shadowRoot.getElementById('toggle-auth').addEventListener('click', () => {
            this.isLogin = !this.isLogin;
            this.render();
        });
    }
}
customElements.define('auth-view', AuthView);

class AppShell extends HTMLElement {
    constructor() {
        super();
        this.attachShadow({ mode: 'open' });
        this.shadowRoot.innerHTML = `
            <style>@import 'style.css'; nav a svg { color: var(--text); }</style>
            <div class="mobile-header">
                <button class="hamburger-menu"><span class="bar"></span><span class="bar"></span><span class="bar"></span></button>
                <h1>MindSprout</h1>
            </div>
            <div class="shell-container">
                <nav>
                    <h1>MindSprout</h1>
                    <ul>
                        <li><a href="#" data-view="all-topics" class="active">${ICONS.allTopics}<span>All Topics</span></a></li>
                        <li><a href="#" data-view="add-topic">${ICONS.addTopic}<span>Add Topic</span></a></li>
                        <li><a href="#" data-view="due-topics">${ICONS.dueTopics}<span>Due Topics</span></a></li>
                        <li><a href="#" data-view="calendar">${ICONS.calendar}<span>Calendar</span></a></li>
                        <li><a href="#" data-view="settings">${ICONS.settings}<span>Settings</span></a></li>
                    </ul>
                </nav>
                <main id="content"></main>
            </div>`;
        const nav = this.shadowRoot.querySelector('nav');
        this.shadowRoot.querySelector('.hamburger-menu').addEventListener('click', () => nav.classList.toggle('open'));
        this.shadowRoot.querySelectorAll('nav a').forEach(link => {
            link.addEventListener('click', () => { if (window.innerWidth <= 768) nav.classList.remove('open'); });
        });
    }
}
customElements.define('app-shell', AppShell);

async function initializeApp() {
    loadTheme();
    if (!(await getSession())) {
        document.body.innerHTML = '<auth-view></auth-view>';
        return;
    }

    document.body.innerHTML = '<app-shell></app-shell>';
    const content = document.querySelector('app-shell').shadowRoot.getElementById('content');
    const navLinks = document.querySelector('app-shell').shadowRoot.querySelectorAll('nav a');

    window.updateContentView = (view, params = {}) => {
        const views = {
            'all-topics': '<topic-list></topic-list>',
            'add-topic': '<add-topic-form></add-topic-form>',
            'due-topics': '<due-topics></due-topics>',
            'calendar': '<calendar-view></calendar-view>',
            'settings': '<settings-view></settings-view>',
            'topic-detail': `<topic-detail topic-id="${params.topicId}"></topic-detail>`,
            'edit-topic-form': `<edit-topic-form topic-id="${params.topicId}"></edit-topic-form>`,
            'tagged-topics-list': `<tagged-topics-list tag="${params.tag}"></tagged-topics-list>`,
            'day-topics': `<day-topics date="${params.date}"></day-topics>`
        };
        content.innerHTML = views[view] || views['all-topics'];
        navLinks.forEach(l => l.classList.remove('active'));
        const activeLink = document.querySelector('app-shell').shadowRoot.querySelector(`nav a[data-view="${view}"]`);
        if (activeLink) activeLink.classList.add('active');
    };

    navLinks.forEach(link => {
        link.addEventListener('click', (e) => {
            e.preventDefault();
            window.updateContentView(e.currentTarget.dataset.view);
        });
    });

    window.updateContentView('all-topics');
}

document.addEventListener('DOMContentLoaded', initializeApp);

const topicListStyles = `@import 'style.css';`;

class TopicList extends HTMLElement {
    constructor() { super(); this.attachShadow({ mode: 'open' }); }
    connectedCallback() { this.loadTopics(); }
    async loadTopics() {
        const topics = await getTopics();
        let topicCards = '<p>No topics yet. Add one!</p>';
        if (topics.length > 0) {
            topicCards = topics.map(topic => `
                <div class="topic-card" data-topic-id="${topic.id}">
                    <div class="topic-header">
                        <div class="topic-title"><h3 title="${topic.title}">${topic.title}</h3></div>
                        <div class="topic-actions">
                            <button class="view-btn">View</button>
                            <button class="edit-btn">Edit</button>
                            <button class="delete-btn">Delete</button>
                        </div>
                    </div>
                    <div class="topic-body">
                        <p class="notes">${truncate(topic.notes, 20)}</p>
                        <div class="tags">${topic.tags ? topic.tags.map(tag => `<span class="tag-link">${tag}</span>`).join('') : ''}</div>
                    </div>
                </div>`).join('');
        }
        this.shadowRoot.innerHTML = `<style>${topicListStyles}</style><h2>All Topics</h2>${topicCards}`;
        this.addEventListeners();
    }
    addEventListeners() {
        this.shadowRoot.querySelectorAll('[data-topic-id]').forEach(card => {
            card.querySelector('.view-btn').addEventListener('click', () => window.updateContentView('topic-detail', { topicId: card.dataset.topicId }));
            card.querySelector('.edit-btn').addEventListener('click', () => window.updateContentView('edit-topic-form', { topicId: card.dataset.topicId }));
            card.querySelector('.delete-btn').addEventListener('click', async () => {
                await deleteTopic(card.dataset.topicId);
                this.loadTopics();
            });
            card.querySelectorAll('.tag-link').forEach(tag => {
                tag.addEventListener('click', () => window.updateContentView('tagged-topics-list', { tag: tag.textContent }));
            });
        });
    }
}
customElements.define('topic-list', TopicList);

class TaggedTopicsList extends HTMLElement {
    constructor() { super(); this.attachShadow({ mode: 'open' }); }
    connectedCallback() { this.loadTopics(); }
    async loadTopics() {
        const tag = this.getAttribute('tag');
        const topics = (await getTopics()).filter(t => t.tags && t.tags.includes(tag));
        this.shadowRoot.innerHTML = `
            <style>${topicListStyles} #back-btn { margin-top: 1.5rem; }</style>
            <h2>Topics tagged with "#${tag}"</h2>
            ${topics.length > 0 ? topics.map(topic => `
                <div class="topic-card" data-topic-id="${topic.id}">
                    <div class="topic-header"><div class="topic-title"><h3 title="${topic.title}">${topic.title}</h3></div></div>
                    <p class="notes">${truncate(topic.notes, 20)}</p>
                </div>`).join('') : '<p>No topics found.</p>'}
            <button id="back-btn">Back to All Topics</button>
        `;
        this.shadowRoot.getElementById('back-btn').addEventListener('click', () => window.updateContentView('all-topics'));
    }
}
customElements.define('tagged-topics-list', TaggedTopicsList);

class AddTopicForm extends HTMLElement {
    constructor() { super(); this.attachShadow({ mode: 'open' }); }
    connectedCallback() {
        this.shadowRoot.innerHTML = `
            <style>
                @import 'style.css';
                .form-container { max-width: 600px; margin: 0 auto; }
                .form-group { margin-bottom: 1.5rem; }
                .form-group label { display: block; font-weight: 600; margin-bottom: 0.75rem; font-size: 1.1rem; color: var(--text); }
                input, textarea { font-size: 1rem !important; padding: 0.9rem !important; }
                #add-topic-form button { width: 100%; padding: 1rem; font-size: 1.1rem; }
            </style>
            <div class="form-container">
                <h2>Add a New Topic</h2>
                <form id="add-topic-form">
                    <div class="form-group">
                        <label for="topic-title">Topic Title</label>
                        <input type="text" id="topic-title" placeholder="e.g., The Laws of Thermodynamics" required>
                    </div>
                    <div class="form-group">
                        <label for="topic-notes">Notes</label>
                        <textarea id="topic-notes" placeholder="Add key concepts, formulas, or connections..." rows="6"></textarea>
                    </div>
                    <div class="form-group">
                        <label for="topic-tags">Tags</label>
                        <input type="text" id="topic-tags" placeholder="e.g., physics, science, spaced-repetition">
                    </div>
                    <button type="submit">Add Topic</button>
                </form>
            </div>`;
        this.shadowRoot.getElementById('add-topic-form').addEventListener('submit', async (e) => {
            e.preventDefault();
            const today = new Date().toISOString().slice(0, 10);
            await addTopic({
                title: this.shadowRoot.getElementById('topic-title').value,
                notes: this.shadowRoot.getElementById('topic-notes').value,
                tags: this.shadowRoot.getElementById('topic-tags').value.split(',').map(t => t.trim()).filter(Boolean),
                last_reviewed: today, due_date: today, ease_factor: 2.5, interval: 1
            });
            window.updateContentView('all-topics');
        });
    }
}
customElements.define('add-topic-form', AddTopicForm);

class SettingsView extends HTMLElement {
    constructor() { super(); this.attachShadow({ mode: 'open' }); }
    connectedCallback() {
        this.shadowRoot.innerHTML = `
            <style>@import 'style.css'; .settings-container { display: flex; flex-direction: column; gap: 1.5rem; max-width: 500px; } .theme-buttons { display: flex; gap: 1rem; } #sign-out-btn { background-color: #f44336; color: white; margin-top: 2rem; align-self: start; }</style>
            <h2>Settings</h2>
            <div class="settings-container">
                <h3>Theme</h3>
                <div class="theme-buttons">
                    <button class="btn" data-theme="light">Light</button>
                    <button class="btn" data-theme="dark">Dark</button>
                </div>
                <button id="sign-out-btn">Sign Out</button>
            </div>`;
        this.shadowRoot.querySelectorAll('.theme-buttons button').forEach(b => b.addEventListener('click', e => applyTheme(e.target.dataset.theme)));
        this.shadowRoot.getElementById('sign-out-btn').addEventListener('click', async () => {
            await signOut();
            window.location.reload();
        });
    }
}
customElements.define('settings-view', SettingsView);

class DueTopics extends HTMLElement {
    constructor() { super(); this.attachShadow({ mode: 'open' }); }
    connectedCallback() { this.loadDueTopics(); }
    async loadDueTopics() {
        const today = new Date().toISOString().slice(0, 10);
        const topics = (await getTopics()).filter(t => t.due_date && t.due_date <= today);
        this.shadowRoot.innerHTML = `
            <style> @import 'style.css'; .review-buttons { margin-top: 1rem; display: flex; gap: 0.5rem; } .review-btn { color: white; } .review-btn.again { background-color: #f44336; } .review-btn.good { background-color: #4caf50; } .review-btn.easy { background-color: #2196f3; } </style>
            <h2>Due Topics</h2>
            ${topics.length > 0 ? topics.map(topic => `
                <div class="topic-card" data-topic-id="${topic.id}">
                    <h3>${topic.title}</h3><p>${topic.notes || ''}</p>
                    <div class="review-buttons">
                        <button class="review-btn again" data-quality="3">Again</button>
                        <button class="review-btn good" data-quality="4">Good</button>
                        <button class="review-btn easy" data-quality="5">Easy</button>
                    </div>
                </div>`).join('') : '<p>No topics due today!</p>'}
        `;
        this.shadowRoot.querySelectorAll('.review-btn').forEach(b => b.addEventListener('click', async (e) => {
            const card = e.target.closest('.topic-card');
            const topic = (await getTopics()).find(t => t.id == card.dataset.topicId);
            if (topic) {
                const { id, created_at, ...updatedTopic } = calculateNextDueDate(topic, parseInt(e.target.dataset.quality, 10));
                await updateTopic(topic.id, updatedTopic);
                this.loadDueTopics();
            }
        }));
    }
}
customElements.define('due-topics', DueTopics);

class CalendarView extends HTMLElement {
    constructor() {
        super();
        this.attachShadow({ mode: 'open' });
        this.currentDate = new Date();
    }

    connectedCallback() {
        this.render();
    }

    async render() {
        const topics = await getTopics();
        const year = this.currentDate.getFullYear();
        const month = this.currentDate.getMonth();
        const monthName = this.currentDate.toLocaleString('default', { month: 'long' });

        const daysInMonth = new Date(year, month + 1, 0).getDate();
        const startDay = new Date(year, month, 1).getDay();

        let days = Array(startDay).fill('<div class="calendar-day empty"></div>');
        for (let i = 1; i <= daysInMonth; i++) {
            const dateStr = `${year}-${String(month + 1).padStart(2, '0')}-${String(i).padStart(2, '0')}`;
            const dueTopics = topics.filter(t => t.due_date === dateStr);
            const dueCount = dueTopics.length;
            const isToday = new Date().toDateString() === new Date(year, month, i).toDateString();
            days.push(`
                <div class="calendar-day ${isToday ? 'today' : ''} ${dueCount > 0 ? 'has-topics' : ''}" data-date="${dateStr}">
                    <span>${i}</span>
                    ${dueCount > 0 ? `<div class="topic-count-badge">${dueCount}</div>` : ''}
                </div>`);
        }

        this.shadowRoot.innerHTML = `
            <style>
                @import 'style.css';
                .calendar-container { background-color: var(--card); padding: 1.5rem; border-radius: 16px; box-shadow: 0 8px 24px var(--shadow); }
                .calendar-header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 1rem; }
                .calendar-header h2 { margin: 0; font-size: 1.5rem; color: var(--primary); }
                .nav-btn { background: none; border: none; cursor: pointer; color: var(--primary); font-size: 1.25rem; padding: 0.25rem; }
                .calendar-grid { display: grid; grid-template-columns: repeat(7, 1fr); gap: 5px; }
                .day-name { text-align: center; font-weight: 600; font-size: 0.8rem; color: var(--text); padding-bottom: 0.5rem; }
                .calendar-day { border: 1px solid var(--border); border-radius: 8px; padding: 0.5rem; transition: all 0.2s; position: relative; aspect-ratio: 1 / 1; }
                .calendar-day.has-topics { cursor: pointer; }
                .calendar-day.has-topics:hover { background-color: var(--shadow); }
                .calendar-day span { font-size: 0.8rem; }
                .calendar-day.today { border-color: var(--primary); box-shadow: 0 0 10px var(--shadow); }
                .calendar-day.empty { background-color: transparent; border: none; }
                .topic-count-badge { background: var(--primary); color: white; border-radius: 50%; width: 20px; height: 20px; display: flex; align-items: center; justify-content: center; font-size: 0.7rem; position: absolute; top: 5px; right: 5px; }
                @media (min-width: 769px) {
                    .calendar-container { padding: 2.5rem; }
                    .calendar-header h2 { font-size: 1.75rem; }
                    .nav-btn { font-size: 1.5rem; padding: 0.5rem; }
                    .calendar-grid { gap: 10px; }
                    .day-name { font-size: 1rem; }
                    .calendar-day { min-height: 90px; padding: 0.75rem; aspect-ratio: auto; }
                    .calendar-day span { font-size: 0.9rem; }
                    .topic-count-badge { width: 24px; height: 24px; font-size: 0.8rem; top: 8px; right: 8px; }
                }
            </style>
            <div class="calendar-container">
                <div class="calendar-header">
                    <button id="prev-month" class="nav-btn">&lt;</button>
                    <h2>${monthName} ${year}</h2>
                    <button id="next-month" class="nav-btn">&gt;</button>
                </div>
                <div class="calendar-grid">
                    ${['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map(d => `<div class="day-name">${d}</div>`).join('')}
                    ${days.join('')}
                </div>
            </div>`;
        
        this.shadowRoot.getElementById('prev-month').addEventListener('click', () => this.changeMonth(-1));
        this.shadowRoot.getElementById('next-month').addEventListener('click', () => this.changeMonth(1));
        this.shadowRoot.querySelectorAll('.calendar-day.has-topics').forEach(day => {
            day.addEventListener('click', (e) => {
                const date = e.currentTarget.dataset.date;
                window.updateContentView('day-topics', { date });
            });
        });
    }

    changeMonth(offset) {
        this.currentDate.setMonth(this.currentDate.getMonth() + offset);
        this.render();
    }
}
customElements.define('calendar-view', CalendarView);

class DayTopics extends HTMLElement {
    constructor() {
        super();
        this.attachShadow({ mode: 'open' });
    }

    async connectedCallback() {
        this.render();
    }

    async render() {
        const date = this.getAttribute('date');
        const topics = (await getTopics()).filter(t => t.due_date === date);
        const formattedDate = new Date(date + 'T00:00:00').toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' });

        this.shadowRoot.innerHTML = `
            <style>
                @import 'style.css';
                #back-btn { margin-top: 1.5rem; }
            </style>
            <h2>Topics Due on ${formattedDate}</h2>
            ${topics.length > 0 ? topics.map(topic => `
                <div class="topic-card" data-topic-id="${topic.id}">
                    <div class="topic-header">
                        <div class="topic-title"><h3 title="${topic.title}">${topic.title}</h3></div>
                        <div class="topic-actions">
                             <button class="view-btn">View</button>
                        </div>
                    </div>
                </div>
            `).join('') : '<p>No topics due on this day.</p>'}
            <button id="back-btn">Back to Calendar</button>
        `;

        this.shadowRoot.getElementById('back-btn').addEventListener('click', () => window.updateContentView('calendar'));
        this.shadowRoot.querySelectorAll('.view-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                const topicId = e.target.closest('.topic-card').dataset.topicId;
                window.updateContentView('topic-detail', { topicId });
            });
        });
    }
}
customElements.define('day-topics', DayTopics);

class TopicDetail extends HTMLElement {
    constructor() { super(); this.attachShadow({ mode: 'open' }); }
    async connectedCallback() {
        const topic = await getTopic(this.getAttribute('topic-id'));
        this.shadowRoot.innerHTML = `
            <style>@import 'style.css'; #back-btn { margin-top: 1.5rem; }</style>
            <div class="detail-container">
                <h2>${topic.title}</h2>
                <p><strong>Notes:</strong><br>${topic.notes || 'N/A'}</p>
                <p><strong>Due:</strong> ${topic.due_date}</p>
                <div class="tags">${topic.tags ? topic.tags.map(t => `<span class="tag-link">${t}</span>`).join('') : ''}</div>
                <button id="back-btn">Back</button>
            </div>`;
        this.shadowRoot.getElementById('back-btn').addEventListener('click', () => window.history.back());
    }
}
customElements.define('topic-detail', TopicDetail);

class EditTopicForm extends HTMLElement {
    constructor() { super(); this.attachShadow({ mode: 'open' }); }
    async connectedCallback() {
        const topicId = this.getAttribute('topic-id');
        const topic = await getTopic(topicId);
        this.shadowRoot.innerHTML = `
            <style>@import 'style.css'; .form-actions { display: flex; gap: 1rem; margin-top: 1rem; } #cancel-btn { background-color: #ccc; }</style>
            <div class="form-container">
                <h2>Edit Topic</h2>
                <form id="edit-form">
                    <input type="text" id="title" value="${topic.title}" required>
                    <textarea id="notes" rows="5">${topic.notes || ''}</textarea>
                    <input type="text" id="tags" value="${topic.tags ? topic.tags.join(', ') : ''}">
                    <div class="form-actions">
                        <button type="submit">Update</button>
                        <button type="button" id="cancel-btn">Cancel</button>
                    </div>
                </form>
            </div>`;
        const form = this.shadowRoot.getElementById('edit-form');
        form.addEventListener('submit', async (e) => {
            e.preventDefault();
            await updateTopic(topicId, {
                title: form.querySelector('#title').value,
                notes: form.querySelector('#notes').value,
                tags: form.querySelector('#tags').value.split(',').map(t => t.trim()).filter(Boolean)
            });
            window.updateContentView('all-topics');
        });
        form.querySelector('#cancel-btn').addEventListener('click', () => window.updateContentView('all-topics'));
    }
}
customElements.define('edit-topic-form', EditTopicForm);
