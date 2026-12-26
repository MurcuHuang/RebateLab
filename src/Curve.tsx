import { calculate, type Policy } from "./domain/policy.ts";
import { money, rate } from "./shared.ts";

// Window the actual discontinuous payout curve around the closest nonzero tier.
export function Curve({
  policy,
  current,
  other,
}: {
  policy: Policy;
  current: number;
  other: number;
}) {
  const center = policy.bands
    .slice(1)
    .sort((a, b) => Math.abs(a.floor - current) - Math.abs(b.floor - current))[0]!.floor;
  const radius = Math.max(
    4000000,
    Math.ceil(Math.max(Math.abs(current - center), Math.abs(other - center)) / 2000000) * 2000000 +
      2000000,
  );
  const left = Math.max(0, center - radius),
    right = center + radius;
  const x = (s: number) => ((s - left) / (right - left)) * 540 + 34;
  const min = calculate(left, policy).cents,
    max = calculate(right, policy).cents;
  const y = (s: number) => 134 - ((calculate(s, policy).cents - min) / (max - min)) * 98;
  const ticks = Array.from({ length: 5 }, (_, i) => left + ((right - left) * i) / 4);
  const bands = policy.bands.filter((b) => b.floor > left && b.floor <= right);
  const path = [
    "M34 134",
    ...bands.map((b) => "L" + x(b.floor) + " " + y(b.floor - 1) + " V" + y(b.floor)),
    "L574 36",
  ].join(" ");
  const label = (n: number) => "$" + n / 100000 + "k";
  const near = x(current) > 305;
  return (
    <svg
      className="curve"
      role="img"
      aria-label={`Rebate at ${money(current)} net spend is ${money(calculate(current, policy).cents)} before certification. ${rate(calculate(center, policy).bps)} starts at ${money(center)}.`}
      viewBox="0 0 608 174"
    >
      <defs>
        <linearGradient id="wash" x1="0" x2="0" y1="0" y2="1">
          <stop stopColor="#6381ff" stopOpacity=".4" />
          <stop offset="1" stopColor="#6381ff" stopOpacity=".02" />
        </linearGradient>
        <pattern id="grid" width="6" height="6" patternUnits="userSpaceOnUse">
          <path d="M0 6L6 0" stroke="#a9baff" strokeWidth=".6" opacity=".17" />
        </pattern>
      </defs>
      {[36, 69, 101, 134].map((t) => (
        <path key={t} d={`M34 ${t}H574`} stroke="#ffffff14" strokeDasharray="3 4" />
      ))}
      {ticks.map((t) => (
        <g key={t}>
          <path d={`M${x(t)} 25V143`} stroke="#ffffff14" />
          <text x={x(t)} y={162} fill={t === center ? "#fff" : "#b1bdd8"} textAnchor="middle">
            {label(t)}
          </text>
        </g>
      ))}
      <path d={path + " V144 H34Z"} fill="url(#wash)" />
      <path d={path + " V144 H34Z"} fill="url(#grid)" />
      <path d={path} fill="none" stroke="#879bff" strokeWidth="3" strokeLinejoin="round" />
      <path d={`M${x(current)} ${y(current)} V144`} stroke="#6cf2d5" strokeDasharray="4 3" />
      <text x="34" y="115" fill="#c1ccff">
        {rate(calculate(left, policy).bps)} tier
      </text>
      <text x="574" y="21" fill="#c1ccff" textAnchor="end">
        {rate(calculate(right, policy).bps)} tier
      </text>
      {other !== current && (
        <circle
          cx={x(other)}
          cy={y(other)}
          r={4.5}
          fill="#172440"
          stroke="#b3c0ff"
          strokeWidth="2"
        />
      )}
      <g className="marker" style={{ transform: `translate(${x(current)}px,${y(current)}px)` }}>
        <circle r="13" fill="#66eed2" opacity=".2" />
        <circle r="5.6" fill="#6ef5d6" stroke="#12203f" strokeWidth="2" />
        <g transform={`translate(${near ? 12 : -100},${near ? 10 : -40})`}>
          <rect width="88" height="26" rx="6" fill="#73f5d6" />
          <text x="44" y="17.5" textAnchor="middle" fill="#10203d" fontWeight="600">
            {money(current)}
          </text>
        </g>
      </g>
    </svg>
  );
}
