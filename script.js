class FuturisticNewsApp {
    constructor() {
        // Headlines come straight from The New York Times' public RSS feeds (sports from The Athletic,
        // also part of The Times). They need no API key and allow browsers to read them directly, so
        // the site works as a plain static page on GitHub Pages.
        const nyt = 'https://rss.nytimes.com/services/xml/rss/nyt/';
        this.feeds = {
            general: nyt + 'HomePage.xml',
            world: nyt + 'World.xml',
            politics: nyt + 'Politics.xml',
            business: nyt + 'Business.xml',
            technology: nyt + 'Technology.xml',
            entertainment: nyt + 'Arts.xml',
            sports: 'https://www.nytimes.com/athletic/rss/news/',
            science: nyt + 'Science.xml',
            health: nyt + 'Health.xml',
            opinion: nyt + 'Opinion.xml'
        };
        this.feedCache = {};
        this.currentCategory = 'general';
        this.currentQuery = '';
        this.currentPage = 1;
        this.totalPages = 1;
        this.articlesPerPage = this.isMobile() ? 10 : 21;
        this.currentSortBy = 'publishedAt';
        this.init();
    }

    init() {
        this.setupEventListeners();
        this.setupTimeDisplay();
        this.setupScrollAnimations();
        this.setupAdvancedSearch();
        this.loadTopHeadlines();
    }

    setupEventListeners() {
        const searchBtn = document.getElementById('searchBtn');
        const searchInput = document.getElementById('searchInput');
        const categoryTiles = document.querySelectorAll('.category-tile');
        const prevPageBtn = document.getElementById('prevPage');
        const nextPageBtn = document.getElementById('nextPage');
        const sortSelect = document.getElementById('sortSelect');

        searchBtn.addEventListener('click', () => this.handleSearch());
        searchInput.addEventListener('keypress', (e) => {
            if (e.key === 'Enter') {
                this.handleSearch();
            }
        });

        categoryTiles.forEach(tile => {
            tile.addEventListener('click', (e) => this.handleCategoryClick(e));
        });

        // Add pagination event listeners
        if (prevPageBtn) {
            prevPageBtn.addEventListener('click', () => this.previousPage());
        }
        if (nextPageBtn) {
            nextPageBtn.addEventListener('click', () => this.nextPage());
        }

        // Add sort change listener
        if (sortSelect) {
            sortSelect.addEventListener('change', (e) => this.handleSortChange(e));
        }

        // Add footer navigation event listeners
        const footerLinks = document.querySelectorAll('.footer-links a[href^="#"]');
        footerLinks.forEach(link => {
            link.addEventListener('click', (e) => this.handleFooterCategoryClick(e));
        });
    }

    setupTimeDisplay() {
        const updateTime = () => {
            const now = new Date();
            
            // Multiple time zones
            const timeZones = [
                { label: 'NYC', zone: 'America/New_York' },
                { label: 'LON', zone: 'Europe/London' },
                { label: 'TYO', zone: 'Asia/Tokyo' },
                { label: 'SYD', zone: 'Australia/Sydney' }
            ];
            
            const times = timeZones.map(tz => {
                const time = now.toLocaleTimeString('en-US', {
                    timeZone: tz.zone,
                    hour12: false,
                    hour: '2-digit',
                    minute: '2-digit'
                });
                return `${tz.label} ${time}`;
            });
            
            const dateString = now.toLocaleDateString('en-US', {
                weekday: 'short',
                month: 'short',
                day: 'numeric'
            });
            
            const timeElement = document.getElementById('currentTime');
            if (timeElement) {
                timeElement.textContent = `${dateString} | ${times.join(' | ')}`;
            }
        };

        updateTime();
        setInterval(updateTime, 1000);
    }

    setupScrollAnimations() {
        const observerOptions = {
            threshold: 0.1,
            rootMargin: '0px 0px -50px 0px'
        };

        const observer = new IntersectionObserver((entries) => {
            entries.forEach(entry => {
                if (entry.isIntersecting) {
                    entry.target.classList.add('animate-in');
                }
            });
        }, observerOptions);

        this.cardObserver = observer;
    }

    setupAdvancedSearch() {
        const searchInput = document.getElementById('searchInput');
        let searchTimeout;

        // Advanced search suggestions
        const suggestions = [
            'breaking news',
            'technology trends',
            'climate change',
            'artificial intelligence',
            'cryptocurrency',
            'space exploration',
            'global politics',
            'renewable energy',
            'cybersecurity',
            'medical breakthroughs'
        ];

        let currentSuggestion = 0;
        
        const rotatePlaceholder = () => {
            if (document.activeElement !== searchInput) {
                searchInput.placeholder = `Search for ${suggestions[currentSuggestion]}...`;
                currentSuggestion = (currentSuggestion + 1) % suggestions.length;
            }
        };

        setInterval(rotatePlaceholder, 3000);

        // Real-time search validation
        searchInput.addEventListener('input', (e) => {
            clearTimeout(searchTimeout);
            const query = e.target.value;
            
            if (query.length > 2) {
                searchTimeout = setTimeout(() => {
                    this.validateSearchTerm(query);
                }, 300);
            }
        });
    }

    validateSearchTerm(query) {
        const searchWrapper = document.querySelector('.search-wrapper');
        const validTerms = ['news', 'breaking', 'world', 'politics', 'tech', 'science', 'health', 'sports', 'business'];
        const isValid = validTerms.some(term => query.toLowerCase().includes(term));
        
        if (isValid) {
            searchWrapper.style.borderColor = 'var(--accent-emerald)';
        } else {
            searchWrapper.style.borderColor = 'var(--border-subtle)';
        }
    }

    async handleSearch() {
        const query = document.getElementById('searchInput').value.trim();
        if (!query) {
            this.showError('Please enter a search term');
            return;
        }

        this.currentQuery = query;
        this.currentPage = 1;
        this.performSearch();
    }

    async performSearch() {
        this.showLoading();
        
        try {
            const articles = await this.searchFeeds(this.currentQuery);
            this.showPage(articles);
            this.updateSectionTitle(`Search Results for "${this.currentQuery}"`);
            this.updateSortVisibility(true);
            
            // Auto-scroll to results section
            setTimeout(() => {
                document.querySelector('.news-section').scrollIntoView({ 
                    behavior: 'smooth', 
                    block: 'start' 
                });
            }, 100);
        } catch (error) {
            this.showError('Network error. Please check your connection and try again.');
        }

        this.hideLoading();
    }

    handleCategoryClick(e) {
        const tile = e.currentTarget;
        const category = tile.dataset.category;
        this.currentCategory = category;
        this.currentQuery = '';
        this.currentPage = 1;
        
        // Update active state with smooth transition
        document.querySelectorAll('.category-tile').forEach(t => {
            t.classList.remove('active');
        });
        tile.classList.add('active');

        // Clear search
        document.getElementById('searchInput').value = '';
        
        // Update section title
        const categoryName = tile.querySelector('.category-name').textContent;
        this.updateSectionTitle(`${categoryName} News`);
        
        this.loadTopHeadlines();
        
        // Auto-scroll to results section
        setTimeout(() => {
            document.querySelector('.news-section').scrollIntoView({ 
                behavior: 'smooth', 
                block: 'start' 
            });
        }, 100);
    }

    handleFooterCategoryClick(e) {
        e.preventDefault();
        
        const link = e.currentTarget;
        const category = link.getAttribute('href').substring(1); // Remove the #
        
        this.currentCategory = category;
        this.currentQuery = '';
        this.currentPage = 1;
        
        // Update active state for category tiles
        document.querySelectorAll('.category-tile').forEach(tile => {
            tile.classList.remove('active');
            if (tile.dataset.category === category) {
                tile.classList.add('active');
            }
        });

        // Clear search input
        document.getElementById('searchInput').value = '';
        
        // Update section title
        const categoryName = link.textContent;
        this.updateSectionTitle(categoryName);
        
        // Load category news
        this.loadTopHeadlines();
        
        // Auto-scroll to results section
        setTimeout(() => {
            document.querySelector('.news-section').scrollIntoView({ 
                behavior: 'smooth', 
                block: 'start' 
            });
        }, 100);
    }

    async loadTopHeadlines() {
        this.showLoading();
        
        try {
            const articles = await this.loadFeed(this.currentCategory);
            this.showPage(articles);
            this.updateSortVisibility(false);
        } catch (error) {
            this.showError('Network error. Please check your connection and try again.');
        }

        this.hideLoading();
    }

    // Fetches and parses one section's feed. Each feed is kept for ten minutes, so paging and
    // switching sections stay quick.
    loadFeed(category) {
        const url = this.feeds[category] || this.feeds.general;
        const cached = this.feedCache[url];
        if (cached && Date.now() - cached.at < 10 * 60 * 1000) {
            return cached.promise;
        }

        const promise = fetch(url)
            .then(response => {
                if (!response.ok) {
                    throw new Error(`Feed answered ${response.status}`);
                }
                return response.text();
            })
            .then(xml => this.parseFeed(xml, url))
            .catch(error => {
                // Forget the failure, so the next request tries again.
                if (this.feedCache[url] && this.feedCache[url].promise === promise) {
                    delete this.feedCache[url];
                }
                throw error;
            });
        this.feedCache[url] = { at: Date.now(), promise };
        return promise;
    }

    // Turns RSS items into the article shape the cards use, newest first (some section feeds
    // lead with stories that are days old).
    parseFeed(xml, url) {
        const doc = new DOMParser().parseFromString(xml, 'application/xml');
        if (doc.getElementsByTagName('parsererror').length) {
            throw new Error('Unreadable feed');
        }

        // "The New York Times" wraps the card footer on 360 px phones.
        const sourceName = url.includes('/athletic/') ? 'The Athletic' : 'New York Times';
        return Array.from(doc.getElementsByTagName('item')).map(item => {
            const text = (tag) => {
                const node = item.getElementsByTagName(tag)[0];
                return node ? node.textContent.trim() : '';
            };
            const media = item.getElementsByTagNameNS('http://search.yahoo.com/mrss/', 'content')[0];
            const image = media ? media.getAttribute('url') || '' : '';
            const published = new Date(text('pubDate'));
            return {
                title: text('title'),
                description: text('description').replace(/<[^>]*>/g, ''),
                url: text('link'),
                image: /^https:\/\//.test(image) ? image : '',
                publishedAt: isNaN(published) ? '' : published.toISOString(),
                source: { name: sourceName }
            };
        }).filter(article => article.title && article.publishedAt && /^https:\/\//.test(article.url))
            .sort((a, b) => new Date(b.publishedAt) - new Date(a.publishedAt));
    }

    // Searches the current headlines of every section; every word has to appear.
    async searchFeeds(query) {
        const results = await Promise.allSettled(Object.keys(this.feeds).map(category => this.loadFeed(category)));
        const lists = results.filter(result => result.status === 'fulfilled').map(result => result.value);
        if (lists.length === 0) {
            throw new Error('No feed could be loaded');
        }

        // The Times writes abbreviations with dots ("A.I.", "U.S."), so dots are ignored on both sides.
        const undot = (text) => text.replace(/\b(?:[A-Za-z]\.)+[A-Za-z]\b\.?/g, abbreviation => abbreviation.replace(/\./g, ''));
        const terms = (undot(query).toLowerCase().match(/[\p{L}\p{N}][\p{L}\p{N}.'’+#&-]*/gu) || []).map(term => {
            const escaped = term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
            const start = /^\w/.test(term) ? '\\b' : '';
            // Short words such as "ai" must match whole words; longer ones may start one ("tech" finds "technology").
            const end = term.length <= 3 && /\w$/.test(term) ? '\\b' : '';
            return new RegExp(start + escaped + end, 'i');
        });
        if (terms.length === 0) {
            return [];
        }

        const seen = new Set();
        const matches = [];
        lists.flat().forEach(article => {
            if (seen.has(article.url)) return;
            seen.add(article.url);
            const title = undot(article.title);
            const text = `${title} ${undot(article.description)}`;
            if (!terms.every(term => term.test(text))) return;
            matches.push({ article, score: terms.filter(term => term.test(title)).length });
        });

        const newest = (a, b) => new Date(b.article.publishedAt) - new Date(a.article.publishedAt);
        matches.sort(this.currentSortBy === 'relevance' ? (a, b) => (b.score - a.score) || newest(a, b) : newest);
        return matches.map(match => match.article);
    }

    // Feeds arrive whole, so the current page is cut here.
    showPage(articles) {
        const start = (this.currentPage - 1) * this.articlesPerPage;
        this.displayNews(articles.slice(start, start + this.articlesPerPage));
        this.updatePagination(articles.length);
    }

    escapeHtml(text) {
        const entities = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
        return String(text).replace(/[&<>"']/g, char => entities[char]);
    }

    updateSectionTitle(title) {
        const sectionTitle = document.querySelector('.news-section .section-title');
        if (sectionTitle) {
            sectionTitle.textContent = title;
        }
    }

    displayNews(articles) {
        const newsContainer = document.getElementById('newsContainer');
        newsContainer.innerHTML = '';

        if (!articles || articles.length === 0) {
            newsContainer.innerHTML = `
                <div style="text-align: center; padding: 4rem; color: var(--text-secondary);">
                    <i class="fas fa-newspaper" style="font-size: 3rem; margin-bottom: 1rem; opacity: 0.3;"></i>
                    <h3>No articles found</h3>
                    <p>Try adjusting your search terms or browse a different category.</p>
                </div>
            `;
            return;
        }

        articles.forEach((article, index) => {
            const newsCard = this.createAdvancedNewsCard(article);
            newsContainer.appendChild(newsCard);
            
            // Observe for scroll animations
            if (this.cardObserver) {
                this.cardObserver.observe(newsCard);
            }
        });
    }

    createAdvancedNewsCard(article) {
        const card = document.createElement('article');
        card.className = 'news-card';
        
        const publishedDate = new Date(article.publishedAt);
        const timeAgo = this.getTimeAgo(publishedDate);
        const formattedDate = publishedDate.toLocaleDateString('en-US', {
            month: 'short',
            day: 'numeric',
            year: 'numeric'
        });

        // Create card content with enhanced structure
        card.innerHTML = `
            ${article.image ? `
                <div class="news-image-container">
                    <img src="${this.escapeHtml(article.image)}" alt="${this.escapeHtml(article.title)}" loading="lazy" onerror="this.parentElement.style.display='none'">
                </div>
            ` : ''}
            <div class="news-card-content">
                <h3>${this.escapeHtml(this.truncateText(article.title, 100))}</h3>
                <p>${this.escapeHtml(this.truncateText(article.description || '', 150))}</p>
                <a href="${this.escapeHtml(article.url)}" target="_blank" rel="noopener noreferrer" class="read-more">
                    Read Full Article
                    <i class="fas fa-external-link-alt" style="font-size: 0.75rem; margin-left: 0.5rem;"></i>
                </a>
                <div class="news-meta">
                    <div class="news-source">
                        <i class="fas fa-globe" style="font-size: 0.75rem; margin-right: 0.25rem;"></i>
                        ${this.escapeHtml(article.source.name)}
                    </div>
                    <time class="news-date" datetime="${this.escapeHtml(article.publishedAt)}" title="${formattedDate}">
                        ${timeAgo}
                    </time>
                </div>
            </div>
        `;

        // Add enhanced hover effects
        card.addEventListener('mouseenter', () => {
            card.style.transform = 'translateY(-4px)';
            const img = card.querySelector('img');
            if (img) {
                img.style.transform = 'scale(1.05)';
            }
        });

        card.addEventListener('mouseleave', () => {
            card.style.transform = 'translateY(0)';
            const img = card.querySelector('img');
            if (img) {
                img.style.transform = 'scale(1)';
            }
        });

        return card;
    }

    getTimeAgo(date) {
        const now = new Date();
        const diffInMinutes = Math.floor((now - date) / (1000 * 60));
        
        if (diffInMinutes < 1) return 'Just now';
        if (diffInMinutes < 60) return `${diffInMinutes}m ago`;
        
        const diffInHours = Math.floor(diffInMinutes / 60);
        if (diffInHours < 24) return `${diffInHours}h ago`;
        
        const diffInDays = Math.floor(diffInHours / 24);
        if (diffInDays < 7) return `${diffInDays}d ago`;
        
        return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
    }

    truncateText(text, maxLength) {
        if (text.length <= maxLength) return text;
        return text.substr(0, maxLength).trim() + '...';
    }

    showLoading() {
        document.getElementById('loading').classList.remove('hidden');
        document.getElementById('error').classList.add('hidden');
        
        // Add loading animation to news container
        const newsContainer = document.getElementById('newsContainer');
        newsContainer.style.opacity = '0.5';
        newsContainer.style.pointerEvents = 'none';
    }

    hideLoading() {
        document.getElementById('loading').classList.add('hidden');
        
        // Remove loading state from news container
        const newsContainer = document.getElementById('newsContainer');
        newsContainer.style.opacity = '1';
        newsContainer.style.pointerEvents = 'auto';
    }

    showError(message) {
        const errorDiv = document.getElementById('error');
        errorDiv.innerHTML = `
            <i class="fas fa-exclamation-triangle" style="margin-right: 0.5rem;"></i>
            ${message}
        `;
        errorDiv.classList.remove('hidden');
        document.getElementById('loading').classList.add('hidden');
        
        // Auto-hide error after 5 seconds
        setTimeout(() => {
            errorDiv.classList.add('hidden');
        }, 5000);
    }

    updatePagination(totalArticles) {
        this.totalPages = Math.ceil(totalArticles / this.articlesPerPage);
        
        const paginationControls = document.getElementById('paginationControls');
        const prevPageBtn = document.getElementById('prevPage');
        const nextPageBtn = document.getElementById('nextPage');
        const pageInfo = document.getElementById('pageInfo');
        
        if (paginationControls && totalArticles > this.articlesPerPage) {
            paginationControls.style.display = 'flex';
            
            // Update page info
            if (pageInfo) {
                pageInfo.textContent = `Page ${this.currentPage} of ${this.totalPages}`;
            }
            
            // Update button states
            if (prevPageBtn) {
                prevPageBtn.disabled = this.currentPage <= 1;
            }
            if (nextPageBtn) {
                nextPageBtn.disabled = this.currentPage >= this.totalPages;
            }
        } else {
            paginationControls.style.display = 'none';
        }
    }

    async previousPage() {
        if (this.currentPage > 1) {
            this.currentPage--;
            if (this.currentQuery) {
                await this.performSearch();
            } else {
                await this.loadTopHeadlines();
            }
            
            // Scroll to top of news section after loading
            setTimeout(() => {
                document.querySelector('.news-section').scrollIntoView({ 
                    behavior: 'smooth', 
                    block: 'start' 
                });
            }, 100);
        }
    }

    async nextPage() {
        if (this.currentPage < this.totalPages) {
            this.currentPage++;
            if (this.currentQuery) {
                await this.performSearch();
            } else {
                await this.loadTopHeadlines();
            }
            
            // Scroll to top of news section after loading
            setTimeout(() => {
                document.querySelector('.news-section').scrollIntoView({ 
                    behavior: 'smooth', 
                    block: 'start' 
                });
            }, 100);
        }
    }

    handleSortChange(e) {
        this.currentSortBy = e.target.value;
        this.currentPage = 1;
        
        if (this.currentQuery) {
            this.performSearch();
        }
    }

    updateSortVisibility(show) {
        const newsControls = document.querySelector('.news-controls');
        if (newsControls) {
            newsControls.style.display = show ? 'flex' : 'none';
        }
        
        // Reset sort to default when hiding
        if (!show) {
            this.currentSortBy = 'publishedAt';
            const sortSelect = document.getElementById('sortSelect');
            if (sortSelect) {
                sortSelect.value = 'publishedAt';
            }
        }
    }

    handleSortChange(e) {
        this.currentSortBy = e.target.value;
        this.currentPage = 1;
        
        if (this.currentQuery) {
            this.performSearch();
        }
    }

    isMobile() {
        return window.innerWidth <= 768;
    }
}

// Enhanced page interactions
document.addEventListener('DOMContentLoaded', () => {
    const app = new FuturisticNewsApp();

    // Newsletter subscription
    // Newsletter signup handled globally in newsletter-placeholder.js

    // Smooth scrolling for footer links
    document.querySelectorAll('a[href^="#"]').forEach(anchor => {
        anchor.addEventListener('click', function (e) {
            e.preventDefault();
            const target = document.querySelector(this.getAttribute('href'));
            if (target) {
                target.scrollIntoView({
                    behavior: 'smooth',
                    block: 'start'
                });
            }
        });
    });

    // Header scroll effect
    let lastScrollY = window.scrollY;
    window.addEventListener('scroll', () => {
        const currentScrollY = window.scrollY;
        const header = document.querySelector('header');
        
        if (currentScrollY > lastScrollY && currentScrollY > 100) {
            header.style.transform = 'translateY(-100%)';
        } else {
            header.style.transform = 'translateY(0)';
        }
        
        lastScrollY = currentScrollY;
    });

    // Advanced search enhancements
    const searchInput = document.getElementById('searchInput');
    if (searchInput) {
        // Add search history
        let searchHistory = JSON.parse(localStorage.getItem('newsSearchHistory') || '[]');
        
        searchInput.addEventListener('focus', () => {
            if (searchHistory.length > 0) {
                // Could add dropdown with search history here
            }
        });
        
        // Save successful searches
        const originalHandleSearch = app.handleSearch;
        app.handleSearch = function() {
            const query = document.getElementById('searchInput').value.trim();
            if (query && !searchHistory.includes(query)) {
                searchHistory.unshift(query);
                searchHistory = searchHistory.slice(0, 10); // Keep last 10 searches
                localStorage.setItem('newsSearchHistory', JSON.stringify(searchHistory));
            }
            return originalHandleSearch.call(this);
        };
    }

    // Add keyboard shortcuts
    document.addEventListener('keydown', (e) => {
        // Ctrl/Cmd + K for search
        if ((e.ctrlKey || e.metaKey) && e.key === 'k') {
            e.preventDefault();
            searchInput?.focus();
        }
        
        // Escape to clear search
        if (e.key === 'Escape') {
            if (document.activeElement === searchInput) {
                searchInput.blur();
                searchInput.value = '';
            }
        }
    });
});