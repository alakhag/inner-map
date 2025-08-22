import React, { useState, useMemo, useRef, useEffect } from "react";

// Inner World – Map + Scene (no network)
// Update: Svarūpadīpa uses your Radha–Krishna image when provided (visible only after entering).
//         Deśāntara scene is close-up (on the tower). Map remains parchment-style with pan/zoom.

// --- tiny sound util for alarm beep ---
function playBeep() {
  const ctx = new (window.AudioContext || window.webkitAudioContext)();
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();

  osc.type = "square";        // harsher, cuts through
  osc.frequency.value = 880;  // A5

  osc.connect(gain);
  gain.connect(ctx.destination);

  const now = ctx.currentTime;
  gain.gain.setValueAtTime(0.4, now);             // loud enough
  gain.gain.exponentialRampToValueAtTime(0.001, now + 5); // fade out

  osc.start(now);
  osc.stop(now + 5);  // full 10-second beep
  setTimeout(() => ctx.close(), 11000);
}


// ----------------- DATA -----------------
const ZONES = [
  { key: "Svarupadipa",    name: "Svarūpadīpa",    terrain: "generic" },
  { key: "Alayavana",      name: "Ālayavana",      terrain: "jungle" },
  { key: "Vivekavana",     name: "Vivekavana",     terrain: "forest" },
  { key: "Manorathalaya",  name: "Manorathālaya",  terrain: "village" },
  { key: "Sangasthali",    name: "Saṅgasthalī",    terrain: "market" },
  { key: "Arnavartha",     name: "Arṇavārtha",     terrain: "ocean" },
  { key: "Hrdayaloka",     name: "Hṛdayaloka",     terrain: "pond" },
  { key: "Sharirakshetra", name: "Sharīrakṣetra",  terrain: "ruins" },
  { key: "Sadhanapur",     name: "Sādhanapur",     terrain: "mountain" },
  { key: "Desantara",      name: "Deśāntara",      terrain: "tower" },
];

const POS = {
  Svarupadipa:    { x: 520, y: 355 },
  Alayavana:      { x: 620, y: 210 },
  Vivekavana:     { x: 270, y: 200 },
  Manorathalaya:  { x: 250, y: 290 },
  Sangasthali:    { x: 300, y: 430 },
  Arnavartha:     { x: 140, y: 630 },
  Hrdayaloka:     { x: 500, y: 480 },
  Sharirakshetra: { x: 590, y: 560 },
  Sadhanapur:     { x: 760, y: 260 },
  Desantara:      { x: 900, y: 370 },
};

const DETAILS = {
  Svarupadipa: { title: "Svarūpadīpa — Sacred Lotus Basin", icon: "lotus",      bullets: ["Radha–Krishna at the center; soft bells and lotus fragrance.","Sit for 2 minutes; write 2-line intention.","Offer one small act of kindness today."] },
  Sadhanapur:  { title: "Sādhanapur — High Ridge of Practice", icon: "dragon",     bullets: ["Your friendly dragon waits by the cliff edge, guarding clarity.","Pick a 10-minute practice: breath, mantra, or stillness.","Climb one step: log it in one sentence."] },
  Manorathalaya:{ title: "Manorathālaya — Hall of Plans",       icon: "scroll",     bullets: ["Choose the one needle-moving task.","Block 25 minutes; remove one distraction.","End with a quick reflection."] },
  Vivekavana:  { title: "Vivekavana — Grove of Discernment",    icon: "book",       bullets: ["Test one assumption.","Explain a concept in 3 lines.","Decide by first principles."] },
  Alayavana:   { title: "Ālayavana — Garden of Surroundings",   icon: "flower",     bullets: ["Clear one small item now.","Add one beauty touch to your space.","Design a 3‑step reset ritual."] },
  Sharirakshetra:{title: "Sharīrakṣetra — Dunes of Strength",    icon: "dumbbell",   bullets: ["Choose a 10‑minute movement.","Water + protein plan for today.","Set tonight’s sleep window."] },
  Hrdayaloka:  { title: "Hṛdayaloka — Heart Pond",              icon: "heart",      bullets: ["Name what you feel, kindly.","Send a 2‑line appreciation.","Pick one comforting act."] },
  Sangasthali: { title: "Saṅgasthalī — Market of Companions",   icon: "people",     bullets: ["Check in with someone.","Offer help; set one boundary.","Plan a tiny gathering."] },
  Arnavartha:  { title: "Arṇavārtha — Trade Seas",              icon: "ship",       bullets: ["Do one revenue task.","Cut or automate one expense.","Ship something by EOD."] },
  Desantara:   { title: "Deśāntara — Far Tower",                 icon: "tower",      bullets: ["Walk 10 minutes in a new street.","Look from 10,000 ft.","Pick the next place to explore."] },
};

// ----------------- PRIMITIVES -----------------
function Label({ x, y, text }) {
  return (
    <g>
      <text x={x} y={y} textAnchor="middle" style={{ fontFamily: "Georgia, 'Times New Roman', serif", letterSpacing: '0.2px' }} fontSize={27} fontWeight={800} stroke="#fff3c9" strokeWidth={3.6} fill="none">{text}</text>
      <text x={x} y={y} textAnchor="middle" style={{ fontFamily: "Georgia, 'Times New Roman', serif", letterSpacing: '0.2px' }} fontSize={27} fontWeight={800} fill="#201c15">{text}</text>
    </g>
  );
}

function TerrainGlyph({ x, y, terrain, glow }) {
  const s = 10;
  return (
    <g>
      <circle cx={x} cy={y} r={24} fill="#f5e6c8" style={{ opacity: 0.25, animation: 'pulseGlow 3.4s ease-in-out infinite' }} />
      <g>
        {glow ? <circle cx={x} cy={y} r={24} fill="#f5e6c8" opacity={0.55} /> : null}
        {terrain === "mountain" && (<g transform={`translate(${x - s},${y - 18})`} fill="#3b341f"><path d="M0,20 L10,4 L20,20 Z" /><path d="M8,20 L16,8 L24,20 Z" opacity={0.7} /></g>)}
        {(terrain === "forest" || terrain === "jungle") && (<g transform={`translate(${x - s},${y - 16})`} fill="#2f5d2f"><path d="M10,0 L0,14 L6,14 L2,20 L18,20 L14,14 L20,14 Z" /></g>)}
        {terrain === "pond" && (<ellipse cx={x} cy={y - 10} rx={12} ry={7} fill="#78a7c6" stroke="#3b5c73" strokeWidth={1} />)}
        {terrain === "ruins" && (<g transform={`translate(${x - 12},${y - 16})`} stroke="#6f604d" fill="none" strokeWidth={2}><rect x={0} y={6} width={20} height={10} /><path d="M0,6 L10,0 L20,6" /></g>)}
        {terrain === "market" && (<g transform={`translate(${x - 12},${y - 14})`}><rect x={0} y={8} width={24} height={8} fill="#8b5a2b" /><path d="M0,8 L12,2 L24,8 Z" fill="#b67938" /></g>)}
        {terrain === "tower" && (<g transform={`translate(${x - 8},${y - 24})`} fill="#6b5530"><rect x={6} y={8} width={4} height={14} /><path d="M0,8 L8,0 L16,8 Z" /></g>)}
      </g>
    </g>
  );
}

