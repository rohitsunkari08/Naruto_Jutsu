function pine(x: number, y: number, h: number, i: number) {
  return (
    <g
      key={i}
      transform={"translate(" + x + " " + y + ") scale(" + h / 100 + ")"}
    >
      <path d="M-2 0L0 -100L2 0M0 -99L-9 -76L-4 -78L-15 -58L-9 -61L-21 -40L-13 -45L-25 -20L0 -28L24 -21L14 -41L21 -39L9 -61L16 -58L5 -79L9 -77Z" />
    </g>
  );
}
export function Landscape() {
  const noise = (i: number) => Math.sin(i * 391.23) * 0.5 + 0.5;
  return (
    <svg
      className="view"
      aria-hidden="true"
      viewBox="0 0 1440 900"
      preserveAspectRatio="xMidYMid slice"
    >
      <defs>
        <linearGradient id="sky" x2="0" y2="1">
          <stop stopColor="#10192c" />
          <stop offset=".54" stopColor="#466584" />
          <stop offset=".78" stopColor="#c58b75" />
          <stop offset="1" stopColor="#19263a" />
        </linearGradient>
        <radialGradient id="light">
          <stop stopColor="#ffe6b2" stopOpacity=".46" />
          <stop offset="1" stopColor="#ffe6b2" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="shade">
          <stop stopColor="#101829" />
          <stop offset=".43" stopColor="#101829" stopOpacity=".78" />
          <stop offset=".78" stopColor="#101829" stopOpacity="0" />
        </linearGradient>
        <filter id="ink">
          <feTurbulence
            type="fractalNoise"
            baseFrequency=".61"
            numOctaves="3"
            stitchTiles="stitch"
          />
        </filter>
      </defs>
      <path fill="url(#sky)" d="M0 0H1440V900H0Z" />
      {Array.from({ length: 125 }, (_, i) => (
        <circle
          key={i}
          cx={noise(i) * 1440}
          cy={noise(i + 295) * 400}
          r={noise(i + 10) * 1.3}
          fill="#fff3cd"
          opacity=".66"
        />
      ))}
      <circle cx="1000" cy="332" r="382" fill="url(#light)" />
      <circle cx="1000" cy="332" r="147" fill="#f4d9ab" />
      <g fill="#e7d8bb" opacity=".32">
        <path d="M654 289h417l-83 5-71 1 23 5H763l97-8ZM1023 392h503v-30l-254 12 54 6Z M740 371h191l-49 5H639Z" />
      </g>
      {Array.from({ length: 7 }, (_, i) => (
        <path
          key={i}
          transform={
            "translate(" +
            (790 + i * 29) +
            " " +
            (247 - 55 * noise(i)) +
            ") scale(" +
            (noise(i) * 0.65 + 0.45) +
            ")"
          }
          fill="#111b2c"
          d="M-16 -6Q-4 -5 0 0Q5 -8 16 -9Q5 -5 1 5Z"
        />
      ))}
      {[0, 1, 2, 3].map((k) => {
        let level = (i: number) =>
          530 +
          k * 84 +
          64 * Math.sin(i * 0.061 + k * 4) +
          17 * Math.cos(i * 0.18 + k) +
          14 * noise(i + 45 * k) -
          Math.max(0, i - 121) * 7;
        return (
          <g key={k} fill={["#56637a", "#35465f", "#20304a", "#0c1422"][k]}>
            <path
              d={
                "M0 950 " +
                Array.from(
                  { length: 146 },
                  (_, i) => "L" + i * 10 + " " + level(i),
                ).join(" ") +
                "V950Z"
              }
            />
            {Array.from({ length: 145 }, (_, i) =>
              pine(
                i * 10,
                level(i) + 18,
                (22 + noise(i + 3) * 18) * (1 + k * 0.75),
                i,
              ),
            )}
          </g>
        );
      })}
      <path
        fill="#0b1220"
        d="M548 900L738 793L820 773L853 741L948 735L1048 702L1243 734L1440 644V900Z"
      />
      <g transform="translate(1062 709) rotate(-3)">
        <path
          fill="#762728"
          d="M-126 21l16-288h22L-95 21M126 21l-16-288h-22L95 21"
        />
        <path
          fill="#c35138"
          d="M-125 0l15-260h10L-115 0M124 0l-15-260h-10L114 0M-157 -201H157V-186H-157ZM-175 -266Q0 -241 175 -266L163 -242Q0 -221 -163 -242Z"
        />
        <path
          fill="#100f19"
          d="M-201 -289Q0 -250 201 -289L174 -260Q0 -234 -174 -260ZM-131 -25h39v58h-39zM92 -25h39v58h-39zM-18 -242h36v55h-36Z"
        />
        <path
          fill="none"
          stroke="#c69255"
          strokeWidth="3"
          d="M-100 -181Q0 -128 100 -181"
        />
        {[-60, -30, 0, 30, 60].map((x) => (
          <path
            key={x}
            fill="#f3e0be"
            transform={"translate(" + x + " " + (-155 - (x * x) / 400) + ")"}
            d="M0 0h8l-5 12h5l-12 16 2-13h-4Z"
          />
        ))}
      </g>
      {Array.from({ length: 11 }, (_, i) => (
        <path
          key={i}
          fill="#333543"
          d={
            "M" +
            (1001 - i * 28) +
            " " +
            (735 + i * 16) +
            "h" +
            (110 + i * 23) +
            "l12 7h-" +
            (130 + i * 23) +
            "Z"
          }
        />
      ))}
      <g fill="#080f1b">
        {pine(1412, 806, 670, 0)}
        {pine(1314, 810, 391, 1)}
        {pine(704, 826, 281, 2)}
      </g>
      <path fill="url(#shade)" d="M0 0H1440V900H0Z" />
      <path opacity=".14" filter="url(#ink)" d="M0 0H1440V900H0Z" />
    </svg>
  );
}
