import React from 'react';
import { Tournament, TournamentTeam, ClubState, Player } from '../types';
import { Trophy, Swords, Calendar, Award, CheckCircle2, ChevronRight, Shield } from 'lucide-react';

interface SeasonViewProps {
  club: ClubState;
  tournaments: Tournament[];
  onStartMatch: (opponent: TournamentTeam) => void;
}

export const SeasonView: React.FC<SeasonViewProps> = ({
  club,
  tournaments,
  onStartMatch
}) => {
  const currentTourney = tournaments[club.currentTournamentIndex] || tournaments[0];
  const currentMatchIdx = club.currentMatchIndex;
  const opponent = currentTourney.teams[currentMatchIdx] || currentTourney.teams[0];

  // Calculate team rating
  const starterPlayers = club.tactics.starters
    .map(id => club.players.find(p => p.id === id))
    .filter((p): p is Player => !!p);
  const homePower = starterPlayers.length > 0
    ? Math.round(starterPlayers.reduce((a, b) => a + b.overall, 0) / starterPlayers.length)
    : 60;

  return (
    <div className="space-y-6">
      {/* Current Tournament Hero Banner */}
      <div className="relative overflow-hidden bg-gradient-to-r from-[#0c1e3a] via-[#0f2a54] to-[#0a172c] border border-sky-500/30 rounded-3xl p-6 shadow-2xl shadow-sky-950/50">
        <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div>
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-sky-500/20 border border-sky-400/40 text-sky-300 text-xs font-bold mb-3 shadow-sm">
              <Trophy className="w-3.5 h-3.5 text-sky-400" />
              ステージ {club.currentTournamentIndex + 1} / {tournaments.length}
            </div>
            <h2 className="text-2xl sm:text-3xl font-black text-white tracking-tight">
              {currentTourney.name}
            </h2>
            <p className="text-sm text-sky-100/80 mt-1 max-w-xl">
              {currentTourney.description}
            </p>

            <div className="flex flex-wrap gap-4 mt-4 text-xs font-mono">
              <span className="text-sky-300 font-bold">
                制覇報酬: ¥{(currentTourney.rewardFunds / 10000).toLocaleString()}万円
              </span>
              <span className="text-cyan-300 font-bold">
                獲得ファン: +{currentTourney.rewardFans.toLocaleString()}人
              </span>
            </div>
          </div>

          {/* Next Match Challenge Card */}
          <div className="w-full md:w-auto bg-[#071325]/90 border border-sky-400/40 rounded-2xl p-4 shadow-xl flex flex-col items-center text-center">
            <div className="text-xs text-sky-300/70 font-medium mb-1">次節公式戦 (第{currentMatchIdx + 1}節)</div>
            <div className="flex items-center gap-4 my-2">
              <div>
                <div className="font-bold text-sm text-white">{club.teamName}</div>
                <div className="text-xs text-sky-300 font-mono">戦力 {homePower}</div>
              </div>
              <span className="text-sky-500/50 font-black text-lg">VS</span>
              <div>
                <div className="font-bold text-sm text-white">{opponent.name}</div>
                <div className="text-xs text-cyan-300 font-mono">戦力 {opponent.power}</div>
              </div>
            </div>

            <button
              id="start-match-btn"
              onClick={() => onStartMatch(opponent)}
              className="mt-3 w-full py-2.5 px-6 rounded-xl bg-gradient-to-r from-sky-500 to-blue-600 hover:from-sky-400 hover:to-blue-500 text-white font-black text-sm shadow-lg shadow-sky-500/30 transition flex items-center justify-center gap-2"
            >
              <Swords className="w-4 h-4 text-white" />
              キックオフ！ 試合を開始する
            </button>
          </div>
        </div>
      </div>

      {/* Tournament League Table & Opponent Cards */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Opponents in this tournament */}
        <div className="lg:col-span-7 bg-[#0c1d38]/90 border border-sky-500/20 rounded-2xl p-5 shadow-lg shadow-sky-950/40">
          <h3 className="text-sm font-bold text-sky-100 mb-4 flex items-center justify-between">
            <span className="flex items-center gap-2">
              <Calendar className="w-4 h-4 text-sky-400" />
              大会日程・対戦相手一覧
            </span>
            <span className="text-xs text-sky-300/60 font-mono">
              進捗: {currentMatchIdx} / {currentTourney.teams.length} 試合完了
            </span>
          </h3>

          <div className="space-y-3">
            {currentTourney.teams.map((tm, idx) => {
              const isPast = idx < currentMatchIdx;
              const isCurrent = idx === currentMatchIdx;

              return (
                <div
                  key={tm.name}
                  className={`p-3.5 rounded-xl border transition flex items-center justify-between ${
                    isCurrent
                      ? 'bg-sky-500/15 border-sky-400 shadow-md ring-1 ring-sky-400/80'
                      : isPast
                      ? 'bg-[#071325]/40 border-sky-900/30 opacity-60'
                      : 'bg-[#071325]/80 border-sky-900/40'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <span className="w-6 h-6 rounded-full bg-[#0d2242] text-sky-200 font-mono text-xs flex items-center justify-center font-bold border border-sky-500/30">
                      {idx + 1}
                    </span>
                    <div
                      className="w-3.5 h-3.5 rounded-full ring-1 ring-white/20"
                      style={{ backgroundColor: tm.color }}
                    />
                    <div>
                      <div className="font-bold text-sm text-white">{tm.name}</div>
                      <div className="text-[11px] text-sky-200/60">チーム推定戦力: {tm.power}</div>
                    </div>
                  </div>

                  <div>
                    {isPast ? (
                      <span className="text-xs text-emerald-400 flex items-center gap-1 font-mono">
                        <CheckCircle2 className="w-3.5 h-3.5" /> 対戦済
                      </span>
                    ) : isCurrent ? (
                      <span className="text-xs px-2.5 py-1 rounded bg-sky-500 text-slate-950 font-black shadow-sm">
                        次戦
                      </span>
                    ) : (
                      <span className="text-xs text-sky-400/40">未対戦</span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Trophy Cabinet & Season History */}
        <div className="lg:col-span-5 space-y-4">
          {/* Trophy Cabinet */}
          <div className="bg-[#0c1d38]/90 border border-sky-500/20 rounded-2xl p-5 shadow-lg shadow-sky-950/40">
            <h3 className="text-sm font-bold text-sky-100 mb-3 flex items-center gap-2">
              <Trophy className="w-4 h-4 text-sky-400" />
              獲得トロフィー・栄光の軌跡
            </h3>

            {club.trophies.length > 0 ? (
              <div className="flex flex-wrap gap-2">
                {club.trophies.map((tr, i) => (
                  <div
                    key={i}
                    className="p-2.5 rounded-xl bg-sky-500/15 border border-sky-400/40 text-sky-200 text-xs font-bold flex items-center gap-2 shadow-sm"
                  >
                    🏆 {tr}
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-xs text-sky-200/50 py-4 text-center">
                まだ獲得したトロフィーはありません。<br />地域リーグを制覇して最初のトロフィーを勝ち取ろう！
              </div>
            )}
          </div>

          {/* Recent Match History */}
          <div className="bg-[#0c1d38]/90 border border-sky-500/20 rounded-2xl p-5 shadow-lg shadow-sky-950/40">
            <h3 className="text-sm font-bold text-sky-100 mb-3 flex items-center gap-2">
              <Award className="w-4 h-4 text-cyan-400" />
              直近の公式戦戦績 ({club.history.length}試合)
            </h3>

            <div className="space-y-2 max-h-56 overflow-y-auto scrollbar-thin">
              {club.history.length > 0 ? (
                club.history.slice(0, 6).map(h => (
                  <div
                    key={h.id}
                    className="p-2.5 rounded-lg bg-[#071325]/70 border border-sky-900/30 text-xs flex items-center justify-between"
                  >
                    <div>
                      <div className="font-bold text-white">vs {h.opponentName}</div>
                      <div className="text-[10px] text-sky-300/60">{h.tournamentName} • {h.dateStr}</div>
                    </div>

                    <div className="text-right">
                      <span className={`font-mono font-bold text-sm ${
                        h.result === 'win' ? 'text-sky-300' : 'text-slate-400'
                      }`}>
                        {h.homeScore} - {h.awayScore}
                      </span>
                      <div className={`text-[10px] font-bold ${
                        h.result === 'win' ? 'text-emerald-400' : 'text-rose-400'
                      }`}>
                        {h.result === 'win' ? 'VICTORY' : 'LOSE'}
                      </div>
                    </div>
                  </div>
                ))
              ) : (
                <div className="text-xs text-sky-300/50 text-center py-3">
                  対戦記録はまだありません
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
