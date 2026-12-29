import React, { useState } from 'react';
import { Player, SelectionTeam, TournamentTeam } from '../types';
import {
  Trophy,
  Star,
  Shield,
  Users,
  Award,
  Play,
  Flame,
  Check,
  Sparkles,
  Zap,
  Globe,
  Flag,
  ChevronRight
} from 'lucide-react';
import { calculateOverall } from '../utils/playerGenerator';
import { SPECIAL_SKILLS } from '../utils/skillsData';

// Pre-defined international legends available as guest stars for the selection team
const LEGEND_GUEST_STARS: Player[] = [
  {
    id: 'legend_dupont',
    name: 'アントワーヌ・デュポン',
    number: 9,
    positionId: 9,
    positionCode: 'SH',
    category: 'BK',
    age: 27,
    overall: 98,
    rarity: 'WorldClass',
    trait: '世界最優秀選手・神業パス＆ラン',
    growthType: '大器晩成',
    injuryWeeks: 0,
    exp: 0,
    skills: ['jackal_master', 'god_offload', 'bullet_pass'],
    stats: {
      speed: 95,
      power: 88,
      stamina: 96,
      maxStamina: 96,
      tackle: 92,
      handling: 99,
      kick: 94,
      rugbyIq: 99,
      mental: 98
    },
    condition: '絶好調',
    matchesPlayed: 75,
    triesScored: 34,
    tacklesCount: 140,
    level: 10
  },
  {
    id: 'legend_kolbe',
    name: 'チェスリン・コルビ',
    number: 11,
    positionId: 11,
    positionCode: 'WTB1',
    category: 'BK',
    age: 30,
    overall: 97,
    rarity: 'WorldClass',
    trait: '変幻自在ステップ・電光石火',
    growthType: '大器晩成',
    injuryWeeks: 0,
    exp: 0,
    skills: ['lightning_step', 'super_intercept'],
    stats: {
      speed: 99,
      power: 82,
      stamina: 95,
      maxStamina: 95,
      tackle: 88,
      handling: 96,
      kick: 92,
      rugbyIq: 96,
      mental: 95
    },
    condition: '絶好調',
    matchesPlayed: 60,
    triesScored: 42,
    tacklesCount: 95,
    level: 10
  },
  {
    id: 'legend_carter',
    name: 'ダン・カーター',
    number: 10,
    positionId: 10,
    positionCode: 'SO',
    category: 'BK',
    age: 34,
    overall: 98,
    rarity: 'WorldClass',
    trait: '史上最高のSO・精密機械キッカー',
    growthType: '大器晩成',
    injuryWeeks: 0,
    exp: 0,
    skills: ['golden_boot', 'sniper_50_22', 'bullet_pass'],
    stats: {
      speed: 89,
      power: 86,
      stamina: 94,
      maxStamina: 94,
      tackle: 90,
      handling: 98,
      kick: 99,
      rugbyIq: 99,
      mental: 99
    },
    condition: '絶好調',
    matchesPlayed: 112,
    triesScored: 29,
    tacklesCount: 180,
    level: 10
  },
  {
    id: 'legend_mccaw',
    name: 'リッチー・マコウ',
    number: 7,
    positionId: 7,
    positionCode: 'FL2',
    category: 'FW',
    age: 35,
    overall: 98,
    rarity: 'WorldClass',
    trait: '史上最強主将・ターンオーバーの帝王',
    growthType: '大器晩成',
    injuryWeeks: 0,
    exp: 0,
    skills: ['jackal_master', 'steel_wall', 'maul_destroyer'],
    stats: {
      speed: 87,
      power: 96,
      stamina: 99,
      maxStamina: 99,
      tackle: 99,
      handling: 90,
      kick: 78,
      rugbyIq: 99,
      mental: 99
    },
    condition: '絶好調',
    matchesPlayed: 148,
    triesScored: 27,
    tacklesCount: 420,
    level: 10
  },
  {
    id: 'legend_etzebeth',
    name: 'エベン・エツベス',
    number: 4,
    positionId: 4,
    positionCode: 'LO1',
    category: 'FW',
    age: 32,
    overall: 97,
    rarity: 'WorldClass',
    trait: '怪力巨人・ラインアウトの支配者',
    growthType: '大器晩成',
    injuryWeeks: 0,
    exp: 0,
    skills: ['maul_destroyer', 'steel_wall'],
    stats: {
      speed: 84,
      power: 99,
      stamina: 96,
      maxStamina: 96,
      tackle: 97,
      handling: 88,
      kick: 70,
      rugbyIq: 94,
      mental: 96
    },
    condition: '絶好調',
    matchesPlayed: 120,
    triesScored: 15,
    tacklesCount: 310,
    level: 10
  },
  {
    id: 'legend_leitch',
    name: 'リーチ マイケル',
    number: 6,
    positionId: 6,
    positionCode: 'FL1',
    category: 'FW',
    age: 34,
    overall: 95,
    rarity: 'WorldClass',
    trait: '不撓不屈の主将・渾身のタックル',
    growthType: '大器晩成',
    injuryWeeks: 0,
    exp: 0,
    skills: ['jackal_master', 'steel_wall'],
    stats: {
      speed: 86,
      power: 94,
      stamina: 97,
      maxStamina: 97,
      tackle: 96,
      handling: 91,
      kick: 75,
      rugbyIq: 97,
      mental: 98
    },
    condition: '絶好調',
    matchesPlayed: 85,
    triesScored: 19,
    tacklesCount: 260,
    level: 10
  }
];

