import { useMemo, useState, useEffect } from 'react';
import { useScene } from '../runtime/useScene';
import { createScene, type Info, type Control } from '../scene/createScene';
import { groups, islands, tools, type Mode } from '../config/scene';
import './styles.css';
import { discoveries } from '../features/discovery';
import { ToolTray } from './ToolTray';
import { Icon, type paths } from './Icons';
import { TerraceApp } from '../terraces/TerraceApp';

export default function App() {
  const [id, setId] = useState(0);
  return id === 3 ? (
    <TerraceApp switchTo={(k) => setId((3 + k + 4) % 4)} />
  ) : (
    <Islands key={id} id={id} setId={setId} />
  );
}
function Islands({ id, setId }: { id: number; setId: (i: number) => void }) {
  const [mode, setMode] = useState<Mode>('dig'),
    [audio, setAudio] = useState(false);
  const [panel, panelSet] = useState<Mode | null>(null),
    [quest, setQuest] = useState(false),
    [hidden, setHidden] = useState(false);
  const [size, resize] = useState(1),
    [level, setLevel] = useState(1),
    [color, dye] = useState(0),
    [yaw, turn] = useState(0);
  const [sheet, show] = useState(''),
    [info, set] = useState<Info>({ found: 0, count: 0, length: 0, replay: false, message: '' });
  const ctrl = useMemo<Control>(
    () => ({
      mode: 'dig',
      size: 1,
      level: 1,
      color: 0,
      yaw: 0,
      quiet: false,
      audio: false,
      command: () => {},
    }),
    [],
  );
  const factory = useMemo(
    () =>
      (...args: Parameters<Parameters<typeof useScene>[0]>) =>
        createScene(...args, id, ctrl, set),
    [ctrl, id],
  );
  const { canvasRef, ready, error, label } = useScene(factory);
  const pick = (t: Mode) => {
    ctrl.command('mode');
    ctrl.mode = t;
    ctrl.size = groups.dig!.includes(t) ? size : 1;
    ctrl.yaw = yaw;
    ctrl.level = level;
    ctrl.color = color;
    setMode(t);
  };
  const mainTool = tools.find((t) => groups[t]?.includes(mode)) ?? mode;
  function openGroup(t: Mode) {
    panelSet(panel === t ? null : t);
    if (mainTool !== t || !groups[t]) pick(groups[t]?.[0] ?? t);
  }
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        show('');
        panelSet(null);
        ctrl.quiet = false;
        setHidden(false);
        if (info.replay) ctrl.command('play');
      }
      if (sheet || info.replay) return;
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        ctrl.command('undo');
      } else if (tools[+e.key - 1]) {
        panelSet(null);
        pick(groups[tools[+e.key - 1]]?.[0] ?? tools[+e.key - 1]);
      }
    };
    window.addEventListener('keydown', key);
    return () => window.removeEventListener('keydown', key);
  }, [sheet, info.replay, ctrl, size, yaw, level, color]);
  function button(name: keyof typeof paths, desc: string, fn: () => void, disabled = false) {
    return (
      <button type="button" title={desc} aria-label={desc} disabled={disabled} onClick={fn}>
        <Icon name={name} />
      </button>
    );
  }
  function switchTo(k: number) {
    panelSet(null);
    pick('dig');
    setId((id + k + 4) % 4);
  }
  return (
    <main className={hidden ? 'quiet' : ''}>
      <canvas
        onPointerDown={() => {
          if (panel && window.innerHeight < 540) panelSet(null);
        }}
        ref={canvasRef}
        aria-label="潮汐花园，拖动挖河，连接泉水和花苞"
      />
      <div className="edge" />
      {!info.replay ? (
        <>
          <header>
            <button
              className="quest pill"
              title={quest ? '切换到自由造景' : '开启引水挑战'}
              onClick={() => setQuest(!quest)}
            >
              <span className="blossom">
                {[0, 1, 2, 3, 4].map((i) => (
                  <i key={i} style={{ transform: 'rotate(' + i * 72 + 'deg)' }} />
                ))}
              </span>
              <span>{quest ? (info.count === 3 ? '繁花满岛' : '引水浇花') : '自由造景'}</span>
              <b>{quest ? info.count + ' / 3' : '⇄'}</b>
            </button>
            <button
              className="journal pill"
              title="海岛图鉴"
              onClick={() => {
                panelSet(null);
                show('guide');
              }}
            >
              <svg
                viewBox="0 0 24 24"
                fill="#72c9aa"
                stroke="#28645a"
                strokeWidth="1.65"
                strokeLinejoin="round"
              >
                <path d="M12 6Q8 3 2 4V19Q8 18 12 21Q16 18 22 19V4Q16 3 12 6Z" />
                <path d="M12 6V21M5 9H9M5 13H9" />
              </svg>
              发现{' '}
              <b>
                {discoveries.filter((_, i) => info.found & (1 << i)).length}/{discoveries.length}
              </b>
            </button>
            <div className="switch pill">
              {button('left', '上一个场地', () => switchTo(-1))}
              <strong>{islands[id].name}</strong>
              {button('right', '下一个场地', () => switchTo(1))}
            </div>
            <div className="actions pill">
              {button('undo', '撤销', () => ctrl.command('undo'), !info.length)}
              {button('reset', '重置本岛', () => show('reset'), !info.length && !info.found)}
              {button(audio ? 'sound' : 'mute', audio ? '关闭音效' : '开启音效', () => {
                ctrl.audio = !audio;
                setAudio(!audio);
                ctrl.command('sound');
              })}
              {button('help', '怎么玩', () => show('help'))}
            </div>
          </header>
          <aside className="pill">
            {button('hide', '隐藏界面', () => {
              panelSet(null);
              ctrl.quiet = true;
              ctrl.command('hide');
              setHidden(true);
            })}
            {button('home', '恢复全景', () => ctrl.command('home'))}
            {button('play', '回放造景', () => ctrl.command('play'), !info.length)}
          </aside>
          {hidden && (
            <button
              title="显示界面"
              className="reveal pill"
              onClick={() => {
                ctrl.quiet = false;
                setHidden(false);
              }}
            >
              <Icon name="hide" />
            </button>
          )}
          <footer>
            {(info.message || (!panel && !info.length && mode === 'dig') || mode === 'view') && (
              <div className="hint">
                {info.message ||
                  (mode === 'view'
                    ? '拖动旋转 · 双指平移缩放'
                    : quest
                      ? '挖向三朵花苞，让它们同时开放'
                      : '从山顶湖向下挖，造一条瀑布')}
              </div>
            )}
            <ToolTray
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
            />{' '}
          </footer>
        </>
      ) : (
        <button className="stop pill" onClick={() => ctrl.command('play')}>
          <Icon name="close" />
          结束回放
        </button>
      )}
      {sheet && (
        <div className="mask" onClick={() => show('')}>
          <section role="dialog" aria-modal="true" onClick={(e) => e.stopPropagation()}>
            <h2>
              {sheet === 'reset' ? '重新开始这座岛？' : sheet === 'guide' ? '海岛图鉴' : '潮汐花园'}
            </h2>
            {sheet === 'reset' ? (
              <p>将清空「{islands[id].name}」的造景和发现记录。其他地图会保留原样。</p>
            ) : sheet === 'guide' ? (
              <ol className="clues">
                {discoveries.map(([title, hint], i) => (
                  <li key={title} className={info.found & (1 << i) ? 'found' : ''}>
                    <span>{info.found & (1 << i) ? '✓' : i + 1}</span>
                    <article>
                      <b>{title}</b>
                      <p>{hint}</p>
                    </article>
                  </li>
                ))}
              </ol>
            ) : (
              <>
                <p>
                  <b>给花引水</b>
                  　挖开山顶湖，湖水落入浅滩时，水雾里会出现彩虹。再从风车旁的水潭向花苞挖河。水路接通，岸边会生出花草。点左上角可切换引水挑战。三朵花同时开放就成功了。
                </p>
                <p>
                  <b>玩沙造景</b>
                  　筑堤或放沙堡都可以截流。重新挖穿沙堤，或用抹平移除沙堡。点「地形」堆山，再选「泉眼」点山顶，泉水会顺坡流下。再点一次收起。
                </p>
                <p>
                  <b>养小动物</b>
                  　点「地形」挖深塘，接上水流，等荷叶和小鸭子出现。新草地会吸引小羊。点眼睛可隐藏界面。
                </p>
                <p>
                  <b>看一看</b>　选视角或按住右键旋转，滚轮缩放，Shift
                  拖动平移。手机双指平移和缩放。按右侧播放键回看造景。
                </p>
                <p>
                  点「发现」看线索。用河道、挖塘或种树工具轻点成熟的瓜果就能采摘。进度按岛保存在当前浏览器。
                </p>
              </>
            )}
            <div>
              {sheet === 'reset' && <button onClick={() => show('')}>取消</button>}
              <button
                className="primary"
                onClick={() => {
                  if (sheet === 'reset') ctrl.command('reset');
                  show('');
                  panelSet(null);
                  ctrl.quiet = false;
                  setHidden(false);
                }}
              >
                {sheet === 'reset' ? '确认重置' : '回到海岛'}
              </button>
            </div>
          </section>
        </div>
      )}
      {!ready && <div className="loading">{error ? '无法载入 3D 场景 · ' + error : label}</div>}
    </main>
  );
}
