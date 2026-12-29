import React, { useEffect, useRef } from 'react';
import { PlayerStats } from '../types';

interface PlayerRadarCanvasProps {
  stats: PlayerStats;
  color?: string;
  size?: number;
}

export const PlayerRadarCanvas: React.FC<PlayerRadarCanvasProps> = ({
  stats,
  color = '#f59e0b',
  size = 220
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = window.devicePixelRatio || 1;
    canvas.width = size * dpr;
    canvas.height = size * dpr;
    ctx.scale(dpr, dpr);

    ctx.clearRect(0, 0, size, size);

    const center = size / 2;
    const radius = size * 0.38;

    const axes = [
      { label: 'スピード', value: stats.speed },
      { label: 'パワー', value: stats.power },
      { label: 'スタミナ', value: stats.stamina },
      { label: 'タックル', value: stats.tackle },
      { label: 'ハンドリング', value: stats.handling },
      { label: 'キック', value: stats.kick },
      { label: 'ラグビーIQ', value: stats.rugbyIq },
    ];

    const count = axes.length;
    const angleStep = (Math.PI * 2) / count;

    // Draw background concentric web
    const levels = 5;
    for (let l = 1; l <= levels; l++) {
      const r = (radius / levels) * l;
      ctx.beginPath();
      for (let i = 0; i < count; i++) {
        const angle = i * angleStep - Math.PI / 2;
        const x = center + r * Math.cos(angle);
        const y = center + r * Math.sin(angle);
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.closePath();
      ctx.strokeStyle = l === levels ? 'rgba(148, 163, 184, 0.35)' : 'rgba(148, 163, 184, 0.15)';
      ctx.lineWidth = 1;
      ctx.stroke();
    }

    // Draw axis lines
    for (let i = 0; i < count; i++) {
      const angle = i * angleStep - Math.PI / 2;
      ctx.beginPath();
      ctx.moveTo(center, center);
      ctx.lineTo(center + radius * Math.cos(angle), center + radius * Math.sin(angle));
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.2)';
      ctx.stroke();

      // Axis labels
      const labelDist = radius + 18;
      const lx = center + labelDist * Math.cos(angle);
      const ly = center + labelDist * Math.sin(angle);

      ctx.fillStyle = '#94a3b8';
      ctx.font = '10px "Noto Sans JP", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(axes[i].label, lx, ly);

      // Stat value
      ctx.fillStyle = '#f8fafc';
      ctx.font = 'bold 9px "Chakra Petch", sans-serif';
      const valDist = radius + 28;
      const vx = center + valDist * Math.cos(angle);
      const vy = center + valDist * Math.sin(angle);
      ctx.fillText(`${axes[i].value}`, vx, vy);
    }

    // Draw stats polygon
    ctx.beginPath();
    for (let i = 0; i < count; i++) {
      const angle = i * angleStep - Math.PI / 2;
      const normalizedVal = Math.min(100, Math.max(0, axes[i].value)) / 100;
      const r = radius * normalizedVal;
      const x = center + r * Math.cos(angle);
      const y = center + r * Math.sin(angle);
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.closePath();

    // Fill with gradient
    ctx.fillStyle = 'rgba(245, 158, 11, 0.35)';
    ctx.fill();
    ctx.strokeStyle = color;
    ctx.lineWidth = 2.2;
    ctx.stroke();

    // Draw vertex dots
    for (let i = 0; i < count; i++) {
      const angle = i * angleStep - Math.PI / 2;
      const normalizedVal = Math.min(100, Math.max(0, axes[i].value)) / 100;
      const r = radius * normalizedVal;
      const x = center + r * Math.cos(angle);
      const y = center + r * Math.sin(angle);

      ctx.beginPath();
      ctx.arc(x, y, 3.5, 0, Math.PI * 2);
      ctx.fillStyle = '#ffffff';
      ctx.fill();
      ctx.strokeStyle = color;
      ctx.lineWidth = 1.5;
      ctx.stroke();
    }
  }, [stats, color, size]);

  return (
    <canvas
      ref={canvasRef}
      style={{ width: size, height: size }}
      className="max-w-full drop-shadow-md select-none"
    />
  );
};
