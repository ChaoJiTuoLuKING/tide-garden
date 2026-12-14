import { useEffect, useMemo, useState } from 'react';
import { useScene } from '../runtime/useScene';
import { Icon, type paths } from '../app/Icons';
import { createTerrace, type Stats, type Control } from './createTerrace';
import { groups, tools, type Mode } from '../config/scene';
import { ToolTray } from '../app/ToolTray';
import { VillageTray, townTips } from './VillageTray';
import { type Build, buildTools } from './town';
import type { Tool } from './earth';

const hints: Record<Tool, string> = {
  spring: '泉眼',
  dig: '从山顶往下拖 · 穿过田埂挖出瀑布',
  pond: '按住拖动挖深塘 · 蓄水后会有小鸭和荷花',
  raise: '拖动堆山，改变水的去向',
  smooth: '拖动整平田面，修复田埂',
  wall: '横穿水道画堤 · 用河道工具挖穿堤坝',
  tree: '沿田埂种树',
  erase: '抹掉建筑和笔迹，恢复原地形',
  view: '拖动旋转 · 双指平移缩放',
  gate: '点田面放水闸 · 再点一次开关',
  bridge: '跨河架桥 · 桥下可以通水',
  rice: '点浅水田插秧 · 点金色稻田收割',
  supply: '点一块田，从山渠自动挖通水路',
  tower: '点击放置圆塔',
  keep: '点击放置方塔',
  flag: '点击插旗',
  castle: '点击建造整座沙堡',
};
export function TerraceApp({ switchTo }: { switchTo: (k: number) => void }) {
  const ctrl = useMemo<Control>(
    () => ({
      mode: 'dig',
      village: true,
      build: 'house',
      audio: false,
      quest: false,
      size: 1,
      level: 1,
      color: 0,
      yaw: 0,
      quiet: false,
      rain: false,
      command: () => {},
    }),
    [],
  );
  const [info, set] = useState<Stats>({
      people: 0,
      served: 0,
      count: 0,
      replay: false,
      harvest: 0,
      hint: '',
      undo: false,
    }),
    [current, setMode] = useState<Tool>('dig'),
    [panel, panelSet] = useState<Mode | null>(null),
    [size, resize] = useState(1),
    [level, setLevel] = useState(1),
    [color, dye] = useState(0),
    [yaw, turn] = useState(0),
    [quest, setQuest] = useState(false),
    [audio, sound] = useState(false),
    [sheet, show] = useState(''),
    [hidden, hide] = useState(false),
    [rain, weather] = useState(false);
  const [village, setVillage] = useState(true),
    [building, setBuilding] = useState<Build>('house');
  function locate(t: boolean) {
    ctrl.village = t;
    setVillage(t);
    panelSet(null);
    ctrl.command('travel');
  }
  function choose(b: Build) {
    ctrl.command('mode');
    ctrl.build = b;
    setBuilding(b);
  }
  const farmMode = current === 'rice' || current === 'supply' ? current : undefined;
  const mode: Mode = current === 'rice' || current === 'supply' ? 'dig' : current;
  const mainTool = tools.find((t) => groups[t]?.includes(mode)) ?? mode;
  function pick(t: Tool) {
    ctrl.command('mode');
    ctrl.mode = t;
    ctrl.size = t === 'supply' || t === 'rice' ? 1 : groups.dig!.includes(t) ? size : 1;
    setMode(t);
  }
  function openGroup(t: Mode) {
    panelSet(panel === t ? null : t);
    if (mainTool !== t || !groups[t]) pick(groups[t]?.[0] ?? t);
  }
  const factory = useMemo(
    () =>
      (...args: Parameters<Parameters<typeof useScene>[0]>) =>
        createTerrace(...args, ctrl, set),
    [ctrl],
  );
  const { canvasRef, ready, error, label } = useScene(factory);
  function quiet(value: boolean) {
    ctrl.quiet = value;
    hide(value);
  }
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        show('');
        panelSet(null);
        if (info.replay) ctrl.command('play');
        quiet(false);
      }
      if (sheet || hidden || info.replay) return;
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        ctrl.command('undo');
      } else if (village) {
        if (buildTools[+e.key - 1]) choose(buildTools[+e.key - 1]);
      } else if (tools[+e.key - 1]) {
        panelSet(null);
        const t = tools[+e.key - 1];
        pick(groups[t]?.[0] ?? t);
      }
    };
    window.addEventListener('keydown', key);
    return () => window.removeEventListener('keydown', key);
  }, [ctrl, sheet, hidden, info.replay, size, village]);
  function button(name: keyof typeof paths, desc: string, fn: () => void, disabled = false) {
    return (
      <button title={desc} aria-label={desc} onClick={fn} disabled={disabled}>
        <Icon name={name} />
      </button>
    );
  }
  return (
    <main className={hidden ? 'quiet' : ''}>
      <canvas
        ref={canvasRef}
        onPointerDown={() => {
          if (window.innerHeight < 550) panelSet(null);
        }}
        aria-label={
          village ? '河畔建村，拖动盖房，点击加层' : '云岭梯田，拖动挖河筑堤，穿过田埂引水'
        }
      />
      <div className="edge" />
      {info.replay ? (
        <button className="stop pill" onClick={() => ctrl.command('play')}>
          <Icon name="close" />
          结束回放
        </button>
      ) : (
        <>
          <header>
            {village ? (
              <button className="quest pill" title="村庄经营说明" onClick={() => show('help')}>
                <span>村民 {info.people} 人</span>
                <b>稻谷 {info.harvest} 捆</b>
              </button>
            ) : (
              <button
                className="quest pill"
                title={quest ? '切换到自由造景' : '开启引水挑战'}
                onClick={() => {
                  ctrl.quest = !quest;
                  setQuest(!quest);
                  ctrl.command('mode');
                }}
              >
                <span className="blossom">
                  {[0, 1, 2, 3, 4].map((i) => (
                    <i key={i} style={{ transform: 'rotate(' + i * 72 + 'deg)' }} />
                  ))}
                </span>
                <span>{quest ? (info.count === 3 ? '繁花满山' : '引水浇花') : '自由造景'}</span>
                <b>{quest ? info.count + ' / 3' : info.harvest ? info.harvest + ' 捆' : '⇄'}</b>
              </button>
            )}
            <div className="switch pill valley-switch">
              {button('left', '上一个场地', () => switchTo(-1))}
              <button aria-pressed={!village} className="place" onClick={() => locate(false)}>
                云岭梯田
              </button>
              <button aria-pressed={village} className="place" onClick={() => locate(true)}>
                河畔建村
              </button>
              {button('right', '下一个场地', () => switchTo(1))}
            </div>
            <div className="actions pill">
              {button('undo', '撤销', () => ctrl.command('undo'), !info.undo)}
              {button('reset', '重置梯田', () => show('reset'))}
              {button(audio ? 'sound' : 'mute', audio ? '关闭音效' : '开启音效', () => {
                ctrl.audio = !audio;
                sound(!audio);
                ctrl.command('sound');
              })}
              {button('help', '怎么玩', () => show('help'))}
            </div>
          </header>
          <aside className="pill">
            {' '}
            <button
              title={rain ? '停雨' : '降雨'}
              aria-pressed={rain}
              onClick={() => {
                ctrl.rain = !rain;
                weather(!rain);
                ctrl.command('weather');
              }}
            >
              <svg viewBox="0 0 24 24">
                {rain ? (
                  <path
                    fill="#629dbc"
                    d="M5 15a5 5 0 0 1 1-10 7 7 0 0 1 13 2 4 4 0 1 1 0 8M5 17h3l-2 5H3m8-5h3l-2 5H9m8-5h3l-2 5h-3"
                  />
                ) : (
                  <g stroke="#eea622" strokeWidth="2.4" strokeLinecap="round">
                    <circle cx="12" cy="12" r="5" fill="#ffca43" />
                    {Array.from({ length: 8 }, (_, i) => (
                      <path key={i} d="M12 1v2" transform={'rotate(' + 45 * i + ' 12 12)'} />
                    ))}
                  </g>
                )}
              </svg>
            </button>
            {button(
              'play',
              '回放造景',
              () => {
                panelSet(null);
                ctrl.command('play');
              },
              !info.undo,
            )}
            {button('hide', '隐藏界面', () => quiet(true))}
            {button('home', '恢复全景', () => ctrl.command('home'))}
          </aside>
          {hidden && (
            <button className="reveal pill" title="显示界面" onClick={() => quiet(false)}>
              <Icon name="hide" />
            </button>
          )}
          <footer>
            {village ? (
              <>
                <div className="hint">
                  {info.hint ||
                    (!info.served ? '接通磨坊与桥头，村民才能帮忙种田' : townTips[building])}
                </div>
                <VillageTray mode={building} choose={choose} grow={() => ctrl.command('grow')} />
              </>
            ) : (
              <>
                <div className="hint">
                  {info.hint ||
                    (quest && current === 'dig'
                      ? '挖通花苞下的田埂 · 让三处同时过水'
                      : hints[current])}
                </div>
                <ToolTray
                  farm={{ mode: farmMode, pick }}
                  mode={mode}
                  panel={panel}
                  mainTool={mainTool}
                  size={size}
                  level={level}
                  color={color}
                  yaw={yaw}
                  resize={(n) => {
                    resize(n);
                    ctrl.size = n;
                  }}
                  setLevel={(n) => {
                    setLevel(n);
                    ctrl.level = n;
                  }}
                  dye={(n) => {
                    dye(n);
                    ctrl.color = n;
                  }}
                  turn={(n) => {
                    turn(n);
                    ctrl.yaw = n;
                  }}
                  pick={pick}
                  openGroup={openGroup}
                />
              </>
            )}
          </footer>
        </>
      )}
      {sheet && (
        <div className="mask" onClick={() => show('')}>
          <section role="dialog" aria-modal="true" onClick={(e) => e.stopPropagation()}>
            <h2>{sheet === 'reset' ? '重置梯田和河畔村？' : '云岭梯田'}</h2>
            {sheet === 'reset' ? (
              <p>梯田与村庄将回到初始状态，稻谷清零。三座海岛的进度保留。</p>
            ) : (
              <>
                <p>
                  <b>河畔建村</b>
                  　拖动盖房，再点可加到三层。新房自动铺路，断路后用「铺路」接回桥头。「一键扩村」可继续向外生长。
                </p>
                <p>
                  <b>村民</b>
                  　建村时，有通路的磨坊会安排村民收割和插秧。集市通路后每收三捆稻谷能多住两人，每层最多三人。
                </p>
                <p>
                  <b>地形</b>
                  　从山渠向下拖动，挖穿几层田埂。换大笔刷开宽河，同一段田埂可多次分流。点左上角开启浇花挑战。
                </p>
                <p>
                  <b>筑堤和沙堡</b>
                  　横着画堤拦水，再挖出缺口。木桥下可以过水，水闸再点一次可提闸。抹平能拆除建筑。
                </p>
                <p>
                  <b>梯田</b>
                  　点地形里的引水可自动开渠。选稻作，点浅水田插秧，点金黄的稻田收割。水深超过 11.5
                  厘米时先排水。右侧太阳切换降雨。
                </p>
                <p>
                  <b>视角</b>　右键或选视角旋转，Shift
                  拖动平移，滚轮缩放。手机双指平移缩放。每一笔可以撤销。
                </p>
              </>
            )}
            <div>
              {sheet === 'reset' && <button onClick={() => show('')}>取消</button>}
              <button
                className="primary"
                onClick={() => {
                  if (sheet === 'reset') {
                    ctrl.rain = false;
                    weather(false);
                    ctrl.command('reset');
                  }
                  show('');
                }}
              >
                {sheet === 'reset' ? '确认重置' : '回到梯田'}
              </button>
            </div>
          </section>
        </div>
      )}
      {!ready && <div className="loading">{error ? '无法载入 3D 场景 · ' + error : label}</div>}
    </main>
  );
}
