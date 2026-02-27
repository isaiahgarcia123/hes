const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");

canvas.width = window.innerWidth;
canvas.height = window.innerHeight;

let lastTime = 0;

const game = {
  running: false,
  paused: false,
  mode: "cube",
  dual: false,
  speed: 300,
  gravity: 2000,
  cameraX: 0,
  progress: 0,
  objects: [],
  particles: []
};

function createPlayer(offsetY = 0) {
  return {
    x: 150,
    y: canvas.height - 140 + offsetY,
    w: 40,
    h: 40,
    dy: 0,
    gravityDir: 1,
    alive: true
  };
}

let player1 = createPlayer(0);
let player2 = createPlayer(-200);

let keys = {};

function resetPlayers() {
  player1 = createPlayer(0);
  player2 = createPlayer(-200);
  game.cameraX = 0;
  game.progress = 0;
}

function startGame() {
  resetPlayers();
  game.running = true;
  game.paused = false;
}

function togglePause() {
  game.paused = !game.paused;
}

function update(dt) {
  if (!game.running || game.paused) return;

  game.cameraX += game.speed * dt;
  game.progress = Math.min(100, (game.cameraX / 8000) * 100);
  document.getElementById("progress").innerText =
    Math.floor(game.progress) + "%";

  updatePlayer(player1, dt);
  if (game.dual) updatePlayer(player2, dt);

  updateParticles(dt);
}

function updatePlayer(p, dt) {
  if (!p.alive) {
    resetPlayers();
    return;
  }

  if (game.mode === "cube" || game.mode === "ball") {
    p.dy += game.gravity * p.gravityDir * dt;
  }

  if (game.mode === "ship") {
    if (keys["Space"]) p.dy -= 3000 * dt;
    p.dy += 1500 * dt;
  }

  if (game.mode === "wave") {
    p.dy = keys["Space"] ? -800 : 800;
  }

  p.y += p.dy * dt;

  let ground = canvas.height - 100;

  if (game.mode !== "ship" && game.mode !== "wave") {
    if (p.gravityDir === 1 && p.y + p.h > ground) {
      p.y = ground - p.h;
      p.dy = 0;
    }
    if (p.gravityDir === -1 && p.y < 0) {
      p.y = 0;
      p.dy = 0;
    }
  }

  checkCollisions(p);
}

function checkCollisions(p) {
  for (let obj of game.objects) {
    let ox = obj.x - game.cameraX;

    if (rectCollision(p, { x: ox, y: obj.y, w: obj.w, h: obj.h })) {

      if (obj.type === "block" || obj.type === "spike") {
        p.alive = false;
      }

      if (obj.type === "jump_pad") {
        p.dy = -900 * p.gravityDir;
      }

      if (obj.type === "orb" && keys["Space"]) {
        p.dy = -900 * p.gravityDir;
      }

      if (obj.type === "portal_cube") game.mode = "cube";
      if (obj.type === "portal_ship") game.mode = "ship";
      if (obj.type === "portal_ball") game.mode = "ball";
      if (obj.type === "portal_wave") game.mode = "wave";

      if (obj.type === "portal_dual") game.dual = true;
      if (obj.type === "portal_single") game.dual = false;

      if (obj.type === "portal_gravity") p.gravityDir *= -1;
      if (obj.type === "portal_speed") game.speed += 100;

      spawnParticles(p.x + 20, p.y + 20);
    }
  }
}

function rectCollision(a, b) {
  return (
    a.x < b.x + b.w &&
    a.x + a.w > b.x &&
    a.y < b.y + b.h &&
    a.y + a.h > b.y
  );
}

function spawnParticles(x, y) {
  for (let i = 0; i < 10; i++) {
    game.particles.push({
      x,
      y,
      dx: (Math.random() - 0.5) * 400,
      dy: (Math.random() - 0.5) * 400,
      life: 1
    });
  }
}

function updateParticles(dt) {
  for (let p of game.particles) {
    p.x += p.dx * dt;
    p.y += p.dy * dt;
    p.life -= dt;
  }
  game.particles = game.particles.filter(p => p.life > 0);
}

function drawPlayer(p) {
  ctx.fillStyle = "#00ffff";
  ctx.fillRect(p.x, p.y, p.w, p.h);
}

function draw() {
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  ctx.fillStyle = "#0f0";
  ctx.fillRect(0, canvas.height - 100, canvas.width, 100);

  for (let obj of game.objects) {
    let x = obj.x - game.cameraX;
    ctx.fillStyle =
      obj.type === "spike" ? "#f00" :
      obj.type === "block" ? "#0ff" :
      obj.type === "jump_pad" ? "#ff8800" :
      obj.type === "orb" ? "#ff00ff" :
      "#ffff00";

    ctx.fillRect(x, obj.y, obj.w, obj.h);
  }

  drawPlayer(player1);
  if (game.dual) drawPlayer(player2);

  for (let p of game.particles) {
    ctx.globalAlpha = p.life;
    ctx.fillStyle = "#fff";
    ctx.fillRect(p.x, p.y, 3, 3);
    ctx.globalAlpha = 1;
  }
}

function loop(time) {
  let dt = (time - lastTime) / 1000;
  lastTime = time;

  update(dt);
  draw();
  requestAnimationFrame(loop);
}
requestAnimationFrame(loop);

document.addEventListener("keydown", e => {
  keys[e.code] = true;

  if (e.code === "Space" && game.mode === "cube") {
    if (player1.y + player1.h >= canvas.height - 100)
      player1.dy = -900;
    if (game.dual && player2.y + player2.h >= canvas.height - 100)
      player2.dy = -900;
  }
});

document.addEventListener("keyup", e => {
  keys[e.code] = false;
});

canvas.addEventListener("click", e => {
  if (document.getElementById("editorPanel").style.display === "block") {
    let tool = document.getElementById("tool").value;

    game.objects.push({
      type: tool,
      x: e.clientX + game.cameraX,
      y: e.clientY,
      w: 40,
      h: 40
    });
  }
});

function exportLevel() {
  document.getElementById("levelData").value =
    JSON.stringify(game.objects, null, 2);
}

function importLevel() {
  try {
    game.objects = JSON.parse(
      document.getElementById("levelData").value
    );
  } catch {
    alert("Invalid JSON");
  }
}
