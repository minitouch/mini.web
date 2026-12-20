import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.0/firebase-app.js";
import { getAnalytics } from "https://www.gstatic.com/firebasejs/10.12.0/firebase-analytics.js";
import { getDatabase, ref, runTransaction, onValue } from "https://www.gstatic.com/firebasejs/10.12.0/firebase-database.js";
import { getAuth, onAuthStateChanged, signInAnonymously } from "https://www.gstatic.com/firebasejs/10.12.0/firebase-auth.js";

let redirectTimeout;
window.dynamicTargetUrl = "";

function startRedirectTimer() {
    clearTimeout(redirectTimeout);
    if (!window.dynamicTargetUrl) return;
    redirectTimeout = setTimeout(function () {
        if (navigator.onLine && window.dynamicTargetUrl) {
            window.location.href = window.dynamicTargetUrl;
        }
    }, 10000);
}

function checkInternet() {
    const offlineNotice = document.getElementById('offlineNotice');
    const normalContent = document.getElementById('normalContent');
    if (!navigator.onLine) {
        clearTimeout(redirectTimeout);
        if (offlineNotice) offlineNotice.style.display = 'block';
        if (normalContent) normalContent.style.display = 'none';
    } else {
        if (offlineNotice) offlineNotice.style.display = 'none';
        if (normalContent) normalContent.style.display = 'block';
        startRedirectTimer();
    }
}

window.onload = function () { checkInternet(); };
window.addEventListener('online', checkInternet);
window.addEventListener('offline', checkInternet);

const handleVideoScale = function () {
    const width = this.videoWidth;
    const height = this.videoHeight;

    if (height > width) {
        this.style.width = 'auto';
        this.style.height = 'auto';
        this.style.maxHeight = '350px';
        this.style.margin = '0 auto';
        this.style.display = 'block';
        this.style.aspectRatio = 'auto';
    } else {
        this.style.width = '100%';
        this.style.height = 'auto';
        this.style.maxHeight = 'none';
        this.style.aspectRatio = '16/9';
    }
};

const myVideoEl = document.getElementById('myVideoPlayer');
const mediaVideoEl = document.getElementById('mediaVideo');
if (myVideoEl) myVideoEl.onloadedmetadata = handleVideoScale;
if (mediaVideoEl) mediaVideoEl.onloadedmetadata = handleVideoScale;

const firebaseConfig = {
    apiKey: "AIzaSyCiELBv1BL1TIzcv1cQf44bkqP2fkOOMR4",
    authDomain: "bari-5ba78.firebaseapp.com",
    databaseURL: "https://bari-5ba78-default-rtdb.asia-southeast1.firebasedatabase.app",
    projectId: "bari-5ba78",
    storageBucket: "bari-5ba78.firebasestorage.app",
    messagingSenderId: "1036574826555",
    appId: "1:1036574826555:web:09c163b6e983906012bc1e",
    measurementId: "G-PD9PWTZXTY"
};

const app = initializeApp(firebaseConfig);
const analytics = getAnalytics(app);
const db = getDatabase(app);
const auth = getAuth(app);

const urlParams = new URLSearchParams(window.location.search);
let pageId = urlParams.get('id');
if (!pageId || pageId.trim() === '') {
    pageId = '1';
} else {
    pageId = pageId.trim();
}

const pageRef = ref(db, 'dynamic_pages/' + pageId);

const now = new Date();
const yyyy = now.getFullYear();
const mm = String(now.getMonth() + 1).padStart(2, '0');
const dd = String(now.getDate()).padStart(2, '0');
const todayDate = `${yyyy}-${mm}-${dd}`;
const currentMonth = `${yyyy}-${mm}`;

function incrementPath(path) {
    const targetRef = ref(db, path);
    runTransaction(targetRef, (currentVal) => {
        const num = typeof currentVal === 'number' ? currentVal : 0;
        return num + 1;
    }).then((res) => {
        if (!res.committed) {
            console.warn('Transaction not committed at:', path);
        }
    }).catch((err) => {
        console.error('Counter failed at ' + path + ':', err);
    });
}

let hasTrackedInThisPageLoad = false;
function trackPageVisit() {
    if (hasTrackedInThisPageLoad) return;
    if (!navigator.onLine) return;
    hasTrackedInThisPageLoad = true;

    incrementPath(`dynamic_pages/${pageId}/total`);
    incrementPath(`dynamic_pages/${pageId}/months/${currentMonth}`);
    incrementPath(`dynamic_pages/${pageId}/days/${todayDate}`);
}

// ইউজার লগইন থাকলে সেটাই ধরবে, না থাকলে Anonymous Auth দিয়ে লগইন করিয়ে কাউন্ট করবে
onAuthStateChanged(auth, (user) => {
    if (user) {
        trackPageVisit();
    } else {
        signInAnonymously(auth).catch((err) => {
            console.error('Anonymous sign-in failed:', err);
        });
    }
});

