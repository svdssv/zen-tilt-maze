
import React, { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import { BALL_RADIUS, FRICTION, ACCEL_FACTOR, MAX_VELOCITY, LEVELS } from './constants.js';
import { getLevelEncouragement } from './geminiService.js';

const BASE_WIDTH = 400;
const BASE_HEIGHT = 700;

const translations = {
  en: {
    title: "Zen Maze", level: "Level", startTitle: "Ready?", startDesc: "Experience balance. Guide to portal.", startBtn: "START", 
    wonTitle: "HARMONY", lostTitle: "LOST", nextBtn: "NEXT", retryBtn: "RETRY", portal: "Portal", void: "Void", wall: "Wall", denied: "Sensor Denied", initialHint: "Tilt to begin"
  },
  zh: {
    title: "禅意迷宫", level: "等级", startTitle: "开始旅程", startDesc: "体验平衡的和谐。引导球体进入传送门。", startBtn: "进入", 
    wonTitle: "达成和谐", lostTitle: "失去平衡", nextBtn: "下一关", retryBtn: "重试", portal: "传送门", void: "虚空", wall: "墙壁", denied: "未获得传感器权限", initialHint: "倾斜手机开始"
  }
};

const App = () => {
  const [lang, setLang] = useState('zh');
  const [gameState, setGameState] = useState({
    ballPos: { x: 40, y: 40 }, ballVel: { x: 0, y: 0 }, status: 'idle', level: 0, score: 0
  });

  const t = translations[lang];
  const [encouragement, setEncouragement] = useState(t.initialHint);
  const [hasSensorPermission, setHasSensorPermission] = useState(null);
  
  const containerRef = useRef(null);
  const tiltRef = useRef({ x: 0, y: 0 });
  const requestRef = useRef();
  const stateRef = useRef(gameState);
  const langRef = useRef(lang);

  useEffect(() => { stateRef.current = gameState; }, [gameState]);
  useEffect(() => { langRef.current = lang; }, [lang]);

  const getScale = useCallback(() => {
    if (!containerRef.current) return { sx: 1, sy: 1 };
    const { width, height } = containerRef.current.getBoundingClientRect();
    return { sx: width / BASE_WIDTH, sy: height / BASE_HEIGHT };
  }, []);

  const initGame = (levelIdx) => {
    setGameState(prev => ({
      ...prev, ballPos: { x: 40, y: 40 }, ballVel: { x: 0, y: 0 }, status: 'playing', level: levelIdx
    }));
  };

  const handleOrientation = (event) => {
    tiltRef.current = { x: event.gamma || 0, y: event.beta || 0 };
  };

  const requestPermission = async () => {
    const DeviceOrient = window.DeviceOrientationEvent;
    if (typeof DeviceOrient?.requestPermission === 'function') {
      try {
        const permission = await DeviceOrient.requestPermission();
        if (permission === 'granted') {
          window.addEventListener('deviceorientation', handleOrientation);
          setHasSensorPermission(true);
          initGame(0);
        } else {
          setHasSensorPermission(false);
        }
      } catch (e) { setHasSensorPermission(false); }
    } else {
      window.addEventListener('deviceorientation', handleOrientation);
      setHasSensorPermission(true);
      initGame(0);
    }
  };

  const updatePhysics = useCallback(() => {
    const s = stateRef.current;
    if (s.status !== 'playing' || !containerRef.current) return;

    const { width, height } = containerRef.current.getBoundingClientRect();
    const { sx, sy } = getScale();
    const currentLevel = LEVELS[s.level % LEVELS.length];
    
    let { x, y } = s.ballPos;
    let { x: vx, y: vy } = s.ballVel;

    vx += tiltRef.current.x * ACCEL_FACTOR;
    vy += (tiltRef.current.y - 45) * ACCEL_FACTOR; 
    vx *= FRICTION; vy *= FRICTION;
    vx = Math.max(-MAX_VELOCITY, Math.min(MAX_VELOCITY, vx));
    vy = Math.max(-MAX_VELOCITY, Math.min(MAX_VELOCITY, vy));

    let nextX = x + vx;
    let nextY = y + vy;

    currentLevel.walls.forEach(wall => {
      const wx = wall.x * sx; const wy = wall.y * sy; const ww = wall.width * sx; const wh = wall.height * sy;
      if (nextX + BALL_RADIUS > wx && nextX - BALL_RADIUS < wx + ww && nextY + BALL_RADIUS > wy && nextY - BALL_RADIUS < wy + wh) {
        if (x + BALL_RADIUS <= wx || x - BALL_RADIUS >= wx + ww) { vx *= -0.4; nextX = x; }
        if (y + BALL_RADIUS <= wy || y - BALL_RADIUS >= wy + wh) { vy *= -0.4; nextY = y; }
      }
    });

    if (nextX < BALL_RADIUS) { nextX = BALL_RADIUS; vx *= -0.4; }
    if (nextX > width - BALL_RADIUS) { nextX = width - BALL_RADIUS; vx *= -0.4; }
    if (nextY < BALL_RADIUS) { nextY = BALL_RADIUS; vy *= -0.4; }
    if (nextY > height - BALL_RADIUS) { nextY = height - BALL_RADIUS; vy *= -0.4; }

    let win = false; let lose = false;
    currentLevel.holes.forEach(hole => {
      const hx = hole.x * sx; const hy = hole.y * sy; const hr = hole.radius * Math.min(sx, sy);
      const dist = Math.sqrt(Math.pow(nextX - hx, 2) + Math.pow(nextY - hy, 2));
      if (dist < hr) { if (hole.type === 'goal') win = true; else lose = true; }
    });

    if (win) {
      setGameState(st => ({ ...st, status: 'won' }));
      getLevelEncouragement(s.level + 1, 'won', langRef.current).then(setEncouragement);
    } else if (lose) {
      setGameState(st => ({ ...st, status: 'lost' }));
      getLevelEncouragement(s.level, 'lost', langRef.current).then(setEncouragement);
    } else {
      setGameState(st => ({ ...st, ballPos: { x: nextX, y: nextY }, ballVel: { x: vx, y: vy } }));
      requestRef.current = requestAnimationFrame(updatePhysics);
    }
  }, [getScale]);

  useEffect(() => {
    if (gameState.status === 'playing') requestRef.current = requestAnimationFrame(updatePhysics);
    return () => cancelAnimationFrame(requestRef.current);
  }, [gameState.status, updatePhysics]);

  const currentLevelData = LEVELS[gameState.level % LEVELS.length];
  const { sx, sy } = getScale();

  return React.createElement('div', { className: "fixed inset-0 bg-slate-900 flex flex-col text-white overflow-hidden touch-none" }, 
    React.createElement('div', { className: "p-4 flex justify-between items-center bg-slate-800/80 backdrop-blur-md" },
      React.createElement('div', null, React.createElement('h1', { className: "text-lg font-bold text-cyan-400" }, t.title)),
      React.createElement('button', { onClick: () => setLang(l => l === 'en' ? 'zh' : 'en'), className: "bg-slate-700 px-3 py-1 rounded text-xs" }, lang === 'en' ? '中文' : 'ENG')
    ),
    React.createElement('div', { ref: containerRef, className: "flex-1 relative bg-slate-950" },
      currentLevelData.holes.map((hole, i) => React.createElement('div', { key: i, className: `absolute rounded-full ${hole.type === 'goal' ? 'hole-glow border-2 border-cyan-400' : 'bg-black/60'}`, style: { left: (hole.x * sx) - (hole.radius * Math.min(sx, sy)), top: (hole.y * sy) - (hole.radius * Math.min(sx, sy)), width: hole.radius * 2 * Math.min(sx, sy), height: hole.radius * 2 * Math.min(sx, sy) } })),
      currentLevelData.walls.map((wall, i) => React.createElement('div', { key: i, className: "absolute bg-slate-700 rounded shadow-md", style: { left: wall.x * sx, top: wall.y * sy, width: wall.width * sx, height: wall.height * sy } })),
      React.createElement('div', { className: "absolute rounded-full glow-effect", style: { left: gameState.ballPos.x - BALL_RADIUS, top: gameState.ballPos.y - BALL_RADIUS, width: BALL_RADIUS * 2, height: BALL_RADIUS * 2, background: 'radial-gradient(circle at 35% 35%, #fff 0%, #cbd 50%, #647 100%)' } }),
      gameState.status === 'idle' && React.createElement('div', { className: "absolute inset-0 bg-slate-900 flex flex-col items-center justify-center p-8 text-center" },
        React.createElement('h2', { className: "text-2xl font-bold mb-4" }, t.startTitle),
        React.createElement('button', { onClick: requestPermission, className: "bg-cyan-500 text-slate-950 font-bold py-3 px-8 rounded-full" }, t.startBtn)
      ),
      (gameState.status === 'won' || gameState.status === 'lost') && React.createElement('div', { className: "absolute inset-0 bg-slate-950/90 flex flex-col items-center justify-center p-8" },
        React.createElement('h2', { className: "text-3xl font-bold mb-4" }, gameState.status === 'won' ? t.wonTitle : t.lostTitle),
        React.createElement('p', { className: "italic mb-8" }, encouragement),
        React.createElement('button', { onClick: () => initGame(gameState.status === 'won' ? gameState.level + 1 : gameState.level), className: "bg-white text-black font-bold py-3 px-10 rounded-xl" }, gameState.status === 'won' ? t.nextBtn : t.retryBtn)
      )
    )
  );
};

export default App;