// ----------------- SCENE IMAGE GENERATOR -----------------
function SceneImage({ zoneKey, rkImage, remainingText }) {
  const spec = useMemo(() => {
    if (zoneKey === 'Sadhanapur') return { sky:["#203047","#406080"], land:"#6a5a3a", accents:"#caa96b", motif:"dragon", relief:"mountain" };
    if (zoneKey === 'Svarupadipa') return { sky:["#f6e7c8","#e6cda1"], land:"#8bb39a", accents:"#d2b07a", motif: rkImage ? 'rkImage' : 'lotusRK', relief:"lake" };
    if (zoneKey === 'Arnavartha') return { sky:["#bfe3ff","#6fb1d6"], land:"#5aa0c6", accents:"#e3f2fd", motif:"ship", relief:"ocean" };
    if (zoneKey === 'Sharirakshetra') return { sky:["#f0e2c1","#e0c085"], land:"#c9b17e", accents:"#a88445", motif:"dune", relief:"desert" };
    if (zoneKey === 'Hrdayaloka') return { sky:["#e9f5ff","#c2e0ef"], land:"#9fc0d3", accents:"#ffdfdf", motif:"heart", relief:"pond" };
    if (zoneKey === 'Alayavana') return { sky:["#dff1d9","#bfe1b9"], land:"#6a9e6a", accents:"#f5ffd9", motif:"flower", relief:"forest" };
    if (zoneKey === 'Vivekavana') return { sky:["#f5efe2","#d8ccb5"], land:"#8b7a5e", accents:"#f7ecd3", motif:"book", relief:"grove" };
    if (zoneKey === 'Manorathalaya') return { sky:["#f3e7d1","#e2c99a"], land:"#a28758", accents:"#fff0d6", motif:"scroll", relief:"hall" };
    if (zoneKey === 'Sangasthali') return { sky:["#fbe9d7","#f2c9a2"], land:"#b88a54", accents:"#ffe7c4", motif:"market", relief:"town" };
    if (zoneKey === 'Desantara') return { sky:["#eaf2ff","#c7d8f3"], land:"#a7b5c9", accents:"#ffffff", motif:"towerClose", relief:"isletNear" };
    return { sky:["#dbeafe","#93c5fd"], land:"#a3a3a3", accents:"#ffffff", motif:"none", relief:"plain" };
  }, [zoneKey, rkImage]);

  const MANTRA = useMemo(
    () =>
      (" हरे कृष्ण हरे कृष्ण, कृष्ण कृष्ण हरे हरे • हरे राम हरे राम, राम राम हरे हरे • ")
        .repeat(1), // overfill on purpose
    []
  );

  const [dragonPos, setDragonPos] = useState({ x: 520, y: 480 });
  const [breath, setBreath] = useState(false);
  // Heartbeat to re-render countdown text
  const [nowTick, setNowTick] = useState(Date.now());

  useEffect(() => {
    const id = setInterval(() => setNowTick(Date.now()), 500); // 2 Hz is enough
    return () => clearInterval(id);
  }, []);

  return (
    <svg
        viewBox="0 0 1000 700"
        width="100%"
        height="100%"
        preserveAspectRatio="xMidYMid slice"
        onMouseMove={(e) => {
          if (zoneKey !== 'Sadhanapur') return;
          const r = e.currentTarget.getBoundingClientRect();
          const x = ((e.clientX - r.left) / r.width) * 1000;
          const y = ((e.clientY - r.top) / r.height) * 700;
          setDragonPos({ x, y });
        }}
        onMouseDown={() => { if (zoneKey==='Sadhanapur') setBreath(true); }}
        onMouseUp={() => setBreath(false)}
        onMouseLeave={() => setBreath(false)}
      >
      <defs>
        <linearGradient id="dragonScale" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#7a4e2b"/>
          <stop offset="100%" stopColor="#3b281d"/>
        </linearGradient>
        
        <radialGradient id="fireGrad" cx="0%" cy="50%" r="100%">
          <stop offset="0%" stopColor="#fff6c1"/>
          <stop offset="35%" stopColor="#ffd166"/>
          <stop offset="70%" stopColor="#ff7b32"/>
          <stop offset="100%" stopColor="#ff3b1a" stopOpacity="0.65"/>
        </radialGradient>
        
        <filter id="fireGlow">
          <feGaussianBlur stdDeviation="3" result="b"/>
          <feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge>
        </filter>
        
        <linearGradient id="skyGrad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={spec.sky[0]} />
          <stop offset="100%" stopColor={spec.sky[1]} />
        </linearGradient>
      </defs>
      <rect x={0} y={0} width={1000} height={700} fill="url(#skyGrad)" />

      {/* Clouds */}
      {!(zoneKey === 'Svarupadipa') && (
        <g opacity={0.35} fill="#ffffff">
          <g style={{ animation: 'drift 48s linear infinite' }}>
            <ellipse cx={-80} cy={120} rx={60} ry={18} />
            <ellipse cx={-20} cy={130} rx={40} ry={12} />
            <ellipse cx={40} cy={118} rx={50} ry={15} />
          </g>
          <g style={{ animation: 'drift 60s linear infinite', animationDelay: '10s' }}>
            <ellipse cx={-200} cy={200} rx={70} ry={20} />
            <ellipse cx={-140} cy={210} rx={40} ry={12} />
            <ellipse cx={-90} cy={198} rx={50} ry={15} />
          </g>
        </g>
      )}

      {/* Relief layers */}
      {spec.relief === 'mountain' && (
        <g fill="#5d4d33" opacity={0.95}>
          <path d="M0,520 L120,420 L240,520 Z" />
          <path d="M300,520 L480,380 L640,520 Z" />
          <path d="M700,520 L820,430 L1000,520 Z" />
        </g>
      )}
      {spec.relief === 'ocean' && (
        <g fill={spec.land} opacity={0.9} className="ocean-layer">
          <rect x={0} y={520} width={1000} height={180} />
          <g stroke={spec.accents} strokeWidth={1} opacity={0.7} style={{ animation: 'waveX 6s linear infinite' }}>
            <path d="M0,560 C120,550 240,570 360,560 C480,550 600,570 720,560 C840,550 920,570 1000,560"/>
            <path d="M0,600 C140,590 260,610 380,600 C500,590 620,610 740,600 C860,590 940,610 1000,600"/>
          </g>
        </g>
      )}
      {spec.relief === 'lake' && (
        <g>
          <ellipse cx={500} cy={450} rx={260} ry={100} fill="#9fc7d8" stroke="#6a8ea1" strokeWidth={2}>
            <animate attributeName="rx" values="258;262;258" dur="6s" repeatCount="indefinite"/>
          </ellipse>
          <ellipse cx={500} cy={450} rx={210} ry={80} fill="#bfe0ec" opacity={0.7}>
            <animate attributeName="ry" values="78;82;78" dur="6s" repeatCount="indefinite"/>
          </ellipse>
          <g stroke="#ffffff" opacity={0.25}>
            <ellipse cx={500} cy={450} rx={170} ry={62} fill="none">
              <animate attributeName="rx" values="160;175;160" dur="7s" repeatCount="indefinite"/>
            </ellipse>
            <ellipse cx={500} cy={450} rx={135} ry={48} fill="none">
              <animate attributeName="rx" values="128;142;128" dur="5.5s" repeatCount="indefinite"/>
            </ellipse>
          </g>
        </g>
      )}
      {spec.relief === 'desert' && (
        <g fill="#897A55" opacity={0.95}>
          <path d="M0,560 C120,520 240,600 360,560 C480,520 600,600 720,560 C840,520 920,600 1000,560 L1000,700 L0,700 Z" />
          {[...Array(25)].map((_,i)=>(
            <circle key={i} cx={Math.random()*1000} cy={540+Math.random()*60} r={2} fill="#fff" opacity={0.3}>
              <animate attributeName="cy" values="540;700" dur={`${3+Math.random()*4}s`} repeatCount="indefinite" />
              <animate attributeName="cx" values={`${Math.random()*1000};${Math.random()*1000}`} dur={`${5+Math.random()*4}s`} repeatCount="indefinite" />
            </circle>
          ))}
        </g>
      )}
      {spec.relief === 'forest' && (
        <g fill="#2f5d2f" opacity={0.95} style={{ transformOrigin: '500px 580px', animation: 'sway 6s ease-in-out infinite' }}>
          {[...Array(20)].map((_,i)=> <path key={i} d={`M${40+i*50},580 l22,-46 l22,46 z`} />)}
        </g>
      )}
      {spec.relief === 'grove' && (
        <g style={{ transformOrigin: '500px 560px', animation: 'sway 7s ease-in-out infinite' }}>
          {[...Array(14)].map((_,i)=> <circle key={i} cx={120+i*60} cy={560+(i%2?8:-8)} r={18} fill="#5f7a4f" stroke="#3f5536" />)}
        </g>
      )}
      {spec.relief === 'hall' && (
        <g fill="#a28758" stroke="#6e5836" strokeWidth={2} opacity={0.95}>
          <rect x={360} y={460} width={280} height={120} rx={10} />
          <path d="M340,460 L500,380 L660,460 Z" />
        </g>
      )}
      {spec.relief === 'town' && (
        <g fill="#b88a54" stroke="#815e31" strokeWidth={2}>
          {[...Array(10)].map((_,i)=> <rect key={i} x={140+i*80} y={520 - (i%3)*18} width={52} height={34} rx={4} />)}
        </g>
      )}
      {spec.relief === 'isletNear' && (
        <g>
          <ellipse cx={820} cy={600} rx={140} ry={30} fill="#a7b5c9" />
        </g>
      )}

      {/* Motifs */}
      {spec.motif === 'dragon' && (
        <g transform={`translate(${dragonPos.x} ${dragonPos.y})`}>
          <ellipse cx="0" cy="12" rx="12" ry="4" fill="#000" opacity="0.18"/>
          <g transform="scale(2)">
            {/* body + tail */}
            <path
              d="M-10,4 C-4,-6 8,-10 16,-6 C20,-2 16,6 8,8 C2,10 -2,10 -4,8 C-6,10 -10,10 -12,6 C-12,2 -12,2 -10,4 Z
                 M16,-6 C22,-8 30,-6 32,-2 C28,0 22,2 18,0"
              fill="url(#dragonScale)"
              stroke="#2a1b12" strokeWidth="1.4" strokeLinejoin="round"
            />
            {/* belly highlight */}
            <path d="M-2,6 C2,8 8,8 12,6" fill="none" stroke="#caa96b" strokeWidth="1" opacity="0.6"/>
      
            {/* wing with subtle flap */}
            <path id="wing"
              d="M-6,-2 q-14,-8 -22,6 q8,4 20,2 Z"
              fill="#3f2a1c" opacity="0.85">
              <animate attributeName="d"
                values="M-6,-2 q-14,-8 -22,6 q8,4 20,2 Z;
                        M-6,-2 q-12,-10 -20,4 q8,6 20,4 Z;
                        M-6,-2 q-14,-8 -22,6 q8,4 20,2 Z"
                dur="2.4s" repeatCount="indefinite"/>
            </path>
      
            {/* head + horn */}
            <path d="M0,-6 C6,-12 14,-10 16,-4 C14,-2 12,0 9,1 C8,-2 4,-4 0,-6 Z" fill="url(#dragonScale)" stroke="#2a1b12" strokeWidth="1.4"/>
            <path d="M12,-8 l4,-6 l2,6" fill="#d9c19a" stroke="#2a1b12" strokeWidth="0.8"/>
      
            {/* eye */}
            <circle cx="13" cy="-4" r="1.4" fill="#1b110b"/>
            <circle cx="13" cy="-4" r="0.6" fill="#fff" opacity="0.8"/>
      
            {/* fire breath on press */}
            {breath && (
              <g transform="translate(18,-4)" filter="url(#fireGlow)">
                <path d="M0,0 C22,-8 48,-6 70,0 C48,6 22,8 0,0 Z"
                      fill="url(#fireGrad)" opacity="0.9">
                  <animate attributeName="opacity" values="0.7;0.95;0.6" dur="0.35s" repeatCount="indefinite"/>
                  <animateTransform attributeName="transform" type="scale"
                    values="1 1; 1.15 1.05; 1 1" dur="0.35s" repeatCount="indefinite"/>
                </path>
                {/* flickers */}
                {[0,1,2].map(i=>(
                  <circle key={i} cx={30+i*10} cy={(-2+i)%3-1} r="2.2" fill="#fff6c1" opacity="0.8">
                    <animate attributeName="r" values="1.8;2.6;1.8" dur={`${0.28+0.05*i}s`} repeatCount="indefinite"/>
                    <animate attributeName="opacity" values="0.6;1;0.6" dur={`${0.3+0.06*i}s`} repeatCount="indefinite"/>
                  </circle>
                ))}
              </g>
            )}
          </g>
        </g>
      )}

      {spec.relief === 'pond' && (
        <g>
          <ellipse cx={500} cy={520} rx={230} ry={75} fill="#9fc0d3" stroke="#6a8ea1" strokeWidth={2}>
            <animate attributeName="rx" values="228;232;228" dur="7s" repeatCount="indefinite"/>
          </ellipse>
          <g stroke="#ffffff" opacity={0.22}>
            <ellipse cx={500} cy={520} rx={190} ry={58} fill="none">
              <animate attributeName="rx" values="184;196;184" dur="8s" repeatCount="indefinite"/>
            </ellipse>
            <ellipse cx={500} cy={520} rx={150} ry={45} fill="none">
              <animate attributeName="rx" values="144;156;144" dur="6s" repeatCount="indefinite"/>
            </ellipse>
          </g>
            {/* floating leaves */}
            {[...Array(6)].map((_,i)=>(
              <g key={i} opacity={0.85}>
                <ellipse cx={460+i*20} cy={500+i*6} rx={8} ry={5} fill="#5d8a5d">
                  <animate attributeName="cx" values={`${440+i*20};${520+i*20};${440+i*20}`} dur={`${10+i*1.2}s`} repeatCount="indefinite"/>
                  <animate attributeName="cy" values={`${500+i*6};${508+i*6};${500+i*6}`} dur={`${7+i*0.8}s`} repeatCount="indefinite"/>
                </ellipse>
              </g>
            ))}
            {/* a couple lotus blooms */}
            {[0,1].map((k)=>(
              <g key={k} transform={`translate(${560 + k*24} ${510 + k*10})`}>
                <circle r={5} fill="#ffd8e6">
                  <animate attributeName="r" values="4.8;5.4;4.8" dur="5.5s" repeatCount="indefinite"/>
                </circle>
              </g>
            ))}
        </g>
      )}

      {spec.motif === 'lotusRK' && (
        <g transform="translate(500 400)">
          {/* large lotus fallback */}
          <g fill="#ead0d6" stroke="#7d6a3c" strokeWidth={2}>
            <path d="M0,-120 C-28,-40 -20,0 0,20 C20,0 28,-40 0,-120 Z"/>
            <path d="M-70,-60 C-90,10 -40,20 0,30 C-5,12 -20,-6 -70,-60 Z"/>
            <path d="M70,-60 C20,-6 5,12 0,30 C40,20 90,10 70,-60 Z"/>
            <ellipse cx={0} cy={40} rx={110} ry={34}/>
          </g>
          {/* small RK silhouette */}
          <g transform="translate(0 5) scale(1.2)" fill="#2e2b25" opacity={0.95}>
            <circle cx={-20} cy={-20} r={12}/>
            <circle cx={20} cy={-24} r={12}/>
            <path d="M-28,0 q28,24 0,56 q-20,-12 -24,-28 q4,-16 24,-28 z"/>
            <path d="M12,0 q28,20 12,60 q-20,-12 -24,-28 q4,-16 12,-32 z"/>
            <rect x={8} y={-12} width={44} height={4} rx={2}/>
            <circle cx={0} cy={-12} r={48} fill="none" stroke="#bfa77a" strokeWidth={2} />
          </g>
          <g>
            <defs>
              <path id="rkRingPath" d={`M -150 0 A 150 150 0 1 1 150 0 A 150 150 0 1 1 -150 0`} />
            </defs>
            <animateTransform attributeName="transform" type="rotate" from="0 0 0" to="360 0 0" dur="40s" repeatCount="indefinite" />
            <text
              fontFamily="Georgia, 'Times New Roman', serif"
              fontSize={30}
              fontWeight={700}
              letterSpacing="0.9px"
              fill="#2a2419"
              stroke="#fff3c9"
              strokeWidth={2}
              paintOrder="stroke"
            >
              <textPath href="#rkRingPath" startOffset="0%">
                {MANTRA}
              </textPath>
            </text>
          </g>
        </g>
      )}

      {spec.motif === 'rkImage' && rkImage && (
        <g transform="translate(500 400)">
          {/* large lotus */}
          <g fill="#ead0d6" stroke="#7d6a3c" strokeWidth={2}>
            <path d="M0,-120 C-28,-40 -20,0 0,20 C20,0 28,-40 0,-120 Z"/>
            <path d="M-70,-60 C-90,10 -40,20 0,30 C-5,12 -20,-6 -70,-60 Z"/>
            <path d="M70,-60 C20,-6 5,12 0,30 C40,20 90,10 70,-60 Z"/>
            <ellipse cx={0} cy={40} rx={110} ry={34}/>
          </g>
          <g>
            <defs>
              <radialGradient id="rkHalo" cx="50%" cy="50%" r="60%">
                <stop offset="0%" stopColor="#ffefb0" stopOpacity="0.8"/>
                <stop offset="100%" stopColor="#ffefb0" stopOpacity="0"/>
              </radialGradient>
              <clipPath id="rkClip"><circle cx="0" cy="0" r="70"/></clipPath>
            </defs>
            <circle cx={0} cy={0} r={150} fill="url(#rkHalo)" />
            <image href={rkImage} x={-80} y={-80} width={160} height={160} preserveAspectRatio="xMidYMid slice" clipPath="url(#rkClip)"/>
          </g>
          <g>
            <defs>
              <path id="rkRingPath" d={`M -150 0 A 150 150 0 1 1 150 0 A 150 150 0 1 1 -150 0`} />
            </defs>
            <animateTransform attributeName="transform" type="rotate" from="0 0 0" to="360 0 0" dur="40s" repeatCount="indefinite" />
            <text
              fontFamily="Georgia, 'Times New Roman', serif"
              fontSize={30}
              fontWeight={700}
              letterSpacing="0.9px"
              fill="#2a2419"
              stroke="#fff3c9"
              strokeWidth={2}
              paintOrder="stroke"
            >
              <textPath href="#rkRingPath" startOffset="0%">
                {MANTRA}
              </textPath>
            </text>
          </g>
        </g>
      )}

      {spec.motif === 'towerClose' && (
        <g>
          {/* close foreground tower */}
          <g transform="translate(520 520)">
            <g fill="#b99a59" stroke="#6f5b33" strokeWidth={3}>
              <rect x={-80} y={-220} width={160} height={220} rx={6} />
              <path d="M-100,-220 L0,-280 L100,-220 Z" fill="#b39451" />
              <g>
                {[...Array(6)].map((_,i)=> (
                  <rect key={i} x={-72 + i*28} y={-230} width={18} height={18} />
                ))}
              </g>
              <rect x={-22} y={-60} width={44} height={80} rx={10} fill="#8b6b3f" />
              <rect x={-12} y={-140} width={24} height={30} rx={6} fill="#8b6b3f" />
            </g>
          </g>
          <g opacity={0.6} fill="#a7b5c9">
            <ellipse cx={200} cy={600} rx={120} ry={24} />
            <ellipse cx={860} cy={610} rx={160} ry={28} />
          </g>
        </g>
      )}
      {remainingText && (
        <text
          x="500" y="60" textAnchor="middle"
          fontSize="20" fontWeight="700"
          fill="#201c15"
          style={{ fontFamily: "sans-serif", letterSpacing: "0.5px" }}
        >
          {remainingText}
        </text>
      )}
    </svg>
  );
}

