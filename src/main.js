const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");

const scoreEl = document.getElementById("score");
const pauseBtn = document.getElementById("pause");
const resetBtn = document.getElementById("reset");

// Assets
// Sprites do sapo
const sapoSprites = [];
for (let i = 0; i < 10; i++) {
  const img = new Image();
  img.src = `/sapo/sapo${i}.png`;
  sapoSprites.push(img);
}

// Player clássico
const playerImg = new Image();
playerImg.src = "/player.png";

// Sprites dos goods
const goodsSprites = [];
for (let i = 0; i < 10; i++) {
  const img = new Image();
  img.src = `/good/good${i}.png`;
  goodsSprites.push(img);
}

const groundImg = new Image();
groundImg.src = "/ground.jpg";

// Estado do jogo
let running = false;
let paused = false;
let score = 0;
let character = null; // 'player' ou 'sapo'
let sapoFrame = 0;
let sapoAnimCounter = 0;
let goodsTimer = 0;
let goodsAlpha = 1;
let goodsFrame = 0;
let goodsAnimCounter = 0;

// Player
const player = {
  x: 80,
  y: 250,
  width: 48,
  height: 48,
  vy: 0,
  jumpForce: -10
};

const gravity = 0.6;

// Chão
let groundX = 0;
const groundSpeed = 3;

// Estrelas (itens coletáveis)
let stars = [];
let spawnTimer = 0;

// Seleção de personagem
function selectCharacter(type) {
  character = type;
  resetGame();
  running = true;
  hideCharacterSelection();
}

function hideCharacterSelection() {
  const selectionScreen = document.getElementById('character-selection');
  if (selectionScreen) {
    selectionScreen.style.display = 'none';
  }
}

function showCharacterSelection() {
  let selectionScreen = document.getElementById('character-selection');
  if (!selectionScreen) {
    selectionScreen = document.createElement('div');
    selectionScreen.id = 'character-selection';
    selectionScreen.style.position = 'absolute';
    selectionScreen.style.top = '50%';
    selectionScreen.style.left = '50%';
    selectionScreen.style.transform = 'translate(-50%, -50%)';
    selectionScreen.style.backgroundColor = 'rgba(0, 0, 0, 0.8)';
    selectionScreen.style.padding = '40px';
    selectionScreen.style.borderRadius = '10px';
    selectionScreen.style.textAlign = 'center';
    selectionScreen.style.zIndex = '1000';
    selectionScreen.innerHTML = `
      <h2 style="color: white; margin-bottom: 30px;">Escolha seu personagem</h2>
      <div style="display: flex; gap: 30px; justify-content: center;">
        <button id="choose-player" style="padding: 20px; font-size: 18px; cursor: pointer; background: #4CAF50; color: white; border: none; border-radius: 5px;">
          Jogar com Player
        </button>
        <button id="choose-sapo" style="padding: 20px; font-size: 18px; cursor: pointer; background: #2196F3; color: white; border: none; border-radius: 5px;">
          Jogar com Sapo
        </button>
      </div>
    `;
    document.body.appendChild(selectionScreen);

    document.getElementById('choose-player').onclick = () => selectCharacter('player');
    document.getElementById('choose-sapo').onclick = () => selectCharacter('sapo');
  }
  selectionScreen.style.display = 'block';
}

// Configurar botões
pauseBtn.onclick = () => {
  if (!running) return;
  paused = !paused;
};

resetBtn.onclick = () => {
  character = null;
  running = false;
  paused = false;
  resetGame();
  showCharacterSelection();
};

// Mobile: toque na tela para pular
canvas.addEventListener('touchstart', function (e) {
  e.preventDefault();
  jump();
}, { passive: false });

window.addEventListener("keydown", e => {
  if (e.code === "Space") jump();
});
canvas.addEventListener("click", jump);

function jump() {
  if (!running || paused) return;
  player.vy = player.jumpForce;
}

function updateScoreDisplay() {
  // Criar canvas temporário para ícone do item coletável
  const iconCanvas = document.createElement('canvas');
  iconCanvas.width = 32;
  iconCanvas.height = 32;
  const iconCtx = iconCanvas.getContext('2d');

  // Se está jogando com sapo, coleta player (e vice-versa)
  if (character === 'sapo') {
    iconCtx.drawImage(playerImg, 0, 0, 32, 32);
  } else if (character === 'player') {
    iconCtx.drawImage(sapoSprites[0], 0, 0, 32, 32);
  }

  scoreEl.innerHTML = `<img src="${iconCanvas.toDataURL()}" style="width:20px; height:20px; vertical-align:middle;"/> ${score}`;
}

