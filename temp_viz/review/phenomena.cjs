module.exports = function addPhenomena(html) {
  function rep(from, to) {
    if (!html.includes(from)) throw Error('Phenomena anchor missing: ' + from.slice(0, 95));
    html = html.replace(from, to);
  }
  function shader(name, transform) {
    const start = html.indexOf('const ' + name + ' = `');
    const end = html.indexOf('`;', start) + 2;
    if (start < 0 || end < start) throw Error('Phenomena shader missing: ' + name);
    html = html.slice(0, start) + transform(html.slice(start, end)) + html.slice(end);
  }

  // 1. Edition badge & styling for Loop button, Δ Surface toggle, and Sound button
  rep('<span class="edition">Luminous edition / 02</span>', '<span class="edition">Luminous edition / 03</span>');
  rep('</style>', `
/* Iteration 03: Living 32°F freeze front, tactile thermal plumes, Δ Surface, loop & thermo-acoustics */
#loopPlay{flex:none;width:28px;height:28px;border-radius:50%;border:1px solid var(--line);background:var(--panel);color:var(--ink-mute);cursor:pointer;display:grid;place-items:center;font-size:12px;line-height:1;padding:0;transition:border-color .16s,color .16s}
#loopPlay:hover{color:var(--ink);border-color:#2b3947}
#loopPlay[aria-pressed=true]{color:var(--accent);border-color:var(--accent-dim)}
body.delta-mode #comparison{display:none!important}
#freeze.zero::after{content:"0° Δ"}
#tools{max-width:460px}
@media(min-width:901px) and (max-width:1350px){#tools{max-width:340px}}
@media(max-width:900px){#loopPlay{width:26px;height:26px;font-size:11px}}
</style>`);

  // 2. Controls markup: Loop button on rail, Δ Surface in compareBar, ♪ Sound in tools
  rep(
    '<button id="play" aria-label="Play the record"><svg id="playIcon" viewBox="0 0 12 12"><path d="M2 1l8 5-8 5z"/></svg></button>',
    '<button id="play" aria-label="Play the record"><svg id="playIcon" viewBox="0 0 12 12"><path d="M2 1l8 5-8 5z"/></svg></button><button id="loopPlay" type="button" aria-pressed="true" aria-label="Loop playback continuously" title="Continuous seasonal breathing loop">↻</button>'
  );
  rep(
    '<div class="compare-actions"><button class="tb" id="centerCompare" title="Center divider">50 / 50</button><button class="tb" id="closeCompare">Done</button></div>',
    '<div class="compare-actions"><button class="tb" id="deltaCompare" aria-pressed="false" title="Sculpt 3D seasonal change (B minus A)">Δ Map</button><button class="tb" id="centerCompare" title="Center divider">50 / 50</button><button class="tb" id="closeCompare">Done</button></div>'
  );
  rep(
    '<button class="tb" id="btnLook">Look</button>',
    '<button class="tb" id="btnLook">Look</button><button class="tb" id="btnSound" aria-pressed="false" title="Toggle procedural thermo-acoustic sound">♪</button>'
  );

  // 3. Extend look & cmp state
  rep(
    'const look = {radiance:0.65, atmosphere:0.65, flow:0.8, motion:!RM};',
    'const look = {radiance:0.65, atmosphere:0.65, flow:0.8, freeze:1.0, motion:!RM};'
  );
  rep(
    'const cmp={active:false,a:"",b:"",split:0.5,left:null,right:null,stamp:"",hoverKey:""};',
    'const cmp={active:false,a:"",b:"",split:0.5,delta:false,deltaCache:null,left:null,right:null,stamp:"",hoverKey:""};'
  );

  // 4. Phase-transition 32°F freeze front & material roughness in terrainFS
  shader('terrainFS', s => s
    .replace('uniform float uRelief, uHover, uIso, uTMin, uTSpan, uUnder;', 'uniform float uRelief, uHover, uIso, uTMin, uTSpan, uUnder, uFreeze, uDeltaMode;')
    .replace('  float roughness=0.40, a2=pow(roughness,4.0);', `  float degRaw = uTMin + vT*uTSpan;
  float frost = uDeltaMode > 0.5 ? 0.0 : (1.0 - smoothstep(24.0, 33.5, degRaw)) * clamp(uFreeze, 0.0, 1.5);
  float heatMat = uDeltaMode > 0.5 ? 0.0 : smoothstep(82.0, 98.0, degRaw);
  float roughness = mix(0.42, 0.21, clamp(frost, 0.0, 1.0));
  roughness = mix(roughness, 0.55, heatMat);
  float a2=pow(roughness,4.0);`)
    .replace('  vec3 fresnel=vec3(0.035)+(1.0-vec3(0.035))*pow(1.0-max(dot(H,V),0.0),5.0);', '  vec3 f0 = mix(vec3(0.035), vec3(0.058, 0.066, 0.075), clamp(frost, 0.0, 1.0));\n  vec3 fresnel=f0+(1.0-f0)*pow(1.0-max(dot(H,V),0.0),5.0);')
    .replace('  col = mix(col, col*0.58 + vec3(0.02,0.03,0.04), line*dense*uIso*0.8);', `  col = mix(col, col*0.58 + vec3(0.02,0.03,0.04), line*dense*uIso*0.8);
  // Phase-transition filament: 32°F crystalline freeze front (or 0° no-change contour in Δ Map mode)
  float targetDeg = uDeltaMode > 0.5 ? 0.0 : 32.0;
  float fwDeg = max(fwidth(degF), 1e-4);
  float dPhase = abs(degF - targetDeg);
  float fGate = (1.0 - smoothstep(3.4, 8.8, fwDeg)) * uIso * uFreeze;
  float fCore = (1.0 - smoothstep(0.0, 1.65, dPhase / fwDeg)) * fGate;
  float fHalo = exp(-dPhase / max(fwDeg * 4.0, 0.85)) * fGate;
  if (uDeltaMode < 0.5) {
    float rime = smoothstep(33.0, 25.0, degF) * exp(-max(32.0 - degF, 0.0) / 5.5) * clamp(uFreeze, 0.0, 1.2);
    col += vec3(0.07, 0.16, 0.24) * rime * 0.36;
  }
  vec3 phaseCol = uDeltaMode > 0.5 ? vec3(0.95, 0.86, 0.62) : vec3(0.80, 0.96, 1.00);
  vec3 haloCol  = uDeltaMode > 0.5 ? vec3(0.45, 0.34, 0.14) : vec3(0.16, 0.44, 0.60);
  col = mix(col, phaseCol, clamp(fCore * 0.88, 0.0, 1.0));
  col += haloCol * fHalo * 0.42;
  emission += vec4(phaseCol * (fCore * 0.68 + fHalo * 0.20), clamp(fCore * 0.85, 0.0, 1.0));`)
  );

  // 5. Slope-coupled thermal wind in background convection (partVS)
  shader('partVS', s => s
    .replace('  float t = fieldAt(home);', `  float t = fieldAt(home);
  float gx = fieldAt(home + vec2(0.018, 0.0)) - fieldAt(home - vec2(0.018, 0.0));
  float gz = fieldAt(home + vec2(0.0, 0.018)) - fieldAt(home - vec2(0.0, 0.018));
  vec2 slope = clamp(vec2(gx, gz) * 2.4, vec2(-0.12), vec2(0.12));`)
    .replace('  float h = fract(ph*7.13 + uTime*rise);\n  float y = t*uRelief + h*uCeil;\n  vec3 w = vec3(home.x, y, home.y);', `  float h = fract(ph*7.13 + uTime*rise);
  home += slope * h * 0.28;
  t = fieldAt(home);
  float y = t*uRelief + h*uCeil;
  vec3 w = vec3(home.x, y, home.y);`)
    .replace('vec4 ahead = uVP*vec4(w+vec3(drift.x*0.01,0.025,drift.y*0.01),1.0);', 'vec4 ahead = uVP*vec4(w+vec3(drift.x*0.01+slope.x*0.028,0.025,drift.y*0.01+slope.y*0.028),1.0);')
  );

  // 6. Optical glass prism bevel along the A/B split curtain in compFS + Plume shaders
  shader('compFS', s => s
    .replace('uniform float uBloom, uTime, uGrain, uVig, uExp;', 'uniform float uBloom, uTime, uGrain, uVig, uExp, uSplitPx;')
    .replace('  vec3 c=antialias(vUv);', `  vec2 uvSample = vUv;
  float splitGlow = 0.0;
  if (uSplitPx > 0.0) {
    float dx = gl_FragCoord.x - uSplitPx;
    float bevel = exp(-(dx*dx) / 52.0);
    uvSample.x += sign(dx) * bevel * (1.8 / max(uResolution.x, 1.0));
    splitGlow = exp(-(dx*dx) / 14.0) * 0.14;
  }
  vec3 c=antialias(uvSample);
  c += vec3(0.45, 0.82, 0.96) * splitGlow;`)
  );

  rep('const quadVS =', `const plumeVS = \`#version 300 es
precision highp float;
layout(location=0) in vec2 aCorner;
layout(location=1) in vec4 aSegA; // x0, y0, z0, alpha0
layout(location=2) in vec4 aSegB; // x1, y1, z1, temp01
uniform mat4 uVP;
uniform vec2 uRes;
uniform float uWidth;
\${AIR_UNI}
\${AIR_DEPTH}
out float vSide; out float vAlpha; out float vTemp;
void main(){
  vec3 wa = aSegA.xyz, wb = aSegB.xyz;
  vec4 ca = uVP * vec4(wa, 1.0), cb = uVP * vec4(wb, 1.0);
  vec4 c = mix(ca, cb, aCorner.x);
  vec2 sa = ca.xy / max(ca.w, 1e-4) * uRes, sb = cb.xy / max(cb.w, 1e-4) * uRes;
  vec2 dir = sb - sa;
  float len = length(dir);
  dir = len > 1e-5 ? dir / len : vec2(0.0, 1.0);
  vec2 nrm = vec2(-dir.y, dir.x);
  float taper = aSegA.w;
  c.xy += nrm * aCorner.y * uWidth * (0.45 + 0.75 * taper) * c.w / uRes;
  vSide = aCorner.y;
  vAlpha = taper * airTrans(mix(wa, wb, aCorner.x));
  vTemp = aSegB.w;
  gl_Position = c;
}\`;

const plumeFS = \`#version 300 es
precision highp float;
in float vSide; in float vAlpha; in float vTemp;
uniform float uFreeze01;
layout(location=0) out vec4 o;
layout(location=1) out vec4 emission;
void main(){
  float prof = exp(-vSide * vSide * 3.2) * (1.0 - smoothstep(0.72, 1.0, abs(vSide)));
  float cold = 1.0 - smoothstep(uFreeze01 - 0.04, uFreeze01 + 0.06, vTemp);
  vec3 warmCol = mix(vec3(0.52, 0.86, 0.98), vec3(1.00, 0.74, 0.32), smoothstep(uFreeze01, 0.88, vTemp));
  vec3 iceCol  = vec3(0.42, 0.88, 1.00);
  vec3 col = mix(warmCol, iceCol, cold);
  float a = prof * vAlpha * 0.42;
  o = vec4(col * a, a);
  emission = vec4(col * a * 1.85, a);
}\`;

const quadVS =`);

  // 7. Plume VAO allocation in init()
  rep('let pTerrain, pLine, pSkirt, pStation, pPart, pBright, pBlur, pComp;', 'let pTerrain, pLine, pSkirt, pStation, pPart, pPlume, pBright, pBlur, pComp;');
  rep('let vaoTerrain, vaoLineIn, vaoLineOut, vaoSkirt, vaoStation, vaoPart, vaoQuad;', 'let vaoTerrain, vaoLineIn, vaoLineOut, vaoSkirt, vaoStation, vaoPart, vaoPlume, vaoQuad;\nlet bufPlume = null, nPlumeSeg = 0;\nconst PLUME_MAX = 56, PLUME_PTS = 8, plumeData = new Float32Array(PLUME_MAX * (PLUME_PTS - 1) * 8);');
  rep('  pPart    = mkProg(partVS, partFS, "particle");', '  pPart    = mkProg(partVS, partFS, "particle");\n  pPlume   = mkProg(plumeVS, plumeFS, "plume");');
  rep('  vaoQuad = gl.createVertexArray();', `  vaoPlume = gl.createVertexArray();
  gl.bindVertexArray(vaoPlume);
  gl.bindBuffer(gl.ARRAY_BUFFER, cornerBuf);
  gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  bufPlume = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, bufPlume);
  gl.bufferData(gl.ARRAY_BUFFER, plumeData.byteLength, gl.DYNAMIC_DRAW);
  gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 4, gl.FLOAT, false, 32, 0); gl.vertexAttribDivisor(1, 1);
  gl.enableVertexAttribArray(2); gl.vertexAttribPointer(2, 4, gl.FLOAT, false, 32, 16); gl.vertexAttribDivisor(2, 1);

  vaoQuad = gl.createVertexArray();`);

  // 8. Continuous seasonal loop & Δ Surface field + legend + readout + render passes
  rep(
    '  if (playing && !cmp.active){\n    month += dt*PLAY_RATE;\n    if (month >= NM-1){ month = NM-1; playing = false; syncPlay(); }\n    dirtyField = true;\n    syncMonth();\n  }',
    `  if (playing && !cmp.active){
    month += dt*PLAY_RATE;
    if (month >= NM-1){
      if (loopPlay){ month = month % (NM-1); }
      else { month = NM-1; playing = false; syncPlay(); }
    }
    dirtyField = true;
    syncMonth();
  }`
  );

  rep(
    `  if(cmp.active){
    const side=cursor && cursor[0]>=innerWidth*cmp.split?cmp.right:cmp.left;
    field.set(side.values);month=AXIS.indexOf(side.key);
    if(cmp.hoverKey!==side.key){hoverStation=-1;cmp.hoverKey=side.key;}
    $("rdmon").textContent=(side===cmp.left?"A · ":"B · ")+monthText(side.key);
  }`,
    `  if(cmp.active){
    if(cmp.delta && cmp.deltaCache){
      field.set(cmp.deltaCache.values);month=AXIS.indexOf(cmp.b);
      if(cmp.hoverKey!=="delta"){hoverStation=-1;cmp.hoverKey="delta";}
      $("rdmon").textContent="Δ · B − A";
    }else{
      const side=cursor && cursor[0]>=innerWidth*cmp.split?cmp.right:cmp.left;
      field.set(side.values);month=AXIS.indexOf(side.key);
      if(cmp.hoverKey!==side.key){hoverStation=-1;cmp.hoverKey=side.key;}
      $("rdmon").textContent=(side===cmp.left?"A · ":"B · ")+monthText(side.key);
    }
  }`
  );

  rep(
    '        const t = sampleField(g[0], g[2]);\n        $("rdhas").style.display = "block"; $("rdempty").style.display = "none";\n        $("rdt").textContent = fmt1(t);',
    `        const t = sampleField(g[0], g[2]);
        $("rdhas").style.display = "block"; $("rdempty").style.display = "none";
        if (cmp.active && cmp.delta) {
          const dVal = unitC ? (t * 5 / 9) : t;
          $("rdt").textContent = (dVal >= 0 ? "+" : "−") + Math.abs(dVal).toFixed(1);
        } else {
          $("rdt").textContent = fmt1(t);
        }
        sonifyHover(t, cursor[0] / Math.max(1, innerWidth));`
  );

  rep(
    '  const gk = 1 - Math.pow(0.0009, dt);\n  glowX += (glowTx-glowX)*gk; glowZ += (glowTz-glowZ)*gk;\n  glowAmt += (glowTgt-glowAmt)*(1 - Math.pow(0.004, dt));',
    `  const gk = 1 - Math.pow(0.0009, dt);
  glowX += (glowTx-glowX)*gk; glowZ += (glowTz-glowZ)*gk;
  glowAmt += (glowTgt-glowAmt)*(1 - Math.pow(0.004, dt));
  stepPlumes(dt);
  updateThermoDrone();`
  );

  rep(
    `  if(cmp.active){
    const mainTexture=texField, cut=Math.round(W*cmp.split);
    texField=cmp.left.texture;field.set(cmp.left.values);sunFor(AXIS.indexOf(cmp.a));renderScene({x:0,width:cut});
    texField=cmp.right.texture;field.set(cmp.right.values);sunFor(AXIS.indexOf(cmp.b));renderScene({x:cut,width:W-cut});
    texField=mainTexture;field.set(cmp.left.values);month=AXIS.indexOf(cmp.a);sunFor(month);
    paintComparisonValues();
  }else renderScene();`,
    `  if(cmp.active){
    const mainTexture=texField;
    if(cmp.delta && cmp.deltaCache){
      texField=cmp.deltaCache.texture;field.set(cmp.deltaCache.values);sunFor(AXIS.indexOf(cmp.b));
      renderScene(null);
      texField=mainTexture;
    }else{
      const cut=Math.round(W*cmp.split);
      texField=cmp.left.texture;field.set(cmp.left.values);sunFor(AXIS.indexOf(cmp.a));renderScene({x:0,width:cut,cut});
      texField=cmp.right.texture;field.set(cmp.right.values);sunFor(AXIS.indexOf(cmp.b));renderScene({x:cut,width:W-cut,cut});
      texField=mainTexture;field.set(cmp.left.values);month=AXIS.indexOf(cmp.a);sunFor(month);
    }
    paintComparisonValues();
  }else renderScene();`
  );

  // 9. Uniforms inside renderScene() + drawing vaoPlume
  rep(
    '  gl.uniform1f(pTerrain.u.uTMin, TMIN);\n  gl.uniform1f(pTerrain.u.uTSpan, TSPAN);',
    `  const dMode = cmp.active && cmp.delta ? 1 : 0;
  gl.uniform1f(pTerrain.u.uTMin, dMode ? DELTA_MIN : TMIN);
  gl.uniform1f(pTerrain.u.uTSpan, dMode ? DELTA_SPAN : TSPAN);
  gl.uniform1f(pTerrain.u.uFreeze, look.freeze);
  gl.uniform1f(pTerrain.u.uDeltaMode, dMode);`
  );

  rep(
    '  // stations\n  gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);',
    `  // tactile cursor thermal plumes
  if (nPlumeSeg > 0 && look.motion && !RM && look.flow > 0) {
    gl.blendFunc(gl.ONE, gl.ONE);
    gl.useProgram(pPlume);
    gl.uniformMatrix4fv(pPlume.u.uVP, false, mVP);
    gl.uniform2f(pPlume.u.uRes, W/DPR/2, H/DPR/2);
    gl.uniform1f(pPlume.u.uWidth, 2.2);
    gl.uniform1f(pPlume.u.uFreeze01, cmp.active && cmp.delta ? (-DELTA_MIN/DELTA_SPAN) : FREEZE01);
    setAir(pPlume);
    gl.bindVertexArray(vaoPlume);
    gl.drawArraysInstanced(gl.TRIANGLES, 0, 6, nPlumeSeg);
  }

  // stations
  gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);`
  );

  rep(
    '  gl.uniform1f(pComp.u.uVig, 0.25);',
    '  gl.uniform1f(pComp.u.uVig, 0.25);\n  gl.uniform1f(pComp.u.uSplitPx, clip && clip.cut ? clip.cut : -100.0);'
  );

  // 10. sampleField & paintLegend aware of Δ Map mode
  rep(
    '  return TMIN + v*TSPAN;\n}',
    '  return (cmp.active && cmp.delta ? DELTA_MIN : TMIN) + v*(cmp.active && cmp.delta ? DELTA_SPAN : TSPAN);\n}'
  );

  rep(
    'function paintLegend(){',
    `const DELTA_MIN = -25, DELTA_SPAN = 100;
function paintLegend(){
  if (typeof cmp !== "undefined" && cmp.active && cmp.delta) {
    const r = RAMPS[rampIdx];
    $("scaleName").textContent = "Seasonal change (B − A) · " + (unitC ? "°C" : "°F");
    const stops = [];
    for (let i=0;i<=24;i++){ const t = i/24; stops.push(rampCSS(r,t) + " " + (t*100).toFixed(1) + "%"); }
    $("bar").style.background = "linear-gradient(90deg," + stops.join(",") + ")";
    $("freeze").classList.add("zero");
    $("freeze").style.left = ((-DELTA_MIN / DELTA_SPAN) * 100).toFixed(2) + "%";
    const el = $("ticks"); el.innerHTML = "";
    (unitC ? [-10, 0, 10, 20, 30, 40] : [-20, 0, 20, 40, 60]).forEach(v => {
      const f = unitC ? v * 9 / 5 : v;
      const p = (f - DELTA_MIN) / DELTA_SPAN;
      if (p < 0.015 || p > 0.985) return;
      const s = document.createElement("span");
      s.textContent = (v > 0 ? "+" : "") + v + "°";
      s.style.left = (p * 100).toFixed(2) + "%";
      el.appendChild(s);
    });
    return;
  }
  $("freeze").classList.remove("zero");`
  );

  // 11. Freeze front control in Look panel + URL state preservation
  rep(
    '[["radiance","Radiance","Glow around coastlines, pins, and airborne traces."],["atmosphere","Atmosphere","The depth of haze above the thermal surface."],["flow","Flow","The presence of drifting thermal traces."]]',
    '[["radiance","Radiance","Glow around coastlines, pins, and airborne traces."],["atmosphere","Atmosphere","The depth of haze above the thermal surface."],["flow","Flow","The presence of drifting thermal traces and cursor plumes."],["freeze","Freeze front","Crystalline 32 °F (0 °C) phase boundary and sub-freezing ice sheen."]]'
  );
  rep(
    'for(const key of ["radiance","atmosphere","flow"])',
    'for(const key of ["radiance","atmosphere","flow","freeze"])'
  );
  rep(
    'Object.assign(look,{radiance:0.65,atmosphere:0.65,flow:0.8,motion:!motionQuery.matches})',
    'Object.assign(look,{radiance:0.65,atmosphere:0.65,flow:0.8,freeze:1.0,motion:!motionQuery.matches})'
  );
  rep(
    'if(cmp.active && cmp.left && cmp.right)field.set(px<innerWidth*cmp.split?cmp.left.values:cmp.right.values);',
    'if(cmp.active && cmp.left && cmp.right)field.set(cmp.delta && cmp.deltaCache ? cmp.deltaCache.values : (px<innerWidth*cmp.split?cmp.left.values:cmp.right.values));'
  );
  rep(
    'p.push("look="+[look.radiance,look.atmosphere,look.flow].map(v=>v.toFixed(2)).join(","));',
    'p.push("look="+[look.radiance,look.atmosphere,look.flow,look.freeze].map(v=>v.toFixed(2)).join(","));'
  );
  rep(
    'if(q.look){const values=q.look.split(",").map(Number);if(values.length===3 && values.every(Number.isFinite)){["radiance","atmosphere","flow"].forEach((key,i)=>{look[key]=Math.max(0,Math.min(1.5,values[i]));});}}',
    'if(q.look){const values=q.look.split(",").map(Number);if((values.length===3||values.length===4) && values.every(Number.isFinite)){["radiance","atmosphere","flow","freeze"].slice(0,values.length).forEach((key,i)=>{look[key]=Math.max(0,Math.min(1.5,values[i]));});}}'
  );
  rep(
    'if(cmp.active)p.push("ca="+cmp.a,"cb="+cmp.b,"split="+cmp.split.toFixed(3));',
    'if(cmp.active){p.push("ca="+cmp.a,"cb="+cmp.b,"split="+cmp.split.toFixed(3));if(cmp.delta)p.push("cd=1");}'
  );
  rep(
    'if(AXIS.includes(q.ca)&&AXIS.includes(q.cb)){cmp.a=q.ca;cmp.b=q.cb;const split=Number(q.split);cmp.split=Number.isFinite(split)?Math.max(0.05,Math.min(0.95,split)):0.5;setComparison(true);}',
    'if(AXIS.includes(q.ca)&&AXIS.includes(q.cb)){cmp.a=q.ca;cmp.b=q.cb;cmp.delta=q.cd==="1";const split=Number(q.split);cmp.split=Number.isFinite(split)?Math.max(0.05,Math.min(0.95,split)):0.5;setComparison(true);}'
  );

  // 12. Hook Δ Surface cache cleanup & pin chime
  rep(
    'function prepareComparison(){\n  cmp.left=comparisonField(cmp.a,cmp.left);cmp.right=comparisonField(cmp.b,cmp.right);\n}',
    `function prepareComparison(){
  cmp.left=comparisonField(cmp.a,cmp.left);cmp.right=comparisonField(cmp.b,cmp.right);
  if(cmp.delta){
    const dKey=cmp.a+"|"+cmp.b;
    if(!cmp.deltaCache || cmp.deltaCache.key!==dKey || cmp.deltaCache.source!==MV){
      if(cmp.deltaCache)gl.deleteTexture(cmp.deltaCache.texture);
      const vals=new Float32Array(GN);
      for(let i=0;i<GN;i++){
        const dF=(cmp.right.values[i]-cmp.left.values[i])*TSPAN;
        vals[i]=Math.max(0,Math.min(1,(dF-DELTA_MIN)/DELTA_SPAN));
      }
      cmp.deltaCache={key:dKey,source:MV,values:vals,texture:tex2d(GW,GH,gl.R16F,gl.RED,gl.FLOAT,vals,gl.LINEAR)};
    }
  }
}`
  );
  rep(
    'if(!active){for(const key of ["left","right"]){if(cmp[key])gl.deleteTexture(cmp[key].texture);cmp[key]=null;}$("btnCompare").focus({preventScroll:true});}',
    'if(!active){cmp.delta=false;document.body.classList.remove("delta-mode");$("deltaCompare").setAttribute("aria-pressed","false");for(const key of ["left","right","deltaCache"]){if(cmp[key])gl.deleteTexture(cmp[key].texture);cmp[key]=null;}paintLegend();$("btnCompare").focus({preventScroll:true});}'
  );
  rep(
    '$("centerCompare").onclick=()=>updateDivider(0.5);',
    '$("centerCompare").onclick=()=>{if(cmp.delta)setDeltaMode(false);updateDivider(0.5);};\n$("deltaCompare").onclick=()=>setDeltaMode(!cmp.delta);'
  );
  rep(
    '  syncPins();\n}',
    '  syncPins();\n  if (pins.includes(i)) sonifyPin(i);\n}'
  );

  // 13. Inject Plume physics, Loop toggle, Δ Mode switcher, Thermo-Acoustics & Help docs
  rep(
    '    <h3>Luminous edition</h3>',
    '    <h3>Phase front, Δ Map & plumes</h3><p>The <b>32 °F (0 °C)</b> isotherm glows as a crystalline phase boundary with ice-roughness specular sheen on sub-freezing ground. Gliding across the surface releases buoyant convective plumes (climbing warm slopes, draining down sub-freezing basins). In Compare, <b>Δ Map</b> sculpts the full 3D seasonal swing (B − A) across the continent. <b>↻</b> loops timeline playback; <b>♪</b> enables procedural thermo-acoustics.</p>\n    <h3>Luminous edition</h3>'
  );

  rep('window.__dbg = {', phenomenaRuntime + '\nwindow.__dbg = {\n  plumes(){return {active:plumes.length,segments:nPlumeSeg};},\n  deltaMode(v){if(typeof v==="boolean")setDeltaMode(v);return cmp.delta;},\n  sound(){return soundOn;},');

  return html;
};