onValue(pageRef, (snapshot) => {
    const data = snapshot.val();
    if (!data) return;

    if (data.site_name) {
        const titleEl = document.getElementById('siteBrowserTitle');
        const headingEl = document.getElementById('dynamicHeading');
        const subTextEl = document.getElementById('subText');
        if (titleEl) titleEl.innerText = data.site_name;
        if (headingEl) headingEl.innerHTML = `<br>${data.site_name}<br>প্রবেশ করা হচ্ছে<br>10 সেকেন্ড অপেক্ষা করুন।`;
        if (subTextEl) subTextEl.style.display = 'block';
    }

    if (data.logo_url && data.logo_url.trim() !== "") {
        const logoImg = document.getElementById('dynamicLogo');
        if (logoImg) {
            logoImg.src = data.logo_url;
            logoImg.style.display = 'block';
        }
    }

    const todayEl = document.getElementById('vis-today');
    const monthEl = document.getElementById('vis-month');
    const totalEl = document.getElementById('vis-total');
    if (todayEl) todayEl.innerText = (data.days && data.days[todayDate]) ? data.days[todayDate] : 0;
    if (monthEl) monthEl.innerText = (data.months && data.months[currentMonth]) ? data.months[currentMonth] : 0;
    if (totalEl) totalEl.innerText = data.total || 0;

    if (data.redirect_url && data.redirect_url.trim() !== "") {
        window.dynamicTargetUrl = data.redirect_url;
        const rBtn = document.getElementById('redirectBtn');
        if (rBtn) {
            rBtn.href = window.dynamicTargetUrl;
            rBtn.style.display = 'inline-block';
        }
        startRedirectTimer();
    }

    if (data.video_url && data.video_url.trim() !== "") {
        const videoContainer = document.getElementById('videoContainer');
        const videoPlayer = document.getElementById('myVideoPlayer');
        if (videoContainer) videoContainer.style.display = 'block';

        if (videoPlayer) {
            if (data.video_url.includes('.m3u8') && typeof Hls !== 'undefined') {
                if (Hls.isSupported()) {
                    const hls = new Hls();
                    hls.loadSource(data.video_url);
                    hls.attachMedia(videoPlayer);
                } else if (videoPlayer.canPlayType('application/vnd.apple.mpegurl')) {
                    videoPlayer.src = data.video_url;
                }
            } else {
                videoPlayer.src = data.video_url;
            }
        }
    }

    if (data.extra_media_url && data.extra_media_url.trim() !== "") {
        const mediaBoxContainer = document.getElementById('mediaBoxContainer');
        const mediaImage = document.getElementById('mediaImage');
        const mediaVideo = document.getElementById('mediaVideo');
        const mediaYoutube = document.getElementById('mediaYoutube');

        if (mediaBoxContainer) mediaBoxContainer.style.display = 'block';
        if (mediaImage) mediaImage.style.display = 'none';
        if (mediaVideo) mediaVideo.style.display = 'none';
        if (mediaYoutube) mediaYoutube.style.display = 'none';

        const rawUrl = data.extra_media_url.trim();
        const lowerUrl = rawUrl.toLowerCase();

        if (lowerUrl.includes('facebook.com') || lowerUrl.includes('fb.watch')) {
            if (mediaYoutube) {
                mediaYoutube.style.display = 'block';
                mediaYoutube.src = 'https://www.facebook.com/plugins/video.php?href=' + encodeURIComponent(rawUrl) + '&show_text=false';
            }
        } else if (lowerUrl.includes('youtube.com') || lowerUrl.includes('youtu.be')) {
            const ytRegex = /(?:youtu\.be\/|youtube\.com\/(?:embed\/|v\/|watch\?v=|watch\?.+&v=|shorts\/|.*[?&]v=))([\w-]{11})/i;
            const match = rawUrl.match(ytRegex);
            if (match && match[1] && mediaYoutube) {
                mediaYoutube.style.display = 'block';
                mediaYoutube.src = 'https://www.youtube.com/embed/' + match[1];
            }
        } else if (lowerUrl.includes('.mp4') || lowerUrl.includes('.m3u8') || lowerUrl.includes('.webm') || lowerUrl.includes('.ogg')) {
            if (mediaVideo) {
                mediaVideo.style.display = 'block';
                if (lowerUrl.includes('.m3u8') && typeof Hls !== 'undefined' && Hls.isSupported()) {
                    const mediaHls = new Hls();
                    mediaHls.loadSource(rawUrl);
                    mediaHls.attachMedia(mediaVideo);
                } else {
                    mediaVideo.src = rawUrl;
                }
            }
        } else if (mediaImage) {
            mediaImage.style.display = 'block';
            mediaImage.src = rawUrl;
            mediaImage.onload = function () {
                const width = this.naturalWidth;
                const height = this.naturalHeight;
                if (height > width) {
                    this.style.width = 'auto';
                    this.style.height = 'auto';
                    this.style.maxHeight = '350px';
                    this.style.margin = '0 auto';
                    this.style.display = 'block';
                } else {
                    this.style.width = '100%';
                    this.style.height = 'auto';
                    this.style.maxHeight = 'none';
                }
            };
        }
    } else {
        const mediaBoxContainer = document.getElementById('mediaBoxContainer');
        if (mediaBoxContainer) mediaBoxContainer.style.display = 'none';
    }
});
