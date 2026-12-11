/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import type { TIdeaForm } from 'common/studioIdeas';

/**
 * The nine analyzers an idea in the Studio's chat can be, each a small
 * fragment shader drawn in the window (`ideaPainter.ts`): what the member
 * sees before anything is built. One program a form, compiled when the
 * first idea of that form is shown.
 *
 * GLSL ES 1.00. What every one is handed:
 * - R the picture's size in pixels, T seconds;
 * - uS the sound, 64 levels across by 8 rows (`ideaSound.ts`): row 0 now,
 *   row 1 the peaks holding, rows 2 to 7 the last moments, newest first;
 * - uC the idea's colours spread over four stops, uG its ground, uUp 1 when
 *   the colours run floor to top, uM its material (0 light, 1 glass,
 *   2 metal, 3 matte), uDay 1 when the ground is a light one.
 */

const COMMON = `
precision highp float;
uniform vec2 R; uniform float T; uniform sampler2D uS; uniform vec3 uC[4];
uniform vec3 uG; uniform float uM; uniform float uUp; uniform float uDay;
float h1(float n){return fract(sin(n*12.9898)*43758.5453);}
float h2(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float n2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}
float sq(float x){return x*x;}
float row(float x,float r){return texture2D(uS,vec2(clamp(x,0.,1.)*(63./64.)+.5/64.,(r+.5)/8.)).r;}
float S(float x){return row(x,0.);}
float P(float x){return max(row(x,1.),row(x,0.));}
vec3 hue(float x,float h){float t=clamp(mix(x,h,uUp),0.,1.)*3.;vec3 c=mix(uC[0],uC[1],clamp(t,0.,1.));c=mix(c,uC[2],clamp(t-1.,0.,1.));return mix(c,uC[3],clamp(t-2.,0.,1.));}
float glows(){return (uM<.5?1.:(uM<1.5?.4:0.))*(1.-uDay);}
vec3 room(vec2 uv){vec2 q=(uv-vec2(.5,.42))*vec2(1.05,1.15);float v=smoothstep(1.,.05,length(q));vec3 night=uG*(.5+.85*v);vec3 day=mix(uG*.88,min(uG*1.05+.02,1.),smoothstep(0.,.9,uv.y));return mix(night,day,uDay)+.012*(h2(gl_FragCoord.xy)-.5);}
// A solid thing of colour c: u runs -1 to 1 across it, v 0 to 1 along it,
// bg is what stands behind it.
vec3 solid(vec3 c,float u,float v,vec3 bg){
 float f=sqrt(max(0.,1.-u*u));
 if(uM<.5)return c*(.72+.4*f)+vec3(1.)*.42*exp(-u*u*6.)*(.35+.65*v)*(1.-.6*uDay);
 if(uM<1.5){vec3 g=mix(bg*.85+c*.2,c,.5+.15*v)*(.6+.4*f);g+=c*.5*sq(sq(u))*abs(u);g+=vec3(1.)*(.5*exp(-sq((u+.56)/.13))+.2*exp(-sq((u-.72)/.07)));return g;}
 if(uM<2.5){float k=.5+.5*sin(u*2.7-.7);float b=.2+.75*k*k+.7*exp(-sq((u+.4)/.17));b*=.93+.07*h2(vec2(floor(gl_FragCoord.y),7.));vec3 m=mix(vec3(dot(c,vec3(.33))),c,.8);return m*b*(.82+.4*v)+.08*c;}
 return c*(.88+.12*f)*(.86+.16*v);
}
`;

