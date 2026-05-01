import { AppState } from '../core/state.js';
import { ROUND_NAMES, TFT_POINTS } from '../core/constants.js';
import { getGroupStandings } from '../utils/helpers.js';
// ==========================================
// HÀM GỌP GỌI CHUNG CHO TAB KHÁN GIẢ
// ==========================================
export function renderPublicViews() {
    // 1. LƯU VỊ TRÍ CUỘN HIỆN TẠI
    const currentScrollY = window.scrollY; 
    
    const scrollableElements = document.querySelectorAll('.bracket-container, .table-responsive');
    const scrollPositions = Array.from(scrollableElements).map(el => el.scrollLeft);

    // 2. RENDER LẠI GIAO DIỆN 
    renderBrackets();
    renderStandings();
    renderContacts();
    // 3. PHỤC HỒI LẠI VỊ TRÍ CUỘN TRÊN DOM MỚI
    const newScrollableElements = document.querySelectorAll('.bracket-container, .table-responsive');
    newScrollableElements.forEach((el, index) => {
        if (scrollPositions[index] !== undefined) {
            el.scrollLeft = scrollPositions[index];
        }
    });
    
    window.scrollTo({ top: currentScrollY, behavior: 'instant' });
}

// ==========================================
// 1. RENDER SƠ ĐỒ NHÁNH ĐẤU (BRACKETS)
// ==========================================
export function renderBrackets() {
    const allMatches = AppState.data.matches;
    const selectedSport = document.getElementById('bracket-sport-filter').value;
    const stageFilter = document.getElementById('bracket-stage-filter');
    const container = document.getElementById('all-brackets-container');
    
    if (selectedSport) stageFilter.classList.remove('d-none');
    else stageFilter.classList.add('d-none');

    const sportsObj = {};
    allMatches.forEach(m => {
        if (selectedSport && m.sport !== selectedSport) return; 
        if(!sportsObj[m.sport]) sportsObj[m.sport] = [];
        sportsObj[m.sport].push(m);
    });

    let bracketHTML = "";

    for (const [sportName, spMatches] of Object.entries(sportsObj)) {
        let isFormat3 = spMatches.length > 0 && spMatches.every(m => m.round === ROUND_NAMES.TIME_TRIAL);

        // ----------------------------------------------------
        // LOGIC HIỂN THỊ: THỂ THỨC 3 (TÍNH ĐIỂM THỜI GIAN THỰC)
        // ----------------------------------------------------
        if (isFormat3) {
            let sorted = spMatches.filter(m => m.is_completed).sort((a, b) => a.score1 - b.score1);
            let uncompleted = spMatches.filter(m => !m.is_completed);
            let displayList = [...sorted, ...uncompleted];
            
            let isAllDone = uncompleted.length === 0 && sorted.length > 0;
            let medalAlert = isAllDone 
                ? `<div class="alert alert-success fw-bold text-center mb-4">🏁 Tất cả đã hoàn thành thi đấu! Đã chốt huy chương chung cuộc.</div>` 
                : `<div class="alert alert-warning text-center mb-4">⏳ Cuộc thi đang diễn ra...</div>`;

            let trs = displayList.map((m, i) => {
                let rankHtml = m.is_completed ? (i + 1) : '-';
                if (isAllDone && i === 0) rankHtml = '🥇 Nhất';
                else if (isAllDone && i === 1) rankHtml = '🥈 Nhì';
                else if (isAllDone && i === 2) rankHtml = '🥉 Ba';

                return `
                <tr class="${isAllDone && i < 3 ? 'table-warning fw-bold' : ''}">
                    <td class="text-center align-middle">${rankHtml}</td>
                    <td class="text-start fw-bold align-middle">${m.p1_name} <span class="text-muted fw-normal d-block" style="font-size: 0.8rem">${m.p1_sub}</span></td>
                    <td class="text-primary fw-bold text-center align-middle" style="font-size: 1.3rem">
                        ${m.is_completed ? m.score1 : '<span class="text-muted fw-normal" style="font-size: 0.9rem">Chờ thi đấu</span>'}
                    </td>
                </tr>`;
            }).join("");

            bracketHTML += `
            <div class="sport-section bg-light mb-5 border">
                <h3 class="text-center text-success mb-4 fw-bold text-uppercase border-bottom border-success pb-2">${sportName}</h3>
                <div class="col-md-8 mx-auto">
                    <div class="p-4 bg-white border-top border-4 border-success rounded shadow-sm">
                        <h5 class="text-center fw-bold mb-3">BẢNG XẾP HẠNG THÀNH TÍCH</h5>
                        ${medalAlert}
                        <div class="table-responsive">
                            <table class="table table-hover table-bordered align-middle mb-0">
                                <thead class="table-dark text-center"><tr><th width="15%">Hạng</th><th class="text-start">Đoàn VĐV / VĐV</th><th width="25%">Thời gian (Giây)</th></tr></thead>
                                <tbody>${trs}</tbody>
                            </table>
                        </div>
                    </div>
                </div>
            </div>`;
            continue; // Bỏ qua phần render Bracket bên dưới nếu là Thể thức 3
        }

        // ----------------------------------------------------
        // LOGIC HIỂN THỊ: THỂ THỨC 1, 2, 4 (VẼ SƠ ĐỒ NHÁNH ĐẤU)
        // ----------------------------------------------------
        const sections = {};
        let hasGroups = false;
        let isFormat4Global = spMatches.some(m => m.round.includes("Nhánh") || m.round.includes("Vòng 1 -"));

        // Phân loại trận đấu vào các khu vực (Sections)
        if (isFormat4Global) {
            sections["STAGE1"] = [];
            sections["STAGE2"] = [];
            spMatches.forEach(m => {
                if (m.round.includes("Vòng 1")) sections["STAGE1"].push(m);
                else sections["STAGE2"].push(m);
            });
        } else {
            sections["FINALS"] = [];
            spMatches.forEach(m => {
                let matchGroup = m.round.match(/Bảng\s+([\p{L}0-9\s]+?)(?:\s*-|$)/iu);
                if (matchGroup) {
                    let g = matchGroup[1].trim().toUpperCase(); // Thêm .trim()
                    if(!sections[g]) sections[g] = [];
                    sections[g].push(m);
                    hasGroups = true;
                } else {
                    sections["FINALS"].push(m);
                }
            });
        }

        let isFormatTFT = spMatches.some(m => m.p2_name === "Lobby");
        // ----------------------------------------------------
        // LOGIC HIỂN THỊ: THỂ THỨC 5 (TFT - ĐẤU TRƯỜNG CHÂN LÝ)
        // ----------------------------------------------------
        if (isFormatTFT) {
            let tftHTML = "";
            let groups = { "Chung Kết": [] }; 
            
            spMatches.forEach(m => {
                if (m.round.includes("Chung Kết")) {
                    groups["Chung Kết"].push(m);
                } else {
                    let matchGroup = m.round.match(/Bảng\s+([\p{L}0-9\s]+?)(?:\s*-|$)/iu);
                    if (matchGroup) {
                        let gName = "Bảng " + matchGroup[1].trim().toUpperCase(); 
                        if (!groups[gName]) groups[gName] = [];
                        groups[gName].push(m);
                    }
                }
            });

            if (selectedSport && stageFilter.options.length <= 1) {
                stageFilter.innerHTML += `<option value="QUALIFIERS">⚔️ Giai đoạn 1: Vòng Loại</option>`;
                stageFilter.innerHTML += `<option value="FINALS" class="fw-bold text-danger">🏆 Giai đoạn 2: Vòng Chung Kết</option>`;
            }
            let pStage = stageFilter.value; // Đọc xem khán giả đang chọn xem cái gì

            const calculateTFTStandings = (matchesList, isFinals = false) => {
                let playerStats = {};
                matchesList.forEach(m => {
                    let pName = m.p1_name;
                    if (!playerStats[pName]) {
                        playerStats[pName] = { name: pName, sub: m.p1_sub, history: {}, totalPoints: 0, top1Count: 0, lastMatchRank: 99, isCheckmate: false, isChampion: false };
                    }
                    if (!m.is_completed) return;
                    
                    let rank = parseInt(m.score1);
                    let matchNum = parseInt(m.round.match(/Trận\s+(\d+)/i)?.[1] || 0);
                    playerStats[pName].history[matchNum] = { rank, points: TFT_POINTS[rank] || 0 };
                });

                let players = Object.values(playerStats);
                let championFound = false;

                // ÁP DỤNG CHECKMATE CHO CẢ VÒNG LOẠI LẪN CHUNG KẾT
                if (players.length > 0) {
                    for (let roundNum = 1; roundNum <= 5; roundNum++) {
                        if (championFound) break; 
                        players.forEach(p => {
                            if (p.history[roundNum]) {
                                let matchRank = p.history[roundNum].rank;
                                let matchPoints = p.history[roundNum].points;
                                if (matchRank === 1 && p.totalPoints >= 20) { p.isChampion = true; championFound = true; }
                                p.totalPoints += matchPoints;
                                if (matchRank === 1) p.top1Count += 1;
                                p.lastMatchRank = matchRank;
                            }
                        });
                    }
                }

                players.sort((a, b) => {
                    if (a.isChampion) return -1;
                    if (b.isChampion) return 1;
                    if (b.totalPoints !== a.totalPoints) return b.totalPoints - a.totalPoints; 
                    if (b.top1Count !== a.top1Count) return b.top1Count - a.top1Count;       
                    return a.lastMatchRank - b.lastMatchRank;                                
                });
                return players;
            };

            // 1. ÉP SẮP XẾP TÊN BẢNG (Chung Kết xuống cuối, Vòng bảng xếp A -> Z)
            let sortedGroupNames = Object.keys(groups).sort((a, b) => {
                if (a === "Chung Kết") return 1;
                if (b === "Chung Kết") return -1;
                return a.localeCompare(b); // Sắp xếp Bảng A, Bảng B, Bảng C...
            });

            // 2. VÒNG LẶP RENDER DỰA TRÊN DANH SÁCH ĐÃ SẮP XẾP
            for (const gName of sortedGroupNames) {
                const gMatches = groups[gName]; // Lấy dữ liệu trận đấu của bảng tương ứng

                if (gMatches.length === 0) continue;
                if (pStage === "QUALIFIERS" && gName === "Chung Kết") continue;
                if (pStage === "FINALS" && gName !== "Chung Kết") continue;

                let isFinals = gName === "Chung Kết";
                // BỔ SUNG: Kiểm tra xem bảng này đã có trận nào nhập điểm chưa
                let hasStarted = gMatches.some(m => m.is_completed); 
                
                let standings = calculateTFTStandings(gMatches, isFinals);
                
                let numMatches = 5; // CỐ ĐỊNH 5 TRẬN

                let matchCols = "";
                for(let i=1; i<=numMatches; i++) matchCols += `<th width="8%">T${i}</th>`;

                let trs = standings.map((p, index) => {
                    let historyHtml = "";
                    for(let i=1; i<=numMatches; i++) {
                        let r = p.history[i] ? p.history[i].rank : "-";
                        let badge = r === 1 ? 'bg-warning text-dark border border-dark' : (r <= 4 ? 'bg-info text-white' : 'bg-light text-muted');
                        historyHtml += `<td>${r !== "-" ? `<span class="badge ${badge} w-100">${r}</span>` : '-'}</td>`;
                    }

                    let rowClass = "", rankBadge = index + 1;
                    let checkmateIcon = p.totalPoints >= 20 && !p.isChampion ? '🔥 <span style="font-size: 0.7rem" class="text-danger">CHECKMATE</span>' : '';

                    if (p.isChampion) { 
                        rowClass = "table-warning fw-bold border-warning border-2"; 
                        rankBadge = isFinals ? "👑 Vô Địch" : "⭐ Nhất Bảng"; 
                    } 
                    else if (isFinals && index === 1 && standings.some(x => x.isChampion)) { rowClass = "table-secondary fw-bold"; rankBadge = "🥈 Á Quân"; } 
                    else if (isFinals && index === 2 && standings.some(x => x.isChampion)) { rowClass = "table-success fw-bold"; rankBadge = "🥉 Quý Quân"; } 
                    // CHỈNH SỬA Ở ĐÂY: Chỉ tô màu và gắn sao nếu bảng đã bắt đầu thi đấu
                    else if (!isFinals && index === 0 && hasStarted) { 
                        rowClass = "table-warning fw-bold"; 
                        rankBadge = "⭐ Nhất Bảng"; 
                    } 
                    else if (!isFinals && index === 1 && hasStarted) { 
                        rowClass = "table-success"; 
                        // checkmateIcon += '<br><span class="badge bg-success" style="font-size:0.65rem">Cơ hội vớt</span>';
                    }

                    return `<tr class="${rowClass} align-middle">
                        <td class="fw-bold">${rankBadge}</td>
                        <td class="text-start fw-bold">${p.name} <span class="text-muted d-block fw-normal" style="font-size: 0.75rem">${p.sub}</span></td>
                        ${historyHtml}
                        <td class="fw-bold text-success">${p.top1Count}</td>
                        <td class="fw-bold text-primary" style="font-size: 1.2rem">${p.totalPoints} <br>${checkmateIcon}</td>
                    </tr>`;
                }).join("");

                let headerColor = isFinals ? "bg-danger text-white" : "bg-dark text-white";
                tftHTML += `
                <div class="col-12 col-xl-6 mb-4">
                    <div class="border rounded shadow-sm bg-white overflow-hidden">
                        <div class="${headerColor} p-2 text-center fw-bold text-uppercase">${isFinals ? '🏆 CHUNG KẾT' : '⚔️ VÒNG LOẠI ' + gName} (Cán mốc 20Đ -> Checkmate)</div>
                        <div class="table-responsive">
                            <table class="table table-hover text-center mb-0" style="font-size: 0.9rem;">
                                <thead class="table-light"><tr><th width="10%">Hạng</th><th class="text-start">Cờ thủ</th>${matchCols}<th width="10%">Số Top 1</th><th width="15%">Tổng Điểm</th></tr></thead>
                                <tbody>${trs.length > 0 ? trs : '<tr><td colspan="10" class="text-muted">Chưa có dữ liệu thi đấu</td></tr>'}</tbody>
                            </table>
                        </div>
                    </div>
                </div>`;
            }

            bracketHTML += `<div class="sport-section bg-light mb-5 border"><h3 class="text-center text-primary mb-4 fw-bold text-uppercase border-bottom border-primary pb-2">♟️ ${sportName} ♟️</h3><div class="row justify-content-center">${tftHTML}</div></div>`;
            continue; 
        }

        // Tạo Option cho bộ lọc (Dropdown)
        if (selectedSport && stageFilter.options.length <= 1) {
            if (isFormat4Global) {
                stageFilter.innerHTML += `<option value="STAGE1">Giai đoạn 1: Nhánh Thắng - Thua</option>`;
                stageFilter.innerHTML += `<option value="STAGE2" class="fw-bold text-danger">Giai đoạn 2: Vòng Chung Kết</option>`;
            } else {
                const gNames = Object.keys(sections).filter(k => k !== "FINALS").sort();
                gNames.forEach(g => stageFilter.innerHTML += `<option value="${g}">Khu vực Bảng ${g}</option>`);
                if (sections["FINALS"] && sections["FINALS"].length > 0) {
                    stageFilter.innerHTML += `<option value="FINALS" class="fw-bold text-danger">Vòng Chung Kết Tổng</option>`;
                }
            }
        }

        let sectionsHTML = `<div class="row g-4 justify-content-center">`;
        let pStage = stageFilter.value; 

        // [HÀM HELPER NỘI BỘ] - Dựng HTML cho từng Khu Vực
        const buildSectionHTML = (matches, title, borderColor, sectionType) => {
            if(matches.length === 0) return "";

            let isFormat4 = (sectionType === 'STAGE1' || sectionType === 'STAGE2' || sectionType === 'F4_ALL');
            let groupStandingsHTML = "";
            let groupMatches = matches.filter(m => m.round.includes('Vòng Bảng'));
            
            // Xử lý tạo Bảng Xếp Hạng cho Thể thức Vòng Tròn (Thể thức 2)
            if (groupMatches.length > 0) {
                let stats = {};
                matches.forEach(m => {
                    // Thêm trường min_time mặc định là Infinity (vô cực)
                    if (m.p1_name && m.p1_name !== "Chờ XĐ") stats[m.p1_name] = { name: m.p1_name, played: 0, win: 0, loss: 0, pts: 0, diff: 0, min_time: Infinity };
                    if (m.p2_name && m.p2_name !== "Chờ XĐ" && !m.is_bye) stats[m.p2_name] = { name: m.p2_name, played: 0, win: 0, loss: 0, pts: 0, diff: 0, min_time: Infinity };
                });

                groupMatches.forEach(m => {
                    if (m.is_completed && !m.is_bye) {
                        let p1 = stats[m.p1_name], p2 = stats[m.p2_name];
                        if (p1 && p2) {
                            p1.played++; p2.played++;
                            p1.diff += (m.score1 - m.score2);
                            p2.diff += (m.score2 - m.score1);
                            
                            let p1_pts = 0, p2_pts = 0;
                            let isP1Win = false, isP2Win = false;

                            // Tính điểm theo hệ Set hoặc bóng đá
                            if (m.is_three_point_system) {
                                let diff = Math.abs(m.score1 - m.score2);
                                if (m.score1 > m.score2) { p1_pts = (diff >= 2) ? 3 : 2; p2_pts = (diff >= 2) ? 0 : 1; p1.win++; p2.loss++; isP1Win = true; } 
                                else { p2_pts = (diff >= 2) ? 3 : 2; p1_pts = (diff >= 2) ? 0 : 1; p2.win++; p1.loss++; isP2Win = true; }
                            } else {
                                if (m.score1 > m.score2) { p1_pts = 3; p1.win++; p2.loss++; isP1Win = true; }
                                else if (m.score1 < m.score2) { p2_pts = 3; p2.win++; p1.loss++; isP2Win = true; }
                                else { p1_pts = 1; p2_pts = 1; }
                            }
                            
                            p1.pts += p1_pts; p2.pts += p2_pts;

                            if (m.match_time1) p1.min_time = Math.min(p1.min_time, m.match_time1);
                            if (m.match_time2) p2.min_time = Math.min(p2.min_time, m.match_time2);
                        }
                    }
                });

                // Sắp xếp: Điểm -> Hiệu số -> Thời gian (Nhỏ xếp trên)
                let sortedStats = Object.values(stats).sort((a,b) => {
                    if (b.pts !== a.pts) return b.pts - a.pts;
                    if (b.diff !== a.diff) return b.diff - a.diff;
                    let timeA = a.min_time === Infinity ? 999999 : a.min_time;
                    let timeB = b.min_time === Infinity ? 999999 : b.min_time;
                    return timeA - timeB;
                });

                let hasTime = sortedStats.some(s => s.min_time !== Infinity);

                // --- BỔ SUNG LOGIC XÁC ĐỊNH HUY CHƯƠNG CHO LEAGUE (1 BẢNG DUY NHẤT) ---
                const isLeague = !spMatches.some(m => m.round.includes("Chung kết") || m.round.includes("Bán kết"));
                const isGroupFinished = groupMatches.length > 0 && groupMatches.every(m => m.is_completed || m.is_bye);

                let trs = sortedStats.map((s, i) => {
                    let rankText = i + 1;
                    let rowClass = "";
                    
                    // Nếu là League (không có bán kết/chung kết) và đã thi đấu xong toàn bộ bảng
                    if (isLeague && isGroupFinished) {
                        if (i === 0) { 
                            rankText = "🥇 1"; 
                            rowClass = "table-warning fw-bold border-warning border-start border-4"; 
                        }
                        else if (i === 1) { 
                            rankText = "🥈 2"; 
                            rowClass = "table-secondary fw-bold border-secondary border-start border-4"; 
                        }
                        else if (i === 2) { 
                            rankText = "🥉 3"; 
                            rowClass = "table-danger-subtle fw-bold border-danger border-start border-4"; 
                        }
                    } else if (i < 2) {
                        // Trạng thái đang thi đấu: Chỉ tô màu xanh cho Top 2 (vị trí đi tiếp)
                        rowClass = "table-success";
                    }

                    return `
                    <tr class="${rowClass}">
                        <td class="fw-bold align-middle">${rankText}</td>
                        <td class="text-start text-truncate align-middle" style="max-width: 130px;" title="${s.name}">${s.name}</td>
                        <td class="align-middle">${s.played}</td>
                        <td class="align-middle">${s.win}</td>
                        <td class="align-middle">${s.loss}</td>
                        <td class="align-middle">${s.diff > 0 ? '+'+s.diff : s.diff}</td>
                        ${hasTime ? `<td class="text-info fw-bold align-middle">${s.min_time === Infinity ? '-' : s.min_time + 's'}</td>` : ''}
                        <td class="fw-bold text-primary align-middle" style="font-size: 1.1rem">${s.pts}</td>
                    </tr>`;
                }).join("");

                groupStandingsHTML = `
                    <div class="mb-3 border border-secondary rounded overflow-hidden shadow-sm">
                        <div class="bg-dark text-white p-1 text-center fw-bold" style="font-size: 0.8rem">📊 BXH VÒNG TRÒN</div>
                        <div class="table-responsive">
                            <table class="table table-sm table-hover text-center mb-0" style="font-size: 0.8rem; white-space: nowrap;">
                                <thead class="table-light">
                                    <tr><th>#</th><th class="text-start">VĐV</th><th>Tr</th><th>T</th><th>B</th><th>HS</th>${hasTime ? '<th class="text-info">TG</th>' : ''}<th>Điểm</th></tr>
                                </thead>
                                <tbody>${trs}</tbody>
                            </table>
                        </div>
                    </div>
                `;
            }

            // Phân loại các trận vào từng cột Round (Cột 1, Cột 2...)
            const roundsMap = new Map();
            matches.sort((a,b) => a.id - b.id).forEach(m => {
                let rKey = m.round;
                if (isFormat4Global) {
                    if (rKey.includes('Vòng 1 - Trận')) rKey = '1. Vòng 1';
                    else if (rKey.includes('Vòng 1 (Nhánh thua)')) rKey = '2. Vòng 1 (Nhánh Thua)';
                    else if (rKey === ROUND_NAMES.SEMIFINAL_1) rKey = '3. Bán Kết 1';
                    else if (rKey === ROUND_NAMES.SEMIFINAL_2) rKey = '4. Bán Kết 2';
                    else if (rKey.includes(ROUND_NAMES.THIRD_PLACE)) rKey = '5. Tranh Hạng 3';
                    else if (rKey === ROUND_NAMES.FINAL) rKey = '6. Chung Kết';
                    else rKey = '99. ' + rKey;
                } else {
                    if(rKey.includes('Vòng Bảng')) rKey = '1. Vòng Bảng';
                    else if(rKey.includes('Vòng Loại')) rKey = '2. Vòng Loại';
                    else if(rKey.includes('Tứ kết Bảng')) rKey = '3. Tứ kết Bảng';
                    else if(rKey.includes('Bán kết Bảng')) rKey = '4. Bán kết Bảng';
                    else if(rKey.includes('Chung kết Bảng')) rKey = '5. Chung kết Bảng';
                    else if(rKey.includes(ROUND_NAMES.SEMIFINAL_TOTAL_1) || rKey.includes(ROUND_NAMES.SEMIFINAL_TOTAL_2) || rKey.includes(ROUND_NAMES.SEMIFINAL_1) || rKey.includes(ROUND_NAMES.SEMIFINAL_2)) rKey = '6. Bán Kết Tổng';                    else if(rKey.includes(ROUND_NAMES.THIRD_PLACE)) rKey = '7. Tranh hạng 3';
                    else if(rKey.includes(ROUND_NAMES.FINAL)) rKey = '8. Chung Kết'; 
                    else rKey = '99. ' + rKey;
                }
                
                if(!roundsMap.has(rKey)) roundsMap.set(rKey, []);
                roundsMap.get(rKey).push(m);
            });

            const sortedRounds = Array.from(roundsMap.keys()).sort();
            
            // Hàm vẽ Cột Nhánh đấu (Round Column)
            const renderRoundColumn = (rName) => {
                if (!roundsMap.has(rName)) return "";
                const matchesInRound = roundsMap.get(rName);
                
                let cards = matchesInRound.map(m => {
                    let statusCls = m.is_bye ? "bye-card" : "";
                    
                    let p1_pen = (m.score1 === m.score2 && m.is_completed && !m.is_bye && m.penalty1 !== null) ? ` <sup class="text-danger fw-bold">(${m.penalty1})</sup>` : "";
                    let p2_pen = (m.score1 === m.score2 && m.is_completed && !m.is_bye && m.penalty2 !== null) ? ` <sup class="text-danger fw-bold">(${m.penalty2})</sup>` : "";

                    let scoreTxt = m.is_bye ? "Miễn" : (m.is_completed ? m.score1 + p1_pen : '-');
                    let scoreTxt2 = m.is_bye ? "Miễn" : (m.is_completed ? m.score2 + p2_pen : '-');
                    
                    let p1Name = m.p1_name, p2Name = m.is_bye ? "--- MIỄN ĐẤU ---" : m.p2_name;
                    let p1Sub = m.p1_sub, p2Sub = m.is_bye ? "" : m.p2_sub;

                    if (isFormat4Global) {
                        if (p1Name === "Chờ XĐ") { p1Name = "Đang xác định"; p1Sub = "Chờ đối thủ"; }
                        if (p2Name === "Chờ XĐ" && !m.is_bye) { p2Name = "Đang xác định"; p2Sub = "Chờ đối thủ"; }
                    } else {
                        let numGroups = Object.keys(sections).filter(k => k !== "FINALS").length;
                        let groupNames = Object.keys(sections).filter(k => k !== "FINALS").sort();
                        
                        // Kiểm tra xem đây là Thể thức Vòng Tròn (có Vòng Bảng) hay Loại trực tiếp
                        let isFormat2 = spMatches.some(x => x.round.includes('Vòng Bảng'));
                        // Kiểm tra xem giải đấu có trận Bán Kết Tổng nào không
                        let hasSemis = spMatches.some(x => x.round === "Bán kết 1" || x.round.includes("Bán kết Tổng"));

                        // CHÌA KHÓA: Phải dùng dấu === để so sánh chính xác tuyệt đối, tránh nhầm với "Chung kết Bảng A"
                        let isBK1 = m.round === "Bán kết 1" || m.round === "Bán kết Tổng 1" || m.round === "Bán Kết Tổng 1";
                        let isBK2 = m.round === "Bán kết 2" || m.round === "Bán kết Tổng 2" || m.round === "Bán Kết Tổng 2";
                        let isFinal = m.round === "Chung kết" || m.round === "Chung kết Tổng" || m.round === "Chung Kết Tổng";
                        let isThird = m.round === "Tranh hạng 3";

                        // BỔ SUNG LOGIC: Nếu số lượng bảng không phải 2 hoặc 4 (ví dụ 3 bảng) -> Hiện Chờ Xác Định
                        let isOddGroups = numGroups > 0 && numGroups !== 2 && numGroups !== 4;
                        let sNameLower = sportName.toLowerCase();

                        // Logic thay tên hiển thị thân thiện thay vì "Chờ XĐ"
                        if (p1Name === "Chờ XĐ") {

                            if (sNameLower === "kéo co đồng đội nam - nữ" && (isBK1 || isBK2)) {
                                p1Name = "Chờ Xác Định";
                                p1Sub = "BTC bốc thăm";
                            }

                            else if ((isBK1 || isBK2) && isOddGroups) {
                                p1Name = "Chờ Xác Định";
                                p1Sub = "Đợi BTC xếp lịch";
                            } else if (isBK1) {
                                if (isFormat2) {
                                    let st = getGroupStandings(spMatches, groupNames[0] || 'A');
                                    if (st.isFinished && st.top1) { p1Name = st.top1.name; p1Sub = st.top1.sub || ""; }
                                    else { p1Name = `Nhất Bảng ${groupNames[0] || 'A'}`; p1Sub = ""; }
                                } else {
                                    p1Name = `Thắng Bảng ${groupNames[0] || 'A'}`; p1Sub = "";
                                }
                            } else if (isBK2) {
                                if (isFormat2) {
                                    let gName = numGroups === 4 ? (groupNames[2] || 'C') : (groupNames[1] || 'B');
                                    let st = getGroupStandings(spMatches, gName);
                                    if (st.isFinished && st.top1) { p1Name = st.top1.name; p1Sub = st.top1.sub || ""; }
                                    else { p1Name = `Nhất Bảng ${gName}`; p1Sub = ""; }
                                } else {
                                    p1Name = `Thắng Bảng ${groupNames[2] || 'C'}`; p1Sub = "";
                                }
                            } else if (isFinal) {
                                if (hasSemis) {
                                    p1Name = "Thắng Bán kết 1"; p1Sub = "";
                                } else {
                                    if (isFormat2) {
                                        let st = getGroupStandings(spMatches, groupNames[0] || 'A');
                                        if (st.isFinished && st.top1) { p1Name = st.top1.name; p1Sub = st.top1.sub || ""; }
                                        else { p1Name = `Nhất Bảng ${groupNames[0] || 'A'}`; p1Sub = ""; }
                                    } else {
                                        p1Name = `Thắng Bảng ${groupNames[0] || 'A'}`; p1Sub = "";
                                    }
                                }
                            } else if (isThird) {
                                if (hasSemis) {
                                    p1Name = "Thua Bán kết 1"; p1Sub = "";
                                } else {
                                    if (isFormat2) {
                                        let st = getGroupStandings(spMatches, groupNames[0] || 'A');
                                        if (st.isFinished && st.top2) { p1Name = st.top2.name; p1Sub = st.top2.sub || ""; }
                                        else { p1Name = `Nhì Bảng ${groupNames[0] || 'A'}`; p1Sub = ""; }
                                    } else {
                                        p1Name = `Nhì Bảng ${groupNames[0] || 'A'}`; p1Sub = "";
                                    }
                                }
                            } else { 
                                p1Name = "Đang chờ..."; p1Sub = "Từ trận trước"; 
                            }
                        }
                        
                        if (p2Name === "Chờ XĐ" && !m.is_bye) {

                            if (sNameLower === "kéo co đồng đội nam - nữ" && (isBK1 || isBK2)) {
                                p2Name = "Chờ Xác Định";
                                p2Sub = "BTC bốc thăm";
                            }
                            else if ((isBK1 || isBK2) && isOddGroups) {
                                p2Name = "Chờ Xác Định";
                                p2Sub = "Đợi BTC xếp lịch";
                            } else if (isBK1) {
                                if (isFormat2) {
                                    let gName = groupNames[1] || 'B';
                                    let st = getGroupStandings(spMatches, gName);
                                    let targetPlayer = numGroups === 4 ? st.top1 : st.top2;
                                    let fallbackName = numGroups === 4 ? `Nhất Bảng ${gName}` : `Nhì Bảng ${gName}`;
                                    if (st.isFinished && targetPlayer) { p2Name = targetPlayer.name; p2Sub = targetPlayer.sub || ""; }
                                    else { p2Name = fallbackName; p2Sub = ""; }
                                } else {
                                    p2Name = `Thắng Bảng ${groupNames[1] || 'B'}`; p2Sub = "";
                                }
                            } else if (isBK2) {
                                if (isFormat2) {
                                    let gName = numGroups === 4 ? (groupNames[3] || 'D') : (groupNames[0] || 'A');
                                    let st = getGroupStandings(spMatches, gName);
                                    let targetPlayer = numGroups === 4 ? st.top1 : st.top2;
                                    let fallbackName = numGroups === 4 ? `Nhất Bảng ${gName}` : `Nhì Bảng ${gName}`;
                                    if (st.isFinished && targetPlayer) { p2Name = targetPlayer.name; p2Sub = targetPlayer.sub || ""; }
                                    else { p2Name = fallbackName; p2Sub = ""; }
                                } else {
                                    p2Name = `Thắng Bảng ${groupNames[3] || 'D'}`; p2Sub = "";
                                }
                            } else if (isFinal) {
                                if (hasSemis) {
                                    p2Name = "Thắng Bán kết 2"; p2Sub = "";
                                } else {
                                    if (isFormat2) {
                                        let gName = groupNames[1] || 'B';
                                        let st = getGroupStandings(spMatches, gName);
                                        if (st.isFinished && st.top1) { p2Name = st.top1.name; p2Sub = st.top1.sub || ""; }
                                        else { p2Name = `Nhất Bảng ${gName}`; p2Sub = ""; }
                                    } else {
                                        p2Name = `Thắng Bảng ${groupNames[1] || 'B'}`; p2Sub = "";
                                    }
                                }
                            } else if (isThird) {
                                if (hasSemis) {
                                    p2Name = "Thua Bán kết 2"; p2Sub = "";
                                } else {
                                    if (isFormat2) {
                                        let gName = groupNames[1] || 'B';
                                        let st = getGroupStandings(spMatches, gName);
                                        if (st.isFinished && st.top2) { p2Name = st.top2.name; p2Sub = st.top2.sub || ""; }
                                        else { p2Name = `Nhì Bảng ${gName}`; p2Sub = ""; }
                                    } else {
                                        p2Name = `Nhì Bảng ${groupNames[1] || 'B'}`; p2Sub = "";
                                    }
                                }
                            } else { 
                                p2Name = "Đang chờ..."; p2Sub = "Từ trận trước"; 
                            }
                        }
                    }

                    // Đổi màu Nền người thắng
                    // Đổi màu Nền người thắng
                    let isP1Win = m.is_completed && (m.score1 > m.score2 || (m.score1 === m.score2 && m.penalty1 > m.penalty2));
                    let isP2Win = m.is_completed && (m.score2 > m.score1 || (m.score1 === m.score2 && m.penalty2 > m.penalty1));

                    let p1Bg = "px-2", p2Bg = "px-2";
                    
                    if (m.is_bye) {
                        p1Bg = "bg-success-subtle rounded px-2";
                    } else if (m.is_completed) {
                        if (m.round === "Chung kết" || m.round === "Chung kết Tổng") {
                            // Gắn Huy chương Vàng / Bạc
                            p1Bg = isP1Win ? "bg-warning rounded px-2 fw-bold" : "bg-light rounded px-2 text-muted border-start border-3 border-secondary";
                            p2Bg = isP2Win ? "bg-warning rounded px-2 fw-bold" : "bg-light rounded px-2 text-muted border-start border-3 border-secondary";
                            if (isP1Win) p1Name = "🥇 " + p1Name; else p1Name = "🥈 " + p1Name;
                            if (isP2Win) p2Name = "🥇 " + p2Name; else p2Name = "🥈 " + p2Name;
                        } else if (m.round === "Tranh hạng 3") {
                            // Gắn Huy chương Đồng
                            p1Bg = isP1Win ? "bg-danger-subtle border-start border-3 border-danger rounded px-2 fw-bold" : "px-2 text-muted";
                            p2Bg = isP2Win ? "bg-danger-subtle border-start border-3 border-danger rounded px-2 fw-bold" : "px-2 text-muted";
                            if (isP1Win) p1Name = "🥉 " + p1Name;
                            if (isP2Win) p2Name = "🥉 " + p2Name;
                        } else {
                            // Các trận đấu vòng trong giữ nguyên màu xanh mặc định
                            p1Bg = isP1Win ? "bg-success-subtle rounded px-2" : "px-2";
                            p2Bg = isP2Win ? "bg-success-subtle rounded px-2" : "px-2";
                        }
                    }

                    let dateBadge = m.match_date ? `<div class="text-center text-primary fw-bold bg-primary-subtle rounded mb-1 mx-auto px-2 py-1" style="font-size: 0.7rem; width: fit-content;">🕒 ${m.match_date}</div>` : "";

                    return `<div class="match-card ${statusCls}">
                        <div class="text-center fw-bold mb-1" style="font-size: 0.75rem; color: #dc3545">${m.round}</div>
                        ${dateBadge} <div class="player ${p1Bg} border-bottom pb-1 mb-1">
                            <div><strong>${p1Name}</strong><span class="text-muted d-block" style="font-size:0.7rem">${p1Sub}</span></div>
                            <div class="score">${scoreTxt}</div>
                        </div>
                        <div class="player border-0 ${p2Bg} pt-1">
                            <div><strong>${p2Name}</strong><span class="text-muted d-block" style="font-size:0.7rem">${p2Sub}</span></div>
                            <div class="score">${scoreTxt2}</div>
                        </div>
                    </div>`;
                }).join("");
                
                let layoutClass = rName.includes('Vòng Bảng') ? 'd-flex flex-wrap gap-2 justify-content-center' : '';
                return `<div class="round"><div class="text-center fw-bold mb-2 bg-light border rounded text-secondary py-1" style="font-size: 0.8rem">${rName.replace(/^(\d+[a-z]?\.\s)/, '')}</div><div class="${layoutClass}">${cards}</div></div>`;
            };

            let roundsHTML = "";

            // Lắp ráp Layout
            if (isFormat4) {
                let htmlPart1 = "", htmlPart2 = "";

                if (sectionType === 'STAGE1' || sectionType === 'F4_ALL') {
                    let part1Rounds = ['1. Vòng 1', '2. Vòng 1 (Nhánh Thua)'];
                    htmlPart1 = part1Rounds.map(renderRoundColumn).join("");
                    if (sectionType === 'STAGE1') roundsHTML = `<div class="bracket m-0 p-0" style="min-width: max-content;">${htmlPart1}</div>`;
                }

                if (sectionType === 'STAGE2' || sectionType === 'F4_ALL') {
                    let bk1 = renderRoundColumn('3. Bán Kết 1');
                    let bk2 = renderRoundColumn('4. Bán Kết 2');
                    let third = renderRoundColumn('5. Tranh Hạng 3');
                    let final = renderRoundColumn('6. Chung Kết');
                    
                    htmlPart2 = `
                        <div class="d-flex flex-column justify-content-center gap-4">
                            ${bk1}
                            ${bk2}
                        </div>
                        ${third}
                        ${final}
                    `;
                    if (sectionType === 'STAGE2') roundsHTML = `<div class="bracket m-0 p-0" style="min-width: max-content;">${htmlPart2}</div>`;
                }

                if (sectionType === 'F4_ALL') {
                    roundsHTML = `
                        <div class="mb-5">
                            <h6 class="text-primary fw-bold mb-3 border-bottom pb-2">📂 GIAI ĐOẠN 1: PHÂN NHÁNH THẮNG - THUA</h6>
                            <div class="bracket m-0 p-0" style="min-width: max-content;">${htmlPart1}</div>
                        </div>
                        <div class="mt-4 pt-4 border-top border-3 border-dark">
                            <h6 class="text-danger fw-bold mb-3 border-bottom pb-2">🏆 GIAI ĐOẠN 2: VÒNG CHUNG KẾT </h6>
                            <div class="bracket m-0 p-0" style="min-width: max-content;">${htmlPart2}</div>
                        </div>
                    `;
                }
            } else {
                sortedRounds.forEach(rName => {
                    roundsHTML += renderRoundColumn(rName);
                });
            }

            return `
            <div class="col-12 col-xl-auto mb-3">
                <div class="p-3 bg-white border-top border-4 ${borderColor} rounded shadow-sm">
                    <h5 class="text-center fw-bold mb-3 text-dark">${title}</h5>
                    ${groupStandingsHTML}
                    <div class="bracket-container">
                        <div class="${isFormat4 ? '' : 'bracket'} m-0 p-0" style="min-width: max-content;">
                            ${roundsHTML}
                        </div>
                    </div>
                </div>
            </div>`;
        };

        // Quyết định hiển thị khu vực nào tùy thuộc vào bộ lọc Stage
        if (isFormat4Global) {
            if (pStage === "ALL") {
                sectionsHTML += buildSectionHTML(spMatches, `SƠ ĐỒ NHÁNH ĐẤU`, 'border-dark', 'F4_ALL');
            } else if (pStage === "STAGE1") {
                sectionsHTML += buildSectionHTML(sections["STAGE1"], `📂 GIAI ĐOẠN 1: PHÂN NHÁNH THẮNG - THUA`, 'border-primary', 'STAGE1');
            } else if (pStage === "STAGE2") {
                sectionsHTML += buildSectionHTML(sections["STAGE2"], `🏆 GIAI ĐOẠN 2: VÒNG CHUNG KẾT`, 'border-danger', 'STAGE2');
            }
        } else {
            const groupNames = Object.keys(sections).filter(k => k !== "FINALS").sort();
            
            for (let g of groupNames) {
                if (pStage === "ALL" || pStage === g) {
                    sectionsHTML += buildSectionHTML(sections[g], `KHU VỰC BẢNG ${g}`, 'border-primary', 'GROUP');
                }
            }

            if (sections["FINALS"] && sections["FINALS"].length > 0) {
                if (pStage === "ALL" || pStage === "FINALS") {
                    let title = hasGroups ? `🏆 VÒNG CHUNG KẾT TỔNG` : `🏆 VÒNG CHUNG KẾT`;
                    sectionsHTML += buildSectionHTML(sections["FINALS"], title, 'border-danger', 'FINALS');
                }
            }
        }

        sectionsHTML += `</div>`;
        bracketHTML += `<div class="sport-section bg-light mb-5 border"><h3 class="text-center text-success mb-4 fw-bold text-uppercase border-bottom border-success pb-2">${sportName}</h3>${sectionsHTML}</div>`;
    }
    container.innerHTML = bracketHTML || "<div class='alert alert-secondary text-center mt-3'>Chưa có lịch thi đấu, hãy chờ Ban Tổ Chức thiết lập!</div>";
}

