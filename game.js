console.log("game.js script started");
console.log("Game assets loading");

const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');

// Set canvas dimensions
canvas.width = 800;
canvas.height = 600;

// Load spritesheet
const spriteSheet = new Image();
spriteSheet.src = 'spritesheet.png';

// Sprite definitions (x, y, width, height on the spritesheet)
const sprites = {
    player: { x: 224, y: 832, width: 99, height: 75 },
    bullet: { x: 856, y: 421, width: 9, height: 54 },
    enemy_ship: { x: 424, y: 752, width: 98, height: 84 },
    asteroid: { x: 224, y: 658, width: 101, height: 84 },
};

// Keyboard input tracking
const keys = {
    ArrowUp: false,
    ArrowDown: false,
    ArrowLeft: false,
    ArrowRight: false,
    ' ': false, // for Space key
};

let bullets = [];
let enemies = [];
let enemySpawnTimer = 0;

window.addEventListener('keydown', (e) => {
    if (keys.hasOwnProperty(e.key)) {
        e.preventDefault();
        if (e.key === ' ' && !keys[' ']) { // Fire only once per press
            keys[e.key] = true;
            // Fire a bullet
            bullets.push(new Bullet(player.x + player.width / 2 - sprites.bullet.width / 2, player.y, 7));
        } else {
            keys[e.key] = true;
        }
    }
});

window.addEventListener('keyup', (e) => {
    if (keys.hasOwnProperty(e.key)) {
        e.preventDefault();
        keys[e.key] = false;
    }
});

class Enemy {
    constructor(x, y, speed, spriteName) {
        this.x = x;
        this.y = y;
        this.spriteName = spriteName;
        this.width = sprites[spriteName].width;
        this.height = sprites[spriteName].height;
        this.speed = speed;
    }

    update() {
        this.y += this.speed;
    }

    draw() {
        ctx.drawImage(
            spriteSheet,
            sprites[this.spriteName].x,
            sprites[this.spriteName].y,
            this.width,
            this.height,
            this.x,
            this.y,
            this.width,
            this.height
        );
    }
}

class Bullet {
    constructor(x, y, speed) {
        this.x = x;
        this.y = y;
        this.width = sprites.bullet.width;
        this.height = sprites.bullet.height;
        this.speed = speed;
    }

    update() {
        this.y -= this.speed;
    }

    draw() {
        ctx.drawImage(
            spriteSheet,
            sprites.bullet.x,
            sprites.bullet.y,
            sprites.bullet.width,
            sprites.bullet.height,
            this.x,
            this.y,
            this.width,
            this.height
        );
    }
}


class Player {
    constructor(x, y, speed) {
        this.x = x;
        this.y = y;
        this.width = sprites.player.width;
        this.height = sprites.player.height;
        this.speed = speed;
    }

    update() {
        if (keys.ArrowUp && this.y > 0) {
            this.y -= this.speed;
        }
        if (keys.ArrowDown && this.y < canvas.height - this.height) {
            this.y += this.speed;
        }
        if (keys.ArrowLeft && this.x > 0) {
            this.x -= this.speed;
        }
        if (keys.ArrowRight && this.x < canvas.width - this.width) {
            this.x += this.speed;
        }
    }

    draw() {
        ctx.drawImage(
            spriteSheet,
            sprites.player.x,
            sprites.player.y,
            sprites.player.width,
            sprites.player.height,
            this.x,
            this.y,
            this.width,
            this.height
        );
    }
}

const player = new Player(canvas.width / 2 - 50, canvas.height - 100, 5);

const TILE_SIZE = 40;
const MAP_WIDTH_TILES = Math.ceil(canvas.width / TILE_SIZE);
const MAP_HEIGHT_TILES = Math.ceil(canvas.height / TILE_SIZE) + 1; // +1 to have a buffer row

class Terrain {
    constructor() {
        this.grid = [];
        this.yOffset = 0;
        this.scrollSpeed = 2;

        // Initialize the grid with starting terrain
        for (let i = 0; i < MAP_HEIGHT_TILES; i++) {
            this.grid.push(this.generateNewRow());
        }
    }

    generateNewRow() {
        const row = [];
        for (let j = 0; j < MAP_WIDTH_TILES; j++) {
            const gray = Math.floor(Math.random() * 50 + 30); // Dark gray for space rocks
            row.push(`rgb(${gray},${gray},${gray})`);
        }
        return row;
    }

