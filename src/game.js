
import Phaser from 'phaser';

class GameScene extends Phaser.Scene {
  constructor() {
    super('GameScene');
  }

  create() {
    this.score = 0;
    this.bestScore = 0;
    this.gameOver = false;

    this.velocityY = 0;
    this.gravity = 1400;
    this.jumpPower = -650;
    this.playerSpeed = 300;
    this.grounded = false;

    this.obstacles = [];
    this.bananas = [];
    this.platforms = [];

    this.difficultyLevel = 1;
    this.obstacleDelay = 1100;
    this.obstacleSpeedMultiplier = 1;

    this.keys = this.input.keyboard.addKeys({
      LEFT: 'LEFT',
      RIGHT: 'RIGHT',
      A: 'A',
      D: 'D',
      SPACE: 'SPACE',
      UP: 'UP',
      W: 'W'
    });

    this.cameras.main.setBackgroundColor('#10152b');

    // 별 배경
    for (let i = 0; i < 85; i++) {
      const star = this.add.circle(
        Phaser.Math.Between(0, 480),
        Phaser.Math.Between(0, 760),
        Phaser.Math.Between(1, 3),
        0xffffff
      );

      star.setAlpha(Phaser.Math.FloatBetween(0.2, 0.8));

      this.tweens.add({
        targets: star,
        alpha: 0.15,
        duration: Phaser.Math.Between(700, 1800),
        yoyo: true,
        repeat: -1
      });
    }

    // 달과 산
    this.add.circle(400, 100, 38, 0xffe6a3);
    this.add.circle(415, 88, 38, 0x10152b);

    const mountains = this.add.graphics();
    mountains.fillStyle(0x182b48, 1);
    mountains.fillTriangle(0, 650, 120, 390, 250, 650);
    mountains.fillTriangle(180, 650, 340, 420, 480, 650);

    // 바닥과 발판
    this.add.rectangle(240, 785, 480, 30, 0x183b3a);

    this.createPlatform(240, 750, 480);
    this.createPlatform(110, 625, 135);
    this.createPlatform(350, 510, 140);
    this.createPlatform(125, 390, 130);
    this.createPlatform(355, 275, 145);
    this.createPlatform(230, 155, 125);

    // 원숭이 캐릭터
    this.player = this.add.container(100, 700);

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

    // 원숭이 꼬리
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

    // 점수 UI
    this.scoreText = this.add.text(18, 18, 'SCORE: 0', {
      fontSize: '23px',
      color: '#ffffff',
      fontStyle: 'bold'
    });

    this.levelText = this.add.text(18, 50, 'LEVEL: 1', {
      fontSize: '16px',
      color: '#8df0a5',
      fontStyle: 'bold'
    });

    this.add.text(18, 73, 'BANANA = +5', {
      fontSize: '14px',
      color: '#ffe16b'
    });

    try {
      this.bestScore = Number(
        localStorage.getItem('monkeyBest') || 0
      );
    } catch (error) {
      this.bestScore = 0;
    }

    this.bestText = this.add.text(
      18, 95, 'BEST: ' + this.bestScore,
      {
        fontSize: '14px',
        color: '#b8d9ff'
      }
    );

    // 모바일 점프 버튼
    this.add.circle(410, 700, 48, 0xffd447, 0.9)
      .setStrokeStyle(4, 0xffffff);

    this.add.text(410, 700, 'JUMP', {
      fontSize: '18px',
      color: '#242424',
      fontStyle: 'bold'
    }).setOrigin(0.5);

    this.add.text(240, 755, 'MOVE: A / D OR ARROWS', {
      fontSize: '13px',
      color: '#ffffff'
    }).setOrigin(0.5);

    this.input.on('pointerdown', (pointer) => {
      if (this.gameOver) {
        this.scene.restart();
        return;
      }

      if (pointer.x > 340 && pointer.y > 620) {
        this.jump();
      }
    });

    // 처음 바나나 하나 생성
    this.spawnRandomBanana();

    // 장애물 타이머
    this.startObstacleTimer();

    // 2초마다 생존 점수 +1
    this.scoreTimer = this.time.addEvent({
      delay: 2000,
      callback: () => {
        if (!this.gameOver) this.addScore(1);
      },
      loop: true
    });
  }

