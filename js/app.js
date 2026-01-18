// App State
const state = {
    coins: 0,
    userLevel: 'Beginner',
    gallery: [],
    recentPrompts: [],
    coins: parseInt(localStorage.getItem('artify_coins')) || 0,
    gallery: JSON.parse(localStorage.getItem('artify_gallery')) || []
};

// DOM Elements
const screens = {
    login: document.getElementById('login-screen'),
    home: document.getElementById('home-screen'),
    studio: document.getElementById('creation-studio'),
    process: document.getElementById('generation-process'),
    result: document.getElementById('result-screen'),
    gallery: document.getElementById('gallery-screen'),
    settings: document.getElementById('settings-screen') // Added Settings
};

function showScreen(screenId) {
    // Hide all screens
    Object.values(screens).forEach(screen => {
        if (screen) {
            screen.classList.add('hidden');
            screen.classList.remove('active');
        }
    });

    // Show target screen
    if (screens[screenId]) {
        screens[screenId].classList.remove('hidden');
        screens[screenId].classList.add('active');
    }
}

// ... (Navigation func stays same)

// Event Listeners for Nav
document.getElementById('nav-home').addEventListener('click', () => showScreen('home'));
document.getElementById('nav-gallery').addEventListener('click', () => {
    renderGallery();
    showScreen('gallery');
});
document.getElementById('nav-settings').addEventListener('click', () => {
    // Populate settings
    document.getElementById('settings-username').value = state.username || '';
    showScreen('settings');
});
document.getElementById('btn-create-art').addEventListener('click', () => showScreen('studio'));
document.querySelectorAll('.btn-back').forEach(btn => btn.addEventListener('click', () => showScreen('home'))); // Updated for multiple back buttons


// ... (Mock Data, Styles) ...

// ... (Init)

// Theme Logic
function initTheme() {
    const savedTheme = localStorage.getItem('artify_theme') || 'light';
    document.body.setAttribute('data-theme', savedTheme);
    updateThemeIcon(savedTheme);

    document.getElementById('btn-theme').addEventListener('click', toggleTheme);
}

// Settings Logic
// Settings Logic
document.getElementById('btn-save-settings').addEventListener('click', () => {
    const newName = document.getElementById('settings-username').value.trim();

    if (!newName) return alert("Artist name cannot be empty!");

    // Save Name
    state.username = newName;
    localStorage.setItem('artify_username', newName); // Simple storage again
    document.getElementById('display-username').textContent = newName;

    alert("Settings Saved! ✅");
    showScreen('home');
});


function toggleTheme() {
    const current = document.body.getAttribute('data-theme');
    const newTheme = current === 'dark' ? 'light' : 'dark';
    document.body.setAttribute('data-theme', newTheme);
    localStorage.setItem('artify_theme', newTheme);
    updateThemeIcon(newTheme);
}

function updateThemeIcon(theme) {
    const btn = document.getElementById('btn-theme');
    btn.textContent = theme === 'dark' ? '☀️' : '🌙';
}

function updatePointsDisplay() {
    document.getElementById('coin-count').textContent = state.coins;
    // Simplified level logic
    if (state.coins > 100) state.userLevel = 'Artist 🎨';
    if (state.coins > 500) state.userLevel = 'Master 👨‍🎨';
    document.getElementById('user-level').textContent = state.userLevel;
}

function loadDailyChallenge() {
    const dayOfYear = Math.floor((new Date() - new Date(new Date().getFullYear(), 0, 0)) / 1000 / 60 / 60 / 24);
    const challengeIndex = dayOfYear % CHALLENGES.length;
    const challengeText = CHALLENGES[challengeIndex];
    document.getElementById('daily-topic').textContent = `Today's Theme: ${challengeText}`;
}

function renderRecentPreview() {
    const previewContainer = document.getElementById('recent-preview');
    if (state.gallery.length === 0) {
        previewContainer.innerHTML = '<div class="empty-state">No art yet! Let\'s paint? 🎨</div>';
        return;
    }
    previewContainer.innerHTML = '';
    state.gallery.slice(-3).reverse().forEach(art => {
        const img = document.createElement('img');
        img.src = art.url;
        img.className = 'recent-thumb';
        img.title = art.prompt;
        previewContainer.appendChild(img);
    });
}

