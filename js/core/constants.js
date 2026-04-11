export const CONFIG = {
    API_BASE_URL: (window.location.hostname === "127.0.0.1" || window.location.hostname === "localhost") 
        ? "http://127.0.0.1:8000" 
        : "https://your-production-api.render.com", 
};

// Các hằng số về tên vòng đấu
export const ROUND_NAMES = {
    FINAL: "Chung kết",
    FINAL_TOTAL: "Chung kết Tổng",
    THIRD_PLACE: "Tranh hạng 3",
    TIME_TRIAL: "Thi đấu tính điểm chung",
    SEMIFINAL_1: "Bán kết 1",
    SEMIFINAL_2: "Bán kết 2",
    SEMIFINAL_TOTAL_1: "Bán kết Tổng 1",
    SEMIFINAL_TOTAL_2: "Bán kết Tổng 2",
};