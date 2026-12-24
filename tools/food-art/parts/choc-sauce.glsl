float map(vec3 p){ gid=0; float a=atan(p.z,p.x); float r=length(p.xz); float y=.14*(1.-r*r)+.02*sin(p.x*9.); float R0=.52+.06*sin(a*5.); float dr=pow(max(0.,sin(a*3.+.5)),4.)*.30*smoothstep(.3,.58,r); return smax(abs(p.y-y+dr)-.05,r-R0,.08)*.5; }
M mat(int id,vec3 p,vec3 n){ return M(vec3(.16,.05,.018),.08,.07,.02); }
