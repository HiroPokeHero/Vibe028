import React, { useEffect, useRef, useState, useCallback } from 'react';
import confetti from 'canvas-confetti';
import { Player, TeamTactics, TournamentTeam, MatchState, WeatherInfo, PenaltyChoice } from '../types';
import { playWhistle, playTackleHit, playKickSound, playCheer } from '../utils/audio';
import { getSkillById, generateRandomWeather } from '../utils/skillsData';
import {
  Play,
  Pause,
  FastForward,
  SkipForward,
  Shield,
  Flame,
  Activity,
  Target,
  Zap,
  Sparkles,
  CloudRain,
  Wind,
  Sun,
  Users,
  Award
} from 'lucide-react';

interface MatchCanvasProps {
  homeTeamName: string;
  homeColor: string;
  awayTeam: TournamentTeam;
  starters: Player[];
  tactics: TeamTactics;
  weather?: WeatherInfo;
  penaltyStrategy?: 'ask' | 'pg' | 'touch' | 'scrum';
  onFinishMatch: (result: {
    homeScore: number;
    awayScore: number;
    homeTries: number;
    awayTries: number;
    homeConversions: number;
    awayConversions: number;
    homePenaltyGoals: number;
    awayPenaltyGoals: number;
    possessionHome: number;
    territoryHome: number;
    scrumWonHome: number;
    tacklesHome: number;
    tacklesAway: number;
  }) => void;
}

