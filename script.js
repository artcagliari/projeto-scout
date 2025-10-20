document.addEventListener('DOMContentLoaded', () => {

    let state = {
        players: [],
        court: {
            home: { 1: null, 2: null, 3: null, 4: null, 5: null, 6: null, 7: null },
            away: { 1: null, 2: null, 3: null, 4: null, 5: null, 6: null, 7: null }
        },
        actionsLog: [],
        selectedPlayerId: null,
        draggedPlayerId: null,
        currentAction: {}
    };

    const positionNames = { 
        1: 'Saque (Dir)',     // Canto traseiro direito - posição de saque
        2: 'Frente Dir',      // Canto frontal direito
        3: 'Central Frente',  // Centro da linha de ataque
        4: 'Frente Esq',      // Canto frontal esquerdo
        5: 'Fundo Esq',       // Canto traseiro esquerdo
        6: 'Central Fundo',   // Centro da linha de fundo
        7: 'Líbero'           // Posição do líbero
    };

    const DOMElements = {
        setupScreen: document.getElementById('setup-screen'),
        matchScreen: document.getElementById('match-screen'),
        playerListContainer: document.getElementById('player-list-container'),
        playerModal: document.getElementById('player-modal'),
        playerForm: document.getElementById('player-form'),
        startMatchBtn: document.getElementById('start-match-btn'),
        addPlayerBtn: document.getElementById('add-player-btn'),
        homeCourt: document.getElementById('home-court'),
        awayCourt: document.getElementById('away-court'),
        selectedPlayerInfo: document.getElementById('selected-player-info'),
        serveTypeContainer: document.getElementById('serve-type-container'),
        setTargetContainer: document.getElementById('set-target-container'),
        targetPlayersList: document.getElementById('target-players-list'),
        passServeTypeContainer: document.getElementById('pass-serve-type-container'),
        attackTypeContainer: document.getElementById('attack-type-container'),
        statsModal: document.getElementById('stats-modal'),
        statsContent: document.getElementById('stats-content'),
        viewStatsBtn: document.getElementById('view-stats-btn'),
        resetMatchBtn: document.getElementById('reset-match-btn'),
        backToSetupBtn: document.getElementById('back-to-setup-btn'),
        feedbackMessage: document.getElementById('feedback-message'),
        homeBenchPlayers: document.getElementById('home-bench-players'),
        awayBenchPlayers: document.getElementById('away-bench-players'),
        downloadReportBtn: document.getElementById('download-report-btn')
    };

    const saveData = () => localStorage.setItem('scoutVoleiState', JSON.stringify(state));
    const loadData = () => {
        const savedState = localStorage.getItem('scoutVoleiState');
        if (savedState) state = JSON.parse(savedState);
    };

    const renderPlayerList = () => {
        DOMElements.playerListContainer.innerHTML = '';
        state.players.forEach(p => {
            const item = document.createElement('div');
            item.className = 'player-list-item';
            item.innerHTML = `
                <span><strong>#${p.number}</strong> ${p.name} (${p.team === 'home' ? 'Casa' : 'Visitante'}) - ${p.position}</span>
                <button class="delete-btn" data-id="${p.id}">✖</button>
            `;
            DOMElements.playerListContainer.appendChild(item);
        });
    };

    const renderCourt = () => {
        ['home', 'away'].forEach(team => {
            const courtEl = DOMElements[`${team}Court`];
            courtEl.innerHTML = '';
            
            for (let i = 1; i <= 6; i++) {
                const positionDiv = document.createElement('div');
                positionDiv.className = 'position';
                positionDiv.dataset.team = team;
                positionDiv.dataset.pos = i;
                positionDiv.dataset.posName = positionNames[i];

                const playerId = state.court[team][i];
                if (playerId) {
                    const player = state.players.find(p => p.id === playerId);
                    if (player) {
                        const playerDiv = document.createElement('div');
                        playerDiv.className = 'player';
                        playerDiv.draggable = true;
                        if (player.position === 'Líbero') playerDiv.classList.add('libero');
                        if (player.id === state.selectedPlayerId) {
                            playerDiv.classList.add('selected');
                        }
                        playerDiv.dataset.playerId = player.id;
                        playerDiv.innerHTML = `<span>${player.number}</span><span class="player-position-label">${player.position.substring(0,3)}</span>`;
                        positionDiv.appendChild(playerDiv);
                    }
                }
                courtEl.appendChild(positionDiv);
            }
            
            const liberoDiv = document.createElement('div');
            liberoDiv.className = 'position libero-position';
            liberoDiv.style.gridColumn = '1 / -1';
            liberoDiv.style.gridRow = '3';
            liberoDiv.style.marginTop = '10px';
            liberoDiv.dataset.team = team;
            liberoDiv.dataset.pos = 7;
            liberoDiv.dataset.posName = positionNames[7];

            const liberoPlayerId = state.court[team][7];
            if (liberoPlayerId) {
                const player = state.players.find(p => p.id === liberoPlayerId);
                if (player) {
                    const playerDiv = document.createElement('div');
                    playerDiv.className = 'player';
                    playerDiv.draggable = true;
                    if (player.position === 'Líbero') playerDiv.classList.add('libero');
                    if (player.id === state.selectedPlayerId) {
                        playerDiv.classList.add('selected');
                    }
                    playerDiv.dataset.playerId = player.id;
                    playerDiv.innerHTML = `<span>${player.number}</span><span class="player-position-label">${player.position.substring(0,3)}</span>`;
                    liberoDiv.appendChild(playerDiv);
                }
            }
            courtEl.appendChild(liberoDiv);
        });
        
        renderBench();
    };

    const renderBench = () => {
        const courtPlayers = new Set();
        Object.values(state.court.home).forEach(id => id && courtPlayers.add(id));
        Object.values(state.court.away).forEach(id => id && courtPlayers.add(id));
        
        const benchPlayers = state.players.filter(p => !courtPlayers.has(p.id));
        const homeBenchPlayers = benchPlayers.filter(p => p.team === 'home');
        const awayBenchPlayers = benchPlayers.filter(p => p.team === 'away');

        DOMElements.homeBenchPlayers.innerHTML = '';
        homeBenchPlayers.forEach(player => {
            const benchDiv = document.createElement('div');
            benchDiv.className = 'bench-player-draggable';
            benchDiv.draggable = true;
            benchDiv.dataset.playerId = player.id;
            benchDiv.innerHTML = `
                <span class="player-number">#${player.number}</span>
                <span><strong>${player.name}</strong><br><small>${player.position}</small></span>
            `;
            DOMElements.homeBenchPlayers.appendChild(benchDiv);
        });

        DOMElements.awayBenchPlayers.innerHTML = '';
        awayBenchPlayers.forEach(player => {
            const benchDiv = document.createElement('div');
            benchDiv.className = 'bench-player-draggable';
            benchDiv.draggable = true;
            benchDiv.dataset.playerId = player.id;
            benchDiv.innerHTML = `
                <span class="player-number">#${player.number}</span>
                <span><strong>${player.name}</strong><br><small>${player.position}</small></span>
            `;
            DOMElements.awayBenchPlayers.appendChild(benchDiv);
        });
    };
    
    const renderStats = () => {
        const statsByPlayer = {};
        state.actionsLog.forEach(action => {
            const p = state.players.find(p => p.id === action.playerId);
            if (!p) return;
            if (!statsByPlayer[p.id]) {
                statsByPlayer[p.id] = { 
                    name: p.name, 
                    number: p.number, 
                    position: p.position, 
                    team: p.team,
                    actions: {} 
                };
            }
            const playerStats = statsByPlayer[p.id];
            if (!playerStats.actions[action.action]) {
                playerStats.actions[action.action] = { total: 0, A: 0, B: 0, C: 0, D: 0, targets: {}, serveTypes: {}, attackTypes: {} };
            }
            playerStats.actions[action.action].total++;
            playerStats.actions[action.action][action.quality]++;
            
            if (action.action === 'Levantamento' && action.setTarget) {
                const targetPlayer = state.players.find(p => p.id === action.setTarget);
                if (targetPlayer) {
                    const targetKey = `#${targetPlayer.number} ${targetPlayer.name}`;
                    if (!playerStats.actions[action.action].targets[targetKey]) {
                        playerStats.actions[action.action].targets[targetKey] = 0;
                    }
                    playerStats.actions[action.action].targets[targetKey]++;
                }
            }
            
            if (action.action === 'Passe' && action.passServeType) {
                if (!playerStats.actions[action.action].serveTypes[action.passServeType]) {
                    playerStats.actions[action.action].serveTypes[action.passServeType] = { total: 0, A: 0, B: 0, C: 0, D: 0 };
                }
                playerStats.actions[action.action].serveTypes[action.passServeType].total++;
                playerStats.actions[action.action].serveTypes[action.passServeType][action.quality]++;
            }
            
            if (action.action === 'Ataque' && action.attackType) {
                if (!playerStats.actions[action.action].attackTypes[action.attackType]) {
                    playerStats.actions[action.action].attackTypes[action.attackType] = { total: 0, A: 0, B: 0, C: 0, D: 0 };
                }
                playerStats.actions[action.action].attackTypes[action.attackType].total++;
                playerStats.actions[action.action].attackTypes[action.attackType][action.quality]++;
            }
        });

        const homePlayers = {};
        const awayPlayers = {};
        
        for (const playerId in statsByPlayer) {
            const player = statsByPlayer[playerId];
            if (player.team === 'home') {
                homePlayers[playerId] = player;
            } else {
                awayPlayers[playerId] = player;
            }
        }
        const courtPlayers = new Set();
        Object.values(state.court.home).forEach(id => id && courtPlayers.add(id));
        Object.values(state.court.away).forEach(id => id && courtPlayers.add(id));
        
        const benchPlayers = state.players.filter(p => !courtPlayers.has(p.id));

        let html = '<div class="stats-section">';
        
        if (Object.keys(homePlayers).length > 0 || Object.keys(awayPlayers).length > 0) {
            html += '<h3>📊 Estatísticas dos Jogadores em Quadra</h3>';
            html += '<div class="team-stats">';
            
            if (Object.keys(homePlayers).length > 0) {
                html += '<div>';
                html += '<h4 style="color: var(--primary-color); margin-bottom: 15px;">🏠 Time da Casa</h4>';
                for (const playerId in homePlayers) {
                    const p = homePlayers[playerId];
                    html += renderPlayerStats(p);
                }
                html += '</div>';
            }
            
            if (Object.keys(awayPlayers).length > 0) {
                html += '<div>';
                html += '<h4 style="color: var(--secondary-color); margin-bottom: 15px;">✈️ Time Visitante</h4>';
                for (const playerId in awayPlayers) {
                    const p = awayPlayers[playerId];
                    html += renderPlayerStats(p);
                }
                html += '</div>';
            }
            
            html += '</div>';
        }
        
        const homeBenchPlayers = benchPlayers.filter(p => p.team === 'home');
        const awayBenchPlayers = benchPlayers.filter(p => p.team === 'away');
        
        if (homeBenchPlayers.length > 0 || awayBenchPlayers.length > 0) {
            html += '<div class="bench-section">';
            html += '<h3>🪑 Banco de Reservas</h3>';
            html += '<div class="team-stats">';
            
            if (homeBenchPlayers.length > 0) {
                html += '<div>';
                html += '<h4 style="color: var(--primary-color); margin-bottom: 15px;">🏠 Time da Casa</h4>';
                html += '<div class="bench-players">';
                homeBenchPlayers.forEach(player => {
                    html += `<div class="bench-player">
                        <span class="player-number">#${player.number}</span>
                        <span><strong>${player.name}</strong> - ${player.position}</span>
                    </div>`;
                });
                html += '</div>';
                html += '</div>';
            }
            
            if (awayBenchPlayers.length > 0) {
                html += '<div>';
                html += '<h4 style="color: var(--secondary-color); margin-bottom: 15px;">✈️ Time Visitante</h4>';
                html += '<div class="bench-players">';
                awayBenchPlayers.forEach(player => {
                    html += `<div class="bench-player">
                        <span class="player-number">#${player.number}</span>
                        <span><strong>${player.name}</strong> - ${player.position}</span>
                    </div>`;
                });
                html += '</div>';
                html += '</div>';
            }
            
            html += '</div>';
            html += '</div>';
        }
        
        html += '</div>';
        
        DOMElements.statsContent.innerHTML = html || '<p>Nenhuma ação registrada.</p>';
    };

    const renderPlayerStats = (player) => {
        let html = `<div style="margin-bottom: 15px; padding: 12px; border-radius: 8px; background: white; border: 1px solid var(--border-color);">`;
        html += `<h4 style="margin-bottom: 8px; color: var(--dark-text);">#${player.number} ${player.name} - ${player.position}</h4>`;
        
        if (Object.keys(player.actions).length === 0) {
            html += '<small style="color: #64748b;">Nenhuma ação registrada</small>';
        } else {
            for (const actionName in player.actions) {
                const data = player.actions[actionName];
                const effectiveness = data.total > 0 ? (((data.A * 4 + data.B * 3 + data.C * 2 + data.D * 1) / (data.total * 4)) * 100).toFixed(1) : 0;
                html += `<div style="margin-bottom: 8px; font-size: 0.9em;">
                    <strong>${actionName}:</strong> ${data.total} ações (${effectiveness}%)<br>
                    <small style="color: #64748b;">A: ${data.A}, B: ${data.B}, C: ${data.C}, D: ${data.D}</small>`;
                
                if (actionName === 'Levantamento' && data.targets && Object.keys(data.targets).length > 0) {
                    html += `<br><small style="color: #059669; font-weight: 600;">Para: `;
                    const targetEntries = Object.entries(data.targets);
                    html += targetEntries.map(([target, count]) => `${target} (${count})`).join(', ');
                    html += `</small>`;
                }
                
                if (actionName === 'Passe' && data.serveTypes && Object.keys(data.serveTypes).length > 0) {
                    html += `<br><div style="margin-top: 8px;">`;
                    for (const [serveType, serveData] of Object.entries(data.serveTypes)) {
                        const serveEffectiveness = serveData.total > 0 ? (((serveData.A * 4 + serveData.B * 3 + serveData.C * 2 + serveData.D * 1) / (serveData.total * 4)) * 100).toFixed(1) : 0;
                        html += `<small style="color: #7c3aed; font-weight: 600; display: block; margin-bottom: 4px;">
                            ${serveType}: ${serveData.total} passes (${serveEffectiveness}%) - A:${serveData.A} B:${serveData.B} C:${serveData.C} D:${serveData.D}
                        </small>`;
                    }
                    html += `</div>`;
                }
                
                if (actionName === 'Ataque' && data.attackTypes && Object.keys(data.attackTypes).length > 0) {
                    html += `<br><div style="margin-top: 8px;">`;
                    for (const [attackType, attackData] of Object.entries(data.attackTypes)) {
                        const attackEffectiveness = attackData.total > 0 ? (((attackData.A * 4 + attackData.B * 3 + attackData.C * 2 + attackData.D * 1) / (attackData.total * 4)) * 100).toFixed(1) : 0;
                        html += `<small style="color: #dc2626; font-weight: 600; display: block; margin-bottom: 4px;">
                            ${attackType}: ${attackData.total} ataques (${attackEffectiveness}%) - A:${attackData.A} B:${attackData.B} C:${attackData.C} D:${attackData.D}
                        </small>`;
                    }
                    html += `</div>`;
                }
                
                html += `</div>`;
            }
        }
        html += `</div>`;
        return html;
    };

    const renderTargetPlayers = () => {
        DOMElements.targetPlayersList.innerHTML = '';
        const selectedPlayer = state.players.find(p => p.id === state.selectedPlayerId);
        if (!selectedPlayer) return;
        
        const sameTeamPlayers = state.players.filter(p => p.id !== state.selectedPlayerId && p.team === selectedPlayer.team);
        
        if (sameTeamPlayers.length === 0) {
            DOMElements.targetPlayersList.innerHTML = '<p style="font-style: italic; color: #666; grid-column: 1 / -1;">Nenhum outro jogador no time.</p>';
            return;
        }
        
        sameTeamPlayers.forEach(player => {
            const btn = document.createElement('button');
            btn.className = 'target-player-btn';
            btn.dataset.targetId = player.id;
            btn.innerHTML = `
                <span class="player-number">#${player.number}</span>
                <span class="player-name">${player.name}</span>
                <span class="player-position">${player.position}</span>
            `;
            DOMElements.targetPlayersList.appendChild(btn);
        });
    };

    const showFeedback = (message) => {
        DOMElements.feedbackMessage.textContent = message;
        DOMElements.feedbackMessage.classList.add('show');
        setTimeout(() => DOMElements.feedbackMessage.classList.remove('show'), 2000);
    };

    const resetCurrentAction = () => {
        document.querySelectorAll('.player.selected').forEach(p => p.classList.remove('selected'));
        document.querySelectorAll('.action-btn.selected, .eval-btn.selected, .serve-type-btn.selected, .target-player-btn.selected, .pass-serve-type-btn.selected, .attack-type-btn.selected').forEach(b => b.classList.remove('selected'));
        
        state.selectedPlayerId = null;
        state.currentAction = {};
        
        DOMElements.serveTypeContainer.classList.add('hidden');
        DOMElements.setTargetContainer.classList.add('hidden');
        DOMElements.passServeTypeContainer.classList.add('hidden');
        DOMElements.attackTypeContainer.classList.add('hidden');
        
        DOMElements.selectedPlayerInfo.textContent = 'Nenhum';
        renderCourt();
    };

    const logAction = () => {
        const { action, quality, serveType, setTarget, passServeType, attackType } = state.currentAction;
        
        if (!state.selectedPlayerId || !action || !quality) {
            return;
        }
        if (action === 'Saque' && !serveType) {
            showFeedback('Selecione um tipo de saque.');
            return;
        }
        if (action === 'Passe' && !passServeType) {
            showFeedback('Selecione o tipo de saque recebido.');
            return;
        }
        if (action === 'Levantamento' && !setTarget) {
            showFeedback('Selecione um jogador alvo para o levantamento.');
            return;
        }
        if (action === 'Ataque' && !attackType) {
            showFeedback('Selecione o tipo de ataque (Paralela ou Diagonal).');
            return;
        }
        
        state.actionsLog.push({ 
            playerId: state.selectedPlayerId, 
            action, 
            quality, 
            serveType: action === 'Saque' ? serveType : null,
            setTarget: action === 'Levantamento' ? setTarget : null,
            passServeType: action === 'Passe' ? passServeType : null,
            attackType: action === 'Ataque' ? attackType : null
        });
        saveData();

        const player = state.players.find(p => p.id === state.selectedPlayerId);
        let feedbackText = `${action} (${quality}) - #${player.number}`;
        
        if (action === 'Saque') feedbackText += ` (${serveType})`;
        if (action === 'Passe') feedbackText += ` (recebido de ${passServeType})`;
        if (action === 'Levantamento') {
             const targetPlayer = state.players.find(p => p.id === setTarget);
             feedbackText += ` para #${targetPlayer.number}`;
        }
        if (action === 'Ataque') feedbackText += ` (${attackType})`;
        
        showFeedback(feedbackText);
        resetCurrentAction();
    };


    const movePlayer = (playerId, toTeam, toPos) => {
        let fromTeam, fromPos;
        ['home', 'away'].forEach(team => {
            for (let i = 1; i <= 7; i++) {
                if (state.court[team][i] === playerId) {
                    fromTeam = team;
                    fromPos = i;
                    break;
                }
            }
        });

        const swappedPlayerId = state.court[toTeam][toPos];

        state.court[toTeam][toPos] = playerId;
        if(fromTeam && fromPos) {
            state.court[fromTeam][fromPos] = swappedPlayerId;
        }
        
        saveData();
        renderCourt();
    };

    
    // Event listeners serão configurados no final da função

    const generateReport = () => {
        const statsByPlayer = {};
        state.actionsLog.forEach(action => {
            const p = state.players.find(p => p.id === action.playerId);
            if (!p) return;
            if (!statsByPlayer[p.id]) {
                statsByPlayer[p.id] = { 
                    name: p.name, 
                    number: p.number, 
                    position: p.position, 
                    team: p.team,
                    actions: {} 
                };
            }
            const playerStats = statsByPlayer[p.id];
            if (!playerStats.actions[action.action]) {
                playerStats.actions[action.action] = { total: 0, A: 0, B: 0, C: 0, D: 0, targets: {}, serveTypes: {}, attackTypes: {} };
            }
            playerStats.actions[action.action].total++;
            playerStats.actions[action.action][action.quality]++;
            
            if (action.action === 'Levantamento' && action.setTarget) {
                const targetPlayer = state.players.find(p => p.id === action.setTarget);
                if (targetPlayer) {
                    const targetKey = `#${targetPlayer.number} ${targetPlayer.name}`;
                    if (!playerStats.actions[action.action].targets[targetKey]) {
                        playerStats.actions[action.action].targets[targetKey] = 0;
                    }
                    playerStats.actions[action.action].targets[targetKey]++;
                }
            }
            
            if (action.action === 'Passe' && action.passServeType) {
                if (!playerStats.actions[action.action].serveTypes[action.passServeType]) {
                    playerStats.actions[action.action].serveTypes[action.passServeType] = { total: 0, A: 0, B: 0, C: 0, D: 0 };
                }
                playerStats.actions[action.action].serveTypes[action.passServeType].total++;
                playerStats.actions[action.action].serveTypes[action.passServeType][action.quality]++;
            }
            
            if (action.action === 'Ataque' && action.attackType) {
                if (!playerStats.actions[action.action].attackTypes[action.attackType]) {
                    playerStats.actions[action.action].attackTypes[action.attackType] = { total: 0, A: 0, B: 0, C: 0, D: 0 };
                }
                playerStats.actions[action.action].attackTypes[action.attackType].total++;
                playerStats.actions[action.action].attackTypes[action.attackType][action.quality]++;
            }
        });

        const homePlayers = {};
        const awayPlayers = {};
        
        for (const playerId in statsByPlayer) {
            const player = statsByPlayer[playerId];
            if (player.team === 'home') {
                homePlayers[playerId] = player;
            } else {
                awayPlayers[playerId] = player;
            }
        }

        const courtPlayers = new Set();
        Object.values(state.court.home).forEach(id => id && courtPlayers.add(id));
        Object.values(state.court.away).forEach(id => id && courtPlayers.add(id));
        
        const benchPlayers = state.players.filter(p => !courtPlayers.has(p.id));
        const homeBenchPlayers = benchPlayers.filter(p => p.team === 'home');
        const awayBenchPlayers = benchPlayers.filter(p => p.team === 'away');

        let report = '';
        report += '='.repeat(60) + '\n';
        report += '           RELATÓRIO DE ESTATÍSTICAS - VOLEIBOL\n';
        report += '='.repeat(60) + '\n\n';
        report += `Data do Relatório: ${new Date().toLocaleDateString('pt-BR')}\n`;
        report += `Hora: ${new Date().toLocaleTimeString('pt-BR')}\n\n`;

        if (Object.keys(homePlayers).length > 0 || Object.keys(awayPlayers).length > 0) {
            report += 'JOGADORES EM QUADRA\n';
            report += '-'.repeat(40) + '\n\n';
            
            if (Object.keys(homePlayers).length > 0) {
                report += '🏠 TIME DA CASA\n';
                report += '='.repeat(20) + '\n';
                for (const playerId in homePlayers) {
                    const p = homePlayers[playerId];
                    report += generatePlayerReportText(p);
                }
                report += '\n';
            }
            
            if (Object.keys(awayPlayers).length > 0) {
                report += '✈️ TIME VISITANTE\n';
                report += '='.repeat(20) + '\n';
                for (const playerId in awayPlayers) {
                    const p = awayPlayers[playerId];
                    report += generatePlayerReportText(p);
                }
                report += '\n';
            }
        }
        
        if (homeBenchPlayers.length > 0 || awayBenchPlayers.length > 0) {
            report += 'BANCO DE RESERVAS\n';
            report += '-'.repeat(40) + '\n\n';
            
            if (homeBenchPlayers.length > 0) {
                report += '🏠 TIME DA CASA\n';
                report += '='.repeat(20) + '\n';
                homeBenchPlayers.forEach(player => {
                    report += `#${player.number} ${player.name} - ${player.position}\n`;
                });
                report += '\n';
            }
            
            if (awayBenchPlayers.length > 0) {
                report += '✈️ TIME VISITANTE\n';
                report += '='.repeat(20) + '\n';
                awayBenchPlayers.forEach(player => {
                    report += `#${player.number} ${player.name} - ${player.position}\n`;
                });
                report += '\n';
            }
        }

        report += 'RESUMO GERAL\n';
        report += '-'.repeat(40) + '\n';
        report += `Total de Ações Registradas: ${state.actionsLog.length}\n`;
        report += `Jogadores em Quadra: ${Object.keys(homePlayers).length + Object.keys(awayPlayers).length}\n`;
        report += `Jogadores no Banco: ${benchPlayers.length}\n\n`;
        
        report += '='.repeat(60) + '\n';
        report += 'Relatório gerado pelo Scout de Vôlei Avançado\n';
        report += '='.repeat(60) + '\n';

        return report;
    };

    const generatePlayerReportText = (player) => {
        let text = `#${player.number} ${player.name} - ${player.position}\n`;
        text += '-'.repeat(30) + '\n';
        
        if (Object.keys(player.actions).length === 0) {
            text += 'Nenhuma ação registrada\n\n';
        } else {
            for (const actionName in player.actions) {
                const data = player.actions[actionName];
                const effectiveness = data.total > 0 ? (((data.A * 4 + data.B * 3 + data.C * 2 + data.D * 1) / (data.total * 4)) * 100).toFixed(1) : 0;
                text += `${actionName}: ${data.total} ações (${effectiveness}% efetividade)\n`;
                text += `  A: ${data.A}, B: ${data.B}, C: ${data.C}, D: ${data.D}\n`;
                
                if (actionName === 'Levantamento' && data.targets && Object.keys(data.targets).length > 0) {
                    text += `  Para: `;
                    const targetEntries = Object.entries(data.targets);
                    text += targetEntries.map(([target, count]) => `${target} (${count})`).join(', ');
                    text += '\n';
                }
                
                if (actionName === 'Passe' && data.serveTypes && Object.keys(data.serveTypes).length > 0) {
                    for (const [serveType, serveData] of Object.entries(data.serveTypes)) {
                        const serveEffectiveness = serveData.total > 0 ? (((serveData.A * 4 + serveData.B * 3 + serveData.C * 2 + serveData.D * 1) / (serveData.total * 4)) * 100).toFixed(1) : 0;
                        text += `  ${serveType}: ${serveData.total} passes (${serveEffectiveness}%) - A:${serveData.A} B:${serveData.B} C:${serveData.C} D:${serveData.D}\n`;
                    }
                }
                
                if (actionName === 'Ataque' && data.attackTypes && Object.keys(data.attackTypes).length > 0) {
                    for (const [attackType, attackData] of Object.entries(data.attackTypes)) {
                        const attackEffectiveness = attackData.total > 0 ? (((attackData.A * 4 + attackData.B * 3 + attackData.C * 2 + attackData.D * 1) / (attackData.total * 4)) * 100).toFixed(1) : 0;
                        text += `  ${attackType}: ${attackData.total} ataques (${attackEffectiveness}%) - A:${attackData.A} B:${attackData.B} C:${attackData.C} D:${attackData.D}\n`;
                    }
                }
                text += '\n';
            }
        }
        return text;
    };

    const downloadReport = () => {
        const report = generateReport();
        const blob = new Blob([report], { type: 'text/plain;charset=utf-8' });
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = `relatorio-volei-${new Date().toISOString().split('T')[0]}.txt`;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        URL.revokeObjectURL(url);
        showFeedback('Relatório baixado com sucesso!');
    };
    
    // Configuração de todos os event listeners
    const setupEventListeners = () => {
        // Botão adicionar jogador
        DOMElements.addPlayerBtn.addEventListener('click', () => DOMElements.playerModal.classList.add('active'));
        
        // Formulário de jogador
        DOMElements.playerForm.addEventListener('submit', (e) => {
            e.preventDefault();
            const newPlayer = {
                id: Date.now(),
                name: e.target.elements['player-name'].value,
                number: e.target.elements['player-number'].value,
                team: e.target.elements['player-team'].value,
                position: e.target.elements['player-position'].value,
            };
            state.players.push(newPlayer);
            e.target.reset();
            saveData();
            renderPlayerList();
            DOMElements.playerModal.classList.remove('active');
        });

        // Lista de jogadores (deletar)
        DOMElements.playerListContainer.addEventListener('click', (e) => {
            if (e.target.matches('.delete-btn')) {
                const idToDelete = parseInt(e.target.dataset.id);
                state.players = state.players.filter(p => p.id !== idToDelete);
                saveData();
                renderPlayerList();
            }
        });

        // Botão iniciar partida
        DOMElements.startMatchBtn.addEventListener('click', () => {
            DOMElements.setupScreen.classList.remove('active');
            DOMElements.matchScreen.classList.add('active');
            renderCourt();
            showFeedback('Partida iniciada!');
        });

        // Botão voltar para configuração
        DOMElements.backToSetupBtn.addEventListener('click', () => {
            DOMElements.matchScreen.classList.remove('active');
            DOMElements.setupScreen.classList.add('active');
        });

        // Clique na quadra
        document.querySelector('.court-container').addEventListener('click', (e) => {
            const playerDiv = e.target.closest('.player');
            const positionDiv = e.target.closest('.position');

            if (playerDiv) {
                const playerId = parseInt(playerDiv.dataset.playerId);
                if (state.selectedPlayerId === playerId) {
                    resetCurrentAction();
                } else {
                    state.selectedPlayerId = playerId;
                    const player = state.players.find(p => p.id === playerId);
                    if (player) {
                        DOMElements.selectedPlayerInfo.textContent = `#${player.number} ${player.name}`;
                    }
                    
                    // Keep action selected if it exists
                    if(state.currentAction.action === 'Levantamento') renderTargetPlayers();
                }
                renderCourt();
            }
        });
        
        // Drag and drop
        const courtContainer = document.querySelector('.court-container');
        const benchDisplay = document.querySelector('.bench-display');
        
        courtContainer.addEventListener('dragstart', (e) => {
            const playerDiv = e.target.closest('.player');
            if (playerDiv) {
                state.draggedPlayerId = parseInt(playerDiv.dataset.playerId);
                e.dataTransfer.effectAllowed = 'move';
                playerDiv.classList.add('dragging');
            }
        });
        
        benchDisplay.addEventListener('dragstart', (e) => {
            const benchDiv = e.target.closest('.bench-player-draggable');
            if (benchDiv) {
                state.draggedPlayerId = parseInt(benchDiv.dataset.playerId);
                e.dataTransfer.effectAllowed = 'move';
                benchDiv.classList.add('dragging');
            }
        });
        
        document.addEventListener('dragend', (e) => {
            document.querySelectorAll('.dragging').forEach(el => el.classList.remove('dragging'));
            state.draggedPlayerId = null;
        });
        
        courtContainer.addEventListener('dragover', (e) => {
            e.preventDefault();
            const positionDiv = e.target.closest('.position');
            if (positionDiv) {
                document.querySelectorAll('.position.over').forEach(p => p.classList.remove('over'));
                positionDiv.classList.add('over');
            }
        });
        
        courtContainer.addEventListener('dragleave', (e) => e.target.closest('.position')?.classList.remove('over'));
        
        courtContainer.addEventListener('drop', (e) => {
            e.preventDefault();
            const positionDiv = e.target.closest('.position');
            if (positionDiv && state.draggedPlayerId) {
                positionDiv.classList.remove('over');
                const toTeam = positionDiv.dataset.team;
                const toPos = parseInt(positionDiv.dataset.pos);
                movePlayer(state.draggedPlayerId, toTeam, toPos);
            }
        });

        // Botões de ação e avaliação
        document.querySelectorAll('.action-btn, .eval-btn, .serve-type-btn, .pass-serve-type-btn, .attack-type-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                const target = e.currentTarget;
                
                if (target.matches('.action-btn')) {
                    document.querySelectorAll('.action-btn').forEach(b => b.classList.remove('selected'));
                    target.classList.add('selected');
                    state.currentAction.action = target.dataset.action;
                    
                    DOMElements.serveTypeContainer.classList.toggle('hidden', state.currentAction.action !== 'Saque');
                    DOMElements.passServeTypeContainer.classList.toggle('hidden', state.currentAction.action !== 'Passe');
                    DOMElements.attackTypeContainer.classList.toggle('hidden', state.currentAction.action !== 'Ataque');

                    if (state.currentAction.action === 'Levantamento') {
                        DOMElements.setTargetContainer.classList.remove('hidden');
                        renderTargetPlayers();
                    } else {
                        DOMElements.setTargetContainer.classList.add('hidden');
                    }
                }
                if (target.matches('.serve-type-btn')) {
                    state.currentAction.serveType = target.dataset.serveType;
                }
                if (target.matches('.pass-serve-type-btn')) {
                    state.currentAction.passServeType = target.dataset.passServeType;
                }
                if (target.matches('.attack-type-btn')) {
                    state.currentAction.attackType = target.dataset.attackType;
                }
                if (target.matches('.eval-btn')) {
                    state.currentAction.quality = target.dataset.quality;
                    logAction();
                }
            });
        });
        
        // Lista de jogadores alvo
        DOMElements.targetPlayersList.addEventListener('click', (e) => {
            const target = e.target.closest('.target-player-btn');
            if (target) {
                document.querySelectorAll('.target-player-btn').forEach(b => b.classList.remove('selected'));
                target.classList.add('selected');
                state.currentAction.setTarget = parseInt(target.dataset.targetId);
            }
        });
        
        // Botão ver estatísticas
        DOMElements.viewStatsBtn.addEventListener('click', () => { 
            renderStats(); 
            DOMElements.statsModal.classList.add('active'); 
        });
        
        // Botão download relatório
        DOMElements.downloadReportBtn.addEventListener('click', downloadReport);
        
        // Event listeners para fechar modais
        const setupModalClose = () => {
            DOMElements.playerModal.classList.remove('active');
        };
        
        const statsModalClose = () => {
            DOMElements.statsModal.classList.remove('active');
        };
        
        // Botões de fechar específicos
        document.querySelector('#player-modal .close-btn').addEventListener('click', setupModalClose);
        document.querySelector('#stats-modal .close-btn').addEventListener('click', statsModalClose);
        
        // Fechar modal clicando fora dele
        DOMElements.playerModal.addEventListener('click', (e) => {
            if (e.target === DOMElements.playerModal) {
                setupModalClose();
            }
        });
        
        DOMElements.statsModal.addEventListener('click', (e) => {
            if (e.target === DOMElements.statsModal) {
                statsModalClose();
            }
        });
        
        // Fechar modal com tecla ESC
        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape') {
                if (DOMElements.playerModal.classList.contains('active')) {
                    setupModalClose();
                } else if (DOMElements.statsModal.classList.contains('active')) {
                    statsModalClose();
                }
            }
        });
        
        // Botão resetar partida
        DOMElements.resetMatchBtn.addEventListener('click', () => {
            if (confirm('Tem certeza? Todas as ações da partida serão apagadas.')) {
                state.actionsLog = [];
                saveData();
                showFeedback('Histórico da partida limpo.');
            }
        });
    };

    const init = () => {
        loadData();
        renderPlayerList();
        renderCourt();
        setupEventListeners();
    };

    init();
});