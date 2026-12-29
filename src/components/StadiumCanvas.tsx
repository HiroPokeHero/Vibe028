import React, { useEffect, useRef, useState } from 'react';
import { ClubState, FacilityDef } from '../types';

interface StadiumCanvasProps {
  club: ClubState;
  facilities: FacilityDef[];
  onSelectFacility: (facilityId: string) => void;
  selectedFacilityId?: string;
}

export const StadiumCanvas: React.FC<StadiumCanvasProps> = ({
  club,
  facilities,
  onSelectFacility,
  selectedFacilityId
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [hoveredFacility, setHoveredFacility] = useState<string | null>(null);
  const animFrameRef = useRef<number>(0);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let time = 0;

    const render = () => {
      time += 0.03;
      const width = canvas.clientWidth;
      const height = canvas.clientHeight;
      const dpr = window.devicePixelRatio || 1;

      if (canvas.width !== width * dpr || canvas.height !== height * dpr) {
        canvas.width = width * dpr;
        canvas.height = height * dpr;
      }

      ctx.save();
      ctx.scale(dpr, dpr);
      ctx.clearRect(0, 0, width, height);

      // Sky & ground background gradient
      const bgGrad = ctx.createLinearGradient(0, 0, 0, height);
      bgGrad.addColorStop(0, '#0f172a');
      bgGrad.addColorStop(0.4, '#1e293b');
      bgGrad.addColorStop(1, '#090d16');
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, width, height);

      // Campus ground turf & roads
      const groundGrad = ctx.createRadialGradient(width * 0.5, height * 0.6, 50, width * 0.5, height * 0.6, width * 0.7);
      groundGrad.addColorStop(0, '#143825');
      groundGrad.addColorStop(0.7, '#0d2417');
      groundGrad.addColorStop(1, '#09150e');
      ctx.fillStyle = groundGrad;
      ctx.fillRect(10, 10, width - 20, height - 20);

      // Pathway / roads between facilities
      ctx.strokeStyle = '#334155';
      ctx.lineWidth = 14;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.beginPath();
      ctx.moveTo(width * 0.15, height * 0.85);
      ctx.lineTo(width * 0.5, height * 0.58);
      ctx.lineTo(width * 0.85, height * 0.85);
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(width * 0.5, height * 0.58);
      ctx.lineTo(width * 0.5, height * 0.18);
      ctx.stroke();

      // Dashed road center line
      ctx.strokeStyle = '#64748b';
      ctx.lineWidth = 2;
      ctx.setLineDash([6, 6]);
      ctx.beginPath();
      ctx.moveTo(width * 0.15, height * 0.85);
      ctx.lineTo(width * 0.5, height * 0.58);
      ctx.lineTo(width * 0.85, height * 0.85);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(width * 0.5, height * 0.58);
      ctx.lineTo(width * 0.5, height * 0.18);
      ctx.stroke();
      ctx.setLineDash([]);

      const stadiumLvl = club.facilityLevels['stadium'] || 1;
      const trainingLvl = club.facilityLevels['training'] || 1;
      const gymLvl = club.facilityLevels['gym'] || 1;
      const medicalLvl = club.facilityLevels['medical'] || 1;
      const clubhouseLvl = club.facilityLevels['clubhouse'] || 1;
      const scoutingLvl = club.facilityLevels['scouting'] || 1;

      // 1. MAIN STADIUM (Center top / prominent)
      const stX = width * 0.5;
      const stY = height * 0.32;
      const stW = Math.min(width * 0.44, 280);
      const stH = stW * 0.58;

      // Draw Stadium Shadow
      ctx.fillStyle = 'rgba(0,0,0,0.5)';
      ctx.beginPath();
      ctx.ellipse(stX, stY + stH * 0.3, stW * 0.65, stH * 0.45, 0, 0, Math.PI * 2);
      ctx.fill();

      // Outer stands based on level
      const standsGrad = ctx.createLinearGradient(stX - stW * 0.5, stY - stH * 0.5, stX + stW * 0.5, stY + stH * 0.5);
      if (stadiumLvl >= 4) {
        standsGrad.addColorStop(0, '#1e293b');
        standsGrad.addColorStop(0.5, '#475569');
        standsGrad.addColorStop(1, '#0f172a');
      } else {
        standsGrad.addColorStop(0, '#475569');
        standsGrad.addColorStop(1, '#334155');
      }

      ctx.fillStyle = standsGrad;
      ctx.beginPath();
      ctx.ellipse(stX, stY, stW * 0.58, stH * 0.55, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = selectedFacilityId === 'stadium' || hoveredFacility === 'stadium' ? '#fbbf24' : '#64748b';
      ctx.lineWidth = selectedFacilityId === 'stadium' ? 3 : 1.5;
      ctx.stroke();

      // Inner pitch
      const pitchW = stW * 0.68;
      const pitchH = stH * 0.55;
      ctx.fillStyle = '#15803d';
      ctx.beginPath();
      ctx.roundRect(stX - pitchW / 2, stY - pitchH / 2, pitchW, pitchH, 6);
      ctx.fill();

      // Pitch mower stripes
      ctx.fillStyle = 'rgba(34, 197, 94, 0.15)';
      const stripeCount = 6;
      const stripeW = pitchW / stripeCount;
      for (let s = 0; s < stripeCount; s += 2) {
        ctx.fillRect(stX - pitchW / 2 + s * stripeW, stY - pitchH / 2, stripeW, pitchH);
      }

      // Pitch lines
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.7)';
      ctx.lineWidth = 1;
      ctx.strokeRect(stX - pitchW / 2, stY - pitchH / 2, pitchW, pitchH);
      // Halfway line
      ctx.beginPath();
      ctx.moveTo(stX, stY - pitchH / 2);
      ctx.lineTo(stX, stY + pitchH / 2);
      ctx.stroke();

      // Goal posts (H-shaped)
      const drawHPost = (x: number, y: number) => {
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.moveTo(x - 3, y - 6);
        ctx.lineTo(x - 3, y + 6);
        ctx.moveTo(x + 3, y - 6);
        ctx.lineTo(x + 3, y + 6);
        ctx.moveTo(x - 3, y);
        ctx.lineTo(x + 3, y);
        ctx.stroke();
      };
      drawHPost(stX - pitchW * 0.42, stY);
      drawHPost(stX + pitchW * 0.42, stY);

      // Stadium floodlight towers (Level 2+)
      if (stadiumLvl >= 2) {
        const towers = [
          { x: stX - stW * 0.55, y: stY - stH * 0.45 },
          { x: stX + stW * 0.55, y: stY - stH * 0.45 },
          { x: stX - stW * 0.55, y: stY + stH * 0.45 },
          { x: stX + stW * 0.55, y: stY + stH * 0.45 },
        ];
        towers.forEach(t => {
          ctx.strokeStyle = '#94a3b8';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(t.x, t.y);
          ctx.lineTo(t.x, t.y - 12);
          ctx.stroke();
          // Floodlight glow
          ctx.fillStyle = '#fef08a';
          ctx.beginPath();
          ctx.arc(t.x, t.y - 12, 3.5, 0, Math.PI * 2);
          ctx.fill();

          // Light beam cast onto pitch
          ctx.fillStyle = 'rgba(254, 240, 138, 0.08)';
          ctx.beginPath();
          ctx.moveTo(t.x, t.y - 12);
          ctx.lineTo(stX, stY);
          ctx.lineTo(t.x + (t.x < stX ? 25 : -25), stY);
          ctx.fill();
        });
      }

      // Stadium Name Banner & Level Badge
      ctx.fillStyle = '#f8fafc';
      ctx.font = 'bold 12px "Noto Sans JP", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(`🏉 ホームスタジアム [Lv.${stadiumLvl}]`, stX, stY - stH * 0.62);

      // Capacity label
      const cap = facilities.find(f => f.id === 'stadium')?.levels[stadiumLvl - 1]?.capacity || 3000;
      ctx.fillStyle = '#fbbf24';
      ctx.font = '10px "Chakra Petch", sans-serif';
      ctx.fillText(`収容定員: ${cap.toLocaleString()}席`, stX, stY + stH * 0.68);

      // Helper function to render other facilities as 3D stylized buildings/complexes
      const drawFacilityBox = (
        id: string,
        name: string,
        level: number,
        x: number,
        y: number,
        w: number,
        h: number,
        icon: string,
        themeColor: string
      ) => {
        const isHover = hoveredFacility === id;
        const isSel = selectedFacilityId === id;

        // Shadow
        ctx.fillStyle = 'rgba(0,0,0,0.4)';
        ctx.beginPath();
        ctx.roundRect(x - w / 2 + 3, y - h / 2 + 4, w, h, 8);
        ctx.fill();

        // Building Body
        const bGrad = ctx.createLinearGradient(x - w / 2, y - h / 2, x + w / 2, y + h / 2);
        bGrad.addColorStop(0, '#1e293b');
        bGrad.addColorStop(1, '#0f172a');
        ctx.fillStyle = bGrad;
        ctx.beginPath();
        ctx.roundRect(x - w / 2, y - h / 2, w, h, 8);
        ctx.fill();

        // Highlight border
        ctx.strokeStyle = isSel ? '#fbbf24' : isHover ? '#38bdf8' : themeColor;
        ctx.lineWidth = isSel ? 2.5 : 1.5;
        ctx.stroke();

        // Building roof accents based on level
        ctx.fillStyle = themeColor;
        ctx.fillRect(x - w / 2 + 6, y - h / 2 + 2, w - 12, 3);

        // Windows
        ctx.fillStyle = 'rgba(125, 211, 252, 0.4)';
        for (let row = 0; row < 2; row++) {
          for (let col = 0; col < 3; col++) {
            ctx.fillRect(x - w / 2 + 10 + col * ((w - 20) / 3), y - h / 2 + 10 + row * 10, (w - 20) / 4, 6);
          }
        }

        // Icon & Level
        ctx.fillStyle = '#ffffff';
        ctx.font = '14px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(icon, x, y + 8);

        ctx.font = 'bold 10px "Noto Sans JP", sans-serif';
        ctx.fillStyle = '#f1f5f9';
        ctx.fillText(name, x, y + 24);

        // Level Pill
        ctx.fillStyle = isSel ? '#fbbf24' : '#3b82f6';
        ctx.beginPath();
        ctx.roundRect(x - 20, y + 30, 40, 14, 7);
        ctx.fill();
        ctx.fillStyle = isSel ? '#000000' : '#ffffff';
        ctx.font = 'bold 9px sans-serif';
        ctx.fillText(`Lv.${level}`, x, y + 40);
      };

      // 2. TRAINING GROUND (Bottom Left)
      drawFacilityBox(
        'training',
        '練習グラウンド',
        trainingLvl,
        width * 0.2,
        height * 0.65,
        Math.min(width * 0.28, 140),
        76,
        '🏃‍♂️',
        '#10b981'
      );

      // 3. GYM & CONDITIONING (Bottom Right)
      drawFacilityBox(
        'gym',
        'ジム＆筋力トレ',
        gymLvl,
        width * 0.8,
        height * 0.65,
        Math.min(width * 0.28, 140),
        76,
        '🏋️',
        '#f97316'
      );

      // 4. MEDICAL CLINIC (Bottom Center-Left)
      drawFacilityBox(
        'medical',
        'メディカル棟',
        medicalLvl,
        width * 0.35,
        height * 0.86,
        Math.min(width * 0.25, 125),
        70,
        '🏥',
        '#ef4444'
      );

      // 5. CLUBHOUSE & SHOP (Bottom Center-Right)
      drawFacilityBox(
        'clubhouse',
        'クラブハウス',
        clubhouseLvl,
        width * 0.65,
        height * 0.86,
        Math.min(width * 0.25, 125),
        70,
        '🏛️',
        '#8b5cf6'
      );

      // 6. SCOUTING HQ (Top Right)
      drawFacilityBox(
        'scouting',
        'スカウト本部',
        scoutingLvl,
        width * 0.85,
        height * 0.22,
        Math.min(width * 0.22, 115),
        65,
        '📡',
        '#06b6d4'
      );

      // Animated Flag on top of stadium
      const flagX = stX;
      const flagY = stY - stH * 0.72;
      ctx.strokeStyle = '#cbd5e1';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(flagX, flagY + 16);
      ctx.lineTo(flagX, flagY);
      ctx.stroke();

      const wave = Math.sin(time * 3) * 3;
      ctx.fillStyle = club.primaryColor || '#dc2626';
      ctx.beginPath();
      ctx.moveTo(flagX, flagY);
      ctx.quadraticCurveTo(flagX + 10, flagY - 3 + wave, flagX + 22, flagY + wave);
      ctx.lineTo(flagX + 22, flagY + 10 + wave);
      ctx.quadraticCurveTo(flagX + 10, flagY + 7 + wave, flagX, flagY + 10);
      ctx.closePath();
      ctx.fill();

      // Tiny fans animated along the path
      for (let i = 0; i < 6; i++) {
        const offset = ((time * 0.15 + i * 0.2) % 1);
        const fanX = width * 0.15 + (width * 0.5 - width * 0.15) * offset;
        const fanY = height * 0.85 + (height * 0.58 - height * 0.85) * offset;
        ctx.fillStyle = i % 2 === 0 ? '#f59e0b' : '#38bdf8';
        ctx.beginPath();
        ctx.arc(fanX + (i % 2 === 0 ? 5 : -5), fanY, 2.5, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.restore();
      animFrameRef.current = requestAnimationFrame(render);
    };

    render();

    return () => {
      cancelAnimationFrame(animFrameRef.current);
    };
  }, [club, facilities, hoveredFacility, selectedFacilityId]);

  // Click detection for canvas buildings
  const handleCanvasClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    const w = canvas.clientWidth;
    const h = canvas.clientHeight;

    // Check Stadium
    if (Math.hypot(x - w * 0.5, y - h * 0.32) < 90) {
      onSelectFacility('stadium');
      return;
    }
    // Check Training
    if (Math.abs(x - w * 0.2) < 60 && Math.abs(y - h * 0.65) < 40) {
      onSelectFacility('training');
      return;
    }
    // Check Gym
    if (Math.abs(x - w * 0.8) < 60 && Math.abs(y - h * 0.65) < 40) {
      onSelectFacility('gym');
      return;
    }
    // Check Medical
    if (Math.abs(x - w * 0.35) < 55 && Math.abs(y - h * 0.86) < 35) {
      onSelectFacility('medical');
      return;
    }
    // Check Clubhouse
    if (Math.abs(x - w * 0.65) < 55 && Math.abs(y - h * 0.86) < 35) {
      onSelectFacility('clubhouse');
      return;
    }
    // Check Scouting
    if (Math.abs(x - w * 0.85) < 50 && Math.abs(y - h * 0.22) < 35) {
      onSelectFacility('scouting');
      return;
    }
  };

  const handleMouseMove = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    const w = canvas.clientWidth;
    const h = canvas.clientHeight;

    if (Math.hypot(x - w * 0.5, y - h * 0.32) < 90) {
      setHoveredFacility('stadium');
    } else if (Math.abs(x - w * 0.2) < 60 && Math.abs(y - h * 0.65) < 40) {
      setHoveredFacility('training');
    } else if (Math.abs(x - w * 0.8) < 60 && Math.abs(y - h * 0.65) < 40) {
      setHoveredFacility('gym');
    } else if (Math.abs(x - w * 0.35) < 55 && Math.abs(y - h * 0.86) < 35) {
      setHoveredFacility('medical');
    } else if (Math.abs(x - w * 0.65) < 55 && Math.abs(y - h * 0.86) < 35) {
      setHoveredFacility('clubhouse');
    } else if (Math.abs(x - w * 0.85) < 50 && Math.abs(y - h * 0.22) < 35) {
      setHoveredFacility('scouting');
    } else {
      setHoveredFacility(null);
    }
  };

  return (
    <div className="relative w-full h-80 sm:h-96 rounded-2xl overflow-hidden border border-slate-800 bg-slate-950 shadow-inner">
      <canvas
        ref={canvasRef}
        onClick={handleCanvasClick}
        onMouseMove={handleMouseMove}
        onMouseLeave={() => setHoveredFacility(null)}
        className="w-full h-full cursor-pointer block"
      />
      <div className="absolute top-3 left-3 bg-slate-900/80 backdrop-blur px-3 py-1.5 rounded-lg border border-slate-700/60 text-xs text-slate-300 pointer-events-none flex items-center gap-2">
        <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
        クラブ施設キャンパス (施設をクリックして拡張)
      </div>
      {hoveredFacility && (
        <div className="absolute bottom-3 right-3 bg-amber-500 text-slate-950 font-bold px-3 py-1 rounded-md text-xs shadow-lg pointer-events-none">
          クリックして {facilities.find(f => f.id === hoveredFacility)?.name} を強化
        </div>
      )}
    </div>
  );
};
