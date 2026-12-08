
import Phaser from 'phaser';

class GameScene extends Phaser.Scene {
  constructor() {
    super('GameScene');
  }

  create() {
    this.W = this.scale.width;
    this.H = this.scale.height;

    this.score = 0;
    this.bestScore = 0;
    this.gameOver = false;

    this.gravity = 1500;
    this.normalGravity = 1500;
    this.velocityY = 0;
    this.jumpPower = -760;
    this.playerSpeed = 390;
    this.grounded = false;

    this.difficultyLevel = 1;
    this.obstacleSpeedMultiplier = 1;
    this.obstacleDelay = 1500;

    this.platforms = [];
    this.fruits = [];
    this.obstacles = [];

    this.earthquakeActive = false;
    this.zeroGravityActive = false;

    this.keys = this.input.keyboard.addKeys({
      LEFT: 'LEFT',
      RIGHT: 'RIGHT',
      A: 'A',
      D: 'D',
      SPACE: 'SPACE',
      UP: 'UP',
      W: 'W'
    });

    this.background = this.add.graphics();
    this.drawBackground();

    this.createPlatforms();
    this.createPlayer();
    this.createUI();

    this.spawnRandomFruit();
    this.startObstacleTimer();
    this.startEventTimer();

    this.scoreTimer = this.time.addEvent({
      delay: 2000,
      loop: true,
      callback: () => {
        if (!this.gameOver) this.addScore(1);
      }
    });

    this.scale.on('resize', this.handleResize, this);

    this.input.keyboard.on('keydown-ENTER', () => {
      if (this.gameOver) this.scene.restart();
    });
  }

  // -----------------------------
  // 배경 및 테마
  // -----------------------------

  getTheme(level) {
    if (level <= 3) {
      return {
        name: 'TROPICAL FOREST',
        sky: 0x164e42,
        ground: 0x315c32,
        platform: 0x397c45,
        top: 0x8bd45b,
        accent: 0xffd166
      };
    }

    if (level <= 6) {
      return {
        name: 'DESERT PYRAMID',
        sky: 0xc8793e,
        ground: 0x8c482c,
        platform: 0xa86a39,
        top: 0xf2c078,
        accent: 0xffe19a
      };
    }

    if (level <= 9) {
      return {
        name: 'OUTER SPACE',
        sky: 0x10102f,
        ground: 0x28204f,
        platform: 0x484078,
        top: 0x8b83d8,
        accent: 0x8ceaff
      };
    }

    return {
      name: 'VOLCANIC WORLD',
      sky: 0x35121c,
      ground: 0x541c20,
      platform: 0x73312b,
      top: 0xff7545,
      accent: 0xffc05c
    };
  }

  drawBackground() {
    const theme = this.getTheme(this.difficultyLevel);

    this.currentTheme = theme;

    this.background.clear();
    this.background.fillStyle(theme.sky, 1);
    this.background.fillRect(0, 0, this.W, this.H);

    // 테마별 장식
    if (this.difficultyLevel <= 3) {
      // 열대우림
      for (let i = 0; i < 12; i++) {
        const x = (i / 12) * this.W;
        const y = Phaser.Math.Between(40, this.H * 0.55);

        this.background.fillStyle(0x0c392d, 0.65);
        this.background.fillCircle(x, y, Phaser.Math.Between(35, 75));
      }

      for (let i = 0; i < 8; i++) {
        const x = Phaser.Math.Between(0, this.W);
        const y = Phaser.Math.Between(0, this.H * 0.7);

        this.background.fillStyle(0x75bd53, 0.25);
        this.background.fillEllipse(x, y, 18, 65);
      }
    } else if (this.difficultyLevel <= 6) {
      // 사막과 피라미드
      this.background.fillStyle(0xffd18b, 0.5);
      this.background.fillCircle(this.W * 0.78, this.H * 0.2, 48);

      this.background.fillStyle(0x9c552f, 1);
      this.background.fillTriangle(
        this.W * 0.12, this.H * 0.68,
        this.W * 0.3, this.H * 0.28,
        this.W * 0.48, this.H * 0.68
      );

      this.background.fillStyle(0xc18a4f, 1);
      this.background.fillTriangle(
        this.W * 0.48, this.H * 0.68,
        this.W * 0.68, this.H * 0.35,
        this.W * 0.88, this.H * 0.68
      );
    } else if (this.difficultyLevel <= 9) {
      // 우주
      for (let i = 0; i < 100; i++) {
        const x = Phaser.Math.Between(0, this.W);
        const y = Phaser.Math.Between(0, this.H);

        this.background.fillStyle(0xffffff, Phaser.Math.FloatBetween(0.2, 0.9));
        this.background.fillCircle(x, y, Phaser.Math.Between(1, 3));
      }

      this.background.fillStyle(0x6c4ccf, 0.25);
      this.background.fillCircle(this.W * 0.78, this.H * 0.25, 85);

      this.background.fillStyle(0x24204e, 0.8);
      this.background.fillCircle(this.W * 0.78, this.H * 0.25, 55);
    } else {
      // 화산
      this.background.fillStyle(0x681d22, 1);
      this.background.fillTriangle(
        0, this.H * 0.72,
        this.W * 0.25, this.H * 0.22,
        this.W * 0.5, this.H * 0.72
      );

      this.background.fillStyle(0x9e3024, 1);
      this.background.fillTriangle(
        this.W * 0.35, this.H * 0.72,
        this.W * 0.65, this.H * 0.18,
        this.W, this.H * 0.72
      );

      this.background.fillStyle(0xff7138, 0.5);
      this.background.fillCircle(this.W * 0.5, this.H * 0.76, 35);
    }

    this.background.fillStyle(theme.ground, 1);
    this.background.fillRect(0, this.H - 25, this.W, 25);
  }

