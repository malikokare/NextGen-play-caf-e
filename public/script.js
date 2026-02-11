let stations = [];
let games = [];
const ratePerHour = 50;

const stationsContainer = document.getElementById('stationsContainer');
const addGameBtn = document.getElementById('addGameBtn');
const newGameName = document.getElementById('newGameName');
const newGameImg = document.getElementById('newGameImg');

// Fetch stations from server
async function fetchStations(){
    const res = await fetch('/stations');
    stations = await res.json();
    renderStations();
}

// Fetch games from server
async function fetchGames(){
    const res = await fetch('/games');
    games = await res.json();
}

// Add new game
addGameBtn.addEventListener('click', async ()=>{
    const name = newGameName.value;
    const img = newGameImg.value;
    if(!name || !img) return alert("Enter name and image URL");
    await fetch('/games',{method:'POST', headers:{'Content-Type':'application/json'}, body:JSON.stringify({name,img})});
    newGameName.value=''; newGameImg.value='';
    await fetchGames();
    renderStations();
});

// Start session
function startSession(station){
    station.status='active';
    station.startTime = Date.now();
    station.interval = setInterval(()=>{
        const now = Date.now();
        const diff = (now - station.startTime)/1000; // seconds
        station.timer = Math.floor(diff);
        station.cost = (station.timer/3600)*ratePerHour;
        renderStations();
    },1000);
    updateStation(station);
}

// Stop session
function stopSession(station){
    clearInterval(station.interval);
    station.status='idle';
    station.endTime = Date.now();
    station.duration = station.timer;
    station.cost = (station.timer/3600)*ratePerHour;
    saveSession(station);
    station.timer=0; station.cost=0;
    updateStation(station);
}

// Update station in backend
async function updateStation(station){
    await fetch('/stations',{
        method:'POST',
        headers:{'Content-Type':'application/json'},
        body: JSON.stringify({
            id: station.id,
            type: station.type,
            status: station.status,
            currentGame: station.currentGame || '',
            timer: station.timer,
            cost: station.cost
        })
    });
}

// Save session history
async function saveSession(station){
    await fetch('/sessions',{
        method:'POST',
        headers:{'Content-Type':'application/json'},
        body: JSON.stringify({
            stationId: station.id,
            type: station.type,
            game: station.currentGame || '',
            startTime: new Date(station.startTime).toISOString(),
            endTime: new Date(station.endTime).toISOString(),
            duration: station.duration,
            cost: station.cost
        })
    });
}

// Render stations
function renderStations(){
    stationsContainer.innerHTML='';
    stations.forEach(station=>{
        const card = document.createElement('div');
        card.classList.add('station-card');
        if(station.status==='active') card.classList.add('active');

        let imgHtml='';
        if(station.type==='PS'){
            const gameObj = games.find(g=>g.name===station.currentGame);
            if(gameObj) imgHtml=`<img src="${gameObj.img}" alt="${station.currentGame}">`;
        }

        card.innerHTML=`
            <strong>${station.id}</strong><br>
            Type: ${station.type}<br>
            Status: ${station.status}<br>
            ${station.type==='PS'? `Game: ${station.currentGame}<br>${imgHtml}` : ''}
            Timer: <span>${formatTime(station.timer)}</span><br>
            Cost: <span>${station.cost.toFixed(2)}</span> Ksh<br>
            <button>${station.status==='idle' ? 'Start' : 'Stop'}</button>
            ${station.type==='PS'? `<select class="gameSelect">${games.map(g=>`<option ${g.name===station.currentGame?'selected':''}>${g.name}</option>`).join('')}</select>` : ''}
        `;

        // Start/Stop button
        const btn = card.querySelector('button');
        btn.addEventListener('click', ()=>{
            if(station.status==='idle') startSession(station);
            else stopSession(station);
        });

        // Change game for PS
        if(station.type==='PS'){
            const select = card.querySelector('.gameSelect');
            select.addEventListener('change', ()=>{
                station.currentGame = select.value;
                updateStation(station);
                renderStations();
            });
        }

        stationsContainer.appendChild(card);
    });
}

function formatTime(seconds){
    const h=Math.floor(seconds/3600);
    const m=Math.floor((seconds%3600)/60);
    const s=Math.floor(seconds%60);
    return `${h.toString().padStart(2,'0')}:${m.toString().padStart(2,'0')}:${s.toString().padStart(2,'0')}`;
}

// Initialize
async function init(){
    await fetchGames();
    await fetchStations();
}
init();
