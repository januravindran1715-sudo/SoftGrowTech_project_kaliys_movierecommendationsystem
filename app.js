// KALIYS Movie Recommendation System - App Logic with TMDB Integration
const API_KEY = window.TMDB_API_KEY;
const BASE_URL = 'https://api.themoviedb.org/3';
const IMAGE_BASE_URL = 'https://image.tmdb.org/t/p/w500';
const BACKDROP_BASE_URL = 'https://image.tmdb.org/t/p/original';

// DOM Elements
const trendingGrid = document.getElementById('trendingGrid');
const recommendedGrid = document.getElementById('recommendedGrid');
const trendingHeader = document.getElementById('trendingHeader');
const discoverHeader = document.getElementById('discoverHeader');
const navbar = document.querySelector('.navbar');
const searchInput = document.getElementById('searchInput');

// Hero DOM Elements
const heroBackdrop = document.getElementById('heroBackdrop');
const heroTitle = document.getElementById('heroTitle');
const heroOverview = document.getElementById('heroOverview');
const heroMeta = document.getElementById('heroMeta');

// Wait for DOM to load
document.addEventListener('DOMContentLoaded', () => {
    initApp();
    setupScrollEffect();
    setupSearch();
    setupAuth();
    checkAuthStatus();
});

// INITIALIZE APP
async function initApp() {
    if (API_KEY === 'YOUR_TMDB_API_KEY_HERE') {
        renderMockWarning();
        return;
    }
    
    try {
        const trendingMovies = await fetchTrending();
        if(trendingMovies && trendingMovies.length > 0) {
            renderMovies(trendingMovies.slice(0, 6), trendingGrid);
            
            // Set initial hero & recommendations manually
            const initialMovie = trendingMovies[0];
            updateHero(initialMovie);
            updateRecommendations(initialMovie);
        }
    } catch (err) {
        console.error("Failed to initialize app: ", err);
    }
}

// 🍿 API FETCH FUNCTIONS 🍿

async function fetchTrending() {
    const res = await fetch(`${BASE_URL}/trending/movie/day?api_key=${API_KEY}`);
    const data = await res.json();
    return data.results;
}

async function fetchRecommendations(movieId) {
    const res = await fetch(`${BASE_URL}/movie/${movieId}/recommendations?api_key=${API_KEY}`);
    const data = await res.json();
    return data.results;
}

async function searchMovies(query) {
    const res = await fetch(`${BASE_URL}/search/movie?api_key=${API_KEY}&query=${encodeURIComponent(query)}`);
    const data = await res.json();
    return data.results;
}

// 🍿 UI UPDATING FUNCTIONS 🍿

function renderMovies(movies, container) {
    container.innerHTML = '';
    
    if(!movies || movies.length === 0) {
        container.innerHTML = '<p style="color: var(--text-secondary);">No movies found.</p>';
        return;
    }

    movies.forEach(movie => {
        // Skip movies without poster
        if (!movie.poster_path) return;

        const card = document.createElement('div');
        card.className = 'movie-card';
        
        const posterUrl = `${IMAGE_BASE_URL}${movie.poster_path}`;
        const releaseYear = movie.release_date ? movie.release_date.substring(0,4) : 'N/A';
        const rating = movie.vote_average ? movie.vote_average.toFixed(1) : 'NR';

        card.innerHTML = `
            <img src="${posterUrl}" alt="${movie.title}" class="movie-poster" loading="lazy">
            <div class="movie-info">
                <h3 class="movie-title">${movie.title}</h3>
                <div class="movie-stats">
                    <span class="movie-year">${releaseYear}</span>
                    <span class="movie-rating"><i class="fa-solid fa-star" style="color: #facc15;"></i> ${rating}</span>
                </div>
            </div>
        `;
        
        card.addEventListener('click', () => {
            updateHero(movie);
            updateRecommendations(movie);
            window.scrollTo({ top: 0, behavior: 'smooth' });
        });
        
        container.appendChild(card);
    });
}

async function updateRecommendations(movie) {
    if(discoverHeader && movie.title) {
        discoverHeader.textContent = `Because you like ${movie.title}`;
    }
    
    try {
        const recommendations = await fetchRecommendations(movie.id);
        const topRecs = recommendations.slice(0, 6);
        renderMovies(topRecs, recommendedGrid);
    } catch(err) {
        console.error("Failed to load recommendations", err);
    }
}