  changeTheme() {
    this.drawBackground();

    const theme = this.currentTheme;

    this.platforms.forEach(platform => {
      platform.body.setFillStyle(theme.platform);
      platform.top.setFillStyle(theme.top);
    });

    this.cameras.main.flash(450, 255, 255, 255, false);
  }

  // -----------------------------
  // 발판
  // -----------------------------

  createPlatforms() {
    this.platforms.forEach(p => p.container.destroy());
    this.platforms = [];

    const positions = [
      [0.50, 0.88, 0.28],
      [0.18, 0.74, 0.15],
      [0.43, 0.64, 0.16],
      [0.76, 0.54, 0.17],
      [0.25, 0.44, 0.16],
      [0.58, 0.34, 0.17],
      [0.85, 0.24, 0.14],
      [0.35, 0.15, 0.17]
    ];

    positions.forEach((item, index) => {
      const x = this.W * item[0];
      const y = this.H * item[1];
      const width = Math.max(110, this.W * item[2]);

      this.createPlatform(x, y, width);
    });

    // 바닥 발판
    this.createPlatform(this.W / 2, this.H - 25, this.W);
  }

  createPlatform(x, y, width) {
    const theme = this.currentTheme;

    const container = this.add.container(x, y);

    const body = this.add.rectangle(
      0, 0, width, 17, theme.platform
    );

    const top = this.add.rectangle(
      0, -7, width, 6, theme.top
    );

    container.add([body, top]);

    this.platforms.push({
      x,
      y,
      width,
      height: 17,
      container,
      body,
      top
    });
  }

  // -----------------------------
  // 원숭이 캐릭터
  // -----------------------------

  createPlayer() {
    this.player = this.add.container(
      this.W * 0.5,
      this.H * 0.82
    );

    this.player.add([
      this.add.rectangle(-17, -13, 12, 14, 0x7a4328),
      this.add.rectangle(17, -13, 12, 14, 0x7a4328),

      this.add.rectangle(-17, -13, 5, 7, 0xd99a68),
      this.add.rectangle(17, -13, 5, 7, 0xd99a68),

      this.add.rectangle(0, -12, 30, 27, 0x8b4f2d),

      this.add.rectangle(0, -7, 21, 17, 0xf0c18a),
      this.add.rectangle(0, -1, 15, 8, 0xf0c18a),

      this.add.rectangle(-6, -12, 4, 5, 0xffffff),
      this.add.rectangle(6, -12, 4, 5, 0xffffff),

      this.add.rectangle(-6, -12, 2, 3, 0x21160f),
      this.add.rectangle(6, -12, 2, 3, 0x21160f),

      this.add.rectangle(0, -3, 4, 3, 0x5a3020),

      this.add.rectangle(0, 13, 23, 22, 0x8b4f2d),
      this.add.rectangle(-15, 12, 7, 17, 0x8b4f2d),
      this.add.rectangle(15, 12, 7, 17, 0x8b4f2d),

      this.add.rectangle(-7, 27, 8, 7, 0x5a3020),
      this.add.rectangle(7, 27, 8, 7, 0x5a3020),
      this.add.rectangle(0, 15, 12, 12, 0xf0c18a)
    ]);

    const tail = this.add.graphics();
    tail.lineStyle(5, 0x8b4f2d, 1);
    tail.beginPath();
    tail.moveTo(10, 18);
    tail.lineTo(23, 23);
    tail.lineTo(25, 34);
    tail.lineTo(17, 37);
    tail.strokePath();

    this.player.add(tail);

    this.tweens.add({
      targets: this.player,
      scaleX: 1.04,
      duration: 260,
      yoyo: true,
      repeat: -1
    });
  }

