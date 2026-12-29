import {ActionScene} from './ActionScene';
import {Diagram} from './Diagram';
import React from "react";
const clamp = (x) => Math.min(1, Math.max(0, x));
const ease = (x) => 1 - (1 - clamp(x)) ** 3;
const flex = {
  display: "flex",
  alignItems: "center",
  justifyContent: "center",
  gap: 16,
};
function Network({ t, color }) {
  const layers = [3, 5, 4, 2].map((n, j) =>
    Array.from({ length: n }, (_, k) => [
      45 + j * 210,
      74 + (k - (n - 1) / 2) * 31,
    ]),
  );
  return (
    <svg viewBox="0 0 720 150" width="100%" height={143}>
      {layers
        .slice(1)
        .map((layer, j) =>
          layer.map(([x, y], k) =>
            layers[j].map(([a, b], l) => (
              <line
                key={j + "-" + k + "-" + l}
                x1={a}
                y1={b}
                x2={x}
                y2={y}
                stroke="#80aaff"
                strokeWidth="2"
                opacity={0.3 + 0.25 * Math.sin(t * 5 - j - k + l)}
              />
            )),
          ),
        )}
      {layers.map((layer, j) =>
        layer.map(([x, y], k) => (
          <circle
            key={j + "-" + k}
            cx={x}
            cy={y}
            r={10 * ease((t - 0.1 * j) * 4)}
            fill={Math.floor(t * 3) % 4 === j ? color : "#85c9ff"}
          />
        )),
      )}
    </svg>
  );
}
export function Motion({ cue, time, color, top }) {
  const { type, title, items = [] } = cue,
    t = time - cue.at;
  const reveal = (i) => ({
    opacity: clamp((t - 0.12 * i) * 5),
    transform: "translateY(" + 22 * (1 - ease((t - 0.12 * i) * 3)) + "px)",
  });
  if (['upload','download','search','editing'].includes(type) ||
      (type==='metric' && /^\d{1,3}%$/.test(title) && parseInt(title,10)<=100 && !items.length))
    return <ActionScene type={type} title={title} t={t} color={color}/>;
  if (['flow','list','compare'].includes(type) && items.length>=2 && items.length<=3 && title.length<=32 && items.every(x=>x.length<=16))
    return <Diagram timing={cue.timing} type={type} title={title} items={items} t={t}/>;
  const big = type === "metric" || type === "title";

  return (
    <div
      style={{
        position: "absolute",
        left: 82,
        right: 82,
        top,
        border: "2px solid #83b0ff62",
        borderRadius: 42,
        background: "linear-gradient(120deg,#0b1630f8,#183f87fa)",
        padding: "30px 42px",
        boxShadow: "0 18px 46px #00143540",
        opacity: Math.min(clamp(t * 6), clamp((3.35 - t) * 5)),
        transform: "translateY(" + 34 * (1 - ease(t * 3)) + "px)",
        textAlign: "center",
      }}
    >
      <div
        style={{
          fontSize: Math.min(
            big ? 94 : 50,
            Math.max(29, 1320 / Math.max(title.length, 1)),
          ),
          fontWeight: 800,
          letterSpacing: -1,
          color: big ? color : "white",
          overflowWrap: "anywhere",
        }}
      >
        {title}
      </div>
      {type === "network" && <Network t={t} color={color} />}
      {type === "bars" && (
        <div style={{ ...flex, height: 125, gap: 9 }}>
          {Array.from({ length: 34 }, (_, i) => (
            <div
              key={i}
              style={{
                background: i % 4 === 0 ? color : "#84bcff",
                width: 12,
                borderRadius: 8,
                height:
                  (22 + 88 * Math.abs(Math.sin(i * 35.7))) *
                  ease(3 * t - i * 0.045),
              }}
            />
          ))}
        </div>
      )}
      {type === "terminal" && (
        <div
          style={{
            textAlign: "left",
            background: "#081325",
            borderRadius: 18,
            padding: 22,
            marginTop: 18,
            font: "34px monospace",
            color: "#97fadc",
          }}
        >
          <span style={{ color }}>› </span>
          {(items.join(" ") || title).slice(0, Math.floor(t * 22))}▍
        </div>
      )}
      {!["terminal", "network", "bars"].includes(type) && items.length > 0 && (
        <div style={{ ...flex, marginTop: 20, gap: 10 }}>
          {items.map((item, i) => (
            <React.Fragment key={i}>
              {i > 0 && ["flow", "compare"].includes(type) && (
                <span style={{ fontSize: 32, color, ...reveal(i) }}>
                  {type === "compare" ? "vs" : "→"}
                </span>
              )}
              <div
                style={{
                  ...reveal(i),
                  flex: 1,
                  minWidth: 0,
                  background: "#ffffff19",
                  padding: "17px 8px",
                  borderRadius: 18,
                  overflowWrap: "anywhere",
                  fontWeight: 700,
                  fontSize: item.length > 12 ? 26 : 34,
                }}
              >
                {type === "list" && (
                  <div style={{ color, fontSize: 25 }}>0{i + 1}</div>
                )}
                {item}
              </div>
            </React.Fragment>
          ))}
        </div>
      )}
      <div
        style={{
          height: 5,
          marginTop: 20,
          borderRadius: 5,
          width: 100 * clamp(t / 3.35) + "%",
          background: color,
        }}
      />
    </div>
  );
}