function resetGame() {
  score = 0;
  stars = [];
  player.y = 250;
  player.vy = 0;
  sapoFrame = 0;
  sapoAnimCounter = 0;
  goodsTimer = 0;
  goodsAlpha = 1;
  goodsFrame = 0;
  goodsAnimCounter = 0;
  spawnTimer = 0;
  updateScoreDisplay();
}

// Loop principal
function loop() {
  if (running && !paused) update();
  draw();
  requestAnimationFrame(loop);
}

// Atualização
function update() {
  // Player
  player.vy += gravity;
  player.y += player.vy;

  if (player.y + player.height > 330) {
    player.y = 330 - player.height;
    player.vy = 0;
  }

  // Animação do personagem jogável
  sapoAnimCounter++;
  if (sapoAnimCounter >= 5) {
    sapoFrame = (sapoFrame + 1) % 10;
    sapoAnimCounter = 0;
  }

  // Animação dos goods (quando visíveis)
  if (goodsTimer > 0) {
    goodsAnimCounter++;
    if (goodsAnimCounter >= 5) {
      goodsFrame = (goodsFrame + 1) % 10;
      goodsAnimCounter = 0;
    }
  }

  // Chão
  groundX -= groundSpeed;
  if (groundX <= -canvas.width) groundX = 0;

  // Estrelas (itens coletáveis)
  spawnTimer++;
  if (spawnTimer > 90) {
    spawnTimer = 0;
    // Se joga com sapo, coleta player; se joga com player, coleta sapo
    let imgType = character === 'sapo' ? 'player' : 'sapo';
    stars.push({
      x: canvas.width,
      y: Math.random() * 200 + 80,
      size: 32,
      frame: 0,
      animCounter: 0,
      imgType
    });
  }

  stars.forEach(s => {
    s.x -= groundSpeed;
    // Animar sapo se for o item coletável
    if (s.imgType === 'sapo') {
      s.animCounter++;
      if (s.animCounter >= 5) {
        s.frame = (s.frame + 1) % 10;
        s.animCounter = 0;
      }
    }
  });

  stars = stars.filter(s => {
    if (collision(player, s)) {
      score++;
      updateScoreDisplay();
      // Exibir goods a cada 5 (sem pausar)
      if (score % 5 === 0) {
        goodsTimer = 120; // 2 segundos a 60fps
        goodsAlpha = 1;
        goodsFrame = 0;
        goodsAnimCounter = 0;
      }
      return false;
    }
    return s.x > -50;
  });

  // Goods fade out
  if (goodsTimer > 0) {
    goodsTimer--;
    if (goodsTimer < 40) {
      goodsAlpha = goodsTimer / 40;
    }
  }
}

// Render
function draw() {
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  // Chão
  ctx.drawImage(groundImg, groundX, 330, canvas.width, 70);
  ctx.drawImage(groundImg, groundX + canvas.width, 330, canvas.width, 70);

  // Player
  if (character === 'sapo') {
    ctx.drawImage(sapoSprites[sapoFrame], player.x, player.y, player.width, player.height);
  } else if (character === 'player') {
    ctx.drawImage(playerImg, player.x, player.y, player.width, player.height);
  }

  // Itens coletáveis
  stars.forEach(s => {
    if (s.imgType === 'player') {
      ctx.drawImage(playerImg, s.x, s.y, s.size, s.size);
    } else if (s.imgType === 'sapo') {
      ctx.drawImage(sapoSprites[s.frame], s.x, s.y, s.size, s.size);
    }
  });

  // Goods feedback a cada 5 itens
  if (goodsTimer > 0 && goodsAlpha > 0) {
    ctx.save();
    ctx.globalAlpha = goodsAlpha;

    // Sprite do good à esquerda
    ctx.drawImage(goodsSprites[goodsFrame], canvas.width / 2 - 200, 100, 80, 80);

    // Texto no centro
    ctx.font = 'bold 36px Arial';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#FFD700';
    ctx.strokeStyle = '#000';
    ctx.lineWidth = 3;
    ctx.strokeText('O Luizinho é foda', canvas.width / 2, 150);
    ctx.fillText('O Luizinho é foda', canvas.width / 2, 150);

    // Sprite do good à direita
    ctx.drawImage(goodsSprites[goodsFrame], canvas.width / 2 + 120, 100, 80, 80);

    ctx.restore();
  }
}

// Colisão simples AABB
function collision(a, b) {
  return (
    a.x < b.x + b.size &&
    a.x + a.width > b.x &&
    a.y < b.y + b.size &&
    a.y + a.height > b.y
  );
}

// Iniciar mostrando seleção de personagem
showCharacterSelection();
loop();