  // -----------------------------
  // 점수 UI
  // -----------------------------

  createUI() {
    try {
      this.bestScore = Number(
        localStorage.getItem('monkeyBest') || 0
      );
    } catch (error) {
      this.bestScore = 0;
    }

    this.scoreText = this.add.text(25, 20, 'SCORE: 0', {
      fontSize: '25px',
      color: '#ffffff',
      fontStyle: 'bold',
      stroke: '#000000',
      strokeThickness: 4
    }).setScrollFactor(0);

    this.levelText = this.add.text(25, 55, 'LEVEL: 1', {
      fontSize: '19px',
      color: '#8df0a5',
      fontStyle: 'bold',
      stroke: '#000000',
      strokeThickness: 3
    }).setScrollFactor(0);

    this.bestText = this.add.text(
      25, 83, 'BEST: ' + this.bestScore,
      {
        fontSize: '17px',
        color: '#ffe6a3',
        stroke: '#000000',
        strokeThickness: 3
      }
    ).setScrollFactor(0);

    this.themeText = this.add.text(
      25, 112, this.currentTheme.name,
      {
        fontSize: '15px',
        color: '#ffffff',
        stroke: '#000000',
        strokeThickness: 3
      }
    ).setScrollFactor(0);

    this.noticeText = this.add.text(
      this.W / 2, 90, '',
      {
        fontSize: '30px',
        color: '#ffffff',
        fontStyle: 'bold',
        stroke: '#000000',
        strokeThickness: 5
      }
    ).setOrigin(0.5).setScrollFactor(0);
  }

  showNotice(message, color = '#ffffff') {
    this.noticeText.setText(message);
    this.noticeText.setColor(color);
    this.noticeText.setAlpha(1);

    this.tweens.killTweensOf(this.noticeText);

    this.tweens.add({
      targets: this.noticeText,
      alpha: 0,
      delay: 1300,
      duration: 600
    });
  }

  // -----------------------------
  // 점수 및 레벨
  // -----------------------------

  addScore(amount) {
    this.score += amount;
    this.scoreText.setText('SCORE: ' + this.score);

    if (this.score > this.bestScore) {
      this.bestScore = this.score;
      this.bestText.setText('BEST: ' + this.bestScore);

      try {
        localStorage.setItem('monkeyBest', String(this.bestScore));
      } catch (error) {}
    }

    this.updateDifficulty();
  }

  updateDifficulty() {
    const newLevel = Math.min(
      10,
      1 + Math.floor(this.score / 15)
    );

    if (newLevel === this.difficultyLevel) return;

    this.difficultyLevel = newLevel;

    this.levelText.setText('LEVEL: ' + newLevel);
    this.obstacleSpeedMultiplier = 1 + (newLevel - 1) * 0.12;
    this.obstacleDelay = Math.max(550, 1500 - (newLevel - 1) * 90);

    if (this.obstacleTimer) {
      this.obstacleTimer.remove();
    }

    this.startObstacleTimer();

    this.changeTheme();
    this.themeText.setText(this.currentTheme.name);

    this.showNotice('LEVEL ' + newLevel + '!', '#ffe16b');
  }

  // -----------------------------
  // 과일 생성 및 획득
  // -----------------------------

