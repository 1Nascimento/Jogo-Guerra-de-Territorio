const express = require("express");
const http = require("http");
const { Server } = require("socket.io");

const app = express();
const server = http.createServer(app);
const io = new Server(server);

app.use(express.static("public"));

let jogadores = {};
let tempo = 60;
let jogoFinalizado = false;

let grid = [];

for (let y = 0; y < 15; y++) {
    grid[y] = [];

    for (let x = 0; x < 20; x++) {
        grid[y][x] = 0;
    }
}

function respawn(jogador) {
    jogador.morto = false;

    if (jogador.cor === "blue") {
        jogador.x = 2;
        jogador.y = 7;
    } else {
        jogador.x = 17;
        jogador.y = 7;
    }

    io.emit("atualizarJogadores", jogadores);
}

io.on("connection", (socket) => {

    if (Object.keys(jogadores).length >= 2) {
        socket.emit("salaCheia");
        return;
    }

    const cor =
        Object.keys(jogadores).length === 0
        ? "blue"
        : "red";

    jogadores[socket.id] = {
        id: socket.id,
        cor,
        x: cor === "blue" ? 2 : 17,
        y: 7,
        morto: false,
        ultimoEspecial: 0
    };

    io.emit("atualizarJogadores", jogadores);
    io.emit("atualizarGrid", grid);
    io.emit("tempo", tempo);


    // MOVIMENTAÇÃO
    socket.on("mover", ({ x, y }) => {

        if (jogoFinalizado) return;

        const jogador = jogadores[socket.id];

        if (!jogador || jogador.morto) return;


        jogador.x = x;
        jogador.y = y;


        // Pinta a célula onde passou
        grid[y][x] =
            jogador.cor === "blue"
            ? 1
            : 2;



        io.emit(
            "atualizarJogadores",
            jogadores
        );

        io.emit(
            "atualizarGrid",
            grid
        );

    });


    // PODER ESPECIAL
    socket.on("especial", () => {

        if (jogoFinalizado) return;

        const jogador = jogadores[socket.id];

        if (!jogador || jogador.morto) return;


        const agora = Date.now();

        // cooldown 10 segundos
        if (agora - jogador.ultimoEspecial < 10000) {
            return;
        }

        jogador.ultimoEspecial = agora;


        const direcoes = [
            [-1, -1],
            [0, -1],
            [1, -1],

            [-1, 0],
            [1, 0],

            [-1, 1],
            [0, 1],
            [1, 1]
        ];


        direcoes.forEach(([dx, dy]) => {

            const novoX = jogador.x + dx;
            const novoY = jogador.y + dy;


            if (
                novoX >= 0 &&
                novoX < 20 &&
                novoY >= 0 &&
                novoY < 15
            ) {

                grid[novoY][novoX] =
                    jogador.cor === "blue"
                    ? 1
                    : 2;
            }

            for (const id in jogadores) {

    const inimigo = jogadores[id];

    if (
        id !== socket.id &&
        !inimigo.morto &&
        inimigo.x === novoX &&
        inimigo.y === novoY
    ) {

        inimigo.morto = true;

        io.emit("atualizarJogadores", jogadores);

        setTimeout(() => {
            respawn(inimigo);
        }, 3000);
    }
}
        });


        io.emit(
            "atualizarGrid",
            grid
        );

    });


    // REINICIAR
    socket.on("reiniciar", () => {

        tempo = 60;
        jogoFinalizado = false;


        for (let y = 0; y < 15; y++) {
            for (let x = 0; x < 20; x++) {
                grid[y][x] = 0;
            }
        }


        Object.values(jogadores).forEach((jogador) => {

            jogador.morto = false;
            jogador.ultimoEspecial = 0;

            if (jogador.cor === "blue") {
                jogador.x = 2;
                jogador.y = 7;
            } else {
                jogador.x = 17;
                jogador.y = 7;
            }

        });


        io.emit("tempo", tempo);
        io.emit("atualizarGrid", grid);
        io.emit("atualizarJogadores", jogadores);
        io.emit("reiniciado");

    });


    // DESCONECTAR
    socket.on("disconnect", () => {

        delete jogadores[socket.id];

        io.emit(
            "atualizarJogadores",
            jogadores
        );

    });

});


// CRONÔMETRO DA PARTIDA
setInterval(() => {

    if (Object.keys(jogadores).length < 2) return;

    if (jogoFinalizado) return;


    tempo--;

    io.emit("tempo", tempo);


    if (tempo <= 0) {

        jogoFinalizado = true;

        let azul = 0;
        let vermelho = 0;


        for (let y = 0; y < 15; y++) {
            for (let x = 0; x < 20; x++) {

                if (grid[y][x] === 1)
                    azul++;

                if (grid[y][x] === 2)
                    vermelho++;

            }
        }


        let vencedor = "EMPATE";


        if (azul > vermelho)
            vencedor = "AZUL VENCEU";


        if (vermelho > azul)
            vencedor = "VERMELHO VENCEU";


        io.emit("fimDeJogo", {
            azul,
            vermelho,
            vencedor
        });

    }

}, 1000);


server.listen(3000, () => {

    console.log(
        "Servidor rodando em http://localhost:3000"
    );

});