  createPlatform(x, y, width) {
    const platform = this.add.container(x, y);

    platform.add([
      this.add.rectangle(0, 0, width, 20, 0x28745a),
      this.add.rectangle(0, -7, width, 7, 0x73c66b)
    ]);

    this.platforms.push({
      x,
      y,
      width,
      height: 20
    });
  }

  jump() {
    if (this.gameOver || !this.grounded) return;

    this.velocityY = this.jumpPower;
    this.grounded = false;
  }

  addScore(amount) {
    this.score += amount;
    this.scoreText.setText('SCORE: ' + this.score);
    this.updateDifficulty();
  }

  updateDifficulty() {
    const newLevel = Math.min(
      10,
      1 + Math.floor(this.score / 15)
    );

    if (newLevel !== this.difficultyLevel) {
      this.difficultyLevel = newLevel;

      this.levelText.setText('LEVEL: ' + newLevel);
      this.cameras.main.shake(120, 0.002);

      const notice = this.add.text(
        240, 250, 'LEVEL ' + newLevel + '!',
        {
          fontSize: '30px',
          color: '#ffe16b',
          fontStyle: 'bold',
          stroke: '#40220e',
          strokeThickness: 5
        }
      ).setOrigin(0.5);

      this.tweens.add({
        targets: notice,
        y: 210,
        alpha: 0,
        duration: 900,
        onComplete: () => notice.destroy()
      });

      this.obstacleDelay = Math.max(
        420,
        1100 - (newLevel - 1) * 75
      );

      this.obstacleSpeedMultiplier =
        1 + (newLevel - 1) * 0.13;

      if (this.obstacleTimer) {
        this.obstacleTimer.remove();
      }

      this.startObstacleTimer();
    }
  }

  startObstacleTimer() {
    this.obstacleTimer = this.time.addEvent({
      delay: this.obstacleDelay,
      callback: this.spawnObstacle,
      callbackScope: this,
      loop: true
    });
  }

  // 바나나 그리기
  createBanana(x, y) {
    const banana = this.add.container(x, y);
    const art = this.add.graphics();

    // Phaser.Geom.Point 대신 일반 좌표 객체 사용
    art.fillStyle(0xffdf45, 1);

    art.fillPoints([
      { x: -10, y: -10 },
      { x: -3, y: -15 },
      { x: 5, y: -13 },
      { x: 12, y: -5 },
      { x: 14, y: 4 },
      { x: 8, y: 12 },
      { x: 0, y: 14 },
      { x: -7, y: 10 },
      { x: 1, y: 7 },
      { x: 7, y: 2 },
      { x: 5, y: -5 },
      { x: 0, y: -9 }
    ], true);

    art.fillStyle(0x8b4f2d, 1);
    art.fillRect(-12, -12, 5, 4);
    art.fillRect(7, 10, 5, 4);

    banana.add(art);

    this.tweens.add({
      targets: banana,
      y: y - 9,
      angle: 8,
      duration: 700,
      yoyo: true,
      repeat: -1
    });

    this.bananas.push(banana);
  }

  // 무작위 발판에 바나나 생성
  spawnRandomBanana() {
    if (this.gameOver || !this.player) return;

    const availablePlatforms = this.platforms.filter(
      platform => platform.width > 50
    );

    const platform = Phaser.Utils.Array.GetRandom(
      availablePlatforms
    );

    const x = Phaser.Math.Between(
      Math.ceil(platform.x - platform.width / 2 + 20),
      Math.floor(platform.x + platform.width / 2 - 20)
    );

    const y = platform.y - 35;

    // 원숭이와 너무 가까운 위치는 피하기
    const distance = Phaser.Math.Distance.Between(
      x, y,
      this.player.x, this.player.y
    );

    if (distance < 100) {
      this.time.delayedCall(500, () => {
        this.spawnRandomBanana();
      });
      return;
    }

    this.createBanana(x, y);
  }