/** Solid bars on a floor that gives them back. */
const COLUMNS = `
void main(){vec2 uv=gl_FragCoord.xy/R;float N=22.;float W=.91;float fy=.17;
 vec3 col=room(uv);float px=(uv.x-.045)/W;float y=uv.y-fy;
 col*=1.-(1.-uDay)*.35*smoothstep(0.,-.17,y);col=mix(col,col*.93,uDay*step(y,0.));
 float aa=1.5/R.y;
 for(int j=-1;j<2;j++){float id=floor(px*N)+float(j);if(id<0.||id>N-1.)continue;float cx=(id+.5)/N;float top=.74*max(S(cx),.02);float d=abs(px*N-id-.5);
  vec3 c=hue(cx,.55);
  if(y>0.){col+=c*glows()*.30*exp(-max(d-.36,0.)*3.2)*exp(-max(y-top,0.)*8.);
   float sh=exp(-sq((px*N-id-.5-.42)/.34))*smoothstep(top+.02,top-.02,y);col*=1.-uDay*.16*sh;}
  else{col+=c*glows()*.22*exp(-d*1.4)*exp(y*16.)*max(S(cx),.1);}
 }
 float id=floor(px*N);float cx=(id+.5)/N;float u=(px*N-id-.5)/.36;
 if(px>0.&&px<1.&&abs(u)<1.){float top=.74*max(S(cx),.02);float e=smoothstep(0.,1.5,(1.-abs(u))*.36*W/N*R.x);
  if(y>0.){float m=e*smoothstep(aa,-aa,y-top);vec3 b=solid(hue(cx,y/.74),u,clamp(y/top,0.,1.),col);b+=vec3(1.)*.35*smoothstep(.012,0.,top-y)*(1.-.5*uDay);col=mix(col,b,m);}
  else{float ym=-y;float m=e*smoothstep(aa,-aa,ym-top)*.42*exp(-ym*13.);col=mix(col,solid(hue(cx,ym/.74),u,clamp(ym/top,0.,1.),col),m);}
 }
 gl_FragColor=vec4(col,1.);}
`;

/** A rack analyzer: lit segments behind a pane. */
const LEDS = `
void main(){vec2 uv=gl_FragCoord.xy/R;float asp=R.x/R.y;
 vec3 col=mix(uG*.9+.035,uG,uDay)*(.7+.5*uv.y)+.012*(n2(vec2(uv.x*5.,uv.y*700.))-.5);
 vec2 p=(uv-vec2(.05,.13))/vec2(.9,.79);float N=26.;float M=22.;
 vec2 bx=abs(uv-vec2(.5,.525))-vec2(.466,.43);float rec=smoothstep(.004,-.004,max(bx.x*asp*.5,bx.y));
 vec3 well=mix(uG*.28+vec3(.006),vec3(.045,.047,.052),uDay);col=mix(col,well,rec);
 col+=vec3(.14)*smoothstep(.005,0.,abs(max(bx.x,bx.y)))*(.25+.75*step(uv.y,.5));
 float ci=floor(clamp(p.x,0.,.9999)*N);float fx=p.x*N-ci-.5;float cx=(ci+.5)/N;float lv=S(cx);float pk=P(cx);
 float cw=.9*asp/N;float ch=.79/M;
 if(p.x>0.&&p.x<1.&&p.y>0.&&p.y<1.){float j=floor(p.y*M);float gy=p.y*M-j-.5;float h=(j+.5)/M;
  vec3 c=hue(cx,h);float on=max(step(h,lv),step(abs(h-pk),.5/M));
  vec2 q=abs(vec2(fx*cw,gy*ch))-vec2(cw*.37,ch*.29);float d=length(max(q,0.))+min(max(q.x,q.y),0.);float m=smoothstep(.0022,-.0012,d-.001);
  vec3 lit=c*(.8+.3*exp(-gy*gy*9.))+vec3(.5)*exp(-(fx*fx*14.+gy*gy*16.));
  if(uM>1.5&&uM<2.5)lit=solid(c,gy*2.,.8,well);
  col=mix(col,mix(c*.08+vec3(.012),lit,on),m);col+=c*on*exp(-max(d,0.)*120.)*.18*(1.-m);
  col+=c*smoothstep(lv+.05,lv-.08,p.y)*exp(-fx*fx*5.)*.05;}
 float dg=uv.x*1.15-uv.y*.5;col+=vec3(.75,.88,1.)*.05*rec*smoothstep(.42,.425,dg)*smoothstep(.72,.5,dg);col+=vec3(.75,.88,1.)*.025*rec*smoothstep(.76,.765,dg)*smoothstep(.84,.8,dg);
 gl_FragColor=vec4(col,1.);}
`;

