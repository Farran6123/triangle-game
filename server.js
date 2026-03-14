
const express=require("express");
const http=require("http");
const {Server}=require("socket.io");

const app=express();
const server=http.createServer(app);
const io=new Server(server);

app.use(express.static("public"));

let rooms={};

const connections=[
[0,1],[0,2],[1,3],[2,3],
[3,4],[4,5],[5,6],
[5,7],
[4,8],
[6,9],[6,10],
[9,11],[10,11]
];

io.on("connection",(socket)=>{

socket.on("joinRoom",({roomCode,name})=>{

socket.join(roomCode);

if(!rooms[roomCode]){
rooms[roomCode]={
players:[],
pieces:{red:[0,1,2],blue:[9,10,11]},
turn:"red"
};
}

const room=rooms[roomCode];

if(room.players.length===0){

room.players.push({
id:socket.id,
color:"red",
name:name || "Player 1",
wins:0
});

socket.emit("playerColor","red");

}
else if(room.players.length===1){

room.players.push({
id:socket.id,
color:"blue",
name:name || "Player 2",
wins:0
});

socket.emit("playerColor","blue");

}
else{
socket.emit("roomFull");
return;
}

io.to(roomCode).emit("gameState",room);

});

socket.on("move",({roomCode,from,to})=>{

const room=rooms[roomCode];
if(!room) return;

const player=room.players.find(p=>p.id===socket.id);
if(!player) return;

const color=player.color;

if(room.turn!==color) return;
if(!room.pieces[color].includes(from)) return;

const valid=connections.some(c=>
(c[0]===from && c[1]===to) ||
(c[1]===from && c[0]===to)
);

if(!valid) return;

const occupied=[...room.pieces.red,...room.pieces.blue];
if(occupied.includes(to)) return;

const index=room.pieces[color].indexOf(from);
room.pieces[color][index]=to;

const redTargets=[9,10,11];
const blueTargets=[0,1,2];

const redWin=redTargets.every(n=>room.pieces.red.includes(n));
const blueWin=blueTargets.every(n=>room.pieces.blue.includes(n));

if(redWin){
room.players.find(p=>p.color==="red").wins++;
}

if(blueWin){
room.players.find(p=>p.color==="blue").wins++;
}

room.turn=color==="red"?"blue":"red";

io.to(roomCode).emit("gameState",room);

});

socket.on("restart",({roomCode})=>{

const room=rooms[roomCode];
if(!room) return;

room.pieces={red:[0,1,2],blue:[9,10,11]};
room.turn="red";

io.to(roomCode).emit("gameState",room);

});

});

server.listen(3000,()=>{
console.log("Server running on http://localhost:3000");
});
