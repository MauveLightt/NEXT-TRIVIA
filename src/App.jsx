import { useState, useRef, useEffect } from 'react';
import { niveles } from './data/niveles'; 
import { motion } from 'framer-motion';

function App() {
  const [userName, setUserName] = useState('');
  const [isStarted, setIsStarted] = useState(false);
  const [currentIdx, setCurrentIdx] = useState(0);
  
  const [levelStarted, setLevelStarted] = useState(false); 
  const [showOptions, setShowOptions] = useState(false);
  
  const [gameState, setGameState] = useState('playing'); 
  const [timeLeft, setTimeLeft] = useState(10); 
  const [selectedAnswer, setSelectedAnswer] = useState(null);
  const [prePauseCount, setPrePauseCount] = useState(null);
  
  const [flashMsg, setFlashMsg] = useState(null);
  const [flashText, setFlashText] = useState(''); 
  const [gameFinished, setGameFinished] = useState(false);
  const [showTesterMenu, setShowTesterMenu] = useState(false);

  // --- ESTADOS PARA PUNTAJES ---
  const [score, setScore] = useState(0);
  const [correctAnswersCount, setCorrectAnswersCount] = useState(0);
  const [leaderboard, setLeaderboard] = useState([]);

  const currentLevel = niveles[currentIdx];
  const videoRef = useRef(null);

  // --- LÓGICA DE LEADERBOARD ---
  useEffect(() => {
    if (gameFinished) {
      const savedScores = JSON.parse(localStorage.getItem('dotaTriviaScores')) || [];
      const normalizedName = userName.trim().toUpperCase();
      const newRecord = { name: normalizedName, score: score, correct: correctAnswersCount };
      
      const allScores = [...savedScores, newRecord];
      
      const uniqueScoresMap = new Map();
      allScores.forEach(record => {
        const existing = uniqueScoresMap.get(record.name);
        if (!existing || record.score > existing.score) {
          uniqueScoresMap.set(record.name, record);
        }
      });

      const updatedScores = Array.from(uniqueScoresMap.values())
        .sort((a, b) => b.score - a.score)
        .slice(0, 5);
        
      localStorage.setItem('dotaTriviaScores', JSON.stringify(updatedScores));
      setLeaderboard(updatedScores);
    }
  }, [gameFinished, score, userName, correctAnswersCount]);

  useEffect(() => {
    let timer;
    if (gameState === 'paused' && timeLeft > 0) {
      timer = setTimeout(() => setTimeLeft(prev => prev - 1), 1000);
    } else if (gameState === 'paused' && timeLeft === 0) {
      setGameState('timeout');
      setShowOptions(true); 
      setFlashMsg('timeout');
      setFlashText('¡TIEMPO AGOTADO!');
      resumeVideo();
      setTimeout(() => setFlashMsg(null), 2000);
    }
    return () => clearTimeout(timer);
  }, [gameState, timeLeft]);

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [currentIdx, isStarted]);

  const handleStart = (e) => {
    e.preventDefault();
    if (userName.trim()) {
      setIsStarted(true);
    }
  };

  const handlePlayLevel = () => {
    setLevelStarted(true);
    if (videoRef.current) {
      videoRef.current.volume = 1; 
      videoRef.current.play().catch(err => console.error(err));
    }
  };

  const resumeVideo = () => {
    if (videoRef.current) {
      videoRef.current.volume = 1; 
      videoRef.current.play().catch(err => console.error(err));
    }
  };

  const handleTimeUpdate = () => {
    if (!videoRef.current || gameState === 'correct' || gameState === 'wrong' || gameState === 'timeout') return;
    
    const currentTime = videoRef.current.currentTime;
    const timeToPause = currentLevel.pauseTime - currentTime;
    
    if (timeToPause <= 3 && timeToPause > 0 && gameState === 'playing') {
      setGameState('fading');
    }
    
    if ((gameState === 'fading' || gameState === 'playing') && timeToPause <= 3 && timeToPause > 0) {
      setPrePauseCount(Math.ceil(timeToPause));
      videoRef.current.volume = Math.max(0.1, timeToPause / 3); 
    }
    
    if (currentTime >= currentLevel.pauseTime && (gameState === 'playing' || gameState === 'fading')) {
      videoRef.current.pause();
      setGameState('paused');
      setShowOptions(true);
      setPrePauseCount(null); 
      setTimeLeft(10); 
    }
  };

  const handleAnswer = (index) => {
    setSelectedAnswer(index);
    const isCorrect = index === currentLevel.correcta;
    
    const correctMsgs = ["¡ACERTASTE!", "¿TAN FINO?"];
    const wrongMsgs = ["¡FALLASTE!", "TAS BAJITO..."];
    
    const randomText = isCorrect 
      ? correctMsgs[Math.floor(Math.random() * correctMsgs.length)] 
      : wrongMsgs[Math.floor(Math.random() * wrongMsgs.length)];

    if (isCorrect) {
      const pointsEarned = 1000 + (timeLeft * 100);
      setScore(prev => prev + pointsEarned);
      setCorrectAnswersCount(prev => prev + 1);
    }
    
    setFlashText(randomText);
    setGameState(isCorrect ? 'correct' : 'wrong');
    setFlashMsg(isCorrect ? 'correct' : 'wrong');
    
    resumeVideo();

    setTimeout(() => {
      setFlashMsg(null);
    }, 2000);
  };

  const nextLevel = () => {
    if (currentIdx < niveles.length - 1) {
      goToLevel(currentIdx + 1);
    } else {
      setGameFinished(true);
    }
  };

  const goToLevel = (index) => {
    setCurrentIdx(index);
    setGameState('playing');
    setShowOptions(false);
    setLevelStarted(false); 
    setSelectedAnswer(null);
    setTimeLeft(10);
    setPrePauseCount(null);
    setFlashMsg(null);
    setShowTesterMenu(false); 
    
    if (videoRef.current) {
      videoRef.current.currentTime = 0;
      videoRef.current.pause();
    }
  };

  const restartGame = () => {
    setGameFinished(false);
    setIsStarted(false);
    setCurrentIdx(0);
    setUserName('');
    setScore(0);
    setCorrectAnswersCount(0);
  };

  // --- PANTALLA DE INICIO RENOVADA ---
  if (!isStarted) {
    return (
      <div className="min-h-screen flex items-center justify-center p-4 relative overflow-hidden bg-black">
        <div 
          className="absolute inset-0 z-0 bg-cover bg-center bg-no-repeat opacity-30"
          style={{ backgroundImage: "url('https://cdn.cloudflare.steamstatic.com/apps/dota2/images/dota_react/home/radiant_dire5.jpg')" }}
        />
        <div className="absolute inset-0 z-0 bg-gradient-to-t from-black via-black/80 to-transparent" />

        <motion.div 
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, ease: "easeOut" }}
          className="w-full max-w-[450px] text-center space-y-8 relative z-10 bg-black/40 backdrop-blur-xl p-8 md:p-12 rounded-[2rem] border border-white/10 shadow-[0_0_50px_rgba(8,145,178,0.15)]"
        >
          <div>
            <motion.h1 
              initial={{ scale: 0.9 }}
              animate={{ scale: 1 }}
              transition={{ duration: 0.5, delay: 0.2 }}
              className="text-7xl md:text-8xl font-black italic tracking-tighter text-cyan-500 uppercase drop-shadow-[0_0_15px_rgba(8,145,178,0.6)]"
            >
              NEXT
            </motion.h1>
            <motion.p 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.6 }}
              className="text-neutral-400 font-bold tracking-widest uppercase text-sm mt-2"
            >
              Rampage Trivia
            </motion.p>
          </div>

          <form onSubmit={handleStart} className="space-y-6">
            <div className="relative">
              <input 
                type="text" 
                placeholder="INGRESA TU NICKNAME"
                className="w-full bg-neutral-900/60 border-2 border-neutral-700/50 p-5 rounded-2xl focus:border-cyan-500 outline-none text-center font-bold text-xl uppercase transition-all focus:bg-neutral-900/80 focus:shadow-[0_0_20px_rgba(8,145,178,0.3)] placeholder:text-neutral-600 text-white"
                value={userName}
                onChange={(e) => setUserName(e.target.value)}
                required
                maxLength={12}
              />
            </div>
            
            <motion.button 
              whileHover={{ scale: 1.03 }}
              whileTap={{ scale: 0.97 }}
              className="w-full py-5 bg-cyan-600 text-black font-black rounded-2xl uppercase hover:bg-cyan-400 transition-colors shadow-[0_0_20px_rgba(8,145,178,0.4)] text-lg"
            >
              Entrar a la Trivia
            </motion.button>
          </form>
        </motion.div>
      </div>
    );
  }

  // --- PANTALLA DE RESULTADOS ---
  if (gameFinished) {
    return (
      <div className="min-h-screen bg-[#050505] text-white flex flex-col items-center justify-center p-4 relative overflow-hidden">
        <div 
          className="absolute inset-0 z-0 bg-cover bg-center bg-no-repeat opacity-10 blur-sm"
          style={{ backgroundImage: "url('https://cdn.cloudflare.steamstatic.com/apps/dota2/images/dota_react/home/radiant_dire5.jpg')" }}
        />
        
        <motion.div 
          initial={{ scale: 0.9, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          className="w-full max-w-2xl bg-[#080808]/90 backdrop-blur-md border border-white/10 rounded-3xl p-8 md:p-12 shadow-2xl flex flex-col items-center text-center relative z-10"
        >
          <h1 className="text-5xl md:text-7xl font-black italic text-cyan-500 mb-2">¡GG WP!</h1>
          <p className="text-xl text-neutral-400 mb-8">Operación completada, <span className="text-white font-bold">{userName}</span></p>
          
          <div className="w-full grid grid-cols-2 gap-4 mb-10">
            <div className="bg-neutral-900/50 p-6 rounded-2xl border border-white/5">
              <p className="text-sm text-neutral-500 font-bold uppercase tracking-wider mb-1">Puntaje Final</p>
              <p className="text-4xl font-black text-cyan-400">{score}</p>
            </div>
            <div className="bg-neutral-900/50 p-6 rounded-2xl border border-white/5">
              <p className="text-sm text-neutral-500 font-bold uppercase tracking-wider mb-1">Aciertos</p>
              <p className="text-4xl font-black text-white">{correctAnswersCount} <span className="text-lg text-neutral-500">/ {niveles.length}</span></p>
            </div>
          </div>

          <div className="w-full mb-10">
            <h3 className="text-lg font-black uppercase text-neutral-500 mb-4 border-b border-white/10 pb-2 text-left">🏆 Top Jugadores Locales</h3>
            <div className="space-y-3">
              {leaderboard.map((record, index) => (
                <motion.div 
                  initial={{ x: -20, opacity: 0 }}
                  animate={{ x: 0, opacity: 1 }}
                  transition={{ delay: index * 0.1 }}
                  key={index} 
                  className={`flex justify-between items-center p-4 rounded-xl ${index === 0 ? 'bg-cyan-900/20 border border-cyan-500/30' : 'bg-neutral-900/30'}`}
                >
                  <div className="flex items-center gap-4">
                    <span className={`font-black text-xl ${index === 0 ? 'text-cyan-500' : 'text-neutral-600'}`}>#{index + 1}</span>
                    <span className="font-bold text-lg uppercase">{record.name}</span>
                  </div>
                  <div className="flex gap-4 items-center">
                    <span className="text-neutral-500 text-sm hidden md:inline">{record.correct}/{niveles.length} aciertos</span>
                    <span className="font-black text-cyan-400">{record.score} pts</span>
                  </div>
                </motion.div>
              ))}
            </div>
          </div>

          <motion.button 
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            onClick={restartGame} 
            className="w-full py-5 bg-white text-black font-black rounded-2xl uppercase hover:bg-gray-200 transition-colors shadow-[0_0_20px_rgba(255,255,255,0.1)]"
          >
            Jugar de nuevo
          </motion.button>
        </motion.div>
      </div>
    );
  }

  const isRoundOver = gameState === 'correct' || gameState === 'wrong' || gameState === 'timeout';

  return (
    <div className="min-h-screen bg-[#050505] text-white flex items-center justify-center p-4 md:p-10 relative">
      
      {/* --- BOTÓN Y MENÚ TESTER RESPONSIVE --- */}
      <div className="fixed bottom-6 left-1/2 -translate-x-1/2 md:absolute md:top-4 md:left-4 md:bottom-auto md:translate-x-0 z-50 flex flex-col items-center md:items-start">
        <button 
          onClick={() => setShowTesterMenu(!showTesterMenu)}
          className="bg-orange-600 hover:bg-orange-500 text-white font-black px-6 py-3 md:px-4 md:py-2 rounded-xl md:rounded-lg text-base md:text-sm shadow-lg border border-orange-400 transition-colors whitespace-nowrap"
        >
          🎮 Niveles
        </button>

        {showTesterMenu && (
          <div className="absolute bottom-16 md:bottom-auto md:top-12 w-64 bg-black/95 border-2 border-white/20 p-4 rounded-xl shadow-2xl backdrop-blur-md">
            <h3 className="text-cyan-500 font-black mb-3 text-center uppercase tracking-widest text-sm">Selector</h3>
            <div className="grid grid-cols-4 gap-2">
              {niveles.map((nivel, index) => (
                <button
                  key={nivel.id}
                  onClick={() => goToLevel(index)}
                  className={`p-2 font-bold rounded border ${currentIdx === index ? 'bg-cyan-600 border-cyan-400' : 'bg-neutral-800 border-neutral-600 hover:bg-neutral-700'}`}
                >
                  {nivel.id}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>

      <div className="w-full max-w-[430px] h-[95vh] md:h-[85vh] md:max-w-[85vw] bg-[#080808] relative rounded-3xl md:rounded-[2.5rem] border border-white/10 shadow-2xl flex flex-col md:flex-row overflow-hidden">
        
        {/* ENCABEZADO MÓVIL */}
        <div className="flex md:hidden justify-between items-center px-6 py-4 border-b border-white/5 bg-neutral-900/60 shrink-0 z-20">
          <div className="flex flex-col">
            <span className="text-cyan-500 font-black text-xl italic uppercase truncate">{userName}</span>
            <span className="text-xs text-neutral-400 font-mono">Puntos: {score}</span>
          </div>
          <div className="px-3 py-1 rounded-lg bg-neutral-800 text-cyan-500 font-black text-sm whitespace-nowrap">Nivel {currentLevel.id}</div>
        </div>

        {/* ÁREA DE VIDEO */}
        <div className="w-full aspect-video md:aspect-auto md:w-[68%] bg-black relative flex items-center justify-center overflow-hidden shrink-0">
          
          {!levelStarted && (
            <div className="absolute inset-0 z-40 flex items-center justify-center bg-black/80 backdrop-blur-sm">
              <button 
                onClick={handlePlayLevel}
                className="px-8 py-5 bg-cyan-600 text-black font-black rounded-2xl text-xl uppercase hover:bg-cyan-500 transition-all transform hover:scale-105 shadow-[0_0_20px_rgba(8,145,178,0.4)]"
              >
                ▶ Reproducir
              </button>
            </div>
          )}

          {gameState === 'fading' && prePauseCount !== null && (
            <div className="absolute top-10 left-1/2 -translate-x-1/2 z-30 pointer-events-none">
              <h2 className="text-7xl font-black italic text-cyan-400 drop-shadow-[0_0_15px_rgba(34,211,238,0.8)]">
                {prePauseCount}
              </h2>
            </div>
          )}

          <div 
            className={`absolute inset-0 z-20 flex flex-col items-center justify-center pointer-events-none
              ${(gameState === 'fading' || gameState === 'paused') ? 'bg-black/60 backdrop-blur-md opacity-100' : 'opacity-0'}
              ${isRoundOver ? 'opacity-0' : ''} 
            `}
            style={{ transition: gameState === 'fading' ? 'all 3s linear' : 'all 0.3s ease' }}
          >
            {gameState === 'paused' && (
              <h2 className="text-9xl font-black text-white/80 drop-shadow-[0_0_15px_rgba(255,255,255,0.5)] animate-pulse">
                {timeLeft}
              </h2>
            )}
          </div>

          <video
            ref={videoRef}
            src={currentLevel.url}
            className="w-full h-full object-contain"
            playsInline
            onTimeUpdate={handleTimeUpdate}
          />
          
          {/* MENSAJES DINÁMICOS */}
          {flashMsg === 'correct' && (
            <div className="absolute inset-0 z-30 flex items-center justify-center bg-green-500/20 pointer-events-none transition-all duration-500 animate-in fade-in zoom-in">
              <h2 className="text-5xl md:text-7xl font-black text-green-400 italic drop-shadow-[0_0_15px_rgba(34,197,94,0.6)] text-center px-4 uppercase">{flashText}</h2>
            </div>
          )}
          {flashMsg === 'wrong' && (
            <div className="absolute inset-0 z-30 flex items-center justify-center bg-red-500/20 pointer-events-none transition-all duration-500 animate-in fade-in zoom-in">
              <h2 className="text-5xl md:text-7xl font-black text-red-500 italic drop-shadow-[0_0_15px_rgba(239,68,68,0.6)] text-center px-4 uppercase">{flashText}</h2>
            </div>
          )}
          {flashMsg === 'timeout' && (
            <div className="absolute inset-0 z-30 flex items-center justify-center bg-orange-500/20 pointer-events-none transition-all duration-500 animate-in fade-in zoom-in">
              <h2 className="text-4xl md:text-7xl font-black text-orange-400 italic drop-shadow-[0_0_15px_rgba(249,115,22,0.6)] text-center uppercase">{flashText}</h2>
            </div>
          )}
        </div>

        {/* ÁREA LATERAL DE OPCIONES */}
        <div className="flex-1 p-6 md:p-8 flex flex-col bg-neutral-900/40 border-l border-white/5 relative z-20 overflow-y-auto">
          
          {/* ENCABEZADO PC */}
          <div className="hidden md:flex justify-between items-center mb-6 pb-4 border-b border-white/5 shrink-0">
            <div className="flex flex-col pr-4">
               <span className="text-cyan-500 font-black text-2xl md:text-3xl italic uppercase truncate">{userName}</span>
               <span className="text-sm text-neutral-400 font-mono tracking-widest mt-1">SCORE: {score}</span>
            </div>
            <div className="px-4 py-2 rounded-xl bg-neutral-800 text-cyan-500 font-black text-lg whitespace-nowrap">Nivel {currentLevel.id}</div>
          </div>

          <div className="flex-1 flex flex-col justify-center min-h-min">
            {showOptions ? (
              <div className="space-y-4 animate-in fade-in duration-500 pb-4">
                
                <h3 className="text-xl md:text-2xl font-black italic uppercase text-center mb-4 text-white">
                  {gameState === 'timeout' ? 'DEMASIADO LENTO' : (currentLevel.pregunta || '¿Qué sucederá ahora?')}
                </h3>
                
                <div className={`grid gap-3 ${currentLevel.tipoOpcion === 'imagen' ? 'grid-cols-2' : 'grid-cols-1'}`}>
                  {currentLevel.opciones.map((op, i) => {
                    let buttonStyle = 'border-white/5 bg-neutral-800/40 hover:border-cyan-500 hover:bg-neutral-800'; 
                    
                    if (isRoundOver) {
                      if (i === currentLevel.correcta) {
                        buttonStyle = 'border-green-500 bg-green-500/10 text-green-400 scale-[1.02] shadow-[0_0_15px_rgba(34,197,94,0.3)] z-10'; 
                      } else if (i === selectedAnswer && gameState === 'wrong') {
                        buttonStyle = 'border-red-500 bg-red-500/10 text-red-500 scale-[0.98]'; 
                      } else {
                        buttonStyle = 'border-white/5 bg-neutral-900/40 opacity-30 grayscale'; 
                      }
                    }

                    const isImage = currentLevel.tipoOpcion === 'imagen';

                    return (
                      <button 
                        key={i}
                        disabled={isRoundOver} 
                        className={`w-full overflow-hidden flex flex-col items-center justify-center rounded-2xl font-bold border-2 transition-all duration-300 shadow-md
                          ${isImage ? 'p-0 bg-[#1a1a1a]' : 'p-3 md:p-4 text-left'} 
                          ${buttonStyle}
                        `}
                        onClick={() => handleAnswer(i)}
                      >
                        {isImage ? (
                          <>
                            <img 
                              src={op} 
                              alt={currentLevel.nombres?.[i] || `Opción ${i + 1}`} 
                              className="w-full h-[90px] md:h-[120px] object-contain p-2" 
                            />
                            <div className="w-full py-2 bg-black/80 border-t border-white/10 text-xs md:text-sm text-center text-white/90 truncate px-1">
                              {currentLevel.nombres?.[i]}
                            </div>
                          </>
                        ) : (
                          <span className="w-full text-sm md:text-base">{op}</span>
                        )}
                      </button>
                    );
                  })}
                </div>

                {isRoundOver && (
                  <button 
                    onClick={nextLevel} 
                    className="w-full py-4 bg-white text-black font-black rounded-2xl mt-4 uppercase hover:bg-gray-200 transition-colors animate-in fade-in slide-in-from-bottom-4 duration-500 shrink-0 shadow-[0_0_20px_rgba(255,255,255,0.2)]"
                  >
                    {currentIdx < niveles.length - 1 ? 'Siguiente Clip →' : 'Ver Resultados Finales'}
                  </button>
                )}

              </div>
            ) : (
              <p className="text-center font-mono tracking-widest opacity-20 uppercase text-sm md:text-base">
                {levelStarted ? (gameState === 'fading' ? "Preparando pregunta..." : "Analizando jugada...") : "Esperando inicio..."}
              </p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

export default App;