/** Round lamps on a board, lit up to the level. */
const DOTS = `
void main(){vec2 uv=gl_FragCoord.xy/R;float asp=R.x/R.y;vec3 col=room(uv);
 float M=15.;float N=floor(M*asp*.94/.80);vec2 p=(uv-vec2(.03,.10))/vec2(.94,.80);
 if(p.x>0.&&p.x<1.&&p.y>0.&&p.y<1.){vec2 g=p*vec2(N,M);vec2 id=floor(g);vec2 f=fract(g)-.5;float cx=(id.x+.5)/N;float h=(id.y+.5)/M;float lv=S(cx);float pk=P(cx);
  float on=smoothstep(h-.5/M,h+.5/M,lv);on=max(on,.9*step(abs(h-pk),.5/M));
  float d=length(f);vec3 c=hue(cx,h);
  col+=c*on*glows()*.35*exp(-d*3.4);
  float r=mix(.30,.42,on);float m=smoothstep(r+.045,r-.02,d);
  float sh=smoothstep(r+.10,r-.12,length(f-vec2(.07,-.09)));col*=1.-uDay*.18*sh*on;
  vec3 off=mix(col+.045,col*.93,uDay);vec2 k=f/r;vec3 lit=solid(c,length(k-vec2(-.16,.2))*.85,.85,col);
  col=mix(col,mix(off,lit,on),m);}
 gl_FragColor=vec4(col,1.);}
`;

/** Glass tubes on a shelf, each filling with its frequency. */
const TUBES = `
void main(){vec2 uv=gl_FragCoord.xy/R;float asp=R.x/R.y;vec2 q=vec2(uv.x*asp,uv.y);
 vec3 col=room(uv);col=mix(col,col*.72,smoothstep(.17,.02,uv.y)*.75);
 float N=15.;float cw=asp/N;float r=cw*.36;float y0=.13;float y1=.9;
 for(int j=-1;j<2;j++){float k=floor(q.x/cw)+float(j);if(k<0.||k>N-1.)continue;float kx=(k+.5)*cw;
  vec2 e=(q-vec2(kx+.045,y0-.012))/vec2(r*2.6,.028);col*=1.-(.16+.16*uDay)*exp(-dot(e,e));
  col+=hue((k+.5)/N,.3)*glows()*.16*exp(-max(abs(q.x-kx)-r,0.)*9.)*smoothstep(y0+.62*S((k+.5)/N)+.12,y0,uv.y);}
 float id=floor(q.x/cw);float cx=(id+.5)*cw;float x=(id+.5)/N;float lv=S(x);
 float d=length(q-vec2(cx,clamp(q.y,y0+r,y1-r)))-r;float u=(q.x-cx)/r;
 if(d<0.){vec3 g=mix(col,vec3(1.),mix(.06,.22,uDay));float top=y0+r*.4+.62*lv+.02;float wob=.008*sin(T*3.2+id*1.7+u*2.2)*(.4+lv);float h=top+wob-q.y;
  if(h>0.){float f=clamp((q.y-y0)/.7,0.,1.);vec3 c=hue(x,f);vec3 l=c*(.5+.6*f);l*=.72+.36*sqrt(max(0.,1.-u*u));l+=c*.3*exp(-sq((u-.42)/.22));l+=vec3(1.)*smoothstep(.016,0.,h)*.4;
   if(uM<.5)l+=c*.35+vec3(.22)*exp(-u*u*5.);
   for(int b=0;b<4;b++){float s=h1(id*7.+float(b));float by=fract(s+T*(.10+.12*s)*(.5+lv));vec2 bp=vec2(cx+(h1(id+float(b)*3.)-.5)*r*1.1,y0+r*.6+by*max(top-y0-r,0.));float bd=length(q-bp);l+=vec3(1.)*smoothstep(.0075,.004,abs(bd-.0055))*.34;}
   g=l;}
  g+=vec3(1.)*exp(-sq((u+.58)/.13))*.5+vec3(1.)*exp(-sq((u-.74)/.07))*.22;g*=1.-.22*sq(u)*sq(u)*sq(u);g=mix(g,vec3(1.),smoothstep(-.005,0.,d)*.3);col=g;}
 gl_FragColor=vec4(col,1.);}
`;