  createFruit(x, y, type) {
    const fruit = this.add.container(x, y);
    const art = this.add.graphics();

    if (type === 'banana') {
      // 바나나
      art.fillStyle(0xffdf45, 1);
      art.fillEllipse(0, 0, 27, 15);
      art.fillStyle(0x8b4f2d, 1);
      art.fillRect(-12, -8, 5, 5);
      art.fillRect(8, 5, 5, 4);
    }

    if (type === 'coconut') {
      // 코코넛
      art.fillStyle(0x8b542e, 1);
      art.fillCircle(0, 0, 14);
      art.fillStyle(0x5a321d, 1);
      art.fillCircle(-4, -4, 2);
      art.fillCircle(4, -4, 2);
      art.fillCircle(0, 4, 2);
    }

    if (type === 'pineapple') {
      // 파인애플
      art.fillStyle(0x65b94a, 1);
      art.fillTriangle(-5, -10, -11, -24, 0, -13);
      art.fillTriangle(0, -10, 3, -27, 6, -12);
      art.fillTriangle(5, -10, 15, -22, 10, -7);

      art.fillStyle(0xffc52e, 1);
      art.fillEllipse(0, 3, 20, 28);

      art.lineStyle(2, 0xb77b18, 1);
      art.beginPath();
      art.moveTo(-7, -5);
      art.lineTo(7, 11);
      art.moveTo(7, -5);
      art.lineTo(-7, 11);
      art.strokePath();
    }

    fruit.add(art);
    fruit.fruitType = type;

    this.tweens.add({
      targets: fruit,
      y: y - 10,
      angle: 8,
      duration: 750,
      yoyo: true,
      repeat: -1
    });

    this.fruits.push(fruit);
  }

  spawnRandomFruit() {
    if (this.gameOver || !this.player) return;

    const available = this.platforms.filter(
      p => p.width > 70 && p.y < this.H - 40
    );

    if (available.length === 0) return;

    const platform = Phaser.Utils.Array.GetRandom(available);

    const x = Phaser.Math.Between(
      Math.ceil(platform.x - platform.width / 2 + 20),
      Math.floor(platform.x + platform.width / 2 - 20)
    );

    const y = platform.y - 35;

    const distance = Phaser.Math.Distance.Between(
      x, y, this.player.x, this.player.y
    );

    if (distance < 100) {
      this.time.delayedCall(700, () => this.spawnRandomFruit());
      return;
    }

    // 바나나가 가장 흔하고 파인애플은 희귀
    const roll = Math.random();

    let type = 'banana';

    if (roll > 0.88) {
      type = 'pineapple';
    } else if (roll > 0.65) {
      type = 'coconut';
    }

    this.createFruit(x, y, type);
  }

  collectFruit(fruit) {
    const points = {
      banana: 5,
      coconut: 3,
      pineapple: 7
    };

    const amount = points[fruit.fruitType];
    const x = fruit.x;
    const y = fruit.y;

    this.addScore(amount);

    const effect = this.add.text(
      x, y - 20, '+' + amount,
      {
        fontSize: '24px',
        color: '#ffe34d',
        fontStyle: 'bold',
        stroke: '#40220e',
        strokeThickness: 4
      }
    ).setOrigin(0.5);

    this.tweens.add({
      targets: effect,
      y: y - 60,
      alpha: 0,
      duration: 700,
      onComplete: () => effect.destroy()
    });

    fruit.destroy();

    this.time.delayedCall(1800, () => {
      this.spawnRandomFruit();
    });
  }

  // -----------------------------
  // 장애물
  // -----------------------------

  startObstacleTimer() {
    this.obstacleTimer = this.time.addEvent({
      delay: this.obstacleDelay,
      callback: this.spawnObstacle,
      callbackScope: this,
      loop: true
    });
  }

  spawnObstacle() {
    if (this.gameOver || !this.player) return;

    const side = Phaser.Math.Between(0, 3);

    let x;
    let y;

    if (side === 0) {
      x = -30;
      y = Phaser.Math.Between(100, this.H - 100);
    } else if (side === 1) {
      x = this.W + 30;
      y = Phaser.Math.Between(100, this.H - 100);
    } else if (side === 2) {
      x = Phaser.Math.Between(30, this.W - 30);
      y = -30;
    } else {
      x = Phaser.Math.Between(30, this.W - 30);
      y = this.H + 30;
    }

    const obstacle = this.add.container(x, y);

    const color = Phaser.Utils.Array.GetRandom([
      0xff5577,
      0xb16bff,
      0xff8844,
      0x58c9ff
    ]);

    obstacle.add([
      this.add.rectangle(0, 0, 27, 27, color),
      this.add.rectangle(-6, -5, 5, 5, 0xffffff),
      this.add.rectangle(6, -5, 5, 5, 0xffffff),
      this.add.rectangle(-6, -5, 2, 2, 0x222222),
      this.add.rectangle(6, -5, 2, 2, 0x222222)
    ]);

    const angle = Phaser.Math.Angle.Between(
      x, y, this.player.x, this.player.y
    );

    const speed =
      Phaser.Math.Between(150, 240) *
      this.obstacleSpeedMultiplier;

    obstacle.velocityX = Math.cos(angle) * speed;
    obstacle.velocityY = Math.sin(angle) * speed;
    obstacle.rotationSpeed = Phaser.Math.FloatBetween(-3, 3);

    this.obstacles.push(obstacle);
  }

