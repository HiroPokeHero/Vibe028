import React, { useEffect, useRef } from 'react';
import { Player, TeamTactics, AttackStyle, DefenseStyle } from '../types';

interface TacticsPitchCanvasProps {
  players: Player[];
  tactics: TeamTactics;
  selectedAttackStyle?: AttackStyle;
  selectedDefenseStyle?: DefenseStyle;
  selectedSlot: number | null; // 0 to 14
  onSelectSlot: (slotIndex: number) => void;
  primaryColor?: string;
}

// 15 Rugby Positions visual normalized coordinates (x: 0..100, y: 0..100 on pitch)
// Orientation: Attacking upwards (top is opponent try-line)
const POSITION_COORDS: { [slot: number]: { x: number; y: number; code: string; label: string } } = {
  0: { x: 34, y: 78, code: '1 PR1', label: 'ルースヘッドPR' },
  1: { x: 50, y: 80, code: '2 HO', label: 'フッカー' },
  2: { x: 66, y: 78, code: '3 PR2', label: 'タイトヘッドPR' },
  3: { x: 42, y: 69, code: '4 LO1', label: '左ロック' },
  4: { x: 58, y: 69, code: '5 LO2', label: '右ロック' },
  5: { x: 28, y: 62, code: '6 FL1', label: 'ブラインドFL' },
  6: { x: 72, y: 62, code: '7 FL2', label: 'オープンFL' },
  7: { x: 50, y: 60, code: '8 No8', label: 'ナンバーエイト' },
  8: { x: 42, y: 50, code: '9 SH', label: 'スクラムハーフ' },
  9: { x: 58, y: 44, code: '10 SO', label: 'スタンドオフ' },
  10: { x: 16, y: 32, code: '11 WTB1', label: '左ウィング' },
  11: { x: 44, y: 34, code: '12 CTB1', label: 'インサイドCTB' },
  12: { x: 68, y: 32, code: '13 CTB2', label: 'アウトサイドCTB' },
  13: { x: 84, y: 32, code: '14 WTB2', label: '右ウィング' },
  14: { x: 50, y: 18, code: '15 FB', label: 'フルバック' }
};

