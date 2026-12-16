window.SERIES_CACHE = window.SERIES_CACHE || {};

const CinemaApp = {
    KEYS: {
        FAVS: 'cinema_vip_favs_v1',
        HISTORY: 'cinema_vip_history_v1',
        WATCHED: 'cinema_vip_watched_v1',
        LIKES: 'cinema_vip_likes_v1'
    },

    readJSON(key, fallback) {
        try {
            const raw = localStorage.getItem(key);
            return raw ? JSON.parse(raw) : fallback;
        } catch (e) {
            return fallback;
        }
    },

    writeJSON(key, val) {
        try {
            localStorage.setItem(key, JSON.stringify(val));
        } catch (e) {
            console.warn('Storage unavailable');
        }
    },

    /* المفضلة */
    getFavs() {
        return this.readJSON(this.KEYS.FAVS, []);
    },

    isFav(file) {
        return this.getFavs().includes(file);
    },

    toggleFav(file) {
        const favs = this.getFavs();
        const idx = favs.indexOf(file);
        let added = false;
        if (idx > -1) {
            favs.splice(idx, 1);
            this.showToast('تمت الإزالة من المفضلة', 'bx-bookmark');
        } else {
            favs.unshift(file);
            added = true;
            this.showToast('تم الحفظ في المفضلة بنجاح', 'bxs-bookmark-heart');
        }
        this.writeJSON(this.KEYS.FAVS, favs);
        this.updateFavBadges();
        return added;
    },

    /* الإعجابات في الشورتس */
    getLikes() {
        return this.readJSON(this.KEYS.LIKES, []);
    },

    toggleLike(id) {
        const likes = this.getLikes();
        const idx = likes.indexOf(id);
        let liked = false;
        if (idx > -1) {
            likes.splice(idx, 1);
        } else {
            likes.push(id);
            liked = true;
            this.showToast('أُعجبت بهذا الفيلم القصير!', 'bxs-heart');
        }
        this.writeJSON(this.KEYS.LIKES, likes);
        return liked;
    },

    /* سجل المشاهدة والحلقات المشاهدة */
    getHistory() {
        return this.readJSON(this.KEYS.HISTORY, []);
    },

    saveHistory(file, epIndex) {
        let hist = this.getHistory().filter(h => h.file !== file);
        hist.unshift({ file, epIndex, updatedAt: Date.now() });
        hist = hist.slice(0, 12);
        this.writeJSON(this.KEYS.HISTORY, hist);

        const watched = this.readJSON(this.KEYS.WATCHED, {});
        watched[file] = watched[file] || [];
        if (!watched[file].includes(epIndex)) {
            watched[file].push(epIndex);
        }
        this.writeJSON(this.KEYS.WATCHED, watched);
    },

    getWatchedEps(file) {
        const watched = this.readJSON(this.KEYS.WATCHED, {});
        return watched[file] || [];
    },

    clearHistory() {
        this.writeJSON(this.KEYS.HISTORY, []);
        this.showToast('تم مسح سجل المشاهدة', 'bx-trash');
    },

    updateFavBadges() {
        const count = this.getFavs().length;
        document.querySelectorAll('.fav-badge-count').forEach(el => {
            el.textContent = count;
            el.style.display = count > 0 ? 'inline-flex' : 'none';
        });
    },

    /* تحميل ملفات الحلقات بأمان بدون أخطاء إعادة تعريف */
    loadSeriesData(file) {
        return new Promise((resolve, reject) => {
            if (!file) return reject(new Error('No file specified'));
            if (window.SERIES_CACHE[file]) {
                return resolve(window.SERIES_CACHE[file]);
            }
            window.seriesData = undefined;
            const script = document.createElement('script');
            script.src = `data/${file}.js?v=${Date.now()}`;
            script.onload = () => {
                const data = window.SERIES_CACHE[file] || window.seriesData;
                if (data && Array.isArray(data.episodes)) {
                    window.SERIES_CACHE[file] = data;
                    resolve(data);
                } else {
                    reject(new Error('Invalid data format'));
                }
            };
            script.onerror = () => reject(new Error('Failed to load ' + file));
            document.body.appendChild(script);
        });
    },

    async syncAllCounts(list) {
        if (!Array.isArray(list)) return;
        for (const item of list) {
            try {
                const data = await this.loadSeriesData(item.file);
                if (data && data.episodes) {
                    item.count = data.episodes.length;
                }
            } catch (e) {
                // الاحتفاظ بالعدد الافتراضي في list.js
            }
        }
    },

    /* إشعارات عائمة ناعمة */
    showToast(message, icon = 'bx-check-circle') {
        let toast = document.getElementById('vipToast');
        if (!toast) {
            toast = document.createElement('div');
            toast.id = 'vipToast';
            toast.className = 'vip-toast';
            document.body.appendChild(toast);
        }
        toast.innerHTML = `<i class='bx ${icon}' style="font-size:18px;color:#38bdf8;"></i><span>${message}</span>`;
        toast.classList.add('show');
        clearTimeout(this._toastTimer);
        this._toastTimer = setTimeout(() => {
            toast.classList.remove('show');
        }, 2500);
    },

    /* مشاركة ذكية */
    async shareLink(title, url) {
        try {
            if (navigator.share) {
                await navigator.share({ title, url });
            } else if (navigator.clipboard) {
                await navigator.clipboard.writeText(url);
                this.showToast('تم نسخ الرابط بنجاح!', 'bx-copy');
            } else {
                this.showToast('انسخ الرابط من شريط العنوان', 'bx-link');
            }
        } catch (e) {
            // المستخدم أغلق نافذة المشاركة
        }
    }
};

document.addEventListener('DOMContentLoaded', () => {
    CinemaApp.updateFavBadges();
});
