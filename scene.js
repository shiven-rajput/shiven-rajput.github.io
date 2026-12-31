// The fall. One fragment shader draws orbit, the range, cloud, valley and water;
// SCENE.set({...}) moves the camera. Heights are in km.
window.SCENE=(()=>{
const FS=`#version 300 es
precision highp float;precision highp sampler2D;
uniform vec2 R;uniform float T,A,DR,PI,RO,G,YW,WO,CZ,ZM;uniform sampler2D HT,N,C,CT,SP;out vec4 O;
const float RE=6371.,L=40.,V=7.,YB=.6;const vec3 S=vec3(.8601,.17,.4801);
float h1(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float dip(){float k=RE/(RE+A);return -sqrt(max(0.,1.-k*k));}
vec3 sky(vec3 r,float hz){
 float e=max(r.y-hz,0.),la=log(max(A,.01));
 float w=mix(.30,.020,smoothstep(2.2,5.5,la));
 float s=pow(max(dot(normalize(r.xz+1e-5),normalize(S.xz)),0.),mix(4.,9.,smoothstep(2.,5.,la)));
 vec3 lo=mix(vec3(.20,.13,.26),vec3(1.5,.50,.13),s),mi=mix(vec3(.055,.085,.27),vec3(.50,.23,.33),s*.8),hi=mix(vec3(.010,.016,.070),vec3(.0015,.002,.008),smoothstep(2.,5.,la));
 vec3 c=mix(lo,mi,1.-exp(-e/w*2.2));c=mix(c,hi,1.-exp(-pow(e/w*.75,1.4)));
 c+=vec3(1.3,.55,.2)*exp(-length(vec2((dot(r,normalize(vec3(-S.z,0,S.x))))*1.2,e*1.8))*9.)*step(0.,dot(r.xz,S.xz))*.9;
 vec2 q=vec2(atan(r.x,r.z),asin(clamp(r.y,-1.,1.)))*95.;vec2 i=floor(q);float k=h1(i);
 float st=step(.955,k)*smoothstep(.42,.0,length(fract(q)-.5-.25*vec2(h1(i+3.)-.5,h1(i+7.)-.5)))*pow(h1(i+1.),3.);
 return c+st*(1.4+G*3.)*vec3(.9,.95,1.)*exp(-dot(c,vec3(9.)))*smoothstep(0.,.1,e);}
float lamp(vec2 p,float t){float k=16./exp2(floor(log2(max(t,.5))));vec2 q=p*k,i=floor(q);float h=h1(i+.5);vec2 f=fract(q)-.5-.3*vec2(h1(i+9.)-.5,h1(i+4.)-.5);return step(.80,h)*smoothstep(mix(.06,.34,smoothstep(.8,7.,t)),.0,length(f))*(.3+h1(i+2.));}
float cn(vec2 p){return texture(C,p*.021+T*.00012).r*.72+texture(C,p*.093-T*.0002).r*.28;}
vec3 cloudCol(vec2 p,float d,float up){float n=cn(p),l=clamp(.34+(n-cn(p+S.xz*.5))*5.2+up*.26,0.,1.);
 return mix(vec3(.105,.10,.20),vec3(1.05,.50,.34),l*l*(3.-2.*l))*(.55+.6*n);}
float ht(vec2 p){return p.y<0.?YB:texture(HT,p/L).r*V+YB;}
vec3 planet(vec3 o,vec3 r,float t){
 vec3 p=o+r*t;vec2 km=vec2(p.x,p.z)*(1.+.16*dot(p.xz,p.xz)/RE/RE);
 float lat=14.6+km.y/111.2,lon=82.2+km.x/(111.2*cos(radians(lat)));vec2 u=(vec2(lon,lat)-vec2(66.,5.))/32.;
 vec2 b=smoothstep(vec2(0),vec2(.02),u)*smoothstep(vec2(1),vec2(.98),u);
 vec2 ct=texture(CT,u).rg*b.x*b.y;float fa=exp(-t*.00045);
 float cl=smoothstep(.50,.78,texture(C,km*.00061).r*.7+texture(C,km*.0031).r*.3);
 vec3 c=vec3(.004,.007,.018);
 c+=(ct.r*vec3(2.6,1.55,.70)+ct.g*ct.g*vec3(1.5,.62,.2)+ct.g*vec3(.16,.07,.035))*(1.-cl*.8);
 float s=smoothstep(-.2,1.,dot(normalize(p.xz+1.),normalize(S.xz)));
 c+=cl*mix(vec3(.012,.016,.035),vec3(.10,.055,.05),s*smoothstep(400.,1900.,length(km)));
 float lim=exp(-(dot(-r,normalize(p+vec3(0,RE,0))))*7.);
 c+=lim*mix(vec3(.03,.07,.20),vec3(.75,.28,.12),s*s);
 float nr=smoothstep(4.6,2.9,log(A));vec3 k=cloudCol(km,t,0.);
 return mix(c,mix(k,vec3(.30,.17,.26),1.-exp(-t*.006)),nr);}
vec3 land(vec3 o,vec3 r,float hz){
 vec3 bg=sky(r,hz),fog=sky(normalize(vec3(r.x,hz+.012,r.z)),hz);
 float t=0.,top=YB+V;if(o.y>top){if(r.y>=0.){t=1e3;}else t=(top-o.y)/r.y;}
 bool hit=false;vec3 p;float dl=0.;
 for(int i=0;i<140;i++){p=o+r*t;if(t>85.||p.y>top+.1&&r.y>0.)break;dl=p.y-ht(p.xz);if(dl<.0012*t){hit=true;break;}t+=max(dl*.42,.004*t+.006);}
 vec3 c=bg;float tt=1e4;
 if(hit){tt=t;vec3 nn=texture(N,p.xz/L).rgb*2.-1.;float sh=texture(HT,p.xz/L).b;
  if(p.z<0.){nn=vec3(0);sh=.6;}
  vec2 d1=(texture(C,p.xz*.9).rg-.5)+(texture(C,p.xz*3.7).gr-.5)*.6;float nf=exp(-t*.10);
  vec3 n=normalize(vec3(nn.x+d1.x*.55*nf,sqrt(max(.02,1.-nn.x*nn.x-nn.y*nn.y)),nn.y+d1.y*.55*nf));
  float ao=clamp(.45+nn.z*.9+.25,.25,1.15),y=p.y-YB;
  float sn=smoothstep(2.9,4.0,y+(texture(C,p.xz*.33).r-.5)*1.6)*smoothstep(.42,.66,n.y+(texture(C,p.xz*1.7).g-.5)*.35);
  float fo=smoothstep(2.9,2.0,y+(texture(C,p.xz*.7).r-.5)*.8);
  vec3 al=mix(mix(vec3(.085,.075,.075),vec3(.13,.11,.10),texture(C,p.xz*1.1).g),vec3(.030,.050,.036),fo);al=mix(al,vec3(.78,.82,.92),sn);
  float dif=max(dot(n,S),0.);
  c=al*(vec3(6.6,2.15,.80)*dif*sh*smoothstep(1.0,3.0,y)*mix(.8,1.,smoothstep(2.6,3.6,A))+vec3(.085,.125,.33)*(.30+.70*n.y)*ao*ao*mix(1.9,1.,smoothstep(2.6,3.6,A))+vec3(.22,.09,.10)*max(0.,-n.z*.4+.3)*ao);
  float tw=lamp(p.xz,t)*smoothstep(1.9,.5,y)*smoothstep(.40,.62,texture(C,p.xz*.11+.3).r)*smoothstep(3.4,2.3,A);
  c+=tw*vec3(2.6,1.3,.5)*exp(-t*.05)*2.2;
  c=mix(c,fog,1.-exp(-t*mix(.0125,.0105,smoothstep(2.6,3.6,A))));}
 // cloud sea: thin slices, so it has depth against the slopes
 if(abs(r.y)>1e-4){vec3 a=vec3(0);float w=1.,jt=h1(gl_FragCoord.xy+fract(T)*91.);
  for(int i=0;i<14;i++){float k=(r.y<0.?float(i):13.-float(i))*.615,y=3.78-(k+jt*.4)*.13,tc=(y-o.y)/r.y;if(tc<0.||tc>tt||tc>400.)continue;
   vec2 q=o.xz+r.xz*tc;float n=cn(q),th=mix(.72,.20,k/8.)+(r.y<0.?0.:.30-.18*k/8.),d=smoothstep(th,th+.26,n)*mix(.34,.72,k/8.);
   d*=smoothstep(0.,.35,tc);vec3 cc=r.y<0.?cloudCol(q,tc,1.-k/8.):mix(vec3(.030,.034,.075),vec3(.20,.115,.13),n*n*1.5);
   cc=mix(cc,fog*1.02,1.-exp(-tc*.016));a+=w*d*cc;w*=1.-d;}
  c=a+c*w;}
 return c;}
float strip(vec2 u){return texture(SP,vec2(u.x,clamp(u.y,.004,.496))).r;}
float boat(vec2 m){vec2 u=vec2(m.x/11.+.5,(m.y+.42)/3.44);if(u.x<.0||u.x>1.||u.y<0.||u.y>1.)return 0.;return texture(SP,vec2(u.x*.25,1.-.5*u.y)).r;}
float trees(vec3 o,vec3 r,float D){if(r.z<=0.)return 0.;float az=atan(r.x,r.z)*D*1000.,y=(o.y+r.y*D/max(length(r.xz),.01))*1000.;float h=y/27.;return h>1.?0.:strip(vec2(az/330.+.1,.5-.49*clamp(h,0.,1.)));}
vec3 water(vec3 o,vec3 r,float hz){
 const float D=.26,B=.026;float low=smoothstep(.055,.014,o.y);vec3 tc=vec3(.016,.015,.024),c;vec3 w=vec3(0.,o.y,0.);
 if(r.y>=-1e-5){c=sky(r,hz);c=mix(c,tc,trees(w,r,D)*low);}
 else{float t=-o.y/r.y;vec3 p=w+r*t;vec2 m=p.xz*1000.;float f=exp(-t*3.);
  vec2 n=(texture(C,m*vec2(.006,.020)+vec2(T*.004,T*.010)).rg-.5)*.5+(texture(C,m*vec2(.031,.09)-T*.013).gr-.5)*.35+(texture(C,m*vec2(.13,.37)+T*.03).rg-.5)*.16;
  n*=mix(.20,1.,f)*.30;vec3 q=reflect(r,normalize(vec3(n.x*.5,1.,n.y)));q.y=abs(q.y)+.001;
  c=sky(q,0.);float tr=0.;for(int i=-2;i<3;i++)tr+=trees(p,normalize(q+vec3(0,float(i)*.012,0)),max(D-t,.01))*.2;c=mix(c,tc,tr*low*.9);
  if(q.z>0.&&p.z<B){float k=(B-p.z)/q.z;c=mix(c,vec3(.006,.008,.013),boat(vec2((p.x+q.x*k)*1000.-WO,q.y*k*1000.))*.85*low);}
  float fr=.05+.95*pow(1.-max(-r.y,0.),4.);c=mix(vec3(.010,.028,.045),c,clamp(fr*1.1,0.,1.));
  vec2 g=p.xz;float la=texture(C,g*.055+.37).r+(texture(C,g*.31).g-.5)*.10,sh=smoothstep(.505,.515,la)*smoothstep(.02,.09,o.y);
  float tx=texture(C,g*2.3).g;vec3 ld=mix(vec3(.012,.018,.020),vec3(.050,.050,.045),tx);
  float bl=lamp(g,t),den=smoothstep(.35,.7,texture(C,g*.21+.6).r);ld+=bl*den*vec3(2.6,1.35,.55)+den*vec3(.09,.045,.02);
  ld+=vec3(1.2,.6,.25)*smoothstep(.018,.0,abs(fract(g.x*.42+g.y*.13+tx*.03)-.5))*.5*den;c=mix(c,ld,sh);
  c=mix(c,tc,smoothstep(D,D+.004,t*length(r.xz))*low);
  c=mix(c,sky(normalize(vec3(r.x,hz+.01,r.z)),hz),(1.-exp(-t*.07))*(1.-low));}
 if(o.y<.3&&r.z>0.){float k=B/r.z;vec2 m=vec2(r.x*k*1000.-WO,(o.y+r.y*k)*1000.);c=mix(c,vec3(.004,.005,.009),boat(m)*step(-.42,m.y)*smoothstep(-.42,-.1,m.y)*low);}
 return c;}
void main(){
 vec2 u=(2.*gl_FragCoord.xy-R)/R.y;float F=ZM;
 float cr=cos(RO),sr=sin(RO);vec2 v=mat2(cr,sr,-sr,cr)*u;vec3 r=normalize(vec3(v,F));
 float cp=cos(PI),sp=sin(PI);r=vec3(r.x,r.y*cp+r.z*sp,-r.y*sp+r.z*cp);float cy=cos(YW),sy=sin(YW);r=vec3(r.x*cy+r.z*sy,r.y,-r.x*sy+r.z*cy);
 float hz=dip();vec3 o=vec3(DR,A,CZ),c=vec3(0);
 float mP=smoothstep(13.,26.,A),mW=smoothstep(1.55,1.15,A);
 if(mP>0.){vec3 op=vec3(0,A,0);float b=dot(op+vec3(0,RE,0),r),cc=A*(2.*RE+A),d=b*b-cc;
  c=(d>0.&&b<0.)?planet(op,r,-b-sqrt(d)):sky(r,hz);}
 if(mP<1.&&mW<1.)c=mix(land(o,r,hz),c,mP);
 if(mW>0.)c=mix(c,water(o,r,hz),mW);
 float n=texture(C,u*.16+vec2(T*.01,A*.9)).r;
 float wo=exp(-pow((A-3.35)/.36,2.))+.86*exp(-pow((A-1.34)/.17,2.));
 c=mix(c,mix(vec3(.17,.14,.25),vec3(.62,.36,.33),clamp(n*.75+u.y*.22+u.x*.12,0.,1.)),clamp(wo*(.75+.5*n),0.,1.));
 float gr=h1(gl_FragCoord.xy+fract(T*7.)*311.)-.5;
 vec3 day=1.-exp(-c*1.55);day=pow(day,vec3(.4545));day=mix(day,day*day*(3.-2.*day),.35);day*=1.-.22*dot(u*.55,u*.55);day+=gr*.028;
 float l=dot(c,vec3(.45,.4,.15));l=1.-exp(-pow(l,.80)*2.5);
 float a=R.x/R.y;vec2 g=vec2(abs(u.x)-min(.42,a*.3),u.y);float ring=length(g/vec2(max(a*.80,.9),1.12));
 vec2 cell=floor(gl_FragCoord.xy/2.);float sc=step(.9972,h1(cell+floor(T*18.)*1.7))*.5;
 l+=gr*.20*(1.1-l)+sc;
 for(int i=0;i<3;i++){float k=float(i);vec2 q=vec2(sin(T*.23+k*2.3)*.18+(k-1.)*.52*min(a,1.3),cos(T*.31+k*1.7)*.10+.10+.12*k);l+=step(.82,fract(T*.9+k*.37))*exp(-length(u-q)*46.)*1.5*smoothstep(.02,.4,A);}
 vec3 nv=mix(vec3(.004,.030,.034),vec3(.80,1.,.93),clamp(l,0.,1.))*mix(1.,.05,smoothstep(.86,1.02,ring));
 O=vec4(mix(day,nv,G),1);}`;
const VS=`#version 300 es
void main(){vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2);gl_Position=vec4(p*2.-1.,0,1);}`;
const s={A:400,DR:18,PI:0,RO:0,G:0,YW:0,WO:0,CZ:-7.5,ZM:1.45};let gl,pr,U={},cv,scale=.7,ok=false,last=0,avg=16,frames=0,fixed=0;
const img=u=>new Promise((y,n)=>{const i=new Image;i.onload=()=>y(i);i.onerror=n;i.src=u});
async function start(canvas,opt={}){
 cv=canvas;fixed=opt.scale||0;gl=cv.getContext('webgl2',{antialias:false,alpha:false,powerPreference:'high-performance'});if(!gl)return false;
 const sh=(t,x)=>{const q=gl.createShader(t);gl.shaderSource(q,x);gl.compileShader(q);if(!gl.getShaderParameter(q,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(q));return q};
 pr=gl.createProgram();gl.attachShader(pr,sh(gl.VERTEX_SHADER,VS));gl.attachShader(pr,sh(gl.FRAGMENT_SHADER,FS));gl.linkProgram(pr);if(!gl.getProgramParameter(pr,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(pr));gl.useProgram(pr);
 for(const k of['R','T',...Object.keys(s)])U[k]=gl.getUniformLocation(pr,k);
 const W=window.WORLD,im=await Promise.all(['t1','t2','t3','t4','t5'].map(k=>img(W[k])));
 const tex=(i,name,wrap,up)=>{gl.activeTexture(gl.TEXTURE0+i);gl.bindTexture(gl.TEXTURE_2D,gl.createTexture());up();
  for(const[a,b]of[[gl.TEXTURE_MIN_FILTER,gl.LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR],[gl.TEXTURE_WRAP_S,wrap],[gl.TEXTURE_WRAP_T,wrap]])gl.texParameteri(gl.TEXTURE_2D,a,b);gl.uniform1i(gl.getUniformLocation(pr,name),i)};
 const c2=document.createElement('canvas');c2.width=c2.height=768;const x=c2.getContext('2d',{willReadFrequently:true});x.drawImage(im[0],0,0);const d=x.getImageData(0,0,768,768).data,f=new Float32Array(768*768*4);
 for(let i=0;i<d.length;i+=4){f[i]=(d[i]*256+d[i+1])/65535;f[i+2]=d[i+2]/255;f[i+3]=1}
 tex(0,'HT',gl.REPEAT,()=>gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA16F,768,768,0,gl.RGBA,gl.FLOAT,f));
 const p=(i,n,w,m)=>tex(i,n,w,()=>gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,m));
 p(1,'N',gl.REPEAT,im[1]);p(2,'C',gl.REPEAT,im[2]);p(3,'CT',gl.CLAMP_TO_EDGE,im[3]);p(4,'SP',gl.REPEAT,im[4]);
 for(const i of[2,3]){gl.activeTexture(gl.TEXTURE0+i);gl.generateMipmap(gl.TEXTURE_2D);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR)}
 return ok=true}
function draw(t){
 if(!ok)return;const w=cv.clientWidth,h=cv.clientHeight,b=fixed||Math.min(scale*Math.min(devicePixelRatio||1,1.5),1.5);
 const W=Math.max(2,w*b|0),H=Math.max(2,h*b|0);if(cv.width!==W||cv.height!==H){cv.width=W;cv.height=H}
 gl.viewport(0,0,W,H);gl.uniform2f(U.R,W,H);gl.uniform1f(U.T,(t/1000)%3600);for(const k in s)gl.uniform1f(U[k],s[k]);gl.drawArrays(gl.TRIANGLES,0,3);
 // keep it smooth on slower phones by trading resolution
 const dt=t-last;last=t;if(dt<2000){avg+=(Math.min(dt,120)-avg)*.08;if(++frames>14&&!fixed){if(avg>24&&scale>.32){scale*=.86;frames=0;avg=17}else if(frames>90&&avg<14&&scale<.95){scale*=1.08;frames=0}}}}
return{start,draw,set:o=>Object.assign(s,o),get ok(){return ok}}})();
