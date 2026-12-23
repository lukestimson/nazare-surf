/* All GLSL. Everything is lit in linear HDR and tone mapped in the final pass. */
const GL = (() => {
  const f = v => { const s = String(+v.toFixed(5)); return /[.e]/.test(s) ? s : s + '.'; };
  const common = `
precision highp float; precision highp sampler2D;
uniform vec3 uSun, uSunCol, uZen, uHor, uAmb, uCam, uDeep, uScat, uSunU; uniform vec4 uWPl; uniform float uUw, uDir, uChop, uSea, uRip, uFoamy, uMistK, uSwell, uTime, uCloud, uHaze, uGlow, uNight;
uniform sampler2D uFoam;
#define PI 3.14159265
float sat(float x){return clamp(x,0.,1.);}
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
varying vec3 vP, vN, vTx, vTa; varying vec4 vI; varying float vM, vB, vS, vH, vQ;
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
  vP=P; vN=N; vTx=tx; vTa=Ta; vI=vec4(t.w,foam,n.w,ww); vM=M; vB=b; vS=s; vQ=qq; vH=P.y/(30.*uScale);
  gl_Position=projectionMatrix*viewMatrix*vec4(P,1.);
}`;

  const waterF = common + wave + envLib + `
uniform sampler2D uNrm, uTrail; uniform vec2 uLand; uniform float uLace; uniform vec4 uFocus; uniform float uTrailSize;
varying vec3 vP, vN, vTx, vTa; varying vec4 vI; varying float vM, vB, vS, vH, vQ;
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
  vec2 sl=s1*.30*mix(.6,1.,mid)+s2*.26*mix(.45,1.,near)*mid+s3*.17*near+s4*.10*exp(-D/60.);
  if(steep>.05) sl+=texture2D(uNrm,c/vec2(131.,190.)+.21).xy*.30*smoothstep(.05,.5,steep);
  sl*=mix(.78,1.35,smoothstep(.35,.7,low))*rip;   // gusts roughen the surface in patches
  sl.y*=mix(1.,.62,steep);                      // water drawn up the face stretches the ripples
  vec3 N=normalize(Ng-vTx*sl.x-vTa*sl.y);
  float nv=dot(N,V); if(!under){ float k=.20, w=.5*(nv+sqrt(nv*nv+k*k)); N=normalize(N+V*(w-nv)); nv=max(dot(N,V),.001); }   // ripples facing away are hidden by the ones in front

  /* foam: old lace on the face, fresh foam on the lip, avalanche behind it */
  float low2=texture2D(uFoam,c/71.+.3).b;
  vec2 st=vec2(1.,mix(1.,.36,smoothstep(.1,.6,steep)));
  vec2 wp=(texture2D(uFoam,c/43.).gb-.5)*3.;
  float l1=texture2D(uFoam,(c+wp)*st/23.).r, l2=texture2D(uFoam,(c+wp)*st/8.1+.21).r, l3=.5; if(near>.05) l3=texture2D(uFoam,c*st/2.9).r;
  float lace=l1*.42+l2*.36+mix(.5,l3,near)*.22;
  float band=smoothstep(.40,.72,low)*.42+smoothstep(.5,.8,low2)*.16; band*=uFoamy;
  
  float cov=band*(1.-.45*smoothstep(.1,1.4,vB))+vI.y;
  { float lw=smoothstep(.20,.30,vQ)*(1.-smoothstep(.43,.50,vQ))*smoothstep(.44,.74,vB); if(lw>.001){ float st1=texture2D(uFoam,vec2(c.x/6.3,c.y/47.)).g, st2=texture2D(uFoam,vec2(c.x/21.,c.y/90.)+.3).b, tip=smoothstep(.31,.42,vQ);   // the lip feathers, then goes white in falling streaks
    cov+=lw*(.10+.95*smoothstep(.35,.75,st1*.55+st2*.5+tip*.30-.08+.20*smoothstep(.75,1.,vB))); } }
  if(steep>.12){ vec2 lc=vec2(c.x+c.y*.22+wp.x*1.2,c.y); float ln1=texture2D(uFoam,lc/vec2(30.,260.)).r, ln2=texture2D(uFoam,lc/vec2(13.,150.)+.37).r, pat=smoothstep(.38,.66,texture2D(uFoam,c/vec2(88.,230.)+.1).b);   // long thin lines of foam drawn up the wall
    cov+=smoothstep(.12,.45,steep)*(1.-vI.w)*(smoothstep(.50,.85,ln1)*.31+smoothstep(.55,.9,ln2)*.24)*mix(.30,1.,pat)*mix(.55,1.,mid)*uFoamy; }
  cov+=uLace*(1.-smoothstep(.12,.4,steep))*step(.86,vQ)*(.08+.27*smoothstep(.36,.70,low)+.10*smoothstep(.4,.7,low2))*min(uFoamy,1.12);
  if(uFoamy>1.2){ float bl=texture2D(uFoam,vec2(c.x/7.,c.y/90.)).r*.6+texture2D(uFoam,vec2(c.x/19.,c.y/170.)+.4).b*.5; cov+=.34*smoothstep(.42,.75,bl)*near; }   // foam torn into streaks by the gale
  float edge=1.-smoothstep(-40.,-6.,vS); cov+=edge*.35*(1.-smoothstep(-46.,-8.,vP.z-uZo));
  float whit=vI.w;
  float tr=trk.r;
  cov+=tr*.72;
  { vec2 lr=vP.xz-uLand; float rr=max(-lr.y,0.); vec2 ld=vec2(abs(lr.x)-(26.+.30*rr),lr.y-14.); float dl=length(max(ld,0.))+min(max(ld.x,ld.y),0.); float sw=.5+.5*sin(uTime*.55-dl*.10+low*9.);   // surf around the headland
    cov+=(1.-smoothstep(0.,46.,dl))*(.30+.38*sw)*(1.-smoothstep(-70.,-45.,vP.z-uZo)); }
  float thr=1.02-cov, F=smoothstep(thr,thr+.30,lace); F=max(F,smoothstep(.55,1.,whit)); F=max(F,smoothstep(.80,1.35,tr)*.55); F=max(F,smoothstep(.72,1.05,vI.y));
  F*=mix(.55,1.,sat(vI.y*1.4+tr+whit+.35))*mix(.75,1.,near);

  if(under){                                     // looking at the surface from inside the water
    vec3 Nn=-normalize(Ng-(vTx*sl.x+vTa*sl.y)*1.35); float cn=dot(Nn,V); if(cn<.03){Nn=normalize(Nn+V*(.04-cn));cn=dot(Nn,V);}
    vec3 I=-V, T=refract(I,Nn,1.33); float lum=1.; vec3 mir=uwLight(reflect(I,Nn))*.92, win=vec3(0.); float tr2=0.;
    if(dot(T,T)>.1){ float ct=sat(-dot(T,Nn)); tr2=1.-(.02+.98*pow(1.-ct,5.)); float sky=smoothstep(-.10,.10,T.y);
      win=mix(uScat*(uAmb*.30+uSunCol*.012)+uDeep*uAmb,env(T,1.2),sky)+uSunCol*(.9*pow(max(dot(T,uSun),0.),90.)+.10*pow(max(dot(T,uSun),0.),9.)); }
    vec3 col=mix(mir,win*vec3(.72,1.,.98),tr2); float thn=vI.x;
    col+=uScat*uSunCol*(.012+.10*thn)*(.4+.6*pow(sat(dot(I,uSunU)),2.));
    float b1=texture2D(uFoam,c/5.1).g; vec3 fc=mix(vec3(.16,.42,.46),vec3(.70,.93,.95),smoothstep(.25,.75,b1))*(uAmb*.42+uSunCol*.055*(.35+.65*sat(I.y+.3)));
    col=mix(col,fc,sat(F*.80+.25*smoothstep(.45,.9,lace+cov*.4)));
    gl_FragColor=vec4(fogMix(col,vP,uCam),1.); return;
  }
  /* water body */
  float open=openTo(vP,uSun), aoSky=vI.z;
  { vec3 r=uRider.xyz-vP; float t=dot(r,uSun); vec3 o=r-uSun*t; float sw=exp(-max(t,0.)*.05); open*=1.-uRider.w*step(0.,t)*sw*(1.-smoothstep(.25,1.05,length(o*vec3(.8,1.,1.)))); }
  float fres=.02+.98*pow(1.-sat(nv),5.); fres*=mix(.62,.88,near);
  vec3 R=reflect(-V,N); float Ry=R.y; R.y=sqrt(R.y*R.y+.0064);
  float ro=openSoft(vP,normalize(vec3(R.x,max(Ry,.02),R.z)));
  float lod=mix(3.6,.8,near)*mix(.30,1.,min(rip,1.));
  float lit=max(dot(uAmb,vec3(.333)),0.);
  vec3 bodyC=uDeep*(uAmb*1.2+uSunCol*.05*open);
  vec3 L=uSun; float back=pow(sat(dot(-V,normalize(L-N*.35))),3.);
  float thin=vI.x; if(thin>.015&&steep>.1){ float rib=texture2D(uFoam,vec2(c.x/46.,c.y/260.)+.6).b*.65+texture2D(uFoam,vec2(c.x/13.,c.y/120.)).g*.4; thin*=mix(1.,mix(.25,1.25,smoothstep(.30,.72,rib)),smoothstep(.1,.5,steep)); }   // thick and thin columns of water
  float up=sat(vH);
  vec3 scat=uScat*( uAmb*(.085+.20*up*up*up)+uSunCol*(.004+.050*sat(dot(N,L))*open) );
  scat+=uScat*uSunCol*thin*(.085+.62*back)*mix(.45,1.,smoothstep(.0,.25,L.y+.12));
  float halo=smoothstep(thr-.30,thr+.06,lace)*(1.-F)*near; scat+=uScat*halo*(uAmb*.16+uSunCol*(.008+.018*open));   // air under the foam lights the water around it
  scat+=uScat*uAmb*thin*.55; scat+=uScat*uSunCol*(1.-aoSky)*.030*smoothstep(.0,.8,up);
  vec3 refl=.86*mix(uDeep*uAmb*1.6+uScat*uAmb*.18,env(R,lod),ro)*mix(.55,1.,aoSky);
  vec3 col=mix((bodyC+scat)*mix(.45,1.,aoSky),refl,fres);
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
    fc=mix(fc,fc*vec3(.80,.93,.95),1.-cav);
    col=mix(col,fc,F);
  }
  gl_FragColor=vec4(fogMix(col,vP,uCam),1.);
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
  const skyF = common + envLib + `varying vec3 vD; void main(){ vec3 d=normalize(vD); if(lensUnder(d)>.5){ gl_FragColor=vec4(uwLight(d),1.); return; } d=normalize(vec3(d.x,max(d.y,.0006),d.z)); float c=dot(d,uSun); vec3 s=textureLod(uEnv,envUv(d),0.).rgb+uSunCol*(smoothstep(.99982,.99992,c)*7.+.5*pow(max(c,0.),1800.))*(1.-uCloud*.92); gl_FragColor=vec4(s,1.); }`;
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
void main(){ vec4 p=vec4(position,1.); vec3 n=normal; vC=color*uTint; vX=vec2(1.,0.);
#ifdef SKIN
 mat4 B=uBones[int(bi.x)]*bw.x+uBones[int(bi.y)]*bw.y+uBones[int(bi.z)]*bw.z+uBones[int(bi.w)]*bw.w; p=B*p; n=normalize(mat3(B)*n); vX=aux;
#endif
#ifdef MANTA
 { float s=abs(p.z)/3.1, ph=uFlap-s*1.5+p.x*.35, a=.16+.95*s*s; p.y+=a*sin(ph)*s*1.25; n.z-=sign(p.z)*cos(ph)*.5*s; n=normalize(n); p.y+=.12*sin(uFlap-1.)*(1.-s); }
#endif
#ifdef USE_INSTANCING
 p=instanceMatrix*p; n=mat3(instanceMatrix)*n; vC*=icol;
#endif
 vL=position; vec4 w=modelMatrix*p;
#ifdef GHOST
 w.xyz+=vec3(sin(w.y*2.6+uTime*4.1),sin(w.x*2.1+uTime*3.3),sin(w.y*1.9+uTime*2.7))*.045;
#endif
 vP=w.xyz; vN=normalize(mat3(modelMatrix)*n); gl_Position=projectionMatrix*viewMatrix*w; }`;
  const solidF = common + wave + `
varying vec3 vP,vN,vC,vL; varying vec2 vX; uniform vec3 uScatS; uniform float uGloss, uRock, uEmit, uWet, uGhost;
void main(){
  vec3 N=normalize(vN),V=normalize(uCam-vP); if(!gl_FrontFacing) N=-N; vec3 C=vC; float glo=uGloss, ao=1.; bool uw=lensUnder(-V)>.5;
#ifdef SKIN
  ao=vX.x; { float pt=vX.y; vec3 q=vL; float ax=abs(q.x);
    vec4 w1=texture2D(uFoam,vec2(q.x+q.z*.7,q.y*1.7)*1.1), w2=texture2D(uFoam,vec2(q.z-q.x*.6,q.y*.8)*3.7+.3);
    if(pt<.5){                                    // neoprene: panels, glued seams, creases at the joints, water sheen
      float knee=exp(-pow((q.y-.525)/.10,2.)), elb=exp(-pow((ax-.43)/.09,2.))*step(1.,q.y), waist=exp(-pow((q.y-1.10)/.09,2.))*step(ax,.2);
      float cr=sin(q.y*150.+w1.b*16.+q.z*20.)*.5+.5; float cre=(knee*.8+elb*.8+waist)*cr;
      N=normalize(N+vec3(w2.g-.5,(w1.b-.5)*1.2+(cr-.5)*(knee+elb+waist)*.55,w2.b-.5)*.30);
      float seam=0.; seam=max(seam,1.-smoothstep(.002,.006,abs(q.z+.012+.02*sin(q.y*7.)))*1.); seam*=step(q.y,1.02)+step(.24,ax);
      seam=max(seam,1.-smoothstep(.002,.005,abs(q.y-.66-.05*q.z*9.))); seam=max(seam,1.-smoothstep(.002,.005,abs(q.y-.40)));
      float pad=smoothstep(.02,.035,q.z)*smoothstep(.41,.43,q.y)*(1.-smoothstep(.62,.64,q.y));
      C=mix(C,C*1.9+.004,pad); C=mix(C,vC*3.2+.012,seam*.55); C*=1.-.35*cre;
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
      float eye=1.-smoothstep(.005,.009,length(vec2(ax-.031,(q.y-1.692)*1.5))); C=mix(C,vec3(.03,.025,.02),eye*step(.06,q.z)); glo=.10; }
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
  if(uRock>.5){
    float sl=N.y; vec3 an=abs(N); an/=an.x+an.y+an.z;
    vec3 q=vL; vec4 tA=texture2D(uFoam,q.zy/47.)*an.x+texture2D(uFoam,q.xz/61.)*an.y+texture2D(uFoam,q.xy/47.)*an.z;
    vec4 tB=texture2D(uFoam,q.zy/11.)*an.x+texture2D(uFoam,q.xz/13.)*an.y+texture2D(uFoam,q.xy/11.)*an.z;
    float str=texture2D(uFoam,vec2((q.x+q.z)*.0012,q.y/38.+tA.b*.22)).b;
    float bed=texture2D(uFoam,vec2((q.x-q.z)*.004,q.y/9.+tA.b*.5)).b; vec3 rock=mix(vec3(.17,.12,.085),vec3(.55,.41,.27),str*.65+tB.g*.35+(bed-.5)*.7); rock=mix(rock,vec3(.42,.24,.13),smoothstep(.5,.8,tA.b)*.45); rock*=mix(.42,1.2,tB.g)*mix(.62,1.12,tA.g);
    vec3 scrub=mix(vec3(.065,.085,.035),vec3(.24,.20,.11),tB.g*.5+tA.b*.5); scrub=mix(scrub,vec3(.34,.27,.17),smoothstep(.55,.8,tA.g*.5+tB.b*.5)*.7);
    float veg=smoothstep(.60,.88,sl+(tA.b-.5)*.5+(tB.g-.5)*.25)*smoothstep(18.,36.,vP.y); C=mix(rock,scrub,veg);
    float sand=smoothstep(.8,.95,sl)*(1.-smoothstep(9.,20.,vP.y+tA.b*8.)); C=mix(C,vec3(.66,.53,.36)*(.85+.2*tB.b),sand);
    C*=mix(.38,1.,smoothstep(1.,9.,vP.y+tB.g*4.));
    float swash=sin(uTime*.45+q.x*.02+q.z*.03)*2.; C=mix(C,vec3(.85),(1.-smoothstep(1.,6.,vP.y+swash+tB.r*7.-3.))*.85);
    N=normalize(N+vec3(tB.g-.5,(tA.g-.5)*.6,tB.b-.5)*1.1*(1.-veg*.6));
  }
  else if(uRock>.2){
    float hx=abs(N.x)>abs(N.z)?vL.z:vL.x; float tan_=smoothstep(.02,.10,C.r-C.b)*(1.-smoothstep(.45,.6,C.r-C.g)); vec4 g=texture2D(uFoam,vec2(hx,vL.y)/9.), g2=texture2D(uFoam,vec2(hx,vL.y*.35)/31.+.2), g3=texture2D(uFoam,vL.xz/12.);
    vec2 sq=vec2(hx,vL.y*1.35)*2.3; float mort=texture2D(uFoam,sq/17.).r*.6+texture2D(uFoam,sq/11.+.4).r*.5; mort=smoothstep(.34,.72,mort)*(1.-smoothstep(.5,.9,abs(N.y))); float id=texture2D(uFoam,sq/9.+.2).g;
    vec3 c2=C*mix(.55,1.35,g.g*.5+id*.45); c2=mix(c2,c2*vec3(1.12,.86,.76),smoothstep(.5,.75,texture2D(uFoam,sq/23.+.7).g)*.7); c2=mix(c2,c2*vec3(.42,.40,.37),smoothstep(.48,.74,g2.b)*.75); c2*=1.-.42*mort; float roof=smoothstep(.6,.9,abs(N.y)); c2=mix(c2,C*mix(.72,1.12,g3.b)*mix(.86,1.08,texture2D(uFoam,vL.xz/3.1).g),roof); C=mix(C*mix(.80,1.08,g3.b)*mix(.9,1.05,g3.g),c2,tan_);
  }
  float d=sat(dot(N,uSun)); float hemi=.5+.5*N.y;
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
#endif
  vec3 H=normalize(uSun+V); float fr=pow(1.-sat(dot(N,V)),4.);
  col+=uSunCol*pow(sat(dot(N,H)),mix(12.,140.,glo))*glo*sh*.75*step(.001,d);
  col+=skyBase(reflect(-V,N))*(.03+.5*fr)*glo*ao;
  col+=uSunCol*fr*.10*sat(dot(-V,uSun)+.2)*sh*(1.-uRock);
  col+=vC*uEmit;
  gl_FragColor=vec4(fogMix(col,vP,uCam),1.);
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
  const uwF = common + `varying vec2 vUv; varying vec4 vC; varying float vK,vSd; uniform vec2 uRes; uniform mat4 uInv;
void main(){ vec4 r=uInv*vec4(gl_FragCoord.xy/uRes*2.-1.,1.,1.); if(lensUnder(normalize(r.xyz/r.w))<.5) discard; float a;
  if(vK<.5){ float y=1.-vUv.y*vUv.y, e=1.-vUv.x*vUv.x; a=y*e*(.35+.9*texture2D(uFoam,vec2(vUv.x*.35+vSd*7.,vUv.y*.06+vSd*3.)).g); }
  else if(vK<1.5){ float d=length(vUv); if(d>1.) discard; a=.30*(1.-d)+.8*smoothstep(.55,.82,d)*(1.-smoothstep(.88,1.,d))+.9*(1.-smoothstep(.10,.26,length(vUv-vec2(-.3,.38)))); }
  else { float d=length(vUv); if(d>1.) discard; float n=texture2D(uFoam,vUv*.16+vSd*vec2(7.,3.)+uTime*.01).g*.6+texture2D(uFoam,vUv*.5+vSd*5.).g*.5; a=smoothstep(.35,.95,n*1.35-d*.6+.10)*(1.-smoothstep(.5,1.,d)); }
  a=max(a,0.)*vC.a; gl_FragColor=vec4(vC.rgb*a,a); }`;
  /* sun shafts standing in the water */
  const raysF = common + `varying vec3 vD; void main(){ vec3 d=normalize(vD); if(lensUnder(d)<.5) discard; float s=0.; float j=fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5);
  for(int i=0;i<12;i++){ float t=.8+(float(i)+j)*2.1; vec3 p=uCam+d*t; vec2 q=p.xz-uSunU.xz/max(uSunU.y,.25)*p.y; q.x*=uDir; float n=texture2D(uFoam,q/27.+uTime*vec2(.010,.006)).b*.6+texture2D(uFoam,q/9.-uTime*vec2(.016,.012)).b*.5; s+=smoothstep(.56,.86,n)*exp(-t*.075); }
  float m=max(dot(d,uSunU),0.); gl_FragColor=vec4(vec3(.16,.62,.60)*(uSunCol*.030+uAmb*.05)*s*.17*(.30+.9*m*m+.5*sat(d.y)),1.); }`;

  /* spray that needs no CPU: each puff is a pure function of its seed and the clock */
  const sprayV = common + wave + `
attribute vec4 seed; attribute float kind; uniform float uVp, uPeak; uniform vec2 uRes;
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
    P.y=max(P.y,-1.); size=mix(.35,2.6,pow(t,.7))*(.4+.9*r3); al=.50*uPeak*smoothstep(.86,.98,bOf(s))*smoothstep(0.,.07,t)*pow(1.-t,1.25);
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
  const sprayF = common + `varying vec2 vUv; varying vec4 vC; varying float vR,vSd;
void main(){ float d=length(vUv); if(d>1.) discard; if(vR<-.5){ float a=(1.-smoothstep(.35,1.,d))*vC.a; gl_FragColor=vec4(vC.rgb*(.75+.6*(1.-smoothstep(.0,.5,length(vUv-vec2(-.25,.3)))))*a,a); return; } vec4 t=texture2D(uFoam,vUv*.13+vec2(vSd*7.,vSd*3.)); vec4 t2=texture2D(uFoam,vUv*.47+vSd*5.);
  float n=t.g*.6+t2.g*.55; float a=smoothstep(.30,.92,n*1.3-d*.60+.12)*(1.-smoothstep(.55,1.,d)); 
  a+=smoothstep(.93,1.,t2.a)*.35*(1.-d)*step(vR,1.5);
  a=min(a,1.)*vC.a; gl_FragColor=vec4(vC.rgb*mix(.70,1.18,t2.g*.7+fract(vSd*13.7)*.4)*a,a); }`;
  /* board and ski spray, simulated on the CPU */
  const dropV = common + wave + `attribute vec4 ip; attribute vec2 ia; varying vec2 vUv; varying vec4 vC; varying float vR,vSd;
void main(){ vec4 v=viewMatrix*vec4(ip.xyz,1.); float a=ia.y*6.28,cs=cos(a),sn=sin(a); v.xy+=mat2(cs,sn,-sn,cs)*position.xy*ip.w; float al=ia.x*smoothstep(.6,3.,-v.z); if(al<.004) v.z=10.;
  float ph=pow(max(dot(normalize(ip.xyz-uCam),uSun),0.),4.); vC=vec4(vec3(.9,.94,.96)*(uAmb*.92+uSunCol*(.13+.6*ph)*mix(.25,1.,openTo(ip.xyz,uSun))),al); vUv=position.xy; vSd=ia.y; vR=ip.w<.10?-1.:0.; float dz=(viewMatrix*vec4(ip.xyz,1.)).z; gl_Position=projectionMatrix*v; if(al>=.004){ vec4 pc=projectionMatrix*vec4(0.,0.,min(dz+ip.w*1.1,-.5),1.); gl_Position.z=pc.z/pc.w*gl_Position.w; } }`;

  /* foam memory: board tracks stay painted on moving water */
  const trailV = `attribute vec4 st; varying float vA; varying vec2 vUv; uniform float uTrailSize; void main(){ vUv=position.xy; vA=st.w; vec2 c=fract(st.xy/uTrailSize)*2.-1.; gl_Position=vec4(c+position.xy*st.z/uTrailSize*2.,0.,1.); }`;
  const trailF = `precision highp float; varying float vA; varying vec2 vUv; void main(){ float d=1.-smoothstep(.2,1.,length(vUv)); gl_FragColor=vA>0.?vec4(d*vA,0.,0.,1.):vec4(0.,-d*vA,0.,1.); }`;

  const post = `precision highp float; varying vec2 vUv; uniform sampler2D tA; uniform vec2 uPx, uRS; vec3 srcA(vec2 p){ return texture2D(tA,min(max(p,0.)*uRS,uRS-uPx*.34)).rgb; } `;
  const bright = post + `void main(){ vec3 c=vec3(0.); for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++) { vec3 s=srcA(vUv+vec2(x,y)*uPx/uRS); if(s.r>=0.&&s.g>=0.&&s.b>=0.) c+=min(s,vec3(12.)); } c/=9.; float l=max(c.r,max(c.g,c.b)); gl_FragColor=vec4(c*smoothstep(.85,2.2,l),1.); }`;
  const blur = post + `uniform vec2 uDir; void main(){ vec3 c=texture2D(tA,vUv).rgb*.227; c+=(texture2D(tA,vUv+uDir*1.385).rgb+texture2D(tA,vUv-uDir*1.385).rgb)*.316; c+=(texture2D(tA,vUv+uDir*3.231).rgb+texture2D(tA,vUv-uDir*3.231).rgb)*.0703; gl_FragColor=vec4(c,1.); }`;
  const final = post + `uniform sampler2D tB,tC,uFoam; uniform mat4 uInv; uniform vec4 uWPl; uniform vec3 uCam; uniform float uUw,uFlip; uniform float uTime,uWet,uVig,uExp,uWhite,uAsp,uSpeed,uSat; uniform vec3 uGrade; uniform vec2 uSunS; uniform float uFlare;
float h1(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
vec3 aces(vec3 x){ x=mat3(.59719,.07600,.02840,.35458,.90834,.13383,.04823,.01566,.83777)*x; vec3 a=x*(x+.0245786)-.000090537,b=x*(.983729*x+.4329510)+.238081; x=a/b; return clamp(mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602)*x,0.,1.); }
vec2 drops(vec2 uv,float n,float k){ vec2 p=uv*vec2(uAsp,1.)*n; p.y+=uTime*.10*k; vec2 i=floor(p),f=fract(p)-.5; float r=h1(i+k*17.),r2=h1(i+31.*k); vec2 o=(vec2(r,r2)-.5)*.55; vec2 d=f-o; float rad=.05+.17*r2*r2; float on=step(1.-uWet*.75,fract(r*7.31+k*.3)); return -d*(1.-smoothstep(rad*.5,rad,length(d*vec2(1.,.82))))*on; }
void main(){
  vec2 uv=vUv; if(uFlip>.5) uv.x=1.-uv.x; vec2 of=vec2(0.); float un=0., ln=0.;
  if(uUw>.5){ vec4 r=uInv*vec4(uv*2.-1.,1.,1.); vec3 d=normalize(r.xyz/r.w); float sd=dot(uWPl.xyz,uCam+d*.34)+uWPl.w; un=step(sd,0.); ln=exp(-pow(sd/.010,2.)); float edge=exp(-abs(sd)/.030);
    of+=un*vec2(sin(vUv.y*19.+uTime*2.3),cos(vUv.x*17.+uTime*1.9))*.0022; of+=vec2(.0,.030)*edge*(un>.5?-1.:.35); } if(uWet>.01) of+=(1.-un)*(drops(uv,9.,1.)*.16+drops(uv,19.,2.)*.08); uv+=of;
  vec2 cc=uv-.5; vec3 c;
  if(uSpeed>.01){ c=vec3(0.); float j=h1(vUv*517.+fract(uTime*.37)); for(int i=0;i<6;i++) c+=srcA(uv-(uv-.5)*(float(i)+j)*uSpeed*.0040*dot(cc,cc)*4.); c/=6.; } else c=srcA(uv);
  vec3 b1=texture2D(tB,uv).rgb,b2=texture2D(tC,uv).rgb; c+=b1*.07+b2*.11;
  if(uUw>.5){ c+=un*b2*.16; c=mix(c,c*.35+vec3(.02,.10,.11),ln*.75*un); c+=ln*(1.-un)*vec3(.30,.42,.42)*dot(b2+.25,vec3(.33)); }
  c=mix(c,vec3(1.7,1.9,1.95),uWhite*(.65+.35*texture2D(uFoam,vUv*vec2(uAsp,1.)*.5+uTime*vec2(.13,.21)).g));
  c*=uExp; c=aces(c); c=pow(c,vec3(1./2.2)); float l=dot(c,vec3(.299,.587,.114)); c=mix(vec3(l),c,uSat); c=mix(c,c*c*(3.-2.*c),.42); c*=mix(vec3(1.),uGrade,.6*(1.-l));
  c*=1.-uVig*dot(cc,cc)*1.1; c+=(h1(vUv*913.+fract(uTime))-.5)*.014; gl_FragColor=vec4(c,1.); }`;
  const flat = `precision highp float; varying vec3 vC; varying vec2 vUv; void main(){ float d=1.-smoothstep(0.,1.,length(vUv)); gl_FragColor=vec4(vC*d*d,1.); }`;
  const flashV = `attribute vec4 fl; uniform float uTime,uFl; uniform vec3 uFlC; varying vec3 vC; varying vec2 vUv; void main(){ vec4 v=modelViewMatrix*vec4(fl.xyz,1.); float t=fract(uTime*(.09+fl.w*.13)+fl.w*17.); float on=(1.-smoothstep(.0,.012,abs(t-.5))); v.xy+=position.xy*(1.+on*1.2)*(.0012*-v.z+.12); vC=uFlC*on*uFl; vUv=position.xy; if(on<.01) v.z=10.; gl_Position=projectionMatrix*v; }`;
  
  /* ---- whitewater: a lit volume marched over the broken-water height field ---- */
  const foamV = common + wave + `uniform float uCx; uniform sampler2D uFT; varying vec3 vP;
void main(){ float x=uCx+position.x, s=sOf(x), b=bOf(s); b+=bVar(x)*bWin(b); if(b<.52){ gl_Position=vec4(2.,2.,2.,1.); return; } vec4 f=textureLod(uFT,vec2((position.y+90.)/200.,(b*.5*${f(Wave.NB - 1)}+.5)/${f(Wave.NB)}),0.); float am=ampF(s,x)*uScale;
  float y=f.g>.01?f.r*am+(f.a*1.25+.8)*uScale:f.r*am-3.; vP=vec3(x,y,-position.y*uScale+uZo); gl_Position=projectionMatrix*viewMatrix*vec4(vP,1.); }`;
  const foamF = common + wave + `precision highp sampler3D; uniform sampler3D uVol; uniform sampler2D uFT; uniform float uSteps; varying vec3 vP;
vec4 ft(float d,float b){ return textureLod(uFT,vec2((d+90.)/200.,(b*.5*${f(Wave.NB - 1)}+.5)/${f(Wave.NB)}),0.); }
float puff(vec3 q){ return textureLod(uVol,q/27.,0.).r*.50+textureLod(uVol,q/9.7+vec3(.3,.3-uTime*.10,.3+uTime*.07),0.).r*.32; }
void main(){
  vec3 rd=normalize(vP-uCam); if(lensUnder(rd)>.5) discard; float D0=length(vP-uCam);
  float s0=sOf(vP.x), am=ampF(s0,vP.x)*uScale, mx=.5*(uXc+uXl), hw=.5*(uXc-uXl), sc=s0-(sqrt((vP.x-mx)*(vP.x-mx)+144.)-hw), k=uScale; vec3 L2=normalize(uSun+vec3(0.,.9,0.));
  float t=fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453)*.34*k, T=1.; vec3 C=vec3(0.); float px=D0*.0011, far=0., XX=vP.x*uDir, w1=textureLod(uFoam,vec2(XX/118.,.13),4.).b-.5, w2=textureLod(uFoam,vec2(XX/71.,.61),4.5).b-.5; bool inn=false; float bv=bVar(vP.x);   // no two sections land or explode alike
  for(int i=0;i<STEPS;i++){ if(float(i)>uSteps) break;
    vec3 p=vP+rd*t; float xm=p.x-mx, b=bOf(sqrt(xm*xm+144.)-hw+sc); b+=bv*bWin(b); float dd=(uZo-p.z)/k, fw2=smoothstep(8.,20.,dd); vec4 f=ft(dd+fw2*(w1*15.+w2*7.),b); float h=f.r*am*(1.+fw2*(w1*.9+w2*.8)), A=f.a*k, gap=p.y-h-A*1.15;
    if(t>75.*k||p.y<-3.*k) break;
    if(gap>0.||f.g<.01){ t+=max(.55*k,gap*.55); continue; }
    /* the front tumbles down toward the trough, the back is left behind by the wave, and new billows keep boiling up */
    { float TT=2.62*clamp((b-.42)/.58,0.,1.); if(b<1.02&&p.y<(27.5+1.4*TT-4.9*TT*TT)*am){ t+=.8*k; continue; } }   // below the falling edge
    if(h-p.y>mix(4.6*k,400.,smoothstep(.955,1.01,b))){ t+=.8*k; continue; }   // under the falling lip there is air
    float X=p.x*uDir, dep=h-p.y, fr=smoothstep(-6.,6.,dd), lz=uZo-p.z; vec3 qa=vec3(X,(p.y+uTime*7.5)*.40,lz*.8-uTime*2.6), qb=vec3(X+40.,p.y-uTime*.8,lz+uTime*8.5);
    float n=fr>.99?puff(qa):fr<.01?puff(qb):mix(puff(qb),puff(qa),fr); vec3 q=fr>.5?qa:qb; float fine=textureLod(uVol,q/3.3+.6,0.).r; n+=fine*.13; if(px<.12){ float cl=1.-px/.12; n+=((textureLod(uVol,q/1.45,0.).g-.45)*.13+(textureLod(uVol,q/.47,0.).g-.45)*.07)*cl; }
    float de=h+A*(n*2.6-1.15)-p.y; float hole=smoothstep(1.-f.g,1.-f.g+.22,n+.12);
    if(de<=0.||hole<=0.){ t+=max(.30*k,-de*.55); continue; }
    if(!inn){ inn=true; t-=.22*k; continue; } float st=(.40+.5*(1.-T))*k+px*2.; float den=smoothstep(-.2*k,2.4*k,de)*hole; float a=1.-exp(-den*st*2.5/k);
    vec3 ql=q+vec3(L2.x*uDir,L2.y,-L2.z)*2.6*k; float nl=puff(ql)+fine*.05; float rel=sat(.60+(n-.13*fine-nl)*2.3);
    float ls=0.; for(int j=1;j<=3;j++){ float r=float(j*j)*2.1*k; vec3 lp=p+uSun*r; vec4 g=ft((uZo-lp.z)/k,b); ls+=smoothstep(-1.5*k,2.5*k,g.r*am+g.a*k*.35-lp.y); }
    float sh=exp(-ls*1.15), ao=exp(-max(de-.4*k,0.)*.55/k)*mix(.62,1.,smoothstep(.28,.60,n))*mix(.72,1.,sat(p.y/(9.*k)));
    float fw=pow(sat(dot(rd,uSun)),4.);
    vec3 c=vec3(.90,.925,.94)*(uAmb*(.52+.66*rel)*mix(.55,1.,ao)+uSunCol*(sh*(.07+.21*rel)+.030+.16*fw*sh)*mix(.66,1.,ao)); c=mix(c,c*vec3(.70,.90,.93)+uScat*uAmb*.10,(1.-ao)*.7);
    if(T>.98) far=t; C+=T*a*c; T*=1.-a; t+=st; if(T<.03) break;
  }
  float al=1.-T; if(al<.012) discard; if(T<.03){ C/=al; al=1.; } vec3 cc=fogMix(C/al,vP+rd*far,uCam); gl_FragColor=vec4(cc*al,al);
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
  vG=gust*smoothstep(.02,.30,face)*smoothstep(10.,60.,D)*mix(1.18,.70,l)*uMistK; float m=max(dot(rd,uSun),0.); vL3=vec3(.90,.94,.96)*(uAmb*.88+uSunCol*(.17+.10*pow(m,3.)+.45*pow(m,14.))*mix(.35,1.,openTo(P,uSun)));
  if(em*vG<.01){ gl_Position=vec4(2.,2.,2.,1.); vA=vec4(0.); vP=P; vL2=l; return; }
  vA=vec4(X+v.x*-.6*uDir,tau,position.y,em); vP=P; vL2=l; gl_Position=projectionMatrix*viewMatrix*vec4(P,1.); }`;
  const mistF = common + wave + `varying vec4 vA; varying vec3 vP, vL3; varying float vL2, vG;
void main(){ float u=clamp(vA.z,0.,1.), lim=vA.w*vG*(1.-u); if(!(lim>.012)) discard; vec3 rd=vP-uCam; float D=length(rd); rd/=D; if(uUw>.5&&lensUnder(rd)>.5) discard;   // nearly all of a sheet is too thin to see: leave before doing any work
  float X=vA.x+vL2*57., tau=vA.y, w=smoothstep(.03,.40,u), n=0.;
  if(w<.98) n+=(1.-w)*(texture2D(uFoam,vec2(X/9.,tau*.21)).g*.6+texture2D(uFoam,vec2(X/3.1,tau*.55)).g*.5);            // fine filaments at the lip
  if(w>.02) n+=w*(texture2D(uFoam,vec2(X/42.,tau*.29+u*.2)).g*.62+texture2D(uFoam,vec2(X/15.,tau*.62)+.3).g*.40);     // rolling into soft smoke downwind
  float th=mix(.34,.56,u), al=vA.w*vG*smoothstep(th,th+.42,n)*smoothstep(-.004,.006,u)*pow(1.-u,1.35); if(!(al>.004)) discard;
  gl_FragColor=vec4(fogMix(vL3,vP,uCam)*al,al); }`;
  return { foamV, foamF, mistV, mistF, uwV, uwF, raysF, waterV, waterF, skyV, skyF, envF, quadV, foamGen, nrmGen, solidV, solidF, sprayV, sprayF, dropV, trailV, trailF, bright, blur, final, flat, flashV };
})();
