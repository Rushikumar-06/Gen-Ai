export const RIBBON_START = 20;

export const RIBBON_SHADER = `precision highp float;
uniform vec2 size;
uniform float time;
uniform float strip;
uniform vec3 touch;
float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float noise(vec2 p){
  vec2 i=floor(p),f=fract(p);
  f=f*f*(3.-2.*f);
  return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);
}
vec3 palette(float x){
  x=clamp(x,0.,1.)*5.;
  vec3 c=mix(vec3(.30,.60,1.),vec3(.325,.227,.992),smoothstep(0.,1.,x));
  c=mix(c,vec3(.93,.28,.93),smoothstep(1.,2.,x));
  c=mix(c,vec3(1.,.30,.36),smoothstep(2.,3.,x));
  c=mix(c,vec3(1.,.60,.22),smoothstep(3.,4.,x));
  return mix(c,vec3(1.,.84,.35),smoothstep(4.,5.,x));
}
void main(){
  vec2 p=gl_FragCoord.xy/size;
  float x=p.x;
  vec4 sum=vec4(0.);
  float rest=strip>.5?.98-.34*x:1.22-1.02*smoothstep(.30,1.22,x);
  float bend=touch.z*clamp(.5*(touch.y-rest),-.24,.24)*exp(-16.*(x-touch.x)*(x-touch.x));
  if(bend<0.)bend*=smoothstep(.52,.70,x);
  for(int i=0;i<3;i++){
    float q=float(i);
    float wave=.07*sin(x*5.2+time*.22+q*1.3)+.045*sin(x*9.-time*.17+q*2.1);
    float centre=1.22-1.02*smoothstep(.30,1.22,x)+wave+.11*q-.08;
    float half_=.25*(.62+.38*sin(x*3.4+q*1.9+time*.13)+.2);
    float edge=smoothstep(.40,.60,x+.10*p.y);
    float hue=(x-.48)*1.75;
    if(strip>.5){
      centre=.98-.34*x+1.2*wave+.12*q;
      half_*=1.25;
      edge=1.;
      hue=x*.95;
    }
    float s=(p.y-centre-bend)/half_;
    float fold=s+.35*sin(s*2.2+x*6.+time*.2+q);
    float a=smoothstep(1.,.95,abs(s))*edge;
    hue+=.16*fold+.07*q+.08*noise(vec2(x*3.+time*.05,q*7.));
    vec3 c=palette(hue);
    float silk=noise(vec2(x*2.2+q*9.,fold*30.+sin(x*4.+time*.1)*3.));
    float thread=noise(vec2(x*1.3-q*4.,fold*120.));
    c*=.90+.16*silk;
    c+=.16*pow(thread,3.);
    c=mix(c,vec3(1.),.26*smoothstep(.45,-.6,fold)*silk);
    c=mix(c,palette(hue-.16),.55*smoothstep(.45,1.,s));
    sum=vec4(sum.rgb*(1.-a)+c*a,sum.a*(1.-a)+a);
  }
  sum.rgb+=(hash(gl_FragCoord.xy)-.5)*.055*sum.a;
  gl_FragColor=vec4(clamp(sum.rgb,0.,sum.a),sum.a);
}`;
