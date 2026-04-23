document.addEventListener('DOMContentLoaded', () => {
    const menuItems = document.querySelectorAll('.menu-item');
    const voteBtn = document.getElementById('vote-btn');
    const SHEET_URL = 'https://docs.google.com/spreadsheets/d/1jID4wRx1tRAV_MwKJXYUKVGmKVhhtmRHL2HKOC44-K0/export?format=csv';
    let selectedMenu = null;

    // Initial state with 0 votes
    let votes = {
        bibimbap: 0,
        donkatsu: 0,
        gukbap: 0,
        salad: 0
    };

    const updateResults = () => {
        const totalVotes = Object.values(votes).reduce((a, b) => a + b, 0);
        
        for (const [menu, count] of Object.entries(votes)) {
            const percentage = totalVotes === 0 ? 0 : Math.round((count / totalVotes) * 100);
            const bar = document.getElementById(`bar-${menu}`);
            const pctText = document.getElementById(`pct-${menu}`);
            
            if (bar) bar.style.width = `${percentage}%`;
            if (pctText) pctText.textContent = `${percentage}% (${count}표)`;
        }
    };

    const loadVotesFromSheet = async () => {
        try {
            // Add timestamp to bypass browser caching (Best Practice for direct CSV fetching)
            const response = await fetch(`${SHEET_URL}&t=${new Date().getTime()}`);
            const csvText = await response.text();
            const lines = csvText.split('\n');
            const dataRows = lines.slice(1); // Skip header

            // Reset votes
            let newVotes = {
                bibimbap: 0,
                donkatsu: 0,
                gukbap: 0,
                salad: 0
            };

            const menuMap = {
                '비빔밥': 'bibimbap',
                '돈까스': 'donkatsu',
                '국밥': 'gukbap',
                '샐러드': 'salad'
            };

            dataRows.forEach(row => {
                if (!row.trim()) return;
                const columns = row.split(',');
                const menuName = columns[1] ? columns[1].trim() : null;
                const internalKey = menuMap[menuName];
                if (internalKey) {
                    newVotes[internalKey]++;
                }
            });

            votes = newVotes;
            updateResults();
        } catch (error) {
            console.error('Error loading sheet data:', error);
        }
    };

    // Selection logic
    menuItems.forEach(item => {
        item.addEventListener('click', () => {
            menuItems.forEach(i => i.classList.remove('selected'));
            
            if (selectedMenu === item.dataset.menu) {
                selectedMenu = null;
                voteBtn.disabled = true;
            } else {
                item.classList.add('selected');
                selectedMenu = item.dataset.menu;
                voteBtn.disabled = false;
            }
        });
    });

    // Voting logic
    voteBtn.addEventListener('click', async () => {
        if (!selectedMenu) return;

        // UI Feedback
        voteBtn.textContent = '투표 처리 중...';
        voteBtn.disabled = true;
        menuItems.forEach(item => {
            item.style.pointerEvents = 'none';
            if (item.dataset.menu !== selectedMenu) {
                item.style.opacity = '0.5';
            }
        });

        // Celebration effect
        const selectedItem = document.querySelector(`.menu-item[data-menu="${selectedMenu}"]`);
        selectedItem.style.transform = 'scale(1.1)';
        setTimeout(() => {
            selectedItem.style.transform = 'scale(1)';
        }, 200);

        try {
            // POST request to Google Apps Script Web App
            const APPS_SCRIPT_URL = 'https://script.google.com/macros/s/AKfycbxBbydqiHgQ01q137GoGO05HA-kUQn5Fto94OCAn-K6S9TVH51J4sBlsxnWhC-9Y-Bp_w/exec';
            const res = await fetch(APPS_SCRIPT_URL, {
                method: 'POST',
                // Use text/plain to avoid strict CORS preflight issues with Apps Script
                headers: { 'Content-Type': 'text/plain' },
                body: JSON.stringify({ menu: selectedMenu })
            });

            const result = await res.json();

            if (result.success) {
                voteBtn.textContent = '투표 완료!';
                // Fetch latest data to reflect the new vote immediately
                await loadVotesFromSheet();
                
                // 투표 완료 후 2초 뒤에 UI 초기화 (재투표 가능하게 변경)
                setTimeout(() => {
                    selectedMenu = null;
                    menuItems.forEach(item => {
                        item.style.pointerEvents = 'auto'; // 클릭 다시 활성화
                        item.style.opacity = '1'; // 투명도 복구
                        item.classList.remove('selected'); // 선택 테두리 해제
                    });
                    voteBtn.textContent = '투표하기';
                    voteBtn.disabled = true;
                }, 2000);
            } else {
                throw new Error('Server error: ' + result.message);
            }
        } catch (error) {
            console.error('Voting failed:', error);
            voteBtn.textContent = '투표 실패 (새로고침 요망)';
            alert('투표 중 문제가 발생했습니다. 관리자에게 문의하거나 Apps Script 설정을 확인하세요.');
        }
    });

    // Load initial data and set refresh interval
    loadVotesFromSheet();
    setInterval(loadVotesFromSheet, 5000); // Sync every 5 seconds
});
