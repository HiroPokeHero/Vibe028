import React, { useState } from 'react';
import { Player, TrainingProgram, FacilityDef, SpecialSkill } from '../types';
import {
  Dumbbell,
  Zap,
  TrendingUp,
  Sparkles,
  Check,
  Flame,
  UserCheck,
  Award,
  Shield,
  Target,
  RefreshCw,
  Heart,
  Plus
} from 'lucide-react';
import { calculateOverall } from '../utils/playerGenerator';
import { SPECIAL_SKILLS } from '../utils/skillsData';

interface TrainingViewProps {
  players: Player[];
  trainingPrograms: TrainingProgram[];
  facilityLevels: Record<string, number>;
  facilities: FacilityDef[];
  funds: number;
  onUpdatePlayers: (updatedPlayers: Player[], cost: number, logMsg: string) => void;
  onSelectPlayer: (player: Player) => void;
}

export const TrainingView: React.FC<TrainingViewProps> = ({
  players,
  trainingPrograms,
  facilityLevels,
  facilities,
  funds,
  onUpdatePlayers,
  onSelectPlayer
}) => {
  const [activeTab, setActiveTab] = useState<'team' | 'individual' | 'skills' | 'convert'>('team');
  const [selectedProgramId, setSelectedProgramId] = useState<string>(trainingPrograms[0]?.id || 'weights');
  const [selectedCategory, setSelectedCategory] = useState<'ALL' | 'FW' | 'BK'>('ALL');
  const [trainingLog, setTrainingLog] = useState<string | null>(null);

  // Individual training state
  const [targetPlayerId, setTargetPlayerId] = useState<string>(players[0]?.id || '');
  const [individualRegime, setIndividualRegime] = useState<'speed' | 'power' | 'kick' | 'recovery' | 'awaken'>('speed');

  // Skill training state
  const [skillTargetPlayerId, setSkillTargetPlayerId] = useState<string>(players[0]?.id || '');
  const [selectedSkillId, setSelectedSkillId] = useState<string>(SPECIAL_SKILLS[0]?.id || '');

  // Conversion state
  const [convertPlayerId, setConvertPlayerId] = useState<string>(players[0]?.id || '');
  const [newPositionId, setNewPositionId] = useState<number>(10);

  const selectedProgram = trainingPrograms.find(p => p.id === selectedProgramId) || trainingPrograms[0];
  const targetPlayer = players.find(p => p.id === targetPlayerId) || players[0];
  const skillTargetPlayer = players.find(p => p.id === skillTargetPlayerId) || players[0];
  const convertPlayer = players.find(p => p.id === convertPlayerId) || players[0];
  const selectedSkill = SPECIAL_SKILLS.find(s => s.id === selectedSkillId) || SPECIAL_SKILLS[0];

  // Facility bonuses
  const trainingLvl = facilityLevels['training'] || 1;
  const trainingDef = facilities.find(f => f.id === 'training');
  const expBonus = trainingDef?.levels[trainingLvl - 1]?.expBonus || 1.0;

  const gymLvl = facilityLevels['gym'] || 1;
  const gymDef = facilities.find(f => f.id === 'gym');
  const powerBonus = gymDef?.levels[gymLvl - 1]?.powerBonus || 1.0;

  const medicalLvl = facilityLevels['medical'] || 1;
  const medicalDef = facilities.find(f => f.id === 'medical');
  const recoveryBonus = medicalDef?.levels[medicalLvl - 1]?.recoveryRate || 1.0;

  const filteredPlayers = players.filter(p => {
    if (selectedCategory === 'ALL') return true;
    return p.category === selectedCategory;
  });

  // Team Training Execution
  const handleExecuteTeamTraining = () => {
    if (!selectedProgram) return;
    if (funds < selectedProgram.cost) {
      alert('資金が不足しています！ スタジアム増築や試合勝利で資金を獲得してください。');
      return;
    }

    const updated = players.map(player => {
      if (selectedProgram.focus === 'FW' && player.category !== 'FW') return player;
      if (selectedCategory !== 'ALL' && player.category !== selectedCategory) return player;

      const newStamina = Math.max(10, Math.min(player.stats.maxStamina, player.stats.stamina - selectedProgram.staminaCost));
      const currentStats = { ...player.stats };

      Object.entries(selectedProgram.statsEffect).forEach(([key, val]) => {
        if (typeof val === 'number' && key in currentStats) {
          const k = key as keyof typeof currentStats;
          let multiplier = expBonus;
          if (k === 'power') multiplier *= powerBonus;
          const gained = Math.max(1, Math.round(val * multiplier));
          currentStats[k] = Math.min(99, (currentStats[k] || 0) + gained);
        }
      });

      const newOverall = calculateOverall(currentStats, player.category);

      return {
        ...player,
        stats: {
          ...currentStats,
          stamina: newStamina
        },
        overall: newOverall,
        level: player.level + (Math.random() < 0.3 ? 1 : 0)
      };
    });

    const log = `【全体練習: ${selectedProgram.name}】を実施！ 施設ボーナス (EXP x${expBonus.toFixed(2)}) が適用され、チーム戦力が向上しました！`;
    setTrainingLog(log);
    onUpdatePlayers(updated, selectedProgram.cost, log);
  };

  // Individual Coaching Execution
  const handleExecuteIndividualTraining = () => {
    if (!targetPlayer) return;
    const costs: Record<typeof individualRegime, number> = {
      speed: 300000,
      power: 350000,
      kick: 280000,
      recovery: 150000,
      awaken: 1000000
    };
    const cost = costs[individualRegime];

    if (funds < cost) {
      alert('資金が不足しています！');
      return;
    }

    const updated = players.map(p => {
      if (p.id !== targetPlayer.id) return p;

      const stats = { ...p.stats };
      let logDetail = '';
      let newCondition = p.condition;

      if (individualRegime === 'speed') {
        const gain = Math.round(5 * expBonus);
        stats.speed = Math.min(99, stats.speed + gain);
        stats.handling = Math.min(99, stats.handling + 2);
        stats.stamina = Math.max(10, stats.stamina - 15);
        logDetail = `スピード +${gain}, ハンドリング +2`;
      } else if (individualRegime === 'power') {
        const gain = Math.round(5 * powerBonus);
        stats.power = Math.min(99, stats.power + gain);
        stats.tackle = Math.min(99, stats.tackle + 3);
        stats.stamina = Math.max(10, stats.stamina - 18);
        logDetail = `パワー +${gain}, タックル +3`;
      } else if (individualRegime === 'kick') {
        const gain = Math.round(6 * expBonus);
        stats.kick = Math.min(99, stats.kick + gain);
        stats.rugbyIq = Math.min(99, stats.rugbyIq + 3);
        stats.stamina = Math.max(10, stats.stamina - 12);
        logDetail = `キック +${gain}, ラグビーIQ +3`;
      } else if (individualRegime === 'recovery') {
        stats.stamina = stats.maxStamina;
        newCondition = '絶好調';
        logDetail = `スタミナ全快＆コンディション絶好調`;
      } else if (individualRegime === 'awaken') {
        stats.power = Math.min(99, stats.power + 3);
        stats.speed = Math.min(99, stats.speed + 3);
        stats.tackle = Math.min(99, stats.tackle + 3);
        stats.handling = Math.min(99, stats.handling + 3);
        stats.rugbyIq = Math.min(99, stats.rugbyIq + 3);
        newCondition = '絶好調';
        logDetail = `全主要能力 +3＆限界突破！`;
      }

      const newOverall = calculateOverall(stats, p.category);
      return {
        ...p,
        stats,
        condition: newCondition,
        overall: newOverall,
        level: p.level + 1
      };
    });

    const log = `【個別集中特訓】${targetPlayer.name}にマンツーマン指導を実施！ (${individualRegime.toUpperCase()})`;
    setTrainingLog(log);
    onUpdatePlayers(updated, cost, log);
  };

  // Skill Acquisition Execution
  const handleLearnSkill = () => {
    if (!skillTargetPlayer || !selectedSkill) return;

    if (skillTargetPlayer.skills?.includes(selectedSkill.id)) {
      alert(`${skillTargetPlayer.name} は既に【${selectedSkill.name}】を習得しています！`);
      return;
    }

    if (funds < selectedSkill.cost) {
      alert('習得に必要な資金が不足しています！');
      return;
    }

    const updated = players.map(p => {
      if (p.id !== skillTargetPlayer.id) return p;
      const curSkills = p.skills || [];
      return {
        ...p,
        skills: [...curSkills, selectedSkill.id],
        level: p.level + 1
      };
    });

    const log = `【特殊スキル習得】${skillTargetPlayer.name} が秘技【${selectedSkill.name}】を習得しました！ 試合中に自動発動します！`;
    setTrainingLog(log);
    onUpdatePlayers(updated, selectedSkill.cost, log);
  };

  // Position Conversion Execution
  const handleConvertPosition = () => {
    if (!convertPlayer) return;
    const posCodes = ['', 'PR1', 'HO', 'PR2', 'LO1', 'LO2', 'FL1', 'FL2', 'No8', 'SH', 'SO', 'WTB1', 'CTB1', 'CTB2', 'WTB2', 'FB'];
    const newCode = posCodes[newPositionId] || 'RES';
    const newCat = newPositionId <= 8 ? 'FW' : 'BK';
    const cost = 500000;

    if (funds < cost) {
      alert('コンバート費用が不足しています！');
      return;
    }

    const updated = players.map(p => {
      if (p.id !== convertPlayer.id) return p;
      const newOvr = calculateOverall(p.stats, newCat);
      return {
        ...p,
        positionId: newPositionId,
        positionCode: newCode,
        category: newCat,
        overall: newOvr
      };
    });

    const log = `【ポジションコンバート】${convertPlayer.name} を ${newCode} (${newCat}) へ転向させました！`;
    setTrainingLog(log);
    onUpdatePlayers(updated, cost, log);
  };

  return (
    <div className="space-y-6">
      {/* Top Banner with Facility Multipliers */}
      <div className="bg-[#0c1d38]/90 border border-sky-500/25 rounded-2xl p-4 shadow-lg shadow-sky-950/40 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-sky-500/20 border border-sky-400/40 flex items-center justify-center text-sky-400 shadow-sm">
            <Dumbbell className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-base font-bold text-white">選手育成・特別コーチングセンター</h2>
            <p className="text-xs text-sky-200/60">全体合同トレ・個別マンツーマン特訓・特殊スキル伝授・ポジション転向</p>
          </div>
        </div>

        <div className="flex items-center gap-3 text-xs">
          <div className="px-3 py-1.5 rounded-lg bg-[#071325] border border-sky-500/30 text-sky-300 font-mono flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-sky-400" />
            練習グラウンド Lv.{trainingLvl} (EXP x{expBonus})
          </div>
          <div className="px-3 py-1.5 rounded-lg bg-[#071325] border border-cyan-500/30 text-cyan-300 font-mono flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-cyan-400" />
            ジム Lv.{gymLvl} (筋力 x{powerBonus})
          </div>
        </div>
      </div>

      {/* Tabs Switcher */}
      <div className="flex gap-2 border-b border-sky-500/20 pb-2 overflow-x-auto scrollbar-none">
        {[
          { id: 'team', label: '全体合同トレーニング', icon: Dumbbell },
          { id: 'individual', label: '個別マンツーマン集中特訓', icon: UserCheck },
          { id: 'skills', label: '特殊スキル伝授・習得', icon: Sparkles },
          { id: 'convert', label: 'ポジション適性転向', icon: RefreshCw }
        ].map(t => {
          const Icon = t.icon;
          const isActive = activeTab === t.id;
          return (
            <button
              key={t.id}
              onClick={() => setActiveTab(t.id as typeof activeTab)}
              className={`px-4 py-2 rounded-xl text-xs font-bold transition flex items-center gap-2 whitespace-nowrap border ${
                isActive
                  ? 'bg-gradient-to-r from-sky-500 to-blue-600 text-white shadow-md shadow-sky-500/25 border-sky-400/40'
                  : 'bg-[#0c1d38]/80 border-sky-500/20 text-sky-200/70 hover:text-white hover:bg-sky-950/40'
              }`}
            >
              <Icon className="w-4 h-4" />
              {t.label}
            </button>
          );
        })}
      </div>

      {trainingLog && (
        <div className="p-3.5 bg-emerald-950/40 border border-emerald-500/40 rounded-xl text-emerald-200 text-xs flex items-center gap-2 animate-in fade-in">
          <Sparkles className="w-4 h-4 text-emerald-400 shrink-0" />
          <span>{trainingLog}</span>
        </div>
      )}

      {/* TAB 1: TEAM TRAINING */}
      {activeTab === 'team' && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {trainingPrograms.map(prog => {
              const isSelected = selectedProgramId === prog.id;
              return (
                <button
                  key={prog.id}
                  onClick={() => setSelectedProgramId(prog.id)}
                  className={`p-4 rounded-xl text-left border transition relative flex flex-col justify-between ${
                    isSelected
                      ? 'bg-amber-500/10 border-amber-500 shadow-md ring-1 ring-amber-500'
                      : 'bg-slate-900 border-slate-800 hover:border-slate-700 hover:bg-slate-850'
                  }`}
                >
                  <div>
                    <div className="flex justify-between items-start mb-1.5">
                      <span className="font-bold text-sm text-slate-100">{prog.name}</span>
                      <span className="text-[10px] px-2 py-0.5 rounded bg-slate-800 text-slate-300 font-mono">
                        {prog.focus}
                      </span>
                    </div>
                    <p className="text-xs text-slate-400 leading-relaxed mb-3">{prog.description}</p>
                  </div>

                  <div className="pt-2 border-t border-slate-800/80 flex items-center justify-between text-xs">
                    <span className="text-amber-400 font-mono font-bold">
                      ¥{(prog.cost / 10000).toLocaleString()}万
                    </span>
                    <span className={`text-[11px] font-mono ${prog.staminaCost < 0 ? 'text-emerald-400' : 'text-slate-400'}`}>
                      {prog.staminaCost < 0 ? `スタミナ +${Math.abs(prog.staminaCost)}` : `消費 -${prog.staminaCost}`}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>

          <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 flex flex-col sm:flex-row items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <span className="text-xs text-slate-400">対象カテゴリ:</span>
              <div className="flex rounded-lg bg-slate-950 p-1 border border-slate-800">
                {(['ALL', 'FW', 'BK'] as const).map(cat => (
                  <button
                    key={cat}
                    onClick={() => setSelectedCategory(cat)}
                    className={`px-3 py-1 rounded text-xs font-bold transition ${
                      selectedCategory === cat ? 'bg-amber-500 text-slate-950' : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    {cat === 'ALL' ? 'チーム全員' : cat === 'FW' ? 'FW陣 (1〜8)' : 'BK陣 (9〜15)'}
                  </button>
                ))}
              </div>
            </div>

            <button
              id="execute-training-btn"
              onClick={handleExecuteTeamTraining}
              className="w-full sm:w-auto px-6 py-2.5 rounded-xl bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-slate-950 font-bold text-sm shadow-lg shadow-amber-500/20 transition flex items-center justify-center gap-2"
            >
              <Flame className="w-4 h-4 text-slate-950" />
              {selectedProgram.name} を実施する (¥{(selectedProgram.cost / 10000).toLocaleString()}万円)
            </button>
          </div>
        </div>
      )}

      {/* TAB 2: INDIVIDUAL COACHING */}
      {activeTab === 'individual' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Left: Player Selector (5 cols) */}
          <div className="lg:col-span-5 bg-slate-900 border border-slate-800 rounded-2xl p-4 space-y-3">
            <h3 className="text-xs font-bold text-slate-300 flex items-center gap-1.5">
              <UserCheck className="w-4 h-4 text-amber-400" /> 指導対象選手を選択
            </h3>
            <div className="max-h-96 overflow-y-auto space-y-1.5 scrollbar-thin">
              {players.map(p => (
                <div
                  key={p.id}
                  onClick={() => setTargetPlayerId(p.id)}
                  className={`p-2.5 rounded-xl border transition cursor-pointer flex items-center justify-between ${
                    targetPlayerId === p.id
                      ? 'bg-amber-500/15 border-amber-500 text-white'
                      : 'bg-slate-950/60 border-slate-800 text-slate-300 hover:bg-slate-950'
                  }`}
                >
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-amber-400 text-xs font-bold">#{p.number}</span>
                    <div>
                      <div className="text-xs font-bold">{p.name}</div>
                      <div className="text-[10px] text-slate-400">{p.positionCode} • {p.age}歳 • {p.condition}</div>
                    </div>
                  </div>
                  <div className="text-right font-mono text-xs font-bold text-amber-400">
                    OVR {p.overall}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Right: Regimes (7 cols) */}
          <div className="lg:col-span-7 bg-slate-900 border border-slate-800 rounded-2xl p-5 space-y-4">
            <div className="border-b border-slate-800 pb-3 flex items-center justify-between">
              <div>
                <h3 className="text-sm font-bold text-white">
                  {targetPlayer?.name} 専属マンツーマン特別メニュー
                </h3>
                <p className="text-xs text-slate-400">注目選手を短期間で超一流選手へと引き上げます</p>
              </div>
              <span className="text-xs font-mono font-bold text-amber-400 px-2 py-1 rounded bg-amber-500/10 border border-amber-500/30">
                OVR {targetPlayer?.overall}
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {[
                {
                  id: 'speed',
                  name: '⚡ 爆発的スプリント特訓',
                  desc: '初速とトップスピードを極限まで強化',
                  effect: 'スピード +5, ハンドリング +2',
                  cost: 300000
                },
                {
                  id: 'power',
                  name: '🏋️ 筋骨隆々バルクアップ',
                  desc: 'バーベルと高強度コンタクトで当たり負け皆無',
                  effect: 'パワー +5, タックル +3',
                  cost: 350000
                },
                {
                  id: 'kick',
                  name: '🎯 精密ロングキック合宿',
                  desc: 'キック精度と戦術眼を専門コーチが徹底指導',
                  effect: 'キック +6, ラグビーIQ +3',
                  cost: 280000
                },
                {
                  id: 'recovery',
                  name: '💆 専属理学療法＆高濃度酸素',
                  desc: '疲労を全快させ、心身ともに絶好調へ',
                  effect: 'スタミナMAX＆絶好調確定',
                  cost: 150000
                },
                {
                  id: 'awaken',
                  name: '🌟 潜在能力の限界突破',
                  desc: '高地低酸素施設と科学トレーニングで能力覚醒',
                  effect: '全能力 +3 ＆ レベルアップ',
                  cost: 1000000
                }
              ].map(r => (
                <button
                  key={r.id}
                  onClick={() => setIndividualRegime(r.id as typeof individualRegime)}
                  className={`p-3 rounded-xl border text-left transition flex flex-col justify-between ${
                    individualRegime === r.id
                      ? 'bg-amber-500/10 border-amber-500 shadow-md ring-1 ring-amber-500'
                      : 'bg-slate-950/60 border-slate-800 hover:border-slate-700'
                  }`}
                >
                  <div>
                    <div className="font-bold text-xs text-white">{r.name}</div>
                    <div className="text-[10px] text-slate-400 mt-0.5">{r.desc}</div>
                    <div className="text-[10px] text-emerald-400 font-mono mt-1">{r.effect}</div>
                  </div>
                  <div className="mt-2 text-right text-xs font-mono font-bold text-amber-400">
                    ¥{(r.cost / 10000).toLocaleString()}万円
                  </div>
                </button>
              ))}
            </div>

            <button
              onClick={handleExecuteIndividualTraining}
              className="w-full py-3 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs shadow-lg transition flex items-center justify-center gap-2"
            >
              <Zap className="w-4 h-4" />
              {targetPlayer?.name} に個別集中特訓を実施する
            </button>
          </div>
        </div>
      )}

      {/* TAB 3: SKILL ACQUISITION */}
      {activeTab === 'skills' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Left: Player Selector (4 cols) */}
          <div className="lg:col-span-4 bg-slate-900 border border-slate-800 rounded-2xl p-4 space-y-3">
            <h3 className="text-xs font-bold text-slate-300">習得対象選手を選択</h3>
            <div className="max-h-96 overflow-y-auto space-y-1.5 scrollbar-thin">
              {players.map(p => (
                <div
                  key={p.id}
                  onClick={() => setSkillTargetPlayerId(p.id)}
                  className={`p-2.5 rounded-xl border transition cursor-pointer flex items-center justify-between ${
                    skillTargetPlayerId === p.id
                      ? 'bg-amber-500/15 border-amber-500 text-white'
                      : 'bg-slate-950/60 border-slate-800 text-slate-300 hover:bg-slate-950'
                  }`}
                >
                  <div>
                    <div className="text-xs font-bold flex items-center gap-1.5">
                      #{p.number} {p.name}
                      <span className="text-[9px] px-1 rounded bg-slate-800 text-slate-400 font-mono">
                        {p.positionCode}
                      </span>
                    </div>
                    <div className="text-[10px] text-amber-300 font-mono mt-0.5">
                      習得済: {p.skills?.length || 0}個
                    </div>
                  </div>
                  <div className="text-right text-xs font-mono font-bold text-amber-400">
                    OVR {p.overall}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Right: Skills List (8 cols) */}
          <div className="lg:col-span-8 bg-slate-900 border border-slate-800 rounded-2xl p-5 space-y-4">
            <div className="border-b border-slate-800 pb-3 flex items-center justify-between">
              <div>
                <h3 className="text-sm font-bold text-white">
                  特殊スキル伝授道場 • 選手: {skillTargetPlayer?.name}
                </h3>
                <p className="text-xs text-slate-400">
                  超一流選手の神技スキルを伝授。試合中の重要な局面で自動発動します！
                </p>
              </div>
            </div>

            {/* Current Player's Existing Skills */}
            <div className="p-3 bg-slate-950/60 rounded-xl border border-slate-800">
              <div className="text-[11px] font-bold text-slate-400 mb-1.5">現在の習得スキル:</div>
              {skillTargetPlayer?.skills?.length ? (
                <div className="flex flex-wrap gap-2">
                  {skillTargetPlayer.skills.map(skId => {
                    const sk = SPECIAL_SKILLS.find(s => s.id === skId);
                    return (
                      <span
                        key={skId}
                        className="px-2.5 py-1 rounded-lg bg-amber-500/20 border border-amber-500/50 text-amber-300 text-xs font-bold flex items-center gap-1"
                      >
                        <Sparkles className="w-3 h-3 text-amber-400" />
                        {sk?.name || skId}
                      </span>
                    );
                  })}
                </div>
              ) : (
                <span className="text-xs text-slate-500">まだ特殊スキルを習得していません</span>
              )}
            </div>

            {/* Skills Catalog */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 max-h-80 overflow-y-auto pr-1">
              {SPECIAL_SKILLS.map(sk => {
                const isSelected = selectedSkillId === sk.id;
                const isAlreadyLearned = skillTargetPlayer?.skills?.includes(sk.id);
                return (
                  <button
                    key={sk.id}
                    onClick={() => setSelectedSkillId(sk.id)}
                    className={`p-3 rounded-xl border text-left transition flex flex-col justify-between ${
                      isSelected
                        ? 'bg-amber-500/10 border-amber-500 shadow-md ring-1 ring-amber-500'
                        : isAlreadyLearned
                        ? 'bg-slate-950/30 border-slate-800/40 opacity-60'
                        : 'bg-slate-950/70 border-slate-800 hover:border-slate-700'
                    }`}
                  >
                    <div>
                      <div className="flex justify-between items-start">
                        <span className="font-bold text-xs text-white flex items-center gap-1">
                          <Sparkles className="w-3.5 h-3.5 text-amber-400" />
                          {sk.name}
                        </span>
                        <span className="text-[9px] px-1.5 py-0.5 rounded bg-slate-800 text-slate-300 font-mono">
                          {sk.category}
                        </span>
                      </div>
                      <p className="text-[10px] text-slate-400 mt-1 leading-relaxed">{sk.description}</p>
                      <p className="text-[10px] text-amber-300 font-mono mt-1.5">{sk.effect}</p>
                    </div>

                    <div className="mt-2.5 pt-2 border-t border-slate-800/80 flex items-center justify-between text-xs">
                      <span className="text-amber-400 font-mono font-bold">
                        ¥{(sk.cost / 10000).toLocaleString()}万円
                      </span>
                      {isAlreadyLearned && (
                        <span className="text-[10px] text-emerald-400 font-bold">習得済み</span>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>

            <button
              onClick={handleLearnSkill}
              className="w-full py-3 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs shadow-lg transition flex items-center justify-center gap-2"
            >
              <Award className="w-4 h-4" />
              【{selectedSkill.name}】を {skillTargetPlayer?.name} に伝授する (¥{(selectedSkill.cost / 10000).toLocaleString()}万円)
            </button>
          </div>
        </div>
      )}

      {/* TAB 4: POSITION CONVERSION */}
      {activeTab === 'convert' && (
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 space-y-4 max-w-2xl mx-auto">
          <div className="border-b border-slate-800 pb-3">
            <h3 className="text-sm font-bold text-white flex items-center gap-2">
              <RefreshCw className="w-4 h-4 text-amber-400" />
              ポジション適性コンバート (再適応特訓)
            </h3>
            <p className="text-xs text-slate-400 mt-1">
              選手の体格や能力に合わせて新たなポジションへと転向させ、チーム戦術の幅を広げます。
            </p>
          </div>

          <div className="space-y-3">
            <div>
              <label className="text-xs text-slate-400 block mb-1">転向させる選手:</label>
              <select
                value={convertPlayerId}
                onChange={e => setConvertPlayerId(e.target.value)}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl p-2.5 text-xs text-white"
              >
                {players.map(p => (
                  <option key={p.id} value={p.id}>
                    #{p.number} {p.name} (現在: {p.positionCode} / {p.category}) - OVR {p.overall}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="text-xs text-slate-400 block mb-1">新たなポジション:</label>
              <select
                value={newPositionId}
                onChange={e => setNewPositionId(Number(e.target.value))}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl p-2.5 text-xs text-white"
              >
                <optgroup label="フォワード (FW)">
                  <option value={1}>PR1 (ルースヘッドプロップ)</option>
                  <option value={2}>HO (フッカー)</option>
                  <option value={3}>PR2 (タイトヘッドプロップ)</option>
                  <option value={4}>LO1 (左ロック)</option>
                  <option value={5}>LO2 (右ロック)</option>
                  <option value={6}>FL1 (ブラインドサイドフランカー)</option>
                  <option value={7}>FL2 (オープンサイドフランカー)</option>
                  <option value={8}>No8 (ナンバーエイト)</option>
                </optgroup>
                <optgroup label="バックス (BK)">
                  <option value={9}>SH (スクラムハーフ)</option>
                  <option value={10}>SO (スタンドオフ)</option>
                  <option value={11}>WTB1 (左ウィング)</option>
                  <option value={12}>CTB1 (インサイドセンター)</option>
                  <option value={13}>CTB2 (アウトサイドセンター)</option>
                  <option value={14}>WTB2 (右ウィング)</option>
                  <option value={15}>FB (フルバック)</option>
                </optgroup>
              </select>
            </div>
          </div>

          <div className="p-3 bg-slate-950/60 rounded-xl border border-slate-800 text-xs text-slate-300 space-y-1">
            <div className="flex justify-between">
              <span className="text-slate-400">コンバート費用:</span>
              <span className="font-mono font-bold text-amber-400">¥5,000,000 (500万円)</span>
            </div>
            <div className="text-[11px] text-slate-400">
              ※ ポジションのカテゴリ（FW/BK）が変更されると、新しい適性に応じた総合値 (OVR) の再計算が行われます。
            </div>
          </div>

          <button
            onClick={handleConvertPosition}
            className="w-full py-3 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs shadow-lg transition flex items-center justify-center gap-2"
          >
            <RefreshCw className="w-4 h-4" />
            ポジション転向を実行する
          </button>
        </div>
      )}

      {/* Squad Roster Overview */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4">
        <h3 className="text-sm font-bold text-slate-300 mb-3 flex items-center justify-between">
          <span>所属選手一覧 ({filteredPlayers.length}名) - クリックで個別ステータス詳細</span>
          <span className="text-xs text-slate-400 font-normal">
            平均総合値: {Math.round(players.reduce((a, b) => a + b.overall, 0) / players.length)}
          </span>
        </h3>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2.5">
          {filteredPlayers.map(player => (
            <div
              key={player.id}
              onClick={() => onSelectPlayer(player)}
              className="p-2.5 rounded-xl bg-slate-950/60 border border-slate-800 hover:border-amber-500/50 hover:bg-slate-950 transition cursor-pointer flex items-center justify-between"
            >
              <div className="flex items-center gap-2.5">
                <span className="w-6 text-center font-mono font-bold text-amber-400 text-xs">
                  #{player.number}
                </span>
                <div>
                  <div className="font-bold text-xs text-slate-100 flex items-center gap-1.5">
                    {player.name}
                    <span className="text-[9px] px-1 rounded bg-slate-800 text-slate-400 font-mono">
                      {player.positionCode}
                    </span>
                    {player.skills?.length > 0 && (
                      <span className="text-[9px] px-1 py-0.5 rounded bg-amber-500/20 text-amber-300 font-mono">
                        ★{player.skills.length}
                      </span>
                    )}
                  </div>
                  <div className="text-[10px] text-slate-400 truncate max-w-[140px]">
                    {player.trait}
                  </div>
                </div>
              </div>

              <div className="text-right">
                <div className="text-xs font-mono font-bold text-amber-400">
                  OVR {player.overall}
                </div>
                <div className="text-[10px] font-mono text-sky-400">
                  ST {player.stats.stamina}
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