/** Slabs that ride their level and float down after it. */
const CAPS = `
void main(){vec2 uv=gl_FragCoord.xy/R;vec3 col=room(uv);float N=24.;float W=.92;float fy=.11;float px=(uv.x-.04)/W;float y=uv.y-fy;
 col*=1.-.25*smoothstep(0.,-.11,y)*(1.-uDay);
 for(int j=-1;j<2;j++){float id=floor(px*N)+float(j);if(id<0.||id>N-1.)continue;float cx=(id+.5)/N;float at=.74*max(P(cx),.02)+.02;float d=(px*N-id-.5);vec3 c=hue(cx,at/.74);
  vec2 e=vec2(max(abs(d)-.40,0.)*.9,(y-at)*6.);col+=c*glows()*.5*exp(-dot(e,e)*3.5);
  vec2 s=vec2((d-.16)/.42,(y-at+.05)/.045);col*=1.-uDay*.22*exp(-dot(s,s));}
 float id=floor(px*N);float cx=(id+.5)/N;float u=(px*N-id-.5)/.41;
 if(px>0.&&px<1.&&abs(u)<1.){float lv=.74*max(S(cx),.01);float at=.74*max(P(cx),.02)+.02;float e=smoothstep(0.,1.5,(1.-abs(u))*.41*W/N*R.x);
  float below=step(0.,y)*smoothstep(lv+.01,lv-.02,y);col=mix(col,mix(col,hue(cx,y/.74),.10+.22*clamp(y/.74,0.,1.)),below*e);
  float hh=.019;float m=e*smoothstep(hh+1.5/R.y,hh-1.5/R.y,abs(y-at));vec3 b=solid(hue(cx,at/.74),clamp((at-y)/hh,-1.,1.)*.95,.9,col);b+=vec3(1.)*.25*smoothstep(.6,1.,(y-at)/hh)*(1.-.4*uDay);col=mix(col,b,m);}
 gl_FragColor=vec4(col,1.);}
`;

/** One line and what lies under it. */
const WAVE = `
float Y(float x){return .16+.62*(.25*S(x-.012)+.5*S(x)+.25*S(x+.012));}
float Z(float x){return .16+.62*(.25*row(x-.012,4.)+.5*row(x,4.)+.25*row(x+.012,4.));}
void main(){vec2 uv=gl_FragCoord.xy/R;float asp=R.x/R.y;vec3 col=room(uv);float x=uv.x;
 float z=Z(x);col=mix(col,mix(col,hue(x,uv.y),.22),smoothstep(1.5/R.y,-1.5/R.y,uv.y-z));
 float y=Y(x);float e=.004;float sl=(Y(x+e)-Y(x-e))/(2.*e)/asp;float d=(uv.y-y)/sqrt(1.+sl*sl);float under=smoothstep(1./R.y,-1./R.y,uv.y-y);
 float f=clamp((uv.y-.02)/max(y-.02,.02),0.,1.);vec3 c=hue(x,uv.y*1.15);
 vec3 fill=mix(col,c,.12+.42*f*f);
 if(uM>.5&&uM<1.5){fill=mix(col,c,.25+.4*f);fill+=vec3(1.)*.34*exp(-sq((d+.035)/.012))+c*.25*exp(-sq((d+.085)/.05));}
 else if(uM>1.5&&uM<2.5){float b=.35+.65*f+.5*exp(-sq((f-.72)/.10));fill=mix(vec3(dot(c,vec3(.33))),c,.75)*b*(.95+.05*h2(vec2(floor(gl_FragCoord.x),2.)));}
 else if(uM>2.5){fill=c*(.80+.20*f);}
 float sh=exp(-sq(max(d-.004,0.)/.03))*step(0.,d);col*=1.-uDay*.2*sh;
 col=mix(col,fill,under);
 if(uM<.5){float a=abs(d);col+=c*(1.-uDay)*(.45*exp(-a*34.)+.14*exp(-a*9.));col=mix(col,mix(c,vec3(1.),.65*(1.-uDay)),smoothstep(.0075,.0035,a));}
 else if(uM<2.5){float w=.013;float u=clamp(d/w,-1.,1.);col=mix(col,solid(hue(x,uv.y),u,.9,col),smoothstep(w+1.2/R.y,w-1.2/R.y,abs(d)));}
 gl_FragColor=vec4(col,1.);}
`;

