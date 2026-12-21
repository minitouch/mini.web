import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.0/firebase-app.js";
import { getAnalytics } from "https://www.gstatic.com/firebasejs/10.12.0/firebase-analytics.js";
import { getAuth, signInAnonymously, onAuthStateChanged } from "https://www.gstatic.com/firebasejs/10.12.0/firebase-auth.js";
import { getDatabase, ref, runTransaction, onValue } from "https://www.gstatic.com/firebasejs/10.12.0/firebase-database.js";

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
        offlineNotice.style.display = 'block';
        normalContent.style.display = 'none';
    } else {
        offlineNotice.style.display = 'none';
        normalContent.style.display = 'block';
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

const myVideoPlayer = document.getElementById('myVideoPlayer');
const mediaVideo = document.getElementById('mediaVideo');
if (myVideoPlayer) myVideoPlayer.onloadedmetadata = handleVideoScale;
if (mediaVideo) mediaVideo.onloadedmetadata = handleVideoScale;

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
const auth = getAuth(app);
const db = getDatabase(app);

const urlParams = new URLSearchParams(window.location.search);
let pageId = urlParams.get('id');
if (!pageId || pageId.trim() === '') {
    pageId = '1';
}
// Firebase path-এ অবৈধ ক্যারেক্টার এড়াতে নিরাপদ রাখা
pageId = encodeURIComponent(pageId.trim());

const pageRef = ref(db, 'dynamic_pages/' + pageId);

const dateObj = new Date();
const todayDate = dateObj.toISOString().split('T')[0]; // YYYY-MM-DD
const currentMonth = todayDate.substring(0, 7); // YYYY-MM

function renderPageData(data) {
    if (!data) return;

    if (data.site_name) {
        document.getElementById('siteBrowserTitle').innerText = data.site_name;
        document.getElementById('dynamicHeading').innerHTML = `<br>${data.site_name}<br>প্রবেশ করা হচ্ছে<br>10 সেকেন্ড অপেক্ষা করুন।`;
        document.getElementById('subText').style.display = 'block';
    }

    if (data.logo_url && data.logo_url.trim() !== "") {
        const logoImg = document.getElementById('dynamicLogo');
        logoImg.src = data.logo_url;
        logoImg.style.display = 'block';
    }

    document.getElementById('vis-today').innerText = (data.days && data.days[todayDate]) ? data.days[todayDate] : 0;
    document.getElementById('vis-month').innerText = (data.months && data.months[currentMonth]) ? data.months[currentMonth] : 0;
    document.getElementById('vis-total').innerText = data.total || 0;

    if (data.redirect_url && data.redirect_url.trim() !== "") {
        window.dynamicTargetUrl = data.redirect_url;
        const rBtn = document.getElementById('redirectBtn');
        rBtn.href = window.dynamicTargetUrl;
        rBtn.style.display = 'inline-block';
        startRedirectTimer();
    }

    if (data.video_url && data.video_url.trim() !== "") {
        const videoContainer = document.getElementById('videoContainer');
        const videoPlayer = document.getElementById('myVideoPlayer');
        videoContainer.style.display = 'block';

        if (data.video_url.includes('.m3u8')) {
            if (window.Hls && Hls.isSupported()) {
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

    if (data.extra_media_url && data.extra_media_url.trim() !== "") {
        const mediaBoxContainer = document.getElementById('mediaBoxContainer');
        const mediaImage = document.getElementById('mediaImage');
        const mediaVideoEl = document.getElementById('mediaVideo');
        const mediaYoutube = document.getElementById('mediaYoutube');

        mediaBoxContainer.style.display = 'block';
        mediaImage.style.display = 'none';
        mediaVideoEl.style.display = 'none';
        mediaYoutube.style.display = 'none';

        const rawUrl = data.extra_media_url.trim();
        const lowerUrl = rawUrl.toLowerCase();

        if (lowerUrl.includes('facebook.com') || lowerUrl.includes('fb.watch')) {
            mediaYoutube.style.display = 'block';
            mediaYoutube.src = 'https://www.facebook.com/plugins/video.php?href=' + encodeURIComponent(rawUrl) + '&show_text=false';
        } else if (lowerUrl.includes('youtube.com') || lowerUrl.includes('youtu.be')) {
            mediaYoutube.style.display = 'block';
            const ytRegex = /(?:youtu\.be\/|youtube\.com\/(?:embed\/|v\/|watch\?v=|watch\?.+&v=|shorts\/|.*[?&]v=))([\w-]{11})/i;
            const match = rawUrl.match(ytRegex);
            if (match && match[1]) {
                mediaYoutube.src = 'https://www.youtube.com/embed/' + match[1];
            }
        } else if (lowerUrl.includes('.mp4') || lowerUrl.includes('.m3u8') || lowerUrl.includes('.webm') || lowerUrl.includes('.ogg')) {
            mediaVideoEl.style.display = 'block';
            if (lowerUrl.includes('.m3u8')) {
                if (window.Hls && Hls.isSupported()) {
                    const mediaHls = new Hls();
                    mediaHls.loadSource(rawUrl);
                    mediaHls.attachMedia(mediaVideoEl);
                } else if (mediaVideoEl.canPlayType('application/vnd.apple.mpegurl')) {
                    mediaVideoEl.src = rawUrl;
                }
            } else {
                mediaVideoEl.src = rawUrl;
            }
        } else {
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
        document.getElementById('mediaBoxContainer').style.display = 'none';
    }
}

let hasCountedThisSession = false;

onAuthStateChanged(auth, async (user) => {
    if (!user) {
        if (navigator.onLine) {
            try {
                await signInAnonymously(auth);
            } catch (err) {
                console.error("Anonymous auth failed:", err);
            }
        }
        return;
    }

    // ইউজার এখন লগইন অবস্থায় আছে (uid: user.uid)
    const sessionKey = `counted_${pageId}_${todayDate}`;
    if (navigator.onLine && !hasCountedThisSession && !sessionStorage.getItem(sessionKey)) {
        hasCountedThisSession = true;
        sessionStorage.setItem(sessionKey, "1");

        runTransaction(pageRef, (currentData) => {
            if (currentData === null) {
                return {
                    site_name: "",
                    logo_url: "",
                    redirect_url: "",
                    video_url: "",
                    extra_media_url: "",
                    total: 1,
                    months: { [currentMonth]: 1 },
                    days: { [todayDate]: 1 }
                };
            }

            currentData.total = (currentData.total || 0) + 1;
            if (!currentData.months) currentData.months = {};
            if (!currentData.days) currentData.days = {};

            currentData.months[currentMonth] = (currentData.months[currentMonth] || 0) + 1;
            currentData.days[todayDate] = (currentData.days[todayDate] || 0) + 1;
            return currentData;
        }).catch((err) => {
            console.error("Counter transaction failed:", err);
        });
    }

    onValue(pageRef, (snapshot) => {
        renderPageData(snapshot.val());
    });
});