const phenomenaRuntime = String.raw`
/* ══════════════════ Iteration 03: Plumes, Δ Map, Loop & Thermo-Acoustics ══════════════════ */
let loopPlay = true;
$("loopPlay").onclick = () => {
  loopPlay = !loopPlay;
  $("loopPlay").setAttribute("aria-pressed", String(loopPlay));
};

function setDeltaMode(on) {
  if (!cmp.active) return;
  cmp.delta = Boolean(on);
  document.body.classList.toggle("delta-mode", cmp.delta);
  $("deltaCompare").setAttribute("aria-pressed", String(cmp.delta));
  hoverStation = -1; cmp.hoverKey = "";
  paintLegend();
}

/* 3D Advective-Convective Cursor Plume Ribbons */
const plumes = [];
let plumeSpawnAcc = 0, prevGlowX = CX, prevGlowZ = CZ;
function sampleNorm(x, z) {
  const fx = (x - FX0) / FW * GW - 0.5, fz = (z - FZ0) / FH * GH - 0.5;
  const x0 = Math.max(0, Math.min(GW - 1, Math.floor(fx))), z0 = Math.max(0, Math.min(GH - 1, Math.floor(fz)));
  const x1 = Math.min(GW - 1, x0 + 1), z1 = Math.min(GH - 1, z0 + 1);
  const tx = Math.max(0, Math.min(1, fx - x0)), tz = Math.max(0, Math.min(1, fz - z0));
  const a = field[z0 * GW + x0], b = field[z0 * GW + x1], c = field[z1 * GW + x0], d = field[z1 * GW + x1];
  return (a + (b - a) * tx) + ((c + (d - c) * tx) - (a + (b - a) * tx)) * tz;
}
function spawnPlume(wx, wz, boost) {
  if (plumes.length >= PLUME_MAX) plumes.shift();
  const ang = Math.random() * Math.PI * 2, rad = (0.008 + Math.random() * 0.028) * (boost ? 1.3 : 1);
  const x = wx + Math.cos(ang) * rad, z = wz + Math.sin(ang) * rad;
  if (stateAt(x, z) < 0) return;
  const tn = sampleNorm(x, z), y = tn * relief + 0.004;
  const pts = [];
  for (let k = 0; k < PLUME_PTS; k++) pts.push(x, y, z);
  plumes.push({ pts, age: 0, life: 1.15 + Math.random() * 0.55, seed: Math.random() * 6.28, tn });
}
function stepPlumes(dt) {
  if (RM || !look.motion || look.flow <= 0) { nPlumeSeg = 0; return; }
  const moved = Math.hypot(glowX - prevGlowX, glowZ - prevGlowZ);
  prevGlowX = glowX; prevGlowZ = glowZ;
  if (cursor && !drag && hoverState >= 0 && glowAmt > 0.25) {
    plumeSpawnAcc += dt * (4.5 + Math.min(26, moved * 140));
    while (plumeSpawnAcc >= 1) {
      plumeSpawnAcc -= 1;
      spawnPlume(glowX, glowZ, moved > 0.01);
    }
  }
  const fCut = cmp.active && cmp.delta ? (-DELTA_MIN / DELTA_SPAN) : FREEZE01;
  for (let i = plumes.length - 1; i >= 0; i--) {
    const p = plumes[i];
    p.age += dt;
    if (p.age >= p.life) { plumes.splice(i, 1); continue; }
    const hx = p.pts[0], hy = p.pts[1], hz = p.pts[2];
    const tn = sampleNorm(hx, hz);
    p.tn = tn;
    const e = 0.018;
    const gx = sampleNorm(hx + e, hz) - sampleNorm(hx - e, hz);
    const gz = sampleNorm(hx, hz + e) - sampleNorm(hx, hz - e);
    const isCold = tn < fCut;
    // Warm plumes spiral upslope (+grad) and convect high; sub-freezing plumes drain katabatically (-grad)
    const dirSign = isCold ? -1.4 : 1.8;
    const swirl = p.age * 3.4 + p.seed;
    const vx = gx * dirSign + Math.cos(swirl) * 0.032;
    const vz = gz * dirSign + Math.sin(swirl) * 0.032;
    const vy = isCold ? 0.022 + tn * 0.04 : 0.055 + tn * 0.16;
    const nx = hx + vx * dt, nz = hz + vz * dt;
    const floorY = sampleNorm(nx, nz) * relief + 0.003;
    const ny = Math.max(floorY, hy + vy * dt);
    for (let k = PLUME_PTS - 1; k > 0; k--) {
      p.pts[k * 3] = p.pts[(k - 1) * 3];
      p.pts[k * 3 + 1] = p.pts[(k - 1) * 3 + 1];
      p.pts[k * 3 + 2] = p.pts[(k - 1) * 3 + 2];
    }
    p.pts[0] = nx; p.pts[1] = ny; p.pts[2] = nz;
  }
  let ptr = 0;
  for (let i = 0; i < plumes.length; i++) {
    const p = plumes[i], lifeFade = Math.sin(Math.min(1, p.age / p.life) * Math.PI);
    for (let k = 0; k < PLUME_PTS - 1; k++) {
      const segFade = (1 - k / (PLUME_PTS - 1)) * lifeFade * look.flow;
      plumeData[ptr++] = p.pts[k * 3];
      plumeData[ptr++] = p.pts[k * 3 + 1];
      plumeData[ptr++] = p.pts[k * 3 + 2];
      plumeData[ptr++] = segFade;
      plumeData[ptr++] = p.pts[(k + 1) * 3];
      plumeData[ptr++] = p.pts[(k + 1) * 3 + 1];
      plumeData[ptr++] = p.pts[(k + 1) * 3 + 2];
      plumeData[ptr++] = p.tn;
    }
  }
  nPlumeSeg = ptr / 8;
  if (nPlumeSeg > 0) {
    gl.bindBuffer(gl.ARRAY_BUFFER, bufPlume);
    gl.bufferSubData(gl.ARRAY_BUFFER, 0, plumeData.subarray(0, ptr));
  }
}

/* Opt-in Procedural Thermo-Acoustics (zero external audio files) */
let soundOn = false, audioCtx = null, audioMaster = null, thermoDrone = null, lastHoverSide = 0, lastFreezePing = 0;
const THERMO_SCALE = [196.00, 220.00, 246.94, 293.66, 329.63, 392.00, 440.00, 493.88, 587.33, 659.25, 783.99, 880.00];
function ensureThermoAudio() {
  if (audioCtx) return audioCtx;
  const Ctx = window.AudioContext || window.webkitAudioContext;
  if (!Ctx) return null;
  audioCtx = new Ctx();
  const master = audioCtx.createGain(), delay = audioCtx.createDelay(0.6), fb = audioCtx.createGain(), damp = audioCtx.createBiquadFilter();
  master.gain.value = 0.20; delay.delayTime.value = 0.26; fb.gain.value = 0.24; damp.type = "lowpass"; damp.frequency.value = 1900;
  master.connect(audioCtx.destination); master.connect(delay); delay.connect(damp); damp.connect(fb); fb.connect(delay); damp.connect(audioCtx.destination);
  audioMaster = master;

  const dg = audioCtx.createGain(), df = audioCtx.createBiquadFilter();
  dg.gain.value = 0.0001; df.type = "lowpass"; df.frequency.value = 260; df.Q.value = 1.4;
  const o1 = audioCtx.createOscillator(), o2 = audioCtx.createOscillator(), g2 = audioCtx.createGain();
  o1.type = "sine"; o1.frequency.value = 98.0; o2.type = "triangle"; o2.frequency.value = 146.83; g2.gain.value = 0.28;
  o1.connect(df); o2.connect(g2); g2.connect(df); df.connect(dg); dg.connect(master);
  o1.start(); o2.start();
  thermoDrone = { gain: dg, filter: df, o2 };
  return audioCtx;
}
function thermoChime(freq, gain = 0.09, decay = 1.1, pan = 0, when = 0) {
  if (!soundOn || !ensureThermoAudio()) return;
  if (audioCtx.state === "suspended") audioCtx.resume().catch(() => {});
  const t0 = audioCtx.currentTime + when, env = audioCtx.createGain();
  env.gain.setValueAtTime(0.0001, t0); env.gain.linearRampToValueAtTime(gain, t0 + 0.01); env.gain.exponentialRampToValueAtTime(0.0001, t0 + decay);
  if (audioCtx.createStereoPanner) { const p = audioCtx.createStereoPanner(); p.pan.setValueAtTime(Math.max(-0.8, Math.min(0.8, pan)), t0); env.connect(p); p.connect(audioMaster); }
  else env.connect(audioMaster);
  const o1 = audioCtx.createOscillator(), o2 = audioCtx.createOscillator(), g2 = audioCtx.createGain();
  o1.type = "sine"; o1.frequency.setValueAtTime(freq, t0);
  o2.type = "sine"; o2.frequency.setValueAtTime(freq * 2, t0); g2.gain.setValueAtTime(0.15, t0);
  o1.connect(env); o2.connect(g2); g2.connect(env);
  o1.start(t0); o2.start(t0); o1.stop(t0 + decay + 0.04); o2.stop(t0 + decay + 0.04);
}
function toggleSound() {
  soundOn = !soundOn;
  $("btnSound").setAttribute("aria-pressed", String(soundOn));
  if (soundOn && ensureThermoAudio()) {
    if (audioCtx.state === "suspended") audioCtx.resume().catch(() => {});
    thermoDrone.gain.gain.setTargetAtTime(0.11, audioCtx.currentTime, 0.35);
    thermoChime(392.0, 0.08, 1.0, -0.15, 0); thermoChime(587.33, 0.06, 1.2, 0.15, 0.08);
  } else if (thermoDrone && audioCtx) {
    thermoDrone.gain.gain.setTargetAtTime(0.0001, audioCtx.currentTime, 0.25);
  }
}
$("btnSound").onclick = toggleSound;
function updateThermoDrone() {
  if (!soundOn || !thermoDrone || !audioCtx) return;
  const t = audioCtx.currentTime;
  thermoDrone.filter.frequency.setTargetAtTime(190 + sun.warm * 240, t, 0.15);
  thermoDrone.o2.frequency.setTargetAtTime(146.83 * (0.995 + sun.warm * 0.01), t, 0.15);
}
function sonifyHover(degF, uScreen) {
  if (!soundOn || !audioCtx) return;
  const thresh = cmp.active && cmp.delta ? 0 : 32;
  const side = degF >= thresh ? 1 : -1;
  const now = performance.now();
  if (lastHoverSide !== 0 && side !== lastHoverSide && now - lastFreezePing > 220) {
    lastFreezePing = now;
    // Crystalline frost glint when crossing the 32°F freeze front
    const pan = uScreen * 1.4 - 0.7;
    thermoChime(1174.66, 0.055, 0.65, pan, 0);
    thermoChime(1760.0, 0.035, 0.55, pan, 0.04);
  }
  lastHoverSide = side;
}
function sonifyPin(idx) {
  if (!soundOn) return;
  const mk = Math.max(0, Math.min(NM - 1, Math.round(month)));
  const tn = Math.max(0, Math.min(1, nrm(MV[idx * NM + mk])));
  const note = THERMO_SCALE[Math.min(THERMO_SCALE.length - 1, Math.floor(tn * THERMO_SCALE.length))];
  thermoChime(note, 0.095, 1.3, 0, 0);
}
`;
