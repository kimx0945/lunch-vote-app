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
            const response = await fetch(SHEET_URL);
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
            // POST request to Vercel Serverless Function
            const res = await fetch('/api/vote', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ menu: selectedMenu })
            });

            if (res.ok) {
                voteBtn.textContent = '투표 완료!';
                // Fetch latest data to reflect the new vote immediately
                await loadVotesFromSheet();
            } else {
                throw new Error('Server error');
            }
        } catch (error) {
            console.error('Voting failed:', error);
            voteBtn.textContent = '투표 실패 (새로고침 요망)';
            alert('투표 중 문제가 발생했습니다. 관리자에게 문의하거나 Vercel 환경 변수가 올바른지 확인하세요.');
        }
    });

    // Load initial data and set refresh interval
    loadVotesFromSheet();
    setInterval(loadVotesFromSheet, 5000); // Sync every 5 seconds
});
