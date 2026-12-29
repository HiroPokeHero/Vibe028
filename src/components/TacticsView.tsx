import React, { useState } from 'react';
import { Player, TeamTactics, TacticsData } from '../types';
import { TacticsPitchCanvas } from './TacticsPitchCanvas';
import { Shield, Flame, Target, Users, ArrowLeftRight, Check, Award, Zap } from 'lucide-react';

interface TacticsViewProps {
  players: Player[];
  tactics: TeamTactics;
  tacticsMaster: TacticsData;
  primaryColor?: string;
  onUpdateTactics: (newTactics: TeamTactics) => void;
  onSelectPlayer: (player: Player) => void;
}

export const TacticsView: React.FC<TacticsViewProps> = ({
  players,
  tactics,
  tacticsMaster,
  primaryColor = '#ef4444',
  onUpdateTactics,
  onSelectPlayer
}) => {
  const [selectedSlot, setSelectedSlot] = useState<number | null>(null);

  const curAttackStyle = tacticsMaster.attackStyles.find(a => a.id === tactics.attackStyleId) || tacticsMaster.attackStyles[0];
  const curDefenseStyle = tacticsMaster.defenseStyles.find(d => d.id === tactics.defenseStyleId) || tacticsMaster.defenseStyles[0];
  const curSetPiece = tacticsMaster.setPieceFocus.find(s => s.id === tactics.setPieceFocusId) || tacticsMaster.setPieceFocus[0];

  // Calculate team stats
  const starterPlayers = tactics.starters.map(id => players.find(p => p.id === id)).filter((p): p is Player => !!p);
  const fwPlayers = starterPlayers.filter(p => p.category === 'FW');
  const bkPlayers = starterPlayers.filter(p => p.category === 'BK');

  const teamOvr = starterPlayers.length > 0 ? Math.round(starterPlayers.reduce((a, b) => a + b.overall, 0) / starterPlayers.length) : 0;
  const fwOvr = fwPlayers.length > 0 ? Math.round(fwPlayers.reduce((a, b) => a + b.overall, 0) / fwPlayers.length) : 0;
  const bkOvr = bkPlayers.length > 0 ? Math.round(bkPlayers.reduce((a, b) => a + b.overall, 0) / bkPlayers.length) : 0;

  // Swap starter in selectedSlot with replacement player
  const handleSwapPlayer = (newPlayerId: string) => {
    if (selectedSlot === null) return;
    const newStarters = [...tactics.starters];
    const oldPlayerId = newStarters[selectedSlot];

    // If new player was in another starter slot, swap them
    const existingIndex = newStarters.indexOf(newPlayerId);
    if (existingIndex !== -1) {
      newStarters[existingIndex] = oldPlayerId;
    }

    newStarters[selectedSlot] = newPlayerId;

    onUpdateTactics({
      ...tactics,
      starters: newStarters
    });
    setSelectedSlot(null);
  };

  const selectedSlotPlayer = selectedSlot !== null ? players.find(p => p.id === tactics.starters[selectedSlot]) : null;

  return (
    <div className="space-y-6">
      {/* Top Tactics Banner */}
      <div className="bg-[#0c1d38]/90 border border-sky-500/25 rounded-2xl p-4 shadow-lg shadow-sky-950/40 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-sky-500/20 border border-sky-400/40 flex items-center justify-center text-sky-400 shadow-sm">
            <Target className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-base font-bold text-white">チーム戦術＆スターティング15</h2>
            <p className="text-xs text-sky-200/60">攻撃・守備方針の策定と、ピッチ上のポジション配置・ベンチメンバー編成</p>
          </div>
        </div>

        <div className="flex items-center gap-3 text-xs">
          <div className="px-3 py-1.5 rounded-lg bg-[#071325] border border-sky-500/20 text-sky-200 font-mono">
            チーム戦力: <span className="text-sky-300 font-bold text-sm">{teamOvr}</span>
          </div>
          <div className="px-3 py-1.5 rounded-lg bg-[#071325] border border-sky-500/20 text-sky-200 font-mono">
            FW平均: <span className="text-cyan-300 font-bold">{fwOvr}</span>
          </div>
          <div className="px-3 py-1.5 rounded-lg bg-[#071325] border border-sky-500/20 text-sky-200 font-mono">
            BK平均: <span className="text-blue-300 font-bold">{bkOvr}</span>
          </div>
        </div>
      </div>

      {/* Main Tactics Split Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left: Interactive Canvas Pitch */}
        <div className="lg:col-span-7 flex flex-col gap-3">
          <TacticsPitchCanvas
            players={players}
            tactics={tactics}
            selectedAttackStyle={curAttackStyle}
            selectedDefenseStyle={curDefenseStyle}
            selectedSlot={selectedSlot}
            onSelectSlot={slot => setSelectedSlot(slot === selectedSlot ? null : slot)}
            primaryColor={primaryColor}
          />

          {selectedSlot !== null && (
            <div className="p-3.5 bg-[#071325] border border-sky-400/60 rounded-xl flex items-center justify-between shadow-md shadow-sky-950/50">
              <div className="text-xs text-white">
                <span className="font-bold text-sky-300">スロット #{selectedSlot + 1}</span> を編集中:
                <span className="ml-1.5 font-bold">{selectedSlotPlayer?.name || '空き'}</span> (OVR {selectedSlotPlayer?.overall})
              </div>
              <button
                onClick={() => setSelectedSlot(null)}
                className="text-xs px-2.5 py-1 rounded bg-[#0c1d38] border border-sky-500/30 text-sky-200 hover:text-white"
              >
                選択解除
              </button>
            </div>
          )}
        </div>

        {/* Right: Tactics Controls & Bench Pool */}
        <div className="lg:col-span-5 space-y-4">
          {/* Attack Style Selector */}
          <div className="bg-[#0c1d38]/90 border border-sky-500/20 rounded-xl p-4 shadow-lg shadow-sky-950/30">
            <label className="text-xs font-bold text-sky-100 flex items-center gap-1.5 mb-2.5">
              <Flame className="w-3.5 h-3.5 text-sky-400" /> アタック方針 (攻撃戦略)
            </label>
            <div className="grid grid-cols-2 gap-2">
              {tacticsMaster.attackStyles.map(atk => {
                const isSel = tactics.attackStyleId === atk.id;
                return (
                  <button
                    key={atk.id}
                    onClick={() => onUpdateTactics({ ...tactics, attackStyleId: atk.id })}
                    className={`p-2.5 rounded-lg border text-left text-xs transition ${
                      isSel
                        ? 'bg-sky-500/20 border-sky-400 text-sky-200 font-bold shadow-sm ring-1 ring-sky-400/40'
                        : 'bg-[#071325]/70 border-sky-900/40 text-sky-200/70 hover:border-sky-500/40'
                    }`}
                  >
                    <div className="font-bold text-[11px] text-white">{atk.name}</div>
                    <div className="text-[10px] text-sky-200/60 mt-1 line-clamp-2">{atk.desc}</div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Defense Style Selector */}
          <div className="bg-[#0c1d38]/90 border border-sky-500/20 rounded-xl p-4 shadow-lg shadow-sky-950/30">
            <label className="text-xs font-bold text-sky-100 flex items-center gap-1.5 mb-2.5">
              <Shield className="w-3.5 h-3.5 text-cyan-400" /> ディフェンス方針 (守備戦略)
            </label>
            <div className="grid grid-cols-3 gap-2">
              {tacticsMaster.defenseStyles.map(def => {
                const isSel = tactics.defenseStyleId === def.id;
                return (
                  <button
                    key={def.id}
                    onClick={() => onUpdateTactics({ ...tactics, defenseStyleId: def.id })}
                    className={`p-2 rounded-lg border text-left text-xs transition ${
                      isSel
                        ? 'bg-cyan-500/20 border-cyan-400 text-cyan-200 font-bold shadow-sm ring-1 ring-cyan-400/40'
                        : 'bg-[#071325]/70 border-sky-900/40 text-sky-200/70 hover:border-sky-500/40'
                    }`}
                  >
                    <div className="font-bold text-[11px] text-white">{def.name.split(' ')[0]}</div>
                    <div className="text-[10px] text-sky-200/60 mt-0.5 truncate">{def.desc}</div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Set Piece Focus */}
          <div className="bg-[#0c1d38]/90 border border-sky-500/20 rounded-xl p-4 shadow-lg shadow-sky-950/30">
            <label className="text-xs font-bold text-sky-100 flex items-center gap-1.5 mb-2.5">
              <Users className="w-3.5 h-3.5 text-blue-400" /> セットピース重点 (スクラム/ラインアウト)
            </label>
            <div className="grid grid-cols-3 gap-2">
              {tacticsMaster.setPieceFocus.map(sp => {
                const isSel = tactics.setPieceFocusId === sp.id;
                return (
                  <button
                    key={sp.id}
                    onClick={() => onUpdateTactics({ ...tactics, setPieceFocusId: sp.id })}
                    className={`p-2 rounded-lg border text-left text-xs transition ${
                      isSel
                        ? 'bg-blue-500/20 border-blue-400 text-blue-200 font-bold shadow-sm ring-1 ring-blue-400/40'
                        : 'bg-[#071325]/70 border-sky-900/40 text-sky-200/70 hover:border-sky-500/40'
                    }`}
                  >
                    <div className="font-bold text-[11px] text-white truncate">{sp.name}</div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Available / Bench Players List */}
          <div className="bg-[#0c1d38]/90 border border-sky-500/20 rounded-xl p-4 shadow-lg shadow-sky-950/30">
            <h3 className="text-xs font-bold text-sky-100 mb-2 flex items-center justify-between">
              <span>{selectedSlot !== null ? '交代選手を選択してください' : '登録選手一覧 (クリックで詳細)'}</span>
              <span className="text-[10px] text-sky-300/60 font-mono">全{players.length}名</span>
            </h3>

            <div className="max-h-56 overflow-y-auto space-y-1.5 scrollbar-thin">
              {players.map(p => {
                const isStarter = tactics.starters.includes(p.id);
                const isCaptain = tactics.captainId === p.id;
                const isKicker = tactics.kickerId === p.id;

                return (
                  <div
                    key={p.id}
                    onClick={() => {
                      if (selectedSlot !== null) {
                        handleSwapPlayer(p.id);
                      } else {
                        onSelectPlayer(p.id ? p : players[0]);
                      }
                    }}
                    className={`p-2 rounded-lg border transition cursor-pointer flex items-center justify-between text-xs ${
                      selectedSlot !== null
                        ? 'hover:bg-sky-500/20 hover:border-sky-400 bg-[#071325]/90 border-sky-800/60'
                        : isStarter
                        ? 'bg-[#071325]/90 border-sky-900/40'
                        : 'bg-[#071325]/40 border-sky-950 text-sky-300/60'
                    }`}
                  >
                    <div className="flex items-center gap-2">
                      <span className="font-mono font-bold text-[11px] text-sky-400 w-5">
                        #{p.number}
                      </span>
                      <div>
                        <div className="font-bold text-white flex items-center gap-1.5">
                          {p.name}
                          <span className="text-[9px] px-1 rounded bg-[#0d2242] text-sky-200 font-mono border border-sky-500/30">
                            {p.positionCode}
                          </span>
                          {isCaptain && <span className="text-[9px] px-1 bg-sky-500 text-slate-950 font-bold rounded">主将</span>}
                          {isKicker && <span className="text-[9px] px-1 bg-cyan-400 text-slate-950 font-bold rounded">K</span>}
                        </div>
                        <div className="text-[10px] text-sky-200/60">{p.trait}</div>
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <span className="font-mono font-bold text-sky-300">OVR {p.overall}</span>
                      {selectedSlot !== null ? (
                        <span className="text-[10px] px-2 py-0.5 rounded bg-sky-500 text-slate-950 font-black shadow-sm">
                          配置
                        </span>
                      ) : (
                        <span className={`text-[9px] px-1.5 py-0.5 rounded font-mono ${
                          isStarter ? 'bg-sky-950 text-sky-300 border border-sky-500/30' : 'bg-slate-900 text-slate-500'
                        }`}>
                          {isStarter ? 'スタメン' : 'リザーブ'}
                        </span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