/** The last moments of the song, one ridge behind another. */
const LAYERS = `
void main(){vec2 uv=gl_FragCoord.xy/R;float asp=R.x/R.y;vec3 col=room(uv);
 for(int i=0;i<7;i++){float k=6.-float(i);float z=1.-.055*k;float x=(uv.x-.5)/z+.5;float r=k<.5?0.:k+1.;
  float e=.012;float a=.25*row(x-e,r)+.5*row(x,r)+.25*row(x+e,r);float base=.07+.082*k;float y=base+.36*z*a;
  float b=.25*row(x,r)+.5*row(x+e,r)+.25*row(x+2.*e,r);float sl=.36*(b-a)/e/asp;float d=(uv.y-y)/sqrt(1.+sl*sl);
  float near=1.-k/6.;vec3 c=hue(uv.x,mix(a,k/6.,.5));float m=smoothstep(1.2/R.y,-1.2/R.y,d);
  col*=1.-(uDay*.14+(uM>2.5?.12:0.))*exp(-sq(max(d,0.)/.02))*step(0.,d)*(1.-.3*k/6.);
  vec3 fill=mix(uG*mix(.55,.96,uDay),c,.08+.10*near);
  if(uM>.5&&uM<1.5)fill=mix(col,c,.22+.18*near)+c*.25*exp(-sq((d+.02)/.02));
  else if(uM>1.5&&uM<2.5)fill=mix(vec3(dot(c,vec3(.33))),c,.7)*(.18+.55*exp(d*7.))*(.6+.4*near);
  else if(uM>2.5)fill=mix(uG,c,.35+.65*near)*(.9+.1*exp(d*10.));
  col=mix(col,fill,m);
  float l=abs(d);float w=.0032+.0025*near;vec3 ink=uM<.5?mix(c,vec3(1.),.35*near*(1.-uDay)):c+.18*(1.-uDay);
  col+=c*glows()*(.10+.30*near)*exp(-l*42.);if(uM<2.5)col=mix(col,ink,smoothstep(w+.002,w-.001,l)*(.45+.55*near));
 }
 gl_FragColor=vec4(col,1.);}
`;

/** A trace on an old lab screen. */
const SCOPE = `
float bx(vec2 p,vec2 b,float r){vec2 q=abs(p)-b+r;return length(max(q,0.))+min(max(q.x,q.y),0.)-r;}
float Y(float x,float r){return .12+.68*(.25*row(x-.012,r)+.5*row(x,r)+.25*row(x+.012,r));}
void main(){vec2 uv=gl_FragCoord.xy/R;float asp=R.x/R.y;vec2 p=(uv-.5)*vec2(asp,1.);
 vec3 col=mix(uG*1.5+.03,uG,uDay)*(.82+.3*uv.y)+.02*(n2(gl_FragCoord.xy*.8)-.5);
 vec2 cn=abs(p)-vec2(asp*.5-.05,.45);float scw=length(cn);col=mix(col,vec3(.28),smoothstep(.02,.017,scw));col=mix(col,vec3(.12),smoothstep(.0035,.002,abs(cn.x+cn.y))*smoothstep(.016,.015,scw));
 float b=bx(p,vec2(asp*.5-.085,.43),.11);col=mix(col,vec3(.085,.09,.10),smoothstep(.028,.02,b));
 if(b<0.){vec2 c=p*(1.+.05*dot(p,p));vec2 w=vec2(c.x/(asp-.17)+.5,c.y/.86+.5);
  vec3 ph=hue(w.x,w.y);vec3 sc=ph*.05*(1.1-.6*dot(p,p))+vec3(.006,.008,.010);
  vec2 gd=vec2(10.,8.);vec2 gl=abs(fract(w*gd+.5)-.5)/gd*vec2(asp,1.);float line=smoothstep(.0028,.0008,min(gl.x,gl.y));
  vec2 sg=abs(fract(w*gd*5.+.5)-.5)/(gd*5.)*vec2(asp,1.);float tick=smoothstep(.0022,.0008,sg.x)*step(abs(w.y-.5),.008)+smoothstep(.0022,.0008,sg.y)*step(abs(w.x-.5),.006);
  sc+=ph*.11*line+ph*.15*tick;
  for(int i=0;i<4;i++){float k=float(i);float r=i==0?0.:k+1.;float e=.008;float y=Y(w.x,r);float sl=(Y(w.x+e,r)-Y(w.x-e,r))/(2.*e)/asp;float d=abs(w.y-y)/sqrt(1.+sl*sl);
   float age=exp(-k*1.05);sc+=ph*age*(exp(-d*d*42000.)*(i==0?1.1:.4)+exp(-d*70.)*.30+exp(-d*16.)*.10);
   if(i==0){sc+=mix(ph,vec3(1.),.75)*exp(-d*d*110000.)*.9;sc+=ph*step(w.y,y)*.08*exp(-(y-w.y)*3.2);}}
  sc*=.93+.07*sin(gl_FragCoord.y*1.6);sc*=smoothstep(0.,-.05,b)*.45+.55;
  sc+=vec3(.85,.95,1.)*.06*smoothstep(.05,.42,p.y-p.x*.16)*smoothstep(0.,-.05,b);col=sc;}
 gl_FragColor=vec4(col,1.);}
`;