// ==========================================
// 2. RENDER BẢNG TỔNG HỢP KẾT QUẢ (STANDINGS)
// ==========================================
export function renderStandings() {
    const { standings: globalStandings, matches: allMatches, sportsList } = AppState.data;
    const selectedSport = document.getElementById('standings-sport-filter').value;
    const tbody = document.getElementById('standings-body');

    if (!selectedSport) {
        if(globalStandings.length === 0) {
            tbody.innerHTML = `<tr><td colspan="5" class="text-muted py-3">Bảng tổng sắp chưa có dữ liệu.</td></tr>`; return;
        }
        tbody.innerHTML = globalStandings.map(t => `<tr><td class="text-start fw-bold align-middle">${t.name}</td>
            <td class="align-middle">${t.gold}</td>
            <td class="align-middle">${t.silver}</td>
            <td class="align-middle">${t.bronze}</td>
            </tr>`).join("");
        return;
    }

    const sportInfo = sportsList.find(s => s.name === selectedSport);
    const isParent = sportInfo && sportInfo.children && sportInfo.children.length > 0;
    let map = {};

    const getMedalsOfSport = (spMatches) => {
        let res = { gold: null, silver: null, bronze: [], allDone: false };
        if (spMatches.length === 0) return res;

        const isFormat3 = spMatches.every(m => m.round === "Thi đấu tính điểm chung");
        const isFormatTFT = spMatches.some(m => m.p2_name === "Lobby"); 
        
        // BỔ SUNG: Nhận diện thể thức 1 Bảng (League) - Không có trận Chung kết
        const currentSportInfo = sportsList.find(s => spMatches.length > 0 && s.name === spMatches[0].sport);
        const isLeague = currentSportInfo && currentSportInfo.format_type === 2 && !spMatches.some(m => m.round.includes("Chung kết"));

        if (isFormat3) {
            res.allDone = spMatches.every(m => m.is_completed);
            if (res.allDone) {
                let sorted = [...spMatches].sort((a, b) => a.score1 - b.score1);
                if (sorted[0]) res.gold = { name: sorted[0].p1_name, sub: sorted[0].p1_sub };
                if (sorted[1]) res.silver = { name: sorted[1].p1_name, sub: sorted[1].p1_sub };
                if (sorted[2]) res.bronze.push({ name: sorted[2].p1_name, sub: sorted[2].p1_sub });
            }
        } else if (isFormatTFT) {
            // ==========================================
            // LOGIC LẤY HUY CHƯƠNG CHO TFT (CHECKMATE)
            // ==========================================
            const finals = spMatches.filter(m => m.round.includes("Chung Kết"));
            if (finals.length === 0) return res;

            let stats = {};
            finals.forEach(m => {
                if (!m.is_completed) return;
                let pName = m.p1_name;
                if (!stats[pName]) stats[pName] = { name: pName, sub: m.p1_sub, history: {}, pts: 0, top1: 0, lastRank: 99 };
                
                let rank = parseInt(m.score1);
                let matchNum = parseInt(m.round.match(/Trận\s+(\d+)/i)?.[1] || 0);
                stats[pName].history[matchNum] = { rank, pts: TFT_POINTS[rank] || 0 };
            });

            let players = Object.values(stats);
            let champion = null;

            for (let i = 1; i <= 5; i++) {
                if (champion) break;
                players.forEach(p => {
                    if (p.history[i]) {
                        let r = p.history[i].rank;
                        let pts = p.history[i].pts;
                        if (r === 1 && p.pts >= 20) {
                            p.isChampion = true;
                            champion = p;
                        }
                        p.pts += pts;
                        if (r === 1) p.top1 += 1;
                        p.lastRank = r;
                    }
                });
            }

            players.sort((a, b) => {
                if (a.isChampion) return -1;
                if (b.isChampion) return 1;
                if (b.pts !== a.pts) return b.pts - a.pts;
                if (b.top1 !== a.top1) return b.top1 - a.top1;
                return a.lastRank - b.lastRank;
            });

            let allFinalsDone = finals.length > 0 && finals.every(m => m.is_completed);
            res.allDone = champion !== null || allFinalsDone;

            if (res.allDone && players.length > 0) {
                res.gold = { name: players[0].name, sub: players[0].sub };
                if (players.length > 1) res.silver = { name: players[1].name, sub: players[1].sub };
                if (players.length > 2) res.bronze.push({ name: players[2].name, sub: players[2].sub });
            }
        } else if (isLeague) {
            // ==========================================
            // LOGIC MỚI: THỂ THỨC 1 BẢNG DUY NHẤT (LEAGUE)
            // ==========================================
            let validMatches = spMatches.filter(m => !m.is_bye);
            res.allDone = validMatches.every(m => m.is_completed) && validMatches.length > 0;

            if (res.allDone) {
                let stats = {};
                validMatches.forEach(m => {
                    if (m.p1_name && m.p1_name !== "Chờ XĐ") stats[m.p1_name] = { name: m.p1_name, sub: m.p1_sub, pts: 0, diff: 0 };
                    if (m.p2_name && m.p2_name !== "Chờ XĐ") stats[m.p2_name] = { name: m.p2_name, sub: m.p2_sub, pts: 0, diff: 0 };
                });

                validMatches.forEach(m => {
                    let p1 = stats[m.p1_name], p2 = stats[m.p2_name];
                    if (p1 && p2) {
                        p1.diff += (m.score1 - m.score2);
                        p2.diff += (m.score2 - m.score1);
                        
                        let p1_pts = 0, p2_pts = 0;
                        if (m.is_three_point_system) {
                            let diff = Math.abs(m.score1 - m.score2);
                            if (m.score1 > m.score2) {
                                p1_pts = (diff >= 2) ? 3 : 2;
                                p2_pts = (diff >= 2) ? 0 : 1;
                            } else {
                                p2_pts = (diff >= 2) ? 3 : 2;
                                p1_pts = (diff >= 2) ? 0 : 1;
                            }
                        } else {
                            if (m.score1 > m.score2) { p1_pts = 3; }
                            else if (m.score1 < m.score2) { p2_pts = 3; }
                            else { p1_pts = 1; p2_pts = 1; }
                        }
                        
                        p1.pts += p1_pts;
                        p2.pts += p2_pts;
                    }
                });

                // Sắp xếp y như Backend: Điểm -> Hiệu số
                let sortedStats = Object.values(stats).sort((a,b) => b.pts - a.pts || b.diff - a.diff);
                if (sortedStats[0]) res.gold = { name: sortedStats[0].name, sub: sortedStats[0].sub };
                if (sortedStats[1]) res.silver = { name: sortedStats[1].name, sub: sortedStats[1].sub };
                if (sortedStats[2]) res.bronze.push({ name: sortedStats[2].name, sub: sortedStats[2].sub });
            }
        } else {
            // ==========================================
            // LOGIC MẶC ĐỊNH (THỂ THỨC KHÁC, CÓ CHUNG KẾT)
            // ==========================================
            res.allDone = spMatches.every(m => m.is_completed || m.is_bye);
            const final = spMatches.find(m => (m.round === "Chung kết" || m.round === "Chung kết Tổng") && m.is_completed);
            const thirdMatch = spMatches.find(m => m.round === "Tranh hạng 3" && m.is_completed);
            
            const getWinnerInfo = (m, getWin) => {
                if (!m) return null;
                let isP1Win = m.score1 > m.score2 || (m.score1 === m.score2 && m.penalty1 > m.penalty2);
                let winData = isP1Win ? { name: m.p1_name, sub: m.p1_sub } : { name: m.p2_name, sub: m.p2_sub };
                let loseData = isP1Win ? { name: m.p2_name, sub: m.p2_sub } : { name: m.p1_name, sub: m.p1_sub };
                return getWin ? winData : loseData;
            };

            if (final) {
                res.gold = getWinnerInfo(final, true);
                res.silver = getWinnerInfo(final, false);
            }
            if (thirdMatch) {
                res.bronze.push(getWinnerInfo(thirdMatch, true));
            } else {
                const semis = spMatches.filter(m => m.round.includes("Bán kết") && !m.round.includes("Bảng") && m.is_completed);
                semis.forEach(bk => { res.bronze.push(getWinnerInfo(bk, false)); });
            }
        }
        return res;
    };

    const getDelegationName = (medalObj) => {
        if (!medalObj) return null;
        if (medalObj.sub === "Môn Tập Thể" || !medalObj.sub) return medalObj.name;
        return medalObj.sub; 
    };

    // --- LOGIC VẼ BẢNG: NẾU LÀ MÔN CHA ---
    if (isParent) {
        let allChildrenDone = true;

        sportInfo.children.forEach(cName => {
            const cMatches = allMatches.filter(m => m.sport === cName);
            
            // 1. TÌM HỆ SỐ CỦA MÔN CON TỪ DANH SÁCH MÔN THỂ THAO
            const cSportInfo = sportsList.find(s => s.name === cName);
            const ratio = cSportInfo && cSportInfo.ratio ? parseFloat(cSportInfo.ratio) : 1.0;

            if (cMatches.length === 0 || cMatches.some(m => !m.is_completed && !m.is_bye)) {
                allChildrenDone = false;
            }

            let medals = getMedalsOfSport(cMatches);
            
            let gDel = getDelegationName(medals.gold);
            let sDel = getDelegationName(medals.silver);
            
            // 2. NHÂN ĐIỂM VỚI HỆ SỐ TRƯỚC KHI CỘNG VÀO TỔNG ĐIỂM
            if (gDel && gDel !== "Chờ XĐ") {
                map[gDel] = map[gDel] || { name: gDel, sub: "", pts: 0, g: 0, s: 0, b: 0 };
                map[gDel].pts += (3 * ratio); 
                map[gDel].g += 1;
            }
            if (sDel && sDel !== "Chờ XĐ") {
                map[sDel] = map[sDel] || { name: sDel, sub: "", pts: 0, g: 0, s: 0, b: 0 };
                map[sDel].pts += (2 * ratio); 
                map[sDel].s += 1;
            }
            medals.bronze.forEach(b => {
                let bDel = getDelegationName(b);
                if (bDel && bDel !== "Chờ XĐ") {
                    map[bDel] = map[bDel] || { name: bDel, sub: "", pts: 0, g: 0, s: 0, b: 0 };
                    map[bDel].pts += (1 * ratio); 
                    map[bDel].b += 1;
                }
            });
        });

        // Xếp hạng: Xét tuần tự Điểm -> Vàng -> Bạc -> Đồng
        let arr = Object.values(map).sort((a,b) => b.pts - a.pts || b.g - a.g || b.s - a.s || b.b - a.b);
        
        let currentRank = 1;
        for (let i = 0; i < arr.length; i++) {
            if (i > 0) {
                let prev = arr[i - 1];
                let curr = arr[i];
                let isTie = (curr.pts === prev.pts && curr.g === prev.g && curr.s === prev.s && curr.b === prev.b);
                if (!isTie) {
                    currentRank++;
                }
            }
            arr[i].finalRank = currentRank; 
        }

        tbody.innerHTML = arr.length === 0 ? 
            `<tr><td colspan="5" class="text-muted py-3">⏳ Đang chờ kết quả từ các môn con (${sportInfo.children.join(', ')})...</td></tr>` : 
            arr.map((t) => {
                let rankStr = '<span class="text-secondary fw-normal">⏳ Đang thi đấu...</span>';
                
                if (allChildrenDone) {
                    if (t.finalRank === 1) rankStr = '🥇 Vàng';
                    else if (t.finalRank === 2) rankStr = '🥈 Bạc';
                    else if (t.finalRank === 3) rankStr = '🥉 Đồng';
                    else rankStr = '-';
                }
                
                return `<tr>
                    <td class="text-start fw-bold align-middle">${t.name}</td>
                    <td class="align-middle fw-bold text-warning" style="font-size: 1.1rem">${t.g}</td>
                    <td class="align-middle fw-bold text-secondary" style="font-size: 1.1rem">${t.s}</td>
                    <td class="align-middle fw-bold" style="color: #cd7f32; font-size: 1.1rem">${t.b}</td>
                    <td class="align-middle">
                        <span class="text-primary fw-bold d-block" style="font-size: 1.1rem">${t.pts} điểm</span>
                        <span class="text-danger fw-bold d-block mt-1" style="font-size: 0.85rem;">${rankStr}</span>
                    </td>
                </tr>`;
            }).join("");
        return;
    }

    // --- LOGIC MÔN BÌNH THƯỜNG / MÔN CON ---
    const spMatches = allMatches.filter(m => m.sport === selectedSport);
    let medals = getMedalsOfSport(spMatches);

    if (medals.gold && medals.gold.name !== "Chờ XĐ") map[medals.gold.name] = { ...medals.gold, gold: 1, silver: 0, bronze: 0 };
    if (medals.silver && medals.silver.name !== "Chờ XĐ") {
        map[medals.silver.name] = map[medals.silver.name] || { ...medals.silver, gold: 0, silver: 0, bronze: 0 };
        map[medals.silver.name].silver = 1;
    }
    medals.bronze.forEach(b => {
        if (b && b.name !== "Chờ XĐ") {
            map[b.name] = map[b.name] || { ...b, gold: 0, silver: 0, bronze: 0 };
            map[b.name].bronze = 1;
        }
    });

    let arr = Object.values(map).sort((a,b) => b.gold - a.gold || b.silver - a.silver || b.bronze - a.bronze);
    
    tbody.innerHTML = arr.length === 0 ? 
        `<tr><td colspan="5" class="text-muted py-3">⏳ Chưa có kết quả Huy chương (Chờ hoàn tất thi đấu)</td></tr>` : 
        arr.map(t => {
            let subHtml = t.sub ? `<span class="text-muted fw-normal d-block mt-1" style="font-size: 0.85rem; color: #6c757d;">(${t.sub})</span>` : '';
            return `<tr>
                <td class="text-start fw-bold align-middle">${t.name} ${subHtml}</td>
                <td class="align-middle">${t.gold}</td>
                <td class="align-middle">${t.silver}</td>
                <td class="align-middle">${t.bronze}</td>
            </tr>`;
        }).join("");
}


