// Tính toán bảng xếp hạng của một bảng đấu (dùng để xác định tự động đội vào Bán kết)
export function getGroupStandings(sportMatches, groupName) {
    let matches = sportMatches.filter(m => m.round.match(new RegExp(`Bảng\\s+${groupName}`, 'i')) && m.round.includes('Vòng Bảng'));
    if(matches.length === 0) return { isFinished: false, top1: null, top2: null };

    let stats = {};
    let isFinished = true; 
    
    matches.forEach(m => {
        if(!m.is_completed && !m.is_bye) isFinished = false; 
        if (m.p1_name && m.p1_name !== "Chờ XĐ") stats[m.p1_name] = { name: m.p1_name, sub: m.p1_sub, played: 0, win: 0, loss: 0, pts: 0, diff: 0, min_time: Infinity };
        if (m.p2_name && m.p2_name !== "Chờ XĐ" && !m.is_bye) stats[m.p2_name] = { name: m.p2_name, sub: m.p2_sub, played: 0, win: 0, loss: 0, pts: 0, diff: 0, min_time: Infinity };
    });

    matches.forEach(m => {
        if (m.is_completed && !m.is_bye) {
            let p1 = stats[m.p1_name], p2 = stats[m.p2_name];
            if (p1 && p2) {
                p1.diff += (m.score1 - m.score2); p2.diff += (m.score2 - m.score1);
                
                let isP1Win = false, isP2Win = false;

                // Áp dụng tính năng Hệ Set nếu được chọn
                if (m.is_three_point_system) {
                    let diff = Math.abs(m.score1 - m.score2);
                    if (m.score1 > m.score2) { p1.pts += (diff >= 2) ? 3 : 2; p2.pts += (diff >= 2) ? 0 : 1; isP1Win = true; } 
                    else { p2.pts += (diff >= 2) ? 3 : 2; p1.pts += (diff >= 2) ? 0 : 1; isP2Win = true; }
                } else {
                    if (m.score1 > m.score2) { p1.pts += 3; isP1Win = true; }
                    else if (m.score1 < m.score2) { p2.pts += 3; isP2Win = true; }
                    else { p1.pts += 1; p2.pts += 1; }
                }

                // Ghi nhận thời gian phá hòa cho đội thắng
                if (m.match_time1) p1.min_time = Math.min(p1.min_time, m.match_time1);
                if (m.match_time2) p2.min_time = Math.min(p2.min_time, m.match_time2);
            }
        }
    });

    // Sắp xếp tương tự như ở PublicView
    let sorted = Object.values(stats).sort((a,b) => {
        if (b.pts !== a.pts) return b.pts - a.pts;
        if (b.diff !== a.diff) return b.diff - a.diff;
        let timeA = a.min_time === Infinity ? 999999 : a.min_time;
        let timeB = b.min_time === Infinity ? 999999 : b.min_time;
        return timeA - timeB;
    });

    return { isFinished: isFinished, top1: sorted[0] || null, top2: sorted[1] || null };
}