import { Toy } from '../app/Icons';
import { type Build, buildTools } from './town';
const labels = ['民居', '铺路', '磨坊', '集市', '树丛', '拆除', '视角'];
export const townTips = {
  house: '拖动建一排民居 · 再点同一栋加层',
  road: '拖动铺路 · 把房子和磨坊接到桥头',
  mill: '接通磨坊，村民会自动收稻、插秧',
  market: '集市通路后，每收 3 捆稻谷可多住 2 人',
  grove: '沿着村道种一片小树林',
  remove: '拖动拆除 · 断路的房屋会空置',
  view: '拖动旋转 · 双指平移缩放',
};
function Glyph({ i }: { i: number }) {
  if (i >= 4) return <Toy i={i - 1} />;
  return (
    <svg viewBox="0 0 48 44" strokeLinejoin="round" strokeLinecap="round">
      {i === 1 ? (
        <g transform="rotate(33 24 22)">
          {[1, 15, 29].map((y) => (
            <path
              key={y}
              d={'M11 ' + y + 'h26l3 11H8Z'}
              fill="#dfae67"
              stroke="#b9783b"
              strokeWidth="2"
            />
          ))}
        </g>
      ) : i === 3 ? (
        <g>
          <path fill="#a65b31" d="M8 14h32v26H8z" />
          <path fill="#543925" d="M12 18h24v12H12z" />
          <path fill="#ffd675" d="M5 29h38v7H5z" />
          {[0, 1, 2, 3, 4].map((n) => (
            <path
              key={n}
              d={'M' + (9 + n * 6) + ' 5h6L' + (12 + n * 8) + ' 17q-3 9-8 0Z'}
              fill={n % 2 ? '#ffefc5' : '#e9523e'}
            />
          ))}
        </g>
      ) : (
        <g>
          <path fill="#b2693b" d="M9 15h30v26H9z" />
          <path fill="#ffe09e" d="M10 20h28v18H10z" />
          <path fill={i === 0 ? '#ea6837' : '#447d81'} d="M10 8L24 3l14 5 7 13H3z" />
          <path fill="#8c4c29" d="M20 28h8v13h-8zM12 24h5v6h-5zM31 24h5v6h-5z" />
          {i === 2 &&
            [0, 1, 2, 3].map((n) => (
              <path
                key={n}
                d="M23 20L19 3h7v17z"
                fill="#fff3cd"
                stroke="#865639"
                strokeWidth="1.5"
                transform={'rotate(' + (30 + n * 90) + ' 24 20)'}
              />
            ))}
        </g>
      )}
    </svg>
  );
}
export function VillageTray({
  mode,
  choose,
  grow,
}: {
  mode: Build;
  choose: (m: Build) => void;
  grow: () => void;
}) {
  return (
    <nav className="pill hamlet">
      <button title="一键扩村" onClick={grow}>
        <svg viewBox="0 0 48 44">
          <path fill="#e87b2f" d="M7 36L32 9l6 6-25 27z" />
          <path
            fill="#fbb523"
            d="M15 0l3 9 9 3-9 3-3 9-3-9-9-3 9-3zM38 20l2 6 7 2-7 2-2 7-2-7-6-2 6-2zM36 1l2 4 5 1-5 2-2 5-1-5-5-2 5-1Z"
          />
        </svg>
        <span>一键扩村</span>
      </button>
      {buildTools.map((t, i) => (
        <button key={t} aria-pressed={mode === t} onClick={() => choose(t)}>
          <Glyph i={i} />
          <span>{labels[i]}</span>
        </button>
      ))}
    </nav>
  );
}
