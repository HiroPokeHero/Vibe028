import React, { useState } from 'react';
import { ClubState, FacilityDef } from '../types';
import { StadiumCanvas } from './StadiumCanvas';
import { Building2, ArrowUpCircle, CheckCircle, TrendingUp, Sparkles, Coins, Users } from 'lucide-react';

interface FacilityViewProps {
  club: ClubState;
  facilities: FacilityDef[];
  onUpgradeFacility: (facilityId: string, cost: number) => void;
}

export const FacilityView: React.FC<FacilityViewProps> = ({
  club,
  facilities,
  onUpgradeFacility
}) => {
  const [selectedFacilityId, setSelectedFacilityId] = useState<string>('stadium');

  const selectedDef = facilities.find(f => f.id === selectedFacilityId) || facilities[0];
  const currentLevel = club.facilityLevels[selectedFacilityId] || 1;
  const isMaxLevel = currentLevel >= (selectedDef?.levels.length || 5);
  const nextLevelData = !isMaxLevel ? selectedDef?.levels[currentLevel] : null;

  const handleUpgrade = (facilityId: string) => {
    const def = facilities.find(f => f.id === facilityId);
    if (!def) return;
    const curLvl = club.facilityLevels[facilityId] || 1;
    if (curLvl >= def.levels.length) {
      alert('この施設は既に最高レベルです！');
      return;
    }
    const nextLvl = def.levels[curLvl];
    if (!nextLvl) return;

    if (club.funds < nextLvl.cost) {
      alert('資金が不足しています！ 試合勝利やグッズ売上でクラブ資金を貯めてください。');
      return;
    }

    onUpgradeFacility(facilityId, nextLvl.cost);
  };

  return (
    <div className="space-y-6">
      {/* Top Banner */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 shadow-lg flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-amber-500/20 border border-amber-500/40 flex items-center justify-center text-amber-400">
            <Building2 className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-base font-bold text-slate-100">スタジアム＆クラブ施設経営</h2>
            <p className="text-xs text-slate-400">キャンパス内の施設を拡張し、観客動員・入場料・育成効率を最大化しましょう</p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <div className="px-3 py-1.5 rounded-lg bg-slate-950 border border-slate-800 text-xs font-mono text-amber-400 flex items-center gap-1.5">
            <Coins className="w-4 h-4 text-amber-400" />
            クラブ資金: ¥{(club.funds / 10000).toLocaleString()}万円
          </div>
          <div className="px-3 py-1.5 rounded-lg bg-slate-950 border border-slate-800 text-xs font-mono text-sky-400 flex items-center gap-1.5">
            <Users className="w-4 h-4 text-sky-400" />
            公認ファン: {club.fans.toLocaleString()}人
          </div>
        </div>
      </div>

      {/* Interactive Stadium & Facilities 2.5D Canvas */}
      <StadiumCanvas
        club={club}
        facilities={facilities}
        onSelectFacility={id => setSelectedFacilityId(id)}
        selectedFacilityId={selectedFacilityId}
      />

      {/* Facility Grid Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {facilities.map(fac => {
          const lvl = club.facilityLevels[fac.id] || 1;
          const isSelected = selectedFacilityId === fac.id;
          const isMax = lvl >= fac.levels.length;
          const nextData = !isMax ? fac.levels[lvl] : null;
          const curData = fac.levels[lvl - 1];

          return (
            <div
              key={fac.id}
              onClick={() => setSelectedFacilityId(fac.id)}
              className={`p-4 rounded-2xl border transition cursor-pointer flex flex-col justify-between ${
                isSelected
                  ? 'bg-slate-900 border-amber-500 ring-1 ring-amber-500 shadow-xl'
                  : 'bg-slate-900/70 border-slate-800 hover:border-slate-700 hover:bg-slate-900'
              }`}
            >
              <div>
                <div className="flex items-center justify-between mb-2">
                  <span className="font-bold text-sm text-slate-100 flex items-center gap-2">
                    {fac.name}
                  </span>
                  <span className={`text-[10px] px-2 py-0.5 rounded-full font-mono font-bold ${
                    isMax ? 'bg-amber-500 text-slate-950' : 'bg-slate-800 text-slate-300'
                  }`}>
                    {isMax ? 'MAX LEVEL' : `Lv.${lvl} / ${fac.levels.length}`}
                  </span>
                </div>

                <p className="text-xs text-slate-400 mb-3">{fac.description}</p>

                {/* Current Level Status */}
                <div className="bg-slate-950/60 p-2.5 rounded-xl border border-slate-800/80 mb-3 text-xs">
                  <div className="text-[11px] text-slate-400 mb-0.5">現在の設備:</div>
                  <div className="font-bold text-slate-200">{curData?.label}</div>

                  {curData?.capacity && (
                    <div className="text-[11px] text-amber-400 font-mono mt-1">
                      収容人数: {curData.capacity.toLocaleString()}席 (単価: ¥{curData.ticketPrice?.toLocaleString()})
                    </div>
                  )}
                  {curData?.expBonus && (
                    <div className="text-[11px] text-emerald-400 font-mono mt-1">
                      育成EXP倍率: x{curData.expBonus.toFixed(2)}
                    </div>
                  )}
                  {curData?.powerBonus && (
                    <div className="text-[11px] text-amber-400 font-mono mt-1">
                      パワー向上倍率: x{curData.powerBonus.toFixed(2)}
                    </div>
                  )}
                  {curData?.recoveryRate && (
                    <div className="text-[11px] text-rose-400 font-mono mt-1">
                      疲労回復速度: x{curData.recoveryRate.toFixed(2)} (怪我耐性: +{curData.injuryResist}%)
                    </div>
                  )}
                  {curData?.merchBonus && (
                    <div className="text-[11px] text-purple-400 font-mono mt-1">
                      グッズ収益: x{curData.merchBonus.toFixed(1)} (月間ファン増加: +{curData.fanBonus}人)
                    </div>
                  )}
                </div>
              </div>

              {/* Upgrade Button */}
              <div>
                {!isMax && nextData ? (
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      handleUpgrade(fac.id);
                    }}
                    disabled={club.funds < nextData.cost}
                    className="w-full py-2 px-3 rounded-xl bg-amber-500 hover:bg-amber-400 disabled:bg-slate-800 disabled:text-slate-500 text-slate-950 font-bold text-xs transition flex items-center justify-center gap-1.5 shadow"
                  >
                    <ArrowUpCircle className="w-4 h-4" />
                    Lv.{lvl + 1} に改修する (¥{(nextData.cost / 10000).toLocaleString()}万円)
                  </button>
                ) : (
                  <div className="w-full py-2 px-3 rounded-xl bg-slate-800/80 text-slate-400 text-xs text-center flex items-center justify-center gap-1.5">
                    <CheckCircle className="w-3.5 h-3.5 text-emerald-400" />
                    最高段階まで拡張済み
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
