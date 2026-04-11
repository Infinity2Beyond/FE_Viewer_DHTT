export const AppState = {
    data: {
        matches: [],
        standings: [],
        sportsList: [],
        registrations: [],
        currentGroups: ["A", "B"],
        assignedPlayers: {},
        lastAdminSport: ""
    },

    // Hàm cập nhật dữ liệu tổng khi vừa load trang
    setInitialData(standings, matches, sports) {
        this.data.standings = standings;
        this.data.matches = matches;
        this.data.sportsList = sports;
    },

    // Cập nhật danh sách VĐV đăng ký của môn hiện tại
    setRegistrations(players) {
        this.data.registrations = players;
    },

    // Lọc trận đấu theo môn
    getMatchesBySport(sportName) {
        if (!sportName) return [];
        return this.data.matches.filter(m => m.sport === sportName);
    },

    // Quản lý việc chia bảng
    updateGroups(groups) {
        this.data.currentGroups = groups;
    },

    updateAssignedPlayers(assigned) {
        this.data.assignedPlayers = assigned;
    },

    setLastAdminSport(sportName) {
        this.data.lastAdminSport = sportName;
    }
};