export const MatchCanvas: React.FC<MatchCanvasProps> = ({
  homeTeamName,
  homeColor,
  awayTeam,
  starters,
  tactics,
  weather: propWeather,
  penaltyStrategy = 'ask',
  onFinishMatch
}) => {
  const weather = useRef(propWeather || generateRandomWeather()).current;
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  // Kicker & Captain lookup
  const kickerPlayer = starters.find(p => p.id === tactics.kickerId) || starters[9] || starters[14] || starters[0];

  // Match State
  const [matchState, setMatchState] = useState<MatchState>({
    isActive: true,
    isFinished: false,
    minute: 0,
    maxMinute: 80,
    homeScore: 0,
    awayScore: 0,
    homeTries: 0,
    awayTries: 0,
    homeConversions: 0,
    awayConversions: 0,
    homePenaltyGoals: 0,
    awayPenaltyGoals: 0,
    ballX: 50, // 0 to 100
    ballY: 50,
    possession: 'home',
    currentPhase: 1,
    phaseType: 'pass',
    homeMomentum: 50,
    weather,
    commentaries: [
      {
        id: 'c0',
        minute: 0,
        text: `キックオフ！ 天候: ${weather.name} (${weather.description})`,
        type: 'normal'
      }
    ],
    stats: {
      possessionHome: 52,
      possessionAway: 48,
      territoryHome: 50,
      tacklesHome: 0,
      tacklesAway: 0,
      scrumWonHome: 0,
      scrumWonAway: 0
    },
    highlightText: 'KICK OFF'
  });

  const [isPlaying, setIsPlaying] = useState<boolean>(true);
  const [speedMultiplier, setSpeedMultiplier] = useState<number>(1);
  const [strategyMode, setStrategyMode] = useState<'ask' | 'pg' | 'touch' | 'scrum'>(penaltyStrategy);
  const [activeSkillBadge, setActiveSkillBadge] = useState<{
    name: string;
    player: string;
    text: string;
    icon: string;
  } | null>(null);

  const animFrameId = useRef<number>(0);
  const lastTickTime = useRef<number>(Date.now());
  const stateRef = useRef(matchState);
  stateRef.current = matchState;

  // Particle collision & rain effects
  const particles = useRef<Array<{ x: number; y: number; vx: number; vy: number; life: number; color: string }>>([]);
  const rainDrops = useRef<Array<{ x: number; y: number; length: number; speed: number }>>([]);

  // Calculate team powers
  const homeAvgRating = starters.length > 0
    ? Math.round(starters.reduce((acc, p) => acc + p.overall, 0) / starters.length)
    : 60;
  const awayRating = awayTeam.power;

  // Sound trigger wrapper
  const triggerSound = useCallback((type: 'whistle' | 'try' | 'tackle' | 'kick' | 'cheer') => {
    if (type === 'whistle') playWhistle('short');
    else if (type === 'try') {
      playWhistle('try');
      playCheer();
    } else if (type === 'tackle') playTackleHit();
    else if (type === 'kick') playKickSound();
    else if (type === 'cheer') playCheer();
  }, []);

  // Show skill notification
  const triggerSkillEffect = useCallback((skillId: string, defaultPlayerName: string) => {
    const skill = getSkillById(skillId);
    if (!skill) return;

    setActiveSkillBadge({
      name: skill.name,
      player: defaultPlayerName,
      text: skill.effect,
      icon: skill.icon
    });

    setTimeout(() => {
      setActiveSkillBadge(null);
    }, 2800);
  }, []);

  // Handle Penalty Choice made by user or strategy
  const handleResolvePenaltyChoice = useCallback((choice: PenaltyChoice) => {
    const cur = stateRef.current;
    const nextMin = cur.minute + 1;
    let homeScoreAdd = 0;
    let homePgAdd = 0;
    let homeTryAdd = 0;
    let homeConvAdd = 0;
    let newBallX = cur.ballX;
    let newPhase: MatchState['phaseType'] = 'pass';
    let comment = '';
    let highlight = '';
    let commentType: MatchState['commentaries'][0]['type'] = 'normal';

    const kickerStat = kickerPlayer?.stats?.kick || 65;
    const hasGoldenBoot = kickerPlayer?.skills?.includes('golden_boot');
    const distanceMeters = Math.round((100 - cur.ballX) * 0.8 + 10);

    // Weather impact on kick
    let weatherWindBonus = 0;
    if (weather.type === 'windy') {
      weatherWindBonus = weather.windDirection === 'home_to_away' ? 12 : weather.windDirection === 'away_to_home' ? -15 : -5;
    } else if (weather.type === 'rain' || weather.type === 'heavy_rain') {
      weatherWindBonus = -8;
    }

    if (choice === 'kick_pg') {
      // Penalty Goal attempt
      let successRate = (kickerStat * 0.9) + (100 - distanceMeters * 1.3) + weatherWindBonus + (hasGoldenBoot ? 25 : 0);
      successRate = Math.max(20, Math.min(96, Math.round(successRate)));

      if (hasGoldenBoot) {
        triggerSkillEffect('golden_boot', kickerPlayer.name);
      }

      if (Math.random() * 100 < successRate) {
        homeScoreAdd = 3;
        homePgAdd = 1;
        newBallX = 50;
        highlight = '🎯 PENALTY GOAL 成功！';
        comment = `【${nextMin}分 PG成功！】${kickerPlayer.name}が距離${distanceMeters}mのプレースキックを冷静にポスト中央へ沈めて3点獲得！`;
        commentType = 'kick';
        triggerSound('kick');
      } else {
        newBallX = 78;
        highlight = 'PG失敗 (ノーゴール)';
        comment = `【${nextMin}分 PG失敗】距離${distanceMeters}mから狙ったプレースキックは無情にもポストの外側へ。22mドロップアウトで再開。`;
        commentType = 'kick';
      }
    } else if (choice === 'kick_touch') {
      // Kick to touch -> 5m Lineout & Maul
      newBallX = 93;
      newPhase = 'lineout';
      triggerSound('kick');

      // Check if any FW has maul_engine
      const maulLeader = starters.find(p => p.skills?.includes('maul_engine'));
      if (maulLeader) {
        triggerSkillEffect('maul_engine', maulLeader.name);
      }

      const maulBonus = maulLeader ? 0.3 : 0;
      const tryRoll = Math.random() < (0.55 + maulBonus);

      if (tryRoll) {
        homeTryAdd = 1;
        homeScoreAdd = 5;
        const convSuccess = Math.random() < 0.75;
        if (convSuccess) {
          homeConvAdd = 1;
          homeScoreAdd += 2;
        }
        highlight = '🏉 モール押し込みトライ！';
        comment = `【${nextMin}分 トライ！】敵陣深部でのラインアウトから重厚なモールを結束！ そのままインゴールへなだれ込みトライ！ ${convSuccess ? 'G成功！' : ''}`;
        commentType = 'try';
        newBallX = 50;
        triggerSound('try');
      } else {
        highlight = 'ラインアウトモール膠着';
        comment = `【${nextMin}分】タッチキックからラインアウトモールを組むも、相手FWの必死の防戦に阻まれノットリリース。`;
        newBallX = 88;
      }
    } else if (choice === 'scrum') {
      // Scrum choice
      newPhase = 'scrum';
      triggerSound('tackle');

      const scrumLeader = starters.find(p => p.skills?.includes('heavy_tank_scrum'));
      if (scrumLeader) {
        triggerSkillEffect('heavy_tank_scrum', scrumLeader.name);
      }

      if (Math.random() < 0.58 || scrumLeader) {
        homeScoreAdd = 5;
        homeTryAdd = 1;
        highlight = '⚡ スクラム圧倒トライ！';
        comment = `【${nextMin}分 ペナルティトライ！】スクラム選択が的中！ 圧倒的な推進力で相手をペナルティに追い込み認定トライ！`;
        commentType = 'try';
        newBallX = 50;
        triggerSound('try');
      } else {
        highlight = 'スクラム激突';
        comment = `【${nextMin}分 スクラム】重厚な押し合いからNo.8がサイド突破を図るも惜しくもタッチを割る。`;
        newBallX = 82;
      }
    } else if (choice === 'tap_and_go') {
      // Tap and go quick restart
      triggerSound('whistle');
      newBallX = Math.min(95, cur.ballX + 18);
      newPhase = 'pass';
      highlight = '💨 クイックリスタート！';
      comment = `【${nextMin}分 タップ＆ゴー】相手の守備ラインが後退しきらない一瞬の隙を突き、電光石火のクイックタップで一気にゲイン！`;
    }

    setMatchState(prev => ({
      ...prev,
      minute: nextMin,
      homeScore: prev.homeScore + homeScoreAdd,
      homeTries: prev.homeTries + homeTryAdd,
      homeConversions: prev.homeConversions + homeConvAdd,
      homePenaltyGoals: prev.homePenaltyGoals + homePgAdd,
      ballX: newBallX,
      phaseType: newPhase,
      pendingPenaltyChoice: undefined,
      highlightText: highlight || prev.highlightText,
      commentaries: [
        { id: `c_${Date.now()}`, minute: nextMin, text: comment, type: commentType },
        ...prev.commentaries.slice(0, 19)
      ]
    }));

    setIsPlaying(true);
  }, [kickerPlayer, starters, weather, triggerSkillEffect, triggerSound]);

  // Step simulation logic (advances minute and computes rugby events)
  const advanceSimulation = useCallback(() => {
    const cur = stateRef.current;
    if (cur.isFinished || cur.pendingPenaltyChoice) return;

    const nextMin = cur.minute + 1;
    if (nextMin > 80) {
      // Full time
      triggerSound('whistle');
      if (cur.homeScore > cur.awayScore) {
        confetti({ particleCount: 120, spread: 70, origin: { y: 0.6 } });
      }

      setMatchState(prev => ({
        ...prev,
        isFinished: true,
        isActive: false,
        minute: 80,
        highlightText: 'FULL TIME ノーサイド！',
        commentaries: [
          { id: `c_${Date.now()}`, minute: 80, text: 'レフリーの長い笛！ ノーサイド！ 激闘に幕が下りました。', type: 'normal' },
          ...prev.commentaries
        ]
      }));

      onFinishMatch({
        homeScore: cur.homeScore,
        awayScore: cur.awayScore,
        homeTries: cur.homeTries,
        awayTries: cur.awayTries,
        homeConversions: cur.homeConversions,
        awayConversions: cur.awayConversions,
        homePenaltyGoals: cur.homePenaltyGoals,
        awayPenaltyGoals: cur.awayPenaltyGoals,
        possessionHome: cur.stats.possessionHome,
        territoryHome: cur.stats.territoryHome,
        scrumWonHome: cur.stats.scrumWonHome,
        tacklesHome: cur.stats.tacklesHome,
        tacklesAway: cur.stats.tacklesAway
      });
      return;
    }

    // Weather impacts
    const isBadWeather = weather.type === 'rain' || weather.type === 'heavy_rain';
    const knockOnProbability = isBadWeather ? 0.22 : 0.08;

    // Check skills in starter squad
    const hasJackalMaster = starters.some(p => p.skills?.includes('jackal_master'));
    const hasGooseStep = starters.some(p => p.skills?.includes('goose_step'));
    const hasOffloadMagic = starters.some(p => p.skills?.includes('offload_magic'));
    const hasTactician = starters.some(p => p.skills?.includes('master_tactician'));

    // Determine momentum and event based on team powers, tactics, and skills
    const skillBonus = (hasJackalMaster ? 3 : 0) + (hasTactician ? 5 : 0) + (hasOffloadMagic ? 3 : 0);
    const homeAdvantage = (homeAvgRating + skillBonus - awayRating) * 0.4;
    const baseProb = 0.5 + homeAdvantage * 0.01;
    const isHomeEvent = Math.random() < Math.max(0.2, Math.min(0.8, baseProb));

    let newBallX = cur.ballX;
    let newBallY = Math.max(20, Math.min(80, cur.ballY + (Math.random() * 20 - 10)));
    let newPhaseType = cur.phaseType;
    let newHighlight = '';
    let commentaryText = '';
    let commentaryType: 'try' | 'kick' | 'scrum' | 'lineout' | 'tackle' | 'turnover' | 'card' | 'normal' = 'normal';

    let homeScoreAdd = 0;
    let awayScoreAdd = 0;
    let homeTryAdd = 0;
    let awayTryAdd = 0;
    let homeConvAdd = 0;
    let awayConvAdd = 0;
    let homePgAdd = 0;
    let awayPgAdd = 0;

    let newHomeTackles = cur.stats.tacklesHome;
    let newAwayTackles = cur.stats.tacklesAway;
    let newHomeScrums = cur.stats.scrumWonHome;
    let newAwayScrums = cur.stats.scrumWonAway;

    // Knock-on weather event check
    if (Math.random() < knockOnProbability) {
      newPhaseType = 'scrum';
      newHomeScrums++;
      newHighlight = `🏉 雨のノックオン！ スクラム`;
      commentaryText = `【${nextMin}分 ノックオン】${weather.name}で濡れたボールが手からこぼれ落球！ 両軍がスクラムを組み直します。`;
      commentaryType = 'scrum';
      triggerSound('whistle');
    } else if (isHomeEvent) {
      // Home is attacking towards x: 100
      let gainMeters = Math.random() * 12 + 2;

      // Special skill triggers
      if (hasOffloadMagic && Math.random() < 0.25) {
        gainMeters += 8;
        const offloader = starters.find(p => p.skills?.includes('offload_magic'));
        triggerSkillEffect('offload_magic', offloader?.name || 'BK');
      }
      if (hasGooseStep && cur.ballX > 60 && Math.random() < 0.25) {
        gainMeters += 12;
        const stepper = starters.find(p => p.skills?.includes('goose_step'));
        triggerSkillEffect('goose_step', stepper?.name || 'WTB');
      }

      newBallX = Math.min(98, cur.ballX + gainMeters);

      // Penalty Awarded to Home!
      if (newBallX >= 55 && Math.random() < 0.24) {
        triggerSound('whistle');
        const distanceMeters = Math.round((100 - newBallX) * 0.8 + 10);
        const kickerStat = kickerPlayer?.stats?.kick || 65;
        const hasGoldenBoot = kickerPlayer?.skills?.includes('golden_boot');
        let estRate = Math.round((kickerStat * 0.9) + (100 - distanceMeters * 1.3) + (hasGoldenBoot ? 25 : 0));
        estRate = Math.max(20, Math.min(96, estRate));

        if (strategyMode === 'ask') {
          // Pause and ask user
          setIsPlaying(false);
          setMatchState(prev => ({
            ...prev,
            minute: nextMin,
            pendingPenaltyChoice: {
              team: 'home',
              distanceMeters,
              pgSuccessRate: estRate
            },
            highlightText: '⚖️ 敵陣ペナルティ獲得！'
          }));
          return;
        } else if (strategyMode === 'pg') {
          handleResolvePenaltyChoice('kick_pg');
          return;
        } else if (strategyMode === 'touch') {
          handleResolvePenaltyChoice('kick_touch');
          return;
        } else if (strategyMode === 'scrum') {
          handleResolvePenaltyChoice('scrum');
          return;
        }
      }

      if (newBallX >= 92 && Math.random() < 0.45) {
        // TRY FOR HOME!
        homeTryAdd = 1;
        homeScoreAdd = 5;
        const convSuccess = Math.random() < 0.78;
        if (convSuccess) {
          homeConvAdd = 1;
          homeScoreAdd += 2;
        }

        newHighlight = '🏉 HOME TRY!! トライ成立！';
        commentaryText = `【${nextMin}分 トライ！】鋭いラインブレイクからインゴールへダイブ！ ${convSuccess ? 'コンバージョンゴールも成功！' : '惜しくもキックは外れる。'}`;
        commentaryType = 'try';
        newPhaseType = 'try';
        newBallX = 50; // reset to kickoff
        triggerSound('try');
      } else {
        // Phase progression
        newPhaseType = 'pass';
        commentaryText = `【${nextMin}分】スタンドオフが素早く配球、バックスラインへ大きく展開して敵陣侵入！`;
      }
    } else {
      // Away is attacking towards x: 0
      newBallX = Math.max(2, cur.ballX - (Math.random() * 12 + 2));

      // Home Jackal Skill Trigger Check
      if (hasJackalMaster && Math.random() < 0.35) {
        const jackaler = starters.find(p => p.skills?.includes('jackal_master'));
        triggerSkillEffect('jackal_master', jackaler?.name || 'FL');
        newPhaseType = 'tackle';
        newHomeTackles++;
        newHighlight = '🛡️ 神技ジャッカル奪取！';
        commentaryText = `【${nextMin}分 ジャッカル！】${jackaler?.name || 'フランカー'}が倒れた相手へ電光石火の手を伸ばし、ノットリリースの反則を奪いターンオーバー！`;
        commentaryType = 'turnover';
        triggerSound('tackle');
        newBallX = Math.min(65, newBallX + 15);
      } else if (newBallX <= 8 && Math.random() < 0.42) {
        // TRY FOR AWAY
        awayTryAdd = 1;
        awayScoreAdd = 5;
        const convSuccess = Math.random() < 0.72;
        if (convSuccess) {
          awayConvAdd = 1;
          awayScoreAdd += 2;
        }

        newHighlight = `🏉 ${awayTeam.name} TRY!!`;
        commentaryText = `【${nextMin}分 失点】相手FWの重厚なピック＆ゴーに耐えきれず、ゴールラインを割られる…`;
        commentaryType = 'try';
        newPhaseType = 'try';
        newBallX = 50;
        triggerSound('whistle');
      } else if (newBallX < 25 && Math.random() < 0.15) {
        // Away PG attempt
        const pgSuccess = Math.random() < 0.7;
        if (pgSuccess) {
          awayPgAdd = 1;
          awayScoreAdd = 3;
          newHighlight = `🎯 ${awayTeam.name} PG成功`;
          commentaryText = `【${nextMin}分】反則を与えてしまい、相手キッカーがペナルティゴールを成功。`;
          commentaryType = 'kick';
          newBallX = 50;
        } else {
          commentaryText = `【${nextMin}分】相手PGは${weather.type === 'windy' ? '強風に煽られ' : ''}ノーゴール！ ピンチを脱出。`;
          newBallX = 22;
        }
      } else {
        newPhaseType = 'ruck';
        newAwayScrums++;
        commentaryText = `【${nextMin}分】自陣での我慢のディフェンスが続く。全員でラインを押し上げる！`;
      }
    }

    // Momentum calculations
    const momentum = Math.max(10, Math.min(90, Math.round((newBallX + (cur.homeScore - cur.awayScore) * 2))));

    setMatchState(prev => {
      const newCommentaries = commentaryText
        ? [{ id: `c_${Date.now()}`, minute: nextMin, text: commentaryText, type: commentaryType }, ...prev.commentaries.slice(0, 19)]
        : prev.commentaries;

      return {
        ...prev,
        minute: nextMin,
        homeScore: prev.homeScore + homeScoreAdd,
        awayScore: prev.awayScore + awayScoreAdd,
        homeTries: prev.homeTries + homeTryAdd,
        awayTries: prev.awayTries + awayTryAdd,
        homeConversions: prev.homeConversions + homeConvAdd,
        awayConversions: prev.awayConversions + awayConvAdd,
        homePenaltyGoals: prev.homePenaltyGoals + homePgAdd,
        awayPenaltyGoals: prev.awayPenaltyGoals + awayPgAdd,
        ballX: newBallX,
        ballY: newBallY,
        possession: isHomeEvent ? 'home' : 'away',
        currentPhase: (prev.currentPhase % 8) + 1,
        phaseType: newPhaseType,
        homeMomentum: momentum,
        commentaries: newCommentaries,
        highlightText: newHighlight || prev.highlightText,
        stats: {
          possessionHome: Math.round((prev.stats.possessionHome * 0.95) + (isHomeEvent ? 5 : 0)),
          possessionAway: 100 - Math.round((prev.stats.possessionHome * 0.95) + (isHomeEvent ? 5 : 0)),
          territoryHome: Math.round(newBallX),
          tacklesHome: newHomeTackles,
          tacklesAway: newAwayTackles,
          scrumWonHome: newHomeScrums,
          scrumWonAway: newAwayScrums
        }
      };
    });
  }, [homeAvgRating, awayRating, awayTeam.name, starters, kickerPlayer, weather, strategyMode, triggerSkillEffect, triggerSound, handleResolvePenaltyChoice, onFinishMatch]);

  // Animation & Rendering loop on Canvas
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let localTime = 0;

    // Initialize rain drops if rainy
    if ((weather.type === 'rain' || weather.type === 'heavy_rain') && rainDrops.current.length === 0) {
      const dropCount = weather.type === 'heavy_rain' ? 80 : 40;
      for (let i = 0; i < dropCount; i++) {
        rainDrops.current.push({
          x: Math.random() * 800,
          y: Math.random() * 400,
          length: Math.random() * 8 + 6,
          speed: Math.random() * 6 + 10
        });
      }
    }

    const renderLoop = () => {
      localTime += 0.05;
      const now = Date.now();
      // Relaxed simulation interval (1.2s at 1x) to give players thinking time and prevent frantic clicking
      const tickInterval = Math.max(1200 / speedMultiplier, 250);

      if (isPlaying && !stateRef.current.isFinished && !stateRef.current.pendingPenaltyChoice && now - lastTickTime.current >= tickInterval) {
        lastTickTime.current = now;
        advanceSimulation();
      }

      // Drawing to Canvas
      const width = canvas.clientWidth;
      const height = canvas.clientHeight;
      const dpr = window.devicePixelRatio || 1;

      if (canvas.width !== width * dpr || canvas.height !== height * dpr) {
        canvas.width = width * dpr;
        canvas.height = height * dpr;
      }

      ctx.save();
      ctx.scale(dpr, dpr);
      ctx.clearRect(0, 0, width, height);

      // Pitch Grass (Darker if heavy rain / muddy)
      const grassGrad = ctx.createLinearGradient(0, 0, width, 0);
      if (weather.type === 'heavy_rain') {
        grassGrad.addColorStop(0, '#14532d');
        grassGrad.addColorStop(0.5, '#166534');
        grassGrad.addColorStop(1, '#14532d');
      } else {
        grassGrad.addColorStop(0, '#166534');
        grassGrad.addColorStop(0.5, '#15803d');
        grassGrad.addColorStop(1, '#166534');
      }
      ctx.fillStyle = grassGrad;
      ctx.fillRect(0, 0, width, height);

      // Mower stripes
      ctx.fillStyle = 'rgba(0, 0, 0, 0.06)';
      const stripeCols = 12;
      const colW = width / stripeCols;
      for (let c = 0; c < stripeCols; c += 2) {
        ctx.fillRect(c * colW, 0, colW, height);
      }

      // Chalk markings
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.75)';
      ctx.lineWidth = 1.5;

      const padX = 36;
      const padY = 18;
      const pitchW = width - padX * 2;
      const pitchH = height - padY * 2;

      // Touchlines & Deadball lines
      ctx.strokeRect(padX, padY, pitchW, pitchH);

      // Try lines
      const tryLeftX = padX + pitchW * 0.1;
      const tryRightX = padX + pitchW * 0.9;
      ctx.strokeRect(tryLeftX, padY, tryRightX - tryLeftX, pitchH);

      // In-goal textures
      ctx.fillStyle = 'rgba(255, 255, 255, 0.05)';
      ctx.fillRect(padX, padY, pitchW * 0.1, pitchH);
      ctx.fillRect(tryRightX, padY, pitchW * 0.1, pitchH);

      // Halfway line (50m)
      const midX = (tryLeftX + tryRightX) / 2;
      ctx.beginPath();
      ctx.moveTo(midX, padY);
      ctx.lineTo(midX, padY + pitchH);
      ctx.stroke();

      // 10m lines (dashed)
      const dist10m = (tryRightX - midX) * 0.25;
      ctx.setLineDash([6, 6]);
      ctx.beginPath();
      ctx.moveTo(midX - dist10m, padY);
      ctx.lineTo(midX - dist10m, padY + pitchH);
      ctx.moveTo(midX + dist10m, padY);
      ctx.lineTo(midX + dist10m, padY + pitchH);
      ctx.stroke();

      // 22m lines (solid)
      ctx.setLineDash([]);
      const line22Home = tryLeftX + (midX - tryLeftX) * 0.55;
      const line22Away = tryRightX - (tryRightX - midX) * 0.55;
      ctx.beginPath();
      ctx.moveTo(line22Home, padY);
      ctx.lineTo(line22Home, padY + pitchH);
      ctx.moveTo(line22Away, padY);
      ctx.lineTo(line22Away, padY + pitchH);
      ctx.stroke();

      // Numbers
      ctx.fillStyle = 'rgba(255, 255, 255, 0.35)';
      ctx.font = 'bold 11px "Chakra Petch", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('22', line22Home, padY + 14);
      ctx.fillText('50', midX, padY + 14);
      ctx.fillText('22', line22Away, padY + 14);

      // H-shaped Goal Posts
      const drawGoalPost = (gx: number) => {
        const cy = padY + pitchH / 2;
        ctx.strokeStyle = '#f8fafc';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(gx, cy - 26);
        ctx.lineTo(gx, cy + 26);
        ctx.moveTo(gx - 4, cy);
        ctx.lineTo(gx + 4, cy);
        ctx.stroke();
      };
      drawGoalPost(tryLeftX);
      drawGoalPost(tryRightX);

      // Draw Players & Ball position
      const cur = stateRef.current;
      const normBallX = padX + (cur.ballX / 100) * pitchW;
      const normBallY = padY + (cur.ballY / 100) * pitchH;

      const isScrum = cur.phaseType === 'scrum';

      // 8 FW
      for (let i = 0; i < 8; i++) {
        const angle = (i / 8) * Math.PI * 2 + localTime;
        const pushOffset = Math.sin(localTime * 4) * (isScrum ? 6 : 2);

        // Home FW
        const hFwX = normBallX - (isScrum ? 12 : 22) + (isScrum ? Math.cos(angle) * 8 : -i * 3) + pushOffset;
        const hFwY = normBallY + (isScrum ? (i - 3.5) * 5 : (i - 3.5) * 8);
        ctx.beginPath();
        ctx.arc(hFwX, hFwY, 6.5, 0, Math.PI * 2);
        ctx.fillStyle = homeColor || '#ef4444';
        ctx.fill();
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 1;
        ctx.stroke();

        // Away FW
        const aFwX = normBallX + (isScrum ? 12 : 22) + (isScrum ? -Math.cos(angle) * 8 : i * 3) - pushOffset;
        const aFwY = normBallY + (isScrum ? (i - 3.5) * 5 : (i - 3.5) * 8);
        ctx.beginPath();
        ctx.arc(aFwX, aFwY, 6.5, 0, Math.PI * 2);
        ctx.fillStyle = awayTeam.color || '#3b82f6';
        ctx.fill();
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 1;
        ctx.stroke();
      }

      // Backs
      for (let j = 0; j < 5; j++) {
        const hBkX = normBallX - 45 - j * 16;
        const hBkY = padY + pitchH * 0.2 + j * (pitchH * 0.15);
        ctx.beginPath();
        ctx.arc(hBkX, hBkY, 6, 0, Math.PI * 2);
        ctx.fillStyle = homeColor || '#ef4444';
        ctx.fill();
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 1;
        ctx.stroke();

        const aBkX = normBallX + 45 + j * 16;
        const aBkY = padY + pitchH * 0.2 + j * (pitchH * 0.15);
        ctx.beginPath();
        ctx.arc(aBkX, aBkY, 6, 0, Math.PI * 2);
        ctx.fillStyle = awayTeam.color || '#3b82f6';
        ctx.fill();
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 1;
        ctx.stroke();
      }

      // Ball
      const ballBob = Math.sin(localTime * 6) * 3;
      ctx.save();
      ctx.translate(normBallX, normBallY + ballBob);
      ctx.rotate(0.3 + Math.sin(localTime * 3) * 0.2);

      // Shadow
      ctx.fillStyle = 'rgba(0,0,0,0.35)';
      ctx.beginPath();
      ctx.ellipse(2, 6, 6, 3, 0, 0, Math.PI * 2);
      ctx.fill();

      // Ball body
      ctx.fillStyle = '#f59e0b';
      ctx.beginPath();
      ctx.ellipse(0, 0, 7.5, 4.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#78350f';
      ctx.lineWidth = 1;
      ctx.stroke();

      // Seam
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(0, -4.5);
      ctx.lineTo(0, 4.5);
      ctx.stroke();
      ctx.restore();

      // Rain animation on canvas
      if (weather.type === 'rain' || weather.type === 'heavy_rain') {
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.4)';
        ctx.lineWidth = weather.type === 'heavy_rain' ? 1.5 : 1;
        const slant = weather.windDirection === 'home_to_away' ? 3 : weather.windDirection === 'away_to_home' ? -3 : 0;

        for (const drop of rainDrops.current) {
          ctx.beginPath();
          ctx.moveTo(drop.x, drop.y);
          ctx.lineTo(drop.x + slant, drop.y + drop.length);
          ctx.stroke();

          drop.y += drop.speed;
          drop.x += slant;
          if (drop.y > height) {
            drop.y = -10;
            drop.x = Math.random() * width;
          }
        }
      }

      // Wind gust particles
      if (weather.type === 'windy' && Math.random() < 0.2) {
        particles.current.push({
          x: weather.windDirection === 'home_to_away' ? 0 : width,
          y: Math.random() * height,
          vx: weather.windDirection === 'home_to_away' ? 6 : -6,
          vy: (Math.random() - 0.5) * 1.5,
          life: 0.8,
          color: 'rgba(255, 255, 255, 0.4)'
        });
      }

      // Collision particles
      if (cur.phaseType === 'tackle' || cur.phaseType === 'scrum') {
        if (Math.random() < 0.3) {
          particles.current.push({
            x: normBallX,
            y: normBallY,
            vx: (Math.random() - 0.5) * 3,
            vy: (Math.random() - 0.5) * 3,
            life: 1.0,
            color: Math.random() < 0.5 ? '#fef08a' : '#ffffff'
          });
        }
      }

      // Render & update particles
      for (let p = particles.current.length - 1; p >= 0; p--) {
        const pt = particles.current[p];
        pt.x += pt.vx;
        pt.y += pt.vy;
        pt.life -= 0.04;

        if (pt.life <= 0) {
          particles.current.splice(p, 1);
        } else {
          ctx.fillStyle = pt.color;
          ctx.globalAlpha = pt.life;
          ctx.beginPath();
          ctx.arc(pt.x, pt.y, 2.5 * pt.life, 0, Math.PI * 2);
          ctx.fill();
          ctx.globalAlpha = 1;
        }
      }

      // Top Highlight Banner (Stylish Light-Blue Frost)
      ctx.fillStyle = 'rgba(8, 22, 44, 0.92)';
      ctx.beginPath();
      ctx.roundRect(width / 2 - 110, 8, 220, 24, 6);
      ctx.fill();
      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 1.2;
      ctx.stroke();

      ctx.fillStyle = '#e0f2fe';
      ctx.font = 'bold 11px "Noto Sans JP", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(cur.highlightText || '激しい攻防戦', width / 2, 24);

      ctx.restore();
      animFrameId.current = requestAnimationFrame(renderLoop);
    };

    renderLoop();

    return () => {
      cancelAnimationFrame(animFrameId.current);
    };
  }, [isPlaying, speedMultiplier, advanceSimulation, homeColor, awayTeam.color, weather]);

  // Skip match to end instantly
  const handleSkipToEnd = () => {
    while (!stateRef.current.isFinished && stateRef.current.minute < 80) {
      if (stateRef.current.pendingPenaltyChoice) {
        handleResolvePenaltyChoice('kick_pg');
      }
      advanceSimulation();
    }
  };

  return (
    <div className="flex flex-col gap-3 w-full">
      {/* Top Match Scoreboard Bar with Weather Header (Stylish Light-Blue) */}
      <div className="bg-gradient-to-r from-[#0c1d38]/95 via-[#0f2952]/95 to-[#0c1d38]/95 border border-sky-400/30 rounded-2xl p-4 shadow-xl shadow-sky-950/60 backdrop-blur-md flex flex-col md:flex-row items-center justify-between gap-4">
        {/* Home Team */}
        <div className="flex items-center gap-3 w-full md:w-auto justify-start">
          <div
            className="w-10 h-10 rounded-xl flex items-center justify-center font-bold text-white shadow-md border border-white/20"
            style={{ backgroundColor: homeColor || '#0284c7' }}
          >
            🏉
          </div>
          <div>
            <div className="text-xs text-sky-300/70 font-semibold tracking-wide">HOME</div>
            <div className="font-black text-base text-white">{homeTeamName}</div>
            <div className="text-[11px] text-sky-200/60">平均戦力 {homeAvgRating}</div>
          </div>
        </div>

        {/* Central Score Display & Weather Tag */}
        <div className="flex flex-col items-center">
          <div className="flex items-center gap-2 mb-1">
            <div className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-[#081528] text-sky-300 border border-sky-400/40 flex items-center gap-1.5 shadow-sm">
              <span className={`w-2 h-2 rounded-full ${matchState.isFinished ? 'bg-slate-400' : 'bg-sky-400 animate-ping'}`} />
              {matchState.isFinished ? 'FULL TIME' : `${matchState.minute}'`}
            </div>

            {/* Weather Tag */}
            <div className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-[#081528] border border-sky-500/30 text-cyan-300 flex items-center gap-1">
              <span>{weather.icon}</span>
              <span>{weather.name.split(' ')[0]}</span>
              <span className="text-sky-300/60">風速{weather.windSpeed}m</span>
            </div>
          </div>

          <div className="flex items-center gap-4 text-3xl sm:text-4xl font-black font-mono tracking-tight text-white drop-shadow-[0_2px_10px_rgba(56,189,248,0.25)]">
            <span className={matchState.homeScore > matchState.awayScore ? 'text-sky-300 font-bold drop-shadow-[0_0_12px_rgba(56,189,248,0.6)]' : 'text-slate-100'}>
              {matchState.homeScore}
            </span>
            <span className="text-sky-500/60">-</span>
            <span className={matchState.awayScore > matchState.homeScore ? 'text-sky-300 font-bold drop-shadow-[0_0_12px_rgba(56,189,248,0.6)]' : 'text-slate-100'}>
              {matchState.awayScore}
            </span>
          </div>

          <div className="text-[11px] text-sky-200/70 mt-1 flex gap-3 font-mono">
            <span>T:{matchState.homeTries} G:{matchState.homeConversions} PG:{matchState.homePenaltyGoals}</span>
            <span className="text-sky-400/40">vs</span>
            <span>T:{matchState.awayTries} G:{matchState.awayConversions} PG:{matchState.awayPenaltyGoals}</span>
          </div>
        </div>

        {/* Away Team */}
        <div className="flex items-center gap-3 w-full md:w-auto justify-end">
          <div className="text-right">
            <div className="text-xs text-sky-300/70 font-semibold tracking-wide">AWAY</div>
            <div className="font-black text-base text-white">{awayTeam.name}</div>
            <div className="text-[11px] text-sky-200/60">推定戦力 {awayTeam.power}</div>
          </div>
          <div
            className="w-10 h-10 rounded-xl flex items-center justify-center font-bold text-white shadow-md border border-white/20"
            style={{ backgroundColor: awayTeam.color || '#2563eb' }}
          >
            🛡️
          </div>
        </div>
      </div>

      {/* Special Skill Trigger Pop Banner (Light-Blue Electric Glow) */}
      {activeSkillBadge && (
        <div className="bg-gradient-to-r from-sky-500/20 via-[#0d2344] to-sky-500/20 border border-sky-400/60 p-2.5 rounded-xl shadow-lg shadow-sky-950/40 flex items-center justify-between text-xs animate-in slide-in-from-top duration-300">
          <div className="flex items-center gap-2">
            <span className="px-2 py-0.5 rounded bg-sky-500 text-slate-950 font-bold flex items-center gap-1">
              <Sparkles className="w-3 h-3" /> 特殊スキル発動
            </span>
            <span className="font-bold text-sky-300">【{activeSkillBadge.name}】</span>
            <span className="text-slate-200">({activeSkillBadge.player})</span>
          </div>
          <div className="text-cyan-300 font-mono text-[11px]">{activeSkillBadge.text}</div>
        </div>
      )}

      {/* Canvas Match Pitch with Overlaid Decision Dialog */}
      <div className="relative w-full h-[280px] sm:h-[340px] rounded-2xl overflow-hidden border-2 border-sky-500/30 bg-[#06111f] shadow-2xl shadow-sky-950/70">
        <canvas ref={canvasRef} className="w-full h-full block" />

        {/* Penalty Decision Modal Overlay when pendingPenaltyChoice (Stylish Light-Blue) */}
        {matchState.pendingPenaltyChoice && (
          <div className="absolute inset-0 z-30 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4 animate-in fade-in duration-200">
            <div className="bg-[#0b1b35]/95 border-2 border-sky-400 rounded-2xl p-5 max-w-lg w-full text-center shadow-2xl shadow-sky-500/25 space-y-4">
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-sky-500/20 text-sky-300 text-xs font-bold border border-sky-400/30">
                <Target className="w-3.5 h-3.5 text-sky-400" />
                監督の采配タイム！ 敵陣ペナルティを獲得！
              </div>

              <div>
                <h3 className="text-lg font-black text-white">次の一手を指示してください</h3>
                <p className="text-xs text-sky-200/70 mt-0.5">
                  ゴールまで約 {matchState.pendingPenaltyChoice.distanceMeters}m • キッカー: {kickerPlayer?.name}
                  {weather.type !== 'sunny' && ` • 天候補正: ${weather.name.split(' ')[0]}`}
                </p>
              </div>

              {/* 4 Choices Grid */}
              <div className="grid grid-cols-2 gap-2.5 text-left">
                {/* 1. PG */}
                <button
                  onClick={() => handleResolvePenaltyChoice('kick_pg')}
                  className="p-3 rounded-xl bg-[#071427] border border-sky-500/40 hover:border-sky-300 hover:bg-sky-500/15 transition group"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-xs text-sky-300 group-hover:text-white flex items-center gap-1">
                      <Target className="w-3.5 h-3.5 text-sky-400" /> 1. PGを狙う (3点)
                    </span>
                    <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-sky-500/20 text-sky-300 border border-sky-400/30">
                      成功率 {matchState.pendingPenaltyChoice.pgSuccessRate}%
                    </span>
                  </div>
                  <p className="text-[10px] text-sky-200/60 mt-1">手堅く確実にプレースキックでスコアを刻む</p>
                </button>

                {/* 2. Kick to Touch & Maul */}
                <button
                  onClick={() => handleResolvePenaltyChoice('kick_touch')}
                  className="p-3 rounded-xl bg-[#071427] border border-emerald-500/40 hover:border-emerald-300 hover:bg-emerald-500/15 transition group"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-xs text-emerald-400 group-hover:text-emerald-300 flex items-center gap-1">
                      <Users className="w-3.5 h-3.5" /> 2. タッチキック＆モール
                    </span>
                    <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-emerald-500/20 text-emerald-300">
                      5〜7点狙い
                    </span>
                  </div>
                  <p className="text-[10px] text-sky-200/60 mt-1">敵陣5mラインアウトからFW結束モールでトライを奪取</p>
                </button>

                {/* 3. Scrum */}
                <button
                  onClick={() => handleResolvePenaltyChoice('scrum')}
                  className="p-3 rounded-xl bg-[#071427] border border-indigo-500/40 hover:border-indigo-300 hover:bg-indigo-500/15 transition group"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-xs text-indigo-400 group-hover:text-indigo-300 flex items-center gap-1">
                      <Flame className="w-3.5 h-3.5" /> 3. スクラム選択
                    </span>
                    <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-indigo-500/20 text-indigo-300">
                      FW肉弾戦
                    </span>
                  </div>
                  <p className="text-[10px] text-sky-200/60 mt-1">セットピースで相手パックを粉砕し反則誘発や突進</p>
                </button>

                {/* 4. Tap & Go */}
                <button
                  onClick={() => handleResolvePenaltyChoice('tap_and_go')}
                  className="p-3 rounded-xl bg-[#071427] border border-cyan-500/40 hover:border-cyan-300 hover:bg-cyan-500/15 transition group"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-xs text-cyan-300 group-hover:text-white flex items-center gap-1">
                      <Zap className="w-3.5 h-3.5 text-cyan-400" /> 4. タップ＆ゴー
                    </span>
                    <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-cyan-500/20 text-cyan-300">
                      電光石火
                    </span>
                  </div>
                  <p className="text-[10px] text-sky-200/60 mt-1">相手が10m後退しきる前に素早く仕掛けて突破</p>
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Momentum Indicator bar along bottom (Stylized Light-Blue / Cyan) */}
        <div className="absolute bottom-2 left-4 right-4 bg-[#08162b]/90 backdrop-blur rounded-lg p-2 border border-sky-500/30 flex items-center gap-3 text-xs text-slate-300">
          <span className="font-bold text-sky-300 whitespace-nowrap flex items-center gap-1">
            <Flame className="w-3.5 h-3.5 text-sky-400" /> モメンタム
          </span>
          <div className="w-full bg-[#050f1d] h-2 rounded-full overflow-hidden flex border border-sky-500/20">
            <div
              className="h-full bg-gradient-to-r from-sky-400 via-cyan-400 to-blue-500 transition-all duration-300 shadow-sm shadow-sky-400/50"
              style={{ width: `${matchState.homeMomentum}%` }}
            />
            <div
              className="h-full bg-slate-700/80 transition-all duration-300"
              style={{ width: `${100 - matchState.homeMomentum}%` }}
            />
          </div>
          <span className="text-[11px] text-sky-200/70 whitespace-nowrap font-mono">
            陣地 {matchState.stats.territoryHome}%
          </span>
        </div>
      </div>

      {/* Match Controls & Live Commentary Panel (Light-Blue Stylized Layout) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-3">
        {/* Controls & Strategy Setting (4 cols) */}
        <div className="lg:col-span-4 bg-[#0c1d38]/90 border border-sky-500/25 rounded-xl p-3 flex flex-col justify-between gap-2.5 shadow-lg shadow-sky-950/40">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <button
                id="match-play-toggle-btn"
                onClick={() => setIsPlaying(!isPlaying)}
                disabled={matchState.isFinished || !!matchState.pendingPenaltyChoice}
                className="p-2 rounded-lg bg-gradient-to-r from-sky-500 to-blue-600 hover:from-sky-400 hover:to-blue-500 text-white font-bold transition disabled:opacity-50 shadow-md shadow-sky-500/30"
                title={isPlaying ? '一時停止' : '再生'}
              >
                {isPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
              </button>

              <button
                id="match-speed-btn"
                onClick={() => setSpeedMultiplier(s => (s === 1 ? 2 : s === 2 ? 4 : 1))}
                disabled={matchState.isFinished}
                className="px-3 py-1.5 rounded-lg bg-[#081528] hover:bg-sky-950/80 text-xs text-sky-200 border border-sky-500/30 font-mono transition flex items-center gap-1 shadow-sm"
              >
                <FastForward className="w-3.5 h-3.5 text-sky-400" />
                {speedMultiplier}x 速
              </button>
            </div>

            <button
              id="match-skip-btn"
              onClick={handleSkipToEnd}
              disabled={matchState.isFinished}
              className="px-3 py-1.5 rounded-lg bg-[#081528] hover:bg-sky-950/80 text-xs text-sky-300 border border-sky-500/30 transition flex items-center gap-1.5 disabled:opacity-40 shadow-sm"
            >
              <SkipForward className="w-3.5 h-3.5" />
              結果へスキップ
            </button>
          </div>

          {/* Tactical Strategy Selector (Preset booking to reduce continuous clicking) */}
          <div className="pt-2 border-t border-sky-500/20 text-xs">
            <div className="flex justify-between items-center mb-1 text-[11px] text-sky-200/70">
              <span>ペナルティ采配方針 (事前予約):</span>
              <span className="font-bold text-sky-300 font-mono">
                {strategyMode === 'ask' ? '都度指示 (手動)' : strategyMode === 'pg' ? '常にPG狙い' : strategyMode === 'touch' ? '常にタッチキック' : '常にスクラム'}
              </span>
            </div>
            <div className="grid grid-cols-4 gap-1">
              {[
                { id: 'ask', label: '手動指示' },
                { id: 'pg', label: '常にPG' },
                { id: 'touch', label: 'モール' },
                { id: 'scrum', label: 'スクラム' }
              ].map(m => (
                <button
                  key={m.id}
                  onClick={() => setStrategyMode(m.id as typeof strategyMode)}
                  className={`py-1 text-[10px] rounded border transition ${
                    strategyMode === m.id
                      ? 'bg-gradient-to-r from-sky-500 to-blue-600 text-white font-bold border-sky-400 shadow-sm shadow-sky-500/30'
                      : 'bg-[#081528] text-sky-300/70 border-sky-900/60 hover:text-white hover:bg-sky-900/40'
                  }`}
                >
                  {m.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Live Match Stats (3 cols) */}
        <div className="lg:col-span-3 bg-[#0c1d38]/90 border border-sky-500/25 rounded-xl p-3 flex flex-col justify-around text-center text-xs shadow-lg shadow-sky-950/40">
          <div className="flex justify-between items-center py-1 border-b border-sky-500/15">
            <span className="text-sky-300/70">ボール支配率</span>
            <span className="font-bold text-sky-100 font-mono">
              {matchState.stats.possessionHome}% - {matchState.stats.possessionAway}%
            </span>
          </div>
          <div className="flex justify-between items-center py-1 border-b border-sky-500/15">
            <span className="text-sky-300/70">成功タックル数</span>
            <span className="font-bold text-sky-100 font-mono">{matchState.stats.tacklesHome}回</span>
          </div>
          <div className="flex justify-between items-center py-1">
            <span className="text-sky-300/70">獲得スクラム</span>
            <span className="font-bold text-sky-100 font-mono">{matchState.stats.scrumWonHome}本</span>
          </div>
        </div>

        {/* Live Ticker Commentary (5 cols) */}
        <div className="lg:col-span-5 bg-[#0c1d38]/90 border border-sky-500/25 rounded-xl p-3 h-32 overflow-y-auto space-y-1.5 font-sans text-xs scrollbar-thin shadow-lg shadow-sky-950/40">
          <div className="text-[11px] font-bold text-sky-300 flex items-center justify-between sticky top-0 bg-[#0c1d38] pb-1 border-b border-sky-500/20">
            <span className="flex items-center gap-1">
              <Activity className="w-3.5 h-3.5 text-sky-400" /> 実況・戦況レポート
            </span>
            <span className="text-[10px] text-cyan-300 font-mono">{weather.name.split(' ')[0]}</span>
          </div>
          {matchState.commentaries.map(c => (
            <div
              key={c.id}
              className={`p-1.5 rounded text-xs transition-all ${
                c.type === 'try'
                  ? 'bg-sky-500/20 text-sky-200 font-bold border border-sky-400/40'
                  : c.type === 'turnover'
                  ? 'bg-emerald-500/15 text-emerald-300 font-medium'
                  : c.type === 'kick'
                  ? 'bg-cyan-500/15 text-cyan-200'
                  : 'text-sky-100/90'
              }`}
            >
              {c.text}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
