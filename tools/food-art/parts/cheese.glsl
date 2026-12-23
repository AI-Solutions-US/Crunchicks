float map(vec3 p){ gid=0; float a=atan(p.z,p.x); float r=length(p.xz); float y=.18*(1.-r*r)+.03*sin(p.x*9.+p.z*4.); float R0=.72+.14*sin(a*5.)+.09*sin(a*3.+1.); float dr=pow(max(0.,sin(a*5.)),3.)*.42*smoothstep(.45,.85,r); return smax(abs(p.y-y+dr)-.055,r-R0,.09)*.5; }
M mat(int id,vec3 p,vec3 n){ return M(mix(vec3(.98,.55,.04),vec3(.95,.42,.02),fbm(p*4.)),.12,.06,.2); }
