import { groups, names, flags, labels, tools, type Mode } from '../config/scene';
import { Toy } from './Icons';
type Props = {
  mode: Mode;
  panel: Mode | null;
  mainTool: Mode;
  size: number;
  level: number;
  color: number;
  yaw: number;
  resize: (n: number) => void;
  setLevel: (n: number) => void;
  dye: (n: number) => void;
  turn: (n: number) => void;
  pick: (m: Mode) => void;
  openGroup: (m: Mode) => void;
  farm?: { mode?: 'rice' | 'supply'; pick: (m: 'rice' | 'supply') => void };
};
export function ToolTray({
  mode,
  panel,
  mainTool,
  size,
  level,
  color,
  yaw,
  resize,
  setLevel,
  dye,
  turn,
  pick,
  openGroup,
  farm,
}: Props) {
  return (
    <>
      {' '}
      {(panel === 'dig' || panel === 'castle' || panel === 'wall') && (
        <div className="tray pill">
          {groups[panel] && (
            <div className="row">
              {groups[panel]!.filter((t) => !farm || t !== 'spring').map((t) => (
                <button key={t} aria-pressed={!farm?.mode && mode === t} onClick={() => pick(t)}>
                  {names[t]}
                </button>
              ))}
            </div>
          )}
          {farm && panel === 'dig' && (
            <div className="row">
              {(['rice', 'supply'] as const).map((t) => (
                <button key={t} aria-pressed={farm.mode === t} onClick={() => farm.pick(t)}>
                  {t === 'rice' ? '稻作' : '引水'}
                </button>
              ))}
            </div>
          )}
          {panel === 'dig' && mode !== 'spring' && !farm?.mode && (
            <div className="row">
              {[0.72, 1, 1.45].map((v, i) => (
                <button
                  key={v}
                  aria-pressed={size === v}
                  onClick={() => {
                    resize(v);
                  }}
                >
                  {['小', '中', '大'][i]}
                </button>
              ))}
            </div>
          )}
          {(panel === 'wall' || mode === 'raise') && (
            <div className="row">
              {(mode === 'raise' ? ['土坡', '丘陵', '山峰'] : ['矮堤', '城墙', '高墙']).map(
                (v, i) => (
                  <button
                    key={i}
                    aria-pressed={level === i}
                    onClick={() => {
                      setLevel(i);
                    }}
                  >
                    {v}
                  </button>
                ),
              )}
            </div>
          )}
          {panel === 'castle' &&
            (mode === 'gate' || mode === 'bridge' ? (
              <div className="row">
                <button
                  onClick={() => {
                    const a = (yaw + Math.PI / 4) % Math.PI;
                    turn(a);
                  }}
                >
                  旋转 {Math.round((yaw * 180) / Math.PI)}°
                </button>
              </div>
            ) : (
              <div className="row">
                {flags.map((c, i) => (
                  <button
                    aria-pressed={color === i}
                    key={i}
                    title={['朱红旗', '海蓝旗', '金黄旗', '紫罗兰旗'][i]}
                    onClick={() => {
                      dye(i);
                    }}
                  >
                    <i style={{ background: '#' + c.toString(16).padStart(6, '0') }} />
                  </button>
                ))}
              </div>
            ))}
        </div>
      )}
      <nav className="pill">
        {tools.map((t, i) => (
          <button
            key={t}
            aria-pressed={mainTool === t}
            onClick={() => openGroup(t)}
            aria-label={labels[i]}
            title={labels[i] + ' (' + (i + 1) + ')'}
          >
            <Toy i={i} />
            <span>{labels[i]}</span>
          </button>
        ))}
      </nav>
    </>
  );
}