  // -----------------------------
  // 랜덤 이벤트
  // -----------------------------

  startEventTimer() {
    this.eventTimer = this.time.addEvent({
      delay: Phaser.Math.Between(12000, 20000),
      callback: () => {
        if (this.gameOver) return;

        if (Math.random() < 0.5) {
          this.startEarthquake();
        } else {
          this.startZeroGravity();
        }

        this.eventTimer.delay = Phaser.Math.Between(15000, 24000);
      },
      loop: true
    });
  }

  startEarthquake() {
    if (this.earthquakeActive || this.gameOver) return;

    this.earthquakeActive = true;

    const duration = Phaser.Math.Between(2000, 4000);

    this.showNotice('EARTHQUAKE!', '#ff7755');
    this.cameras.main.shake(duration, 0.008);

    // 먼지 효과
    const dust = this.add.particles(0, 0, 'dust', {
      x: { min: 0, max: this.W },
      y: this.H - 30,
      speed: { min: 30, max: 120 },
      angle: { min: 220, max: 320 },
      scale: { start: 0.7, end: 0 },
      lifespan: 700,
      quantity: 3,
      frequency: 80,
      tint: 0xd5b18a
    });

    this.time.delayedCall(duration, () => {
      dust.destroy();
      this.earthquakeActive = false;
    });
  }

  startZeroGravity() {
    if (this.zeroGravityActive || this.gameOver) return;

    this.zeroGravityActive = true;

    const duration = Phaser.Math.Between(5000, 10000);

    this.gravity = 350;
    this.jumpPower = -850;

    this.showNotice('ZERO GRAVITY!', '#8ceaff');

    this.cameras.main.flash(350, 100, 180, 255, false);

    const particles = this.add.particles(0, 0, 'spaceDust', {
      x: { min: 0, max: this.W },
      y: { min: 0, max: this.H },
      speed: { min: 10, max: 45 },
      angle: { min: 0, max: 360 },
      scale: { start: 0.6, end: 0 },
      lifespan: 1800,
      quantity: 2,
      frequency: 100,
      tint: 0x9ceaff
    });

    this.time.delayedCall(duration, () => {
      this.gravity = this.normalGravity;
      this.jumpPower = -760;
      this.zeroGravityActive = false;
      particles.destroy();

      this.showNotice('NORMAL GRAVITY', '#ffffff');
    });
  }

  // -----------------------------
  // 점프
  // -----------------------------

  jump() {
    if (this.gameOver || !this.grounded) return;

    this.velocityY = this.jumpPower;
    this.grounded = false;
  }

  // -----------------------------
  // 화면 크기 변경
  // -----------------------------

  handleResize(gameSize) {
    this.W = gameSize.width;
    this.H = gameSize.height;

    this.drawBackground();
    this.createPlatforms();

    this.player.x = Phaser.Math.Clamp(
      this.player.x, 25, this.W - 25
    );

    this.player.y = Math.min(this.player.y, this.H - 80);

    this.themeText.setText(this.currentTheme.name);
  }

  // -----------------------------
  // 게임 업데이트
  // -----------------------------