  // 장애물 생성
  spawnObstacle() {
    if (this.gameOver || !this.player) return;

    const side = Phaser.Math.Between(0, 3);
    let x, y;

    if (side === 0) {
      x = -30;
      y = Phaser.Math.Between(100, 700);
    } else if (side === 1) {
      x = 510;
      y = Phaser.Math.Between(100, 700);
    } else if (side === 2) {
      x = Phaser.Math.Between(30, 450);
      y = -30;
    } else {
      x = Phaser.Math.Between(30, 450);
      y = 830;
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
      x, y,
      this.player.x, this.player.y
    );

    const speed =
      Phaser.Math.Between(180, 290) *
      this.obstacleSpeedMultiplier;

    obstacle.velocityX = Math.cos(angle) * speed;
    obstacle.velocityY = Math.sin(angle) * speed;
    obstacle.rotationSpeed = Phaser.Math.FloatBetween(-3, 3);

    this.obstacles.push(obstacle);
  }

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
      this.player.x, 20, 460
    );

    // 점프
    if (
      Phaser.Input.Keyboard.JustDown(this.keys.SPACE) ||
      Phaser.Input.Keyboard.JustDown(this.keys.UP) ||
      Phaser.Input.Keyboard.JustDown(this.keys.W)
    ) {
      this.jump();
    }

    // 중력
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
    if (this.player.y + 18 >= 770) {
      this.player.y = 752;
      this.velocityY = 0;
      this.grounded = true;
    }

    // 바나나 획득
    this.bananas = this.bananas.filter((banana) => {
      if (!banana.active) return false;

      const distance = Phaser.Math.Distance.Between(
        this.player.x,
        this.player.y,
        banana.x,
        banana.y
      );

      if (distance < 34) {
        this.addScore(5);

        const effect = this.add.text(
          banana.x,
          banana.y - 20,
          '+5',
          {
            fontSize: '22px',
            color: '#ffe34d',
            fontStyle: 'bold',
            stroke: '#5a3020',
            strokeThickness: 4
          }
        ).setOrigin(0.5);

        this.tweens.add({
          targets: effect,
          y: effect.y - 45,
          alpha: 0,
          duration: 650,
          onComplete: () => effect.destroy()
        });

        // 바나나 제거
        banana.destroy();

        // 2초 후 새로운 바나나 생성
        this.time.delayedCall(2000, () => {
          this.spawnRandomBanana();
        });

        return false;
      }

      return true;
    });

    // 장애물 이동 및 충돌
    this.obstacles = this.obstacles.filter((obstacle) => {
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
        obstacle.x < -80 ||
        obstacle.x > 560 ||
        obstacle.y < -80 ||
        obstacle.y > 880
      ) {
        obstacle.destroy();
        return false;
      }

      return true;
    });

    // 추락하면 게임 종료
    if (this.player.y > 850) {
      this.endGame();
    }
  }

  endGame() {
    if (this.gameOver) return;

    this.gameOver = true;

    if (this.obstacleTimer) this.obstacleTimer.remove();
    if (this.scoreTimer) this.scoreTimer.remove();

    if (this.score > this.bestScore) {
      this.bestScore = this.score;

      try {
        localStorage.setItem(
          'monkeyBest',
          String(this.bestScore)
        );
      } catch (error) {}
    }

    this.add.rectangle(
      240, 400, 400, 250, 0x080d1d, 0.95
    );

    this.add.text(240, 335, 'GAME OVER', {
      fontSize: '38px',
      color: '#ff6688',
      fontStyle: 'bold'
    }).setOrigin(0.5);

    this.add.text(
      240, 405, 'SCORE: ' + this.score,
      {
        fontSize: '25px',
        color: '#ffffff'
      }
    ).setOrigin(0.5);

    this.add.text(
      240, 450, 'BEST: ' + this.bestScore,
      {
        fontSize: '20px',
        color: '#ffe6a3'
      }
    ).setOrigin(0.5);

    this.add.text(
      240, 500, 'CLICK OR PRESS TO RESTART',
      {
        fontSize: '15px',
        color: '#b8d9ff'
      }
    ).setOrigin(0.5);
  }
}

const config = {
  type: Phaser.AUTO,
  width: 480,
  height: 800,
  backgroundColor: '#10152b',
  pixelArt: true,
  scale: {
    mode: Phaser.Scale.FIT,
    autoCenter: Phaser.Scale.CENTER_BOTH
  },
  scene: GameScene
};

new Phaser.Game(config);
