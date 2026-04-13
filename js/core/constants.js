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

// Phân loại thể thức
export const FORMAT_TYPES = {
    KNOCKOUT: 1,
    ROUND_ROBIN: 2,
    TIME_TRIAL: 3,
    DOUBLE_ELIMINATION: 4,
    TFT: 5
};

export const TFT_POINTS = {
    1: 8, 2: 7, 3: 6, 4: 5, 5: 4, 6: 3, 7: 2, 8: 1
};
