import React, { useState, useEffect, useCallback } from 'react';

const CELL_SIZE = 20;
const GRID_WIDTH = 28;
const GRID_HEIGHT = 31;

const MAZE = [
  "############################",
  "#............##............#",
  "#.####.#####.##.#####.####.#",
  "#O####.#####.##.#####.####O#",
  "#.####.#####.##.#####.####.#",
  "#..........................#",
  "#.####.##.########.##.####.#",
  "#.####.##.########.##.####.#",
  "#......##....##....##......#",
  "######.##### ## #####.######",
  "######.##### ## #####.######",
  "######.##          ##.######",
  "######.## ###  ### ##.######",
  "######.## #      # ##.######",
  "      .   #      #   .      ",
  "######.## #      # ##.######",
  "######.## ######## ##.######",
  "######.##          ##.######",
  "######.## ######## ##.######",
  "######.## ######## ##.######",
  "#............##............#",
  "#.####.#####.##.#####.####.#",
  "#.####.#####.##.#####.####.#",
  "#O..##.......  .......##..O#",
  "###.##.##.########.##.##.###",
  "###.##.##.########.##.##.###",
  "#......##....##....##......#",
  "#.##########.##.##########.#",
  "#.##########.##.##########.#",
  "#..........................#",
  "############################"
];

