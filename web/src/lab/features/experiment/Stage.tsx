import { Suspense, lazy, useEffect, useMemo, useState } from 'react';
import { defaultParams } from '../../data/experiments';
import type { ExperimentDef, ParamDef } from '../../data/types';
import { fmt } from '../../engines/physics/uncertainty';
import { BuoyancySim } from '../../engines/simulation/buoyancy';
import { PullSim } from '../../engines/simulation/pull';
import { SpringSim } from '../../engines/simulation/spring';
import { TrackSim } from '../../engines/simulation/track';
import { PendulumSim } from '../../engines/simulation/pendulum';
import { LeverSim } from '../../engines/simulation/lever';
import { CircuitSim } from '../../engines/simulation/circuit';
import { LensSim } from '../../engines/simulation/lens';
import { RefractionSim } from '../../engines/simulation/refraction';
import { FIXED_DT, type Sample, type Simulation } from '../../engines/simulation/types';
import { useLab } from '../../lib/store';
import { webglAvailable } from '../../lib/webgl';

const SceneHost = lazy(() => import('../../three/SceneHost'));

const SIMS: Record<Exclude<ExperimentDef['scene'], 'x'>, () => Simulation> = {
  spring: () => new SpringSim(), surface: () => new PullSim(), archimedes: () => new BuoyancySim(), track: () => new TrackSim(),
  pendulum: () => new PendulumSim(), lever: () => new LeverSim(), circuit: () => new CircuitSim(), lens: () => new LensSim(), refraction: () => new RefractionSim(),
};
const createSim = (def: ExperimentDef): Simulation => def.make ? def.make() : SIMS[def.scene as keyof typeof SIMS]();

/** Симуляцияны тұрақты қадаммен жүргізіп, құрал көрсетулерін 10 Гц жиілікпен жариялайды. */
export function useSimulation(def: ExperimentDef) {
  const sim = useMemo(() => createSim(def), [def]);
  const [series, setSeries] = useState<Sample[]>([]);
  const [ready, setReady] = useState(false);
  useEffect(() => {
    const p = defaultParams(def);
    sim.reset(p);
    useLab.setState({ params: p, readings: sim.readings(p), paused: false });
    setReady(true);
    if (import.meta.env.DEV) (window as unknown as Record<string, unknown>).__sim = sim;
    let raf = 0;
    let last = performance.now();
    let acc = 0;
    let lastPub = 0;
    const loop = (now: number) => {
      raf = requestAnimationFrame(loop);
      const st = useLab.getState();
      const dt = Math.min(0.1, (now - last) / 1000); // баяу құрылғыда да нақты уақытқа жақын
      last = now;
      if (!st.paused) {
        acc += dt;
        let patch: Record<string, number | undefined> | undefined;
        while (acc >= FIXED_DT) {
          const r = sim.step(FIXED_DT, st.params);
          if (r) patch = r;
          acc -= FIXED_DT;
        }
        if (patch) for (const [k, v] of Object.entries(patch)) if (v !== undefined && Math.abs(v - st.params[k]) > 5e-4) st.setParam(k, v);
      }
      if (now - lastPub > 100) {
        lastPub = now;
        useLab.setState({ readings: sim.readings(useLab.getState().params) });
        if (sim.series) setSeries((prev) => (prev.length === sim.series!.length ? prev : sim.series!.slice()));
      }
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [def, sim]);
  return { sim, series, ready };
}

export function ParamControl({ p, disabled }: { p: ParamDef; disabled?: boolean }) {
  const value = useLab((s) => s.params[p.key] ?? p.def);
  const set = useLab((s) => s.setParam);
  if (p.options) {
    return (
      <div className="param">
        <span className="param-label">{p.label}</span>
        <div className="pills" role="radiogroup" aria-label={p.label}>
          {p.options.map((o) => (
            <button key={o.value} role="radio" aria-checked={value === o.value} className={value === o.value ? 'on' : ''} disabled={disabled} onClick={() => set(p.key, o.value)}>
              {o.label}
            </button>
          ))}
        </div>
      </div>
    );
  }
  const id = `param-${p.key}`;
  return (
    <div className="param">
      <label htmlFor={id} className="param-label">
        {p.label}
        <output>
          {fmt(value * (p.scale ?? 1), p.digits ?? 2)} {p.unit ?? ''}
        </output>
      </label>
      <input id={id} type="range" min={p.min} max={p.max} step={p.step} value={value} disabled={disabled} onChange={(e) => set(p.key, Number(e.target.value))} />
    </div>
  );
}

/** Қондырғының өзі: 3D көрініс, үстінде нұсқау мен құрал көрсетулері. */
export function Stage({ def, sim, ready }: { def: ExperimentDef; sim: Simulation; ready: boolean }) {
  const readings = useLab((s) => s.readings);
  const [use3d] = useState(webglAvailable);
  return (
    <div className="stage">
      {ready && use3d && (
        <Suspense fallback={<div className="stage-msg">Жүктелуде…</div>}>
          <SceneHost def={def} sim={sim} />
        </Suspense>
      )}
      {!use3d && <div className="stage-msg">Бұл құрылғыда 3D көрініс ашылмайды. Тәжірибені сырғытпалармен жүргізіп, көрсетулерді жаза беруге болады.</div>}
      <p className="stage-hint" role="status">{readings?.hint}</p>
      <dl className="stage-read">
        {readings?.display.map((d) => (
          <div key={d.label}><dt>{d.label}</dt><dd>{d.text}</dd></div>
        ))}
      </dl>
    </div>
  );
}