export const TacticsPitchCanvas: React.FC<TacticsPitchCanvasProps> = ({
  players,
  tactics,
  selectedAttackStyle,
  selectedSlot,
  onSelectSlot,
  primaryColor = '#ef4444'
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const width = canvas.clientWidth;
    const height = canvas.clientHeight;
    const dpr = window.devicePixelRatio || 1;

    canvas.width = width * dpr;
    canvas.height = height * dpr;

    ctx.save();
    ctx.scale(dpr, dpr);
    ctx.clearRect(0, 0, width, height);

    // Green Rugby Pitch Turf
    const turfGrad = ctx.createLinearGradient(0, 0, 0, height);
    turfGrad.addColorStop(0, '#15803d');
    turfGrad.addColorStop(1, '#166534');
    ctx.fillStyle = turfGrad;
    ctx.fillRect(0, 0, width, height);

    // Mower stripes
    ctx.fillStyle = 'rgba(255, 255, 255, 0.04)';
    const stripes = 8;
    const sH = height / stripes;
    for (let i = 0; i < stripes; i += 2) {
      ctx.fillRect(0, i * sH, width, sH);
    }

    // Pitch markings (White lines)
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.7)';
    ctx.lineWidth = 1.5;

    // Pitch boundary
    const pad = 12;
    ctx.strokeRect(pad, pad, width - pad * 2, height - pad * 2);

    // Try lines & in-goals
    const tryLineTop = pad + 24;
    const tryLineBottom = height - pad - 24;
    ctx.strokeRect(pad, tryLineTop, width - pad * 2, tryLineBottom - tryLineTop);

    // In-goal area styling
    ctx.fillStyle = 'rgba(255, 255, 255, 0.03)';
    ctx.fillRect(pad, pad, width - pad * 2, 24);
    ctx.fillRect(pad, tryLineBottom, width - pad * 2, 24);

    // Halfway line (50m)
    const midY = (tryLineTop + tryLineBottom) / 2;
    ctx.beginPath();
    ctx.moveTo(pad, midY);
    ctx.lineTo(width - pad, midY);
    ctx.stroke();

    // 22m lines (dashed)
    const y22Top = tryLineTop + (midY - tryLineTop) * 0.44;
    const y22Bottom = tryLineBottom - (tryLineBottom - midY) * 0.44;
    ctx.setLineDash([8, 6]);
    ctx.beginPath();
    ctx.moveTo(pad, y22Top);
    ctx.lineTo(width - pad, y22Top);
    ctx.moveTo(pad, y22Bottom);
    ctx.lineTo(width - pad, y22Bottom);
    ctx.stroke();
    ctx.setLineDash([]);

    // Goal posts
    const drawGoal = (y: number, isTop: boolean) => {
      const cx = width / 2;
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      // Uprights
      ctx.moveTo(cx - 24, y - (isTop ? 6 : -6));
      ctx.lineTo(cx - 24, y + (isTop ? 6 : -6));
      ctx.moveTo(cx + 24, y - (isTop ? 6 : -6));
      ctx.lineTo(cx + 24, y + (isTop ? 6 : -6));
      // Crossbar
      ctx.moveTo(cx - 24, y);
      ctx.lineTo(cx + 24, y);
      ctx.stroke();
    };
    drawGoal(tryLineTop, true);
    drawGoal(tryLineBottom, false);

    // Tactical Strategy Arrows overlay on pitch
    if (selectedAttackStyle) {
      ctx.save();
      ctx.strokeStyle = 'rgba(251, 191, 36, 0.4)';
      ctx.lineWidth = 2.5;
      ctx.setLineDash([6, 4]);

      if (selectedAttackStyle.id === 'fw_power') {
        // FW pick and go forward crash arrows
        for (let i = 0; i < 3; i++) {
          const fx = width * (0.4 + i * 0.1);
          ctx.beginPath();
          ctx.moveTo(fx, height * 0.7);
          ctx.lineTo(fx, height * 0.48);
          ctx.stroke();
        }
      } else if (selectedAttackStyle.id === 'backs_wide') {
        // Wide ball passing arcs
        ctx.beginPath();
        ctx.moveTo(width * 0.42, height * 0.5);
        ctx.quadraticCurveTo(width * 0.58, height * 0.42, width * 0.82, height * 0.32);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(width * 0.42, height * 0.5);
        ctx.quadraticCurveTo(width * 0.3, height * 0.42, width * 0.16, height * 0.32);
        ctx.stroke();
      } else if (selectedAttackStyle.id === 'kick_chase') {
        // Long kick trajectory
        ctx.strokeStyle = 'rgba(56, 189, 248, 0.5)';
        ctx.beginPath();
        ctx.moveTo(width * 0.58, height * 0.44);
        ctx.quadraticCurveTo(width * 0.5, height * 0.28, width * 0.25, height * 0.15);
        ctx.stroke();
      }
      ctx.restore();
    }

    // Render 15 Position Tokens
    for (let i = 0; i < 15; i++) {
      const posData = POSITION_COORDS[i];
      const px = pad + (posData.x / 100) * (width - pad * 2);
      const py = pad + 24 + (posData.y / 100) * (tryLineBottom - tryLineTop);

      const playerId = tactics.starters[i];
      const player = players.find(p => p.id === playerId);
      const isSelected = selectedSlot === i;
      const isCaptain = tactics.captainId === playerId;
      const isKicker = tactics.kickerId === playerId;

      // Outer Selection Glow
      if (isSelected) {
        ctx.beginPath();
        ctx.arc(px, py, 21, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(251, 191, 36, 0.45)';
        ctx.fill();
        ctx.strokeStyle = '#fbbf24';
        ctx.lineWidth = 2.5;
        ctx.stroke();
      }

      // Player Token Circle
      ctx.beginPath();
      ctx.arc(px, py, 15, 0, Math.PI * 2);
      ctx.fillStyle = player ? primaryColor : '#334155';
      ctx.fill();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1.5;
      ctx.stroke();

      // Number on jersey
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 12px "Chakra Petch", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(`${i + 1}`, px, py);

      // Player Name / Role Tag below token
      ctx.textBaseline = 'top';
      const name = player ? player.name.split(' ')[0] : '未設定';
      ctx.fillStyle = '#f8fafc';
      ctx.font = 'bold 10px "Noto Sans JP", sans-serif';
      ctx.fillText(name, px, py + 16);

      // Pos Code & Overall pill
      const rating = player ? `${player.overall}` : '--';
      ctx.fillStyle = player ? '#0f172a' : '#1e293b';
      ctx.beginPath();
      ctx.roundRect(px - 18, py + 28, 36, 13, 3);
      ctx.fill();
      ctx.strokeStyle = '#64748b';
      ctx.lineWidth = 0.8;
      ctx.stroke();

      ctx.fillStyle = '#38bdf8';
      ctx.font = 'bold 8px "Chakra Petch", sans-serif';
      ctx.fillText(`OVR ${rating}`, px, py + 30);

      // Captain (C) / Kicker (K) Badges
      if (isCaptain) {
        ctx.beginPath();
        ctx.arc(px - 13, py - 11, 7, 0, Math.PI * 2);
        ctx.fillStyle = '#eab308';
        ctx.fill();
        ctx.fillStyle = '#000000';
        ctx.font = 'bold 8px sans-serif';
        ctx.textBaseline = 'middle';
        ctx.fillText('C', px - 13, py - 11);
      }
      if (isKicker) {
        ctx.beginPath();
        ctx.arc(px + 13, py - 11, 7, 0, Math.PI * 2);
        ctx.fillStyle = '#38bdf8';
        ctx.fill();
        ctx.fillStyle = '#000000';
        ctx.font = 'bold 8px sans-serif';
        ctx.textBaseline = 'middle';
        ctx.fillText('K', px + 13, py - 11);
      }
    }

    ctx.restore();
  }, [players, tactics, selectedAttackStyle, selectedSlot, primaryColor]);

  // Click on canvas to select slot
  const handleCanvasClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    const width = canvas.clientWidth;
    const height = canvas.clientHeight;
    const pad = 12;
    const tryLineTop = pad + 24;
    const tryLineBottom = height - pad - 24;

    for (let i = 0; i < 15; i++) {
      const posData = POSITION_COORDS[i];
      const px = pad + (posData.x / 100) * (width - pad * 2);
      const py = pad + 24 + (posData.y / 100) * (tryLineBottom - tryLineTop);

      if (Math.hypot(x - px, y - py) < 26) {
        onSelectSlot(i);
        return;
      }
    }
  };

  return (
    <div className="relative w-full h-[460px] rounded-2xl overflow-hidden border border-slate-700 bg-slate-950 shadow-xl">
      <canvas
        ref={canvasRef}
        onClick={handleCanvasClick}
        className="w-full h-full cursor-pointer block"
      />
      <div className="absolute top-2 left-2 bg-slate-900/85 backdrop-blur px-2.5 py-1 rounded text-xs text-slate-300 border border-slate-700 flex items-center gap-2 pointer-events-none">
        <span className="w-2 h-2 rounded-full bg-emerald-400" />
        スタメン配置 (クリックして選手変更・キャプテン/キッカー指名)
      </div>
      <div className="absolute bottom-2 right-2 bg-slate-900/85 backdrop-blur px-2 py-1 rounded text-[11px] text-slate-400 border border-slate-700 pointer-events-none flex gap-3">
        <span className="flex items-center gap-1"><span className="w-3 h-3 rounded-full bg-amber-400 text-black font-bold text-[9px] flex items-center justify-center">C</span>主将</span>
        <span className="flex items-center gap-1"><span className="w-3 h-3 rounded-full bg-sky-400 text-black font-bold text-[9px] flex items-center justify-center">K</span>キッカー</span>
      </div>
    </div>
  );
};
