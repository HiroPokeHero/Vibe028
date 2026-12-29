import React from 'react';
import { Player, TeamTactics } from '../types';
import { PlayerRadarCanvas } from './PlayerRadarCanvas';
import { X, Award, Shield, Zap, Heart, Sparkles, CheckCircle2 } from 'lucide-react';
import { getSkillById } from '../utils/skillsData';

interface PlayerCardModalProps {
  player: Player | null;
  onClose: () => void;
  tactics: TeamTactics;
  onSetCaptain: (playerId: string) => void;
  onSetKicker: (playerId: string) => void;
}

export const PlayerCardModal: React.FC<PlayerCardModalProps> = ({
  player,
  onClose,
  tactics,
  onSetCaptain,
  onSetKicker
}) => {
  if (!player) return null;

  const isCaptain = tactics.captainId === player.id;
  const isKicker = tactics.kickerId === player.id;

  const rarityColor = {
    Common: 'bg-slate-700 text-slate-200 border-slate-600',
    Rare: 'bg-sky-900/60 text-sky-300 border-sky-600',
    SuperRare: 'bg-amber-900/60 text-amber-300 border-amber-500',
    WorldClass: 'bg-rose-900/60 text-rose-300 border-rose-500 animate-pulse'
  }[player.rarity];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="relative w-full max-w-xl bg-[#0b1c36] border border-sky-400/30 rounded-2xl shadow-2xl shadow-sky-950/80 overflow-hidden">
        {/* Modal Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-sky-500/20 bg-[#081427]/80">
          <div className="flex items-center gap-3">
            <span className="text-xl font-bold font-mono text-sky-400">#{player.number}</span>
            <div>
              <h3 className="text-lg font-bold text-white flex items-center gap-2">
                {player.name}
                <span className={`text-[10px] px-2 py-0.5 rounded-full border font-mono ${rarityColor}`}>
                  {player.rarity}
                </span>
              </h3>
              <p className="text-xs text-sky-200/60">
                {player.positionCode} ({player.category === 'FW' ? 'フォワード' : 'バックス'}) • {player.age}歳 • 成長: {player.growthType}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-sky-400/70 hover:text-white hover:bg-sky-900/40 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-5 space-y-5 max-h-[80vh] overflow-y-auto">
          {/* Top Info Banner */}
          <div className="grid grid-cols-3 gap-3 text-center">
            <div className="bg-[#071325]/70 p-3 rounded-xl border border-sky-900/40">
              <div className="text-xs text-sky-300/70">総合能力 (OVR)</div>
              <div className="text-2xl font-black font-mono text-sky-300 mt-1">{player.overall}</div>
            </div>
            <div className="bg-[#071325]/70 p-3 rounded-xl border border-sky-900/40">
              <div className="text-xs text-sky-300/70">コンディション</div>
              <div className="text-sm font-bold text-emerald-400 mt-2">{player.condition}</div>
            </div>
            <div className="bg-[#071325]/70 p-3 rounded-xl border border-sky-900/40">
              <div className="text-xs text-sky-300/70">スタミナ残量</div>
              <div className="text-sm font-bold font-mono text-cyan-300 mt-2">
                {player.stats.stamina} / {player.stats.maxStamina}
              </div>
            </div>
          </div>

          {/* Special Trait */}
          <div className="bg-gradient-to-r from-sky-500/15 via-[#0d2242] to-sky-500/15 p-3 rounded-xl border border-sky-400/30 flex items-center gap-3 shadow-sm">
            <Sparkles className="w-5 h-5 text-sky-400 shrink-0" />
            <div>
              <div className="text-xs font-bold text-sky-300">固有特性スキル</div>
              <div className="text-sm font-bold text-white">{player.trait}</div>
            </div>
          </div>

          {/* Acquired Special Skills */}
          {player.skills && player.skills.length > 0 && (
            <div className="bg-[#071325]/60 p-3.5 rounded-xl border border-sky-900/40 space-y-2">
              <div className="text-xs font-bold text-sky-300 flex items-center gap-1.5">
                <Sparkles className="w-4 h-4 text-sky-400" />
                習得済 特殊スキル ({player.skills.length}個)
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {player.skills.map(skId => {
                  const sk = getSkillById(skId);
                  if (!sk) return null;
                  return (
                    <div key={skId} className="p-2.5 rounded-lg bg-[#0c1d38] border border-sky-500/20">
                      <div className="flex justify-between items-center mb-1">
                        <span className="font-bold text-xs text-white flex items-center gap-1">
                          <CheckCircle2 className="w-3.5 h-3.5 text-sky-400" />
                          {sk.name}
                        </span>
                        <span className="text-[9px] px-1.5 py-0.5 rounded bg-sky-950 text-sky-300 font-mono border border-sky-500/20">
                          {sk.category}
                        </span>
                      </div>
                      <p className="text-[10px] text-sky-200/70 leading-tight">{sk.description}</p>
                      <p className="text-[10px] text-cyan-300 font-mono mt-1">{sk.effect}</p>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Stats Radar & Breakdown */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-center bg-[#071325]/50 p-4 rounded-xl border border-sky-900/40">
            <div className="flex justify-center">
              <PlayerRadarCanvas stats={player.stats} size={190} />
            </div>

            <div className="space-y-2 text-xs">
              <div className="flex justify-between items-center py-1 border-b border-sky-500/15">
                <span className="text-sky-300/70">スピード</span>
                <span className="font-mono font-bold text-white">{player.stats.speed}</span>
              </div>
              <div className="flex justify-between items-center py-1 border-b border-sky-500/15">
                <span className="text-sky-300/70">パワー (スクラム・接点)</span>
                <span className="font-mono font-bold text-white">{player.stats.power}</span>
              </div>
              <div className="flex justify-between items-center py-1 border-b border-sky-500/15">
                <span className="text-sky-300/70">タックル成功力</span>
                <span className="font-mono font-bold text-white">{player.stats.tackle}</span>
              </div>
              <div className="flex justify-between items-center py-1 border-b border-sky-500/15">
                <span className="text-sky-300/70">ハンドリング (パス/オフロード)</span>
                <span className="font-mono font-bold text-white">{player.stats.handling}</span>
              </div>
              <div className="flex justify-between items-center py-1 border-b border-sky-500/15">
                <span className="text-sky-300/70">キック (PG/領地キック)</span>
                <span className="font-mono font-bold text-white">{player.stats.kick}</span>
              </div>
              <div className="flex justify-between items-center py-1 border-b border-sky-500/15">
                <span className="text-sky-300/70">ラグビーIQ (判断力・ポジショニング)</span>
                <span className="font-mono font-bold text-white">{player.stats.rugbyIq}</span>
              </div>
            </div>
          </div>

          {/* Career Records */}
          <div className="grid grid-cols-3 gap-2 text-center text-xs bg-[#071325]/50 p-2.5 rounded-lg border border-sky-900/40">
            <div>
              <span className="text-sky-300/70">出場試合数</span>
              <div className="font-mono font-bold text-white mt-0.5">{player.matchesPlayed} 試合</div>
            </div>
            <div>
              <span className="text-sky-300/70">通算トライ</span>
              <div className="font-mono font-bold text-sky-300 mt-0.5">{player.triesScored} T</div>
            </div>
            <div>
              <span className="text-sky-300/70">総タックル数</span>
              <div className="font-mono font-bold text-cyan-300 mt-0.5">{player.tacklesCount} 回</div>
            </div>
          </div>

          {/* Role Assignments (Captain / Kicker) */}
          <div className="flex gap-3 pt-2">
            <button
              onClick={() => onSetCaptain(player.id)}
              className={`flex-1 py-2 px-3 rounded-xl border text-xs font-bold transition flex items-center justify-center gap-1.5 ${
                isCaptain
                  ? 'bg-gradient-to-r from-sky-500 to-blue-600 text-white border-sky-400 shadow-md shadow-sky-500/25'
                  : 'bg-[#081528] text-sky-200 border-sky-500/30 hover:bg-sky-900/40'
              }`}
            >
              <Award className="w-4 h-4" />
              {isCaptain ? 'キャプテン任命中' : '主将 (キャプテン) に指名'}
            </button>

            <button
              onClick={() => onSetKicker(player.id)}
              className={`flex-1 py-2 px-3 rounded-xl border text-xs font-bold transition flex items-center justify-center gap-1.5 ${
                isKicker
                  ? 'bg-gradient-to-r from-cyan-500 to-blue-600 text-white border-cyan-400 shadow-md shadow-cyan-500/25'
                  : 'bg-[#081528] text-sky-200 border-sky-500/30 hover:bg-sky-900/40'
              }`}
            >
              <Zap className="w-4 h-4" />
              {isKicker ? 'キッカー任命中' : 'プレースキッカーに指名'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
