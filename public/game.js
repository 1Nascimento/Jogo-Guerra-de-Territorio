const socket = io();
const morteEl = document.getElementById("morte");
const contadorMorteEl = document.getElementById("contadorMorte");
const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");

const tamanhoCelula = 40;
const colunas = 20;
const linhas = 15;

let jogadores = {};
let meuId = null;
let grid = [];

// HUD
const azulEl = document.getElementById("azul");
const vermelhoEl = document.getElementById("vermelho");
const tempoEl = document.getElementById("tempo");
const especialEl = document.getElementById("especial");

// Resultado
const overlay = document.getElementById("overlay");
const tituloResultado = document.getElementById("tituloResultado");
const pontuacaoAzul = document.getElementById("pontuacaoAzul");
const pontuacaoVermelho = document.getElementById("pontuacaoVermelho");
const btnReiniciar = document.getElementById("btnReiniciar");


// cooldown do poder especial
let cooldownEspecial = 0;


// conexão
socket.on("connect", () => {
    meuId = socket.id;
});


socket.on("atualizarJogadores", (dados) => {

    const estavaMorto =
        jogadores[meuId] && jogadores[meuId].morto;

    jogadores = dados;


    const agoraMorto =
        jogadores[meuId] && jogadores[meuId].morto;


    if(!estavaMorto && agoraMorto){

        let tempo = 3;

        morteEl.style.display = "block";
        contadorMorteEl.textContent =
            `Renascendo em ${tempo}`;

        const contador = setInterval(() => {

            tempo--;

            if(tempo > 0){

                contadorMorteEl.textContent =
                    `Renascendo em ${tempo}`;

            } else {

                clearInterval(contador);

                morteEl.style.display = "none";
            }

        }, 1000);
    }


    if(!agoraMorto){
        morteEl.style.display = "none";
    }

});


socket.on("atualizarGrid", (novoGrid) => {
    grid = novoGrid;
});


socket.on("tempo", (tempo) => {
    tempoEl.textContent = `Tempo: ${tempo}`;
});


socket.on("fimDeJogo", (dados) => {

    overlay.style.display = "flex";

    tituloResultado.textContent =
        `🏆 ${dados.vencedor}`;

    pontuacaoAzul.textContent =
        `Azul: ${dados.azul}`;

    pontuacaoVermelho.textContent =
        `Vermelho: ${dados.vermelho}`;
});


socket.on("reiniciado", () => {

    overlay.style.display = "none";

    cooldownEspecial = 0;
    especialEl.textContent = "Poder: PRONTO";
});


// cronômetro do poder
setInterval(() => {

    if (cooldownEspecial > 0) {

        cooldownEspecial--;

        especialEl.textContent =
            `Poder: ${cooldownEspecial}s`;

    } else {

        especialEl.textContent =
            "Poder: PRONTO";
    }

}, 1000);


// botão de reiniciar
btnReiniciar.addEventListener("click", () => {
    socket.emit("reiniciar");
});


// CONTROLES
document.addEventListener("keydown", (e) => {

    if (!jogadores[meuId]) return;

    const jogador = jogadores[meuId];

    // morto não pode fazer nada
    if (jogador.morto) return;


    // PODER ESPECIAL
    if (e.code === "Space") {

        if (cooldownEspecial === 0) {

            socket.emit("especial");

            cooldownEspecial = 10;

            especialEl.textContent =
                "Poder: 10s";
        }

        return;
    }


    let x = jogador.x;
    let y = jogador.y;


    switch (e.key.toLowerCase()) {

        case "w":
            if (y > 0)
                y--;
            break;

        case "s":
            if (y < linhas - 1)
                y++;
            break;

        case "a":
            if (x > 0)
                x--;
            break;

        case "d":
            if (x < colunas - 1)
                x++;
            break;

        default:
            return;
    }


    socket.emit("mover", { x, y });

});


// DESENHO DO JOGO
function desenhar() {

    ctx.clearRect(
        0,
        0,
        canvas.width,
        canvas.height
    );


    let azul = 0;
    let vermelho = 0;


    // desenha o mapa
    for (let y = 0; y < linhas; y++) {

        for (let x = 0; x < colunas; x++) {


            if (!grid[y] || grid[y][x] === 0) {
                ctx.fillStyle = "#444";
            }


            if (grid[y] && grid[y][x] === 1) {
                ctx.fillStyle = "blue";
                azul++;
            }


            if (grid[y] && grid[y][x] === 2) {
                ctx.fillStyle = "red";
                vermelho++;
            }


            ctx.fillRect(
                x * tamanhoCelula,
                y * tamanhoCelula,
                tamanhoCelula - 1,
                tamanhoCelula - 1
            );
        }
    }


    azulEl.textContent = `Azul: ${azul}`;
    vermelhoEl.textContent = `Vermelho: ${vermelho}`;


    // desenha jogadores vivos
    for (const id in jogadores) {

        const jogador = jogadores[id];


        if (jogador.morto)
            continue;


        ctx.fillStyle =
            jogador.cor === "blue"
                ? "cyan"
                : "orange";


        ctx.fillRect(
            jogador.x * tamanhoCelula,
            jogador.y * tamanhoCelula,
            tamanhoCelula - 1,
            tamanhoCelula - 1
        );
    }


    requestAnimationFrame(desenhar);
}


desenhar();