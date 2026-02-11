const express = require('express');
const sqlite3 = require('sqlite3').verbose();
const bodyParser = require('body-parser');
const cors = require('cors');
const app = express();
const port = 3000;

app.use(cors());
app.use(bodyParser.json());
app.use(express.static('public'));

// SQLite database
const db = new sqlite3.Database('./database.db', (err)=>{
    if(err) return console.error(err.message);
    console.log('Connected to SQLite database');
});

// Create tables
db.serialize(()=>{
    db.run(`CREATE TABLE IF NOT EXISTS stations(
        id TEXT PRIMARY KEY,
        type TEXT,
        status TEXT,
        currentGame TEXT,
        timer INTEGER,
        cost REAL
    )`);

    db.run(`CREATE TABLE IF NOT EXISTS games(
        name TEXT PRIMARY KEY,
        img TEXT
    )`);

    db.run(`CREATE TABLE IF NOT EXISTS sessions(
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        stationId TEXT,
        type TEXT,
        game TEXT,
        startTime TEXT,
        endTime TEXT,
        duration INTEGER,
        cost REAL
    )`);
});

// Routes

// Get all stations
app.get('/stations', (req,res)=>{
    db.all(`SELECT * FROM stations`, [], (err, rows)=>{
        if(err) return res.status(500).json({error: err.message});
        res.json(rows);
    });
});

// Add or update a station
app.post('/stations', (req,res)=>{
    const {id,type,status,currentGame,timer,cost} = req.body;
    db.run(`INSERT INTO stations(id,type,status,currentGame,timer,cost)
            VALUES(?,?,?,?,?,?)
            ON CONFLICT(id) DO UPDATE SET status=excluded.status,currentGame=excluded.currentGame,timer=excluded.timer,cost=excluded.cost`,
            [id,type,status,currentGame,timer,cost], function(err){
        if(err) return res.status(500).json({error: err.message});
        res.json({success:true});
    });
});

// Get all games
app.get('/games', (req,res)=>{
    db.all(`SELECT * FROM games`, [], (err, rows)=>{
        if(err) return res.status(500).json({error: err.message});
        res.json(rows);
    });
});

// Add a new game
app.post('/games', (req,res)=>{
    const {name,img} = req.body;
    db.run(`INSERT INTO games(name,img) VALUES(?,?)`,
        [name,img], function(err){
            if(err) return res.status(500).json({error: err.message});
            res.json({success:true});
        });
});

// Save session
app.post('/sessions', (req,res)=>{
    const {stationId,type,game,startTime,endTime,duration,cost} = req.body;
    db.run(`INSERT INTO sessions(stationId,type,game,startTime,endTime,duration,cost)
            VALUES(?,?,?,?,?,?,?)`,
            [stationId,type,game,startTime,endTime,duration,cost], function(err){
        if(err) return res.status(500).json({error: err.message});
        res.json({success:true});
    });
});

// Get all session history
app.get('/sessions', (req,res)=>{
    db.all(`SELECT * FROM sessions ORDER BY startTime DESC`, [], (err, rows)=>{
        if(err) return res.status(500).json({error: err.message});
        res.json(rows);
    });
});

app.listen(port, ()=>{
    console.log(`Server running at http://localhost:${port}`);
});