// ----------------- MAIN -----------------
export default function TerrainMap() {
  const [viewMode, setViewMode] = useState('map');
  const [selected, setSelected] = useState(null); // SKY when null on map
  // Alarm state: each zone can have its own timer
  const [alarms, setAlarms] = useState(() => {
    try { return JSON.parse(localStorage.getItem('inner_world_alarms') || '{}'); }
    catch { return {}; }
  });


  // Pan/zoom for map
  const [view, setView] = useState({ scale: 1, tx: 0, ty: 0 });
  const svgRef = useRef(null);
  const dragRef = useRef({ dragging: false, startX: 0, startY: 0, lastX: 0, lastY: 0, moved: 0 });
  const animRef = useRef(null);

  // Journals per place
  const [journal, setJournal] = useState({});
  const [input, setInput] = useState("");
  // Optional Radha–Krishna image (user-provided)
  const [rkImage, setRkImage] = useState(null);
  // force renders so countdowns update even when map is idle
  const [, forceRender] = useState(0);


  const log = (zoneKey, message, role) => {
    setJournal((J) => {
      const prev = J[zoneKey] || [];
      return { ...J, [zoneKey]: [...prev, { role, text: message, ts: Date.now() }] };
    });
  };

  // Helpers
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const toSvgPoint = (clientX, clientY) => {
    const rect = svgRef.current.getBoundingClientRect();
    const cx = ((clientX - rect.left) / rect.width) * 1000;
    const cy = ((clientY - rect.top) / rect.height) * 700;
    return { cx, cy };
  };

  const applyZoom = (newScale, cx, cy) => {
    const s = clamp(newScale, 0.8, 3.2);
    const { scale, tx, ty } = view;
    const wx = (cx - tx) / scale;
    const wy = (cy - ty) / scale;
    const ntx = cx - wx * s;
    const nty = cy - wy * s;
    setView({ scale: s, tx: ntx, ty: nty });
  };

  // Map interactions
  const onWheel = (e) => { e.preventDefault(); const { cx, cy } = toSvgPoint(e.clientX, e.clientY); applyZoom(view.scale * (e.deltaY < 0 ? 1.12 : 0.89), cx, cy); };
  const onPointerDown = (e) => { const { clientX, clientY } = e; dragRef.current = { dragging: true, startX: clientX, startY: clientY, lastX: clientX, lastY: clientY, moved: 0 }; e.currentTarget.setPointerCapture(e.pointerId); };
  const onPointerMove = (e) => { if (!dragRef.current.dragging) return; const dxC = e.clientX - dragRef.current.lastX; const dyC = e.clientY - dragRef.current.lastY; dragRef.current.lastX = e.clientX; dragRef.current.lastY = e.clientY; dragRef.current.moved += Math.abs(dxC)+Math.abs(dyC); const rect = svgRef.current.getBoundingClientRect(); const dx = (dxC/rect.width)*1000; const dy = (dyC/rect.height)*700; setView((v)=>({...v, tx:v.tx+dx, ty:v.ty+dy})); };
  const onPointerUp = (e) => { if (dragRef.current.dragging) { dragRef.current.dragging=false; e.currentTarget.releasePointerCapture(e.pointerId); } };

  const zoomHome = () => setView({ scale: 1, tx: 0, ty: 0 });

  const centerTo = (key, targetScale = 1.85, ms = 420) => {
    const p = POS[key];
    if (!p) return;
    const start = performance.now();
    const from = { ...view };
    const to = { s: targetScale, tx: 500 / targetScale - p.x, ty: 350 / targetScale - p.y };
    const step = (t) => {
      const k = Math.min(1, (t - start) / ms);
      const ease = 1 - Math.pow(1 - k, 3);
      const s = from.scale + (to.s - from.scale) * ease;
      const tx = from.tx + (to.tx - from.tx) * ease;
      const ty = from.ty + (to.ty - from.ty) * ease;
      setView({ scale: s, tx, ty });
      if (k < 1) animRef.current = requestAnimationFrame(step);
    };
    if (animRef.current) cancelAnimationFrame(animRef.current);
    animRef.current = requestAnimationFrame(step);
  };

  useEffect(() => {
    const id = setInterval(() => {
      forceRender(v => v + 1); // re-render ~2 Hz
    }, 500);
    return () => clearInterval(id);
  }, []);

  useEffect(() => {
    const onKey = (e) => { if (e.key === "Escape") { setViewMode('map'); setSelected(null); zoomHome(); } };
    window.addEventListener("keydown", onKey);

    // Load persisted state
    try {
      const j = localStorage.getItem('inner_world_journal'); if (j) setJournal(JSON.parse(j));
      const rk = localStorage.getItem('inner_world_rkImage'); if (rk) setRkImage(rk);
    } catch {}

    return () => { window.removeEventListener("keydown", onKey); if (animRef.current) cancelAnimationFrame(animRef.current); };
  }, []);

  // Persist journal and image
  useEffect(() => { try { localStorage.setItem('inner_world_journal', JSON.stringify(journal)); } catch {} }, [journal]);
  useEffect(() => { try { if (rkImage) localStorage.setItem('inner_world_rkImage', rkImage); } catch {} }, [rkImage]);
  // Persist alarms in localStorage
  useEffect(() => {
    try { localStorage.setItem('inner_world_alarms', JSON.stringify(alarms)); }
    catch {}
  }, [alarms]);


  const handleSelect = (z) => {
    if (dragRef.current.moved > 6) { dragRef.current.moved = 0; return; }
    setSelected(z);
    centerTo(z);
    setTimeout(() => setViewMode('scene'), 180);
    if (!journal[z] || journal[z].length === 0) {
      const first = DETAILS[z].bullets?.[0] || "Welcome. What would you like to do here?";
      log(z, first, 'guide');
    }
  };

  const info = selected ? DETAILS[selected] : null;
  // ---- ALARM HELPERS + AUTO TICK ----
  const nowTs = () => Date.now();

  const remainingMs = (zoneKey) => {
    const a = alarms[zoneKey];
    if (!a || !a.active || !a.target) return null;
    return a.target - nowTs();
  };

  const fmt = (tms) => {
    if (tms == null) return '--:--';
    const s = Math.max(0, Math.floor(tms/1000));
    const m = Math.floor(s/60), r = s % 60;
    return `${String(m).padStart(2,'0')}:${String(r).padStart(2,'0')}`;
  };

  // start a countdown that begins immediately
  const startTimer = (zoneKey, minutes, label='') => {
    const t = nowTs() + Math.max(1, Math.floor(minutes*60))*1000;
    setAlarms(A => ({ ...A, [zoneKey]: { target:t, label, active:true, fired:false }}));
  };

  // schedule for a clock time today/tomorrow
  const scheduleAtClock = (zoneKey, hh, mm, label='') => {
    const d = new Date(); d.setSeconds(0,0); d.setHours(hh, mm, 0, 0);
    if (d.getTime() <= nowTs()) d.setTime(d.getTime() + 86400000);
    setAlarms(A => ({ ...A, [zoneKey]: { target:d.getTime(), label, active:true, fired:false }}));
  };

  const pauseTimer = (zoneKey) => {
    const a = alarms[zoneKey]; if (!a || !a.active) return;
    const rem = Math.max(0, (a.target||0) - Date.now());
    setAlarms(A => ({ ...A, [zoneKey]: { ...a, active:false, pausedRemaining: rem } }));
  };

  const resumeTimer = (zoneKey) => {
    const a = alarms[zoneKey]; if (!a || a.active) return;
    const rem = Math.max(0, a.pausedRemaining||0);
    setAlarms(A => ({ ...A, [zoneKey]: { ...a, target: Date.now() + rem, active:true, pausedRemaining: undefined } }));
  };
  
  const clearTimer = (zoneKey) => setAlarms(A => { const B={...A}; delete B[zoneKey]; return B; });

  // auto ticker: no need to press Resume; this runs globally
  useEffect(() => {
    const id = setInterval(() => {
      setAlarms(A => {
        let changed = false; const B = { ...A };
        for (const k of Object.keys(B)) {
          const a = B[k];
          if (!a || !a.active || !a.target) continue;
          if (a.target - nowTs() <= 0 && !a.fired) {
            playBeep(); playBeep();
            log(k, `⏰ Alarm: ${a.label || DETAILS[k]?.title || k}`, 'guide');
            B[k] = { ...a, active:false, fired:true };
            changed = true;
          }
        }
        return changed ? B : A;
      });
    }, 500);
    return () => clearInterval(id);
  }, []);

  const sendMessage = () => {
    const text = input.trim(); if (!text) return; setInput("");
    const zone = selected || 'SKY';
    log(zone, text, 'user');
    let reply = "";
    if (/\b(done|finished|complete|completed)\b/i.test(text)) {
      reply = "Nice! Log one insight and pick the next tiny step.";
    } else if (selected && DETAILS[selected]?.bullets) {
      const existing = (journal[zone]||[]).filter(m=>m.role==='guide').length;
      const seq = DETAILS[selected].bullets;
      reply = seq[Math.min(existing, seq.length-1)];
    } else {
      reply = "You are in the Sky. Pick a place to descend.";
    }
    log(zone, reply, 'guide');
  };

  const zoomBy = (factor) => applyZoom(view.scale * factor, 500, 350);

  return (
    <div className="w-full select-none">
      <style>{`
        @keyframes floatY { 0%{transform:translateY(0)} 50%{transform:translateY(-4px)} 100%{transform:translateY(0)} }
        @keyframes sway { 0%{transform:rotate(-1deg)} 50%{transform:rotate(1deg)} 100%{transform:rotate(-1deg)} }
        @keyframes pulseGlow { 0%{opacity:0.18; r:22} 50%{opacity:0.38; r:26} 100%{opacity:0.18; r:22} }
        @keyframes drift { 0%{transform:translateX(-120px)} 100%{transform:translateX(1120px)} }
        @keyframes shimmer { 0%{opacity:0.0} 50%{opacity:0.25} 100%{opacity:0.0} }
        @keyframes waveX { 0%{transform:translateX(0)} 100%{transform:translateX(140px)} }
      `}</style>
      {/* TOP: Map or Scene */}
      <div className="relative w-full h-[620px] rounded-lg overflow-hidden">
        {viewMode === 'map' && (
          <div className="absolute right-3 top-3 z-10 flex gap-2">
            <button onClick={() => zoomBy(1/1.15)} className="rounded-md bg-amber-50/90 px-3 py-1 text-sm font-semibold text-stone-800 shadow border border-amber-900/20 hover:bg-amber-100">−</button>
            <button onClick={() => zoomBy(1.15)} className="rounded-md bg-amber-50/90 px-3 py-1 text-sm font-semibold text-stone-800 shadow border border-amber-900/20 hover:bg-amber-100">+</button>
            <button onClick={() => { setSelected(null); zoomHome(); }} className="rounded-md bg-amber-50/90 px-3 py-1 text-sm font-semibold text-stone-800 shadow border border-amber-900/20 hover:bg-amber-100">Reset (Sky)</button>
          </div>
        )}

        {viewMode === 'map' && (
          <svg
            ref={svgRef}
            viewBox="0 0 1000 700"
            preserveAspectRatio="xMidYMid slice"
            width="100%"
            height="100%"
            onWheel={onWheel}
            onPointerDown={onPointerDown}
            onPointerMove={onPointerMove}
            onPointerUp={onPointerUp}
            onDoubleClick={(e) => { const { cx, cy } = toSvgPoint(e.clientX, e.clientY); applyZoom(view.scale * 1.2, cx, cy); }}
            style={{ cursor: dragRef.current.dragging ? "grabbing" : "grab", touchAction: "none" }}
          >
            <defs>
              <radialGradient id="paperGrad" cx="50%" cy="45%" r="80%"><stop offset="0%" stopColor="#eed9b7" /><stop offset="70%" stopColor="#d9b989" /><stop offset="100%" stopColor="#c79f6f" /></radialGradient>
              <filter id="paperNoise"><feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" seed="4" result="turb" /><feColorMatrix type="saturate" values="0.2" /><feBlend mode="multiply" in2="SourceGraphic" /></filter>
              <filter id="coastRipple"><feTurbulence type="fractalNoise" baseFrequency="0.015" numOctaves="3" seed="2" result="t" /><feDisplacementMap in="SourceGraphic" in2="t" scale="6" /></filter>
            </defs>
            <rect x={0} y={0} width={1000} height={700} fill="url(#paperGrad)" filter="url(#paperNoise)" />

            {/* Zoomable group */}
            <g transform={`translate(${view.tx} ${view.ty}) scale(${view.scale})`}>
              {/* ocean */}
              <g opacity={0.35}><path d="M140,640 C260,700 420,690 520,650 C700,590 860,560 920,520 C980,480 980,420 920,380 C870,346 820,310 740,300 C680,292 660,260 600,240 C520,214 420,220 360,250 C300,280 250,300 200,330 C150,360 120,420 120,470 C120,560 80,600 140,640 Z" fill="#8fb3c2" filter="url(#coastRipple)" /></g>
              {/* island */}
              <path d="M180,600 C300,660 460,650 560,610 C740,550 880,520 920,480 C960,440 960,400 900,360 C850,330 800,300 720,290 C660,282 640,250 580,230 C500,204 400,210 340,240 C280,270 230,290 180,320 C130,350 100,410 100,460 C100,550 60,590 120,630 Z" fill="#9bad6b" stroke="#5a5e3d" strokeWidth={3} />
              {/* Svarūpadīpa lake + lotus */}
              <g>
                <ellipse cx={520} cy={360} rx={110} ry={70} fill="#9fb7a0" stroke="#445a4a" strokeWidth={2} />
                <ellipse cx={520} cy={360} rx={95} ry={55} fill="#b2c6b4" stroke="#445a4a" strokeWidth={1} />
                <g transform="translate(520 360)">
                  <g fill="#caa96b" stroke="#7d6a3c" strokeWidth={1.6}>
                    <path d="M0,-32 C-8,-10 -6,0 0,6 C6,0 8,-10 0,-32 Z" />
                    <path d="M-16,-20 C-22,0 -14,6 0,10 C-2,2 -6,-4 -16,-20 Z" />
                    <path d="M16,-20 C6,-4 2,2 0,10 C14,6 22,0 16,-20 Z" />
                    <ellipse cx={0} cy={12} rx={26} ry={10} />
                  </g>
                </g>
              </g>
              {/* mountains */}
              <g><path d="M710,280 L730,250 L750,285 L770,255 L790,285" fill="#b7a27a" stroke="#7d6a3c" strokeWidth={2} /><path d="M720,285 L740,258 L755,290" fill="#cbb88d" stroke="#8b774a" strokeWidth={1} /></g>
              {/* forests */}
              <g fill="#6a824f" opacity={0.85}><path d="M600,220 C640,240 660,260 670,290 C640,300 610,300 590,280 C580,260 585,240 600,220 Z" /><path d="M230,180 C270,200 290,230 300,250 C260,260 230,250 220,230 C215,210 220,195 230,180 Z" /><path d="M260,420 C290,440 310,450 330,460 C300,480 270,480 255,465 C245,455 248,438 260,420 Z" /></g>
              {/* desert tint */}
              <path d="M520,520 C600,540 640,560 660,600 C600,610 540,600 510,580 C495,565 500,545 520,520 Z" fill="#c9b17e" opacity={0.8} stroke="#8d7a52" />
              {/* coast ripples */}
              <g fill="none" stroke="#6d8d99" opacity={0.55} filter="url(#coastRipple)"><path d="M160,630 C300,690 460,680 560,640 C720,586 870,560 910,520" strokeWidth={2} /><path d="M140,650 C280,710 470,700 580,660 C740,600 880,570 930,530" strokeWidth={1.2} /></g>
              {/* islet + far tower */}
              <g><path d="M890,395 C900,388 910,388 920,395 C915,402 895,402 890,395 Z" fill="#8d7a52" /><g transform="translate(905 380)" fill="#b99a59" stroke="#6f5b33" strokeWidth={1}><rect x={-3} y={-8} width={6} height={12} /><path d="M-6,-8 L0,-16 L6,-8 Z" /></g></g>

              {/* interactive labels */}
              {ZONES.map((z) => {
                const p = POS[z.key];
                return (
                  <g key={z.key}
                     onClick={() => { setSelected(z.key); setTimeout(()=>setViewMode('scene'), 150); if (!journal[z.key]||journal[z.key].length===0){ const first = DETAILS[z.key].bullets?.[0] || 'Welcome'; log(z.key, first, 'guide'); } }}
                     onPointerDown={(e)=>e.stopPropagation()}
                     role="button" tabIndex={0} aria-label={`Enter ${z.name}`} onKeyDown={(e)=>{ if(e.key==='Enter' || e.key===' ') { e.preventDefault(); e.stopPropagation(); setSelected(z.key); setTimeout(()=>setViewMode('scene'), 150); if (!journal[z.key]||journal[z.key].length===0){ const first = DETAILS[z.key].bullets?.[0] || 'Welcome'; log(z.key, first, 'guide'); } } }}>
                    <TerrainGlyph x={p.x} y={p.y} terrain={z.terrain} />
                    <Label x={p.x} y={p.y + 28} text={z.name} />
                    {/* Show countdown if active */}
                    {remainingMs(z.key) != null && (
                      <text x={p.x} y={p.y-34} textAnchor="middle" fontSize={12} fontWeight={700} fill="#2a2419">
                        {fmt(remainingMs(z.key))}
                      </text>
                    )}
                  </g>
                );
              })}
            </g>
          </svg>
        )}

        {/* Scene VIEW with cross‑fade */}
        {viewMode === 'scene' && selected && (
          <div className="absolute inset-0 animate-[fadeIn_280ms_ease-out]">
            <style>{`@keyframes fadeIn{from{opacity:0;transform:scale(1.02)} to{opacity:1;transform:scale(1)}}`}</style>
            <SceneImage zoneKey={selected} rkImage={rkImage} remainingText={fmt(remainingMs(selected))} />
            <div className="absolute left-3 top-3 flex items-center gap-2">
              <div className="rounded bg-white/70 px-3 py-1 text-sm font-semibold shadow">{DETAILS[selected].title}</div>
              {selected==='Svarupadipa' && (
                <label className="rounded bg-white/80 px-3 py-1 text-xs font-semibold shadow border border-amber-900/20 hover:bg-white cursor-pointer">
                  Set Radha–Krishna image
                  <input type="file" accept="image/*" className="hidden" onChange={(e)=>{ const f=e.target.files?.[0]; if(!f) return; const r=new FileReader(); r.onload=()=>setRkImage(r.result); r.readAsDataURL(f); }} />
                </label>
              )}
              <button onClick={() => { setViewMode('map'); setSelected(null); zoomHome(); }} className="rounded bg-amber-50/90 px-3 py-1 text-sm font-semibold shadow border border-amber-900/20 hover:bg-amber-100">Back to Sky</button>
            </div>
            <div className="absolute right-3 top-3 w-64 rounded-lg bg-white/85 p-3 shadow border border-amber-900/20 text-sm">
              <div className="font-bold mb-2">Timer — {DETAILS[selected]?.title?.split(' — ')[0]}</div>

              {/* quick presets */}
              <div className="flex gap-2 mb-2">
                <button onClick={()=>startTimer(selected,2,'2m')} className="px-2 py-1 rounded border hover:bg-amber-50">+2m</button>
                <button onClick={()=>startTimer(selected,5,'5m')} className="px-2 py-1 rounded border hover:bg-amber-50">+5m</button>
                <button onClick={()=>startTimer(selected,10,'10m')} className="px-2 py-1 rounded border hover:bg-amber-50">+10m</button>
              </div>

              {/* custom minutes */}
              <div className="mb-2 grid grid-cols-3 gap-2">
                <input id="imMin" type="number" min="1" max="600" placeholder="min"
                      className="col-span-2 rounded border px-2 py-1"
                      onKeyDown={(e)=>{ if(e.key==='Enter'){ const v=parseInt(e.currentTarget.value||'0',10); if(v>0) { startTimer(selected, v, `${v}m`); e.currentTarget.value=''; }}}} />
                <button onClick={()=>{ const el=document.getElementById('imMin'); if(el && el.value){ const v=parseInt(el.value,10); if(v>0){ startTimer(selected, v, `${v}m`); el.value=''; }}}}
                        className="rounded border px-2 py-1 hover:bg-amber-50">Start</button>
              </div>

              {/* schedule at clock time */}
              <div className="mb-2 flex items-center gap-2">
                <input id="imHH" type="number" min="0" max="23" placeholder="hh" className="w-14 rounded border px-2 py-1" />
                <span>:</span>
                <input id="imMM" type="number" min="0" max="59" placeholder="mm" className="w-14 rounded border px-2 py-1" />
                <button onClick={()=>{
                  const hh=parseInt(document.getElementById('imHH')?.value||'0',10);
                  const mm=parseInt(document.getElementById('imMM')?.value||'0',10);
                  if(Number.isFinite(hh) && Number.isFinite(mm)) scheduleAtClock(selected, hh, mm, 'clock');
                }} className="rounded border px-2 py-1 hover:bg-amber-50">At time</button>
              </div>

              <div className="text-stone-700 mb-2">Remaining: <b>{fmt(remainingMs(selected))}</b></div>

              <div className="flex gap-2">
                <button onClick={()=>resumeTimer(selected)} className="px-2 py-1 rounded border hover:bg-amber-50">Resume</button>
                <button onClick={()=>pauseTimer(selected)} className="px-2 py-1 rounded border hover:bg-amber-50">Pause</button>
                <button onClick={()=>clearTimer(selected)} className="px-2 py-1 rounded border hover:bg-amber-50 text-red-700">Clear</button>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* BOTTOM: Journal Chat */}
      <div className="mt-3 rounded-xl border border-amber-900/30 bg-[#f8f3e6] p-4 shadow-sm">
        <div className="text-lg font-bold text-stone-800 mb-1">
          {viewMode === 'map' ? 'Sky — choose a place' : DETAILS[selected]?.title}
        </div>
        <div className="max-h-56 overflow-y-auto space-y-2 pr-1">
          {(journal[selected || 'SKY'] || []).map((m, idx) => (
            <div key={idx} className={`text-sm ${m.role==='guide' ? 'text-emerald-800' : 'text-stone-900'}`}>
              <span className="font-semibold mr-1">{m.role==='guide' ? 'Guide' : 'You'}:</span>
              <span>{m.text}</span>
            </div>
          ))}
          {viewMode === 'map' && (journal['SKY']||[]).length===0 && (
            <div className="text-sm text-stone-600">You are in the Sky. Click a place to descend.</div>
          )}
        </div>
        <div className="mt-3 flex gap-2">
          <input
            value={input}
            onChange={(e)=>setInput(e.target.value)}
            onKeyDown={(e)=>{ if(e.key==='Enter') sendMessage(); }}
            className="flex-1 rounded-md border px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-amber-300 bg_white"
            placeholder={viewMode==='map' ? 'Sky: jot a thought or pick a place…' : 'Journal here… say "done" when you complete a task'}
          />
          <button onClick={sendMessage} className="rounded-md bg-amber-600 text-white px-4 py-2 text-sm font-semibold hover:bg-amber-700">Send</button>
        </div>
      </div>

      <div className="mt-2 text-xs text-stone-600">Tip: In map view you are in <b>Sky</b>. Drag to pan, scroll to zoom, double‑click to zoom in, use Reset/Back to Sky or Esc to return.</div>
    </div>
  );
}

// ----------------- SELF TESTS -----------------
(() => {
  try {
    console.assert(Array.isArray(ZONES) && ZONES.length === 10, "TEST: need 10 zones");
    ZONES.forEach((z) => {
      const p = POS[z.key];
      console.assert(p && Number.isFinite(p.x) && Number.isFinite(p.y), `TEST: missing position for ${z.key}`);
      const d = DETAILS[z.key];
      console.assert(d && d.title && d.icon !== undefined, `TEST: details for ${z.key}`);
      console.assert(p.x >= 0 && p.x <= 1000 && p.y >= 0 && p.y <= 700, `TEST: ${z.key} pos out of bounds`);
    });
    const countKeys = (obj) => Object.keys(obj).length;
    console.assert(countKeys(POS) === 10 && countKeys(DETAILS) === 10, 'TEST: key counts should match zones');
    const j = {}; const push=(zone,msg,role)=>{ j[zone]=[...(j[zone]||[]),{role,text:msg}]; };
    push('SKY','hello','user'); push('SKY','You are in the Sky.','guide');
    console.assert(j['SKY'].length===2, 'TEST: journal basic');
    const mantraSample = (" हरे कृष्ण हरे कृष्ण").trim();
    console.assert(mantraSample.length > 0, 'TEST: mantra non-empty');
  } catch {}
})();
