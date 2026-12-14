export const paths = {
  left: 'M14 6l-6 6 6 6',
  right: 'M10 6l6 6-6 6',
  undo: 'M8 4L2 10l6 6M3 10h11a6 6 0 0 1 0 12h-3',
  reset: 'M3 4v6h6M3.5 10a9 9 0 1 1 1 7',
  sound: 'M3 9h4l5-5v16l-5-5H3z M16 8q4 4 0 8M19 5q7 7 0 14',
  mute: 'M3 9h4l5-5v16l-5-5H3z M16 9l6 6m0-6-6 6',
  help: 'M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0M9.5 9a2.6 2.6 0 1 1 4 2.2q-1.5.8-1.5 2.2M12 16.7h.01',
  play: 'M6 4v16l14-8Z',
  home: 'M3 9V4h5m8 0h5v5m0 6v5h-5m-8 0H3v-5M16 12a4 4 0 1 1-8 0 4 4 0 1 1 8 0',
  hide: 'M2 12Q12-3 22 12Q12 27 2 12M15 12a3 3 0 1 1-6 0 3 3 0 1 1 6 0',
  close: 'M5 5l14 14M19 5L5 19',
};
export function Icon({ name }: { name: keyof typeof paths }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.15"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d={paths[name]} />
    </svg>
  );
}
export function Toy({ i }: { i: number }) {
  return (
    <svg viewBox="0 0 48 44" strokeLinejoin="round" strokeLinecap="round">
      {
        [
          <g transform="rotate(37 24 22)">
            <rect x="21" y="10" width="6" height="24" rx="3" fill="#975632" />
            <path d="M23 13v13" stroke="#ffd183" strokeWidth="2" />
            <path d="M17 4h14q0 10-7 10T17 4Z" stroke="#ff7145" fill="none" strokeWidth="4.8" />
            <path d="M12 25Q24 20 36 25Q37 37 24 43Q11 37 12 25" fill="#517a8a" />
            <path d="M12 24Q23 20 34 24Q32 35 23 40Q12 35 12 24" fill="#b1dce3" />
            <path d="M17 26q0 5 4 8" stroke="white" strokeWidth="3" />
          </g>,
          <g>
            <path d="M4 20l23-11 17 8v15L21 43 4 35" fill="#bc6837" />
            <path d="M4 20l17 7v16L4 35" fill="#e79a4d" />
            <path d="M4 20l23-11 17 8-23 11Z" fill="#ffe3a2" />
            {[0, 1, 2].map((k) => (
              <path
                key={k}
                transform={'translate(' + k * 8 + ' ' + -k * 4 + ')'}
                d="M13 18v-7l7-3 8 4v7l-7 3Z"
                fill="#f9bb63"
                stroke="#ffe3a2"
                strokeWidth="1.3"
              />
            ))}
          </g>,
          <g>
            <path d="M24 21V3" stroke="#904624" strokeWidth="2" />
            <path d="M25 2l14 4-14 6" fill="#fb5736" />
            <path d="M5 39l4-20 11 8 4-11 7 10 9-7 4 20-20 4Z" fill="#d77b33" />
            <path d="M7 37l2-15h11l1 18Z M30 40l1-18h10l2 15Z" fill="#ffca73" />
            <path d="M15 31V12h5v4h7v-4h6v20Z" fill="#f6aa42" />
            <path d="M4 25v-8h5v4h5v-4h5v8ZM29 25v-8h5v4h5v-4h5v8Z" fill="#ffe4a0" />
            <path d="M20 42v-8a4 4 0 1 1 8 0v8" fill="#924323" />
          </g>,
          <g>
            <path d="M24 40V19m0 13-9-9m9 6 8-8" stroke="#885132" strokeWidth="5" />
            <circle cx="15" cy="20" r="11" fill="#58a552" />
            <circle cx="33" cy="20" r="11" fill="#348455" />
            <circle cx="24" cy="13" r="12" fill="#90c540" />
            <path d="M16 12q2-6 8-6" stroke="#cbea69" strokeWidth="4" fill="none" />
          </g>,
          <g transform="rotate(-39 24 22)">
            <rect x="5" y="10" width="38" height="25" rx="6" fill="#dd6654" />
            <rect x="5" y="10" width="38" height="19" rx="5" fill="#ffaca0" />
            <path d="M21 10h17q5 0 5 5v14H21Z" fill="#98c7db" />
            <path d="M21 29h22l-4 6H21" fill="#568ca6" />
            <path d="M10 17v-2h6" stroke="#ffebe2" strokeWidth="3" fill="none" />
          </g>,
          <g>
            <path
              d="M4 25a20 9 0 1 0 40 0 20 9 0 1 0-40 0"
              stroke="#51818b"
              strokeWidth="3"
              fill="none"
            />
            <path d="M7 24l-3 6-3-6m40 2 3-6 3 6" stroke="#51818b" strokeWidth="3" fill="none" />
            <path d="M10 13l14-8 14 8v13l-14 8-14-8Z" fill="#56acb7" />
            <path d="M10 13l14 8 14-8-14-8Z" fill="#c1eff1" />
            <path d="M24 21v13l14-8V13Z" fill="#307891" />
          </g>,
        ][i]
      }
    </svg>
  );
}
