document.addEventListener('DOMContentLoaded', () => {
    // Elements
    const elements = {
        keywordInput: document.getElementById('keywordInput'),
        languageSelect: document.getElementById('languageSelect'),
        lengthInput: document.getElementById('lengthInput'),
        resultsSlider: document.getElementById('resultsSlider'),
        sliderValue: document.getElementById('sliderValue'),
        analyzeBtn: document.getElementById('analyzeBtn'),
        resultsContainer: document.getElementById('resultsContainer'),
        savedList: document.getElementById('savedList'),
        drawer: document.getElementById('drawer'),
        toggleDrawerBtn: document.getElementById('toggleDrawerBtn'),
        clearSavedBtn: document.getElementById('clearSavedBtn'),
        downloadCsvBtn: document.getElementById('downloadCsvBtn'),
        chatModal: document.getElementById('chatModal'),
        chatCard: document.getElementById('chatCard'),
        closeChatBtn: document.getElementById('closeChatBtn'),
        chatArea: document.getElementById('chatArea'),
        chatInput: document.getElementById('chatInput'),
        sendChatBtn: document.getElementById('sendChatBtn'),
        chatContextInfo: document.getElementById('chatContextInfo'),
        toast: document.getElementById('toast'),
        toastMessage: document.getElementById('toastMessage'),
        toastIcon: document.getElementById('toastIcon')
    };

    // State
    let currentChatArticle = null;
    const chatHistories = {}; // Global history storage: { articleUrl: [ {role, content}, ... ] }

    // --- Event Listeners ---

    if (elements.resultsSlider) {
        elements.resultsSlider.addEventListener('input', (e) => {
            elements.sliderValue.textContent = e.target.value;
        });
    }

    if (elements.toggleDrawerBtn) {
        elements.toggleDrawerBtn.addEventListener('click', () => {
            // Toggle sidebar width
            elements.drawer.classList.toggle('w-80');
            elements.drawer.classList.toggle('w-0');
            elements.drawer.classList.toggle('p-0'); // Remove padding when closed
            elements.drawer.classList.toggle('border-none'); // Remove border when closed
        });
    }

    if (elements.analyzeBtn) elements.analyzeBtn.addEventListener('click', runAnalysis);

    if (elements.closeChatBtn) elements.closeChatBtn.addEventListener('click', closeChat);
    if (elements.chatModal) {
        elements.chatModal.addEventListener('click', (e) => {
            if (e.target === elements.chatModal) closeChat();
        });
    }
    if (elements.sendChatBtn) elements.sendChatBtn.addEventListener('click', sendMessage);
    if (elements.chatInput) {
        elements.chatInput.addEventListener('keydown', (e) => {
            if (e.ctrlKey && e.key === 'Enter') sendMessage();
        });
    }

    if (elements.clearSavedBtn) elements.clearSavedBtn.addEventListener('click', clearSavedItems);
    if (elements.downloadCsvBtn) elements.downloadCsvBtn.addEventListener('click', downloadCsv);

    // --- Functions ---

    // Toast Notification
    function showToast(message, type = 'info') {
        elements.toastMessage.textContent = message;
        elements.toastIcon.textContent = type === 'success' ? 'check_circle' : type === 'error' ? 'error' : 'info';
        elements.toastIcon.className = `material-icons text-sm ${type === 'success' ? 'text-green-400' : type === 'error' ? 'text-red-400' : 'text-blue-400'}`;

        elements.toast.classList.remove('translate-y-20');
        setTimeout(() => {
            elements.toast.classList.add('translate-y-20');
        }, 3000);
    }

    // Load Saved Articles
    async function loadSavedArticles() {
        console.log('Loading saved articles...');
        try {
            const res = await fetch('/api/saved');
            if (!res.ok) throw new Error(`Failed to load saved: ${res.status}`);
            const saved = await res.json();
            renderSavedList(saved);
        } catch (e) {
            console.error('Error loading saved articles:', e);
        }
    }

    function renderSavedList(savedArr) {
        elements.savedList.innerHTML = '';
        if (savedArr.length === 0) {
            elements.savedList.innerHTML = '<div class="text-center text-gray-400 text-sm mt-4 italic">保存された記事はありません</div>';
            return;
        }

        savedArr.forEach(item => {
            const el = document.createElement('div');
            el.className = 'w-full p-3 bg-white shadow-sm border border-slate-200 rounded-lg hover:shadow-md transition-shadow flex items-start justify-between gap-2';
            el.innerHTML = `
                <div class="flex-1 min-w-0">
                    <a href="${item.url}" target="_blank" class="font-bold text-blue-600 text-sm block w-full break-words hover:underline mb-1">${item.title}</a>
                    <p class="text-gray-500 text-xs line-clamp-2">${item.summary}</p>
                    <p class="text-gray-400 text-[10px] mt-1 text-right">${item.date}</p>
                </div>
                <button class="delete-item-btn text-gray-400 hover:text-red-500 transition-colors p-1" title="削除">
                    <span class="material-icons text-sm">delete</span>
                </button>
            `;

            // Attach delete listener
            const deleteBtn = el.querySelector('.delete-item-btn');
            deleteBtn.addEventListener('click', (e) => {
                e.preventDefault();
                deleteSavedArticle(item.url);
            });

            elements.savedList.appendChild(el);
        });
    }

    async function deleteSavedArticle(url) {
        if (!confirm('この記事を削除しますか？')) return;
        try {
            const res = await fetch('/api/delete_saved', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ url: url })
            });
            const data = await res.json();
            if (data.status === 'success') {
                showToast('記事を削除しました', 'success');
                loadSavedArticles();
            } else {
                showToast('記事が見つかりません', 'error');
            }
        } catch (e) {
            console.error(e);
            showToast('削除エラー', 'error');
        }
    }

    async function clearSavedItems() {
        if (!confirm('全ての保存記事を削除しますか？')) return;
        try {
            await fetch('/api/clear_saved', { method: 'POST' });
            loadSavedArticles();
            showToast('保存リストをクリアしました', 'success');
        } catch (e) {
            console.error(e);
            showToast('削除に失敗しました', 'error');
        }
    }

    function downloadCsv() {
        console.log('Downloading CSV...');
        fetch('/api/saved')
            .then(res => res.json())
            .then(data => {
                if (data.length === 0) {
                    showToast('保存された記事がありません', 'info');
                    return;
                }
                const headers = ['title', 'url', 'summary', 'date'];
                const csvContent = [
                    headers.join(','),
                    ...data.map(row => headers.map(fieldName => `"${(row[fieldName] || '').replace(/"/g, '""')}"`).join(','))
                ].join('\n');

                const blob = new Blob([new Uint8Array([0xEF, 0xBB, 0xBF]), csvContent], { type: 'text/csv;charset=utf-8;' });
                const url = URL.createObjectURL(blob);
                const link = document.createElement('a');
                link.setAttribute('href', url);
                link.setAttribute('download', 'saved_articles.csv');
                link.click();
            })
            .catch(e => console.error(e));
    }

    // Analysis Logic
    async function runAnalysis() {
        const keyword = elements.keywordInput.value;
        if (!keyword) {
            showToast('キーワードを入力してください', 'error');
            return;
        }

        console.log(`Starting analysis for: ${keyword}`);
        elements.analyzeBtn.disabled = true;
        elements.analyzeBtn.innerHTML = '<span class="material-icons animate-spin">autorenew</span> 分析中...';
        elements.resultsContainer.innerHTML = '';

        try {
            showToast(`"${keyword}" のニュースを取得中...`);
            const maxResults = elements.resultsSlider.value;
            const language = elements.languageSelect.value;

            console.log(`Fetching: /api/news?keyword=${keyword}`);
            const newsRes = await fetch(`/api/news?keyword=${encodeURIComponent(keyword)}&max_results=${maxResults}&language=${language}`);
            if (!newsRes.ok) throw new Error(`Fetch failed: ${newsRes.status}`);

            const articles = await newsRes.json();
            console.log('Articles:', articles);

            if (articles.length === 0) {
                showToast('ニュースが見つかりませんでした', 'info');
                return;
            }

            showToast(`${articles.length}件の記事を発見。AI分析を開始します...`, 'success');

            for (const article of articles) {
                const cardId = `card-${Math.random().toString(36).substr(2, 9)}`;
                const card = document.createElement('div');
                card.id = cardId;
                card.className = 'w-full p-5 shadow-md border-l-4 border-indigo-500 bg-white rounded-lg hover:shadow-xl transition-all';
                card.innerHTML = `
                    <div class="flex justify-between items-start mb-2">
                        <a href="${article.url}" target="_blank" class="text-lg font-bold text-slate-800 leading-tight hover:text-indigo-600">${article.title}</a>
                        <span class="text-xs text-indigo-800 bg-indigo-50 px-2 py-1 rounded-full font-semibold">${article.source}</span>
                    </div>
                    <p class="text-xs text-gray-400 mb-4">Published: ${article.date}</p>
                    <div class="flex justify-center my-4" id="spinner-${cardId}">
                        <span class="material-icons animate-spin text-indigo-500 text-3xl">autorenew</span>
                    </div>
                    <div id="content-${cardId}" class="hidden"></div>
                `;
                elements.resultsContainer.appendChild(card);

                const lengthLimit = elements.lengthInput.value;
                analyzeArticle(article, lengthLimit, language, cardId);
            }

        } catch (e) {
            showToast(`エラー: ${e.message}`, 'error');
            console.error('RunAnalysis Error:', e);
        } finally {
            elements.analyzeBtn.disabled = false;
            elements.analyzeBtn.innerHTML = '<span class="material-icons">rocket_launch</span> 分析実行';
        }
    }

    async function analyzeArticle(article, lengthLimit, language, cardId) {
        try {
            console.log(`Analyzing: ${article.title}`);
            const res = await fetch('/api/analyze', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    title: article.title,
                    body: article.body,
                    length_limit: parseInt(lengthLimit),
                    language: language
                })
            });
            if (!res.ok) throw new Error(`Analyze API Error: ${res.status}`);
            const analysis = await res.json();

            const spinner = document.getElementById(`spinner-${cardId}`);
            if (spinner) spinner.remove();

            const contentDiv = document.getElementById(`content-${cardId}`);
            if (contentDiv) {
                contentDiv.classList.remove('hidden');

                const sentColor = analysis.sentiment === 'Positive' ? 'text-green-600' : analysis.sentiment === 'Negative' ? 'text-red-600' : 'text-gray-500';
                const stars = "★".repeat(analysis.impact) + "☆".repeat(5 - analysis.impact);

                contentDiv.innerHTML = `
                    <div class="text-slate-700 leading-relaxed mb-4 bg-slate-50 p-4 rounded-lg border border-slate-100 text-sm">
                        ${analysis.summary}
                    </div>
                    <div class="flex items-center gap-6 text-sm font-bold mb-4">
                        <div class="flex items-center gap-1 ${sentColor}">
                            <span class="material-icons">psychology</span> Sentiment: ${analysis.sentiment}
                        </div>
                        <div class="flex items-center gap-1 text-yellow-600">
                            <span class="material-icons">trending_up</span> Impact: ${stars}
                        </div>
                    </div>
                    <div class="flex justify-end gap-2">
                        <button class="save-btn flex items-center gap-1 px-3 py-1 bg-indigo-50 text-indigo-600 rounded-full hover:bg-indigo-100 transition-colors text-sm font-medium">
                            <span class="material-icons text-sm">save</span> 保存
                        </button>
                        <button class="chat-btn flex items-center gap-1 px-3 py-1 bg-green-50 text-green-600 rounded-full hover:bg-green-100 transition-colors text-sm font-medium">
                            <span class="material-icons text-sm">chat</span> 質問
                        </button>
                    </div>
                `;

                const saveBtn = contentDiv.querySelector('.save-btn');
                saveBtn.addEventListener('click', () => saveArticle({
                    title: article.title,
                    url: article.url,
                    summary: analysis.summary,
                    date: article.date
                }));

                const chatBtn = contentDiv.querySelector('.chat-btn');
                chatBtn.addEventListener('click', () => openChat({
                    title: article.title,
                    summary: analysis.summary,
                    url: article.url
                }));
            }

        } catch (e) {
            console.error('Analyze Error:', e);
            const contentDiv = document.getElementById(`content-${cardId}`);
            if (contentDiv) contentDiv.innerHTML = `<p class="text-red-500 text-sm">分析エラー: ${e.message}</p>`;
        }
    }

    async function saveArticle(item) {
        console.log(`Saving: ${item.title}`);
        try {
            const res = await fetch('/api/save', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(item)
            });
            if (!res.ok) throw new Error(`Save API Error: ${res.status}`);
            const data = await res.json();
            if (data.status === 'success') {
                showToast('記事を保存しました！', 'success');
                loadSavedArticles();
            } else {
                showToast(data.message, 'info');
            }
        } catch (e) {
            console.error('Save Error:', e);
            showToast('保存エラー', 'error');
        }
    }

    // Chat Functions
    function openChat(articleData) {
        currentChatArticle = articleData;
        const url = articleData.url;
        if (!chatHistories[url]) {
            chatHistories[url] = [];
        }

        elements.chatArea.innerHTML = '';
        elements.chatContextInfo.textContent = `対象記事: ${articleData.title}`;

        chatHistories[url].forEach(msg => {
            addChatMessage(msg.content, msg.role === 'user');
        });

        elements.chatModal.classList.remove('hidden');
        setTimeout(() => {
            elements.chatModal.classList.remove('opacity-0');
            elements.chatCard.classList.remove('scale-95');
        }, 10);

        setTimeout(() => {
            elements.chatArea.scrollTop = elements.chatArea.scrollHeight;
        }, 50);
    }

    function closeChat() {
        elements.chatModal.classList.add('opacity-0');
        elements.chatCard.classList.add('scale-95');
        setTimeout(() => {
            elements.chatModal.classList.add('hidden');
        }, 300);
    }

    async function sendMessage() {
        const question = elements.chatInput.value.trim();
        if (!question) return;

        addChatMessage(question, true);
        elements.chatInput.value = '';

        const url = currentChatArticle.url;
        chatHistories[url].push({ role: 'user', content: question });

        const loadingId = addChatMessage('Thinking...', false, true);

        try {
            console.log('Sending chat message...');
            const context = `Title: ${currentChatArticle.title}\nSummary: ${currentChatArticle.summary}`;
            const res = await fetch('/api/chat', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    article_context: context,
                    user_question: question,
                    history: chatHistories[url].slice(0, -1)
                })
            });
            if (!res.ok) throw new Error(`Chat API Error: ${res.status}`);

            const answer = await res.json();

            document.getElementById(loadingId).remove();

            addChatMessage(answer, false);
            chatHistories[url].push({ role: 'assistant', content: answer });

        } catch (e) {
            console.error('Chat Error:', e);
            document.getElementById(loadingId).innerHTML = 'Error fetching response.';
        }
    }

    function addChatMessage(text, isUser, isLoading = false) {
        const div = document.createElement('div');
        div.className = `flex w-full ${isUser ? 'justify-end' : 'justify-start'}`;
        const id = `msg-${Math.random().toString(36).substr(2, 9)}`;
        div.id = id;

        const bubble = document.createElement('div');
        bubble.className = `max-w-[80%] rounded-2xl px-4 py-2 text-sm ${isUser
            ? 'bg-indigo-600 text-white rounded-br-none'
            : 'bg-gray-100 text-slate-800 rounded-bl-none'
            } ${isLoading ? 'animate-pulse' : ''}`;
        bubble.textContent = text;

        div.appendChild(bubble);
        elements.chatArea.appendChild(div);

        elements.chatArea.scrollTop = elements.chatArea.scrollHeight;
        return id;
    }

    // Init
    loadSavedArticles();
});