  update(time, delta) {
    if (this.gameOver) return;

    const dt = Math.min(delta / 1000, 0.04);

    const previousBottom = this.player.y + 18;

    // 좌우 이동
    let move = 0;

    if (this.keys.LEFT.isDown || this.keys.A.isDown) {
      move -= 1;
    }

    if (this.keys.RIGHT.isDown || this.keys.D.isDown) {
      move += 1;
    }

    this.player.x += move * this.playerSpeed * dt;

    this.player.x = Phaser.Math.Clamp(
      this.player.x, 20, this.W - 20
    );

    // 점프 키
    if (
      Phaser.Input.Keyboard.JustDown(this.keys.SPACE) ||
      Phaser.Input.Keyboard.JustDown(this.keys.UP) ||
      Phaser.Input.Keyboard.JustDown(this.keys.W)
    ) {
      this.jump();
    }

    // 중력 적용
    this.velocityY += this.gravity * dt;
    this.player.y += this.velocityY * dt;

    this.grounded = false;

    // 발판 착지
    for (const platform of this.platforms) {
      const platformTop = platform.y - 10;
      const playerBottom = this.player.y + 18;

      const overlapX =
        this.player.x + 15 > platform.x - platform.width / 2 &&
        this.player.x - 15 < platform.x + platform.width / 2;

      if (
        this.velocityY >= 0 &&
        previousBottom <= platformTop &&
        playerBottom >= platformTop &&
        overlapX
      ) {
        this.player.y = platformTop - 18;
        this.velocityY = 0;
        this.grounded = true;
      }
    }

    // 바닥 착지
    if (this.player.y + 18 >= this.H - 25) {
      this.player.y = this.H - 43;
      this.velocityY = 0;
      this.grounded = true;
    }

    // 과일 획득
    this.fruits = this.fruits.filter(fruit => {
      if (!fruit.active) return false;

      const distance = Phaser.Math.Distance.Between(
        this.player.x,
        this.player.y,
        fruit.x,
        fruit.y
      );

      if (distance < 35) {
        this.collectFruit(fruit);
        return false;
      }

      return true;
    });

    // 장애물 이동 및 충돌
    this.obstacles = this.obstacles.filter(obstacle => {
      if (!obstacle.active) return false;

      obstacle.x += obstacle.velocityX * dt;
      obstacle.y += obstacle.velocityY * dt;
      obstacle.rotation += obstacle.rotationSpeed * dt;

      const dx = Math.abs(this.player.x - obstacle.x);
      const dy = Math.abs(this.player.y - obstacle.y);

      if (dx < 29 && dy < 29) {
        this.endGame();
        obstacle.destroy();
        return false;
      }

      if (
        obstacle.x < -100 ||
        obstacle.x > this.W + 100 ||
        obstacle.y < -100 ||
        obstacle.y > this.H + 100
      ) {
        obstacle.destroy();
        return false;
      }

      return true;
    });

    // 화면 아래로 추락
    if (this.player.y > this.H + 80) {
      this.endGame();
    }
  }

  // -----------------------------
  // 게임 종료 및 재시작
  // -----------------------------

  endGame() {
    if (this.gameOver) return;

    this.gameOver = true;

    if (this.obstacleTimer) this.obstacleTimer.remove();
    if (this.scoreTimer) this.scoreTimer.remove();
    if (this.eventTimer) this.eventTimer.remove();

    try {
      if (this.score > this.bestScore) {
        this.bestScore = this.score;
        localStorage.setItem('monkeyBest', String(this.bestScore));
      }
    } catch (error) {}

    const overlay = this.add.rectangle(
      this.W / 2,
      this.H / 2,
      this.W,
      this.H,
      0x000000,
      0.65
    );

    overlay.setScrollFactor(0);

    this.add.text(
      this.W / 2,
      this.H / 2 - 90,
      'GAME OVER',
      {
        fontSize: '48px',
        color: '#ff6688',
        fontStyle: 'bold',
        stroke: '#000000',
        strokeThickness: 5
      }
    ).setOrigin(0.5).setScrollFactor(0);

    this.add.text(
      this.W / 2,
      this.H / 2 - 15,
      'SCORE: ' + this.score,
      {
        fontSize: '30px',
        color: '#ffffff',
        fontStyle: 'bold'
      }
    ).setOrigin(0.5).setScrollFactor(0);

    this.add.text(
      this.W / 2,
      this.H / 2 + 35,
      'BEST: ' + this.bestScore,
      {
        fontSize: '24px',
        color: '#ffe6a3'
      }
    ).setOrigin(0.5).setScrollFactor(0);

    this.add.text(
      this.W / 2,
      this.H / 2 + 105,
      'PRESS ENTER TO RESTART',
      {
        fontSize: '19px',
        color: '#b8d9ff'
      }
    ).setOrigin(0.5).setScrollFactor(0);

    this.input.once('pointerdown', () => {
      this.scene.restart();
    });
  }
}

const config = {
  type: Phaser.AUTO,
  parent: 'game-container',
  backgroundColor: '#10152b',
  pixelArt: true,

  scale: {
    mode: Phaser.Scale.RESIZE,
    autoCenter: Phaser.Scale.CENTER_BOTH,
    width: window.innerWidth,
    height: window.innerHeight
  },

  scene: GameScene
};

new Phaser.Game(config);
