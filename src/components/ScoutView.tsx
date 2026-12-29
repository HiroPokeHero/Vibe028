import React, { useState } from 'react';
import { Player, PlayerRarity, ClubState } from '../types';
import { generatePlayer } from '../utils/playerGenerator';
import { PlayerRadarCanvas } from './PlayerRadarCanvas';
import { Compass, Sparkles, UserPlus, Coins, Search, Check, Shield } from 'lucide-react';

interface ScoutViewProps {
  club: ClubState;
  onSignPlayer: (player: Player, signingBonus: number) => void;
  onSelectPlayer: (player: Player) => void;
}

interface ScoutCandidate {
  player: Player;
  signingCost: number;
  revealed: boolean;
}

export const ScoutView: React.FC<ScoutViewProps> = ({
  club,
  onSignPlayer,
  onSelectPlayer
}) => {
  const scoutLevel = club.facilityLevels['scouting'] || 1;
  const [candidates, setCandidates] = useState<ScoutCandidate[]>([]);
  const [isSearching, setIsSearching] = useState<boolean>(false);
  const [scoutType, setScoutType] = useState<'rookie' | 'elite' | 'foreign'>('rookie');

  const getSearchCost = (type: 'rookie' | 'elite' | 'foreign') => {
    if (type === 'rookie') return 1000000;
    if (type === 'elite') return 5000000;
    return 15000000;
  };

  const handleRunScout = (type: 'rookie' | 'elite' | 'foreign') => {
    const cost = getSearchCost(type);
    if (club.funds < cost) {
      alert('スカウト費用が不足しています！');
      return;
    }

    setIsSearching(true);

    setTimeout(() => {
      const newCandidates: ScoutCandidate[] = [];
      const count = 3;

      for (let i = 0; i < count; i++) {
        const randPos = Math.floor(Math.random() * 15) + 1;
        let rarity: PlayerRarity = 'Common';

        if (type === 'foreign') {
          rarity = scoutLevel >= 4 ? (Math.random() < 0.4 ? 'WorldClass' : 'SuperRare') : 'SuperRare';
        } else if (type === 'elite') {
          rarity = Math.random() < 0.35 ? 'SuperRare' : 'Rare';
        } else {
          rarity = Math.random() < 0.25 ? 'Rare' : 'Common';
        }

        const p = generatePlayer(randPos, rarity);
        const signingCost = Math.round(p.overall * (rarity === 'WorldClass' ? 600000 : rarity === 'SuperRare' ? 300000 : rarity === 'Rare' ? 100000 : 40000));

        newCandidates.push({
          player: p,
          signingCost,
          revealed: true
        });
      }

      setCandidates(newCandidates);
      setIsSearching(false);
    }, 600);
  };

  const handleSign = (cand: ScoutCandidate) => {
    if (club.funds < cand.signingCost) {
      alert('獲得契約金が不足しています！');
      return;
    }
    onSignPlayer(cand.player, cand.signingCost);
    setCandidates(prev => prev.filter(c => c.player.id !== cand.player.id));
  };

  return (
    <div className="space-y-6">
      {/* Top Banner */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 shadow-lg flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-cyan-500/20 border border-cyan-500/40 flex items-center justify-center text-cyan-400">
            <Compass className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-base font-bold text-slate-100">選手スカウティング＆移籍交渉</h2>
            <p className="text-xs text-slate-400">全国・世界の逸材を発掘し、世界一を目指すための戦力を補強します</p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <div className="px-3 py-1.5 rounded-lg bg-slate-950 border border-slate-800 text-xs font-mono text-cyan-300 flex items-center gap-1.5">
            <Shield className="w-4 h-4 text-cyan-400" />
            スカウト網: Lv.{scoutLevel}
          </div>
          <div className="px-3 py-1.5 rounded-lg bg-slate-950 border border-slate-800 text-xs font-mono text-amber-400 flex items-center gap-1.5">
            <Coins className="w-4 h-4 text-amber-400" />
            資金: ¥{(club.funds / 10000).toLocaleString()}万円
          </div>
        </div>
      </div>

      {/* Scout Tier Selection */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-slate-900 border border-slate-800 p-4 rounded-xl flex flex-col justify-between">
          <div>
            <div className="font-bold text-sm text-slate-100 mb-1">地元有望株・大学ルーキー発掘</div>
            <p className="text-xs text-slate-400 mb-3">若手有望選手を安価に発掘します。将来性に期待！</p>
            <div className="text-xs font-mono text-amber-400 font-bold mb-4">
              調査費用: ¥100万円
            </div>
          </div>
          <button
            onClick={() => handleRunScout('rookie')}
            disabled={isSearching || club.funds < 1000000}
            className="w-full py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold transition flex items-center justify-center gap-1.5 disabled:opacity-50"
          >
            <Search className="w-3.5 h-3.5" />
            スカウト派遣
          </button>
        </div>

        <div className="bg-slate-900 border border-slate-800 p-4 rounded-xl flex flex-col justify-between">
          <div>
            <div className="font-bold text-sm text-slate-100 mb-1">全国トップ社会人・即戦力視察</div>
            <p className="text-xs text-slate-400 mb-3">即戦力のRare〜SuperRare選手を高確率で発掘します。</p>
            <div className="text-xs font-mono text-amber-400 font-bold mb-4">
              調査費用: ¥500万円
            </div>
          </div>
          <button
            onClick={() => handleRunScout('elite')}
            disabled={isSearching || club.funds < 5000000}
            className="w-full py-2 rounded-xl bg-cyan-600 hover:bg-cyan-500 text-slate-950 text-xs font-bold transition flex items-center justify-center gap-1.5 disabled:opacity-50"
          >
            <Search className="w-3.5 h-3.5" />
            精鋭スカウト派遣
          </button>
        </div>

        <div className="bg-slate-900 border border-slate-800 p-4 rounded-xl flex flex-col justify-between">
          <div>
            <div className="font-bold text-sm text-slate-100 mb-1">海外特級スター・代表クラス契約</div>
            <p className="text-xs text-slate-400 mb-3">世界トップクラスの外国人選手を獲得交渉します。</p>
            <div className="text-xs font-mono text-amber-400 font-bold mb-4">
              調査費用: ¥1,500万円
            </div>
          </div>
          <button
            onClick={() => handleRunScout('foreign')}
            disabled={isSearching || club.funds < 15000000}
            className="w-full py-2 rounded-xl bg-gradient-to-r from-amber-500 to-rose-500 hover:opacity-90 text-slate-950 text-xs font-bold transition flex items-center justify-center gap-1.5 disabled:opacity-50"
          >
            <Sparkles className="w-3.5 h-3.5 text-slate-950" />
            世界代表スカウト派遣
          </button>
        </div>
      </div>

      {/* Scout Results Pool */}
      {candidates.length > 0 && (
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 space-y-4">
          <h3 className="text-sm font-bold text-slate-200 flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-amber-400" />
            発掘されたスカウト候補選手 ({candidates.length}名)
          </h3>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {candidates.map(cand => {
              const p = cand.player;
              return (
                <div
                  key={p.id}
                  className="bg-slate-950 border border-slate-800 rounded-2xl p-4 flex flex-col justify-between shadow-xl"
                >
                  <div>
                    <div className="flex justify-between items-start mb-2">
                      <div>
                        <div className="font-bold text-sm text-slate-100 flex items-center gap-1.5">
                          {p.name}
                          <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-slate-800 text-slate-300">
                            {p.positionCode}
                          </span>
                        </div>
                        <div className="text-xs text-slate-400 mt-0.5">{p.age}歳 • {p.rarity}</div>
                      </div>
                      <div className="text-right">
                        <div className="text-xs text-slate-400">総合能力</div>
                        <div className="text-lg font-black font-mono text-amber-400">{p.overall}</div>
                      </div>
                    </div>

                    <div className="p-2 rounded-lg bg-slate-900 border border-slate-800 text-xs text-slate-300 mb-3">
                      <span className="text-amber-400 font-bold">特性: </span>{p.trait}
                    </div>

                    <div className="flex justify-center my-2">
                      <PlayerRadarCanvas stats={p.stats} size={150} color="#06b6d4" />
                    </div>
                  </div>

                  <div className="pt-3 border-t border-slate-800/80">
                    <div className="flex justify-between items-center text-xs mb-3">
                      <span className="text-slate-400">契約金・移籍金:</span>
                      <span className="font-mono font-bold text-amber-400">
                        ¥{(cand.signingCost / 10000).toLocaleString()}万円
                      </span>
                    </div>

                    <button
                      onClick={() => handleSign(cand)}
                      className="w-full py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs transition flex items-center justify-center gap-1.5 shadow"
                    >
                      <UserPlus className="w-4 h-4" />
                      選手契約を締結する
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};