/** A wall of analogue meters, one for each part of the sound. */
const NEEDLES = `
float bx(vec2 p,vec2 b,float r){vec2 q=abs(p)-b+r;return length(max(q,0.))+min(max(q.x,q.y),0.)-r;}
void main(){vec2 uv=gl_FragCoord.xy/R;float asp=R.x/R.y;vec2 g=uv*vec2(4.,2.);vec2 id=floor(g);vec2 q=(fract(g)-.5)*vec2(asp*.5,1.);
 float gr=n2(vec2(uv.x*9.+n2(uv*vec2(3.,40.))*2.,uv.y*110.));vec3 col=mix(uG*.72,uG*1.2+.015,gr)*(.8+.3*uv.y);
 float bo=bx(q,vec2(asp*.25-.045,.43),.05);col*=1.-.5*smoothstep(.06,0.,bo);
 float band=id.x+(1.-id.y)*4.;float bx0=(band+.5)/8.;vec3 tone=uC[0];
 if(bo<0.){vec3 rim=uM>1.5&&uM<2.5?mix(tone,vec3(.5),.6):vec3(.2);col=mix(rim*.2,rim*1.25,smoothstep(.43,-.43,q.y)*.25+.5*smoothstep(-.012,0.,bo)*step(0.,q.y));
  float fa=bx(q,vec2(asp*.25-.075,.40),.03);if(fa<0.){
   float lv=.06+.94*(.4*row(bx0,0.)+.35*row(bx0,2.)+.25*row(bx0,3.));
   float gw=exp(-dot(q-vec2(0.,-.30),q-vec2(0.,-.30))*3.2);
   vec3 pale=mix(tone,vec3(1.),.72);vec3 face=uM<.5?mix(tone*.10,tone*.42,gw):mix(pale*.78,pale,gw);
   vec2 v=q-vec2(0.,-.33);float r=length(v);float a=atan(v.x,v.y);float A=.74;
   vec3 ink=uM<.5?mix(tone,vec3(1.),.55):vec3(.10,.08,.07);vec3 hot=uC[3];vec3 sc=a>.34?hot:ink;float ina=step(abs(a),A);
   face=mix(face,sc,smoothstep(.004,.0015,abs(r-.545))*ina);face=mix(face,hot,smoothstep(.016,.013,abs(r-.565))*step(.34,a)*step(a,A));
   float st=.148;float tk=abs(fract((a+A)/st+.5)-.5)*st*r;face=mix(face,sc,smoothstep(.0055,.003,tk)*step(.545,r)*step(r,.61)*step(abs(a),A+.01));
   float s2=st/5.;float t2=abs(fract((a+A)/s2+.5)-.5)*s2*r;face=mix(face,sc,smoothstep(.0035,.0015,t2)*step(.545,r)*step(r,.578)*step(abs(a),A));
   float na=mix(-A,A,clamp(lv*1.1,0.,1.));
   vec2 vs=v-vec2(.018,-.02);float rs=length(vs);float ns=abs(sin(atan(vs.x,vs.y)-na))*rs;face*=1.-.3*smoothstep(.012,0.,ns)*step(rs,.59)*step(0.,vs.y);
   float nd=abs(sin(a-na))*r;vec3 needle=uM<.5?mix(hot,vec3(1.),.4):vec3(.05);face+=uM<.5?hot*.35*exp(-nd*38.)*step(r,.6)*step(0.,cos(a-na)):vec3(0.);face=mix(face,needle,smoothstep(.0068,.004,nd)*step(r,.60)*step(0.,cos(a-na)));
   face*=1.-.4*smoothstep(.15,.08,r);face=mix(face,vec3(.06)+.12*smoothstep(0.,.08,v.y),smoothstep(.095,.09,r));
   face+=vec3(.09)*smoothstep(-.1,.4,q.y-q.x*.55)*smoothstep(0.,-.02,fa);face*=1.-.35*smoothstep(-.045,0.,fa);col=face;}}
 gl_FragColor=vec4(col,1.);}
`;

const BODIES: Record<TIdeaForm, string> = {
  columns: COLUMNS,
  leds: LEDS,
  dots: DOTS,
  tubes: TUBES,
  caps: CAPS,
  wave: WAVE,
  layers: LAYERS,
  scope: SCOPE,
  needles: NEEDLES,
};

export const ideaShader = (form: TIdeaForm) => `${COMMON}${BODIES[form]}`;

export const IDEA_VERTEX =
  'attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}';