// ==========================================
// RENDER THÔNG TIN LIÊN HỆ (CONTACTS)
// ==========================================
const CONTACT_DATA = [
    { id: 1, name: "Nguyễn Thái Sơn", role: "Trưởng Ban Tổ Chức", phone: "+7 921 093 3691", telegram: "@thaisonitmo", category: "BTC", avatar: "👑" },
    { id: 2, name: "Hồ Minh Nhựt", role: "Phó Trưởng Ban Tổ Chức", phone: "+7 953 166 5559", telegram: "@hmnhut", category: "BTC", avatar: "👔" },
    { id: 3, name: "Nguyễn Thanh Hải", role: "Phó Trưởng Ban Tổ Chức", phone: "+7 996 783 4832", telegram: "@th13nang", category: "BTC", avatar: "👔" },
    
    { id: 4, name: "Bùi Đình Khải Nguyên", role: "Phụ trách môn TFT", phone: "+7 938 550 7921", telegram: "@I_Aldia2", category: "CHUYEN_MON", avatar: "🎮" },
    { id: 5, name: "Phạm Kim Khánh Toàn", role: "Phụ trách môn Bóng Đá Nữ", phone: "+7 966 849 6170", telegram: "@ParaDx14", category: "CHUYEN_MON", avatar: "⚽" },
    { id: 6, name: "Bùi Văn Hải", role: "Phụ trách môn Bóng Đá Nữ", phone: "+7 939 955 8623", telegram: "_____", category: "CHUYEN_MON", avatar: "⚽" },
    { id: 7, name: "Đoàn Trịnh Minh Trí", role: "Phụ trách môn Cầu Lông", phone: "+7 952 268 4961", telegram: "@doantrinhminhtri", category: "CHUYEN_MON", avatar: "🏸" },
    { id: 8, name: "Nguyễn Văn Được", role: "Phụ trách môn Bóng Chuyền", phone: "+7 981 126 7856", telegram: "@OK61202", category: "CHUYEN_MON", avatar: "🏐" },
    { id: 9, name: "Lương Thanh Nhứt", role: "Phụ trách môn Bóng Bàn", phone: "+7 991 847 6953", telegram: "@ltnhut2910", category: "CHUYEN_MON", avatar: "🏓" },
    { id: 10, name: "Nguyễn Xuân Mạnh", role: "Phụ trách môn Chạy Tiếp Sức", phone: "+7 981 187 6780", telegram: "@nguyenmanh1709", category: "CHUYEN_MON", avatar: "🏃" },
    { id: 11, name: "Nguyễn Hoàng Hiệp", role: "Phụ trách môn Kéo Co", phone: "+7 931 358 2389", telegram: "@alex_nguyen48", category: "CHUYEN_MON", avatar: "🪢" },
    { id: 12, name: "Lê Hoài Nam", role: "Phụ trách môn Kéo Co", phone: "+7 921 439 1259", telegram:"@thanthanh1213", category: "CHUYEN_MON", avatar: "🪢" },

    { id: 13, name: "Lê Quỳnh Anh", role: "Trưởng Ban Truyền Thông", phone: "+7 921 633 9957", telegram: "@limisin1", category: "TRUYEN_THONG", avatar: "📢" },
    { id: 14, name: "Bùi Đình Khải Nguyên", role: "Phó Trưởng Ban Truyền Thông", phone: "+7 938 550 7921", telegram: "@I_Aldia2", category: "TRUYEN_THONG", avatar: "📢" },

    { id: 15, name: "Bùi Đình Khải Nguyên", role: "Phụ trách Hậu Cần", phone: "+7 938 550 7921", telegram: "@I_Aldia2", category: "HAU_CAN", avatar: "📦" },
    { id: 16, name: "Nguyễn Thành Trung", role: "Phụ trách Hậu Cần", phone: "+7 904 554 4536", telegram: "@thntrn", category: "HAU_CAN", avatar: "📦" },
    { id: 17, name: "Trần Bảo Linh", role: "Phụ trách Gian Hàng", phone: "+7 950 018 0128", telegram: "@trabalina", category: "HAU_CAN", avatar: "🏪" },

    { id: 18, name: "Bùi Đức Anh", role: "Phụ trách Y Tế", phone: "+7 911 264 9321", telegram: "@oshw081", category: "Y_TE", avatar: "🏥" },
    { id: 19, name: "Lê Quỳnh Anh", role: "Phụ trách Y Tế", phone: "+7 921 633 9957", telegram: "@limisin1", category: "Y_TE", avatar: "🏥" },
    { id: 20, name: "Phạm Yến Nhi", role: "Phụ trách Y Tế", phone: "+7 996 611 9801", telegram: "@thichxanhduong", category: "Y_TE", avatar: "🏥" },
    { id: 21, name: "Bùi Đăng Quang Anh", role: "Phụ trách Y Tế", phone: "+7 911 789 9033", telegram: "@helios3107", category: "Y_TE", avatar: "🏥" },

    { id: 22, name: "Bùi Đình Khải Nguyên", role: "Phụ trách Website", phone: "+7 938 550 7921", telegram: "@I_Aldia2", category: "WEB", avatar: "🌐" },
];

