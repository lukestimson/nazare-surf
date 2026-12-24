/* All GLSL. Everything is lit in linear HDR and tone mapped in the final pass. */
const GL = (() => {
  const f = v => { const s = String(+v.toFixed(5)); return /[.e]/.test(s) ? s : s + '.'; };
  /* Where the drawn world shows through the real one. It spreads as a web hung on the surfer: spokes, sagging rings, and every cell
     between them turns by itself. The scene and the final pass both ask this same question, so one picture can hold both worlds.
     uWeb: centre, how much of the picture is drawn (0..1), slow drift. returns drawn or not, distance to the nearest thread, order, radius */
  const web = `
uniform vec4 uWeb; uniform float uK; float wF, wR, wA, wG, wS, wKa;
/* when does this cell turn? the opening round the surfer goes first, then outwards, each with its own mood */
float webF(float ka,float kr){ if(kr<0.) return .15; ka=mod(ka+15.,15.); float h=abs(fract(hs(vec2(ka+kr*17.,kr*3.1+5.))+uWeb.w)*2.-1.), rm=(exp2((kr+.35)/2.3+1.13)-1.)*.125; return .17+.42*h+.40*clamp(rm*.86-.06,0.,1.); }
void webG(vec2 p,float asp){
  vec2 q=(p-uWeb.xy)*vec2(asp,1.); q+=.006*vec2(sin(q.y*39.+q.x*15.),sin(q.x*33.-q.y*11.)); wR=length(q)+1e-4; float a=atan(q.y,q.x)/6.2831853+.5; a+=.011*sin(a*31.415927)+.006*sin(a*69.115038);
  float k=a*15.; wKa=mod(floor(k),15.); wA=fract(k)-.5; wG=(log2(wR*8.+1.)-1.13)*2.3+.40*(1.-4.*wA*wA); wS=(wR*8.+1.)/26.55; }
/* a cell opens like an iris: 0 at its threads, 1 in its middle, against how far it has turned */
float webM(float f){ float m=clamp((uWeb.z-f)*24.,0.,1.); return m*step(.2,m); }
float webI(){ if(wG<0.) return clamp(-wG*.45,0.,.999); float fr=fract(wG); return min(1.-2.*abs(wA),min(fr,1.-fr)*2.)*.999; }
float webOn(vec2 p,float asp){ webG(p,asp); return step(1.-webM(webF(wKa,floor(wG))),webI()); }
/* drawn or not, distance to the nearest thread, is that thread a border between the worlds, radius */
vec4 webAt(vec2 p,float asp){ webG(p,asp); float kr=floor(wG), fr=fract(wG), f=webF(wKa,kr), ds=(.5-abs(wA))*.41888*wR, di=fr*wS, du=(1.-fr)*wS, fn, d;
  if(kr<0.){ d=-wG*wS; fn=webF(wKa,0.); } else if(ds<min(di,du)){ d=ds; fn=webF(wKa+sign(wA),kr); } else if(di<du){ d=di; fn=webF(wKa,kr-1.); } else { d=du; fn=webF(wKa,kr+1.); }
  float m=webM(f), dn=webI(), on=step(1.-m,dn), bd=abs(on-step(fn,uWeb.z)); wF=min(f,fn); if(m>0.&&m<1.){ float e=abs(dn-1.+m)*(kr<0.?.13:min(.209*wR,.5*wS)); if(e<d||bd<.5&&e<.02){ d=e; bd=1.; } } return vec4(on,d,bd,wR); }
`;
  const misprint = `
/* ---- The Spidey-Verse: a world printed with its plates out of line ----
   uP: 0 ink, 1 dark, 2 mid, 3 light, 4 hot, 5 paper. uSt is time held on twos, uGw and uGs are glitches in the waves and the sky. */
uniform float uCm, uSt, uGw, uGs, uBeat; uniform vec3 uP[6]; uniform vec2 uRes;
float hs(vec2 p){ p=fract(p*vec2(.1031,.1030)); p+=dot(p,p.yx+33.33); return fract((p.x+p.y)*p.x); }
${web}
/* is this pixel drawn or real? vertices are always real, only what they are painted with changes */
float gC=-1.; float cmx(){
#ifdef VERT
  return 0.;
#else
  if(uCm<.5) return 0.; if(uWeb.z>.995) return 1.; if(gC<0.) gC=webOn(gl_FragCoord.xy/uRes,uRes.x/uRes.y); return gC;
#endif
}
/* halftone: 0 or 1, more ink as tone falls. rows of dots across the picture height */
float dotz(float tone,float rows,float ang){ vec2 q=gl_FragCoord.xy/uRes.y*rows; float s=sin(ang),k=cos(ang); q=mat2(k,s,-s,k)*q; vec2 f=fract(q)-.5; float r=sqrt(sat(tone))*.74; return smoothstep(-.09,.09,r-length(f)); }
vec3 pal(float i){ return i<.5?uP[0]:i<1.5?uP[1]:i<2.5?uP[2]:i<3.5?uP[3]:i<4.5?uP[4]:uP[5]; }
/* five flat inks, joined by dots instead of blends */
vec3 ramp(float v){ v=sat(v)*3.999; float i=floor(v), f=v-i; vec3 a=i<.5?uP[0]:i<1.5?uP[1]:i<2.5?uP[2]:uP[3], b=i<.5?uP[1]:i<1.5?uP[2]:i<2.5?uP[3]:uP[5]; return mix(a,b,dotz(smoothstep(.45,1.,f)*1.05,96.,.42+i*.5)); }
float inkD(float D){ return log2(max(D,.5)+1.)*.085; }
/* the Slip: torn rings of paper, turning against each other, every panel a scrap of another ocean. z runs down the tunnel, a is 0..1 around it */
vec3 slipZ(float z,float a,float t){
  float tear=(texture2D(uFoam,vec2(a*2.,floor(z)*.137)).g-.45)*.34; z+=tear; float ring=floor(z), f=fract(z), h=hs(vec2(ring,7.3)), n=3.+floor(h*5.); float s=(a+(h-.5)*t*.42+h*3.7)*n, seg=mod(floor(s),n), g=fract(s), id=hs(vec2(ring*1.7,seg*3.1+h)), id2=hs(vec2(seg*5.3,ring*2.9));
  vec3 A=pal(floor(1.+id*4.99)), B=pal(floor(id2*5.99)); if(distance(A,B)<.1) B=uP[5]; vec2 q=vec2(g*3.,f*2.); float k=floor(fract(id*17.3)*5.), m;
  if(k<.5) m=step(length(fract(q*2.6)-.5),.18+.20*f); else if(k<1.5) m=step(.5,fract((q.x+q.y)*2.1+t*.5)); else if(k<2.5) m=step(q.y,1.+.28*sin(q.x*5.+t*3.)+.16*sin(q.x*11.-t*2.)); else if(k<3.5) m=step(.5,fract(atan(q.y-1.,q.x-1.5)*2.55+t*.25)); else { vec2 w=q-vec2(1.5,1.); float r=length(w); m=max(step(abs(r-.45),.07),step(min(abs(w.x),abs(w.y)),.035)*step(r,.8)); }
  vec3 c=mix(A,B,m); float e=min(f,min(g,1.-g)*1.1/n*2.); c=mix(uP[5],c,step(.055,e)); c=mix(uP[0],c,step(.018,f)*step(f,.965)); return c;
}
vec3 slip(vec2 p,float t){ float r=length(p)+1e-4, a=atan(p.y,p.x)/6.2831853+.5; vec3 c=slipZ(.40/r+t*.8,a,t); float core=smoothstep(.17,.03,r); c=mix(c,uP[5],step(.5,core+.25*(dotz(core,60.,.3)-.5))); return mix(c,uP[0],dotz(smoothstep(.75,1.7,r)*.8,60.,.9)*.8); }
`;
  const common = `
precision highp float; precision highp sampler2D;
uniform vec3 uSun, uSunCol, uZen, uHor, uAmb, uCam, uDeep, uScat, uSunU; uniform vec4 uWPl; uniform float uUw, uDir, uChop, uSea, uRip, uFoamy, uMistK, uSwell, uTime, uCloud, uHaze, uGlow, uNight;
uniform sampler2D uFoam;
#define PI 3.14159265
float sat(float x){return clamp(x,0.,1.);}
${misprint}
vec3 horizonCol(vec3 d){
  vec2 a=normalize(d.xz+1e-5), l=normalize(uSun.xz+1e-5); float c=dot(a,l)*.5+.5;
  return uHor*(.62+.38*c)+uSunCol*uGlow*.034*pow(c,9.);
}
vec3 skyBase(vec3 d){
  float h=max(d.y,0.), m=max(dot(d,uSun),0.);
  vec3 c=mix(horizonCol(d),uZen,1.-exp(-h*3.6));
  c+=uSunCol*uGlow*(.026*pow(m,5.)+.075*pow(m,22.)+.40*pow(m,260.)); c=mix(c,c*vec3(1.06,1.,.90),pow(m,3.));
  return c;
}
/* 1 where this pixel's piece of the lens is under the water line */
float lensUnder(vec3 d){ return uUw<.5?0.:step(dot(uWPl.xyz,uCam+d*.34)+uWPl.w,0.); }
/* light scattered back by the water when you look along d from inside it */
vec3 uwLight(vec3 d){
  float up=sat(d.y*.5+.5), m=max(dot(d,uSunU),0.), u3=up*up*up;
  vec3 a=vec3(.004,.050,.105)*(uAmb*.55+uSunCol*.012);
  a+=vec3(.012,.30,.36)*(uAmb*(.05+.62*u3)+uSunCol*(.003+.036*u3));
  a+=vec3(.10,.62,.56)*uSunCol*(.018*pow(m,4.)+.055*pow(m,24.));
  return a;
}
vec3 fogMix(vec3 col, vec3 p, vec3 cam){
  vec3 v=p-cam; float D=length(v); vec3 d=v/D;
  if(cmx()>.5){ if(lensUnder(d)>.5) return mix(col,mix(uP[0],uP[2],sat(d.y*.8+.55)),(1.-exp(-D*.035))*.85); float hz=1.-exp(-pow(D*uHaze*1.6,1.3)); return mix(col,mix(uP[3],uP[4],.35),step(.5,hz*.9+.35*(dotz(hz,96.,.2)-.5))*.55*step(.25,hz)); }
  if(lensUnder(d)>.5) return col*exp(-D*vec3(.20,.040,.030))+uwLight(d)*(1.-exp(-D*.060));
  float f=1.-exp(-pow(D*uHaze,1.25)); f*=mix(1.,.55,sat(p.y/260.));
  vec3 hc=horizonCol(vec3(d.x,0.,d.z)); float m=max(dot(d,uSun),0.);
  return mix(col, hc+uSunCol*uGlow*.05*pow(m,10.), f);
}`;
  const envLib = `
uniform sampler2D uEnv;
vec2 envUv(vec3 d){ return vec2(atan(d.z,d.x*uDir)/(2.*PI)+.5, sqrt(clamp(asin(clamp(d.y,0.,1.))*2./PI,0.,1.))); }`;
  const wave = `
uniform sampler2D uTab, uTabN; uniform float uXc, uXl, uZo, uMo, uWide, uGrow, uScale, uFlow, uSect;
const int NQ=${Wave.NQ}, NB=${Wave.NB};
float sectF(float x){return ${Wave.SECT.map(c => `sin(x*${f(c[0])}+${f(c[1])})*${f(c[2])}`).join('+')};}
float sOf(float x){float d=x-.5*(uXc+uXl);return sqrt(d*d+144.)-.5*(uXc-uXl)+uSect*7.*sectF(x*uDir+uMo*.31);}
float bOf(float s){return s>20.?.45*exp(-(s-20.)/58.):s>-24.?.45+(20.-s)*.0125:2.-exp((s+24.)/80.);}
float ampF(float s,float x){float X=x*uDir+uMo*.31; return mix(1.,.36,uWide>.5?smoothstep(130.,760.,s):smoothstep(42.,300.,s))*uGrow*(1.+.045*sectF(X*1.7)+.022*sin(X*.118+1.1)+.013*sin(X*.241+4.));}
vec4 tab(sampler2D T,float q,float b){
  float fq=clamp(q,0.,1.)*float(NQ-1), fb=clamp(b*.5,0.,1.)*float(NB-1);
  ivec2 i=ivec2(min(float(NQ-2),floor(fq)),min(float(NB-2),floor(fb))); vec2 u=vec2(fq,fb)-vec2(i);
  return mix(mix(texelFetch(T,i,0),texelFetch(T,i+ivec2(1,0),0),u.x),mix(texelFetch(T,i+ivec2(0,1),0),texelFetch(T,i+ivec2(1,1),0),u.x),u.y);
}
/* the lip never throws as one clean sheet: sections run ahead of or behind their neighbours */
float bVar(float x){ float X=x*uDir+uMo*.31; return (textureLod(uFoam,vec2(X/210.,uTime*.012),4.).b-.5)*.46+(textureLod(uFoam,vec2(X/97.+.4,uTime*.03),4.5).b-.5)*.26; }
float bWin(float b){ return smoothstep(.36,.52,b)*(1.-smoothstep(1.02,1.25,b)); }
float bLip(float x,float q,float b){ float w=smoothstep(.17,.27,q)*(1.-smoothstep(.49,.58,q))*bWin(b); return w<.001?b:b+w*bVar(x); }
vec3 surfP(float x,float q){float s=sOf(x);vec4 t=tab(uTab,q,bLip(x,q,bOf(s)));return vec3(x,t.y*ampF(s,x)*uScale,-t.x*uScale+uZo);}
float crestH(float x){float s=sOf(x),b=bOf(s);return 30.*ampF(s,x)*uScale*mix(1.,.42,smoothstep(1.,2.,b));}
/* 1 = open sky along dir, 0 = the wave is in the way */
float openTo(vec3 p,vec3 d){ p.z-=uZo;
  if(d.z<=.001||p.z>-1.) return 1.;
  float t=-p.z/d.z; float y=p.y+d.y*t; float c=crestH(p.x+d.x*t);
  return smoothstep(-2.5,2.5,y-c+1.);
}
float openSoft(vec3 p,vec3 d){ p.z-=uZo;
  if(d.z<=.001||p.z>-1.) return 1.;
  float t=min(-p.z/d.z,400.); float y=p.y+d.y*t; float c=crestH(p.x+d.x*t), w=3.+t*.42;
  return mix(1.,smoothstep(-w,w,y-c+1.),smoothstep(0.,.45,d.z)*smoothstep(-1.,-7.,p.z));
}`;

  const waterV = common + wave + `
uniform float uCx; uniform vec2 uLand;
varying vec3 vP, vN, vTx, vTa; varying vec4 vI; varying float vM, vB, vS, vH, vQ, vCr;
float chopMask(float q,float b){return 1.-.75*smoothstep(.4,.6,b)*smoothstep(.2,.28,q)*(1.-smoothstep(.52,.62,q));}
float pile(vec2 c){return textureLod(uFoam,c/52.,0.).g*4.2+textureLod(uFoam,c/17.+.37,0.).g*1.5;}
void main(){
  float x=uCx+position.x, X=x*uDir, qq=position.y, q=clamp(qq,0.,1.), s=sOf(x), b=bOf(s);
  float bl=bLip(x,q,b); vec4 t=tab(uTab,q,bl), n=tab(uTabN,q,bl); float am=ampF(s,x)*uScale;
  vec3 P=vec3(x,t.y*am,-t.x*uScale+uZo);
  vec3 Tx=(surfP(x+1.2,q)-surfP(x-1.2,q))/2.4;
  vec3 Tq=normalize(vec3(0.,-n.x*am,-n.y*uScale));
  float a=mix(t.z,tab(uTab,q,${f(Math.round(Wave.REF/2*(Wave.NB-1))*2/(Wave.NB-1))}).z,max(1.-smoothstep(.02,.20,q),smoothstep(.90,.99,q)))*uScale, foam=n.z, far=0.;
  if(qq<0.){ float e=pow(-qq,2.4)*7000.; P.z+=e; a+=e; far=e;
    float y=0.,dy=0.; foam*=exp(-e/150.); float zs=(P.z-uZo+60.*sin(X*.004)+X*.05)*uSwell;
    for(int i=0;i<7;i++){float c=470.+float(i)*(330.+float(i)*22.),w=62.+float(i)*9.,u=(zs-c)/w;float g=(16.-float(i)*1.1)*(.7+.3*sin(X*.0045+float(i)*2.4))*exp(-u*u);y+=g;dy+=g*-2.*u/w;}
    float sw=uScale*mix(1.,1.35,step(1.2,uSwell)); P.y+=y*sw; Tq=normalize(vec3(0.,-dy*sw*uSwell,-1.));
  } else if(qq>1.){ float e=pow(qq-1.,2.4)*7000.; P.z-=e; a-=e; far=e; foam*=exp(-e/60.);
    float w=sin((P.z-uZo)*.045+X*.01+uTime*.35)*.6*sat(e/80.); P.y+=w; }
  float vH0=P.y/(30.*uScale);
  { float tip=smoothstep(.30,.42,q)*(1.-smoothstep(.42,.50,q))*smoothstep(.46,.66,b)*(1.-smoothstep(1.,1.15,b));
    if(tip>.001){ float r1=textureLod(uFoam,vec2(X/34.,uFlow/160.),0.).g,r2=textureLod(uFoam,vec2(X/9.,uFlow/70.+.3),0.).g; float e=(r1-.42)*5.+(r2-.42)*2.6; P.y-=tip*e*uScale; P.z-=tip*(r2-.4)*2.2*uScale; foam+=tip*(r2-.35)*.9; } }
  float M=a-uFlow+uMo, h=0.; vec2 g=vec2(0.);
  ${Wave.CHOP.map(c => `{float ph=${f(c[0])}*X+${f(c[1])}*M+${f(c[3])}+${f(c[4])}*uTime; h+=${f(c[2])}*sin(ph); g+=${f(c[2])}*cos(ph)*vec2(${f(c[0])},${f(c[1])});}`).join('\n  ')}
  h*=uChop; g*=uChop;
  { float sea=max(smoothstep(.915,.975,q),1.-smoothstep(.03,.12,q))*exp(-far/2200.); if(sea>.001){ float hh=0.; vec2 gg=vec2(0.); float ph;
${Wave.SEA.map(w => { const k = Math.hypot(w[0], w[1]); return `{ float sh=${k > .25 ? 'exp(-far/260.)' : '1.'}; ph=${f(w[0])}*X+${f(w[1])}*M+${f(w[3])}-${f(w[4])}*uTime; float e=exp(sin(ph)-1.)*1.6; hh+=sh*${f(w[2])}*(e-.9); gg+=sh*${f(w[2])}*e*cos(ph)*vec2(${f(w[0])},${f(w[1])}); }`; }).join(' ')}
    h+=hh*sea*uSea; g+=gg*sea*uSea; } }
  float cm=chopMask(q,b); h*=mix(1.,cm,step(q,.957)); g*=mix(1.,cm,step(q,.957));
  float ww=smoothstep(1.02,1.2,b)*smoothstep(.02,.16,q)*(1.-smoothstep(.86,1.,qq))*step(0.,qq);
  if(ww>.001){ vec2 c=vec2(X,(a+uTime*(q>.2?6.5:-8.5))*1.2); float p0=pile(c),px=pile(c+vec2(1.3,0.)),py=pile(c+vec2(0.,1.3));
    float k=ww*mix(.5,.4,smoothstep(1.3,2.,b)); h+=(p0-2.6)*k; g+=vec2(px-p0,(py-p0)*1.4)/1.3*k*.8; }
  vec3 Ta=-Tq, N=normalize(cross(Tx,Tq));
  P+=N*h; vec3 tx=normalize(Tx)*uDir;
  N=normalize(N-tx*g.x-Ta*g.y);
  if(uCm>.5&&uGw>.01){ float k=floor(X/9.), g=step(1.-uGw*.55,hs(vec2(k,floor(uSt*9.)))); P.y+=g*(hs(vec2(k,3.))-.4)*4.5*uScale*sat(vH0*1.3+.15); P.x+=g*(hs(vec2(k,9.))-.5)*3.; }
  vP=P; vN=N; vTx=tx; vTa=Ta; vI=vec4(t.w,foam,n.w,ww); vM=M; vB=b; vS=s; vQ=qq; vH=P.y/(30.*uScale); vCr=30.*am*mix(1.,.42,smoothstep(1.,2.,b));
  gl_Position=projectionMatrix*viewMatrix*vec4(P,1.);
}`;

  const waterF = common + wave + envLib + `
uniform sampler2D uNrm, uTrail; uniform vec2 uLand; uniform float uLace; uniform vec4 uFocus; uniform float uTrailSize;
varying vec3 vP, vN, vTx, vTa; varying vec4 vI; varying float vM, vB, vS, vH, vQ, vCr;
vec3 env(vec3 d,float l){ return textureLod(uEnv,envUv(normalize(vec3(d.x,abs(d.y)+.004,d.z))),l).rgb; }
uniform vec4 uRider;
void main(){
  vec3 V=uCam-vP; float D=length(V); V/=D;
  vec3 Ng=normalize(vN); vec2 c=vec2(vP.x*uDir,vM); bool under=lensUnder(-V)>.5; if(uUw>.5&&D<3.&&(dot(Ng,V)<0.)!=under) discard;   // the bit of surface between the eye and the lens
  float near=exp(-D/260.), mid=exp(-D/1400.);
  vec2 s1=texture2D(uNrm,c/61.).xy, s2=texture2D(uNrm,c/19.+.37).zw, s3=vec2(0.), s4=vec2(0.); if(near>.04) s3=texture2D(uNrm,c.yx/5.3-uTime*vec2(.10,.05)).wz; if(D<170.) s4=texture2D(uNrm,c/1.7-uTime*vec2(.12,.24)).zw;
  float steep=1.-Ng.y, low=texture2D(uFoam,c/190.).b;
  /* glass stays glass until something breaks it: fresh foam, the churned water behind the break, or a board */
  vec2 fd=abs(vec2(vP.x-uFocus.x,vP.z-uFocus.z)); float nearT=1.-smoothstep(uTrailSize*.36,uTrailSize*.48,max(fd.x,fd.y)); vec2 trk=nearT>0.?texture2D(uTrail,c/uTrailSize).rg*nearT:vec2(0.);
  float rip=1.; if(uRip<.9){ float hurt=max(max(vI.w,smoothstep(.10,.45,vI.y)),max(smoothstep(.04,.55,trk.g),1.-smoothstep(-34.,2.,vS))); rip=mix(uRip,1.,hurt); } else rip=uRip;
  float tiny=mix(1.,.45,smoothstep(.10,.45,steep)); vec2 slt=(s3*.17*near+s4*.10*exp(-D/60.))*tiny, sl=s1*.30*mix(.6,1.,mid)+s2*.26*mix(.45,1.,near)*mid;
  if(steep>.05) sl+=texture2D(uNrm,c/vec2(131.,190.)+.21).xy*.30*smoothstep(.05,.5,steep);
  { float gust=mix(.78,1.35,smoothstep(.35,.7,low))*rip; sl*=gust; slt*=gust; }   // gusts roughen the surface in patches
  float silk=0.; if(uRip<.9&&steep>.05){   // glass is never flat: broad folds of water, drawn up the face, bend the light
    vec2 k1=vec2(c.x/38.+c.y/700.,c.y/310.), k2=vec2(c.x/14.-c.y/900.+.3,c.y/170.); float a1=texture2D(uFoam,k1).b, a2=texture2D(uFoam,k2).b, d1=texture2D(uFoam,k1+vec2(.022,0.)).b-a1, d2=texture2D(uFoam,k2+vec2(.030,0.)).b-a2, w=smoothstep(.05,.40,steep)*(1.-rip);
    sl.x+=(d1*1.5+d2*.95)*w; silk=((a1-.48)*1.5+(a2-.48)*.9)*w; }
  sl.y*=mix(1.,.62,steep); slt.y*=mix(1.,.62,steep); vec2 slm=sl+slt*mix(.22,1.,smoothstep(34.,7.,D)); sl+=slt;      // what the mirror sees: beyond a few metres the finest ripples only blur it
                      // water drawn up the face stretches the ripples
  vec3 N=normalize(Ng-vTx*sl.x-vTa*sl.y); float jit=length(fwidth(N));      // where neighbouring pixels disagree about the slope, mirror a blurrier sky
  float nv=dot(N,V); if(!under){ float k=.20, w=.5*(nv+sqrt(nv*nv+k*k)); N=normalize(N+V*(w-nv)); nv=max(dot(N,V),.001); }   // ripples facing away are hidden by the ones in front

  /* foam: old lace on the face, fresh foam on the lip, avalanche behind it */
  float low2=texture2D(uFoam,c/71.+.3).b;
  float stk=smoothstep(.1,.6,steep);      // foam is drawn out on the wall. Two fixed stretches are blended: scaling the coordinate itself would crumple the pattern more the longer you ride
  vec2 wp=(texture2D(uFoam,c/43.).gb-.5)*3.;
  float l1=0., l2=0., l3=.5; { vec2 cw=c+wp; if(stk<.98){ l1=texture2D(uFoam,cw/23.).r; l2=texture2D(uFoam,cw/8.1+.21).r; } if(stk>.02){ vec2 cs=cw*vec2(1.,.36); l1=mix(l1,texture2D(uFoam,cs/23.).r,stk); l2=mix(l2,texture2D(uFoam,cs/8.1+.21).r,stk); } } if(near>.05) l3=texture2D(uFoam,c*vec2(1.,.6)/2.9).r;
  float lace=l1*.42+l2*.36+mix(.5,l3,near)*.22;
  float band=smoothstep(.40,.72,low)*.42+smoothstep(.5,.8,low2)*.16; band*=uFoamy;
  
  float cov=band*(1.-.45*smoothstep(.1,1.4,vB))+vI.y;
  { float lw=smoothstep(.20,.30,vQ)*(1.-smoothstep(.43,.50,vQ))*smoothstep(.44,.74,vB); if(lw>.001){ float st1=texture2D(uFoam,vec2(c.x/6.3,c.y/47.)).g, st2=texture2D(uFoam,vec2(c.x/21.,c.y/90.)+.3).b, tip=smoothstep(.31,.42,vQ);   // the lip feathers, then goes white in falling streaks
    cov+=lw*(.10+.95*smoothstep(.35,.75,st1*.55+st2*.5+tip*.30-.08+.20*smoothstep(.75,1.,vB))); } }
  if(steep>.12){ vec2 lc=vec2(c.x+c.y*.22+wp.x*1.2,c.y); float ln1=texture2D(uFoam,lc/vec2(30.,260.)).r, ln2=texture2D(uFoam,lc/vec2(13.,150.)+.37).r, pat=smoothstep(.38,.66,low2);   // long thin lines of foam drawn up the wall
    cov+=smoothstep(.12,.45,steep)*(1.-vI.w)*(smoothstep(.50,.85,ln1)*.31+smoothstep(.55,.9,ln2)*.24)*mix(.30,1.,pat)*mix(.55,1.,mid)*uFoamy; }
  float fil=0., fm=smoothstep(.34,.62,lace+.10*band)*min(uFoamy,1.4)*(1.-vI.w); if(steep>.08&&fm>.04&&D<420.){ vec2 lc=vec2(c.x+c.y*.20+wp.x*1.6+wp.y*.5,c.y+wp.y); float n1=texture2D(uFoam,lc/vec2(47.,390.)+.13).b, n2=texture2D(uFoam,lc/vec2(21.,230.)+.57).b, w1=max(fwidth(n1),.003), w2=max(fwidth(n2),.003);   // threads: where a slow field crosses its middle, so they wander, fork and rejoin like the real ones
    float t1=1.-smoothstep(.0,1.,abs(n1-.5)/(w1*1.1+.010)), t2=1.-smoothstep(.0,1.,abs(n2-.47)/(w2*1.1+.008)); fil=max(t1*min(1.,.016/w1),t2*.7*min(1.,.013/w2))*smoothstep(.08,.30,steep)*fm; }
  cov+=uLace*(1.-smoothstep(.12,.4,steep))*step(.86,vQ)*(.08+.27*smoothstep(.36,.70,low)+.10*smoothstep(.4,.7,low2))*min(uFoamy,1.12);
  if(uFoamy>1.2){ float bl=texture2D(uFoam,vec2(c.x/7.,c.y/90.)).r*.6+texture2D(uFoam,vec2(c.x/19.,c.y/170.)+.4).b*.5; cov+=.34*smoothstep(.42,.75,bl)*near; }   // foam torn into streaks by the gale
  float edge=1.-smoothstep(-40.,-6.,vS); cov+=edge*.35*(1.-smoothstep(-46.,-8.,vP.z-uZo));
  float whit=vI.w;
  float tr=trk.r;
  cov+=tr*.72;
  { vec2 lr=vP.xz-uLand; float rr=max(-lr.y,0.); vec2 ld=vec2(abs(lr.x)-(26.+.30*rr),lr.y-14.); float dl=length(max(ld,0.))+min(max(ld.x,ld.y),0.); float sw=.5+.5*sin(uTime*.55-dl*.10+low*9.);   // surf around the headland
    cov+=(1.-smoothstep(0.,46.,dl))*(.30+.38*sw)*(1.-smoothstep(-70.,-45.,vP.z-uZo)); }
  float thr=1.02-cov, F=smoothstep(thr,thr+.30,lace); F=max(F,smoothstep(.55,1.,whit)); F=max(F,smoothstep(.80,1.35,tr)*.55); F=max(F,smoothstep(.72,1.05,vI.y));
  F*=mix(.55,1.,sat(vI.y*1.4+tr+whit+.35))*mix(.75,1.,near); { float old=(1.-sat(vI.y*2.+tr*1.5+whit))*(1.-smoothstep(.15,.45,steep)); F*=mix(1.,.20+.80*smoothstep(.40,.60,l2*.55+l3*.30+l1*.15),old*mix(.5,1.,near)); } F=max(F,fil*.62);      // old foam on the flats has thinned to lace
  float lipIn=smoothstep(.315,.375,vQ)*(1.-smoothstep(.56,.62,vQ))*smoothstep(.44,.53,vB)*(1.-smoothstep(1.02,1.12,vB));      // the ceiling of the barrel: thin water, white streaks running with it, solid white only where it falls
  { float tp=1.-smoothstep(0.,.034,abs(vQ-.42)); if(tp>.01&&vB>.54&&vB<1.04){ float rg=texture2D(uFoam,vec2(c.x/5.7,c.y/23.)+.2).g*.55+texture2D(uFoam,vec2(c.x/1.3,c.y/7.)+.6).g*.45; if(tp>.20+rg*1.35) discard; } }      // the edge of the lip is torn, not cut
  if(lipIn>.002){ float sk1=texture2D(uFoam,vec2(c.x/4.6,c.y/61.)).g, sk2=texture2D(uFoam,vec2(c.x/12.,c.y/130.)+.4).b, sk3=texture2D(uFoam,vec2(c.x/1.7,c.y/17.)+.7).g, eg=1.-smoothstep(.415,.475,vQ), th=.60-.30*eg-.07*(uFoamy-1.); F=mix(F,smoothstep(th,th+.26,sk1*.52+sk2*.42+sk3*.16*near)*(.72+.28*eg),lipIn); }

  if(cmx()>.5){
    float Dn=length(uCam-vP), nl=dot(Ng,normalize(vec3(uSun.x,.9,uSun.z*.4-.35)));
    float st1=texture2D(uFoam,(c+wp*.6)/vec2(7.,34.)).g, st2=texture2D(uFoam,c/vec2(23.,71.)+.4).b;                      // brush strokes pulled up the face by the current
    if(under){ vec3 Nn=-normalize(Ng-(vTx*sl.x+vTa*sl.y)*1.2), T=refract(-V,Nn,1.33); float w=dot(T,T)>.1?smoothstep(-.1,.8,T.y):0.; float ringz=abs(fract(length(c-uFocus.xz)*.0+vM*.16+st1*.9)-.5); vec3 q=ramp(.16+.75*w+(st1-.45)*.5); q=mix(q,slipZ(vP.x*uDir*.10+uSt*.5,vM*.018+st2*.2,uSt),step(.53,st2+uGw*.4)*(1.-w*.6)); q=mix(q,uP[5],step(ringz,.045)*w); q=mix(q,uP[5],step(.5,F)); gl_FragColor=vec4(fogMix(q,vP,uCam),.05+inkD(Dn)); return; }
    float key=.23+.44*sat(vH)*(1.-.35*sat(vI.z<.99?1.-vI.z:0.))+.55*vI.x+.34*(nl-.35)+(st1-.45)*.62*mix(.35,1.,near)+(st2-.5)*.35; key+=.12*rip*(1.-steep)*(texture2D(uFoam,c/vec2(16.,5.)+uSt*.02).b-.5);
    vec3 q=ramp(key);
    float flow=abs(fract(vM/6.5+st2*1.6)-.5)*2., lw=mix(.03,.16,st1)*smoothstep(.12,.5,steep); q=mix(q,mix(uP[0],uP[5],step(.62,key)),step(1.-lw,flow)*step(.35,near));   // lines of current
    float tube=smoothstep(.47,.60,vB)*(1.-smoothstep(1.04,1.12,vB))*smoothstep(.40,.45,vQ)*(1.-smoothstep(.76,.86,vQ)); if(tube>.02){ float zk=1.+1.4*step(Dn,48.); vec3 z=slipZ(c.x*.17*zk+uSt*2.2,(vQ-.40)*2.1*zk+c.x*.004,uSt); float cut=step(.52,tube+(st1-.45)*.8); q=mix(q,z,cut); q=mix(q,uP[5],step(abs(tube+(st1-.45)*.8-.52),.05)); }   // inside the barrel the paper tears and the Slip shows through
    float gc=hs(vec2(floor(c.x/13.),floor(vM/8.)+floor(uSt*7.)*3.)), gOn=step(1.-uGw*.42,gc); if(gOn>.5){ float md=fract(gc*91.); vec2 gr=abs(fract(c/1.6)-.5); q=md<.35?mix(uP[0],uP[3],step(.44,max(gr.x,gr.y))):md<.7?pal(5.-floor(md*7.)):slipZ(c.x*.2+uSt,vM*.05,uSt); }
    float fe=(smoothstep(.30,.34,F)-smoothstep(.44,.48,F))*step(Dn,140.); vec3 fo=mix(uP[5],uP[3],dotz(sat(.55-F*.5+(.5-st1)*.6),74.,1.1)); q=mix(q,fo,step(.44,F)); q=mix(q,uP[0],fe*mix(.4,.9,near));
    float spk=texture2D(uFoam,c/9.+uSt*.05).a; if(nl>.55&&rip>.2) q=mix(q,uP[5],step(.955,spk)*near);
    if(uRider.w>.1){ vec3 r=uRider.xyz-vP; float t=dot(r,uSun); vec3 o=r-uSun*t; q=mix(q,uP[0],step(0.,t)*step(t,16.)*step(length(o*vec3(.8,1.,1.)),.85)*.8); }
    gl_FragColor=vec4(fogMix(q,vP,uCam),.05+inkD(Dn)+.10*smoothstep(.5,.6,vI.y)); return;
  }
  if(under){                                     // looking at the surface from inside the water
    vec3 Nn=-normalize(Ng-(vTx*sl.x+vTa*sl.y)*1.35); float cn=dot(Nn,V); if(cn<.03){Nn=normalize(Nn+V*(.04-cn));cn=dot(Nn,V);}
    vec3 I=-V, T=refract(I,Nn,1.33); float lum=1.; vec3 mir=uwLight(reflect(I,Nn))*.92, win=vec3(0.); float tr2=0.;
    if(dot(T,T)>.1){ float ct=sat(-dot(T,Nn)); tr2=1.-(.02+.98*pow(1.-ct,5.)); float sky=smoothstep(-.10,.10,T.y);
      win=mix(uScat*(uAmb*.30+uSunCol*.012)+uDeep*uAmb,env(T,1.2),sky)+uSunCol*(.9*pow(max(dot(T,uSun),0.),90.)+.10*pow(max(dot(T,uSun),0.),9.)); }
    vec3 col=mix(mir,win*vec3(.72,1.,.98),tr2); float thn=vI.x;
    col+=uScat*uSunCol*(.012+.10*thn)*(.4+.6*pow(sat(dot(I,uSunU)),2.));
    float b1=texture2D(uFoam,c/5.1).g; vec3 fc=mix(vec3(.16,.42,.46),vec3(.70,.93,.95),smoothstep(.25,.75,b1))*(uAmb*.42+uSunCol*.055*(.35+.65*sat(I.y+.3)));
    col=mix(col,fc,sat(F*.80+.25*smoothstep(.45,.9,lace+cov*.4)));
    gl_FragColor=vec4(fogMix(col,vP,uCam),.05+inkD(length(uCam-vP))+.10*smoothstep(.5,.6,vI.y)); return;
  }
  /* water body */
  float lz=vP.z-uZo, open=1.; if(uSun.z>.001&&lz<-1.) open=mix(smoothstep(-2.5-.03*abs(lz)*uWide,2.5+.03*abs(lz)*uWide,vP.y-uSun.y*lz/uSun.z-vCr+1.),1.,uWide*smoothstep(70.,146.,-lz/uScale)); float aoSky=vI.z;   // the crest height comes with the mesh, not from working the wave out again at every pixel
  { vec3 r=uRider.xyz-vP; float t=dot(r,uSun); vec3 o=r-uSun*t; float sw=exp(-max(t,0.)*.05); open*=1.-uRider.w*step(0.,t)*sw*(1.-smoothstep(.25,1.05,length(o*vec3(.8,1.,1.)))); }
  float fres=.02+.98*pow(1.-sat(nv),5.); fres*=mix(.62,.88,near)*(1.-.42*sat(jit*2.2-.12));
  vec3 Nm=normalize(Ng-vTx*slm.x-vTa*slm.y); { float nm=dot(Nm,V), w=.5*(nm+sqrt(nm*nm+.04)); Nm=normalize(Nm+V*(w-nm)); fres=(.02+.98*pow(1.-sat(dot(Nm,V)),5.))*mix(.62,.88,near); }
  vec3 R=reflect(-V,Nm); float Ry=R.y; R.y=sqrt(R.y*R.y+.0064);
  float ro=1.; if(R.z>.001&&lz<-1.){ float t=min(-lz/R.z,400.), w=7.+t*.75; ro=mix(1.,smoothstep(-w,w,vP.y+max(Ry,.02)*t-vCr+1.),smoothstep(-.1,.55,R.z)*smoothstep(-1.,-9.,lz)); }
  float lod=(mix(4.4,1.9,near)+2.9*smoothstep(.10,.42,steep)+min(2.2,jit*6.))*mix(.24+.50*smoothstep(.10,.40,steep),1.,min(rip,1.)); vec3 wall=uDeep*(uAmb*2.2+uSunCol*.06)+uScat*(uAmb*(.24+.18*vH)+uSunCol*.014);      // the colour of the wave itself, which is what a steep face mostly mirrors
  float lit=max(dot(uAmb,vec3(.333)),0.);
  vec3 bodyC=uDeep*(uAmb*2.0+uSunCol*(.028+.05*open));
  vec3 L=uSun; float back=pow(sat(dot(-V,normalize(L-N*.35))),3.);
  float thin=vI.x; if(thin>.0004&&steep>.1){ float rib=texture2D(uFoam,vec2(c.x/46.,c.y/260.)+.6).b*.65+texture2D(uFoam,vec2(c.x/13.,c.y/120.)).g*.4; thin*=mix(1.,mix(.25,1.25,smoothstep(.30,.72,rib)),smoothstep(.1,.5,steep)); }   // thick and thin columns of water
  float up=sat(vH);
  vec3 scat=uScat*( uAmb*(.215+.22*up*up)+uSunCol*(.0095+.050*sat(dot(N,L))*open) );
  scat*=max(1.+silk*1.5,.35); scat+=uScat*uSunCol*thin*(.085+.62*back)*mix(.45,1.,smoothstep(.0,.25,L.y+.12));
  float halo=smoothstep(thr-.30,thr+.06,lace)*(1.-F)*near; scat+=uScat*halo*(uAmb*.16+uSunCol*(.008+.018*open));   // air under the foam lights the water around it
  scat+=uScat*uAmb*thin*.55; scat+=uScat*uSunCol*(1.-aoSky)*.030*smoothstep(.0,.8,up);
  vec3 refl=.86*mix(wall,env(R,lod),ro)*mix(.62,1.,aoSky);
  vec3 col=mix((bodyC+scat)*mix(.55,1.,aoSky),refl,fres);
  /* sun glitter */
  vec3 Hh=normalize(V+L); float nh=max(dot(N,Hh),0.), rough=mix(.24,.10,near), a2=rough*rough*rough*rough;
  float dd=nh*nh*(a2-1.)+1.; float ggx=a2/(PI*dd*dd);
  col+=uSunCol*min(ggx,60.)*(.02+.98*pow(1.-max(dot(V,Hh),0.),5.))*max(dot(N,L),0.)*open*mix(.35,.10,step(.5,uLace));

  /* foam shading */
  if(F>.012){
    float b1=texture2D(uFoam,c/6.7).g,b2=texture2D(uFoam,c/2.1+.4).g; float dx=.6;
    vec2 fg=vec2(texture2D(uFoam,(c+vec2(dx,0.))/6.7).g-b1,texture2D(uFoam,(c+vec2(0.,dx))/6.7).g-b1)*mix(.6,2.6,whit)
           +vec2(texture2D(uFoam,(c+vec2(.2,0.))/2.1+.4).g-b2,texture2D(uFoam,(c+vec2(0.,.2))/2.1+.4).g-b2)*mix(.5,1.6,whit)*near;
    vec3 Nf=normalize(Ng-vTx*fg.x-vTa*fg.y);
    float cav=mix(1.,smoothstep(.18,.62,b1*.6+b2*.4),.55*whit+.2);
    float dif=sat(dot(Nf,L)*.65+.35)*mix(open,1.,.12), tl=pow(sat(dot(-V,L)),4.)*thin;
    vec3 fc=vec3(.86,.90,.92)*(uAmb*(.62+.38*Nf.y)*mix(.5,1.,aoSky)*mix(.45,1.,cav)+uSunCol*(dif*.30+tl*.15)*mix(.55,1.,cav));
    fc=mix(fc,fc*vec3(.80,.93,.95),1.-cav); fc+=vec3(.60,.95,.98)*lipIn*(uAmb*.40+uSunCol*(.030+.10*back))*mix(.7,1.,cav);      // daylight through the falling lip
    col=mix(col,fc,F);
  }
  gl_FragColor=vec4(fogMix(col,vP,uCam),.05+inkD(length(uCam-vP))+.10*smoothstep(.5,.6,vI.y));
}`;

  const skyV = `varying vec3 vD; uniform mat4 uInv; void main(){ vec4 p=uInv*vec4(position.xy,1.,1.); vD=p.xyz/p.w; gl_Position=vec4(position.xy,1.,1.); }`;
  const clouds = `
precision highp sampler3D; uniform sampler3D uVol;
float dens(vec3 p,bool hi){
  float h=(p.y-1100.)/1500.; if(h<0.||h>1.) return 0.;
  float cv=textureLod(uFoam,p.xz/26000.+.17,0.).b; cv=smoothstep(mix(.56,.18,uCloud),mix(.86,.52,uCloud),cv);
  float top=mix(.30,1.,cv); float g=smoothstep(0.,.07,h)*(1.-smoothstep(top*.55,top,h));
  float b=textureLod(uVol,p/3400.,0.).r*.72+textureLod(uVol,p/1250.+.3,0.).r*.28;
  float d=b*g*(.35+.9*cv)-(1.-cv)*.42-.24; if(d<=0.) return 0.;
  if(hi) d-=(1.-textureLod(uVol,p/420.,0.).g)*.16*(1.-d)+(1.-textureLod(uVol,p/150.,0.).g)*.06;
  return max(d,0.)*mix(1.,.8,uCloud);
}
vec4 march(vec3 d){
  if(d.y<.012) return vec4(0.,0.,0.,1.);
  float R=60000.; float t0=1100./d.y,t1=2600./d.y; t0=min(t0,R);t1=min(t1,R*1.25); float n=72., dt=(t1-t0)/n;
  float j=fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453); float T=1.; vec3 C=vec3(0.); float m=dot(d,uSun);
  float ph=mix(.55,1.,.5+.5*m)+1.9*pow(max(m,0.),9.)+.6*pow(max(m,0.),60.);
  for(float i=0.;i<n;i++){ vec3 p=d*(t0+dt*(i+j)); float q=dens(p,true); if(q<=.002) continue;
    float l=0.; for(float k=1.;k<=5.;k++) l+=dens(p+uSun*k*k*26.,false)*(2.*k-1.)*26.;
    float sh=exp(-l*.020)*.78+exp(-l*.0045)*.22; float pw=1.-exp(-q*9.); float h=(p.y-1100.)/1500.;
    vec3 L=uSunCol*sh*ph*(.34+.5*pw)*.42+uAmb*(.42+.75*h); float a=1.-exp(-q*min(dt,260.)*.034);
    C+=T*a*L; T*=1.-a; if(T<.01) break; }
  float D=1100./d.y; float f=1.-exp(-D/26000.); C=mix(C,horizonCol(d)*(1.-T),f*.8); return vec4(C,T);
}
vec3 skyFull(vec3 d){
  vec3 c=skyBase(d); float m=max(dot(d,uSun),0.);
  if(uNight>0.){ vec2 q=d.xz/(d.y+.35)*2.2; float s=texture2D(uFoam,q).a*texture2D(uFoam,q*1.7+.3).a; c+=vec3(.75,.85,1.)*smoothstep(.80,.95,s)*uNight*sat(d.y*3.)*1.2; }
  vec2 u=d.xz/(d.y+.16); vec2 w=(texture2D(uFoam,u*.05).gb-.5)*.16;       // high cirrus veil
  float ci=texture2D(uFoam,vec2(u.x*.055+u.y*.02,u.y*.24-u.x*.05)+w).b*.6+texture2D(uFoam,vec2(u.x*.16,u.y*.62)+w*2.).g*.4;
  c+= (uAmb*.55+uSunCol*(.035+.22*pow(m,7.)))*smoothstep(.52,.86,ci)*smoothstep(.05,.3,d.y)*.55*(1.-uCloud*.6);
  vec4 k=march(d); return c*k.a+k.rgb;
}`;
  const skyF = common + envLib + `varying vec3 vD; uniform vec4 uTear; uniform vec3 uRift;
float disc(vec3 d,vec3 p,float r,out vec2 q){ p=normalize(p); vec3 x=normalize(cross(vec3(0.,1.,0.),p)), y=cross(p,x); q=vec2(dot(d,x),dot(d,y))/r; return dot(d,p)>0.?length(q):9.; }
vec3 printSky(vec3 d){
  float cell=hs(floor(vec2(atan(d.z,d.x)*9.,d.y*14.))+floor(uSt*8.)*1.7), gl=step(1.-uGs*.5,cell); if(gl>.5) d=normalize(d+vec3(cell-.5,fract(cell*7.)-.5,fract(cell*13.)-.5)*.5);
  float h=max(d.y,0.); float v=sat(1.-pow(h,.55)*1.12); vec3 c=mix(uP[2],uP[4],step(.5,v+.6*(dotz(sat(v*1.5-.55),62.,.26)-.5)));
  c=mix(mix(uP[1],uP[2],step(.5,dotz(sat((v-.12)*3.),62.,.9))),c,step(.36,v)); vec2 q;
  // the sea of the next world, hanging overhead
  if(d.y>.36){ vec2 u=d.xz/d.y*2.6+vec2(uSt*.05,0.); vec2 f=vec2(fract(u.x+floor(u.y*2.)*.5)-.5,fract(u.y*2.)); float r=length(f*vec2(1.,.5)-vec2(0.,-.02)); float sc=step(.5,fract(r*7.-uSt*.3)); float on=smoothstep(.40,.66,d.y+.10*(texture2D(uFoam,u*.05).b-.5)); c=mix(c,mix(uP[0],uP[1],sc),step(.5,on+.7*(dotz(on,62.,.5)-.5))); }
  // worlds printed too close to this one
  for(int i=0;i<4;i++){ float fi=float(i); vec3 p=vec3(sin(fi*2.4+.6)*.9,.30+.17*fi-.06*fi*fi,cos(fi*2.4+.6)*.9); float rr=.17-.028*fi, r=disc(d,p,rr,q); vec3 k=pal(mod(fi+3.,5.)+1.-step(4.5,mod(fi+3.,5.)+1.)*2.); if(r<1.){ float sh=sat(.5+.6*(q.x*.7-q.y*.5)); vec3 b=mix(k,uP[0],dotz(sat(sh-.25),62.,.7)); b=mix(b,uP[5],step(.5,fract(q.y*3.+sin(q.x*4.+uSt+fi)*.25))*step(fi,1.5)*step(sh,.55)); c=mix(b,uP[0],step(.955,r)); } vec2 q2; float r2=disc(d,p+vec3(.03,-.012,.0),rr,q2); if(r>=1.&&r2<1.) c=uP[5]; if(i==1){ float e=length(vec2(q.x*.62,(q.y+q.x*.35)*2.6)); if(abs(e-1.12)<.07&&(r>1.||q.y+q.x*.35<0.)) c=mix(uP[5],uP[0],step(.05,abs(e-1.12))); } }
  // clouds: the real ones, cut out of paper
  { vec3 e=textureLod(uEnv,envUv(d),1.).rgb; float mn=min(e.r,min(e.g,e.b)),mx=max(e.r,max(e.g,e.b))+1e-3, k=mn/mx, lum=mx*mix(1.,7.,uNight); float cl=smoothstep(.62,.80,k)*step(.02,d.y)*(1.-smoothstep(.55,.8,d.y)); if(cl>.5){ c=lum>1.05?uP[5]:mix(uP[5],uP[3],dotz(sat(1.45-lum*1.1),62.,.35)); if(lum<.62) c=mix(uP[3],uP[2],dotz(sat(1.3-lum*1.7),62.,.8)); } else if(cl>.30) c=uP[0]; }
  // the sun, cut and rayed
  { float r=disc(d,uSun,.105,q); float a=atan(q.y,q.x); if(r<1.) c=mix(uP[5],uP[4],step(.72,r)*step(.5,fract(r*9.-uSt))); else if(r<1.12) c=uP[0]; else if(r<2.6+.5*uBeat&&fract(a*2.546+uSt*.10)<.42*(1.-(r-1.1)/2.1)) c=uP[5]; }
  // the tear out to sea, where the Slip leaks in
  { float az=atan(d.x-uTear.x,d.z), hgt=(d.y-.01)/uTear.z, w=uTear.y*(1.-hgt)*sqrt(max(hgt,0.))*2.2; float j=(texture2D(uFoam,vec2(d.y*2.1,.3+floor(uSt*6.)*.07)).g-.45)*.13*uTear.w+(hs(vec2(floor(d.y*38.),floor(uSt*6.)))-.5)*.03; float e=abs(az+j)-w*uTear.w*(1.+.25*uBeat); if(hgt>0.&&hgt<1.){ if(e<0.) c=slip(vec2((az+j)*2.0,(d.y-.20)*1.5),uSt); else if(e<.012) c=uP[5]; else if(e<.020) c=uP[0]; } }
  if(gl>.5) c=mix(c,pal(floor(cell*37.-floor(cell*37./6.)*6.)),.55);
  return c;
}
vec3 riftSea(vec3 d){ vec3 f=uRift, x=normalize(cross(vec3(0.,1.,0.),f)), y=cross(f,x); float w=dot(d,f); if(w<.05) return mix(uP[0],uP[1],dotz(sat(d.y*.7+.5),60.,.4)); vec2 p=vec2(dot(d,x),dot(d,y))/w*1.05; float r=length(p); vec3 c=slip(p,uSt*1.25); float dk=smoothstep(.55,1.5,r); return mix(c,mix(uP[0],uP[2],dotz(sat(d.y*.8+.4),60.,.4)),step(.5,dk+.5*(dotz(dk,60.,.9)-.5))); }
void main(){ vec3 d=normalize(vD); if(cmx()>.5){ gl_FragColor=vec4(lensUnder(d)>.5?riftSea(d):printSky(d),1.25); return; } if(lensUnder(d)>.5){ gl_FragColor=vec4(uwLight(d),1.25); return; } d=normalize(vec3(d.x,max(d.y,.0006),d.z)); float c=dot(d,uSun);
  // the painted sky is only so sharp: crinkle the cloud edges with fine noise and lift their contrast
  vec2 sp=d.xz/(d.y+.16); vec3 w1=texture2D(uFoam,sp*.62).rgb-.47, w2=texture2D(uFoam,sp*2.3+.3).rgb-.47; vec3 dd=normalize(d+(vec3(w1.g,w1.b*.7,w1.r)*.0085+vec3(w2.g,w2.b*.7,w2.r)*.0040)*smoothstep(.01,.14,d.y)); dd.y=max(dd.y,.0006); vec3 s0=textureLod(uEnv,envUv(dd),0.).rgb, sb=textureLod(uEnv,envUv(dd),3.2).rgb; vec3 sd=s0-sb; vec3 s=s0+(max(sd,0.)*.30+min(sd,0.)*.05)*smoothstep(.0,.10,d.y)+uSunCol*(smoothstep(.99982,.99992,c)*7.*(1.-smoothstep(.45,.85,uCloud))+.5*pow(max(c,0.),1800.))*(1.-uCloud*.92); gl_FragColor=vec4(s,1.25); }`;
  const envF = common + clouds + `varying vec2 vUv; void main(){ float p=(vUv.x-.5)*2.*PI,e=vUv.y*vUv.y*PI*.5; vec3 d=vec3(cos(e)*cos(p),max(sin(e),.0004),cos(e)*sin(p)); gl_FragColor=vec4(min(skyFull(d),vec3(14.)),1.); }`;
  const quadV = `varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,0.,1.); }`;

  /* Tileable textures made once at load */
  const noiseLib = `
precision highp float; varying vec2 vUv;
vec2 h2(vec2 p){p=vec2(dot(p,vec2(127.1,311.7)),dot(p,vec2(269.5,183.3)));return fract(sin(p)*43758.5453);}
float gn(vec2 p,float per){vec2 i=floor(p),f=fract(p),u=f*f*f*(f*(f*6.-15.)+10.);
#define GR(o) dot(normalize(h2(mod(i+o,per))*2.-1.+1e-4),f-o)
 return mix(mix(GR(vec2(0,0)),GR(vec2(1,0)),u.x),mix(GR(vec2(0,1)),GR(vec2(1,1)),u.x),u.y)*.7+.5;}
float fbm(vec2 p,float per,int o){float a=.5,s=0.,t=0.;for(int i=0;i<o;i++){s+=a*gn(p*per+float(i)*7.,per);t+=a;a*=.52;per*=2.;}return s/t;}
vec2 wor(vec2 p,float per){p*=per;vec2 i=floor(p),f=fract(p);float a=9.,b=9.;
 for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec2 o=vec2(x,y);vec2 r=o+h2(mod(i+o,per)+3.7)-f;float d=dot(r,r);if(d<a){b=a;a=d;}else if(d<b)b=d;}
 return sqrt(vec2(a,b));}`;
  const foamGen = noiseLib + `void main(){
  vec2 p=vUv; vec2 w=vec2(fbm(p,6.,4),fbm(p+.31,6.,4))-.5; vec2 q=p+w*.11;
  vec2 a=wor(q,7.),b=wor(q+w*.04,15.),c=wor(p+w*.05,34.);
  float web=(1.-smoothstep(0.,.34,a.y-a.x))*.55+(1.-smoothstep(0.,.36,b.y-b.x))*.32+(1.-smoothstep(0.,.4,c.y-c.x))*.2;
  web=clamp(web*mix(.55,1.35,fbm(p+.7,5.,4))+.06,0.,1.);
  vec2 k1=wor(p+w*.06,9.),k2=wor(p+w*.05,21.); float puff=(1.-k1.x)*.5+(1.-k2.x)*.26+fbm(p,16.,5)*.34-.08;
  float lo=fbm(p+.13,4.,6); lo=clamp((lo-.5)*1.7+.5,0.,1.);
  gl_FragColor=vec4(web,clamp(puff,0.,1.),lo,1.-wor(p,60.).x); }`;
  /* a patch of wind sea, re-solved every frame with real dispersion: rg for a 61 m tile, ba for a 19 m tile */
  const nrmGen = `precision highp float; varying vec2 vUv; uniform float uTime; void main(){
  vec2 g=vec2(0.),g2=vec2(0.);
  for(int i=0;i<46;i++){ float fi=float(i); float k=2.+floor(pow(fi/46.,1.7)*40.); float r0=fract(sin(fi*12.9898+4.1)*43758.5453); float an=mod(fi,3.)<2.?1.5708+(r0-.5)*2.7:r0*6.2831853;
    vec2 v=floor(vec2(cos(an),sin(an))*k+.5); float m=max(length(v),1.); float A=.50/pow(m,1.12); float ph=fract(sin(fi*78.233+1.7)*24634.6345)*6.2831853, w=sqrt(9.81*6.2831853*m/61.);
    float t0=dot(v,vUv)*6.2831853+ph, t=t0-w*uTime, t2=t0+2.-w*1.79*uTime; g+=A*exp(sin(t)-1.)*cos(t)*v; g2+=A*exp(sin(t2)-1.)*cos(t2)*v; }
  gl_FragColor=vec4(g,g2)*1.05; }`;

  /* solid objects: riders, ski, buildings, cliff */
  const solidV = `varying vec3 vP,vN,vC,vL; varying vec2 vX; attribute vec3 color; uniform vec3 uTint; uniform float uInst;
#ifdef SKIN
attribute vec4 bi,bw; attribute vec2 aux; uniform mat4 uBones[15];
#endif
#ifdef GHOST
uniform float uTime;
#endif
#ifdef MANTA
uniform float uFlap;
#endif
#ifdef USE_INSTANCING
attribute vec3 icol;
#endif
#ifdef BTEX
attribute vec4 buv; varying vec4 vB4;
#endif
#ifdef STONE
attribute vec3 aS; varying vec3 vS;
#endif
#ifdef CROWD
attribute vec3 posB,nrmB,pvt,pvtB,icol2; attribute vec2 prt; attribute vec4 ih; uniform vec3 uLook; uniform float uCheer,uTime;
#endif
void main(){ vec4 p=vec4(position,1.); vec3 n=normal; vX=vec2(1.,0.);
#ifdef CROWD
 /* a person: standing pose to excited pose, breathing, shifting weight, and a head that follows the surfer */
 { float ph=ih.z*6.2832, pt=prt.x, st=ih.w, wk=step(1.5,prt.y), hw=prt.y-2.*wk, bz=ih.x*.6+ih.y*.4;
   float idle=smoothstep(.965,1.,sin(uTime*(.16+.10*ih.x)+ph*3.)), ch=uCheer*smoothstep(0.,.35,uCheer*1.3-bz*.75), w=max(idle*.85,ch*(.72+.28*sin(uTime*8.5+ph)));
   if(wk>.5) w=.5+.5*sin(uTime*4.4+ph);
   p.xyz=mix(position,posB,w); n=normalize(mix(normal,nrmB,w)); vec3 pv=mix(pvt,pvtB,w);
   float on=1.; if(pt>5.5&&pt<6.5) on=step(st,.34); else if(pt>6.5&&pt<7.5) on=step(.34,st)*step(st,.50); else if(pt>7.5&&pt<8.5) on=step(.50,st)*step(st,.70); else if(pt>8.5&&pt<9.5) on=step(.70,fract(st*7.3+ih.x)); if(on<.5) p.xyz=pv;      // hair, caps, hats and packs, for those who have them
   vec3 o=(modelMatrix*instanceMatrix*vec4(0.,0.,0.,1.)).xyz, ld=transpose(mat3(instanceMatrix))*(transpose(mat3(modelMatrix))*(uLook-o)); float yaw=clamp(atan(ld.x,ld.z),-1.05,1.05)*(1.-wk)*step(ih.y,.86), a=yaw*(hw>.5?1.:.34*smoothstep(.95,1.45,p.y)), c=cos(a), s=sin(a); vec3 q=p.xyz-vec3(pv.x,0.,hw>.5?pv.z:0.); p.x=q.x*c+q.z*s+pv.x; p.z=q.z*c-q.x*s+(hw>.5?pv.z:0.); n.xz=vec2(n.x*c+n.z*s,n.z*c-n.x*s);
   float up=max(p.y-.1,0.); p.x+=.016*sin(uTime*.61+ph)*up; p.z+=.011*sin(uTime*.47+ph*1.7)*up+.004*sin(uTime*1.7+ph)*step(1.,p.y); p.y+=ch*.13*abs(sin(uTime*5.6+ph))*step(.45,ih.y)*step(.05,pv.y-1.1);
   if(pt>5.5&&pt<6.5) p.x+=.03*sin(uTime*6.+ph+p.y*9.)*(1.65-p.y)*3.;
   if(wk>.5){ float u=fract(uTime*.045+ih.z)*2., d=u<1.?1.:-1.; p.xz*=d; n.xz*=d; p.z+=(u<1.?u:2.-u)*6.-3.; }
   vec3 sk=mix(vec3(.62,.36,.24),vec3(.16,.075,.04),smoothstep(.45,1.,ih.x)), hr=st<.12?vec3(.42,.28,.12):ih.y>.85?vec3(.30,.29,.28):mix(vec3(.018,.012,.009),vec3(.11,.055,.025),ih.y);
   vC=pt<.5?icol:pt<1.5?icol2:pt<2.5?sk:pt<3.5?hr:pt<4.5?mix(vec3(.03),vec3(.55),step(.72,ih.x)):pt<5.5?vec3(.012):pt<6.5?hr:pt<8.5?mix(icol2*.8,vec3(.45,.06,.04),step(.6,ih.x)):pt<9.5?mix(vec3(.02,.025,.03),vec3(.20,.05,.02),step(.7,ih.y)):icol*.55; vX=vec2(pt,p.y); }
#else
 vC=color*uTint;
#ifdef BTEX
 vB4=buv;
#endif
#endif
#ifdef STONE
 vS=aS;
#endif
#ifdef SKIN
 mat4 B=uBones[int(bi.x)]*bw.x+uBones[int(bi.y)]*bw.y+uBones[int(bi.z)]*bw.z+uBones[int(bi.w)]*bw.w; p=B*p; n=normalize(mat3(B)*n); vX=aux;
#endif
#ifdef MANTA
 { float s=abs(p.z)/3.1, ph=uFlap-s*1.5+p.x*.35, a=.16+.95*s*s; p.y+=a*sin(ph)*s*1.25; n.z-=sign(p.z)*cos(ph)*.5*s; n=normalize(n); p.y+=.12*sin(uFlap-1.)*(1.-s); }
#endif
#ifdef USE_INSTANCING
 p=instanceMatrix*p; n=mat3(instanceMatrix)*n;
#ifndef CROWD
 vC*=icol;
#endif
#endif
 vL=position; vec4 w=modelMatrix*p;
#ifdef GHOST
 w.xyz+=vec3(sin(w.y*2.6+uTime*4.1),sin(w.x*2.1+uTime*3.3),sin(w.y*1.9+uTime*2.7))*.045;
#endif
 vP=w.xyz; vN=normalize(mat3(modelMatrix)*n); gl_Position=projectionMatrix*viewMatrix*w; }`;
  const solidF = common + wave + `
varying vec3 vP,vN,vC,vL; varying vec2 vX; uniform vec3 uTint;
#ifdef BTEX
uniform sampler2D uBt; varying vec4 vB4;
#endif
uniform vec3 uScatS; uniform float uGloss, uRock, uEmit, uWet, uGhost, uVar, uEcho, uBrk, uFlk;
#ifdef STONE
varying vec3 vS; uniform vec4 uLan; uniform vec2 uPlan[8]; uniform float uTop; float gEdge;
/* the fort. vS: metres along the wall, what it is made of, length of the wall */
vec3 stone(vec3 C,inout vec3 N,inout float shade){
  float kd=vS.y, y=vL.y; if(kd<.5||kd>5.5) return C; vec3 Tn=normalize(vec3(N.z,0.,-N.x)+1e-5); vec4 w=texture2D(uFoam,vec2(vS.x,y)/9.3), w2=texture2D(uFoam,vec2(vS.x*1.2,y*.22)/33.+.3), w3=texture2D(uFoam,vec2(vS.x,y)/2.7+.6);
  if(kd>3.5){      // paving, worn along the middle and darker where the wall keeps it damp
    vec2 p=vL.xz, g=vec2(dot(p,vec2(.72,.69))/1.10,dot(p,vec2(-.69,.72))/.74); float rw=floor(g.y); g.x+=.37*mod(rw,2.)+.2*hs(vec2(rw,3.)); vec2 id=vec2(floor(g.x),rw), f=abs(fract(g)-.5); float fw=max(fwidth(g.x),fwidth(g.y)), jt=(1.-smoothstep(.0,.035+fw,.5-max(f.x,f.y*1.02+.0)))*(1.-smoothstep(.25,.9,fw)); vec4 t1=texture2D(uFoam,p/13.), t2=texture2D(uFoam,p/3.1);
    C*=mix(.92,1.05,hs(id))*mix(.80,1.10,t1.b)*mix(.90,1.06,t2.g); C=mix(C,C*.62,jt*.7); C=mix(C,C*vec3(.60,.62,.55),smoothstep(.55,.8,t1.r*.6+t1.g*.5)*.6);
    float de=9.; vec2 sd=uSun.xz*vec2(uDir,1.)/max(uSun.y,.06); for(int i=0;i<8;i++){ vec2 a=uPlan[i], b=uPlan[(i+1)%8], e=b-a, q=a-p; float t=clamp(-dot(q,e)/dot(e,e),0.,1.), d=length(q+e*t); de=min(de,d); float cr=sd.x*e.y-sd.y*e.x; if(abs(cr)>1e-4){ float h=(q.x*e.y-q.y*e.x)/cr, u=(q.x*sd.y-q.y*sd.x)/cr; if(h>0.&&u>-.02&&u<1.02) shade=min(shade,smoothstep(1.10,1.22,h)); } }
    if(vL.y>uTop-.5){ vec2 q=p-uLan.xy; float l=length(sd), k=-dot(q,sd)/max(l*l,1e-4); if(k>0.&&k<uLan.w){ float d=length(q+sd*k), r=k<uLan.w*.72?uLan.z:uLan.z*.18; shade=min(shade,smoothstep(r,r+.12+.04*k,d)); } }
    C*=mix(.62,1.,smoothstep(.75,2.6,de)); return C; }
  float e=min(vS.x,vS.z-vS.x), row=floor(y/.98), qw=kd<1.5?(mod(row,2.)>.5?2.05:1.15):0.; vec3 up=vec3(0.,1.,0.); float fw=max(fwidth(vS.x),fwidth(y));
  if(e<qw||kd>2.5){ vec2 g=kd>2.5?vec2(vS.x/1.7+.5*mod(row,2.),y/.98):vec2(.5,y/.98); vec2 f=abs(fract(g)-.5); float jt=kd>2.5?step(.47,f.x):max(1.-smoothstep(.0,.05,qw-e),smoothstep(.45,.48,f.y)); vec3 c=mix(vec3(.60,.44,.31),vec3(.70,.60,.45),hs(vec2(row,floor(e<vS.z*.5?vS.x:9.)*0.+floor(g.x)))); c*=.80+.35*w3.g; C=mix(kd>2.5?C*(.72+.5*w.g):c,C*.4,jt*.55*(1.-smoothstep(.1,.5,fw))); N=normalize(N+(Tn*(w3.r-.5)+up*(w3.b-.5))*.35); }
  else { /* squared blocks laid in rows: every row its own height, every block its own length, some split in two */
    vec2 p=vec2(vS.x,y)+(w.gb-.5)*.26+(w3.rg-.5)*.07; float rh=.50, rw=floor(p.y/rh), dy=p.y-rw*rh, bw=.62+.62*hs(vec2(rw,5.)), cx=p.x/bw+hs(vec2(rw,2.))*7., ci=floor(cx), fx=cx-ci; if(fx<(hs(vec2(ci,rw))-.5)*.56) ci-=1.; else if(fx>1.+(hs(vec2(ci+1.,rw))-.5)*.56) ci+=1.;
    float dl=(cx-ci-(hs(vec2(ci,rw))-.5)*.56)*bw, dr=(ci+1.+(hs(vec2(ci+1.,rw))-.5)*.56-cx)*bw, h2=hs(vec2(ci,rw)+9.7), hh=rh, half2=step(.62,h2)*step(.5,dl+dr); if(half2>.5){ hh=rh*.5; h2=fract(h2*7.+step(hh,dy)*.37); dy=mod(dy,hh); } float h=hs(vec2(ci*3.1+h2,rw)), db=min(dy,hh-dy), ds=min(dl,dr); vec2 k=max(.075-vec2(ds,db),0.); float d=.075-length(k);
    float fd=smoothstep(.35,1.15,fw/.42), mo=smoothstep(.012,.060,d), old=smoothstep(.35,.7,w2.r+.25*smoothstep(.2,-.8,N.z)-.12); vec3 s=mix(vec3(.52,.38,.235),vec3(.55,.445,.315),h); s=mix(s,vec3(.52,.300,.195),step(.70,h2)*.85); s=mix(s,vec3(.23,.185,.145),step(h2,.13)*.8); s*=.74+.44*fract(h*7.3); s*=.72+.56*w3.g; s*=mix(1.,.80,smoothstep(.5,.75,w3.b)); vec3 mt=mix(vec3(.40,.325,.225),vec3(.105,.092,.080),old)*(.7+.5*w3.b);
    vec3 rb=mix(mix(mt,s,mo),vec3(.415,.310,.205)*(.84+.30*w.g)*mix(1.,.86,old),fd); gEdge=(1.-mo)*(1.-fd); float tx=(1.-smoothstep(0.,.11,ds))*(dl<dr?-1.:1.), ty=(1.-smoothstep(0.,.09,db))*(dy<hh*.5?-1.:1.); vec3 Nr=normalize(N+(Tn*(tx*.55+(w3.r-.5)*.5+(h-.5)*.22)+up*(ty*.55+(w3.b-.5)*.5))*(1.-fd));
    if(kd<1.5){ C=rb; N=Nr; }
    else { vec3 pl=C.r>.35?vec3(.80,.62,.40)*(.80+.30*w2.g)*(.90+.18*w.g)*(.94+.1*w3.g):C*(.7+.6*w.g); float gone=smoothstep(.60,.70,w.b*.62+w2.r*.50+.10*smoothstep(3.,0.,y))*step(.35,C.r); pl=mix(pl,pl*vec3(.86,.66,.46),smoothstep(.55,.9,w2.b)*.35*smoothstep(2.5,8.5,y)); C=mix(pl,rb,gone); N=normalize(mix(N+(Tn*(w3.r-.5)+up*(w3.b-.5))*.14,Nr,gone)); } }
  /* a hundred winters: black lichen running down from the string course, salt and damp from below */
  float tp=mod(y,1e3), run=smoothstep(.46,.78,w2.b*.75+w.r*.30)*exp(-max(uTop-1.9-y,0.)/3.6)*step(y,uTop-1.6); float side=smoothstep(.1,-.7,N.z); C*=mix(vec3(1.),vec3(.36,.345,.32),run*(.62+.30*side)); C*=mix(vec3(1.),vec3(.47,.45,.41),smoothstep(uTop-1.9,uTop+.3,y)*smoothstep(.40,.62,w.b+.12*side)*.75); C*=mix(.55,1.,smoothstep(-1.,2.6,y+w.g*2.)); C*=mix(1.,.80,side);
  return C; }
#endif
#ifdef SKIN
uniform float uKit; uniform vec3 uKa,uKb,uKs,uKh,uKc,uKi;
/* flat colours of a character's kit. a wetsuit, b its panels or the shorts, s skin, h helmet, hair or cap, c the tee, i hair under a cap */
vec3 kitc(vec3 q,float pt){ float ax=abs(q.x);
  if(pt<.5){ if(uKit>2.5) return uKs; if(uKit>1.5) return mix(uKa,uKb,step(1.375,q.y+.10*ax)*step(ax,.41)); float p=step(.29,ax)*step(ax,.45)*step(1.,q.y)+step(abs(q.z+.012+.02*sin(q.y*6.)),.020)*step(q.y,.96); return mix(uKa,uKb,min(p,1.)); }
  if(pt>6.5) return uKc; if(pt<1.5) return uAcc; if(pt<2.5) return uKs; if(pt<3.5) return uKh; if(pt<4.5) return uKit>2.5?mix(vec3(.80),vec3(.03),step(.045,q.y)*step(q.y,.115)):vec3(.010); return pt<5.5?uKb:uKi; }
#endif
/* Overprint's suit: ultramarine, a cream shell, one wide mint visor, and a wave of orange that wraps the body off register */
vec3 suit(vec3 q,float pt,float vr){ float ax=abs(q.x); vec3 blue=vec3(.006,.115,.085), cream=vec3(1.,.90,.72), org=vec3(1.,.20,.035), mint=vec3(.12,.95,.62), ink=vec3(.012,.006,.045); vec3 c=blue;
  float wv=q.y-1.02-.16*sin(q.x*7.+q.z*5.+.6), bandA=step(abs(wv),.052), bandB=step(abs(wv+.095),.018), leg=step(q.y,.98)*step(abs(fract((q.y+q.x*.5+q.z*.6)*2.1)-.5),.085), arm=step(1.,q.y)*step(.30,ax)*step(abs(fract((ax+q.z*.5)*5.2)-.5),.13);
  if(pt<.5){ c=mix(c,org,max(bandA,max(leg,arm))); c=mix(c,cream,bandB*step(ax,.24)); c=mix(c,cream,step(.60,ax)*step(1.,q.y)); }
  else if(pt<1.5){ c=mix(blue*1.5,org,step(q.y+.22*q.x,1.23)*step(1.10,q.y+.22*q.x)); vec2 e=vec2(q.x,q.y-1.355); float r1=length(e-vec2(-.028,.014)),r2=length(e-vec2(.028,.014)),r3=length(e-vec2(0.,-.030)); float n=step(r1,.044)+step(r2,.044)+step(r3,.044); if(n>.5) c=n>2.5?ink:n>1.5?org:r1<.044?mint:r2<.044?cream:vec3(1.,.78,.10); }   // three plates that never quite line up
  else if(pt<2.5){ c=ink; if(q.y>1.5){ float v=length(vec2(ax*.62,(q.y-1.694)*1.75)); c=mix(ink,mint,step(v,.052)*step(.03,q.z)); c=mix(c,cream,step(abs(q.x*.8+q.y-1.722),.006)*step(v,.052)*step(.03,q.z)); } else c=cream; }
  else if(pt<3.5){ c=cream; float fn=abs(q.x); c=mix(c,org,step(fn,.020)*step(1.70,q.y)); c=mix(c,ink,step(abs(q.y-1.715-.25*q.z),.006)*step(.05,ax)); c=mix(c,mint,step(length(vec2(q.z+.01,q.y-1.70)),.026)*step(.06,ax)); }
  else { c=org; c=mix(c,cream,step(q.y,.032)); }
  if(vr>.5&&vr<1.5){ vec3 g=abs(fract(q*17.)-.5); float ln=step(.44,max(g.x,max(g.y,g.z))); c=mix(vec3(.02,.10,.55),vec3(.85,.95,1.),max(ln,step(.35,dot(c,vec3(.4)))*.0)); }        // blueprint
  else if(vr>1.5&&vr<2.5){ float l=dot(c,vec3(.35,.45,.2)); c=mix(ink,cream,dotz(sat(l*1.6+.1),150.,.5)); c=mix(c,org,step(.5,bandA)); }                                              // newsprint
  else if(vr>3.5&&vr<4.5){                       // Grain: a woodcut. the lines follow the grain of the block
    float n=texture2D(uFoam,vec2(q.x*.8+q.z*.5,q.y*.35)).g, w=sin((q.y*1.1+q.z*.35+n*.16)*(pt>1.5&&pt<4.?230.:150.)); vec3 pap=vec3(.93,.74,.46), wd=vec3(.13,.030,.012), rs=vec3(.55,.075,.02); c=mix(wd,pt>.5&&pt<1.5?rs*1.5:pt>3.5?wd*2.5:pap,step(-.15+.55*step(q.y,.98)*step(pt,.5),w)); if(pt>1.5&&pt<3.5&&q.y>1.5){ c=mix(c,rs,step(abs(q.y-1.70),.018)*step(0.,q.z)); } }
  else if(vr>4.5&&vr<5.5){                       // Pane: leaded glass
    vec2 u=vec2(q.x*1.0+q.z*.8,q.y)*(pt>1.5&&pt<4.?17.:8.5), i=floor(u); float d1=9.,d2=9.,id=0.; for(int a=-1;a<2;a++) for(int b=-1;b<2;b++){ vec2 o=i+vec2(float(a),float(b)); vec2 p=o+vec2(hs(o),hs(o+7.7))-u; float d=dot(p,p); if(d<d1){ d2=d1; d1=d; id=hs(o+3.1); } else if(d<d2) d2=d; }
    vec3 gl=id<.2?vec3(.85,.02,.12):id<.4?vec3(1.,.48,.02):id<.6?vec3(.0,.42,.36):id<.8?vec3(.10,.09,.72):vec3(.75,.06,.50); c=mix(ink,gl*(.75+.5*hs(vec2(id,2.)))+.01,smoothstep(.10,.16,sqrt(d2)-sqrt(d1))); }
  else if(vr>5.5){                               // Stitch: crosses on linen
    float k=pt>1.5&&pt<4.?62.:40.; vec2 u=vec2(q.x+q.z*.6,q.y)*k, f=abs(fract(u)-.5), i=floor(u); float x=step(abs(f.x-f.y),.17)*step(max(f.x,f.y),.46); float r=mod(i.y,14.), zz=abs(mod(i.x,8.)-4.); vec3 th=r<1.?vec3(.62,.02,.05):abs(r-3.-zz*.75)<1.?vec3(.04,.12,.50):r>11.?vec3(.95,.50,.04):vec3(.62,.02,.05); vec3 ln=vec3(.90,.80,.64); float on=(r<1.||r>11.||abs(r-3.-zz*.75)<1.)?1.:0.; if(pt>.5&&pt<1.5) on=1.-on; c=mix(ln*(.80+.14*step(.25,f.x)),th,max(x,.35)*on); if(pt>3.5) c=mix(vec3(.04,.12,.50),ln,x); }
  else if(vr>2.5){ c=vec3(c.g,c.b,c.r)*1.3+vec3(.05,0.,.1); }                                                                                                                       // wrong plates
  return c; }
void main(){
  vec3 N=normalize(vN),V=normalize(uCam-vP); if(!gl_FrontFacing) N=-N; vec3 C=vC; float glo=uGloss, ao=1.; bool uw=lensUnder(-V)>.5;
#ifdef BTEX
  if(vB4.w>.5) C=texture2D(uBt,vec2(vB4.x,(clamp(vB4.y*.5+.5,.008,.992)+step(0.,vB4.z))*.5)).rgb*uTint;
#endif
#ifdef SKIN
  ao=vX.x; { float pt=vX.y; vec3 q=vL; float ax=abs(q.x); if(uKit>.5) C=kitc(q,pt); vec3 bc=C;
    vec4 w1=texture2D(uFoam,vec2(q.x+q.z*.7,q.y*1.7)*1.1), w2=texture2D(uFoam,vec2(q.z-q.x*.6,q.y*.8)*3.7+.3);
    if(uKit>2.5&&(pt<1.5||pt>4.5)){                // cotton, skin, board shorts and short hair
      bool cl=pt>4.5; if(pt>5.5&&pt<6.5){ float s=texture2D(uFoam,vec2(q.x*9.+q.z*7.,q.y*3.)).g; C*=.55+.9*s; N=normalize(N+(vec3(w2.g,s,w2.b)-.5)*.6); glo=.10; }
      else if(cl){ float f=sin(q.y*34.+w1.b*9.+q.z*13.)*.5+.5; N=normalize(N+vec3(w1.g-.5,(f-.5)*.35,w1.b-.5)*.55); C*=.80+.22*f+.12*w2.g; glo=.03;
        if(pt>6.5){ float r=length(vec2(q.x,(q.y-1.30)*1.05)); float on=step(.02,q.z); C=mix(C,vec3(.95,.30,.07),on*(1.-smoothstep(.052,.055,r))*step(1.285,q.y)); C=mix(C,vec3(.04,.20,.45),on*step(abs(q.y-1.262+.010*sin(q.x*60.)),.006)*step(ax,.075)); float cl2=length(vec3(q.x,(q.y-1.548)*1.02,q.z-.010)); C*=1.-.16*smoothstep(.086,.083,cl2); C*=1.-.35*smoothstep(.0022,.0,abs(cl2-.086)); C*=1.-.3*smoothstep(.0022,.0,abs(q.y-.913)); }
        else { C=mix(C,uKc,step(abs(ax-.150-.02*q.y),.010)*step(q.y,.96)); C=mix(C,uKc,step(abs(q.y-.995),.012)); C=mix(C,vec3(.85),step(ax,.006)*step(.90,q.y)*step(.05,q.z)); } }
      else { C*=.88+.26*w2.g; C=mix(C,C*vec3(1.10,.82,.76),smoothstep(.05,.0,abs(q.y-.525))*.35+smoothstep(.05,.0,abs(ax-.43))*step(1.,q.y)*.35); glo=.12; }
    }
    else if(pt<.5){                                    // neoprene: panels, glued seams, creases at the joints, water sheen
      float knee=exp(-pow((q.y-.525)/.10,2.)), elb=exp(-pow((ax-.43)/.09,2.))*step(1.,q.y), waist=exp(-pow((q.y-1.10)/.09,2.))*step(ax,.2);
      float cr=sin(q.y*150.+w1.b*16.+q.z*20.)*.5+.5; float cre=(knee*.8+elb*.8+waist)*cr;
      N=normalize(N+vec3(w2.g-.5,(w1.b-.5)*1.2+(cr-.5)*(knee+elb+waist)*.55,w2.b-.5)*.30);
      float seam=0.; seam=max(seam,1.-smoothstep(.002,.006,abs(q.z+.012+.02*sin(q.y*7.)))*1.); seam*=step(q.y,1.02)+step(.24,ax);
      seam=max(seam,1.-smoothstep(.002,.005,abs(q.y-.66-.05*q.z*9.))); seam=max(seam,1.-smoothstep(.002,.005,abs(q.y-.40)));
      float pad=smoothstep(.02,.035,q.z)*smoothstep(.41,.43,q.y)*(1.-smoothstep(.62,.64,q.y));
      C=mix(C,C*1.9+.004,pad); C=mix(C,bc*3.2+.012,seam*.55); C*=1.-.35*cre;
      float cuff=smoothstep(.595,.600,ax)*(1.-smoothstep(.612,.617,ax))*step(1.,q.y); C=mix(C,uAcc,cuff+smoothstep(.33,.335,ax)*(1.-smoothstep(.36,.365,ax))*step(1.,q.y));
      glo=.08+.15*smoothstep(.45,.75,w1.b);
    } else if(pt<1.5){                            // inflation vest: quilted panels, zip, buckled straps, pull tabs
      float rib=sin(q.y*2.*PI/.082); N=normalize(N+vec3(0.,-rib*.20,0.)+(vec3(w2.g,w1.b,w2.b)-.5)*.16); C=uAcc*mix(.72,1.05,.5+.5*cos(q.y*2.*PI/.082+PI));
      float st=max(1.-smoothstep(.013,.016,abs(q.y-1.165)),1.-smoothstep(.013,.016,abs(q.y-1.315))); C=mix(C,vec3(.018),st);
      float zip=(1.-smoothstep(.007,.010,abs(q.x)))*step(0.,q.z); C=mix(C,vec3(.02),zip); float bk=(1.-smoothstep(.020,.023,abs(q.x-.045)))*st*step(0.,q.z); C=mix(C,vec3(.32),bk*.8);
      float tab=(1.-smoothstep(.009,.012,abs(ax-.10)))*step(0.,q.z)*step(1.18,q.y)*step(q.y,1.25); C=mix(C,vec3(.85,.62,.03),tab); C*=.80+.36*w2.g; glo=.05;
      float mark=step(q.z,0.)*(1.-smoothstep(.058,.062,length(vec2(q.x,(q.y-1.35)*1.))));
      C=mix(C,vec3(.80),mark*step(.0,sin((q.x+q.y)*90.))*.9);
    } else if(pt<2.5){ C*=.86+.3*w2.g; C=mix(C,C*vec3(1.12,.80,.74),smoothstep(.025,.0,abs(q.y-1.632))*step(.07,q.z)*.6+smoothstep(.02,.0,length(q-vec3(0.,1.672,.108)))*.4);
      vec2 e=vec2(ax-.031,q.y-1.6925); float fz=step(.055,q.z), lid=.0072*(1.-pow(min(abs(e.x)/.0150,1.),2.)), in1=(1.-smoothstep(-.0010,.0008,abs(e.y)-lid))*fz, rim=(1.-smoothstep(.0004,.0026,abs(e.y-lid)))*step(abs(e.x),.0155)*fz; C=mix(C,C*.55,(1.-smoothstep(.010,.021,length(e*vec2(.8,1.3))))*fz*.55);
      vec3 ey=mix(vec3(.50,.47,.44),uKit>1.5&&uKit<2.5?vec3(.05,.10,.10):vec3(.050,.024,.010),1.-smoothstep(.0052,.0066,length(e))); ey=mix(ey,vec3(.004),1.-smoothstep(.0022,.0032,length(e))); ey=mix(ey,vec3(1.),1.-smoothstep(.0008,.0016,length(vec2(q.x-sign(q.x)*.031+.0022,e.y-.0026)))); C=mix(C,ey,in1); C=mix(C,vec3(.018,.012,.010),rim);
      float bw=(1.-smoothstep(.0022,.0048,abs(q.y-1.7145-.10*(ax-.022)*step(ax,.036)+.30*max(ax-.036,0.))))*smoothstep(.012,.017,ax)*(1.-smoothstep(.046,.054,ax))*step(.045,q.z); C=mix(C,uKit>2.5?uKi*.55:uKit>1.5?uKh*.30:vec3(.022,.014,.010),bw*(.65+.35*w2.g)); glo=.13; }
    else if(pt<3.5&&uKit>1.5){ if(uKit<2.5){ float an=atan(q.x,q.z+.02)+q.y*1.2+(w1.g-.5)*.5, s=texture2D(uFoam,vec2(an*1.3,q.y*.7)).g, s2=texture2D(uFoam,vec2(an*5.1,q.y*1.4+.3)).b; C*=.36+.80*s+.62*s2; C=mix(C,C*vec3(.50,.40,.30),smoothstep(1.72,1.62,q.y)*.6+smoothstep(.55,.25,ao)*.4); N=normalize(N+vec3((s2-.5)*cos(an),(s-.5)*.4,-(s2-.5)*sin(an))*.55); glo=.14; }
      else { float an=atan(q.z,q.x), pn=1.-smoothstep(.0,.05,abs(fract(an/1.0472)-.5)*1.0472); C*=.86+.2*w2.g; C*=1.-.35*pn*step(1.735,q.y); C=mix(C,uAcc,step(length(q-vec3(0.,1.826,-.010)),.012)); float ar=length(vec2(q.x,q.y-1.750)); C=mix(C,uKi*.55,step(.0,q.z)*step(1.755,q.y)*(1.-smoothstep(.028,.030,ar))); C*=1.-.4*step(.0,q.z)*(1.-smoothstep(.0,.003,abs(ar-.031))); glo=.05; } }
    else if(pt<3.5){ float st=1.-smoothstep(.013,.016,abs(q.x)); st=max(st,(1.-smoothstep(.004,.007,abs(ax-.026)))); C=mix(C,uAcc,st*step(1.70,q.y)); glo=.6; float vent=(1.-smoothstep(.006,.009,length(vec2(q.z-.0,(q.y-1.75)))))*step(.05,ax)+(1.-smoothstep(.006,.009,length(vec2(q.z+.035,(q.y-1.745)))))*step(.05,ax); C=mix(C,vec3(.02),vent); }
    else { glo=.35; C=mix(C,uAcc*.6,(1.-smoothstep(.004,.007,abs(q.y-.030)))); }
    C*=mix(.72,1.,ao);
  }
#endif
#ifdef MANTA
  { float s=abs(vL.z); float bel=smoothstep(.05,-.15,N.y); vec4 t=texture2D(uFoam,vL.xz/3.1+.2); vec3 top=mix(vec3(.010,.016,.024),vec3(.035,.050,.062),t.g); top=mix(top,vec3(.55,.60,.62),(1.-smoothstep(.10,.34,abs(length(vec2(vL.x-.55,(s-1.0)*.72))-.42)+t.b*.25))*step(.25,s)*.8);
    vec3 bot=mix(vec3(.60,.66,.68)*(.75+.4*t.b),vec3(.06,.07,.08),smoothstep(.80,.88,texture2D(uFoam,vL.xz/2.3).a)*step(s,1.6)*step(-.6,vL.x)); bot=mix(bot,vec3(.06,.07,.08),smoothstep(1.5,2.9,s+t.b*.4)); float gill=0.; for(int i=0;i<5;i++) gill=max(gill,1.-smoothstep(.015,.03,abs(vL.x-.55+float(i)*.17+.1*s))); bot=mix(bot,vec3(.05),gill*step(.18,s)*step(s,.52));
    C=mix(top,bot,bel); glo=.25; }
#endif
  float sh=openTo(vP,uSun);
#ifdef STONE
  { float sd=1.; C=stone(C,N,sd); sh*=sd; if(vS.y>.5) glo=.02; }
#endif
#ifdef CROWD
  { vec4 c1=texture2D(uFoam,vec2(vL.x+vL.z*.7,vL.y*.8)*1.9), c2=texture2D(uFoam,vec2(vL.z-vL.x,vL.y)*4.3+.4); float cl=step(vX.x,1.5)+step(9.5,vX.x); N=normalize(N+(vec3(c1.g,c1.b,c2.g)-.5)*.75*cl+(c2.rgb-.5)*.2); C*=mix(1.,.62+.72*c1.g,cl); C*=mix(.55,1.,smoothstep(.0,.55,vX.y))*mix(1.,.72,step(vX.x,1.5)*step(.5,vX.x)*(1.-abs(N.x))*.6); glo=vX.x>3.5&&vX.x<5.5?.4:.04; if(vX.x>1.5&&vX.x<2.5) C*=mix(vec3(1.),vec3(1.12,.86,.80),c1.b*.4); }
#endif
  if(uRock>.5){
    float sl=N.y; vec3 an=abs(N); an/=an.x+an.y+an.z;
    vec3 q=vL; vec4 tA=texture2D(uFoam,q.zy/47.)*an.x+texture2D(uFoam,q.xz/61.)*an.y+texture2D(uFoam,q.xy/47.)*an.z;
    vec4 tB=texture2D(uFoam,q.zy/11.)*an.x+texture2D(uFoam,q.xz/13.)*an.y+texture2D(uFoam,q.xy/11.)*an.z;
    float str=texture2D(uFoam,vec2((q.x+q.z)*.0012,q.y/38.+tA.b*.22)).b;
    float bed=texture2D(uFoam,vec2((q.x-q.z)*.004,q.y/9.+tA.b*.5)).b; vec3 rock=mix(vec3(.17,.12,.085),vec3(.55,.41,.27),str*.65+tB.g*.35+(bed-.5)*.7); rock=mix(rock,vec3(.42,.24,.13),smoothstep(.5,.8,tA.b)*.45); rock*=mix(.42,1.2,tB.g)*mix(.62,1.12,tA.g);
    { float wy=q.y+(tA.b-.5)*9.+(tB.g-.5)*1.6, pw=wy/3.1+.75*sin(wy*.31+tA.g*2.), l1=fract(pw), l2=fract(wy/1.13+.3), cl=1.-smoothstep(.72,.95,sl), un=mix(1.,smoothstep(.0,.20,l1),.45+.55*smoothstep(.35,.7,tB.r))*mix(1.,smoothstep(.0,.25,l2),.5*exp(-length(uCam-vP)/160.)), id=hs(vec2(floor(pw),2.)); float hi=smoothstep(7.,24.,q.y+(tA.g-.5)*16.);      // flat beds: a dark gap under each, orange and buff up high, black and brown low down
      vec3 bd=mix(vec3(.105,.085,.068),mix(vec3(.46,.31,.18),vec3(.52,.42,.29),id),hi); bd=mix(bd,vec3(.42,.20,.095),smoothstep(.52,.80,tB.b*.6+tA.r*.5)*hi*.75); bd*=mix(.62,1.25,tB.g)*mix(.7,1.1,tA.g); bd*=mix(.34,1.,un); rock=mix(rock,bd,.80*cl); N=normalize(N+vec3(0.,(l1-.45)*1.1*(1.-an.y),0.)*cl+vec3(tA.r-.5,0.,tB.r-.5)*.9*cl); }
    vec3 scrub=mix(vec3(.065,.085,.035),vec3(.24,.20,.11),tB.g*.5+tA.b*.5); scrub=mix(scrub,vec3(.34,.27,.17),smoothstep(.55,.8,tA.g*.5+tB.b*.5)*.7); { float rr=-q.z, tx=26.*sin(rr*.006)+rr*.10-12.+3.*sin(rr*.05), tk=(1.-smoothstep(1.8,3.6,abs(q.x-tx)+(tB.g-.5)*3.))*smoothstep(106.,122.,rr)*(1.-smoothstep(330.,420.,rr)); scrub=mix(scrub,vec3(.030,.046,.018),smoothstep(.47,.62,texture2D(uFoam,q.xz/9.1+.3).g*.55+tB.b*.45)*.66); scrub=mix(scrub,vec3(.44,.30,.185)*(.75+.5*tB.b),tk*.9); }      // shrubs, and the track everyone walks up
    float veg=smoothstep(.60,.88,sl+(tA.b-.5)*.5+(tB.g-.5)*.25)*smoothstep(18.,36.,vP.y); C=mix(rock,scrub,veg);
    { vec2 k=vec2((q.x-3.)/25.,(q.z+98.)/11.); float pk=length(k)+(tB.g-.5)*.18, gt=length(vec2(q.x*.055,(q.z+80.)*.075))+(tB.g-.5)*.2, rd=min(pk,gt), so=(1.-smoothstep(1.,1.75,rd))*smoothstep(-.3,.3,tA.b-.42); C=mix(C,vec3(.40,.215,.115)*(.7+.6*tB.g),so*.75*smoothstep(.75,.95,sl)); C=mix(C,vec3(.235,.225,.205)*(.80+.32*tB.b)*(.9+.2*tA.g),(1.-smoothstep(.96,1.04,rd))*smoothstep(.8,.95,sl)); }      // red earth round the car park, and the worn tarmac itself
    float sand=smoothstep(.8,.95,sl)*(1.-smoothstep(9.,20.,vP.y+tA.b*8.))*smoothstep(150.,260.,-q.z); C=mix(C,vec3(.66,.53,.36)*(.85+.2*tB.b),sand);
    float Dr=length(uCam-vP), nr=exp(-Dr/170.); vec4 tC=vec4(.5); if(nr>.06) tC=texture2D(uFoam,q.zy/vec2(4.1,2.9))*an.x+texture2D(uFoam,q.xz/3.7)*an.y+texture2D(uFoam,q.xy/vec2(4.1,2.9))*an.z;
    float ck=smoothstep(.50,.78,(texture2D(uFoam,vec2(q.x/31.,q.y/8.)+tA.b*.12).r*an.z+texture2D(uFoam,vec2(q.z/31.,q.y/8.)+tA.b*.12).r*an.x)/(an.x+an.z+.001))*(1.-veg)*(1.-an.y*.7); C*=(1.-.30*ck)*mix(1.,mix(.66,1.30,tC.g),nr*(1.-sand)); C=mix(C,C*vec3(1.10,.96,.80),smoothstep(.45,.75,tC.b)*nr*.5);      // cracks along the beds, and grain close up
    C*=mix(.34,1.,smoothstep(1.,10.,vP.y+tB.g*4.));      // wet, dark rock down by the water
    float swash=sin(uTime*.45+q.x*.02+q.z*.03)*2.+sin(uTime*.31+q.x*.071-q.z*.05)*1.2, hw=vP.y+swash;      // each swell washes up the rock, breaks into lace and drains off in threads
    float dr=texture2D(uFoam,vec2((q.x-q.z)/9.,q.y/17.+uTime*.04)).g, lc=texture2D(uFoam,(q.xz+q.y*.6)/7.3+uTime*.01).r*.6+tB.r*.5, wet2=smoothstep(.0,1.,(4.6-hw)/6.5);
    float wf=smoothstep(.92-wet2*.60,1.16-wet2*.50,lc*.86+dr*.26); wf*=mix(1.,.30+.55*smoothstep(.45,.7,tA.b),smoothstep(.75,.35,sl))*mix(1.,.45,smoothstep(8.,24.,q.z)); wf=max(wf,smoothstep(1.7,.2,vP.y+tB.r*1.6)*.8); C=mix(C,vec3(.80,.85,.87)*(.74+.34*tB.g),wf*.92*(1.-smoothstep(6.,9.,hw)));
    N=normalize(N+(vec3(tB.g-.5,(tA.g-.5)*.6,tB.b-.5)*1.15+vec3(tC.g-.5,(tC.b-.5)*.8,tC.r-.5)*.85*nr)*(1.-veg*.6));
  }
  else if(uRock>.2){
#ifndef STONE
    float hx=abs(N.x)>abs(N.z)?vL.z:vL.x; float tan_=smoothstep(.02,.10,C.r-C.b)*(1.-smoothstep(.45,.6,C.r-C.g)); vec4 g=texture2D(uFoam,vec2(hx,vL.y)/9.), g2=texture2D(uFoam,vec2(hx,vL.y*.35)/31.+.2), g3=texture2D(uFoam,vL.xz/12.);
    vec2 sq=vec2(hx,vL.y*1.35)*2.3; float mort=texture2D(uFoam,sq/17.).r*.6+texture2D(uFoam,sq/11.+.4).r*.5; mort=smoothstep(.34,.72,mort)*(1.-smoothstep(.5,.9,abs(N.y))); float id=texture2D(uFoam,sq/9.+.2).g;
    vec3 c2=C*mix(.55,1.35,g.g*.5+id*.45); c2=mix(c2,c2*vec3(1.12,.86,.76),smoothstep(.5,.75,texture2D(uFoam,sq/23.+.7).g)*.7); c2=mix(c2,c2*vec3(.42,.40,.37),smoothstep(.48,.74,g2.b)*.75); c2*=1.-.42*mort; float roof=smoothstep(.6,.9,abs(N.y)); c2=mix(c2,C*mix(.72,1.12,g3.b)*mix(.86,1.08,texture2D(uFoam,vL.xz/3.1).g),roof); C=mix(C*mix(.80,1.08,g3.b)*mix(.9,1.05,g3.g),c2,tan_);
#endif
  }
  float d=sat(dot(N,uSun)); float hemi=.5+.5*N.y;
  bool drawn=cmx()>.5;
#ifdef SKIN
  if(uEcho>-.5) drawn=true; else if(!drawn&&uCm>.5&&uFlk>.01&&hs(vec2(floor(vL.y*21.+vL.x*2.),floor(uSt*12.)))<uFlk) drawn=true;      // the other suit flickers through in bands
#endif
  if(drawn){
    if(uGhost>.5&&(uGhost>1.5?false:!uw)) discard;
    vec3 L=normalize(vec3(uSun.x,max(uSun.y,.35),uSun.z)); float dl=dot(N,L), hem=.5+.5*N.y, D=length(uCam-vP), lv=.34+.42*dl*mix(.55,1.,sh)+.26*hem, id=.05; vec3 K=C;
#ifdef SKIN
    if(uBrk>.01){ float bk=hs(vec2(floor(vL.y*26.),floor(uSt*12.))); if(bk<uBrk*1.05) discard; }
    ao=mix(.6,1.,vX.x); K=uKit>.5?kitc(vL,vX.y)*1.5+.012:suit(vL,vX.y,uVar); if(uKit>.5&&vX.y>1.5&&vX.y<2.5) K*=1.-.93*step(length(vec2(abs(vL.x)-.031,(vL.y-1.692)*1.3)),.0085)*step(.055,vL.z); if(uVar>4.5&&uVar<5.5) lv=clamp(lv+.30,.6,.90); lv=lv*ao+.10; id=.42+vX.y*.03;
    if(uEcho>-.5){ vec3 e=pal(uEcho); float t=dotz(.62,120.,.6); if(t<.5) discard; gl_FragColor=vec4(fogMix(e,vP,uCam),.4+inkD(D)); return; }   // the prints you leave hanging behind you
#else
#ifdef MANTA
    { float s=abs(vL.z), r=fract(length(vL.xz*vec2(1.,.7))*2.4-uSt*.9); K=N.y>0.?mix(uP[0],uP[4],step(r,.22)):mix(uP[5],uP[3],step(.5,fract((vL.x+s)*2.2+uSt*.4))); K=mix(K,uP[4],step(2.6,s)); lv=.75; id=.36; }
#else
    float lum=dot(C,vec3(.3,.55,.15)), red=smoothstep(.12,.30,C.r-max(C.g,C.b)*1.35);
    if(uRock>.5){ float veg=smoothstep(.0,.03,C.g-C.r*.86); K=mix(mix(uP[2],uP[4],.55),uP[3],veg); lv+=(texture2D(uFoam,vL.xy/23.).g-.5)*.5+(texture2D(uFoam,vL.xz/31.).b-.5)*.3; float hat=step(.5,fract((vP.x+vP.y*1.6)*.33+texture2D(uFoam,vL.xz/40.).b)); lv-=hat*.10+.42*(1.-smoothstep(.05,.16,lum))*(1.-veg); id=.10; }
    else if(uRock>.2){ K=mix(mix(uP[5],uP[3],.25),uP[4]*vec3(1.1,.75,.7),red); K=mix(K,uP[1],step(lum,.045)*(1.-red)); id=.16;
#ifdef STONE
      if(vS.y>.5&&vS.y<5.5){ lv-=.36*step(.5,gEdge); lv*=mix(.55,1.,sh/max(openTo(vP,uSun),.01)); }
#endif
    }
    else { K=mix(C*1.5+.02,C*1.15+.01,step(.5,uGloss)); id=.30; lv=max(lv+.14,.50); }
#endif
#endif
    lv+=(dotz(.5,150.,.7)-.5)*.10; float st=lv>.74?1.:lv>.47?.72:lv>.30?.40:.16; vec3 q=mix(uP[0],K,st); if(lv>1.0) q=mix(q,uP[5],uVar>3.5?.15:.40); float rim=pow(1.-sat(dot(N,V)),3.); q=mix(q,uP[3],step(.58,rim)*step(.35,hem)*.75);
    if(uw) q=mix(q,mix(uP[2],uP[3],.4),.18); q+=vC*uEmit; float al=uGhost>.5?.9:1.; if(uGhost>1.5) al=uw?0.:.0; gl_FragColor=vec4(fogMix(q,vP,uCam)*al,uGhost>.5?al:id+inkD(D)); return;
  }
  if(uw){                                        // submerged: soft blue light from above, rippling caustics
    vec2 cp=vP.xz-uSunU.xz/max(uSunU.y,.2)*vP.y; float ca=texture2D(uFoam,cp/5.3+uTime*vec2(.05,.03)).r*texture2D(uFoam,cp/3.7-uTime*vec2(.04,.05)).r; ca=.35+3.4*ca*ca;
    vec3 amb2=uAmb*vec3(.42,1.05,1.1)*mix(.42,1.35,hemi);
#ifdef MANTA
    amb2*=.95+.35*N.x*N.x; amb2+=uSunCol*vec3(.010,.030,.032)*(1.-hemi)*sat(.4+.6*dot(N,V));
#endif
    vec3 c2=C*(amb2+uSunCol*vec3(.35,.90,.85)*(.030+.13*ca*sat(N.y*.8+.3)))*ao+uwLight(-V)*(.06+.30*pow(1.-sat(dot(N,V)),3.));
    float al=uGhost>.5?.86:1.; if(uGhost>1.5) al=0.; gl_FragColor=vec4(fogMix(c2,vP,uCam)*al,al); return; }
  if(uGhost>.5){ if(uGhost<1.5) discard; float g=.42*sat(dot(normalize(vN),V)*2.)*exp(-length(uCam-vP)/90.); gl_FragColor=vec4(uDeep*uAmb*.6*g,g); return; }
  vec3 col=C*(uSunCol*d*sh*.30*mix(.6,1.,ao)+(uAmb*mix(.60,1.05,hemi)+uAmb*uScatS*.25*(1.-hemi))*ao);
#ifdef SKIN
  col+=(C+.012)*uAmb*(uScatS*.55+.10)*(.4+.6*(1.-hemi))*ao+uAmb*pow(1.-sat(dot(N,V)),3.)*.10*ao;   // light bouncing up off the water, and the wet edge
  col+=uNight*uSunCol*((C+.015)*.085*hemi+.050*pow(1.-sat(dot(N,V)),2.5))*ao;        // moonlight scattered back off the sea keeps the surfer readable in the shade
#endif
  vec3 H=normalize(uSun+V); float fr=pow(1.-sat(dot(N,V)),4.);
  col+=uSunCol*pow(sat(dot(N,H)),mix(12.,140.,glo))*glo*sh*.75*step(.001,d);
  col+=skyBase(reflect(-V,N))*(.03+.5*fr)*glo*ao;
  col+=uSunCol*fr*.10*sat(dot(-V,uSun)+.2)*sh*(1.-uRock);
  if(uNight>.5){ float ln=dot(col,vec3(.25,.55,.20)); col=mix(col,ln*vec3(.72,.92,1.30)*mix(1.,.72,step(.2,uRock)),uRock>.2?.72:.22);
    if(uRock>.2&&uRock<.5){ col+=vec3(1.5,1.05,.50)*.75*step(.90,vC.r)*step(vC.b,.68); if(vC.r<.055&&vC.b>.065&&vC.b<.095) col+=vec3(1.4,.80,.30)*.95*step(.42,hs(floor(vL.xz/2.6))); } }      // moonlight takes the colour out of things; the lantern and the village windows give some back
#ifdef STONE
  if(uNight>.5){ vec3 lq=vL-vec3(uLan.x,uTop+4.4,uLan.y); float l2=dot(lq,lq); col+=C*vec3(1.6,.95,.42)*sat(.35+.65*dot(N,-normalize(lq+1e-4)))*7./(5.+l2)*step(vS.y,5.5); }      // the lamp warms the stones round it
#endif
  col+=vC*uEmit;
  float idr=uRock>.5?.10:uRock>.2?.16:.30;
#ifdef SKIN
  idr=.42+vX.y*.03;
#endif
#ifdef MANTA
  idr=.36;
#endif
  gl_FragColor=vec4(fogMix(col,vP,uCam),idr+inkD(length(uCam-vP)));
}`.replace('uniform vec3 uScatS;', 'uniform vec3 uScatS,uAcc;');

  /* Under the surface. Every streak and bubble follows the wave's own streamlines, drawn up the face from the
     trough and thrown over with the lip, so the current you see is the one that is carrying the surfer. */
  const uwV = common + wave + `
attribute vec4 seed; attribute float kind; varying vec2 vUv; varying vec4 vC; varying float vK,vSd;
vec3 at(float x,float q,float de,out vec3 T){ float s=sOf(x),b=bOf(s); vec4 t=tab(uTab,q,b),n=tab(uTabN,q,b); float am=ampF(s,x)*uScale; T=normalize(vec3(0.,n.x*am,n.y*uScale)); vec3 N=normalize(vec3(0.,n.y*uScale,-n.x*am)); return vec3(x,t.y*am,-t.x*uScale+uZo)-N*de; }
void main(){
  float L=kind<1.5?40.:90.; float x=uCam.x+(fract(seed.x-uCam.x/L)-.5)*L; float ph,q,de,al,wd,len; vec3 T,P;
  float slow=mix(1.,.55,seed.z);
  if(kind<.5){ ph=fract(uTime*.19*slow+seed.y); q=mix(.905,.30,ph); de=.25+pow(seed.z,1.5)*11.; wd=mix(.025,.20,seed.w*seed.w); len=mix(1.2,6.5,seed.w)*smoothstep(0.,.15,ph); al=mix(.55,.16,seed.w); }        // torn ribbons of air
  else if(kind<1.5){ ph=fract(uTime*.17*slow+seed.y); q=mix(.91,.28,ph); de=.12+pow(seed.z,1.3)*9.; wd=mix(.010,.055,pow(seed.w,3.)); len=0.; al=.85; }                                                                // bubbles
  else { ph=fract(uTime*.11+seed.y); q=mix(.80,.24,ph); de=.4+seed.z*7.; wd=mix(1.2,4.2,seed.w)*(.5+ph); len=0.; al=.5; }                                                                                                 // whitewater rolling under the break
  P=at(x,q,de,T); vec3 wob=vec3(sin(uTime*2.1+seed.y*40.),cos(uTime*1.7+seed.x*50.),sin(uTime*1.3+seed.w*60.)); P+=wob*(kind<.5?.10:kind<1.5?.09:.5);
  T=normalize(T+vec3(sin(seed.x*90.+uTime*.8)*.28,0.,0.)); float b=bOf(sOf(x));
  if(kind<.5) al*=mix(1.,smoothstep(.55,.61,q),smoothstep(.42,.52,b)); if(kind>1.5) al*=smoothstep(.72,1.05,b); else al*=mix(.55,1.,smoothstep(.2,.7,b));
  al*=smoothstep(0.,.10,ph)*(1.-smoothstep(.86,1.,ph)); al*=mix(1.,smoothstep(.42,.54,q),step(2.4,de));
  vec4 v; float D;
  if(kind<.5){ vec4 a=viewMatrix*vec4(P-T*len*.5,1.),c=viewMatrix*vec4(P+T*len*.5,1.); v=mix(a,c,position.x*.5+.5); vec2 dr=normalize(c.xy/max(-c.z,.05)-a.xy/max(-a.z,.05)+1e-5); D=min(-a.z,-c.z); v.xy+=vec2(-dr.y,dr.x)*position.y*wd; }
  else { v=viewMatrix*vec4(P,1.); D=-v.z; v.xy+=position.xy*wd; }
  al*=smoothstep(.35,kind>1.5?5.:1.6,D)*exp(-D*.075); if(al<.004||D<.3){ gl_Position=vec4(2.,2.,2.,1.); return; }
  vec3 d=normalize(P-uCam); float m=pow(max(dot(d,uSunU),0.),3.);
  vC=vec4(mix(vec3(.55,.92,.95),vec3(1.),kind>.5&&kind<1.5?.6:.15)*(uAmb*(.55+.4*sat(d.y))+uSunCol*(.035+.10*m)),al); vUv=position.xy; vK=kind; vSd=seed.w; gl_Position=projectionMatrix*v;
}`;
  const uwF = common + `varying vec2 vUv; varying vec4 vC; varying float vK,vSd; uniform mat4 uInv;
void main(){ vec4 r=uInv*vec4(gl_FragCoord.xy/uRes*2.-1.,1.,1.); if(lensUnder(normalize(r.xyz/r.w))<.5) discard; float a;
  if(vK<.5){ float y=1.-vUv.y*vUv.y, e=1.-vUv.x*vUv.x; a=y*e*(.35+.9*texture2D(uFoam,vec2(vUv.x*.35+vSd*7.,vUv.y*.06+vSd*3.)).g); }
  else if(vK<1.5){ float d=length(vUv); if(d>1.) discard; a=.30*(1.-d)+.8*smoothstep(.55,.82,d)*(1.-smoothstep(.88,1.,d))+.9*(1.-smoothstep(.10,.26,length(vUv-vec2(-.3,.38)))); }
  else { float d=length(vUv); if(d>1.) discard; float n=texture2D(uFoam,vUv*.16+vSd*vec2(7.,3.)+uTime*.01).g*.6+texture2D(uFoam,vUv*.5+vSd*5.).g*.5; a=smoothstep(.35,.95,n*1.35-d*.6+.10)*(1.-smoothstep(.5,1.,d)); }
  if(cmx()>.5){ if(vK<.5){ if(a*vC.a<.10) discard; vec3 c=vSd<.35?uP[5]:vSd<.65?uP[3]:vSd<.85?uP[4]:uP[0]; gl_FragColor=vec4(c,1.); return; } if(vK<1.5){ float d=length(vUv); if(d>.96||vC.a<.05) discard; vec3 c=d>.70?uP[5]:step(length(vUv-vec2(-.25,.3)),.2)>.5?uP[5]:mix(uP[3],uP[4],step(.5,fract(vSd*9.))); if(d<.62&&fract(vSd*5.)<.5) discard; gl_FragColor=vec4(c,1.); return; } if(a*vC.a<.12) discard; gl_FragColor=vec4(mix(uP[5],uP[3],dotz(sat(1.1-a),70.,.4)),1.); return; }
  a=max(a,0.)*vC.a; gl_FragColor=vec4(vC.rgb*a,a); }`;
  /* sun shafts standing in the water */
  const raysF = common + `varying vec3 vD; void main(){ vec3 d=normalize(vD); if(lensUnder(d)<.5||cmx()>.5) discard; float s=0.; float j=fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5);
  for(int i=0;i<12;i++){ float t=.8+(float(i)+j)*2.1; vec3 p=uCam+d*t; vec2 q=p.xz-uSunU.xz/max(uSunU.y,.25)*p.y; q.x*=uDir; float n=texture2D(uFoam,q/27.+uTime*vec2(.010,.006)).b*.6+texture2D(uFoam,q/9.-uTime*vec2(.016,.012)).b*.5; s+=smoothstep(.56,.86,n)*exp(-t*.075); }
  float m=max(dot(d,uSunU),0.); gl_FragColor=vec4(vec3(.16,.62,.60)*(uSunCol*.030+uAmb*.05)*s*.17*(.30+.9*m*m+.5*sat(d.y)),1.); }`;

  /* spray that needs no CPU: each puff is a pure function of its seed and the clock */
  const sprayV = common + wave + `
attribute vec4 seed; attribute float kind; uniform float uVp, uPeak;
varying vec2 vUv; varying vec4 vC; varying float vR,vSd;
void main(){
  float r=seed.x,r2=seed.y,r3=seed.z,r4=seed.w; vec3 P; float size,al,life; float sd=fract(r*91.7+r3*37.1)<.26?-1.:1., xo=sd>0.?uXc:uXl;   // a quarter of it works the far side of the peak
  if(kind<.5){                                  /* spindrift torn off the crest by the offshore wind */
    life=2.2+r2*2.2; float t=fract(uTime/life+r); float age=t*life; float s0=mix(-70.,190.,pow(r3,1.3)); float x=xo+sd*(s0-uVp*age*.9);
    float s=sOf(x),b=bOf(s); float q=mix(.24,.42,smoothstep(.45,.9,b)*(.3+.7*r4)); if(b>1.05) q=.2+.2*r4;
    P=surfP(x,q); float g=smoothstep(.16,.5,b); float amt=g*step(.0,uGrow);
    P+=vec3(age*(1.5-r4*2.),age*(4.2+3.*r2)-1.5*age*age*.8,age*(9.+7.*r4)+age*age*1.2);
    size=mix(.10,1.5,pow(t,.8))*(.5+.8*r2); al=amt*.30*min(uMistK,1.8)*smoothstep(0.,.08,t)*pow(1.-t,1.6);
  } else if(kind<1.5){                          /* explosion where the lip lands */
    life=1.9+r2*2.; float t=fract(uTime/life+r); float age=t*life; float s0=mix(-20.,-62.,pow(r3,1.5)); float x=xo+sd*(s0-uVp*age);
    float s=sOf(x); vec3 L=surfP(x,.60+.2*r4); float pw=.55+.45*r4;
    P=vec3(x,1.5*r2,-mix(18.,34.,r4)*uScale+uZo); P+=vec3((r2-.35)*9.*age,(19.*pw*uScale)*age-4.6*age*age,-(r4*9.-2.)*age);
    P.y=max(P.y,-1.); size=mix(.35,2.6,pow(t,.7))*(.4+.9*r3); al=.60*uPeak*smoothstep(.86,.98,bOf(s))*smoothstep(0.,.07,t)*pow(1.-t,1.25);
    if(r2>.62){ s0=mix(8.,-24.,r3); x=xo+sd*(s0-uVp*age); float tt=min(t*1.6,1.); P=surfP(x,.415); P+=vec3((r4-.5)*3.*age,-1.6*age*age+(r4-.3)*3.*age,(r4-.45)*7.*age); size=mix(.4,3.0,tt)*(.4+r4); al=.20*uPeak*smoothstep(.45,.6,bOf(sOf(x)))*smoothstep(0.,.1,t)*(1.-tt); }
  } else {                                      /* boiling edge of the avalanche */
    life=2.6+r2*2.4; float t=fract(uTime/life+r); float age=t*life; float s0=mix(-34.,-250.,r3); float x=xo+sd*(s0-uVp*age);
    float s=sOf(x),b=bOf(s); P=surfP(x,mix(.18,.84,r4)); P+=vec3((r2-.5)*5.*age,(5.5+6.*r2)*age-2.6*age*age,(r4-.75)*7.*age);
    size=mix(.4,3.2,pow(t,.7))*(.5+.8*r2); al=.34*uPeak*smoothstep(1.,1.12,b)*smoothstep(0.,.1,t)*(1.-t);
  }
  vec4 v=viewMatrix*vec4(P,1.); float dist=-v.z; al*=smoothstep(2.,14.+size,dist);
  float a=r3*6.28+uTime*(r2-.5)*.7,cs=cos(a),sn=sin(a); vec2 o=position.xy; v.xy+=mat2(cs,sn,-sn,cs)*o*size;
  float hid=step(al,.004); v.z=mix(v.z,10.,hid);
  float op=openTo(P,uSun); vec3 vd=normalize(P-uCam); float ph=pow(max(dot(vd,uSun),0.),5.);
  vec3 c=vec3(.88,.92,.94)*(uAmb*.86+uSunCol*(.10+.62*ph)*mix(.22,1.,op)); 
  vC=vec4(fogMix(c,P,uCam),al); vUv=position.xy; vSd=r2; vR=kind;
  gl_Position=projectionMatrix*v; vec4 pc=projectionMatrix*vec4(0.,0.,min(-dist+size*1.1,-.5),1.); gl_Position.z=pc.z/pc.w*gl_Position.w;
}`;
  /* swells going off against the headland. Every site has its own clock; each puff is a real throw under gravity */
  const surgeV = common + wave + `
attribute vec4 seed; attribute vec4 site; varying vec2 vUv; varying vec4 vC; varying float vR,vSd;
void main(){
  float T=6.5+3.5*fract(site.z*7.3), k=uTime/T+site.z, cyc=floor(k), big=.45+.75*fract(sin(cyc*12.9898+site.z*78.233)*43758.5453), t=fract(k)*T-seed.x*.55; float life=2.1+1.5*seed.y, u=t/life;
  if(t<0.||u>1.){ gl_Position=vec4(2.,2.,2.,1.); return; }
  float an=site.w+(seed.z-.5)*2.4, v0=(7.+13.*seed.y)*big*(1.-.45*abs(seed.z-.5)); vec3 P=(modelMatrix*vec4(site.x,0.,site.y,1.)).xyz; vec2 od=vec2(cos(an),sin(an))*(modelMatrix[0][0]<0.?vec2(-1.,1.):vec2(1.));
  { float lt=fract(seed.x*5.7+seed.w*3.1)-.5; v0*=1.15-1.5*lt*lt; vec2 tg=vec2(-sin(site.w),cos(site.w))*(modelMatrix[0][0]<0.?vec2(-1.,1.):vec2(1.)); P.xz+=tg*lt*13.*big; } P.xz+=od*(1.+(2.+3.5*seed.w)*t)+vec2(0.,-1.4)*t*t*.4; P.y+=.6+v0*t-3.6*t*t; float fall=smoothstep(.8,-1.,P.y);      // spray falls slower than stone
  float size=(.8+2.0*seed.w)*(.6+2.1*u)*(.6+.6*big), al=.74*smoothstep(0.,.10,u)*pow(1.-u,1.3)*(1.-fall);
  vec4 v=viewMatrix*vec4(P,1.); float a=seed.w*6.28+t*(seed.y-.5),cs=cos(a),sn=sin(a); al*=smoothstep(3.,16.+size,-v.z); v.xy+=mat2(cs,sn,-sn,cs)*position.xy*size;
  vec3 vd=normalize(P-uCam); float ph=pow(max(dot(vd,uSun),0.),5.), op=openTo(P,uSun); vC=vec4(fogMix(vec3(.88,.92,.94)*(uAmb*.95+uSunCol*(.17+.62*ph)*mix(.22,1.,op)),P,uCam),al); vUv=position.xy; vSd=seed.w; vR=seed.y>.5?1.:2.; gl_Position=projectionMatrix*v;
}`;
  const sprayF = common + `varying vec2 vUv; varying vec4 vC; varying float vR,vSd;
void main(){ float d=length(vUv); if(d>1.) discard; if(cmx()>.5){ float k=fract(vSd*13.7); if(vR<-.5){ vec2 q=abs(vUv); if(q.x+q.y*.8>.85||vC.a<.05) discard; vec3 c=k<.55?uP[5]:k<.78?uP[4]:uP[3]; gl_FragColor=vec4(c,1.); return; } float n=texture2D(uFoam,vUv*.16+vec2(vSd*7.,vSd*3.)).g*.7+texture2D(uFoam,vUv*.42+vSd*5.).g*.4, a=n*1.35-d*.75+.16; a*=smoothstep(0.,.10,vC.a)*.5+.5; if(a<.36||vC.a<.03) discard; vec3 c=a<.44?uP[0]:mix(uP[5],k<.5?uP[3]:uP[5],dotz(sat(1.05-a*1.3+vUv.y*-.25),70.,.4)); gl_FragColor=vec4(c,1.); return; }
  if(vR<-.5){ float a=(1.-smoothstep(.35,1.,d))*vC.a; gl_FragColor=vec4(vC.rgb*(.75+.6*(1.-smoothstep(.0,.5,length(vUv-vec2(-.25,.3)))))*a,a); return; } vec4 t=texture2D(uFoam,vUv*.13+vec2(vSd*7.,vSd*3.)); vec4 t2=texture2D(uFoam,vUv*.47+vSd*5.);
  float n=t.g*.6+t2.g*.55; float a=smoothstep(.30,.92,n*1.3-d*.60+.12)*(1.-smoothstep(.55,1.,d)); 
  a+=smoothstep(.93,1.,t2.a)*.35*(1.-d)*step(vR,1.5);
  a=min(a,1.)*vC.a; gl_FragColor=vec4(vC.rgb*mix(.70,1.18,t2.g*.7+fract(vSd*13.7)*.4)*a,a); }`;
  /* board and ski spray, simulated on the CPU */
  const dropV = common + wave + `attribute vec4 ip; attribute vec2 ia; attribute vec3 iv; uniform vec4 uRider; varying vec2 vUv; varying vec4 vC; varying float vR,vSd;
void main(){ vec4 v=viewMatrix*vec4(ip.xyz,1.); float a=ia.y*6.28,cs=cos(a),sn=sin(a); if(ip.w<.10){ vec4 v2=viewMatrix*vec4(ip.xyz-iv*.012,1.); vec2 e=v.xy/max(-v.z,.1)-v2.xy/max(-v2.z,.1), n=length(e)>1e-5?normalize(e):vec2(1.,0.); vec3 md=mix(v.xyz,v2.xyz,.5); v.xyz=md; v.xy+=n*position.x*(ip.w+length(v2.xyz-md))+vec2(-n.y,n.x)*position.y*ip.w*.5; } else v.xy+=mat2(cs,sn,-sn,cs)*position.xy*ip.w; float al=ia.x*smoothstep(.6,3.,-v.z); if(al<.004) v.z=10.;
  float ph=pow(max(dot(normalize(ip.xyz-uCam),uSun),0.),4.); if(uCm>.5&&uWeb.z>.6&&ip.w>.10){ vec3 cr=uRider.xyz-uCam; float ln=length(cr), pr=dot(ip.xyz-uCam,cr/ln); float side=length(ip.xyz-uCam-cr/ln*pr); al*=1.-step(pr,ln+1.2)*step(side,1.5+ip.w*1.1); } vC=vec4(vec3(.9,.94,.96)*(uAmb*.92+uSunCol*(.13+.6*ph)*mix(.012,1.,openTo(ip.xyz,uSun))),al); vUv=position.xy; vSd=ia.y; vR=ip.w<.10?-1.:0.; float dz=(viewMatrix*vec4(ip.xyz,1.)).z; gl_Position=projectionMatrix*v; if(al>=.004){ vec4 pc=projectionMatrix*vec4(0.,0.,min(dz+ip.w*(uCm>.5?-.6:1.1),-.5),1.); gl_Position.z=pc.z/pc.w*gl_Position.w; } }`;

  /* foam memory: board tracks stay painted on moving water */
  const trailV = `attribute vec4 st; varying float vA; varying vec2 vUv; uniform float uTrailSize; void main(){ vUv=position.xy; vA=st.w; vec2 c=fract(st.xy/uTrailSize)*2.-1.; gl_Position=vec4(c+position.xy*st.z/uTrailSize*2.,0.,1.); }`;
  const trailF = `precision highp float; varying float vA; varying vec2 vUv; void main(){ float d=1.-smoothstep(.2,1.,length(vUv)); gl_FragColor=vA>0.?vec4(d*vA,0.,0.,1.):vec4(0.,-d*vA,0.,1.); }`;

  const post = `precision highp float; varying vec2 vUv; uniform sampler2D tA; uniform vec2 uPx, uRS; vec3 srcA(vec2 p){ return texture2D(tA,min(max(p,0.)*uRS,uRS-uPx*.34)).rgb; } `;
  const bright = post + `void main(){ vec3 c=vec3(0.); for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++) { vec3 s=srcA(vUv+vec2(x,y)*uPx/uRS); if(s.r>=0.&&s.g>=0.&&s.b>=0.) c+=min(s,vec3(12.)); } c/=9.; float l=max(c.r,max(c.g,c.b)); gl_FragColor=vec4(c*smoothstep(.85,2.2,l),1.); }`;
  const blur = post + `uniform vec2 uDir; void main(){ vec3 c=texture2D(tA,vUv).rgb*.227; c+=(texture2D(tA,vUv+uDir*1.385).rgb+texture2D(tA,vUv-uDir*1.385).rgb)*.316; c+=(texture2D(tA,vUv+uDir*3.231).rgb+texture2D(tA,vUv-uDir*3.231).rgb)*.0703; gl_FragColor=vec4(c,1.); }`;
  const finFns = `uniform sampler2D tB,tC,uFoam; uniform mat4 uInv; uniform vec4 uWPl; uniform vec3 uCam; uniform float uUw,uFlip; uniform float uTime,uWet,uVig,uExp,uWhite,uAsp,uSpeed,uSat; uniform vec3 uGrade; uniform vec2 uSunS; uniform float uFlare;
float h1(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
vec3 aces(vec3 x){ x=mat3(.59719,.07600,.02840,.35458,.90834,.13383,.04823,.01566,.83777)*x; vec3 a=x*(x+.0245786)-.000090537,b=x*(.983729*x+.4329510)+.238081; x=a/b; return clamp(mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602)*x,0.,1.); }
vec2 drops(vec2 uv,float n,float k){ vec2 p=uv*vec2(uAsp,1.)*n; p.y+=uTime*.10*k; vec2 i=floor(p),f=fract(p)-.5; float r=h1(i+k*17.),r2=h1(i+31.*k); vec2 o=(vec2(r,r2)-.5)*.55; vec2 d=f-o; float rad=.05+.17*r2*r2; float on=step(1.-uWet*.75,fract(r*7.31+k*.3)); return -d*(1.-smoothstep(rad*.5,rad,length(d*vec2(1.,.82))))*on; }
vec3 realPix(vec2 uv){
  vec2 of=vec2(0.); float un=0., ln=0.;
  if(uUw>.5){ vec4 r=uInv*vec4(uv*2.-1.,1.,1.); vec3 d=normalize(r.xyz/r.w); float sd=dot(uWPl.xyz,uCam+d*.34)+uWPl.w; un=step(sd,0.); ln=exp(-pow(sd/.010,2.)); float edge=exp(-abs(sd)/.030);
    of+=un*vec2(sin(vUv.y*19.+uTime*2.3),cos(vUv.x*17.+uTime*1.9))*.0022; of+=vec2(.0,.030)*edge*(un>.5?-1.:.35); } if(uWet>.01) of+=(1.-un)*(drops(uv,9.,1.)*.16+drops(uv,19.,2.)*.08); uv+=of;
  vec2 cc=uv-.5; vec3 c;
  if(uSpeed>.01){ c=vec3(0.); float j=h1(vUv*517.+fract(uTime*.37)); for(int i=0;i<6;i++) c+=srcA(uv-(uv-.5)*(float(i)+j)*uSpeed*.0040*dot(cc,cc)*4.); c/=6.; } else c=srcA(uv);
  vec3 b1=texture2D(tB,uv).rgb,b2=texture2D(tC,uv).rgb; c+=b1*.07+b2*.11;
  if(uUw>.5){ c+=un*b2*.16; c=mix(c,c*.35+vec3(.02,.10,.11),ln*.75*un); c+=ln*(1.-un)*vec3(.30,.42,.42)*dot(b2+.25,vec3(.33)); }
  c=mix(c,vec3(1.7,1.9,1.95),uWhite*(.65+.35*texture2D(uFoam,vUv*vec2(uAsp,1.)*.5+uTime*vec2(.13,.21)).g));
  c*=uExp; c=aces(c); c=pow(c,vec3(1./2.2)); float l=dot(c,vec3(.299,.587,.114)); c=mix(vec3(l),c,uSat); c=mix(c,c*c*(3.-2.*c),.42); c*=mix(vec3(1.),uGrade,.6*(1.-l));
  c*=1.-uVig*dot(cc,cc)*1.1; c+=(h1(vUv*913.+fract(uTime))-.5)*.014; return c; }`;
  const final = post + finFns + `
void main(){ vec2 uv=vUv; if(uFlip>.5) uv.x=1.-uv.x; gl_FragColor=vec4(realPix(uv),1.); }`;
  const flat = `precision highp float; varying vec3 vC; varying vec2 vUv; void main(){ float d=1.-smoothstep(0.,1.,length(vUv)); gl_FragColor=vec4(vC*d*d,1.); }`;
  /* where people stand: a dark patch under the feet and a long soft shadow away from the sun */
  const standV = common + `attribute vec4 ps; varying vec2 vQ; varying vec3 vP; varying float vL2; void main(){ vec2 d=-(transpose(mat3(modelMatrix))*uSun).xz/max(length(uSun.xz),.001); float l=clamp(1.75*ps.w*length(uSun.xz)/max(uSun.y,.12),.25,5.2); vec2 s=vec2(-d.y,d.x); vec2 o=s*position.x*.42+d*(position.z*(l+.75)-.42); vQ=vec2(position.x,position.z*(l+.75)-.42); vL2=l; vec4 w=modelMatrix*vec4(ps.x+o.x,ps.y,ps.z+o.y,1.); vP=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }`;
  const standF = common + wave + `varying vec2 vQ; varying vec3 vP; varying float vL2; void main(){ float t=clamp(vQ.y/vL2,0.,1.), w=mix(.40,.62,smoothstep(0.,.35,t))*mix(1.,.55,smoothstep(.75,1.,t)), a=(1.-smoothstep(w-.10-.22*t,w+.06+.16*t,abs(vQ.x)))*smoothstep(-.10,.05,vQ.y)*(1.-smoothstep(vL2*.93,vL2*1.04,vQ.y))*.62*openTo(vP,uSun)*(1.-.75*uNight)*(1.-uCloud*.0); float c=.5*exp(-dot(vQ*vec2(2.2,4.2),vQ*vec2(2.2,4.2))); a=max(a,c); if(cmx()>.5) a=step(.3,a)*.75; gl_FragColor=vec4(fogMix(vec3(.0),vP,uCam)*a*.4,a); }`;
  const flashV = `attribute vec4 fl; uniform float uTime,uFl; uniform vec3 uFlC; varying vec3 vC; varying vec2 vUv; void main(){ vec4 v=modelViewMatrix*vec4(fl.xyz,1.); float t=fract(uTime*(.09+fl.w*.13)+fl.w*17.); float on=(1.-smoothstep(.0,.012,abs(t-.5))); v.xy+=position.xy*(1.+on*1.2)*(.0012*-v.z+.12); vC=uFlC*on*uFl; vUv=position.xy; if(on<.01) v.z=10.; gl_Position=projectionMatrix*v; }`;
  
  /* ---- whitewater: a lit volume marched over the broken-water height field ---- */
  const foamV = common + wave + `uniform float uCx; uniform sampler2D uFT; varying vec3 vP; varying float vOk;
float dome(float X,float w){ return clamp((textureLod(uFoam,vec2(X/330.+uTime*.004,.37),4.5).b-.5)*1.5+w*.42,-.30,.30); }      // the splash goes up higher in some places than others, in broad domes
void main(){ float x=uCx+position.x, s=sOf(x), b=bOf(s); b+=bVar(x)*bWin(b); vOk=0.; vP=vec3(0.); if(b<.46){ gl_Position=vec4(2.,2.,2.,1.); return; } vOk=1.; float XX=x*uDir, w1=textureLod(uFoam,vec2(XX/118.,.13),4.).b-.5, w2=textureLod(uFoam,vec2(XX/71.,.61),4.5).b-.5, fw2=smoothstep(8.,20.,position.y); vec4 f=textureLod(uFT,vec2((position.y+90.)/200.,(b*.5*${f(Wave.NB - 1)}+.5)/${f(Wave.NB)}),0.); vec4 f2=textureLod(uFT,vec2((position.y+fw2*(w1*15.+w2*7.)+90.)/200.,(b*.5*${f(Wave.NB - 1)}+.5)/${f(Wave.NB)}),0.); if(f2.g>.01){ f.r=max(f.r,f2.r); f.g=max(f.g,f2.g); f.a=max(f.a,f2.a); } f.r*=1.+max(0.,fw2*dome(XX,w1))+.10*fw2; float am=ampF(s,x)*uScale;
  float y=f.g>.01?f.r*am+(f.a*1.25+.8)*uScale:f.r*am-3.; vP=vec3(x,y,-position.y*uScale+uZo); gl_Position=projectionMatrix*viewMatrix*vec4(vP,1.); }`;
  const foamF = common + wave + `precision highp sampler3D; uniform sampler3D uVol; uniform sampler2D uFT; uniform float uSteps; varying vec3 vP; varying float vOk;
float dome(float X,float w){ return clamp((textureLod(uFoam,vec2(X/330.+uTime*.004,.37),4.5).b-.5)*1.5+w*.42,-.30,.30); }      // the splash goes up higher in some places than others, in broad domes
vec4 ft(float d,float b){ return textureLod(uFT,vec2((d+90.)/200.,(b*.5*${f(Wave.NB - 1)}+.5)/${f(Wave.NB)}),0.); }
float puff(vec3 q){ return textureLod(uVol,q/27.,0.).r*.50+textureLod(uVol,q/9.7+vec3(.3,.3-uTime*.10,.3+uTime*.07),0.).r*.32; }
void main(){
  if(vOk<.9999) discard;      // a triangle with a corner outside the breaking part would stretch into a streak
  vec3 rd=normalize(vP-uCam); if(lensUnder(rd)>.5) discard; float D0=length(vP-uCam);
  float s0=sOf(vP.x), am=ampF(s0,vP.x)*uScale, mx=.5*(uXc+uXl), hw=.5*(uXc-uXl), sc=s0-(sqrt((vP.x-mx)*(vP.x-mx)+144.)-hw), k=uScale; vec3 L2=normalize(uSun+vec3(0.,.9,0.));
  float t=fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453)*.34*k, T=1.; vec3 C=vec3(0.); float px=D0*.0011, far=0., XX=vP.x*uDir, w1=textureLod(uFoam,vec2(XX/118.,.13),4.).b-.5, w2=textureLod(uFoam,vec2(XX/71.,.61),4.5).b-.5; bool inn=false; float bv=bVar(vP.x), dm=dome(XX,w1);   // no two sections land or explode alike
  for(int i=0;i<STEPS;i++){ if(float(i)>uSteps) break;
    vec3 p=vP+rd*t; float xm=p.x-mx, b=bOf(sqrt(xm*xm+144.)-hw+sc); b+=bv*bWin(b); float dd=(uZo-p.z)/k, fw2=smoothstep(8.,20.,dd); vec4 f=ft(dd+fw2*(w1*15.+w2*7.),b); float h=f.r*am*(1.+fw2*dm), A=f.a*k, gap=p.y-h-A*1.15;
    if(t>75.*k||p.y<-3.*k) break;
    if(gap>0.||f.g<.01){ t+=max(.55*k,gap*.55); continue; }
    /* the front tumbles down toward the trough, the back is left behind by the wave, and new billows keep boiling up */
    float bq=b; if(b>.93&&b<1.45) bq=b-.20*smoothstep(1.,21.,p.y/am)-(textureLod(uFoam,vec2(p.y*.040-uTime*.10,p.z*.035+p.x*uDir*.02),1.5).g-.45)*.42;      // the barrel fills from the trough up, with a torn edge
    float below=0.; { float TT=2.62*clamp((b-.42)/.58,0.,1.), yf=(27.5+1.4*TT-4.9*TT*TT)*am; below=1.-smoothstep(yf-1.5*k,yf+.5*k,p.y); if(bq<.90&&p.y<yf){ t+=.8*k; continue; } }   // below the falling edge
    if(h-p.y>mix(4.6*k,400.,smoothstep(.85,.90,bq))){ t+=.8*k; continue; }   // under the falling lip there is air
    float X=p.x*uDir, dep=h-p.y, fr=smoothstep(-6.,6.,dd), lz=uZo-p.z; vec3 qa=vec3(X,(p.y+uTime*7.5)*.40,lz*.8-uTime*2.6), qb=vec3(X+40.,p.y-uTime*.8,lz+uTime*8.5);
    float n=fr>.99?puff(qa):fr<.01?puff(qb):mix(puff(qb),puff(qa),fr); vec3 q=fr>.5?qa:qb; float fine=textureLod(uVol,q/3.3+.6,0.).r; n+=fine*.13; if(px<.12){ float cl=1.-px/.12; n+=((textureLod(uVol,q/1.45,0.).g-.45)*.13+(textureLod(uVol,q/.47,0.).g-.45)*.07)*cl; }
    float eat=1.; if(below>.01&&bq<1.24){ eat=mix(1.,smoothstep(.0,.15,bq-1.03+(n-.40)*.85),below); if(eat<.01){ t+=.45*k; continue; } }      // billows roll out of the dark, some further than others
    float de=h+A*(n*2.6-1.15)-p.y; float hole=smoothstep(1.-f.g,1.-f.g+.22,n+.12);
    if(de<=0.||hole<=0.){ t+=max(.30*k,-de*.55); continue; }
    if(!inn){ inn=true; t-=.22*k; continue; } float st=(.40+.5*(1.-T))*k+px*2.; float den=smoothstep(-.2*k,2.4*k,de)*hole*eat; float a=1.-exp(-den*st*2.5/k);
    vec3 ql=q+vec3(L2.x*uDir,L2.y,-L2.z)*2.6*k; float nl=puff(ql)+fine*.05; float rel=sat(.60+(n-.13*fine-nl)*2.3);
    float ls=0.; for(int j=1;j<=3;j++){ float r=float(j*j)*2.1*k; vec3 lp=p+uSun*r; vec4 g=ft((uZo-lp.z)/k,b); ls+=smoothstep(-1.5*k,2.5*k,g.r*am+g.a*k*.35-lp.y); }
    float sh=exp(-ls*1.15), ao=exp(-max(de-.4*k,0.)*.55/k)*mix(.62,1.,smoothstep(.28,.60,n))*mix(.72,1.,sat(p.y/(9.*k)));
    float cur=smoothstep(3.5,9.,(h-p.y)/k)*(1.-smoothstep(1.12,1.42,b)); if(cur>.01){      // the falling curtain: strands of water dropping, with dark gaps between them
      float lo=px<.05?0.:px<.14?1.:2.; float w1c=textureLod(uFoam,vec2(X/7.3+p.z*.03,(p.y+uTime*15.)/41.),lo).g, w2c=textureLod(uFoam,vec2(X/2.3-p.z*.05,(p.y+uTime*16.)/17.)+.3,lo).g, w=w1c*.62+w2c*.38; ao=mix(ao,mix(.22,1.,smoothstep(.30,.60,w*.72+n*.34)),cur); rel=mix(rel,sat(rel*.55+w*1.25-.28),cur); sh=mix(sh,max(sh,.30*smoothstep(.40,.65,w)),cur); }
    if(eat<1.&&below>.01||below>.01&&bq<1.24){ float dv=smoothstep(.26,.60,n+fine*.12-.03); ao=mix(ao,mix(.16,1.,dv),below*.85); rel=mix(rel,sat(.02+dv),below*.8); sh*=mix(1.,.35+.65*dv,below); }
    float fw=pow(sat(dot(rd,uSun)),4.);
    vec3 c=vec3(.90,.925,.94)*(uAmb*(.52+.66*rel)*mix(.55,1.,ao)+uSunCol*(sh*(.07+.21*rel)+.030+.16*fw*sh)*mix(.66,1.,ao)); c=mix(c,c*vec3(.70,.90,.93)+uScat*uAmb*.10,(1.-ao)*.7);
    if(T>.98) far=t; C+=T*a*c; T*=1.-a; t+=st; if(T<.03) break;
  }
  float al=1.-T; if(cmx()>.5){ if(al<.30) discard; vec3 pw=vP+rd*far; float l=dot(C/al,vec3(.33))/max(dot(uAmb*1.05+uSunCol*.14,vec3(.33)),.01), sw=textureLod(uFoam,vec2(pw.x*uDir/31.,(pw.y+uTime*7.)/44.),2.).g; l=.50+.36*sat(pw.y/(26.*uScale))+(sw-.45)*1.9+(l-.8)*.10; vec3 c=l>.86?uP[5]:l>.56?mix(uP[5],uP[3],dotz(sat((.90-l)*2.4),74.,.5)):mix(uP[3],uP[2],dotz(sat((.62-l)*2.2),74.,1.)); float cr=abs(fract(sw*4.5+l*.7)-.5); c=mix(c,uP[1],step(cr,.045)*step(l,.92)); if(uGw>.01&&hs(vec2(floor(pw.x/7.),floor(pw.y/5.)+floor(uSt*8.)))>1.-uGw*.4) c=pal(floor(hs(vec2(floor(pw.x/7.),2.))*5.99)); gl_FragColor=vec4(fogMix(c,pw,uCam),1.); return; }
  if(al<.012) discard; if(T<.03){ C/=al; al=1.; } vec3 cc=fogMix(C/al,vP+rd*far,uCam); gl_FragColor=vec4(cc*al,al);
}`;

  /* ---- mist: sheets of water dust torn off the lip and carried out to sea. Every point on a sheet left the lip
     t seconds ago, so the pattern streams away from the tip at exactly the speed of the wind ---- */
  const mistV = common + wave + `attribute vec2 lay; varying vec4 vA; varying vec3 vP, vL3; varying float vL2, vG;
void main(){ float l=lay.x, sd=lay.y, s0=mix(-120.,190.,position.x), x=(sd>0.?uXc:uXl)+sd*s0, s=sOf(x), b=bOf(s), X=x*uDir;
  float q=mix(.235,.418,smoothstep(.45,.66,b)); q=mix(q,.19,smoothstep(1.,1.16,b)); float t=position.y*mix(3.,5.6,l)*sqrt(uScale)*mix(1.,1.35,step(1.2,uMistK)), tau=uTime-t;
  float em=smoothstep(uMistK>1.2?.12:.25,uMistK>1.2?.36:.52,b)*(1.-.62*smoothstep(1.02,1.7,b))*smoothstep(0.,.05,position.x)*(1.-smoothstep(.9,1.,position.x))*uGrow;
  vec3 P=surfP(x,q); float n1=textureLod(uFoam,vec2(X/170.+l*3.7,tau*.031),0.).b-.5, n2=textureLod(uFoam,vec2(X/61.+l*1.9,tau*.10+.4),0.).g-.45;
  float up=mix(1.6,9.2,l)*sqrt(uScale), bk=mix(17.,10.,l)*mix(1.,1.45,step(1.2,uMistK));
  vec3 v=vec3((n1*5.+n2*3.)*t, up*t*(1.+n1*.9)-mix(1.7,1.25,l)*t*t+n2*t*3.4, bk*t*(1.+n1*.35)+.5*t*t); P+=v; P.y-=.55*(1.-smoothstep(0.,.06,position.y));
  vec3 tan=normalize(vec3(0.,up*(1.+n1*.9)-2.9*t,bk+t)); vec3 nn=normalize(cross(vec3(1.,0.,0.),tan)), rd=P-uCam; float D=length(rd); rd/=max(D,.01); float face=abs(dot(nn,rd)), Xg=X+v.x*-.6*uDir+l*57.;
  float gust=smoothstep(.30,.68,textureLod(uFoam,vec2(Xg/230.,tau*.052),2.).b*.65+textureLod(uFoam,vec2(Xg/74.,tau*.11),2.).g*.5);
  vG=gust*smoothstep(.02,.30,face)*smoothstep(10.,60.,D)*mix(1.18,.70,l)*uMistK; float m=max(dot(rd,uSun),0.); vL3=vec3(.90,.94,.96)*(uAmb*.88+uSunCol*(.17+.10*pow(m,3.)+.45*pow(m,14.))*mix(.16,1.,openTo(P,uSun)));
  if(em*vG<.01){ gl_Position=vec4(2.,2.,2.,1.); vA=vec4(0.); vP=P; vL2=l; return; }
  vA=vec4(X+v.x*-.6*uDir,tau,position.y,em); vP=P; vL2=l; gl_Position=projectionMatrix*viewMatrix*vec4(P,1.); }`;
  const mistF = common + wave + `varying vec4 vA; varying vec3 vP, vL3; varying float vL2, vG;
void main(){ float u=clamp(vA.z,0.,1.), lim=vA.w*vG*(1.-u); if(!(lim>.012)) discard; vec3 rd=vP-uCam; float D=length(rd); rd/=D; if(uUw>.5&&lensUnder(rd)>.5) discard;   // nearly all of a sheet is too thin to see: leave before doing any work
  float X=vA.x+vL2*57., tau=vA.y, w=smoothstep(.03,.40,u), n=0.;
  if(w<.98) n+=(1.-w)*(texture2D(uFoam,vec2(X/9.,tau*.21)).g*.6+texture2D(uFoam,vec2(X/3.1,tau*.55)).g*.5);            // fine filaments at the lip
  if(w>.02) n+=w*(texture2D(uFoam,vec2(X/42.,tau*.29+u*.2)).g*.62+texture2D(uFoam,vec2(X/15.,tau*.62)+.3).g*.40);     // rolling into soft smoke downwind
  float th=mix(.34,.56,u), al=vA.w*vG*smoothstep(th,th+.42,n)*smoothstep(-.004,.006,u)*pow(1.-u,1.35); if(!(al>.004)) discard;
  if(cmx()>.5){ float t=dotz(sat(al*1.5),84.,.42); if(t<.5) discard; vec3 c=u>.62?uP[4]:u>.38&&fract(X*.021)>.6?uP[3]:uP[5]; gl_FragColor=vec4(fogMix(c,vP,uCam),1.); return; }
  gl_FragColor=vec4(fogMix(vL3,vP,uCam)*al,al); }`;

  /* a doorway between prints: a torn hole in the air with the Slip turning inside it */
  const gateV = common + `varying vec2 vUv; varying vec3 vP; uniform float uOpen; void main(){ vUv=position.xy*1.35; vec4 w=modelMatrix*vec4(position.xy*mix(.05,1.,uOpen),0.,1.); vP=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }`;
  const gateF = common + `varying vec2 vUv; varying vec3 vP; uniform float uOpen, uSeed; void main(){ float r=length(vUv), a=atan(vUv.y,vUv.x)/6.2831853+.5, k=floor(uSt*8.); float ed=1.-.13*(texture2D(uFoam,vec2(a*1.0,uSeed+k*.031)).g-.35)-.07*step(.8,hs(vec2(floor(a*34.),k)))-.05*uBeat; if(r>ed+.13){ float ry=step(fract(a*22.+uSt*.2),.30)*step(r,ed+.13+.18*hs(vec2(floor(a*22.),k))); if(ry<.5) discard; gl_FragColor=vec4(uP[4],.5); return; } vec3 c; if(r>ed+.075) c=uP[0]; else if(r>ed) c=uP[5]; else if(r>ed-.03) c=uP[0]; else c=slip(vUv*.92,uSt*1.3+uSeed*9.); gl_FragColor=vec4(c,.30+.2*step(r,ed)); }`;
  const ribbonV = common + `attribute float side; varying float vT; varying vec3 vP; uniform vec3 uPt[16]; uniform float uWid; void main(){ float t=position.x; int i=int(min(t,14.)); vec3 p=uPt[i], q=uPt[i+1], d=normalize(q-p+1e-4); vec3 v=normalize(uCam-p), n=normalize(cross(d,v)); float w=uWid*(1.-.55*t/15.)*(1.+.25*sin(t*1.7+uSt*9.)); vP=p+n*side*w; vT=t/15.; gl_Position=projectionMatrix*viewMatrix*vec4(vP,1.); }`;
  const silkF = common + `varying float vT; varying vec3 vP; uniform float uFade; void main(){ float gl=.55+.45*sin(vT*70.+uTime*3.); vec3 v=normalize(vP-uCam); float s=pow(max(dot(v,uSun),0.),6.); vec3 c=vec3(.93,.96,1.)*(uAmb*1.5+uSunCol*(.20+.5*s))*(.45+.55*gl); float a=uFade*(.75+.25*gl); if(cmx()>.5){ c=uP[5]; a=1.; } gl_FragColor=vec4(fogMix(c,vP,uCam)*a,a); }`;
  const birdV = common + `attribute vec3 color; uniform float uFl, uBrk; varying vec3 vC, vP; varying float vZ; void main(){ vec3 p=position; float s=abs(p.x); p.y+=sin(uFl)*s*.62; p.z-=cos(uFl)*s*.12; if(uBrk>.01){ float k=floor(p.x*5.+p.z*4.), h=hs(vec2(k,floor(uSt*14.))); p.x+=(h-.5)*2.6*uBrk; p.y+=(fract(h*7.)-.5)*1.8*uBrk; p*=1.+uBrk*.5*step(.6,h); } vC=color; vZ=position.z; vec4 w=modelMatrix*vec4(p,1.); vP=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }`;
  const birdF = common + `varying vec3 vC,vP; varying float vZ; uniform float uBrk, uHue; void main(){ float k=hs(vec2(floor(gl_FragCoord.y/uRes.y*90.),floor(uSt*16.))); if(uBrk>.5&&k<(uBrk-.5)*1.7) discard; vec3 c=vC.r>.75?uP[5]:vC.r>.4?pal(uHue):uP[0]; if(uBrk>.02&&k>.6) c=pal(floor(k*37.-floor(k*37./6.)*6.)); gl_FragColor=vec4(fogMix(c,vP,uCam),.38+inkD(length(uCam-vP))); }`;

  /* ---- the comic finish: ink, plates, panels, impact ---- */
  const comic = post + finFns + `
uniform vec2 uRes2,uFocal,uPulse; uniform vec3 uP[6],uHead; uniform float uCm,uSt,uScr,uImp,uPan,uSlipK,uBeat,uTing,uQt;
float sat(float x){return clamp(x,0.,1.);} float hs(vec2 p){ p=fract(p*vec2(.1031,.1030)); p+=dot(p,p.yx+33.33); return fract((p.x+p.y)*p.x); }
${web}
vec4 S(vec2 p){ return texture2D(tA,min(max(p,0.)*uRS,uRS-uPx*.34)); }
float dz(vec2 uv,float tone,float rows,float ang){ vec2 q=vec2(uv.x*uAsp,uv.y)*rows; float s=sin(ang),k=cos(ang); q=mat2(k,s,-s,k)*q; float r=sqrt(sat(tone))*.74; return smoothstep(-.10,.10,r-length(fract(q)-.5)); }
vec2 page(vec2 v,out float gut){
  vec2 uv=v; gut=0.; float k8=floor(uSt*8.);
  if(uPan>.01){ float x=v.x+(v.y-.5)*.16, i=floor(x*3.), f=fract(x*3.), g=.020*uPan; gut=step(f,g)+step(1.-g,f)+step(v.y,.012*uPan)+step(1.-.012*uPan,v.y); vec2 c=vec2((i+.5)/3.,.5); float z=1.-uPan*(.10+.16*i); uv=mix(v,uFocal+(v-c)*z*vec2(1.,1.),uPan*step(.01,abs(i-1.)+.02)); }      // the page breaks into panels
  if(uFlip>.5) uv.x=1.-uv.x;
  if(uScr>.01){ float b=floor(v.y*(9.+hs(vec2(k8,1.))*22.)), h=hs(vec2(b,floor(uSt*13.))); uv.x+=step(1.-uScr*.5,h)*(fract(h*17.)-.5)*.16*uScr; vec2 bl=floor(v*vec2(14.*uAsp,14.)); float h2=hs(bl+floor(uSt*11.)); if(h2>1.-uScr*.10) uv+=vec2(fract(h2*31.)-.5,fract(h2*57.)-.5)*.22; }
  return uv; }
vec3 comicPix(vec2 v,vec2 uv,float gut){ float k8=floor(uSt*8.);
  float un=0., ln=0.; if(uUw>.5){ vec4 r=uInv*vec4(uv*2.-1.,1.,1.); vec3 d=normalize(r.xyz/r.w); float sd=dot(uWPl.xyz,uCam+d*.34)+uWPl.w; un=step(sd,0.); ln=step(abs(sd+.012*sin(v.x*23.+uSt*4.)),.012); uv+=un*vec2(sin(v.y*17.+uSt*3.),cos(v.x*15.+uSt*2.6))*.0035; }
  vec2 cc=uv-uFocal; float rr=length(cc*vec2(uAsp,1.));
  /* plates out of register: worse away from the subject, the way a lens would lose focus */
  float off=(.0010+.0085*smoothstep(.16,.95,rr))*(1.+2.6*uScr+1.2*uBeat*.5)+uSlipK*.008; vec2 o1=vec2(off,off*.35), o2=vec2(-off*.9,off*.5);
  vec4 s0=S(uv); vec3 c=vec3(S(uv+o1).r,s0.g,S(uv+o2).b);
  if(uSpeed>.05){ vec2 dv=cc*uSpeed*.045*smoothstep(.25,.9,rr); vec3 a=S(uv-dv).rgb,b=S(uv-dv*2.).rgb; c=mix(c,max(c,max(a,b)*.92),.55*smoothstep(.35,.9,rr)); }
  /* ink */
  float bo=(texture2D(uFoam,v*vec2(uAsp,1.)*1.7+k8*.13).g-.45)*1.6; vec2 px=vec2(1./uAsp,1.)/uRes2.y*max(1.15,uRes2.y/760.*1.55)*(1.+bo*.55); float a0=s0.a, e=0.; e=max(e,abs(S(uv+vec2(px.x,0.)).a-a0)); e=max(e,abs(S(uv-vec2(px.x,0.)).a-a0)); e=max(e,abs(S(uv+vec2(0.,px.y)).a-a0)); e=max(e,abs(S(uv-vec2(0.,px.y)).a-a0)); vec2 p2=px*.72; e=max(e,abs(S(uv+p2).a-a0)); e=max(e,abs(S(uv-p2).a-a0)); e=max(e,abs(S(uv+vec2(p2.x,-p2.y)).a-a0)); e=max(e,abs(S(uv+vec2(-p2.x,p2.y)).a-a0)); float ink=smoothstep(.030,.060,e);
  c=mix(c,uP[0],ink); c+=texture2D(tC,uv).rgb*.05;
  if(uUw>.5) c=mix(c,uP[5],ln);
  /* speed */
  if(uSpeed>.05){ vec2 q=(v-(uFlip>.5?vec2(1.-uFocal.x,uFocal.y):uFocal))*vec2(uAsp,1.); float a=atan(q.y,q.x)/6.2831853, r=length(q), h=hs(vec2(floor(a*150.),floor(uSt*12.))), w=abs(fract(a*150.)-.5); float on=step(1.-.20*uSpeed*uQt,h)*step(.62-.22*uSpeed+.35*fract(h*9.),r)*step(w,.36*smoothstep(.45,1.2,r)); c=mix(c,fract(h*23.)<.72?uP[5]:uP[4],on); }
  /* corners printed heavy */
  { vec2 q=v-.5; float vg=smoothstep(.52,.95,length(q*vec2(1.05,1.12))); c=mix(c,uP[0],dz(v,vg*.62,72.,.42)*.85); }
  c*=.93+.13*texture2D(uFoam,v*vec2(uAsp,1.)*3.3).g; c=mix(c,uP[5],step(1.-.0035*uQt,hs(floor(v*vec2(uAsp,1.)*420.)+3.))*.45);
  if(uWhite>.01) c=mix(c,uP[5],step(.5,uWhite+.9*(dz(v,uWhite,34.,.5)-.5)));
  if(uImp>.01){ float l=dot(c,vec3(.33,.5,.17)); vec2 q=(v-(uFlip>.5?vec2(1.-uFocal.x,uFocal.y):uFocal))*vec2(uAsp,1.); float a=atan(q.y,q.x)/6.2831853, ry=step(.5,hs(vec2(floor(a*46.),floor(uSt*12.)))+.35*smoothstep(.1,.7,length(q))-.2); vec3 z=mix(l>.24?uP[0]:uP[5],l>.24?uP[4]:uP[5],step(.55,l)); z=mix(z,ry>.5&&length(q)>.22?uP[5]:z,.8*step(.4,l+.3)); c=mix(c,z,step(.5,uImp)); }
  if(gut>.5) c=uP[5];
  return pow(max(c,0.),vec3(1./2.2)); }
vec3 gm(vec3 c){ return pow(max(c,0.),vec3(.4545)); } float tm(float x){ x=max(x,0.)*uExp; return pow(x/(x+.85),.4545); }
/* the real picture, a little or a lot of the way to print. uK is how far */
vec3 over(vec3 c,vec2 v,vec2 uv){
  float k=uK; vec2 cc=uv-uFocal; float rr=length(cc*vec2(uAsp,1.)); vec2 px=vec2(1./uAsp,1.)/uRes2.y*max(1.,uRes2.y/820.);
  { float off=(.0010+.0075*smoothstep(.20,1.05,rr))*(.35+.65*k)*smoothstep(0.,.08,k)*(1.+2.4*uScr)+uSlipK*.006; float m0=tm(S(uv).r), m1=tm(S(uv).b); c.r+=(tm(S(uv+vec2(off,off*.35)).r)-m0)*.9; c.b+=(tm(S(uv+vec2(-off*.9,off*.5)).b)-m1)*.9; }      // red and blue plates a hair out of line
  float l=dot(max(c,0.),vec3(.299,.587,.114)), ki=smoothstep(.02,.42,k);
  { float kp=smoothstep(.16,.80,k)*.9, lq=(floor(l*6.)+smoothstep(.28,.72,fract(l*6.)))/6.; c*=mix(1.,(lq+.02)/(l+.02),kp); c=mix(vec3(l),c,1.+.55*k); }      // tones settle into steps
  float kd=smoothstep(.0,.10,k)*(.22+.78*smoothstep(.12,.72,k)); { float d1=dz(v,(.60-l)*1.05,112.,.42), d2=dz(v,(l-.50)*.95,112.,1.15); c*=1.-d1*.36*kd; c+=(1.-c)*.26*d2*kd; }      // dots in the shadows, paper in the lights
  { float kc=smoothstep(.34,1.,k)*.50; if(kc>.01){ vec3 a=l<.26?mix(uP[0],uP[1],l/.26):l<.52?mix(uP[1],uP[2],(l-.26)/.26):l<.80?mix(uP[2],uP[3],(l-.52)/.28):mix(uP[3],uP[5],(l-.80)/.2); c=mix(c,gm(a),kc); } }
  { float a0=S(uv).a, far=1.-smoothstep(.90,.97,min(a0,min(S(uv+vec2(0.,px.y)).a,S(uv-vec2(0.,px.y)).a))), e=max(max(abs(S(uv+vec2(px.x,0.)).a-a0),abs(S(uv-vec2(px.x,0.)).a-a0)),max(abs(S(uv+vec2(0.,px.y)).a-a0),abs(S(uv-vec2(0.,px.y)).a-a0))), subj=exp(-pow(rr/.16,2.)); float ink=far*smoothstep(.035,.075,e)*mix(ki,sqrt(ki),subj)*(.45+.55*texture2D(uFoam,v*vec2(uAsp,1.)*2.3).g*1.7); c=mix(c,gm(uP[0]),sat(ink)); }      // a pen finds the surfer first, then everything
  if(uSpeed>.05){ vec2 q=(v-(uFlip>.5?vec2(1.-uFocal.x,uFocal.y):uFocal))*vec2(uAsp,1.); float a=atan(q.y,q.x)/6.2831853, r=length(q), h=hs(vec2(floor(a*170.),floor(uSt*12.))), w=abs(fract(a*170.)-.5), on=step(1.-.16*uSpeed*k*uQt,h)*step(.66-.2*uSpeed+.35*fract(h*9.),r)*step(w,.30*smoothstep(.5,1.2,r)); c=mix(c,gm(uP[5]),on*(.08+.86*k)); }
  c*=1.-k*.16*(.52-texture2D(uFoam,v*vec2(uAsp,1.)*3.3).g); return c; }
void main(){
  vec2 v=vUv; float gut; vec2 uv=page(v,gut); vec4 w=webAt(uv,uAsp); bool drawn=uWeb.z>.995||w.x>.5; vec3 c=drawn?comicPix(v,uv,gut):over(realPix(uv),v,uv); if(gut>.5) c=gm(uP[5]);
  /* the threads: silk over the photograph, ink and paper round the cells that have turned */
  { float px=max(1.,uRes2.y/760.)/uRes2.y, clr=smoothstep(.07,.13,w.w), lit=sat(exp(-pow((w.w-uPulse.x)/.075,2.))*uPulse.y)*clr, on=step(.012,uWeb.z)*step(uWeb.z,.9949), sh=.62+.38*sin(w.w*90.+v.x*40.);
    float bd=on*w.z, fa=on*(1.-w.z)*(drawn?.16:.42*smoothstep(uWeb.z+.16,uWeb.z,wF)), co=1.-smoothstep(px*.6,px*1.5,w.y), cb=1.-smoothstep(px*1.2,px*2.2,w.y), ob=1.-smoothstep(px*2.4,px*3.8,w.y);
    c=mix(c,gm(uP[0]),ob*bd*.88); c=mix(c,gm(uP[5]),cb*bd); c=mix(c,vec3(.92,.96,1.),co*fa*clr*sh); c=mix(c,vec3(.95,.985,1.),co*lit*sh*(1.-bd)); c+=vec3(.10,.13,.15)*lit*exp(-w.y/(px*7.)); }
  /* the tingle: something is about to land on you */
  if(uTing>.02){ vec2 q=(uv-uHead.xy)*vec2(uAsp,1.); float r=length(q)/uHead.z, a=atan(q.y,q.x)/6.2831853; if(r>1.&&r<3.3){ float ff=floor(uSt*10.), wg=(.017*sin(r*15.+ff*2.1))/r, n=9., t=(a+wg)*n+.5, id=floor(t), r0=1.35+.25*hs(vec2(id,ff)), r1=1.6+uTing*(1.1+.6*hs(vec2(id+7.,ff))), tp=clamp((r-r0)/(r1-r0),0.,1.), on=step(abs(a-.25),.27)*step(r0,r)*step(r,r1), wd=mix(1.,.35,tp), d=abs(fract(t)-.5)*r/n*6.2832; c=mix(c,gm(uP[0]),on*step(d,.20*wd+.05)); c=mix(c,gm(uP[5]),on*step(d,.13*wd)); } }
  gl_FragColor=vec4(c,1.); }`;
  return { gateV, gateF, ribbonV, silkF, birdV, birdF, comic, foamV, foamF, mistV, mistF, uwV, uwF, raysF, waterV, waterF, skyV, skyF, envF, quadV, foamGen, nrmGen, solidV, solidF, sprayV, sprayF, surgeV, dropV, trailV, trailF, bright, blur, final, flat, flashV, standV, standF };
})();
