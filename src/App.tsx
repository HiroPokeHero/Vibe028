import React, { useState, useEffect } from 'react';
import {
  GameConfig,
  ClubState,
  Player,
  TeamTactics,
  TournamentTeam,
  MatchHistoryItem,
  SelectionTeam
} from './types';
import { generateInitialSquad, calculateOverall } from './utils/playerGenerator';
import { TrainingView } from './components/TrainingView';
import { FacilityView } from './components/FacilityView';
import { TacticsView } from './components/TacticsView';
import { ScoutView } from './components/ScoutView';
import { SeasonView } from './components/SeasonView';
import { SelectionTeamView } from './components/SelectionTeamView';
import { MatchCanvas } from './components/MatchCanvas';
import { PlayerCardModal } from './components/PlayerCardModal';
import { MatchResultModal } from './components/MatchResultModal';
import {
  Trophy,
  Dumbbell,
  Target,
  Building2,
  Compass,
  Calendar,
  Coins,
  Users,
  Shield,
  RotateCcw,
  Sparkles,
  Download,
  Upload,
  Swords,
  Globe
} from 'lucide-react';

const SAVE_KEY = 'rugby_club_master_v1';

export default function App() {
  const [config, setConfig] = useState<GameConfig | null>(null);
  const [activeTab, setActiveTab] = useState<'season' | 'training' | 'tactics' | 'selection' | 'facility' | 'scout'>('season');

  // Club State
  const [club, setClub] = useState<ClubState | null>(null);

  // Active match state
  const [activeMatchOpponent, setActiveMatchOpponent] = useState<TournamentTeam | null>(null);
  const [isExhibitionMatch, setIsExhibitionMatch] = useState<boolean>(false);
  const [exhibitionStarters, setExhibitionStarters] = useState<Player[]>([]);
  const [exhibitionTeamName, setExhibitionTeamName] = useState<string>('');

  // Modals
  const [selectedPlayer, setSelectedPlayer] = useState<Player | null>(null);
  const [matchResultData, setMatchResultData] = useState<{
    homeScore: number;
    awayScore: number;
    homeTries: number;
    awayTries: number;
    homeConversions: number;
    awayConversions: number;
    homePenaltyGoals: number;
    awayPenaltyGoals: number;
    opponentName: string;
    ticketRevenue: number;
    merchRevenue: number;
    fansGained: number;
    isTournamentWinner?: boolean;
    tournamentRewardFunds?: number;
    tournamentName?: string;
  } | null>(null);

  // 1. Load JSON configuration
  useEffect(() => {
    fetch(`${import.meta.env.BASE_URL}config/game_config.json`)
      .then(res => {
        if (!res.ok) {
          throw new Error(`HTTP ${res.status}`);
        }
        return res.json();
      })
      .then((cfg: GameConfig) => {
        setConfig(cfg);

        // Check local storage for existing save
        const saved = localStorage.getItem(SAVE_KEY);
        if (saved) {
          try {
            const parsed = JSON.parse(saved);
            setClub(parsed);
            return;
          } catch (e) {
            console.error('Failed to load save:', e);
          }
        }

        // Initialize new club
        const initialSquad = generateInitialSquad();
        const starters = initialSquad.slice(0, 15).map(p => p.id);
        const bench = initialSquad.slice(15).map(p => p.id);

        const initialTactics: TeamTactics = {
          attackStyleId: cfg.tactics.attackStyles[0]?.id || 'fw_power',
          defenseStyleId: cfg.tactics.defenseStyles[0]?.id || 'blitz',
          setPieceFocusId: cfg.tactics.setPieceFocus[0]?.id || 'scrum_dominate',
          captainId: starters[7] || starters[0], // No.8 or PR
          kickerId: starters[9] || starters[14], // SO or FB
          starters,
          bench
        };

        const initialClub: ClubState = {
          teamName: 'ブレイブ・ライオンズ RFC',
          primaryColor: '#dc2626',
          secondaryColor: '#f59e0b',
          year: 1,
          month: 4,
          week: 1,
          funds: cfg.initialFunds,
          fans: cfg.initialFans,
          facilityLevels: {
            stadium: 1,
            training: 1,
            gym: 1,
            medical: 1,
            clubhouse: 1,
            scouting: 1
          },
          players: initialSquad,
          tactics: initialTactics,
          currentTournamentIndex: 0,
          currentMatchIndex: 0,
          history: [],
          trophies: []
        };

        setClub(initialClub);
      })
      .catch(err => console.error('Error fetching game_config.json:', err));
  }, []);

  // Save club state whenever updated
  useEffect(() => {
    if (club) {
      localStorage.setItem(SAVE_KEY, JSON.stringify(club));
    }
  }, [club]);

  if (!config || !club) {
    return (
      <div className="min-h-screen bg-slate-950 flex flex-col items-center justify-center text-slate-100 p-4">
        <div className="w-12 h-12 rounded-full border-4 border-amber-500 border-t-transparent animate-spin mb-4" />
        <p className="text-sm font-bold text-slate-300">ラグビー クラブマスター 設定ファイルを読み込み中...</p>
      </div>
    );
  }

  // Calculate team power rating
  const starterPlayers = club.tactics.starters
    .map(id => club.players.find(p => p.id === id))
    .filter((p): p is Player => !!p);
  const teamOverall = starterPlayers.length > 0
    ? Math.round(starterPlayers.reduce((a, b) => a + b.overall, 0) / starterPlayers.length)
    : 50;

  // Training updates handler
  const handleUpdatePlayers = (updatedPlayers: Player[], cost: number, logMsg: string) => {
    setClub(prev => {
      if (!prev) return prev;
      return {
        ...prev,
        funds: Math.max(0, prev.funds - cost),
        players: updatedPlayers,
        lastTrainingLog: logMsg
      };
    });
  };

  // Facility upgrade handler
  const handleUpgradeFacility = (facilityId: string, cost: number) => {
    setClub(prev => {
      if (!prev) return prev;
      const currentLvl = prev.facilityLevels[facilityId] || 1;
      return {
        ...prev,
        funds: Math.max(0, prev.funds - cost),
        facilityLevels: {
          ...prev.facilityLevels,
          [facilityId]: currentLvl + 1
        }
      };
    });
  };

  // Scout signed player handler
  const handleSignPlayer = (newPlayer: Player, signingCost: number) => {
    setClub(prev => {
      if (!prev) return prev;
      return {
        ...prev,
        funds: Math.max(0, prev.funds - signingCost),
        players: [newPlayer, ...prev.players]
      };
    });
  };

  // Finish match handler
  const handleFinishMatch = (matchStats: {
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
  }) => {
    if (!activeMatchOpponent) return;

    const isWin = matchStats.homeScore > matchStats.awayScore;
    const isDraw = matchStats.homeScore === matchStats.awayScore;
    const curTourney = config.tournaments[club.currentTournamentIndex] || config.tournaments[0];

    // Stadium & Clubhouse economics
    const stadiumLvl = club.facilityLevels['stadium'] || 1;
    const stadiumDef = config.facilities.find(f => f.id === 'stadium')?.levels[stadiumLvl - 1];
    const capacity = stadiumDef?.capacity || 2500;
    const ticketPrice = stadiumDef?.ticketPrice || 1500;

    const clubhouseLvl = club.facilityLevels['clubhouse'] || 1;
    const clubhouseDef = config.facilities.find(f => f.id === 'clubhouse')?.levels[clubhouseLvl - 1];
    const merchBonus = clubhouseDef?.merchBonus || 1.0;
    const fanBonus = clubhouseDef?.fanBonus || 10;

    // Attendance calculation
    const attendance = Math.min(capacity, Math.round(club.fans * (1.2 + Math.random() * 0.4)));
    const ticketRevenue = attendance * ticketPrice;
    const merchRevenue = Math.round(club.fans * 120 * merchBonus);
    const fansGained = Math.round((isWin ? 280 : isDraw ? 100 : 40) + fanBonus);

    // Check if tournament was won
    const isLastMatchOfTournament = club.currentMatchIndex >= curTourney.teams.length - 1;
    let tournamentReward = 0;
    let newTrophies = [...club.trophies];
    let nextTournamentIndex = club.currentTournamentIndex;
    let nextMatchIndex = club.currentMatchIndex + 1;

    if (isExhibitionMatch) {
      tournamentReward = isWin ? 5000000 : 1500000;
      if (isWin) {
        newTrophies.push(`【代表戦勝利】対 ${activeMatchOpponent.name}`);
      }
      nextMatchIndex = club.currentMatchIndex; // 親善試合では公式戦日程を進めない
    } else if (isLastMatchOfTournament) {
      if (isWin) {
        tournamentReward = curTourney.rewardFunds;
        newTrophies.push(`${curTourney.name} 覇者`);
        if (nextTournamentIndex < config.tournaments.length - 1) {
          nextTournamentIndex++;
        }
      }
      nextMatchIndex = 0; // reset match index for next tournament or new season
    }

    // Update players exp, fatigue, and individual match records
    const updatedPlayers = club.players.map(p => {
      const isStarter = club.tactics.starters.includes(p.id);
      if (!isStarter) return p;

      // Add match stats
      const tries = Math.random() < 0.2 ? 1 : 0;
      const tackles = Math.floor(Math.random() * 8) + 3;

      // Experience boost
      const expGain = isWin ? 15 : 8;
      const newExp = p.exp + expGain;
      const willLevelUp = newExp >= 100;

      const newStats = { ...p.stats };
      if (willLevelUp) {
        newStats.speed = Math.min(99, newStats.speed + (p.category === 'BK' ? 1 : 0));
        newStats.power = Math.min(99, newStats.power + (p.category === 'FW' ? 1 : 0));
        newStats.tackle = Math.min(99, newStats.tackle + 1);
        newStats.rugbyIq = Math.min(99, newStats.rugbyIq + 1);
      }

      // Recover stamina slightly via medical facility
      const medLvl = club.facilityLevels['medical'] || 1;
      const medDef = config.facilities.find(f => f.id === 'medical')?.levels[medLvl - 1];
      const recoveryRate = medDef?.recoveryRate || 1.0;
      const staminaDrain = Math.max(10, Math.round(25 / recoveryRate));

      return {
        ...p,
        matchesPlayed: p.matchesPlayed + 1,
        triesScored: p.triesScored + tries,
        tacklesCount: p.tacklesCount + tackles,
        exp: willLevelUp ? newExp - 100 : newExp,
        level: willLevelUp ? p.level + 1 : p.level,
        stats: {
          ...newStats,
          stamina: Math.max(15, p.stats.stamina - staminaDrain)
        },
        overall: calculateOverall(newStats, p.category)
      };
    });

    const historyItem: MatchHistoryItem = {
      id: `h_${Date.now()}`,
      dateStr: `${club.year}年${club.month}月 第${club.week}週`,
      tournamentName: isExhibitionMatch ? 'ドリーム選抜 国際テストマッチ' : curTourney.name,
      opponentName: activeMatchOpponent.name,
      homeScore: matchStats.homeScore,
      awayScore: matchStats.awayScore,
      result: isWin ? 'win' : isDraw ? 'draw' : 'loss',
      revenue: ticketRevenue + merchRevenue + tournamentReward,
      fanChange: fansGained
    };

    // Advance calendar
    let nextWeek = club.week + 1;
    let nextMonth = club.month;
    let nextYear = club.year;
    if (nextWeek > 4) {
      nextWeek = 1;
      nextMonth++;
      if (nextMonth > 12) {
        nextMonth = 1;
        nextYear++;
      }
    }

    setClub(prev => {
      if (!prev) return prev;
      return {
        ...prev,
        year: nextYear,
        month: nextMonth,
        week: nextWeek,
        funds: prev.funds + ticketRevenue + merchRevenue + tournamentReward,
        fans: prev.fans + fansGained,
        currentTournamentIndex: nextTournamentIndex,
        currentMatchIndex: nextMatchIndex,
        players: updatedPlayers,
        trophies: newTrophies,
        history: [historyItem, ...prev.history]
      };
    });

    setMatchResultData({
      homeScore: matchStats.homeScore,
      awayScore: matchStats.awayScore,
      homeTries: matchStats.homeTries,
      awayTries: matchStats.awayTries,
      homeConversions: matchStats.homeConversions,
      awayConversions: matchStats.awayConversions,
      homePenaltyGoals: matchStats.homePenaltyGoals,
      awayPenaltyGoals: matchStats.awayPenaltyGoals,
      opponentName: activeMatchOpponent.name,
      ticketRevenue,
      merchRevenue,
      fansGained,
      isTournamentWinner: isLastMatchOfTournament && isWin && !isExhibitionMatch,
      tournamentRewardFunds: tournamentReward,
      tournamentName: isExhibitionMatch ? '世界強豪 国際テストマッチ' : curTourney.name
    });
  };

  // Reset Game Data
  const handleResetGame = () => {
    if (window.confirm('ゲームデータを初期化して最初から始めますか？')) {
      localStorage.removeItem(SAVE_KEY);
      window.location.reload();
    }
  };

  return (
    <div className="min-h-screen bg-[#08101d] text-slate-100 flex flex-col font-sans">
      {/* Top Main Navigation Header (Stylish Light-Blue) */}
      <header className="sticky top-0 z-40 bg-[#0c1b33]/90 backdrop-blur-md border-b border-sky-500/20 shadow-lg shadow-sky-950/50">
        <div className="max-w-7xl mx-auto px-4 py-3 flex flex-wrap items-center justify-between gap-4">
          {/* Club Identity */}
          <div className="flex items-center gap-3">
            <div
              className="w-10 h-10 rounded-2xl flex items-center justify-center font-black text-xl shadow-md border border-sky-400/30"
              style={{ backgroundColor: club.primaryColor }}
            >
              🏉
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="font-black text-base text-white tracking-tight">{club.teamName}</h1>
                <span className="text-[10px] px-2 py-0.5 rounded-full bg-sky-500/20 text-sky-300 font-bold border border-sky-400/40 shadow-sm">
                  OVR {teamOverall}
                </span>
              </div>
              <div className="text-xs text-sky-200/60 font-mono">
                {club.year}年目 {club.month}月 第{club.week}週 • {config.tournaments[club.currentTournamentIndex]?.name}
              </div>
            </div>
          </div>

          {/* Club Key Indicators (Funds, Fans, Quick actions) */}
          <div className="flex items-center gap-2 sm:gap-4 text-xs font-mono">
            <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#081528] border border-sky-500/20 shadow-sm">
              <Coins className="w-4 h-4 text-sky-400" />
              <span className="text-sky-300/70">資金:</span>
              <span className="font-bold text-sky-300">¥{(club.funds / 10000).toLocaleString()}万</span>
            </div>

            <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#081528] border border-sky-500/20 shadow-sm">
              <Users className="w-4 h-4 text-cyan-400" />
              <span className="text-sky-300/70">ファン:</span>
              <span className="font-bold text-cyan-300">{club.fans.toLocaleString()}人</span>
            </div>

            <button
              onClick={handleResetGame}
              title="データをリセット"
              className="p-2 rounded-xl bg-[#081528] border border-sky-500/20 text-sky-400/70 hover:text-rose-400 hover:bg-rose-950/30 transition shadow-sm"
            >
              <RotateCcw className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Tab Navigation Menu */}
        <div className="max-w-7xl mx-auto px-4 flex gap-2 overflow-x-auto scrollbar-none border-t border-sky-500/15 pt-1.5 pb-2 text-xs font-bold">
          {[
            { id: 'season', label: 'シーズン・公式戦', icon: Calendar },
            { id: 'training', label: '選手育成・特訓', icon: Dumbbell },
            { id: 'tactics', label: '戦術・スタメン', icon: Target },
            { id: 'selection', label: '選抜ドリームXV・代表戦', icon: Trophy },
            { id: 'facility', label: 'スタジアム・施設', icon: Building2 },
            { id: 'scout', label: 'スカウト・補強', icon: Compass }
          ].map(tab => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => {
                  setActiveTab(tab.id as typeof activeTab);
                  setActiveMatchOpponent(null); // Return from match if in match view
                }}
                className={`px-4 py-2 rounded-xl transition flex items-center gap-2 whitespace-nowrap border ${
                  isActive
                    ? 'bg-gradient-to-r from-sky-500 to-blue-600 text-white shadow-md shadow-sky-500/25 border-sky-400/40'
                    : 'text-sky-200/70 hover:text-white hover:bg-sky-950/40 border-transparent'
                }`}
              >
                <Icon className="w-4 h-4" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>
      </header>

      {/* Main Content Area */}
      <main className="flex-1 max-w-7xl w-full mx-auto p-4 sm:p-6 space-y-6">
        {/* If Active Match is happening */}
        {activeMatchOpponent ? (
          <div className="space-y-4 animate-in fade-in duration-300">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-black text-white flex items-center gap-2">
                <Swords className="w-5 h-5 text-sky-400" />
                {isExhibitionMatch ? '世界強豪 国際テストマッチ' : '公式戦 ライブシミュレーション'}
              </h2>
              <button
                onClick={() => {
                  setActiveMatchOpponent(null);
                  setIsExhibitionMatch(false);
                }}
                className="text-xs px-3 py-1.5 rounded-lg bg-[#0c1d38] border border-sky-500/30 text-sky-200 hover:text-white hover:bg-sky-900/50 transition"
              >
                試合画面を閉じる
              </button>
            </div>

            <MatchCanvas
              homeTeamName={isExhibitionMatch ? exhibitionTeamName : club.teamName}
              homeColor={isExhibitionMatch ? '#b45309' : club.primaryColor}
              awayTeam={activeMatchOpponent}
              starters={isExhibitionMatch ? exhibitionStarters : starterPlayers}
              tactics={club.tactics}
              onFinishMatch={handleFinishMatch}
            />
          </div>
        ) : (
          <>
            {activeTab === 'season' && (
              <SeasonView
                club={club}
                tournaments={config.tournaments}
                onStartMatch={opponent => {
                  setIsExhibitionMatch(false);
                  setActiveMatchOpponent(opponent);
                }}
              />
            )}

            {activeTab === 'training' && (
              <TrainingView
                players={club.players}
                trainingPrograms={config.trainingPrograms}
                facilityLevels={club.facilityLevels}
                facilities={config.facilities}
                funds={club.funds}
                onUpdatePlayers={handleUpdatePlayers}
                onSelectPlayer={player => setSelectedPlayer(player)}
              />
            )}

            {activeTab === 'tactics' && (
              <TacticsView
                players={club.players}
                tactics={club.tactics}
                tacticsMaster={config.tactics}
                primaryColor={club.primaryColor}
                onUpdateTactics={newTactics => setClub(prev => prev ? { ...prev, tactics: newTactics } : prev)}
                onSelectPlayer={player => setSelectedPlayer(player)}
              />
            )}

            {activeTab === 'selection' && (
              <SelectionTeamView
                clubPlayers={club.players}
                savedSelectionTeam={club.selectionTeam}
                funds={club.funds}
                onSaveSelectionTeam={team => {
                  setClub(prev => prev ? { ...prev, selectionTeam: team } : prev);
                }}
                onStartExhibitionMatch={(opponent, selTeam) => {
                  setIsExhibitionMatch(true);
                  setExhibitionTeamName(selTeam.name);
                  const candidatePool = [...club.players, ...(selTeam.guestStars || [])];
                  const chosenStarters = selTeam.starters.map(
                    id => candidatePool.find(p => p.id === id) || candidatePool[0]
                  );
                  setExhibitionStarters(chosenStarters);
                  setActiveMatchOpponent(opponent);
                }}
                onSelectPlayer={player => setSelectedPlayer(player)}
              />
            )}

            {activeTab === 'facility' && (
              <FacilityView
                club={club}
                facilities={config.facilities}
                onUpgradeFacility={handleUpgradeFacility}
              />
            )}

            {activeTab === 'scout' && (
              <ScoutView
                club={club}
                onSignPlayer={handleSignPlayer}
                onSelectPlayer={player => setSelectedPlayer(player)}
              />
            )}
          </>
        )}
      </main>

      {/* Player Detail Modal with Canvas Radar Chart */}
      <PlayerCardModal
        player={selectedPlayer}
        onClose={() => setSelectedPlayer(null)}
        tactics={club.tactics}
        onSetCaptain={pid => {
          setClub(prev => prev ? { ...prev, tactics: { ...prev.tactics, captainId: pid } } : prev);
        }}
        onSetKicker={pid => {
          setClub(prev => prev ? { ...prev, tactics: { ...prev.tactics, kickerId: pid } } : prev);
        }}
      />

      {/* Match Result Modal */}
      <MatchResultModal
        isOpen={!!matchResultData}
        onClose={() => {
          setMatchResultData(null);
          setActiveMatchOpponent(null);
          setIsExhibitionMatch(false);
          setExhibitionStarters([]);
        }}
        resultData={matchResultData}
      />
    </div>
  );
}