    update() {
        this.yOffset += this.scrollSpeed;

        // When a full tile has scrolled by, generate a new row and remove the old one
        if (this.yOffset >= TILE_SIZE) {
            this.yOffset -= TILE_SIZE;
            this.grid.shift(); // Remove the top row (which is now off-screen at the top)
            this.grid.push(this.generateNewRow()); // Add a new row at the bottom
        }
    }

    draw() {
        for (let i = 0; i < this.grid.length; i++) {
            for (let j = 0; j < this.grid[i].length; j++) {
                ctx.fillStyle = this.grid[i][j];
                ctx.fillRect(
                    j * TILE_SIZE,
                    // The y-position needs to account for the current scroll offset
                    // We draw from -1 tile position to cover the screen as it scrolls in
                    (i - 1) * TILE_SIZE + this.yOffset,
                    TILE_SIZE,
                    TILE_SIZE
                );
            }
        }
    }
}

const player = new Player(canvas.width / 2 - 50, canvas.height - 100, 5);
const terrain = new Terrain();

function spawnEnemy() {
    const speed = Math.random() * 2 + 1; // Random speed between 1 and 3
    const x = Math.random() * (canvas.width - 100); // Random x position
    const y = -100; // Start off-screen

    let spriteName;
    if (Math.random() < 0.5) {
        spriteName = 'enemy_ship';
    } else {
        spriteName = 'asteroid';
    }

    enemies.push(new Enemy(x, y, speed, spriteName));
}

let gameOver = false;
let animationFrameId;

function isColliding(rect1, rect2) {
    return rect1.x < rect2.x + rect2.width &&
           rect1.x + rect1.width > rect2.x &&
           rect1.y < rect2.y + rect2.height &&
           rect1.y + rect1.height > rect2.y;
}

function stopGame() {
    gameOver = true;
    cancelAnimationFrame(animationFrameId);
    ctx.fillStyle = 'rgba(0, 0, 0, 0.7)';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = 'white';
    ctx.font = '50px Arial';
    ctx.textAlign = 'center';
    ctx.fillText('GAME OVER', canvas.width / 2, canvas.height / 2);
}

function gameLoop() {
    if (gameOver) return;

    ctx.clearRect(0, 0, canvas.width, canvas.height);

    // Update and draw terrain first
    terrain.update();
    terrain.draw();

    // Update and draw player
    player.update();
    player.draw();

    // Update and draw bullets
    bullets.forEach(bullet => {
        bullet.update();
        bullet.draw();
    });

    // Spawn and manage enemies
    enemySpawnTimer++;
    if (enemySpawnTimer > 120) { // Spawn every 120 frames (approx. 2 seconds)
        spawnEnemy();
        enemySpawnTimer = 0;
    }

    enemies.forEach(enemy => {
        enemy.update();
        enemy.draw();
    });

    // --- Collision Detection ---

    // Bullets vs Enemies
    let newBullets = [];
    let newEnemies = [];

    bullets.forEach(bullet => {
        let hit = false;
        enemies.forEach(enemy => {
            if (isColliding(bullet, enemy)) {
                hit = true;
                // Mark enemy for removal by not adding it to newEnemies
            } else {
                 newEnemies.push(enemy);
            }
        });
        enemies = newEnemies;
        newEnemies = []; // Reset for next bullet
        if (!hit) {
            newBullets.push(bullet);
        }
    });

    // A simpler way to handle bullet/enemy collision
    let survivingEnemies = [];
    enemies.forEach(enemy => {
        let enemyHit = false;
        let survivingBullets = [];
        bullets.forEach(bullet => {
            if (!enemyHit && isColliding(bullet, enemy)) {
                enemyHit = true; // Enemy is hit, mark for removal
                // Don't add bullet to survivingBullets
            } else {
                survivingBullets.push(bullet);
            }
        });
        bullets = survivingBullets;
        if (!enemyHit) {
            survivingEnemies.push(enemy); // Enemy survives
        }
    });
    enemies = survivingEnemies;


    // Player vs Enemies
    enemies.forEach(enemy => {
        if (isColliding(player, enemy)) {
            stopGame();
        }
    });


    // Remove bullets that are off-screen
    bullets = bullets.filter(bullet => bullet.y + bullet.height > 0);
    // Remove enemies that are off-screen
    enemies = enemies.filter(enemy => enemy.y < canvas.height);

    animationFrameId = requestAnimationFrame(gameLoop);
}

// Wait for the spritesheet to load before starting the game
spriteSheet.onload = () => {
    console.log("Spritesheet loaded.");
    gameLoop();
};

spriteSheet.onerror = () => {
    console.error("Could not load spritesheet.");
};