const PacmanGame = () => {
  const [pacman, setPacman] = useState({ x: 14, y: 23, dir: 'RIGHT' });
  const [ghosts, setGhosts] = useState([
    { x: 13, y: 14, color: '#B4A7D6', dir: 'LEFT', name: '♡' },
    { x: 14, y: 14, color: '#FFD4E5', dir: 'RIGHT', name: '☆' },
    { x: 13, y: 15, color: '#B8E0D2', dir: 'UP', name: '♪' },
    { x: 14, y: 15, color: '#FFDAB9', dir: 'DOWN', name: '◇' }
  ]);
  const [dots, setDots] = useState(() => {
    const d = [];
    for (let y = 0; y < GRID_HEIGHT; y++) {
      for (let x = 0; x < GRID_WIDTH; x++) {
        if (MAZE[y][x] === '.' || MAZE[y][x] === 'O') {
          d.push({ x, y, power: MAZE[y][x] === 'O' });
        }
      }
    }
    return d;
  });
  const [fruits, setFruits] = useState([
    { x: 14, y: 17, emoji: '🍓', points: 100, visible: true },
    { x: 1, y: 1, emoji: '🍒', points: 300, visible: false },
    { x: 26, y: 1, emoji: '🍑', points: 500, visible: false },
    { x: 1, y: 29, emoji: '🍇', points: 700, visible: false },
    { x: 26, y: 29, emoji: '🍉', points: 1000, visible: false }
  ]);
  const [score, setScore] = useState(0);
  const [gameOver, setGameOver] = useState(false);
  const [powerMode, setPowerMode] = useState(false);
  const [nextDir, setNextDir] = useState('RIGHT');
  const [gameStarted, setGameStarted] = useState(false);
  const [countdown, setCountdown] = useState(null);
  
  const audioContext = React.useRef(null);
  
  const playChompSound = () => {
    if (!audioContext.current) {
      audioContext.current = new (window.AudioContext || window.webkitAudioContext)();
    }
    const ctx = audioContext.current;
    const oscillator = ctx.createOscillator();
    const gainNode = ctx.createGain();
    
    oscillator.connect(gainNode);
    gainNode.connect(ctx.destination);
    
    oscillator.frequency.value = 800;
    oscillator.type = 'sine';
    gainNode.gain.setValueAtTime(0.3, ctx.currentTime);
    gainNode.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.1);
    
    oscillator.start(ctx.currentTime);
    oscillator.stop(ctx.currentTime + 0.1);
  };
  
  const playFruitSound = () => {
    if (!audioContext.current) {
      audioContext.current = new (window.AudioContext || window.webkitAudioContext)();
    }
    const ctx = audioContext.current;
    const oscillator = ctx.createOscillator();
    const gainNode = ctx.createGain();
    
    oscillator.connect(gainNode);
    gainNode.connect(ctx.destination);
    
    oscillator.frequency.value = 1200;
    oscillator.type = 'sine';
    gainNode.gain.setValueAtTime(0.4, ctx.currentTime);
    gainNode.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.3);
    
    oscillator.start(ctx.currentTime);
    oscillator.frequency.exponentialRampToValueAtTime(1600, ctx.currentTime + 0.15);
    oscillator.stop(ctx.currentTime + 0.3);
  };

  const isWall = (x, y) => {
    if (y < 0 || y >= GRID_HEIGHT || x < 0 || x >= GRID_WIDTH) return true;
    return MAZE[y][x] === '#';
  };

  const movePacman = useCallback(() => {
    if (gameOver || !gameStarted || countdown !== null) return;

    setPacman(prev => {
      let newX = prev.x;
      let newY = prev.y;
      let dir = prev.dir;

      const tryDir = nextDir;
      let testX = prev.x;
      let testY = prev.y;

      if (tryDir === 'UP') testY--;
      else if (tryDir === 'DOWN') testY++;
      else if (tryDir === 'LEFT') testX--;
      else if (tryDir === 'RIGHT') testX++;

      if (!isWall(testX, testY)) {
        dir = tryDir;
        newX = testX;
        newY = testY;
      } else {
        if (dir === 'UP') newY--;
        else if (dir === 'DOWN') newY++;
        else if (dir === 'LEFT') newX--;
        else if (dir === 'RIGHT') newX++;

        if (isWall(newX, newY)) {
          return prev;
        }
      }

      if (newX < 0) newX = GRID_WIDTH - 1;
      if (newX >= GRID_WIDTH) newX = 0;

      return { x: newX, y: newY, dir };
    });
  }, [gameOver, nextDir, gameStarted, countdown]);

  const moveGhosts = useCallback(() => {
    if (gameOver || !gameStarted || countdown !== null) return;

    setGhosts(prev => prev.map(ghost => {
      const dirs = ['UP', 'DOWN', 'LEFT', 'RIGHT'];
      const possible = dirs.filter(d => {
        let testX = ghost.x;
        let testY = ghost.y;
        if (d === 'UP') testY--;
        else if (d === 'DOWN') testY++;
        else if (d === 'LEFT') testX--;
        else if (d === 'RIGHT') testX++;
        return !isWall(testX, testY);
      });

      let newDir = ghost.dir;
      if (possible.length > 0 && Math.random() < 0.3) {
        newDir = possible[Math.floor(Math.random() * possible.length)];
      } else if (!possible.includes(ghost.dir)) {
        newDir = possible[Math.floor(Math.random() * possible.length)];
      }

      let newX = ghost.x;
      let newY = ghost.y;

      if (newDir === 'UP') newY--;
      else if (newDir === 'DOWN') newY++;
      else if (newDir === 'LEFT') newX--;
      else if (newDir === 'RIGHT') newX++;

      if (isWall(newX, newY)) return ghost;

      if (newX < 0) newX = GRID_WIDTH - 1;
      if (newX >= GRID_WIDTH) newX = 0;

      return { ...ghost, x: newX, y: newY, dir: newDir };
    }));
  }, [gameOver, gameStarted, countdown]);

  useEffect(() => {
    if (!gameStarted || countdown !== null) return;
    
    const dotEaten = dots.find(d => d.x === pacman.x && d.y === pacman.y);
    if (dotEaten) {
      setDots(prev => prev.filter(d => !(d.x === pacman.x && d.y === pacman.y)));
      setScore(prev => prev + (dotEaten.power ? 50 : 10));
      playChompSound();
      if (dotEaten.power) {
        setPowerMode(true);
        setTimeout(() => setPowerMode(false), 5000);
      }
    }
    
    const fruitEaten = fruits.find(f => f.visible && f.x === pacman.x && f.y === pacman.y);
    if (fruitEaten) {
      setFruits(prev => prev.map(f => 
        f.x === pacman.x && f.y === pacman.y ? { ...f, visible: false } : f
      ));
      setScore(prev => prev + fruitEaten.points);
      playFruitSound();
      
      const nextFruit = fruits.find(f => !f.visible);
      if (nextFruit) {
        setTimeout(() => {
          setFruits(prev => prev.map(f => 
            f.emoji === nextFruit.emoji ? { ...f, visible: true } : f
          ));
        }, 5000);
      }
    }

    const ghostCollision = ghosts.find(g => g.x === pacman.x && g.y === pacman.y);
    if (ghostCollision) {
      if (powerMode) {
        setScore(prev => prev + 200);
        setGhosts(prev => prev.map(g => 
          g.x === pacman.x && g.y === pacman.y ? { ...g, x: 14, y: 14 } : g
        ));
      } else {
        setGameOver(true);
      }
    }

    if (dots.length === 0) {
      setGameOver(true);
    }
  }, [pacman, dots, ghosts, powerMode, fruits, gameStarted, countdown]);

  useEffect(() => {
    const interval = setInterval(movePacman, 150);
    return () => clearInterval(interval);
  }, [movePacman]);

  useEffect(() => {
    const interval = setInterval(moveGhosts, 200);
    return () => clearInterval(interval);
  }, [moveGhosts]);

  useEffect(() => {
    const handleKey = (e) => {
      if (e.key === 'ArrowUp') setNextDir('UP');
      else if (e.key === 'ArrowDown') setNextDir('DOWN');
      else if (e.key === 'ArrowLeft') setNextDir('LEFT');
      else if (e.key === 'ArrowRight') setNextDir('RIGHT');
      e.preventDefault();
    };

    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, []);

  const restart = () => {
    setPacman({ x: 14, y: 23, dir: 'RIGHT' });
    setGhosts([
      { x: 13, y: 14, color: '#B4A7D6', dir: 'LEFT', name: '♡' },
      { x: 14, y: 14, color: '#FFD4E5', dir: 'RIGHT', name: '☆' },
      { x: 13, y: 15, color: '#B8E0D2', dir: 'UP', name: '♪' },
      { x: 14, y: 15, color: '#FFDAB9', dir: 'DOWN', name: '◇' }
    ]);
    const d = [];
    for (let y = 0; y < GRID_HEIGHT; y++) {
      for (let x = 0; x < GRID_WIDTH; x++) {
        if (MAZE[y][x] === '.' || MAZE[y][x] === 'O') {
          d.push({ x, y, power: MAZE[y][x] === 'O' });
        }
      }
    }
    setDots(d);
    setFruits([
      { x: 14, y: 17, emoji: '🍓', points: 100, visible: true },
      { x: 1, y: 1, emoji: '🍒', points: 300, visible: false },
      { x: 26, y: 1, emoji: '🍑', points: 500, visible: false },
      { x: 1, y: 29, emoji: '🍇', points: 700, visible: false },
      { x: 26, y: 29, emoji: '🍉', points: 1000, visible: false }
    ]);
    setScore(0);
    setGameOver(false);
    setPowerMode(false);
    setNextDir('RIGHT');
    setGameStarted(false);
    setCountdown(null);
  };
  
  const startGame = () => {
    setCountdown(3);
    const countInterval = setInterval(() => {
      setCountdown(prev => {
        if (prev === 1) {
          clearInterval(countInterval);
          setTimeout(() => {
            setCountdown(null);
            setGameStarted(true);
          }, 1000);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
  };

  return (
    <div className="flex flex-col items-center justify-center min-h-screen p-4" style={{ 
      background: 'linear-gradient(135deg, #ffc4e1 0%, #e8f5e9 50%, #ffc4e1 100%)'
    }}>
      <div className="mb-6 text-center">
        <h1 className="text-4xl font-bold mb-2" style={{ 
          color: '#ff69b4',
          textShadow: '2px 2px 4px rgba(0,0,0,0.1)',
          fontFamily: 'Comic Sans MS, cursive'
        }}>
          ✿ Pink Pacman ✿
        </h1>
        <div className="text-2xl font-bold" style={{ color: '#4a9d6f' }}>
          Score: {score} ★
          {powerMode && <span className="ml-4 animate-pulse" style={{ color: '#ff69b4' }}>✨ SUPER POWER! ✨</span>}
        </div>
      </div>
      
      <div 
        className="relative shadow-2xl"
        style={{ 
          width: GRID_WIDTH * CELL_SIZE, 
          height: GRID_HEIGHT * CELL_SIZE,
          background: 'linear-gradient(180deg, #e8f5e9 0%, #c8e6c9 100%)',
          border: '6px solid #ff69b4',
          borderRadius: '20px',
          boxShadow: '0 10px 30px rgba(255, 105, 180, 0.3)'
        }}
      >
        {MAZE.map((row, y) => 
          row.split('').map((cell, x) => {
            if (cell === '#') {
              return (
                <div
                  key={`${x}-${y}`}
                  style={{
                    position: 'absolute',
                    left: x * CELL_SIZE,
                    top: y * CELL_SIZE,
                    width: CELL_SIZE,
                    height: CELL_SIZE,
                    background: 'linear-gradient(135deg, #81c784 0%, #66bb6a 100%)',
                    borderRadius: '3px',
                    boxShadow: 'inset 0 1px 2px rgba(255,255,255,0.3)'
                  }}
                />
              );
            }
            return null;
          })
        )}

        {dots.map((dot, i) => (
          <div
            key={i}
            className="absolute rounded-full"
            style={{
              left: dot.x * CELL_SIZE + (dot.power ? CELL_SIZE / 4 : CELL_SIZE / 2 - 3),
              top: dot.y * CELL_SIZE + (dot.power ? CELL_SIZE / 4 : CELL_SIZE / 2 - 3),
              width: dot.power ? CELL_SIZE / 2 : 6,
              height: dot.power ? CELL_SIZE / 2 : 6,
              background: dot.power ? 
                'radial-gradient(circle, #ff1493 0%, #c71585 100%)' : 
                'radial-gradient(circle, #ff1493 0%, #ff69b4 100%)',
              boxShadow: dot.power ? '0 0 10px rgba(255, 20, 147, 0.6)' : '0 0 3px rgba(255, 20, 147, 0.4)',
              animation: dot.power ? 'pulse 1s infinite' : 'none'
            }}
          />
        ))}
        
        {fruits.filter(f => f.visible).map((fruit, i) => (
          <div
            key={i}
            className="absolute flex items-center justify-center"
            style={{
              left: fruit.x * CELL_SIZE,
              top: fruit.y * CELL_SIZE,
              width: CELL_SIZE,
              height: CELL_SIZE,
              fontSize: '16px',
              animation: 'pulse 1.5s infinite',
              filter: 'drop-shadow(0 0 4px rgba(255, 105, 180, 0.6))'
            }}
          >
            {fruit.emoji}
          </div>
        ))}

        <div
          className="absolute"
          style={{
            left: pacman.x * CELL_SIZE + 1,
            top: pacman.y * CELL_SIZE + 1,
            width: CELL_SIZE - 2,
            height: CELL_SIZE - 2
          }}
        >
          {/* Main body - light pink circle */}
          <div style={{
            width: '100%',
            height: '100%',
            background: 'radial-gradient(circle, #ffb3d9 0%, #ff69b4 100%)',
            borderRadius: '50%',
            boxShadow: '0 0 10px rgba(255, 105, 180, 0.5), inset -2px -2px 4px rgba(0,0,0,0.1)',
            position: 'absolute'
          }} />
          
          {/* Mouth opening - creates the eating effect */}
          <div style={{
            position: 'absolute',
            width: '100%',
            height: '100%',
            background: 'transparent',
            clipPath: pacman.dir === 'RIGHT' ? 'polygon(100% 50%, 50% 30%, 50% 70%)' :
                      pacman.dir === 'LEFT' ? 'polygon(0 50%, 50% 30%, 50% 70%)' :
                      pacman.dir === 'UP' ? 'polygon(50% 0, 30% 50%, 70% 50%)' :
                      'polygon(50% 100%, 30% 50%, 70% 50%)',
            background: 'radial-gradient(circle, #e8f5e9 0%, #c8e6c9 100%)',
            transition: 'all 0.1s ease'
          }} />
          
          {/* Dark pink flower on head */}
          <div style={{
            position: 'absolute',
            width: '6px',
            height: '6px',
            left: pacman.dir === 'RIGHT' ? '4px' :
                  pacman.dir === 'LEFT' ? '8px' :
                  '7px',
            top: pacman.dir === 'UP' ? '8px' :
                 pacman.dir === 'DOWN' ? '4px' :
                 '2px',
            transform: pacman.dir === 'RIGHT' ? 'rotate(-45deg)' :
                      pacman.dir === 'LEFT' ? 'rotate(45deg)' :
                      pacman.dir === 'UP' ? 'rotate(0deg)' :
                      'rotate(180deg)',
            transition: 'all 0.1s ease'
          }}>
            {/* Flower petals */}
            <div style={{
              position: 'absolute',
              width: '3px',
              height: '3px',
              background: '#ff1493',
              borderRadius: '50% 50% 0 50%',
              transform: 'rotate(0deg)',
              left: '1.5px',
              top: '0'
            }} />
            <div style={{
              position: 'absolute',
              width: '3px',
              height: '3px',
              background: '#ff1493',
              borderRadius: '50% 50% 50% 0',
              transform: 'rotate(90deg)',
              left: '3px',
              top: '1.5px'
            }} />
            <div style={{
              position: 'absolute',
              width: '3px',
              height: '3px',
              background: '#ff1493',
              borderRadius: '0 50% 50% 50%',
              transform: 'rotate(180deg)',
              left: '1.5px',
              top: '3px'
            }} />
            <div style={{
              position: 'absolute',
              width: '3px',
              height: '3px',
              background: '#ff1493',
              borderRadius: '50% 0 50% 50%',
              transform: 'rotate(270deg)',
              left: '0',
              top: '1.5px'
            }} />
            {/* Flower center */}
            <div style={{
              position: 'absolute',
              width: '2px',
              height: '2px',
              background: '#c71585',
              borderRadius: '50%',
              left: '2px',
              top: '2px'
            }} />
          </div>
        </div>

        {ghosts.map((ghost, i) => (
          <div
            key={i}
            className="absolute flex items-center justify-center"
            style={{
              left: ghost.x * CELL_SIZE + 1,
              top: ghost.y * CELL_SIZE + 1,
              width: CELL_SIZE - 2,
              height: CELL_SIZE - 2,
              background: powerMode ? 
                'radial-gradient(circle, #b39ddb 0%, #9575cd 100%)' : 
                `radial-gradient(circle, ${ghost.color} 0%, ${ghost.color}dd 100%)`,
              borderRadius: '50% 50% 48% 48%',
              boxShadow: powerMode ? 
                '0 0 8px rgba(149, 117, 205, 0.5), inset 0 2px 4px rgba(255,255,255,0.3)' :
                `0 0 8px ${ghost.color}88, inset 0 2px 4px rgba(255,255,255,0.3)`,
              transition: 'all 0.3s ease',
              fontSize: '12px',
              fontWeight: 'bold'
            }}
          >
            {!powerMode && <span style={{ marginTop: '-2px' }}>{ghost.name}</span>}
            <div className="absolute" style={{ 
              top: '30%', 
              left: '25%', 
              width: '3px', 
              height: '3px', 
              background: powerMode ? '#fff' : '#2c3e50',
              borderRadius: '50%'
            }} />
            <div className="absolute" style={{ 
              top: '30%', 
              right: '25%', 
              width: '3px', 
              height: '3px', 
              background: powerMode ? '#fff' : '#2c3e50',
              borderRadius: '50%'
            }} />
          </div>
        ))}

        {!gameStarted && !gameOver && (
          <div className="absolute inset-0 flex items-center justify-center" style={{
            background: 'rgba(255, 192, 203, 0.95)',
            borderRadius: '14px'
          }}>
            <div className="text-center p-6" style={{
              background: 'white',
              borderRadius: '20px',
              border: '4px solid #ff69b4',
              boxShadow: '0 10px 30px rgba(0,0,0,0.2)'
            }}>
              <div className="text-5xl mb-4">🌸</div>
              <div className="text-4xl font-bold mb-4" style={{ 
                color: '#ff69b4',
                fontFamily: 'Comic Sans MS, cursive'
              }}>
                Ready to Play?
              </div>
              <button
                onClick={startGame}
                className="px-8 py-3 rounded-full font-bold text-white text-lg transition-transform hover:scale-105"
                style={{ 
                  background: 'linear-gradient(135deg, #ff69b4 0%, #ff1493 100%)',
                  boxShadow: '0 4px 15px rgba(255, 105, 180, 0.4)',
                  fontFamily: 'Comic Sans MS, cursive'
                }}
              >
                ♡ Start Game ♡
              </button>
            </div>
          </div>
        )}
        
        {countdown !== null && (
          <div className="absolute inset-0 flex items-center justify-center" style={{
            background: 'rgba(255, 192, 203, 0.9)',
            borderRadius: '14px'
          }}>
            <div className="text-center">
              <div className="text-8xl font-bold animate-pulse" style={{ 
                color: countdown === 0 ? '#4a9d6f' : '#ff69b4',
                fontFamily: 'Comic Sans MS, cursive',
                textShadow: '0 0 20px rgba(255, 105, 180, 0.5)'
              }}>
                {countdown === 0 ? 'GO! ✨' : countdown}
              </div>
            </div>
          </div>
        )}

        {gameOver && (
          <div className="absolute inset-0 flex items-center justify-center" style={{
            background: 'rgba(255, 192, 203, 0.95)',
            borderRadius: '14px'
          }}>
            <div className="text-center p-6" style={{
              background: 'white',
              borderRadius: '20px',
              border: '4px solid #ff69b4',
              boxShadow: '0 10px 30px rgba(0,0,0,0.2)'
            }}>
              <div className="text-5xl mb-4">
                {dots.length === 0 ? '🎉' : '💫'}
              </div>
              <div className="text-4xl font-bold mb-2" style={{ 
                color: '#ff69b4',
                fontFamily: 'Comic Sans MS, cursive'
              }}>
                {dots.length === 0 ? 'You Win! ✨' : 'Game Over! 💕'}
              </div>
              <div className="text-2xl mb-4" style={{ color: '#4a9d6f' }}>
                Final Score: {score} ★
              </div>
              <button
                onClick={restart}
                className="px-8 py-3 rounded-full font-bold text-white text-lg transition-transform hover:scale-105"
                style={{ 
                  background: 'linear-gradient(135deg, #ff69b4 0%, #ff1493 100%)',
                  boxShadow: '0 4px 15px rgba(255, 105, 180, 0.4)',
                  fontFamily: 'Comic Sans MS, cursive'
                }}
              >
                ♡ Play Again ♡
              </button>
            </div>
          </div>
        )}
      </div>

      <div className="mt-6 text-center" style={{ 
        color: '#4a9d6f',
        fontFamily: 'Comic Sans MS, cursive',
        fontWeight: 'bold'
      }}>
        <p className="mb-2 text-lg">🎮 Use Arrow Keys to move!</p>
        <p className="text-sm opacity-80">✨ Collect all the dots and avoid the ghosts! ✨</p>
        <p className="text-sm opacity-80">💖 Power pellets let you catch ghosts for bonus points! 💖</p>
        <p className="text-sm opacity-80">🍓 Collect fruits for extra points: 🍓100 🍒300 🍑500 🍇700 🍉1000!</p>
      </div>

      <style>{`
        @keyframes pulse {
          0%, 100% { transform: scale(1); opacity: 1; }
          50% { transform: scale(1.2); opacity: 0.8; }
        }
      `}</style>
    </div>
  );
};

export default PacmanGame;