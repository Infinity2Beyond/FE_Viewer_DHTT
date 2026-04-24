import { API } from './core/api.js';
import { AppState } from './core/state.js';
import { renderPublicViews } from './features/publicView.js';

// ==========================================
// 1. TẢI DỮ LIỆU TỔNG KHI MỚI VÀO TRANG
// ==========================================
export async function loadAllData() {
    try {
        const [standings, matches, sports] = await Promise.all([
            API.getStandings(),
            API.getMatches(),
            API.getSports()
        ]);

        AppState.setInitialData(standings, matches, sports);
        updateDropdowns(sports);
        renderPublicViews();

    } catch(err) { 
        console.error("Lỗi tải dữ liệu khởi tạo:", err); 
        // Không dùng alert để tránh làm phiền khán giả, lỗi sẽ tự in ra console
    }
}

function updateDropdowns(sportsList) {
    const bracketFilter = document.getElementById('bracket-sport-filter');
    const standingsFilter = document.getElementById('standings-sport-filter');
    
    const curBracket = bracketFilter ? bracketFilter.value : ""; 
    const curStandings = standingsFilter ? standingsFilter.value : ""; 

    let bracketOptions = '<option value="">-- Tất cả bộ môn --</option>';
    let standingsOptions = '<option value="">-- Tổng hợp tất cả bộ môn --</option>';
    
    sportsList.forEach(s => { 
        const isParent = s.children && s.children.length > 0;
        standingsOptions += `<option value="${s.name}">${s.name}</option>`; 
        if (!isParent) bracketOptions += `<option value="${s.name}">${s.name}</option>`; 
    });

    if(bracketFilter) {
        bracketFilter.innerHTML = bracketOptions; 
        if (sportsList.some(s => s.name === curBracket && !(s.children && s.children.length > 0))) bracketFilter.value = curBracket;
    }
    if(standingsFilter) {
        standingsFilter.innerHTML = standingsOptions;
        if (sportsList.some(s => s.name === curStandings)) standingsFilter.value = curStandings;
    }
}

// ==========================================
// 2. HÀM TỰ ĐỘNG LÀM MỚI DỮ LIỆU NGẦM (REAL-TIME)
// ==========================================
async function silentlyRefreshData() {
    try {
        // Fetch dữ liệu mới nhất
        const [standings, matches] = await Promise.all([
            API.getStandings(),
            API.getMatches()
        ]);
        
        // Cập nhật State
        AppState.data.standings = standings;
        AppState.data.matches = matches;

        // Vẽ lại giao diện (sẽ lấy filter hiện tại do khán giả đang chọn)
        renderPublicViews();
    } catch (error) {
        console.warn("Mạng chập chờn, bỏ qua lần cập nhật này:", error);
    }
}

function startSmartPolling() {
        silentlyRefreshData().finally(() => {
            // Thay vì đợi cố định 10s, ta đợi 10s + random(0 đến 3 giây)
            // Việc này giúp "câu giờ" rải rác các request ra, không để 80 cái điện thoại gọi API cùng 1 tích tắc
            const randomDelay = 10000 + Math.floor(Math.random() * 3000);
            
            // Sau khi đợi xong, gọi lại chính nó tạo thành vòng lặp vô tận
            setTimeout(startSmartPolling, randomDelay);
        });
    }

// ==========================================
// 3. KHỞI TẠO TRANG
// ==========================================
document.addEventListener("DOMContentLoaded", async () => {
    
    // 1. Tải dữ liệu lần đầu
    await loadAllData();

    // 2. BẬT CÔNG TẮC REAL-TIME: Cứ 10 giây tự tải ngầm 1 lần
    startSmartPolling();

    // 3. Bắt sự kiện thay đổi bộ lọc của khán giả
    document.addEventListener("change", (e) => {
        if (e.target.id === "bracket-sport-filter") {
            const stageFilter = document.getElementById('bracket-stage-filter');
            if (stageFilter) stageFilter.innerHTML = '<option value="ALL">-- Hiển thị tất cả --</option>';
            renderPublicViews();
        }
        else if (e.target.id === "bracket-stage-filter" || e.target.id === "standings-sport-filter" || e.target.id === "contact-filter") {
            renderPublicViews();
        }
    });

    // Gọi Popup hiển thị Poster
    const posterModal = new bootstrap.Modal(document.getElementById('posterModal'));
    posterModal.show();

});