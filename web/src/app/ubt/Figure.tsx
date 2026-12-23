import type { Figure, Geo, P } from './ubt';

/* Сұрақтың суреті: график немесе сызба (SVG, түсі — мәтін түсі) */
export const FigureView = ({ figure }: { figure: Figure }) => (figure.kind === 'plot' ? <Plot figure={figure} /> : <Geometry figure={figure} />);

// x = kπ/2 → «π/2», «π», «3π/2», «−π».
function piLabel(v: number): string {
  const k = Math.round(v / (Math.PI / 2));
  if (k === 0) return '0';
  const sign = k < 0 ? '−' : '';
  const a = Math.abs(k);
  if (a % 2 === 0) return `${sign}${a / 2 === 1 ? '' : a / 2}π`;
  return `${sign}${a === 1 ? '' : a}π/2`;
}

const fmt = (n: number) =>
  String(Math.round(n * 1000) / 1000)
    .replace('.', ',')
    .replace('-', '−');

function ticks(from: number, to: number, step: number): number[] {
  const out: number[] = [];
  for (let v = Math.ceil(from / step) * step; v <= to + 1e-9; v += step)
    out.push(Math.round(v * 1e6) / 1e6);
  return out;
}

function Plot({ figure }: { figure: Extract<Figure, { kind: 'plot' }> }) {
  const W = 340;
  const H = 260;
  const pad = { l: 36, r: 14, t: 14, b: 30 };
  const [x0, x1] = figure.x;
  const [y0, y1] = figure.y;
  const [sxStep, syStep] = figure.step ?? [1, 1];
  const sx = (x: number) => pad.l + ((x - x0) / (x1 - x0)) * (W - pad.l - pad.r);
  const sy = (y: number) => H - pad.b - ((y - y0) / (y1 - y0)) * (H - pad.t - pad.b);
  const xs = ticks(x0, x1, sxStep);
  const ys = ticks(y0, y1, syStep);
  // Көп белгі болса, әр екіншісін ғана жазамыз.
  const every = (n: number) => (n > 12 ? 2 : 1);
  const axisX = y0 <= 0 && y1 >= 0 ? sy(0) : sy(y0);
  const axisY = x0 <= 0 && x1 >= 0 ? sx(0) : sx(x0);
  const clip = `plot-${Math.abs(hashOf(figure.alt))}`;
  return (
    <figure className="ub-fig">
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={figure.alt} className="ub-fig__svg">
        <defs>
          <clipPath id={clip}>
            <rect x={pad.l} y={pad.t} width={W - pad.l - pad.r} height={H - pad.t - pad.b} />
          </clipPath>
        </defs>
        {xs.map((v) => (
          <line
            key={`gx${v}`}
            x1={sx(v)}
            x2={sx(v)}
            y1={pad.t}
            y2={H - pad.b}
            className="ub-grid"
          />
        ))}
        {ys.map((v) => (
          <line
            key={`gy${v}`}
            x1={pad.l}
            x2={W - pad.r}
            y1={sy(v)}
            y2={sy(v)}
            className="ub-grid"
          />
        ))}
        <line x1={pad.l} x2={W - pad.r} y1={axisX} y2={axisX} className="ub-axis" />
        <line x1={axisY} x2={axisY} y1={pad.t} y2={H - pad.b} className="ub-axis" />
        {xs.map((v, i) =>
          i % every(xs.length) === 0 ? (
            <text
              key={`tx${v}`}
              x={sx(v)}
              y={H - pad.b + 16}
              className="ub-tick"
              textAnchor="middle"
            >
              {figure.xPi ? piLabel(v) : fmt(v)}
            </text>
          ) : null,
        )}
        {ys.map((v, i) =>
          i % every(ys.length) === 0 ? (
            <text
              key={`ty${v}`}
              x={pad.l - 6}
              y={sy(v) + 4}
              className="ub-tick"
              textAnchor="end"
            >
              {fmt(v)}
            </text>
          ) : null,
        )}
        {figure.xLabel && (
          <text x={W - pad.r} y={axisX - 6} className="ub-al" textAnchor="end">
            {figure.xLabel}
          </text>
        )}
        {figure.yLabel && (
          <text x={axisY + 6} y={pad.t + 10} className="ub-al">
            {figure.yLabel}
          </text>
        )}
        <g clipPath={`url(#${clip})`}>
          {figure.series.map((s, i) => (
            <polyline
              key={i}
              points={s.points.map(([x, y]) => `${sx(x)},${sy(y)}`).join(' ')}
              className={s.dashed ? 'ub-dash' : 'ub-line'}
            />
          ))}
        </g>
        {figure.series.map((s, i) => {
          if (!s.label) return null;
          const last = s.points[s.points.length - 1];
          return (
            <text
              key={`l${i}`}
              x={Math.min(sx(last[0]), W - pad.r) - 4}
              y={sy(last[1]) - 6}
              className="ub-al"
              textAnchor="end"
            >
              {s.label}
            </text>
          );
        })}
        {(figure.marks ?? []).map((m, i) => (
          <g key={`m${i}`}>
            <circle cx={sx(m.p[0])} cy={sy(m.p[1])} r={3.5} className="ub-dot" />
            {m.label && (
              <text x={sx(m.p[0]) + 6} y={sy(m.p[1]) - 6} className="ub-al">
                {m.label}
              </text>
            )}
          </g>
        ))}
      </svg>
    </figure>
  );
}