export function renderContacts() {
    const filterVal = document.getElementById('contact-filter').value;
    const container = document.getElementById('contacts-container');
    if (!container) return;

    // Lọc dữ liệu theo dropdown
    const filtered = filterVal === "ALL" ? CONTACT_DATA : CONTACT_DATA.filter(c => c.category === filterVal);

    if (filtered.length === 0) {
        container.innerHTML = `<div class="col-12 text-center text-muted mt-4">Chưa có thông tin liên hệ cho bộ phận này.</div>`;
        return;
    }

    // Vẽ giao diện Card
    container.innerHTML = filtered.map(c => `
        <div class="col-md-6 col-lg-4">
            <div class="card shadow-sm h-100 border-0 border-start border-4 border-primary" style="background-color: #ffffff;">
                <div class="card-body d-flex align-items-center gap-3">
                    <div style="font-size: 2.5rem; line-height: 1;">${c.avatar}</div>
                    <div>
                        <h6 class="fw-bold mb-1 text-dark">${c.name}</h6>
                        <p class="text-danger small mb-2 fw-bold" style="font-size: 0.75rem;">${c.role}</p>
                        <div class="small text-secondary">
                            <span class="d-block mb-1"><i class="bi bi-telephone-fill text-success"></i> <a href="tel:${c.phone}" class="text-decoration-none text-secondary">${c.phone}</a></span>
                            <span class="d-block"><i class="bi bi-telegram text-info"></i> <a href="https://t.me/${c.telegram.replace('@', '')}" target="_blank" class="text-decoration-none text-secondary">${c.telegram}</a></span>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    `).join('');
}