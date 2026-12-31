import React, { useEffect, useRef } from 'react';
import { CosmosSnapshotPresetMeta, GravityScenarioId } from '../engine/gravitySandbox';

const snapshotDataUrlCache = new Map<string, string>();

function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace('#', '');
  if (clean.length !== 6) return [180, 200, 220];
  return [
    parseInt(clean.slice(0, 2), 16),
    parseInt(clean.slice(2, 4), 16),
    parseInt(clean.slice(4, 6), 16),
  ];
}

function renderProceduralSnapshotDataUrl(preset: CosmosSnapshotPresetMeta): string {
  const cached = snapshotDataUrlCache.get(preset.id);
  if (cached) return cached;

  const size = 96;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) return '';

  const cx = size * 0.5;
  const cy = size * 0.5;
  const [r1, g1, b1] = hexToRgb(preset.colorHex);
  const [r2, g2, b2] = hexToRgb(preset.secondaryHex);

  const bgGrad = ctx.createRadialGradient(cx, cy, 4, cx, cy, size * 0.54);
  bgGrad.addColorStop(0, '#101828');
  bgGrad.addColorStop(1, '#06080f');
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, size, size);

  let seed = preset.id.split('').reduce((a, ch) => a * 31 + ch.charCodeAt(0), 17) >>> 0;
  const rnd = () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  for (let i = 0; i < 12; i++) {
    const sx = rnd() * size;
    const sy = rnd() * size;
    const sa = 0.25 + rnd() * 0.55;
    ctx.fillStyle = `rgba(226, 232, 240, ${sa.toFixed(2)})`;
    ctx.fillRect(sx, sy, 1.3, 1.3);
  }

  const style = preset.visualStyle;

  if (style === 'black_hole') {
    ctx.save();
    const lens = ctx.createRadialGradient(cx, cy, 14, cx, cy, 32);
    lens.addColorStop(0, 'rgba(255, 224, 150, 0.92)');
    lens.addColorStop(0.35, 'rgba(245, 158, 11, 0.65)');
    lens.addColorStop(0.7, 'rgba(139, 92, 246, 0.22)');
    lens.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = lens;
    ctx.beginPath();
    ctx.arc(cx, cy, 32, 0, Math.PI * 2);
    ctx.fill();

    ctx.translate(cx, cy);
    ctx.rotate(-0.24);
    ctx.strokeStyle = 'rgba(251, 191, 36, 0.85)';
    ctx.lineWidth = 4.5;
    ctx.beginPath();
    ctx.ellipse(0, 0, 38, 9.5, 0, Math.PI, Math.PI * 2);
    ctx.stroke();

    ctx.fillStyle = '#020308';
    ctx.beginPath();
    ctx.arc(0, 0, 17, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(254, 243, 199, 0.9)';
    ctx.lineWidth = 1.6;
    ctx.stroke();

    const diskGrad = ctx.createLinearGradient(-40, 0, 40, 0);
    diskGrad.addColorStop(0, 'rgba(234, 88, 12, 0.25)');
    diskGrad.addColorStop(0.28, 'rgba(254, 240, 138, 0.95)');
    diskGrad.addColorStop(0.5, 'rgba(255, 255, 255, 0.98)');
    diskGrad.addColorStop(0.72, 'rgba(251, 146, 60, 0.9)');
    diskGrad.addColorStop(1, 'rgba(139, 92, 246, 0.2)');
    ctx.strokeStyle = diskGrad;
    ctx.lineWidth = 5.2;
    ctx.beginPath();
    ctx.ellipse(0, 0, 39, 9.5, 0, 0, Math.PI);
    ctx.stroke();
    ctx.restore();
  } else if (style === 'white_hole') {
    const glow = ctx.createRadialGradient(cx, cy, 2, cx, cy, 38);
    glow.addColorStop(0, 'rgba(255,255,255,1)');
    glow.addColorStop(0.32, `rgba(${r1},${g1},${b1},0.92)`);
    glow.addColorStop(0.62, `rgba(${r1},${g1},${b1},0.28)`);
    glow.addColorStop(1, 'rgba(6,182,212,0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(cx, cy, 38, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = 'rgba(224,242,254,0.8)';
    ctx.lineWidth = 1.8;
    ctx.setLineDash([4, 3]);
    ctx.beginPath();
    ctx.arc(cx, cy, 24, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
  } else if (style === 'neutron') {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(0.45);
    const jet = ctx.createLinearGradient(0, -44, 0, 44);
    jet.addColorStop(0, 'rgba(56,189,248,0)');
    jet.addColorStop(0.32, 'rgba(165,243,252,0.85)');
    jet.addColorStop(0.5, 'rgba(255,255,255,1)');
    jet.addColorStop(0.68, 'rgba(165,243,252,0.85)');
    jet.addColorStop(1, 'rgba(56,189,248,0)');
    ctx.strokeStyle = jet;
    ctx.lineWidth = 4.2;
    ctx.beginPath();
    ctx.moveTo(0, -42);
    ctx.lineTo(0, 42);
    ctx.stroke();
    const core = ctx.createRadialGradient(0, 0, 2, 0, 0, 18);
    core.addColorStop(0, '#ffffff');
    core.addColorStop(0.45, `rgba(${r1},${g1},${b1},0.92)`);
    core.addColorStop(1, 'rgba(6,182,212,0)');
    ctx.fillStyle = core;
    ctx.beginPath();
    ctx.arc(0, 0, 18, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  } else if (style === 'star' || style === 'white_dwarf') {
    const corona = ctx.createRadialGradient(cx, cy, 10, cx, cy, 42);
    corona.addColorStop(0, '#ffffff');
    corona.addColorStop(0.35, `rgba(${r1},${g1},${b1},0.95)`);
    corona.addColorStop(0.65, `rgba(${r2},${g2},${b2},0.38)`);
    corona.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = corona;
    ctx.beginPath();
    ctx.arc(cx, cy, 42, 0, Math.PI * 2);
    ctx.fill();
  } else if (style === 'comet') {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(-0.45);
    const tail = ctx.createLinearGradient(-42, 0, 16, 0);
    tail.addColorStop(0, 'rgba(56,189,248,0)');
    tail.addColorStop(0.65, 'rgba(125,211,252,0.52)');
    tail.addColorStop(1, 'rgba(224,242,254,0.95)');
    ctx.fillStyle = tail;
    ctx.beginPath();
    ctx.moveTo(14, -7);
    ctx.lineTo(-42, -16);
    ctx.lineTo(-42, 16);
    ctx.lineTo(14, 7);
    ctx.closePath();
    ctx.fill();
    const coma = ctx.createRadialGradient(14, 0, 2, 14, 0, 13);
    coma.addColorStop(0, '#ffffff');
    coma.addColorStop(0.55, `rgba(${r1},${g1},${b1},0.92)`);
    coma.addColorStop(1, 'rgba(56,189,248,0)');
    ctx.fillStyle = coma;
    ctx.beginPath();
    ctx.arc(14, 0, 13, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  } else if (style === 'asteroid') {
    ctx.save();
    ctx.translate(cx, cy);
    const rock = ctx.createRadialGradient(-6, -6, 3, 0, 0, 22);
    rock.addColorStop(0, `rgb(${r2},${g2},${b2})`);
    rock.addColorStop(0.65, `rgb(${r1},${g1},${b1})`);
    rock.addColorStop(1, '#1c1917');
    ctx.fillStyle = rock;
    ctx.beginPath();
    ctx.moveTo(-18, -8);
    ctx.lineTo(-6, -20);
    ctx.lineTo(12, -16);
    ctx.lineTo(22, -2);
    ctx.lineTo(15, 16);
    ctx.lineTo(-4, 21);
    ctx.lineTo(-20, 10);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = 'rgba(0,0,0,0.32)';
    ctx.beginPath();
    ctx.arc(-4, -3, 4.2, 0, Math.PI * 2);
    ctx.arc(8, 6, 3.1, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  } else {
    const rad = style === 'ringed_giant' || style === 'ice_giant' ? 20 : 25;
    if (style === 'ringed_giant' || style === 'ice_giant') {
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(-0.28);
      ctx.strokeStyle = `rgba(${r2},${g2},${b2},0.55)`;
      ctx.lineWidth = 4.5;
      ctx.beginPath();
      ctx.ellipse(0, 0, 38, 10, 0, Math.PI, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, rad, 0, Math.PI * 2);
    ctx.clip();

    const sphere = ctx.createRadialGradient(cx - rad * 0.35, cy - rad * 0.35, rad * 0.12, cx, cy, rad * 1.1);
    sphere.addColorStop(0, `rgb(${Math.min(255, r2 + 25)},${Math.min(255, g2 + 25)},${Math.min(255, b2 + 25)})`);
    sphere.addColorStop(0.55, `rgb(${r1},${g1},${b1})`);
    sphere.addColorStop(1, '#090d16');
    ctx.fillStyle = sphere;
    ctx.fillRect(cx - rad, cy - rad, rad * 2, rad * 2);

    if (style === 'gas_giant' || style === 'ringed_giant') {
      for (let i = -3; i <= 3; i++) {
        ctx.fillStyle = i % 2 === 0 ? `rgba(${r2},${g2},${b2},0.28)` : 'rgba(15,23,42,0.22)';
        ctx.fillRect(cx - rad, cy + i * 6.5 - 2, rad * 2, 4);
      }
    } else if (style === 'lava') {
      ctx.strokeStyle = 'rgba(250,204,21,0.78)';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(cx - 14, cy - 8);
      ctx.lineTo(cx - 2, cy + 2);
      ctx.lineTo(cx + 12, cy - 4);
      ctx.moveTo(cx - 4, cy + 12);
      ctx.lineTo(cx + 8, cy + 6);
      ctx.stroke();
    } else if (style === 'ocean') {
      ctx.fillStyle = 'rgba(224,242,254,0.34)';
      ctx.beginPath();
      ctx.ellipse(cx - 6, cy - 7, 13, 4.5, -0.2, 0, Math.PI * 2);
      ctx.ellipse(cx + 7, cy + 8, 11, 3.5, 0.25, 0, Math.PI * 2);
      ctx.fill();
    } else if (style === 'rocky' || style === 'dwarf' || style === 'moon') {
      ctx.fillStyle = 'rgba(0,0,0,0.25)';
      for (let i = 0; i < 4; i++) {
        ctx.beginPath();
        ctx.arc(cx + (rnd() - 0.5) * rad * 1.1, cy + (rnd() - 0.5) * rad * 1.1, 2.5 + rnd() * 3.5, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();

    if (style === 'ringed_giant' || style === 'ice_giant') {
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(-0.28);
      ctx.strokeStyle = `rgba(${r2},${g2},${b2},0.85)`;
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.ellipse(0, 0, 38, 10, 0, 0, Math.PI);
      ctx.stroke();
      ctx.restore();
    }
  }

  const url = canvas.toDataURL('image/png');
  snapshotDataUrlCache.set(preset.id, url);
  return url;
}

export interface CelestialSnapshotCardProps {
  preset: CosmosSnapshotPresetMeta;
  active?: boolean;
  onDragStartSnapshot: (preset: CosmosSnapshotPresetMeta, clientX: number, clientY: number) => void;
  onSelectSnapshot?: (preset: CosmosSnapshotPresetMeta) => void;
}

export const CelestialSnapshotCard: React.FC<CelestialSnapshotCardProps> = ({
  preset,
  active = false,
  onDragStartSnapshot,
  onSelectSnapshot,
}) => {
  const imgRef = useRef<HTMLImageElement | null>(null);

  useEffect(() => {
    if (imgRef.current && !imgRef.current.src) {
      imgRef.current.src = renderProceduralSnapshotDataUrl(preset);
    }
  }, [preset]);

  const src =
    typeof document !== 'undefined' ? renderProceduralSnapshotDataUrl(preset) : undefined;

  return (
    <button
      type="button"
      tabIndex={-1}
      data-testid={`cosmos-snapshot-${preset.id}`}
      data-radial-ignore="true"
      data-no-context-menu="true"
      data-active={active || undefined}
      title={`${preset.label} · 拖入视口放置，滚轮调大小，拉箭定速`}
      onPointerDown={(e) => {
        if (e.button !== 0) return;
        e.preventDefault();
        onDragStartSnapshot(preset, e.clientX, e.clientY);
      }}
      onClick={() => onSelectSnapshot?.(preset)}
      className={`group relative flex flex-col items-center p-1 border transition-colors cursor-grab active:cursor-grabbing select-none overflow-hidden ${
        active
          ? 'border-[#06B6D4] bg-cyan-950/35 text-white'
          : 'border-[#1E293B] bg-[#0B0E17] hover:border-[#06B6D4]/80 text-slate-200'
      }`}
    >
      <div className="relative w-full aspect-square bg-[#06080f] overflow-hidden border border-[#1E293B]/60">
        {src ? (
          <img
            ref={imgRef}
            src={src}
            alt={preset.label}
            draggable={false}
            className="w-full h-full object-cover pointer-events-none transition-transform duration-150 group-hover:scale-105"
          />
        ) : (
          <div className="w-full h-full" />
        )}
        <span
          className="absolute top-0.5 right-0.5 px-1 text-[8px] font-mono tabular-nums font-semibold leading-tight bg-[#07090E]/85 border border-[#1E293B]"
          style={{ color: preset.secondaryHex }}
        >
          {preset.badgeText}
        </span>
      </div>
      <span className="mt-0.5 text-[9.5px] leading-tight truncate w-full text-center font-medium">
        {preset.shortLabel}
      </span>
    </button>
  );
};

export interface GalaxyPresetMeta {
  id: GravityScenarioId;
  label: string;
  shortDesc: string;
  accentHex: string;
}

export const GALAXY_SCENARIO_PRESETS: ReadonlyArray<GalaxyPresetMeta> = [
  { id: 'solar_system', label: '经典恒星系', shortDesc: 'G2V·小行星带·彗星', accentHex: '#fde047' },
  { id: 'binary_stars', label: '双星共振系', shortDesc: '双恒星·环星盘', accentHex: '#fb923c' },
  { id: 'ringed_giant_showcase', label: '带环巨星群', shortDesc: '黄金冰环·多卫', accentHex: '#22d3ee' },
  { id: 'protoplanetary_disk', label: '原行星星云盘', shortDesc: '涡旋尘盘·胚胎', accentHex: '#38bdf8' },
  { id: 'black_hole_accretion', label: '黑洞吸积系统', shortDesc: '吸积盘·脉冲星', accentHex: '#f59e0b' },
  { id: 'roche_ring', label: '洛希碎裂环', shortDesc: '潮汐解体碎屑', accentHex: '#7dd3fc' },
  { id: 'planetary_collision', label: '原行星碰撞', shortDesc: '忒伊亚撞击场', accentHex: '#f43f5e' },
  { id: 'l4_trojan', label: '特洛伊平衡', shortDesc: 'L4/L5 共轨', accentHex: '#10b981' },
];