function updateHero(movie) {
    heroTitle.textContent = movie.title;
    
    const releaseYear = movie.release_date ? movie.release_date.substring(0,4) : '';
    const rating = movie.vote_average ? movie.vote_average.toFixed(1) : '';

    heroMeta.innerHTML = `
        <span class="rating"><i class="fa-solid fa-star"></i> ${rating}</span>
        <span class="year">${releaseYear}</span>
        <span class="genre">TMDB ID: ${movie.id}</span>
    `;
    
    heroOverview.textContent = movie.overview || "No overview available.";
    
    const backdropPath = movie.backdrop_path || movie.poster_path;
    if (backdropPath) {
        const newBg = `${BACKDROP_BASE_URL}${backdropPath}`;
        heroBackdrop.style.backgroundImage = `url('${newBg}')`;
    }
    
    // Trigger animation re-flow
    heroTitle.parentElement.style.animation = 'none';
    setTimeout(() => {
        heroTitle.parentElement.style.animation = 'fadeInUp 1s ease-out forwards';
    }, 10);
}

// 🍿 SEARCH FUNCTIONALITY 🍿
let searchTimeout;
function setupSearch() {
    searchInput.addEventListener('input', (e) => {
        clearTimeout(searchTimeout);
        const query = e.target.value;
        
        if (query.trim() === '') {
            // Restore trending
            trendingHeader.textContent = "Trending Now";
            document.getElementById('discover').style.display = 'block';
            initApp(); 
            return;
        }

        searchTimeout = setTimeout(async () => {
            try {
                const results = await searchMovies(query);
                trendingHeader.textContent = `Search Results (${results.length})`;
                document.getElementById('discover').style.display = 'none'; // Hide recs while searching
                renderMovies(results.slice(0, 12), trendingGrid);
            } catch (err) {
                console.error("Search failed:", err);
            }
        }, 500); // 500ms debounce
    });
}

// 🍿 UI UTILS 🍿
function setupScrollEffect() {
    window.addEventListener('scroll', () => {
        if (window.scrollY > 50) {
            navbar.style.background = 'rgba(10, 10, 15, 0.9)';
            navbar.style.boxShadow = '0 4px 20px rgba(0, 0, 0, 0.5)';
        } else {
            navbar.style.background = 'rgba(10, 10, 15, 0.6)';
            navbar.style.boxShadow = 'none';
        }
    });
}

function renderMockWarning() {
    heroTitle.textContent = "API Key Missing";
    heroOverview.textContent = "Please replace YOUR_TMDB_API_KEY_HERE in index.html to see real movies.";
    heroMeta.innerHTML = `<span class="rating">⚠️ Setup Required</span>`;
    trendingHeader.innerHTML = "Awaiting API Key...";
    discoverHeader.innerHTML = "";
}

// 🍿 MOCK GOOGLE AUTHENTICATION SYSTEM 🍿

function setupAuth() {
    const loginBtn = document.getElementById('loginBtn');
    const modal = document.getElementById('loginModal');
    const closeBtn = document.getElementById('closeModalBtn');
    const googleSignInBtn = document.getElementById('googleSignInBtn');
    const logoutBtn = document.getElementById('logoutBtn');

    // Open Modal
    loginBtn.addEventListener('click', () => {
        modal.classList.add('active');
    });

    // Close Modal
    closeBtn.addEventListener('click', () => {
        modal.classList.remove('active');
        resetModalState();
    });

    // Mock Google Sign-In Flow
    googleSignInBtn.addEventListener('click', () => {
        // Show loading state
        document.getElementById('oauthButtons').style.display = 'none';
        document.getElementById('authLoadingState').style.display = 'block';

        // Simulate network request/authentication delay
        setTimeout(() => {
            const mockUser = {
                id: 'g_' + Math.random().toString(36).substr(2, 9),
                name: 'Guest Explorer',
                avatar: 'https://ui-avatars.com/api/?name=Guest+Explorer&background=8b5cf6&color=fff'
            };
            
            // Save to localStorage
            localStorage.setItem('kaliys_user', JSON.stringify(mockUser));
            
            // Close modal & update UI
            modal.classList.remove('active');
            resetModalState();
            checkAuthStatus();
        }, 1500);
    });

    // Logout
    logoutBtn.addEventListener('click', () => {
        localStorage.removeItem('kaliys_user');
        checkAuthStatus();
    });
}

function resetModalState() {
    document.getElementById('oauthButtons').style.display = 'flex';
    document.getElementById('authLoadingState').style.display = 'none';
}

function checkAuthStatus() {
    const userJson = localStorage.getItem('kaliys_user');
    const loginBtn = document.getElementById('loginBtn');
    const userProfile = document.getElementById('userProfile');
    const userNameDisplay = document.getElementById('userNameDisplay');
    const userAvatar = document.getElementById('userAvatar');

    if (userJson) {
        // User is logged in
        const user = JSON.parse(userJson);
        loginBtn.style.display = 'none';
        userProfile.style.display = 'flex';
        userNameDisplay.textContent = user.name;
        userAvatar.src = user.avatar;
    } else {
        // User is logged out
        loginBtn.style.display = 'block';
        userProfile.style.display = 'none';
    }
}