// World Test Teams
const WORLD_TEST_OPPONENTS: TournamentTeam[] = [
  { name: 'ニュージーランド代表 (All Blacks)', power: 98, color: '#171717' },
  { name: '南アフリカ代表 (Springboks)', power: 97, color: '#15803d' },
  { name: 'フランス代表 (Les Bleus)', power: 96, color: '#1d4ed8' },
  { name: 'アイルランド代表', power: 95, color: '#16a34a' },
  { name: 'イングランド代表 (Red Roses)', power: 94, color: '#f8fafc' },
  { name: 'オーストラリア代表 (Wallabies)', power: 93, color: '#ca8a04' }
];

interface SelectionTeamViewProps {
  clubPlayers: Player[];
  savedSelectionTeam?: SelectionTeam;
  funds: number;
  onSaveSelectionTeam: (team: SelectionTeam) => void;
  onStartExhibitionMatch: (opponent: TournamentTeam, selectionTeam: SelectionTeam) => void;
  onSelectPlayer: (player: Player) => void;
}

export const SelectionTeamView: React.FC<SelectionTeamViewProps> = ({
  clubPlayers,
  savedSelectionTeam,
  funds,
  onSaveSelectionTeam,
  onStartExhibitionMatch,
  onSelectPlayer
}) => {
  const [teamName, setTeamName] = useState<string>(
    savedSelectionTeam?.name || 'ナショナル選抜 ドリームXV'
  );
  const [shortName, setShortName] = useState<string>(
    savedSelectionTeam?.shortName || '選抜XV'
  );

  // Combine club players and legend guest stars
  const allCandidatePlayers: Player[] = [...clubPlayers, ...LEGEND_GUEST_STARS];

  // 15 Starters slots (position 1 to 15)
  const [starters, setStarters] = useState<string[]>(() => {
    if (savedSelectionTeam?.starters && savedSelectionTeam.starters.length === 15) {
      return savedSelectionTeam.starters;
    }
    // Default: first 15 candidate players or top ratings
    return allCandidatePlayers.slice(0, 15).map(p => p.id);
  });

  const [activeSlotIndex, setActiveSlotIndex] = useState<number | null>(null);
  const [selectedOpponentIndex, setSelectedOpponentIndex] = useState<number>(0);

  // Position Labels
  const positionLabels = [
    { num: 1, code: 'PR1', name: 'ルースヘッドPR', cat: 'FW' },
    { num: 2, code: 'HO', name: 'フッカー', cat: 'FW' },
    { num: 3, code: 'PR2', name: 'タイトヘッドPR', cat: 'FW' },
    { num: 4, code: 'LO1', name: '左ロック', cat: 'FW' },
    { num: 5, code: 'LO2', name: '右ロック', cat: 'FW' },
    { num: 6, code: 'FL1', name: 'ブラインドFL', cat: 'FW' },
    { num: 7, code: 'FL2', name: 'オープンFL', cat: 'FW' },
    { num: 8, code: 'No8', name: 'ナンバーエイト', cat: 'FW' },
    { num: 9, code: 'SH', name: 'スクラムハーフ', cat: 'BK' },
    { num: 10, code: 'SO', name: 'スタンドオフ', cat: 'BK' },
    { num: 11, code: 'WTB1', name: '左ウィング', cat: 'BK' },
    { num: 12, code: 'CTB1', name: 'インサイドCTB', cat: 'BK' },
    { num: 13, code: 'CTB2', name: 'アウトサイドCTB', cat: 'BK' },
    { num: 14, code: 'WTB2', name: '右ウィング', cat: 'BK' },
    { num: 15, code: 'FB', name: 'フルバック', cat: 'BK' }
  ];

  // Get current starter players objects
  const starterPlayers = starters.map(id => allCandidatePlayers.find(p => p.id === id) || allCandidatePlayers[0]);
  const averageRating = starterPlayers.length > 0
    ? Math.round(starterPlayers.reduce((acc, p) => acc + (p?.overall || 60), 0) / starterPlayers.length)
    : 70;

  // Handle assigning a player to a starter slot
  const handleAssignPlayer = (playerId: string) => {
    if (activeSlotIndex === null) return;
    const newStarters = [...starters];

    // If player already in another slot, swap or replace
    const existingIndex = newStarters.indexOf(playerId);
    if (existingIndex !== -1) {
      newStarters[existingIndex] = newStarters[activeSlotIndex];
    }
    newStarters[activeSlotIndex] = playerId;

    setStarters(newStarters);
    setActiveSlotIndex(null);

    const updatedTeam: SelectionTeam = {
      name: teamName,
      shortName,
      starters: newStarters,
      guestStars: LEGEND_GUEST_STARS
    };
    onSaveSelectionTeam(updatedTeam);
  };

  const handleStartMatch = () => {
    const opponent = WORLD_TEST_OPPONENTS[selectedOpponentIndex];
    const selectionTeamObj: SelectionTeam = {
      name: teamName,
      shortName,
      starters,
      guestStars: LEGEND_GUEST_STARS
    };
    onStartExhibitionMatch(opponent, selectionTeamObj);
  };

  return (
    <div className="space-y-6">
      {/* Top Banner */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow-xl flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-amber-500 to-amber-700 flex items-center justify-center text-slate-950 font-black shadow-lg">
            <Trophy className="w-6 h-6 text-white" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-lg font-black text-white">{teamName}</h2>
              <span className="px-2.5 py-0.5 rounded-full bg-amber-500/20 text-amber-300 text-xs font-bold border border-amber-500/40 font-mono">
                選抜戦力 {averageRating}
              </span>
            </div>
            <p className="text-xs text-slate-400 mt-0.5">
              自クラブの精鋭と世界のラグビーレジェンド（ゲスト参戦）で結成する夢のオールスター代表
            </p>
          </div>
        </div>

        {/* Team Name inputs */}
        <div className="flex items-center gap-2">
          <input
            type="text"
            value={teamName}
            onChange={e => setTeamName(e.target.value)}
            className="px-3 py-1.5 rounded-xl bg-slate-950 border border-slate-800 text-xs text-white font-bold"
            placeholder="選抜チーム名"
          />
          <button
            onClick={() => {
              onSaveSelectionTeam({
                name: teamName,
                shortName,
                starters,
                guestStars: LEGEND_GUEST_STARS
              });
              alert('選抜チームの編成を保存しました！');
            }}
            className="px-4 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold border border-slate-700 transition"
          >
            保存
          </button>
        </div>
      </div>

      {/* Main Pitch Selection Grid & Candidate Panel */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left: 15 Starters Rugby Pitch Layout (7 cols) */}
        <div className="lg:col-span-7 bg-slate-900 border border-slate-800 rounded-2xl p-4 sm:p-5 space-y-4">
          <div className="flex justify-between items-center border-b border-slate-800 pb-3">
            <h3 className="text-sm font-bold text-slate-200 flex items-center gap-2">
              <Star className="w-4 h-4 text-amber-400" />
              選抜スターティングXV (1〜15番)
            </h3>
            <span className="text-xs text-slate-400">クリックして選手を入れ替え</span>
          </div>

          {/* 15 Positions List Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-[520px] overflow-y-auto pr-1 scrollbar-thin">
            {positionLabels.map((pos, idx) => {
              const assignedPlayer = starterPlayers[idx];
              const isSelectedSlot = activeSlotIndex === idx;
              const isLegend = assignedPlayer?.id.startsWith('legend_');

              return (
                <div
                  key={pos.num}
                  onClick={() => setActiveSlotIndex(idx)}
                  className={`p-3 rounded-xl border transition cursor-pointer flex items-center justify-between ${
                    isSelectedSlot
                      ? 'bg-amber-500/20 border-amber-500 ring-2 ring-amber-500 shadow-lg'
                      : isLegend
                      ? 'bg-gradient-to-r from-amber-950/40 to-slate-950/70 border-amber-500/40 hover:border-amber-400'
                      : 'bg-slate-950/60 border-slate-800 hover:border-slate-700'
                  }`}
                >
                  <div className="flex items-center gap-2.5">
                    <span className="w-7 h-7 rounded-lg bg-slate-800 text-amber-400 font-mono font-black text-xs flex items-center justify-center border border-slate-700">
                      {pos.num}
                    </span>
                    <div>
                      <div className="text-xs font-bold text-white flex items-center gap-1.5">
                        {assignedPlayer?.name || '未登録'}
                        {isLegend && (
                          <span className="text-[9px] px-1.5 py-0.2 rounded bg-amber-500 text-slate-950 font-black">
                            LEGEND
                          </span>
                        )}
                      </div>
                      <div className="text-[10px] text-slate-400 font-mono">
                        {pos.code} ({pos.name})
                      </div>
                    </div>
                  </div>

                  <div className="text-right">
                    <div className="text-xs font-mono font-bold text-amber-400">
                      OVR {assignedPlayer?.overall || '-'}
                    </div>
                    <div className="text-[10px] text-slate-400 font-mono">
                      {assignedPlayer?.positionCode || ''}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Right: Candidate Roster & World Exhibition Test Matches (5 cols) */}
        <div className="lg:col-span-5 space-y-4">
          {/* Candidate Selection Popup / Drawer */}
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 space-y-3">
            <div className="flex justify-between items-center border-b border-slate-800 pb-2">
              <h3 className="text-xs font-bold text-slate-200 flex items-center gap-1.5">
                <Users className="w-4 h-4 text-sky-400" />
                {activeSlotIndex !== null
                  ? `【${positionLabels[activeSlotIndex].num}番 ${positionLabels[activeSlotIndex].code}】へ登録する候補選手`
                  : '候補選手一覧（クリックで詳細）'}
              </h3>
            </div>

            <div className="max-h-56 overflow-y-auto space-y-1.5 scrollbar-thin">
              {allCandidatePlayers.map(p => {
                const isLegend = p.id.startsWith('legend_');
                const isCurrentlyStarter = starters.includes(p.id);

                return (
                  <div
                    key={p.id}
                    onClick={() => {
                      if (activeSlotIndex !== null) {
                        handleAssignPlayer(p.id);
                      } else {
                        onSelectPlayer(p);
                      }
                    }}
                    className={`p-2.5 rounded-xl border transition cursor-pointer flex items-center justify-between ${
                      isCurrentlyStarter
                        ? 'bg-slate-950/40 border-slate-800/80 opacity-70'
                        : isLegend
                        ? 'bg-amber-950/30 border-amber-500/40 hover:border-amber-400'
                        : 'bg-slate-950/70 border-slate-800 hover:border-slate-700'
                    }`}
                  >
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-xs font-bold text-amber-400">
                        {p.positionCode}
                      </span>
                      <div>
                        <div className="text-xs font-bold text-white flex items-center gap-1">
                          {p.name}
                          {isLegend && (
                            <span className="text-[8px] px-1 py-0.2 rounded bg-amber-500 text-slate-950 font-black">
                              ★WORLD
                            </span>
                          )}
                        </div>
                        <div className="text-[10px] text-slate-400 truncate max-w-[150px]">
                          {p.trait}
                        </div>
                      </div>
                    </div>

                    <div className="text-right">
                      <div className="text-xs font-mono font-bold text-amber-400">
                        OVR {p.overall}
                      </div>
                      {isCurrentlyStarter ? (
                        <span className="text-[9px] text-emerald-400 font-bold">選出済</span>
                      ) : activeSlotIndex !== null ? (
                        <span className="text-[9px] text-amber-300 font-bold">選抜へ登録</span>
                      ) : null}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Test Match Challenge Section */}
          <div className="bg-gradient-to-br from-slate-900 to-slate-950 border border-amber-500/30 rounded-2xl p-5 shadow-xl space-y-4">
            <div className="flex items-center gap-2 border-b border-slate-800 pb-3">
              <Globe className="w-5 h-5 text-amber-400" />
              <div>
                <h3 className="text-sm font-bold text-white">世界強豪テストマッチ (国代表戦)</h3>
                <p className="text-[11px] text-slate-400">作成した選抜チームで世界最高峰の国代表に挑戦！</p>
              </div>
            </div>

            <div>
              <label className="text-xs text-slate-400 block mb-1.5">対戦相手の代表国を選択:</label>
              <div className="space-y-1.5">
                {WORLD_TEST_OPPONENTS.map((opp, i) => (
                  <button
                    key={opp.name}
                    onClick={() => setSelectedOpponentIndex(i)}
                    className={`w-full p-2.5 rounded-xl border text-left transition flex items-center justify-between ${
                      selectedOpponentIndex === i
                        ? 'bg-amber-500/15 border-amber-500 text-white shadow-md'
                        : 'bg-slate-950/60 border-slate-800 text-slate-300 hover:border-slate-700'
                    }`}
                  >
                    <div className="flex items-center gap-2.5">
                      <div
                        className="w-3.5 h-3.5 rounded-full border border-white/40"
                        style={{ backgroundColor: opp.color }}
                      />
                      <span className="text-xs font-bold">{opp.name}</span>
                    </div>
                    <span className="text-xs font-mono font-bold text-amber-400">
                      戦力 {opp.power}
                    </span>
                  </button>
                ))}
              </div>
            </div>

            <button
              onClick={handleStartMatch}
              className="w-full py-3.5 rounded-xl bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-slate-950 font-black text-sm shadow-lg shadow-amber-500/20 transition flex items-center justify-center gap-2"
            >
              <Play className="w-4 h-4 text-slate-950" />
              {WORLD_TEST_OPPONENTS[selectedOpponentIndex].name} とのテストマッチ開戦！
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