function Geometry({ figure }: { figure: Extract<Figure, { kind: 'geometry' }> }) {
  const [minX, minY, maxX, maxY] = figure.view;
  const W = 340;
  const pad = 22;
  const k = (W - 2 * pad) / (maxX - minX);
  const H = Math.round((maxY - minY) * k + 2 * pad);
  const p = ([x, y]: P): P => [pad + (x - minX) * k, pad + (maxY - y) * k];
  return (
    <figure className="ub-fig">
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={figure.alt} className="ub-fig__svg">
        <defs>
          <marker
            id="fig-arrow"
            viewBox="0 0 10 10"
            refX="9"
            refY="5"
            markerWidth="7"
            markerHeight="7"
            orient="auto-start-reverse"
          >
            <path d="M0 0 L10 5 L0 10 z" fill="currentColor" />
          </marker>
        </defs>
        {figure.shapes.map((s, i) => (
          <Shape key={i} s={s} p={p} k={k} />
        ))}
      </svg>
    </figure>
  );
}

const OFFSET: Record<string, P> = {
  n: [0, -10],
  s: [0, 18],
  e: [10, 4],
  w: [-10, 4],
  ne: [8, -8],
  nw: [-8, -8],
  se: [8, 16],
  sw: [-8, 16],
};

function Shape({ s, p, k }: { s: Geo; p: (q: P) => P; k: number }) {
  switch (s.t) {
    case 'segment': {
      const [ax, ay] = p(s.a);
      const [bx, by] = p(s.b);
      return (
        <line
          x1={ax}
          y1={ay}
          x2={bx}
          y2={by}
          className={s.dashed ? 'ub-dash' : 'ub-line'}
          markerEnd={s.arrow ? 'url(#fig-arrow)' : undefined}
        />
      );
    }
    case 'polygon':
      return (
        <polygon
          points={s.points.map((q) => p(q).join(',')).join(' ')}
          className={[s.dashed ? 'ub-dash' : 'ub-line', s.fill ? 'ub-shade' : ''].join(
            ' ',
          )}
        />
      );
    case 'circle': {
      const [cx, cy] = p(s.c);
      return (
        <circle
          cx={cx}
          cy={cy}
          r={s.r * k}
          className={[s.dashed ? 'ub-dash' : 'ub-line', s.fill ? 'ub-shade' : ''].join(
            ' ',
          )}
        />
      );
    }
    case 'rect': {
      const [x, y] = p([s.p[0], s.p[1] + s.h]);
      return (
        <rect
          x={x}
          y={y}
          width={s.w * k}
          height={s.h * k}
          className={['ub-line', s.fill ? 'ub-shade' : ''].join(' ')}
        />
      );
    }
    case 'point': {
      const [x, y] = p(s.p);
      const [dx, dy] = OFFSET[s.pos ?? 'ne'];
      const anchor = s.pos?.includes('w')
        ? 'end'
        : s.pos === 'n' || s.pos === 's'
          ? 'middle'
          : 'start';
      return (
        <g>
          <circle cx={x} cy={y} r={3} className="ub-dot" />
          {s.label && (
            <text x={x + dx} y={y + dy} className="ub-pl" textAnchor={anchor}>
              {s.label}
            </text>
          )}
        </g>
      );
    }
    case 'label': {
      const [x, y] = p(s.p);
      return (
        <text
          x={x}
          y={y + 4}
          className="ub-pl"
          textAnchor="middle"
          style={s.size ? { fontSize: s.size } : undefined}
        >
          {s.text}
        </text>
      );
    }
    case 'angle': {
      const [ox, oy] = p(s.at);
      const a = p(s.from);
      const b = p(s.to);
      const r = 16;
      const ua = unit([a[0] - ox, a[1] - oy]);
      const ub = unit([b[0] - ox, b[1] - oy]);
      if (s.right) {
        const q1: P = [ox + ua[0] * 11, oy + ua[1] * 11];
        const q2: P = [q1[0] + ub[0] * 11, q1[1] + ub[1] * 11];
        const q3: P = [ox + ub[0] * 11, oy + ub[1] * 11];
        return (
          <polyline
            points={[q1, q2, q3].map((q) => q.join(',')).join(' ')}
            className="ub-line"
          />
        );
      }
      const start: P = [ox + ua[0] * r, oy + ua[1] * r];
      const end: P = [ox + ub[0] * r, oy + ub[1] * r];
      const cross = ua[0] * ub[1] - ua[1] * ub[0];
      const mid = unit([ua[0] + ub[0], ua[1] + ub[1]]);
      return (
        <g>
          <path
            d={`M${start.join(',')} A${r},${r} 0 0 ${cross > 0 ? 1 : 0} ${end.join(',')}`}
            className="ub-line"
          />
          {s.label && (
            <text
              x={ox + mid[0] * (r + 12)}
              y={oy + mid[1] * (r + 12) + 4}
              className="ub-pl"
              textAnchor="middle"
            >
              {s.label}
            </text>
          )}
        </g>
      );
    }
  }
}

function unit([x, y]: P): P {
  const l = Math.hypot(x, y) || 1;
  return [x / l, y / l];
}

function hashOf(s: string): number {
  let h = 0;
  for (const c of s) h = (h * 31 + c.charCodeAt(0)) | 0;
  return h;
}
