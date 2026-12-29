import React from 'react';
import { Trophy, Coins, Users, Award, ArrowRight, Sparkles } from 'lucide-react';

interface MatchResultModalProps {
  isOpen: boolean;
  onClose: () => void;
  resultData: {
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
  } | null;
}

export const MatchResultModal: React.FC<MatchResultModalProps> = ({
  isOpen,
  onClose,
  resultData
}) => {
  if (!isOpen || !resultData) return null;

  const isWin = resultData.homeScore > resultData.awayScore;
  const isDraw = resultData.homeScore === resultData.awayScore;
  const totalRevenue = resultData.ticketRevenue + resultData.merchRevenue + (resultData.tournamentRewardFunds || 0);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-md animate-in fade-in duration-200">
      <div className="relative w-full max-w-lg bg-[#0b1c36] border border-sky-400/30 rounded-3xl shadow-2xl shadow-sky-950/80 overflow-hidden text-center p-6 space-y-5">
        {/* Tournament Triumph Banner if won */}
        {resultData.isTournamentWinner && (
          <div className="p-3 bg-gradient-to-r from-sky-500/20 via-sky-500/30 to-sky-500/20 border border-sky-400/50 rounded-2xl animate-pulse shadow-sm">
            <div className="text-sky-300 font-bold text-xs flex items-center justify-center gap-1.5 mb-0.5">
              <Trophy className="w-4 h-4 text-sky-400" />
              CONGRATULATIONS!! リーグ・大会制覇！
            </div>
            <div className="text-sm font-black text-white">{resultData.tournamentName} 優勝！</div>
          </div>
        )}

        {/* Match Result Outcome Title */}
        <div>
          <div className={`text-xs font-black tracking-widest uppercase mb-1 ${
            isWin ? 'text-sky-300' : isDraw ? 'text-slate-400' : 'text-rose-400'
          }`}>
            {isWin ? 'VICTORY 勝利！' : isDraw ? 'DRAW 引き分け' : 'DEFEAT 惜敗…'}
          </div>
          <h2 className="text-3xl sm:text-4xl font-black font-mono tracking-tight text-white flex items-center justify-center gap-4">
            <span className={isWin ? 'text-sky-300 drop-shadow-[0_0_12px_rgba(56,189,248,0.5)]' : 'text-slate-100'}>{resultData.homeScore}</span>
            <span className="text-sky-500/50">-</span>
            <span className={!isWin && !isDraw ? 'text-sky-300' : 'text-slate-100'}>{resultData.awayScore}</span>
          </h2>
          <div className="text-xs text-sky-200/60 mt-1">vs {resultData.opponentName}</div>
        </div>

        {/* Tries / Kicks Breakdown */}
        <div className="bg-[#071325]/80 p-3 rounded-2xl border border-sky-900/40 grid grid-cols-3 gap-2 text-xs">
          <div>
            <div className="text-sky-300/70">トライ数 (T)</div>
            <div className="font-mono font-bold text-white mt-0.5">
              {resultData.homeTries} - {resultData.awayTries}
            </div>
          </div>
          <div>
            <div className="text-sky-300/70">ゴール成功 (G)</div>
            <div className="font-mono font-bold text-white mt-0.5">
              {resultData.homeConversions} - {resultData.awayConversions}
            </div>
          </div>
          <div>
            <div className="text-sky-300/70">PG成功 (PG)</div>
            <div className="font-mono font-bold text-white mt-0.5">
              {resultData.homePenaltyGoals} - {resultData.awayPenaltyGoals}
            </div>
          </div>
        </div>

        {/* Match Revenue & Fan Acquisition Breakdown */}
        <div className="bg-[#071325]/90 p-4 rounded-2xl border border-sky-500/20 space-y-2 text-xs text-left">
          <div className="font-bold text-sky-200 mb-1 flex items-center gap-1.5">
            <Coins className="w-4 h-4 text-sky-400" />
            試合収益・ファン増加レポート
          </div>

          <div className="flex justify-between items-center text-sky-200/70">
            <span>入場料収入 (チケット売上):</span>
            <span className="font-mono text-white">¥{(resultData.ticketRevenue / 10000).toLocaleString()}万円</span>
          </div>

          <div className="flex justify-between items-center text-sky-200/70">
            <span>オフィシャルグッズ・飲食収益:</span>
            <span className="font-mono text-white">¥{(resultData.merchRevenue / 10000).toLocaleString()}万円</span>
          </div>

          {resultData.tournamentRewardFunds && resultData.tournamentRewardFunds > 0 && (
            <div className="flex justify-between items-center text-sky-300 font-bold">
              <span>大会制覇特別賞金:</span>
              <span className="font-mono">¥{(resultData.tournamentRewardFunds / 10000).toLocaleString()}万円</span>
            </div>
          )}

          <div className="pt-2 border-t border-sky-500/20 flex justify-between items-center font-bold text-sm">
            <span className="text-white">総獲得クラブ資金:</span>
            <span className="text-sky-300 font-mono">¥{(totalRevenue / 10000).toLocaleString()}万円</span>
          </div>

          <div className="pt-1 flex justify-between items-center text-xs">
            <span className="text-sky-200/70 flex items-center gap-1">
              <Users className="w-3.5 h-3.5 text-cyan-400" /> 新規ファン増加:
            </span>
            <span className="text-cyan-300 font-mono font-bold">+{resultData.fansGained.toLocaleString()}人</span>
          </div>
        </div>

        {/* Close & Continue Button */}
        <button
          onClick={onClose}
          className="w-full py-3 rounded-2xl bg-gradient-to-r from-sky-500 to-blue-600 hover:from-sky-400 hover:to-blue-500 text-white font-black text-sm shadow-xl shadow-sky-500/30 transition flex items-center justify-center gap-2"
        >
          <span>次の日程へ進む</span>
          <ArrowRight className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
};