// Inspiration Button Logic - Kept same
document.getElementById('btn-inspire').addEventListener('click', () => {
    const adj = INSPIRATION_ADJECTIVES[Math.floor(Math.random() * INSPIRATION_ADJECTIVES.length)];
    const noun = INSPIRATION_NOUNS[Math.floor(Math.random() * INSPIRATION_NOUNS.length)];
    alert(`Try drawing: A ${adj} ${noun}!`);
});

// Prompt Enhancement - Kept same
document.getElementById('btn-enhance').addEventListener('click', async () => {
    const input = document.getElementById('prompt-input');
    const originalText = input.value.trim();
    if (!originalText) return alert("Please type something first!");

    const btn = document.getElementById('btn-enhance');
    btn.textContent = "Working...";
    btn.disabled = true;

    try {
        const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-pro:generateContent?key=${GEMINI_API_KEY}`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                contents: [{
                    parts: [{
                        text: `You are a creative art assistant. Take this idea: "${originalText}" and make it more descriptive and artistic (1 sentence). Return ONLY the enhanced text.`
                    }]
                }]
            })
        });
        const data = await response.json();
        const enhancedText = data.candidates[0].content.parts[0].text;
        input.value = enhancedText;
        updateCharCount();
    } catch (error) {
        console.error('Gemini Error:', error);
        alert("Enhance failed momentarily. Try again!");
    } finally {
        btn.textContent = "✨ Make it Better!";
        btn.disabled = false;
    }
});

document.getElementById('prompt-input').addEventListener('input', updateCharCount);

function updateCharCount() {
    const count = document.getElementById('prompt-input').value.length;
    const limit = 1000; // Increased limit
    document.getElementById('char-count').textContent = `${count}/${limit}`;

    // Visual feedback near limit
    if (count > limit) {
        document.getElementById('prompt-input').value = document.getElementById('prompt-input').value.substring(0, limit);
    }
}

// Generation Logic
let generationInterval = null;

document.getElementById('btn-generate').addEventListener('click', () => {
    const prompt = document.getElementById('prompt-input').value;
    if (!prompt) return alert("Please type a prompt first!");
    startGenerationProcess(prompt);
});

document.getElementById('btn-cancel').addEventListener('click', () => {
    if (generationInterval) clearInterval(generationInterval);
    showScreen('studio');
});

function startGenerationProcess(prompt) {
    showScreen('process');
    const msgs = ["Mixing colors... 🎨", "Applying brushstrokes... 🖌️", "Adding details... ✨"];
    const loadingMsg = document.getElementById('loading-msg');
    const fill = document.querySelector('.progress-fill');

    let step = 0;
    fill.style.width = '0%';

    if (generationInterval) clearInterval(generationInterval);

    generationInterval = setInterval(() => {
        step++;
        fill.style.width = `${step * 10}%`;

        if (step % 30 === 0 && step < 90) {
            loadingMsg.textContent = msgs[Math.floor(step / 30)] || msgs[2];
        }

        if (step >= 100) {
            clearInterval(generationInterval);
            finishGeneration(prompt);
        }
    }, 100);
}

function finishGeneration(prompt) {
    // Generate Image URL using Pollinations.ai
    // Adding generic quality modifiers since style selector is removed
    const enhancedPrompt = `${prompt}, highly detailed, 8k resolution, artistic masterpiece, digital art`;
    const safePrompt = encodeURIComponent(enhancedPrompt);
    const seed = Math.floor(Math.random() * 1000000);
    const imageUrl = `https://image.pollinations.ai/prompt/${safePrompt}?seed=${seed}&width=1024&height=1024&nologo=true`;

    // Get Title or default
    const titleInput = document.getElementById('art-title-input');
    const title = titleInput.value.trim() || "Untitled Magic";

    const img = new Image();
    img.onload = () => {
        document.getElementById('generated-image').src = imageUrl;

        const creation = {
            id: Date.now(),
            url: imageUrl,
            title: title, // Save title
            prompt: prompt,
            date: new Date().toISOString()
        };
        state.currentCreation = creation;

        // Auto-save to gallery (History Mode)
        state.gallery.push(creation);

        // Gamification Hooks
        checkFirstMasterpiece();
        trackEnhancement();

        // Add coins
        state.coins += 10;

        saveState();

        showScreen('result');
        launchConfetti();

        // Update Result Title
        const resultTitle = document.querySelector('#result-screen h2');
        if (resultTitle) resultTitle.textContent = `Wow! "${title}" is ready! 🎉`;

        // Update UI to reflect saved state
        const saveBtn = document.getElementById('btn-save');
        saveBtn.disabled = true;
        saveBtn.textContent = "✅ Saved to History";

        // Clear inputs for next time
        document.getElementById('prompt-input').value = '';
        titleInput.value = '';
        document.getElementById('char-count').textContent = '0/1000';
    };
    img.onerror = () => {
        alert("Image generation failed. Please check connection.");
        showScreen('studio');
    };
    img.src = imageUrl;
}

function saveState() {
    localStorage.setItem('artify_coins', state.coins);
    localStorage.setItem('artify_gallery', JSON.stringify(state.gallery));
    updatePointsDisplay();
}

function launchConfetti() {
    // Simple confetti effect (optional, could add a library or simple CSS particles)
    // For now we rely on the screen transition
    const notification = document.createElement('div');
    notification.className = 'confetti-pop';
    notification.textContent = '🎉 +10 Coins!';
    document.body.appendChild(notification);
    setTimeout(() => notification.remove(), 2000);
}

// Voice Input
document.getElementById('btn-voice').addEventListener('click', () => {
    if (!('webkitSpeechRecognition' in window)) {
        alert("Sorry, voice input isn't supported in this browser. Try Chrome! 🎤");
        return;
    }
    const recognition = new webkitSpeechRecognition();
    recognition.lang = 'en-US';
    recognition.start();

    const btn = document.getElementById('btn-voice');
    btn.style.background = '#ff0000'; // Indicating recording

    recognition.onresult = (event) => {
        const text = event.results[0][0].transcript;
        document.getElementById('prompt-input').value = text;
        updateCharCount();
    };

    recognition.onend = () => {
        btn.style.background = '';
    };
});

// Download & Share
document.getElementById('btn-download').addEventListener('click', () => {
    if (!state.currentCreation) return;
    const link = document.createElement('a');
    link.download = `artify-${Date.now()}.png`;
    link.href = state.currentCreation.url;
    link.click();
    awardBadge('Collector');
});

document.getElementById('btn-share').addEventListener('click', () => {
    if (navigator.share) {
        navigator.share({
            title: 'My Artify Masterpiece',
            text: `Look what I made with Artify! "${state.currentCreation.prompt}"`,
            url: window.location.href
        }).catch(err => console.log('Share failed', err));
    } else {
        alert("Link copied to clipboard! (Simulated)");
    }
});

// Gamification: Badges
function checkBadges() {
    // Logic to check and award badges
    // For demo, we just log it or show a simple alert if new
    if (state.gallery.length >= 1 && !state.badges.includes('First Masterpiece')) {
        awardBadge('First Masterpiece');
    }
    if (state.gallery.length >= 5 && !state.badges.includes('Collector')) {
        awardBadge('Collector');
    }
}

function awardBadge(badgeName) {
    if (state.badges.includes(badgeName)) return;
    state.badges.push(badgeName);
    alert(`🏆 New Badge Unlocked: ${badgeName}!`);
    saveState();
}

// Update init to include badges
state.badges = JSON.parse(localStorage.getItem('artify_badges')) || [];
state.stats = JSON.parse(localStorage.getItem('artify_stats')) || { usedStyles: [], promptEnhancements: 0 };

function saveState() {
    localStorage.setItem('artify_coins', state.coins);
    localStorage.setItem('artify_gallery', JSON.stringify(state.gallery));
    localStorage.setItem('artify_badges', JSON.stringify(state.badges));
    localStorage.setItem('artify_stats', JSON.stringify(state.stats));
    updatePointsDisplay();
}

// Result Screen Actions
document.getElementById('btn-save').addEventListener('click', () => {
    if (!state.currentCreation) return;
    state.gallery.push(state.currentCreation);

    // Check Collector Badge
    if (state.gallery.length >= 5 && !state.badges.includes('Collector 🏆')) {
        awardBadge('Collector 🏆');
    }

    saveState();
    alert("Saved to your gallery! ❤️");
    document.getElementById('btn-save').disabled = true;
    document.getElementById('btn-save').textContent = "Saved!";
});

document.getElementById('btn-retry').addEventListener('click', () => {
    showScreen('studio');
    document.getElementById('btn-save').disabled = false;
    document.getElementById('btn-save').textContent = "❤️ Save to Gallery";
});

// Helper for Gamification
function trackStyleUsage(styleId) {
    if (!state.stats.usedStyles.includes(styleId)) {
        state.stats.usedStyles.push(styleId);
        if (state.stats.usedStyles.length >= 5 && !state.badges.includes('Style Explorer 🎨')) {
            awardBadge('Style Explorer 🎨');
        }
    }
}

function trackEnhancement() {
    state.stats.promptEnhancements++;
    if (state.stats.promptEnhancements >= 10 && !state.badges.includes('Prompt Pro ✨')) {
        awardBadge('Prompt Pro ✨');
    }
    saveState();
}

// Modify existing functions to track stats
// (We will hook these up by ensuring they are called in the right places)

// Ensure finishGeneration calls this
function checkFirstMasterpiece() {
    if (!state.badges.includes('First Masterpiece 🖌️')) {
        awardBadge('First Masterpiece 🖌️');
    }
}



function renderGallery() {
    const grid = document.getElementById('gallery-grid');
    grid.innerHTML = '';

    if (state.gallery.length === 0) {
        grid.innerHTML = '<p class="empty-msg">No masterpieces yet! Go create some magic! ✨</p>';
        return;
    }

    // Sort by newest
    [...state.gallery].reverse().forEach((art, index) => {
        const div = document.createElement('div');
        div.className = 'gallery-item';
        // Correct index for deletion since we reversed the array logic
        const realIndex = state.gallery.length - 1 - index;

        // Fallback for old art without title
        const displayTitle = art.title || "Untitled Art";

        div.innerHTML = `
            <img src="${art.url}" loading="lazy" onclick="viewImage('${art.url}')">
            <div class="overlay">
                <span>${displayTitle}</span> <!-- Display Title -->
                <button class="btn-delete" onclick="deleteArt(${realIndex}, event)">🗑️</button>
            </div>
        `;
        grid.appendChild(div);
    });
}

// Global functions for inline HTML events
window.deleteArt = (index, event) => {
    event.stopPropagation();
    if (confirm("Are you sure you want to delete this masterpiece?")) {
        state.gallery.splice(index, 1);
        saveState();
        renderGallery();
        renderRecentPreview(); // Update home too - assuming this function exists elsewhere
    }
};

window.viewImage = (url) => {
    // Simple lightbox using a new window or simple modal
    // For kid simplicity, just opening in new tab or a quick modal
    const win = window.open("", "_blank");
    win.document.write(`<img src="${url}" style="width:100%; height:100vh; object-fit:contain; background:#333;">`);
};


// Init Function
function init() {
    initTheme();
    updatePointsDisplay();
    loadDailyChallenge();
    renderRecentPreview();
    checkBadges();

    // Simple Authentication Check
    const savedName = localStorage.getItem('artify_username');
    if (savedName) {
        state.username = savedName;
        document.getElementById('display-username').textContent = savedName;
        showScreen('home');
    } else {
        showScreen('login');
    }
}

// Login/Welcome Button Logic
const btnLogin = document.getElementById('btn-login');
if (btnLogin) {
    btnLogin.addEventListener('click', () => {
        const username = document.getElementById('username-input').value.trim();
        if (!username) return alert("Please enter your name!");
        if (username.length > 20) return alert("Name is too long!");

        state.username = username;
        localStorage.setItem('artify_username', username);
        document.getElementById('display-username').textContent = username;

        showScreen('home');
    });
}

// Start
init();
